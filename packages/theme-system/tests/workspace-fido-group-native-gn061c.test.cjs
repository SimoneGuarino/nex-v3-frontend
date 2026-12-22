'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=path.resolve(__dirname,'../../..'),src='apps/nex-legacy/src/',fido=src+'layouts/fido/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
let ts; try{ts=require('typescript')}catch{}
function load(f,imports={}){
 let s=read(f);
 if(ts){
  const c=ts.transpileModule(s,{fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
  assert.equal(c.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
  s=c.outputText;
 }else{
  s=require('node:module').stripTypeScriptTypes(s);
  s=s.replace(/import \{ ([^}]+) \} from "([^"]+)";/g,'const {$1}=require("$2");');
  const names=[];s=s.replace(/export (async function|function|const) (\w+)/g,(_,t,n)=>{names.push(n);return t+' '+n});
  s+='\n'+names.map(n=>'exports.'+n+'='+n+';').join('\n');
 }
 const exports={};new Function('exports','require',s)(exports,n=>{assert.ok(Object.hasOwn(imports,n),n);return imports[n]});return exports;
}
const {CAPS:C}=load(src+'authz/caps.ts');
const policy=load(src+'authz/policies/fido.ts',{'../caps':{CAPS:C}});
const {fidoIdentity,resolveFidoAuthority:resolve}=policy;
const user={token:'token',details:{_id:'a'.repeat(24),ruolo:'Commerciale',authz:{tenant:'Focelda',activeGroupId:'g1',activeGroupKey:'commerciale',version:'1'}}};
const identity=fidoIdentity(user);
const choice=(caps,scope='OWNED',globalCaps=caps)=>({userId:identity.userId,tenant:'Focelda',activeGroupId:'g1',activeGroupKey:'commerciale',customerScope:scope,caps,globalCaps});
const auth=(caps,scope,global)=>resolve(choice(caps,scope,global),identity,c=>caps.includes(c));
test('read and creation independent; role cannot authorize',()=>{
 assert.deepEqual(auth([C.CUSTOMERS_FIDO_READ]),{read:true,create:false,history:true,queue:false,manage:false,indicators:false});
 assert.equal(auth([C.CUSTOMERS_FIDO_REQUEST_CREATE]).create,false);
 assert.equal(auth([C.CUSTOMERS_FIDO_READ,C.CUSTOMERS_FIDO_REQUEST_CREATE]).create,true);
 assert.equal(auth([]).read,false);
});
test('queue, mutation and indicators independent, MEPA excluded from queue',()=>{
 const r=C.CUSTOMERS_FIDO_REQUEST_READ_ALL,m=C.CUSTOMERS_FIDO_REQUEST_MANAGE,e=C.CUSTOMERS_FIDO_INDICATORS_EXPORT;
 assert.equal(auth([m,e]).queue,false);assert.equal(auth([r]).manage,false);assert.equal(auth([r]).indicators,false);
 assert.equal(auth([r,m]).manage,true);assert.equal(auth([r,e]).indicators,true);assert.equal(auth([r,e]).read,false);
 assert.equal(auth([r,m,e],'OWNED_AND_MEPA_CHANNELS').queue,false);
 assert.equal(auth([C.LEGACY_CUSTOMERS_FIDO_READ_ALL],'OWNED_AND_MEPA_CHANNELS').read,false);
 assert.equal(auth([C.CUSTOMERS_FIDO_READ],'OWNED_AND_MEPA_CHANNELS').read,true);
});
test('scoped grants, wrong identity, tenant, group and missing scope fail closed',()=>{
 const caps=[C.CUSTOMERS_FIDO_READ,C.CUSTOMERS_FIDO_REQUEST_READ_ALL];
 assert.equal(auth(caps,'ALL',[]).read,false);
 const good=choice(caps);
 for(const wrong of [{userId:'b'},{activeGroupId:'g2'},{activeGroupKey:'admin'},{tenant:'IOT'},{customerScope:null},{globalCaps:null}]){
  const a=resolve({...good,...wrong},identity,()=>true);assert.equal(a.read,false);assert.equal(a.queue,false);
 }
 assert.equal(resolve(good,identity,()=>false).read,false);
 assert.equal(fidoIdentity({...user,token:null}),null);
});
function mockTransport(handler){
 let snapshot=user,token=user.token;const listeners=new Set(), calls=[], invalidations=[];
 const transport=load(fido+'shared/fidoTransport.ts',{'authz/policies/fido':policy,'@nex/shared-platform':{
  readToken:()=>token, readSharedSessionSnapshot:()=>snapshot,subscribeSessionSnapshot:f=>{listeners.add(f);return()=>listeners.delete(f)},
  authenticatedFetch:async(...a)=>{calls.push(a);return handler(...a)},isApiHttpError:e=>!!e.isAuthInvalidation,invalidateSharedSession:e=>invalidations.push(e)
 }});
 return {transport,calls,listeners,invalidations,change(next){snapshot=next;token=next?.token;for(const f of listeners)f();}};
}
test('transport explicit bearer and JSON body, no token in body, unsubscribe',async()=>{
 const m=mockTransport(async()=>({json:async()=>({ok:true})}));
 const result=await m.transport.fidoJson(user,'/fido','POST',{ctm:'001'},{current:null});
 assert.deepEqual(result,{ok:true});assert.equal(m.calls[0][1].headers.Authorization,'Bearer token');assert.equal(m.calls[0][1].body,'{"ctm":"001"}');assert.equal(m.listeners.size,0);
});
test('scope changed before request: no HTTP',async()=>{
 const m=mockTransport(()=>{throw Error('must not fetch')});m.change(null);
 await assert.rejects(m.transport.fidoJson(user,'/fido','GET',null,{current:null}),{name:'AbortError'});assert.equal(m.calls.length,0);
});
test('late JSON and late binary response cannot cross group, even after switching back',async()=>{
 for(const consume of [undefined,async r=>r.blob()]){
  let release;const m=mockTransport(()=>new Promise(r=>release=r));
  const pending=m.transport.fidoResponse(user,'/fido','GET',null,{current:null},consume);
  m.change({...user,details:{...user.details,authz:{...user.details.authz,activeGroupId:'g2'}}});m.change(user);
  release({json:async()=>({secret:true}),blob:async()=>new Blob(['secret'])});
  await assert.rejects(pending,{name:'AbortError'}); assert.equal(m.calls[0][1].signal.aborted,true);assert.equal(m.listeners.size,0);
 }
});
test('late 401 does not invalidate newer session; current 401 does',async()=>{
 let fail;const m=mockTransport(()=>new Promise((_,r)=>fail=r));
 const p=m.transport.fidoJson(user,'/fido','GET',null,{current:null});m.change(null);
 fail(Object.assign(Error('unauthorized'),{status:401,isAuthInvalidation:true}));await assert.rejects(p,{name:'AbortError'});assert.equal(m.invalidations.length,0);
 const m2=mockTransport(async()=>{throw Object.assign(Error('expired'),{status:419,isAuthInvalidation:true})});
 await assert.rejects(m2.transport.fidoJson(user,'/fido','GET',null,{current:null}));assert.equal(m2.invalidations[0].reason,'expired');
});
test('active wiring gates both panels; only confirmed creation notifies; old shell drawer not mounted',()=>{
 const p=read(fido+'customerProfile/index.js'),q=read(fido+'gestioneRichieste/pages/FidoManagement.tsx'),w=read(fido+'customerProfile/requestFido/index.js'),shell=read(src+'shell/AppShell.tsx');
 assert.match(p,/FidoSessionGate kind="read"/);assert.match(q,/FidoSessionGate kind="queue"/);assert.match(p,/authority.create && openReqFido/);assert.match(q,/canIndicators=\{authority.indicators\}/);assert.match(q,/canManage=\{authority.manage\}/);
 assert.doesNotMatch(shell,/ReqFidoStatus/);assert.ok(w.indexOf('if (!committed')<w.indexOf('await Notifications('));assert.match(w,/sending.current/);
});
test('chronology update targets stable id even if row order changes',()=>{
 const m=load(fido+'gestioneRichieste/utils/fidoChronologyHelpers.ts');
 let rows=[{_id:'b',cronologia:[]},{_id:'a',cronologia:[]}];
 m.appendChronologyLocally({setFidoRequestList:f=>rows=f(rows),requestId:'a',buildUpdate:()=>({record:{stato:1},patch:{Stato:1}})});
 assert.equal(rows[0].Stato,undefined);assert.equal(rows[1].Stato,1);
});
