const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const vm=require('node:vm');const crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const base='apps/nex-legacy/src/layouts/sinistriCoface/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f, dependencies){
  const source=read(f);const exports={};
  let code;
  try {
    const ts=require('typescript');
    const result=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
    assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
    code=result.outputText;
  }catch(e){
    if(e.code!=='MODULE_NOT_FOUND')throw e;
    const strip=require('node:module').stripTypeScriptTypes;
    if(!strip)throw e;
    code=strip(source,{mode:'transform'}).replace(/^import \{ ([^}]+) \} from "([^"]+)";/gm,'const { $1 } = require("$2");')
      .replace(/export (async function|function) (\w+)/g,'$1 $2').concat('\n'+[...source.matchAll(/export (?:async )?function (\w+)/g)].map(m=>'exports.'+m[1]+'='+m[1]+';').join('\n'));
  }
  vm.runInNewContext(code,{exports,require:id=>{assert.ok(Object.hasOwn(dependencies,id),id);return dependencies[id]},JSON,Set,Boolean,Array,AbortController,DOMException,Headers,Error});
  return exports;
}
const V='ui.panel.sinistri_coface.view';const keys=['CREATE','UPDATE','DELETE','IMPORT'];
const caps=Object.fromEntries(keys.map(k=>['SINISTRI_COFACE_'+k,'legacy.sinistri_coface.'+k.toLowerCase()]));
for(const [k,v] of Object.entries(caps))assert.ok(read('apps/nex-legacy/src/authz/caps.ts').includes(k+': "'+v+'"'));
const [C,U,D,I]=keys.map(k=>caps['SINISTRI_COFACE_'+k]);
const policy=load(base+'authority.ts',{'authz/caps':{CAPS:caps}});
const user=(group='g1',token='token',permissions=[V,C,U,D,I])=>({token,details:{_id:'u1',authz:{tenant:'Focelda',activeGroupId:group,activeGroupKey:'team',version:'1',caps:permissions,denied:[]}}});
const identity=policy.cofaceIdentity(user());
const entitlement=(perms=[V,C,U,D,I],global=perms)=>({tenant:'Focelda',userId:'u1',activeGroupId:'g1',activeGroupKey:'team',caps:perms,globalCaps:global,denied:[]});
const access=(data,nav=[V,C,U,D,I])=>JSON.parse(JSON.stringify(policy.resolveCofaceAccess(data,identity,c=>nav.includes(c))));
test('view grants global reading/export, never mutations or attachment uploads',()=>{
  assert.deepEqual(access(entitlement([V])),{canView:true,canUpdate:false,canCreate:false,canDelete:false,canImport:false,canManageAttachments:false,canExport:true});
});
test('all actions independent; create alone does not grant attachments',()=>{
  for(const [cap,key] of [[C,'canCreate'],[U,'canUpdate'],[D,'canDelete'],[I,'canImport']]){
    const a=access(entitlement([V,cap]));
    for(const k of ['canCreate','canUpdate','canDelete','canImport'])assert.equal(a[k],key===k);
    assert.equal(a.canManageAttachments,cap===U);
  }
});
test('panel required, global capabilities only, explicit denial wins',()=>{
  for(const data of [entitlement([C,U,D,I]),entitlement([V,C],[C]),{...entitlement(),globalCaps:undefined},{...entitlement(),denied:[{permission:V}]}])
    assert.equal(access(data).canView,false);
  assert.equal(access(entitlement([V,C],[V])).canCreate,false);
  assert.equal(access({...entitlement(),denied:[{permission:U}]}).canManageAttachments,false);
  assert.equal(access(entitlement(),[V]).canCreate,false);
});
test('foreign tenant, actor or active group never authorizes',()=>{
  for(const delta of [{tenant:'IOT'},{userId:'u2'},{activeGroupId:'g2'},{activeGroupKey:'other'},{denied:[null]}])
    assert.equal(access({...entitlement(),...delta}).canView,false);
  assert.equal(policy.cofaceIdentity({...user(),token:null}),null);
  assert.notEqual(policy.cofaceIdentity(user('g2')).key,identity.key);
  assert.notEqual(policy.cofaceIdentity(user('g1','token',[V])).key,identity.key);
});
function fixture(){
  let snapshot=user();let token=snapshot.token;const listeners=new Set();let pending;let last;let invalidations=0;
  const shared={readSharedSessionSnapshot:()=>snapshot,readToken:()=>token,subscribeSessionSnapshot:f=>{listeners.add(f);return()=>listeners.delete(f)},authenticatedFetch:(url,opts,settings)=>{last={url,opts,settings};return new Promise((resolve,reject)=>pending={resolve,reject})},isApiHttpError:e=>!!e.isAuthInvalidation,invalidateSharedSession:()=>invalidations++};
  const api=load(base+'api/session.ts',{'@nex/shared-platform':shared,'../authority':policy});
  return {api,get pending(){return pending},get last(){return last},get invalidations(){return invalidations},get listeners(){return listeners.size},switch(next){snapshot=next;token=next.token;listeners.forEach(f=>f(next));}};
}
test('transport binds captured bearer, disables automatic stale 401 invalidation, releases subscription',async()=>{
  const f=fixture();const p=f.api.cofaceJson('/coface','POST',{a:1});
  assert.equal(f.last.opts.headers.get('Authorization'),'Bearer token');
  assert.equal(f.last.opts.cache,'no-store');assert.equal(f.last.settings.invalidateOnAuthFailure,false);
  assert.equal(f.last.opts.body,'{"a":1}');f.pending.resolve({json:async()=>({ok:true})});
  assert.equal((await p).ok,true);assert.equal(f.listeners,0);
});
test('late body after group switch is discarded even when fetch ignores abort',async()=>{
  const f=fixture();let body;const p=f.api.cofaceJson('/coface','GET',null);
  f.pending.resolve({json:()=>new Promise(resolve=>body=resolve)});await new Promise(resolve=>setImmediate(resolve));
  f.switch(user('g2','token2'));assert.equal(f.last.opts.signal.aborted,true);
  body({secret:'old'});await assert.rejects(p,{name:'AbortError'});assert.equal(f.listeners,0);
});
test('stale 401 cannot invalidate replacement session; current 401 can',async()=>{
  const f=fixture();const p=f.api.cofaceJson('/coface','GET',null);
  f.switch(user('g2','token2'));f.pending.reject({status:401,isAuthInvalidation:true});await assert.rejects(p,{name:'AbortError'});assert.equal(f.invalidations,0);
  const q=f.api.cofaceJson('/coface','GET',null);f.pending.reject({status:401,isAuthInvalidation:true});await assert.rejects(q);assert.equal(f.invalidations,1);
});
test('caller cancellation suppresses blob and no request with obsolete explicit identity',async()=>{
  const f=fixture();const controller=new AbortController();const p=f.api.cofaceResponse('/file',{method:'GET'},r=>r.blob(),controller);
  controller.abort();f.pending.resolve({blob:async()=>({old:true})});await assert.rejects(p,{name:'AbortError'});
  f.switch(user('g2','token2'));await assert.rejects(f.api.cofaceResponse('/auth',{method:'GET'},r=>r.json(),undefined,user()),{name:'AbortError'});
});
test('workspace keyed per verified scope; no role authority; mutation and file guards',()=>{
 const page=read(base+'index.tsx'),gate=read(base+'CofaceSessionGate.tsx'),dialog=read(base+'components/CofaceClaimDialog.tsx'),board=read(base+'components/CofaceClaimsBoard.tsx'),api=read(base+'api/cofaceApi.ts');
 assert.match(gate,/entitlements\?tenant=Focelda/);assert.match(gate,/grant\.revision === revision/);assert.match(page,/<CofaceWorkspace key=\{key\}/);
 assert.doesNotMatch(page,/details\?\.ruolo|multiRuolo|globalData/);assert.match(page,/claimDialogMode === "create" \? !canCreate : !canUpdate/);
 assert.match(page,/if \(!current\(\) \|\| !canManageAttachments\) throw/);
 assert.match(page,/if \(!current\(\)\) return;\s*if \(result.kind !== "blob"\)/);
 assert.match(board,/!canUpdate && <FDIconButton/);assert.match(dialog,/canManageAttachments \? <AttachmentsForm/);
 assert.match(page,/readOnlyFilesOpen && !canUpdate/);assert.match(api,/cofaceResponse<FetchFileResult/);assert.doesNotMatch(api,/\bFetchData\(/);
});
test('all exact history transitions anchored, mutation of approved live byte fails',()=>{
 const history=require('./coface-gn063c-history.json');const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
 for(const [file,row] of Object.entries(history)){
  const s=read(file);
  const approved=file===base+'index.tsx' ? s.replace('className="isolate shrink-0 pb-6"', 'className="pb-6"') : s;
  if(file===base+'index.tsx')assert.equal(s.split('className="isolate shrink-0 pb-6"').length,2);
  assert.equal(hash(row.historicalSource),row.historicalSha256);
  assert.equal(hash(approved),row.approvedLiveSha256);
  assert.notEqual(hash(approved+' '),row.approvedLiveSha256);
 }
});
