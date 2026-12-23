const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../../apps/nex-legacy/src/components/UI/panels/customersPanel');
const read=f=>fs.readFileSync(path.join(base,f),'utf8').replace(/\r\n/g,'\n');
function load(f,deps){
 const source=read(f).replace(/import\.meta\.env/g,'env');let js;
 try{
  const ts=require('typescript'),r=ts.transpileModule(source,{fileName:f,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
  assert.equal((r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);js=r.outputText;
 }catch(e){
  if(e.code!=='MODULE_NOT_FOUND'||process.env.NEX_GN072A_OFFLINE!=='1')throw e;
  const names=[];js=require('node:module').stripTypeScriptTypes(source,{mode:'transform'}).replace(/^import \{ ([^}]+) \} from (['"][^'"]+['"]);?$/gm,'const { $1 } = require($2);')
    .replace(/^export (async )?function (\w+)/gm,(_,a,n)=>{names.push(n);return (a||'')+'function '+n;})
    .replace(/^export const (\w+) =/gm,'const $1 = exports.$1 =')+'\n'+names.map(n=>'exports.'+n+'='+n+';').join('\n');
 }
 const exports={};new Function('require','exports','env',js)(n=>{assert.ok(Object.hasOwn(deps,n),n);return deps[n]},exports,{VITE_API_CUSTOMERSFIDO:'/fido/'});return exports;
}
const panel='ui.panel.clienti.view',all='legacy.customers.accounting.read.all',exportCap='customers.accounting.deadlines.export';
const user={token:'token',details:{_id:'u',authz:{tenant:'Focelda',activeGroupId:'g',activeGroupKey:'group',caps:[panel,all,exportCap]}}};
const identity={userId:'u',groupId:'g',groupKey:'group',tenant:'Focelda'};
const grants={tenant:'Focelda',userId:'u',activeGroupId:'g',activeGroupKey:'group',customerScope:'OWNED',caps:[panel,exportCap],globalCaps:[panel,exportCap],denied:[]};
function fixture(){
 let responseGate=null,current=true,auth=grants,mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',filename='test.xlsx',calls=[];
 const deps={'authz/policies/fido':{fidoIdentity:()=>identity},'layouts/fido/shared/fidoTransport':{isFidoSessionCurrent:()=>current,
  fidoResponse:async(u,url,method,body,ref,consume)=>{
   calls.push({u,url,method,body,controller:ref.current});
   if(!consume){if(responseGate)await responseGate;return auth;}
   return consume({headers:new Headers({'content-type':mime,'content-disposition':'attachment; filename="'+filename+'"'}),blob:async()=>new Blob(['xlsx'])});
  }}};
 const api=load('helpers/accountingAccess.ts',deps);
 return {api,calls,set responseGate(v){responseGate=v},set current(v){current=v},set auth(v){auth=v},set mime(v){mime=v},set filename(v){filename=v}};
}
test('local and effective unconditional capabilities, explicit DENY, context and MEPA scope guard export',()=>{
 const {api}=fixture();
 assert.deepEqual(api.resolveAccountingAccess(grants,user),{read:true,exportDeadlines:true});
 for(const v of [{...grants,denied:[{permission:exportCap}]},{...grants,globalCaps:[panel]},{...grants,activeGroupId:'other'},{...grants,activeGroupKey:'other'},{...grants,tenant:'IOT'}]) assert.equal(api.resolveAccountingAccess(v,user).exportDeadlines,false);
 const scoped={...grants,customerScope:'OWNED_AND_MEPA_CHANNELS',caps:[all,exportCap],globalCaps:[all,exportCap]};
 assert.equal(api.resolveAccountingAccess(scoped,user).read,false);
 assert.equal(api.resolveAccountingAccess({...scoped,customerScope:'OWNED'},user).exportDeadlines,true);
});
test('fresh authorization before XLSX POST; explicit client and company, sanitized file name',async()=>{
 const f=fixture(),ctrl=new AbortController();const r=await f.api.downloadAccountingDeadlines(user,'/fido/','/auth/','001234','iot',ctrl);
 assert.equal(r.filename,'test.xlsx');assert.equal(f.calls[0].url,'/auth/entitlements?tenant=Focelda');
 assert.equal(f.calls[1].url,'/fido/customers/deadlines/export?cmp=1');assert.deepEqual(f.calls[1].body,{cliente:'001234'});assert.equal(f.calls[1].controller,ctrl);
 f.filename='../test.xlsx';assert.equal((await f.api.downloadAccountingDeadlines(user,'/fido/','/auth/','001234','focelda',ctrl)).filename,'customer_statement_focelda.xlsx');
});
test('denied export, malformed client or stale session never issue export POST',async()=>{
 const f=fixture(),ctrl=new AbortController();f.auth={...grants,globalCaps:[panel]};
 await assert.rejects(f.api.downloadAccountingDeadlines(user,'/fido','/auth','001234','iot',ctrl),e=>e.status===403);assert.equal(f.calls.length,1);
 await assert.rejects(f.api.downloadAccountingDeadlines(user,'/fido','/auth','x','iot',ctrl));assert.equal(f.calls.length,1);
 f.current=false;await assert.rejects(f.api.accountingJson(user,'/fido/a','GET',null,ctrl),e=>e.name==='AbortError');assert.equal(f.calls.length,1);
});
test('non-XLSX result rejected; failure categories distinguish forbidden, unavailable, error',async()=>{
 const f=fixture();f.mime='application/json';
 await assert.rejects(f.api.downloadAccountingDeadlines(user,'/fido','/auth','001234','focelda',new AbortController()),/non XLSX/);
 assert.equal(f.api.accountingFailure({status:403}),'forbidden');assert.equal(f.api.accountingFailure({status:503}),'unavailable');assert.equal(f.api.accountingFailure({status:500}),'error');
});
test('legacy fetch removed from statement requests; explicit business and pagination preserved, malformed data never becomes fake success',async()=>{
 let value={items:[],totale:0,summary:{saldoPartita:0,saldoComplessivo:0}},calls=[];
 const m=load('helpers/fetchUtils.ts',{'./accountingAccess':{accountingStatementRead:async(...a)=>{calls.push(a);return value}},'./panelUtils':{ensureTrailingSlash:v=>v,buildQueryString:o=>'?'+new URLSearchParams(o)}});
 const args={userContext:user,customerCode:'001234',business:'iot',abortController:new AbortController()};
 const p=await m.fetchCustomerDeadlinesByBusiness(args);assert.equal(p.summary.saldoPartita,0);assert.equal(p.total,0);
 assert.match(calls[0][1],/customers\/deadlines\?cliente=001234&cmp=1/);
 value={items:[],totale:0,summary:{saldoPartita:null,saldoComplessivo:0}};
 assert.equal((await m.fetchCustomerStatementPaginatedByBusiness({...args,view:'statement'})).summary,null);
 value={error:'offline'};await assert.rejects(m.fetchCustomerDeadlinesByBusiness(args),/non valida/);
});
test('UI binds capability and session, removes stale amounts and uses exact approved history',()=>{
 const s=read('sections/Statement.tsx'),f=read('fetchdata/index.ts'),u=read('helpers/fetchUtils.ts');
 assert.doesNotMatch(s,/FetchFileData/);assert.doesNotMatch(u,/FetchData/);assert.match(s,/\{canExport && \(/);assert.match(s,/Scarica scadenze Excel/);assert.doesNotMatch(s,/activeView !== "deadlines"/);
 assert.match(s,/accountingFailureText\(selectedFailure\)/);assert.match(s,/saldoPartita === undefined \? "N.d."/);
 assert.match(s,/downloadAbortRef.current\?\.abort\(\)/);assert.match(f,/fetchCustomerDeadlinesByBusiness\(\{\s+userContext,/);
 const history=require('./accounting-gn072a-history.json'),{historicalAccounting}=require('./accounting-gn072a-contract.cjs');
 for(const [file,e] of Object.entries(history)){const rel=file.split('customersPanel/')[1],live=read(rel);assert.equal(historicalAccounting(file,live),e.historicalSource);assert.throws(()=>historicalAccounting(file,live+'\n// drift'),/unregistered/);}
});

test('statement concurrent reads share only the same session and complete URL; settled reads are fresh',async()=>{
 const f=fixture();let release;f.responseGate=new Promise(r=>release=r);
 const url='/fido/customers/statement?cliente=001234&cmp=0&ofs=0&limit=50';
 const a=f.api.accountingStatementRead(user,url,new AbortController());
 const b=f.api.accountingStatementRead(user,url,new AbortController());
 const c=f.api.accountingStatementRead(user,url.replace('cmp=0','cmp=1'),new AbortController());
 const d=f.api.accountingStatementRead({...user},url,new AbortController());
 const e=f.api.accountingStatementRead(user,url.replace('ofs=0','ofs=50'),new AbortController());
 const g=f.api.accountingStatementRead(user,url.replace('statement','provisions'),new AbortController());
 assert.equal(f.calls.length,5);release();await Promise.all([a,b,c,d,e,g]);
 await f.api.accountingStatementRead(user,url,new AbortController());assert.equal(f.calls.length,6);
});
test('one consumer abort does not cancel the other; all abort cancels the shared transport',async()=>{
 const f=fixture();let release;f.responseGate=new Promise(r=>release=r);
 const a=new AbortController(),b=new AbortController(),c=new AbortController();
 const x=f.api.accountingStatementRead(user,'/fido/a',a),y=f.api.accountingStatementRead(user,'/fido/a',b);
 a.abort();await assert.rejects(x,e=>e.name==='AbortError');assert.equal(f.calls[0].controller.signal.aborted,false);
 b.abort();await assert.rejects(y,e=>e.name==='AbortError');assert.equal(f.calls[0].controller.signal.aborted,true);
 const z=f.api.accountingStatementRead(user,'/fido/a',c);assert.equal(f.calls.length,2);
 release();await z;
});
test('stale session cannot receive shared data or reuse a settled result',async()=>{
 const f=fixture();let release;f.responseGate=new Promise(r=>release=r);
 const x=f.api.accountingStatementRead(user,'/fido/a',new AbortController());
 const y=f.api.accountingStatementRead(user,'/fido/a',new AbortController());
 f.current=false;release();await Promise.all([assert.rejects(x,e=>e.name==='AbortError'),assert.rejects(y,e=>e.name==='AbortError')]);
 await assert.rejects(f.api.accountingStatementRead(user,'/fido/a',new AbortController()),e=>e.name==='AbortError');
 assert.equal(f.calls.length,1);
});
test('selection handlers do not issue eager GETs and repeated pagination cannot append twice',()=>{
 const s=read('sections/Statement.tsx');
 const handlers=s.slice(s.indexOf('const handleBusinessChange'),s.indexOf('const handleLoadMore'));
 assert.doesNotMatch(handlers,/loadDataset|fetchCustomer/);
 assert.match(s,/if \(ofs > 0 && currentPayload.nextOfs !== ofs\) return prev/);
 assert.match(s,/if \(datasetAbortRef.current\[datasetKey\] && !datasetAbortRef.current\[datasetKey\]\?\.signal.aborted\) return/);
});
