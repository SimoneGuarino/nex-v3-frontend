const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoContextCommands}=require('./context-command-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const model='packages/shared-platform/src/commandCenter.ts',ui='apps/shell/src/commands/CommandCenter.tsx';
const mepa='apps/nex-legacy/src/layouts/mepaTools/index.tsx',quot='apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx',hook='apps/nex-legacy/src/runtime/navigation/useContextCommands.ts';
function fixture(){
 const window=new EventTarget();window.location={pathname:'/legacy/commerciale/gare_mepa_ai'};
 const details={_id:'user-1',stato:{ultimoAccesso:'set'},authz:{tenant:'tenant',activeGroupId:'g1',resources:[],caps:[]}};
 const state={session:{token:'token',details,issuedAt:1},stored:JSON.parse(JSON.stringify(details)),token:'token'};
 const session={readSharedSessionSnapshot:()=>state.session,readToken:()=>state.token,readStoredUserDetails:()=>state.stored};
 const out=ts.transpileModule(read(model),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true,fileName:model});
 assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
 const module=()=>{const exports={};vm.runInNewContext(out.outputText,{exports,require:n=>{assert.equal(n,'./session');return session;},window,Event});return exports;};
 const m=module(),p=window.location.pathname;
 const node=(key,route,extra={})=>({key,name:key,type:'visible',component:()=>null,route,...extra});
 const route=()=>m.registerLegacyCommandSource('token',details,[node('mepa','/commerciale/gare_mepa_ai'),node('quot','/commerciale/quotazioni')]);
 return {window,details,state,module,m,p,route,node};
}
const cmd=(id,run,extra={})=>({id:'context:mepa:'+id,label:id,context:'MEPA',kind:'action',run,...extra});
const ids=items=>Array.from(items,x=>x.id);
test('P06.3 context metadata and callbacks are separated and scoped to current authorized route',()=>{
 const {m,p,details,route,window,module}=fixture();const copy=module(),calls=[];const stop=m.registerContextCommands('mepa',p,'token',details,[cmd('refresh',q=>calls.push(q))]);
 assert.equal(copy.readContextCommands(p).length,0);const nav=route();const items=copy.readContextCommands(p);assert.deepEqual(ids(items),['context:mepa:refresh']);assert.equal('run' in items[0],false);
 items[0].id='tampered';assert.equal(copy.executeContextCommand(p,'tampered',''),false);assert.equal(copy.executeContextCommand(p,'context:mepa:refresh',''),true);assert.deepEqual(calls,['']);
 window.location.pathname='/legacy/commerciale/quotazioni';assert.equal(copy.executeContextCommand(p,'context:mepa:refresh',''),false);window.location.pathname=p;nav();assert.equal(copy.readContextCommands(p).length,0);stop();
});
test('P06.3 old context cleanup cannot remove a replacement and unmount removes commands',()=>{
 const {m,p,details,route,module}=fixture();const nav=route(),copy=module();let old=0,newer=0;const a=m.registerContextCommands('mepa',p,'token',details,[cmd('refresh',()=>old++)]);const b=copy.registerContextCommands('mepa',p,'token',details,[cmd('refresh',()=>newer++)]);a();assert.equal(m.executeContextCommand(p,'context:mepa:refresh',''),true);assert.equal(old,0);assert.equal(newer,1);b();assert.equal(m.executeContextCommand(p,'context:mepa:refresh',''),false);nav();
});
test('P06.3 token, tenant, group, in-place capability mutation and source refresh reject old context',()=>{
 const {m,p,details,state,route}=fixture();route();let calls=0;m.registerContextCommands('mepa',p,'token',details,[cmd('refresh',()=>calls++)]);const exec=()=>m.executeContextCommand(p,'context:mepa:refresh','');assert.equal(exec(),true);
 state.stored.authz.activeGroupId='other';assert.equal(exec(),false);state.stored.authz.activeGroupId='g1';state.stored.authz.tenant='other';assert.equal(exec(),false);state.stored.authz.tenant='tenant';
 state.token='new';assert.equal(exec(),false);state.token='token';state.session={...state.session,details:{...details}};assert.equal(exec(),false);state.session={token:'token',details,issuedAt:1};details.authz.caps.push('changed');state.stored.authz.caps.push('changed');assert.equal(exec(),false);assert.equal(calls,1);
});
test('P06.3 query is explicit, bounded and forwarded only to a currently mounted search action',()=>{
 const {m,p,details,route}=fixture();route();const calls=[];m.registerContextCommands('mepa',p,'token',details,[cmd('search',q=>calls.push(q),{queryPrefix:'gara'})]);
 for(const q of ['', 'CIG ABC','gara:', 'gara: a','gara: '+ 'a'.repeat(81),'gara: abc\u0000def','quotazione: abc']) assert.equal(m.executeContextCommand(p,'context:mepa:search',q),false,q);
 assert.equal(m.executeContextCommand(p,'context:mepa:search',' GARA: CIG 123 '),true);assert.deepEqual(calls,['CIG 123']);
 const items=m.readContextCommands(p);assert.equal(m.searchWorkspaceCommands(items,'gara: CIG 123',[])[0].label,'search: CIG 123');assert.equal(m.searchWorkspaceCommands(items,'',[]).length,0);
});
test('P06.3 recent history retains only IDs, bounded and re-resolved against the available catalog',()=>{
 const {m,state,details}=fixture();const h=m.createCommandHistory();for(let i=0;i<10;i++)h.remember('a'+i);assert.equal(h.read().length,8);h.remember('a4');assert.equal(h.read()[0],'a4');
 const regular=['a1','a4','a9'].map(id=>({id,label:id,context:'x',kind:'action'}));assert.deepEqual(ids(m.searchWorkspaceCommands(regular,'',h.read())),['a4','a9','a1']);assert.deepEqual(ids(m.searchWorkspaceCommands(regular,'a1',h.read())),['a1']);
 state.stored.authz.activeGroupId='other';assert.equal(h.read().length,0);state.stored.authz.activeGroupId='g1';h.remember('a4');state.session={...state.session,details:{...details}};assert.equal(h.read().length,0);h.remember('a9');h.clear();assert.equal(h.read().length,0);
});
test('P06.3 actual MEPA and Quotazioni adapters reuse protected controllers and visible action predicates',()=>{
 const a=read(mepa),b=read(quot),s=read(ui),h=read(hook);assert.match(a,/mode !== "M3" \|\| !availableViews.includes\(view\)/);assert.match(a,/queryPrefix: "gara", run: setQuery/);assert.match(a,/canCreateTender=\{canCreateTender\}/);assert.match(a,/canUseAi = isReady && hasCap\(CAPS.BUYER_ASSISTANT_USE\)/);assert.match(a,/canUseAi \? \[\{ id: "context:mepa:ai"/);assert.match(a,/useContextCommands\("mepa", "\/legacy\/commerciale\/gare_mepa_ai"/);
 assert.match(b,/!isAuthzReady \|\| view !== "main" \|\| tour.isOpen/);assert.match(b,/runAdvancedSearch\(query, buildApiFilters\(\)\)/);assert.match(b,/isAgent && visibilityMode === "OPERATIONAL" \?/);assert.match(b,/canManageDelegations \? \[/);assert.match(b,/useContextCommands\("quotations", "\/legacy\/commerciale\/quotazioni"/);
 assert.match(h,/useLayoutEffect/);assert.match(h,/return registerContextCommands\(owner, path, token, details, commands\)/);assert.match(s,/openedSession.current.details/);assert.match(s,/executeContextCommand\(window.location.pathname, current.id, query\)/);assert.match(s,/!current.queryPrefix/);assert.match(s,/subscribeSessionSnapshot\(clearHistory\)/);assert.doesNotMatch(s,/fetch\(|localStorage|sessionStorage/);
});
test('P06.3 existing quotation caches and MEPA portfolio revalidation include active group and tenant',()=>{
 const a=read('apps/nex-legacy/src/layouts/quotazioni/hook/useQuotation.ts'),b=read('apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaTenderListController.ts');
 const scope=a.slice(a.indexOf('const cacheScopeKey'),a.indexOf('const [storedSnapshot]'));for(const key of ['authz?.tenant','authz?.activeGroupId','authz?.caps','authz?.version'])assert.ok(scope.includes(key),key);assert.match(a,/securityScope: cacheScopeKey/);assert.match(b,/user\?\.details\?\.authz\?\.tenant, user\?\.details\?\.authz\?\.activeGroupId, version/);assert.match(b,/getTenderPortfolio\(/);
});
test('P06.3 exact source reversal, mutation rejection and TypeScript parse for all application edits',()=>{
 for(const f of Object.keys(contracts)){const s=read(f),before=undoContextCommands(f,s);assert.equal(undoContextCommands(f,s.replace(/\n/g,'\r\n')),before);assert.throws(()=>undoContextCommands(f,s+'\n// drift'));}
 for(const f of [...Object.keys(contracts),hook])assert.equal(ts.createSourceFile(f,read(f),ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,f);
});
