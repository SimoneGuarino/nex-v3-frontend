const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/stocks/payments');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
const panel='ui.panel.pagamenti.view', filter='legacy.pagamenti.admin_filters.view';
function load(file,deps){
 let source=read(file).replace(/import\.meta\.env/g,'env');
 let js;
 try{
  const ts=require('typescript');
  const result=ts.transpileModule(source,{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
  assert.equal((result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
  js=result.outputText;
 }catch(e){
  if(e.code!=='MODULE_NOT_FOUND'||process.env.NEX_GN071C_OFFLINE!=='1')throw e;
  js=require('node:module').stripTypeScriptTypes(source,{mode:'transform'})
   .replace(/^import \{ ([^}]+) \} from (['"][^'"]+['"]);?$/gm,'const { $1 } = require($2);')
   .replace(/^export (async )?function (\w+)/gm,(_,a,n)=>'exports.'+n+' = '+(a||'')+'function '+n);
 }
 const exports={};
 new Function('require','exports','env','window',js)(n=>{assert.ok(Object.hasOwn(deps,n),n);return deps[n]},exports,{VITE_API_ADMIN:'/admin'},{location:{origin:'https://nex.invalid'}});
 return exports;
}
const authority=load('authority.ts',{'authz/caps':{CAPS:{PAGAMENTI_ADMIN_FILTERS_VIEW:filter}}});
const identity={userId:'actor',groupId:'active',groupKey:'group'};
const effective={tenant:'Focelda',userId:'actor',activeGroupId:'active',activeGroupKey:'group',caps:[panel,filter],globalCaps:[panel,filter],denied:[]};
test('payments filter requires panel and global action from same active group, not role',()=>{
 const resolve=(v,has=()=>true)=>authority.resolvePaymentsAccess(v,identity,has);
 assert.deepEqual(resolve(effective),{canView:true,canFilterByAgent:true});
 for(const v of [{...effective,globalCaps:[panel]},{...effective,denied:[{permission:filter}]},{...effective,caps:[panel]}])assert.equal(resolve(v).canFilterByAgent,false);
 assert.equal(resolve({...effective,activeGroupId:'other'}).canView,false);
 assert.equal(resolve({...effective,activeGroupKey:'other'}).canView,false);
 assert.equal(resolve({...effective,tenant:'IOT'}).canView,false);
 assert.equal(resolve(effective,c=>c===panel).canFilterByAgent,false);
 assert.equal(resolve({...effective,globalCaps:[filter]}).canFilterByAgent,false);
});
test('session identity changes with active group, cap and version; legacy-only detail fails',()=>{
 const user={token:'token',details:{_id:'actor',ruolo:'Admin',authz:{tenant:'Focelda',activeGroupId:'active',activeGroupKey:'group',caps:[panel,filter],version:'1'}}};
 const k=authority.paymentsIdentity(user).key;
 assert.notEqual(authority.paymentsIdentity({...user,details:{...user.details,authz:{...user.details.authz,caps:[panel]}}}).key,k);
 assert.notEqual(authority.paymentsIdentity({...user,details:{...user.details,authz:{...user.details.authz,activeGroupId:'other'}}}).key,k);
 assert.equal(authority.paymentsIdentity({token:'token',details:{_id:'actor',ruolo:'Admin'}}),null);
});
test('advanced lookup calls same API only from 2 chars, bounded to 20 with explicit purpose',async()=>{
 const calls=[];const m=load('api/agentLookup.ts',{'./session':{paymentsJson:async(...a)=>{calls.push(a);return{items:[{codici:{agente:'GGR'}},{codici:{agente:' '}}]}}}});
 const ctrl=new AbortController(), user={token:'token'};
 assert.deepEqual(await m.searchPaymentsAgents(' A ',ctrl,user),[]);assert.equal(calls.length,0);
 assert.deepEqual(await m.searchPaymentsAgents(' GGR ',ctrl,user),[{codici:{agente:'GGR'}}]);
 const [url,method,body,controller,actor]=calls[0]; const u=new URL(url);
 assert.equal(u.pathname,'/admin/glbs-rt/agents/search');assert.equal(u.searchParams.get('query'),'GGR');assert.equal(u.searchParams.get('limit'),'20');assert.equal(u.searchParams.get('purpose'),'payments');
 assert.equal(method,'GET');assert.equal(controller,ctrl);assert.equal(actor,user);
});
test('agent rows deduplicate by code and retain selected label outside remote results',()=>{
 const m=load('api/agentLookup.ts',{'./session':{}});
 assert.deepEqual(m.buildPaymentAgentOptions([{codici:{agente:' ggr '},nome:'Mario',cognome:'Rossi'},{codici:{agente:'GGR'}},{codici:{agente:'FAN'}}],'CFA','CFA - Carlo'),[
  {value:'GGR',label:'GGR - Mario Rossi'},{value:'FAN',label:'FAN'},{value:'CFA',label:'CFA - Carlo'}
 ]);
});
test('filter uses remote FDSelect, abort/debounce, no legacy role or global directory; scope remount clears selection',()=>{
 const f=read('filters/index.tsx'), i=read('index.tsx'), g=read('PaymentsSessionGate.tsx'), session=read('api/session.ts');
 assert.doesNotMatch(f,/CheckAdminPermissions|globalData|Amministrativo|\.ruolo/);
 assert.match(f,/\{canFilterByAgent &&/);assert.match(f,/onSearchChange=\{setAgentSearch\}/);assert.match(f,/clearable/);
 assert.match(f,/window\.setTimeout/);assert.match(f,/controller\.abort\(\)/);assert.match(f,/prevClientNoLongerMatches\(val, prev\.ccd, filtersData\)/);
 assert.match(i,/<PaymentsScope key=\{key\}/);assert.match(i,/canFilterByAgent \? selected : \{ \.\.\.selected, acd: null \}/);
 assert.doesNotMatch(i,/paymentsUserConnected|paymentsData/);
 const history=require('./financial-gn-transition-history.json'), hash=v=>require('node:crypto').createHash('sha256').update(v.replace(/\r\n/g,'\n')).digest('hex');
 for(const source of ['index.tsx','filters/index.tsx']){const entry=history['apps/nex-legacy/src/layouts/stocks/payments/'+source];assert.equal(hash(read(source)),entry.approvedLiveSha256);assert.equal(hash(entry.historicalSource),entry.historicalSha256);}
 assert.match(g,/entitlements\?tenant=Focelda/);assert.match(session,/subscribeSessionSnapshot/);assert.match(session,/cache: "no-store"/);
});
