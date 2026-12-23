const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../../apps/nex-legacy/src/components/UI/panels/customersPanel');
const read=f=>fs.readFileSync(path.join(base,f),'utf8').replace(/\r\n/g,'\n');
function load(f,deps){
 const source=read(f);let js;
 try{
  const ts=require('typescript'),r=ts.transpileModule(source,{fileName:f,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
  assert.equal((r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);js=r.outputText;
 }catch(e){
  if(e.code!=='MODULE_NOT_FOUND'||process.env.NEX_GN072A_OFFLINE!=='1')throw e;
  const names=[];js=require('node:module').stripTypeScriptTypes(source,{mode:'transform'}).replace(/^import \{ ([^}]+) \} from (['"][^'"]+['"]);?$/gm,'const { $1 } = require($2);')
    .replace(/^export (async )?function (\w+)/gm,(_,a,n)=>{names.push(n);return (a||'')+'function '+n;})
    .replace(/^export const (\w+) =/gm,'const $1 = exports.$1 =')+'\n'+names.map(n=>'exports.'+n+'='+n+';').join('\n');
 }
 const exports={};new Function('require','exports',js)(n=>{assert.ok(Object.hasOwn(deps,n),n);return deps[n]},exports);return exports;
}
const user={token:'session',details:{authz:{caps:['ui.panel.clienti.view']}}};
function fixture(){
 let current=true,identity='group-a',value={offset:0,limit:50,total:1,items:[{CDCLI:'001234',IMPMO:-37.2}]},gate=null,calls=[];
 const api=load('helpers/paymentsDetailAccess.ts',{'layouts/stocks/payments/authority':{paymentsIdentity:u=>u?{key:identity}:null},'layouts/stocks/payments/api/session':{isPaymentsSessionCurrent:()=>current,paymentsJson:async(...a)=>{calls.push(a);if(gate)await gate;if(value instanceof Error)throw value;return value}}});
 return {api,calls,set current(v){current=v},set identity(v){identity=v},set value(v){value=v},set gate(v){gate=v}};
}
const run=(f,ofs=0,sort,ctrl=new AbortController(),code='001234')=>f.api.readCustomerPayments(user,'/stocks/',code,ctrl,ofs,sort);
test('customer panel capability alone uses canonical transport, explicit client, page and leading zeros',async()=>{
 const f=fixture(),ctrl=new AbortController(),r=await run(f,0,undefined,ctrl);
 const [url,method,body,controller,actor]=f.calls[0];
 assert.equal(url,'/stocks/pagamenti?ccli=001234&ofs=0&limit=50');assert.equal(method,'GET');assert.equal(body,null);assert.equal(controller,ctrl);assert.equal(actor,user);
 assert.equal(r.total,1);assert.equal(r.items[0].IMPMO,-37.2);assert.equal(r.nextOfs,1);assert.equal(r.scopeKey,f.api.customerPaymentsScope(user,'001234'));
});
test('sort and pagination are sent explicitly without agent override or company widening',async()=>{
 const f=fixture();f.value={offset:50,limit:50,total:51,items:[{CLIFO:'001234',IMPMO:12}]};
 const r=await run(f,50,{sortField:'IMPMO',sortDirection:'desc'});assert.equal(r.nextOfs,51);
 assert.equal(f.calls[0][0],'/stocks/pagamenti?ccli=001234&ofs=50&limit=50&sortField=IMPMO&sortDirection=desc');
});
test('valid empty is distinct from malformed totals, wrong client, invalid amounts or inconsistent page',async()=>{
 const f=fixture();f.value={offset:0,limit:50,total:0,items:[]};assert.equal((await run(f)).total,0);
 for(const v of [{items:[]},{offset:0,limit:50,total:3,items:[]},{offset:0,limit:50,total:null,items:[]},{offset:0,limit:50,total:1,items:[{CDCLI:'009999',IMPMO:2}]},{offset:0,limit:50,total:1,items:[{CDCLI:'001234',IMPMO:null}]},{offset:1,limit:50,total:0,items:[]}]){
  f.value=v;await assert.rejects(run(f),/non valida/);
 }
});
test('malformed client, offset, missing session and caller cancellation never issue a request',async()=>{
 const f=fixture();await assert.rejects(run(f,0,undefined,new AbortController(),'x'),e=>e.name==='AbortError');
 await assert.rejects(run(f,-1),/non valida/);
 const ctrl=new AbortController();ctrl.abort();await assert.rejects(run(f,0,undefined,ctrl),e=>e.name==='AbortError');
 f.current=false;await assert.rejects(run(f),e=>e.name==='AbortError');assert.equal(f.calls.length,0);
});
test('group change and abort reject even a delayed successful response; keys distinguish clients',async()=>{
 const f=fixture();let release;f.gate=new Promise(r=>release=r);
 const before=f.api.customerPaymentsScope(user,'001234');assert.notEqual(before,f.api.customerPaymentsScope(user,'001235'));
 const p=run(f);f.identity='group-b';assert.notEqual(before,f.api.customerPaymentsScope(user,'001234'));release();await assert.rejects(p,e=>e.name==='AbortError');
 let release2;f.gate=new Promise(r=>release2=r);const ctrl=new AbortController();const q=run(f,0,undefined,ctrl);ctrl.abort();release2();await assert.rejects(q,e=>e.name==='AbortError');
});
test('403 and 503 remain errors; never converted into empty successful data',async()=>{
 const f=fixture();
 for(const [status,category] of [[403,'forbidden'],[503,'unavailable'],[500,'error']]){
  f.value=Object.assign(new Error('failure'),{status});await assert.rejects(run(f),e=>f.api.customerPaymentsFailure(e)===category);
 }
});
test('initial load and detail use same reader; stale or duplicate requests and stale parent update are guarded',()=>{
 const f=read('fetchdata/index.ts'),s=read('sections/Payments.tsx'),i=read('index.tsx');
 const p=f.slice(f.indexOf('const paymentsPromise'),f.indexOf('const quotesPromise'));
 assert.match(p,/readCustomerPayments\(userContext/);assert.doesNotMatch(p,/FetchData/);
 assert.match(s,/readCustomerPayments\(userContext/);assert.doesNotMatch(s,/FetchData/);
 assert.match(s,/nextOfs !== cursorRef.current/);assert.match(s,/pending.current\?\.abort\(\)/);
 assert.match(s,/props.details.scopeKey !== scopeKey/);assert.match(s,/onDataChange\?\.\(\{ scopeKey, failure:/);
 assert.match(i,/prev.paymentsDetails\?\.scopeKey === payload.scopeKey/);
 assert.match(s,/!details\?\.scopeKey/);
});
test('footer accurately labels loaded amounts and shows N.d. on failed/reset data; exact historical source remains guarded',()=>{
 const s=read('sections/Payments.tsx'),f=read('components/CustomersPanelPaymentsFooter.tsx');
 assert.match(s,/imponibile: failure \|\| tableLoading \? null/);assert.match(f,/Imponibile movimenti mostrati/);assert.match(f,/stats.imponibile === null \? "N.d."/);
 const {historicalAccounting}=require('./accounting-gn072a-contract.cjs'),history=require('./accounting-gn072a-history.json');
 const file='apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Payments.tsx';
 assert.equal(historicalAccounting(file,s),history[file].historicalSource);assert.throws(()=>historicalAccounting(file,s+'\n// drift'),/unregistered/);
});
