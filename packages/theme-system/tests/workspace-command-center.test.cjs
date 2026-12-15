const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoCommandCenter}=require('./command-center-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const model='packages/shared-platform/src/commandCenter.ts';
const ui='apps/shell/src/commands/CommandCenter.tsx';
const css='apps/shell/src/commands/commandCenter.css';
const source='apps/nex-legacy/src/runtime/navigation/LegacyCommandSource.tsx';
function load(f,modules={},globals={}){
 const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true,fileName:f});
 assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
 vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.hasOwn(modules,n),n);return modules[n];},...globals});return exports;
}
function fixture(){
 const window=new EventTarget();window.location={pathname:'/legacy/ordini'};
 const details={_id:'user-1',stato:{ultimoAccesso:'set'},authz:{tenant:'tenant',activeGroupId:'g1',resources:[],caps:[]}};
 const state={session:{token:'token',details,issuedAt:1},stored:JSON.parse(JSON.stringify(details)),token:'token'};
 const session={readSharedSessionSnapshot:()=>state.session,readToken:()=>state.token,readStoredUserDetails:()=>state.stored};
 const module=()=>load(model,{'./session':session},{window,Event});
 return {window,details,state,module,m:module()};
}
const node=(key,route,extra={})=>({key,name:key,type:'visible',component:()=>null,route,...extra});
const keys=items=>Array.from(items,x=>x.label);
test('P06 concrete navigation excludes redirects, unbound paths, invalid URL segments and hidden groups',()=>{
 const {m}=fixture();const tree=[node('home','/'),{key:'group',name:'Commerciale',type:'nested',nested:{elements:[node('Ordini','/ordini'),node('id','/ordini/:id'),node('splat','/x/*'),node('dup','/ORDINI'),node('redirect','/access',{redirect:'/access-builder'}),node('secret','/secret',{hide:true}),node('no registry','/x',{component:undefined})]}},{key:'hidden',name:'Hidden',hide:true,type:'nested',nested:[node('hidden child','/child')]},node('external','//evil.com'),node('traversal','/foo/../x'),node('encoded','/%2e%2e'),node('search','/x?q=1'),node('hash','/x#h'),node('backslash','/x\\evil')];
 const routes=m.collectCommandRoutes(tree);assert.deepEqual(keys(routes),['home','Ordini']);assert.equal(routes[0].path,'/legacy');assert.equal(routes[1].path,'/legacy/ordini');assert.equal(routes[1].context,'Commerciale');assert.equal(m.concreteLegacyPath('/foo-bar/a_1/'),'/legacy/foo-bar/a_1');
});
test('P06 search is accent-insensitive, multi-token, stable and prioritizes direct labels',()=>{
 const {m}=fixture();const items=[{id:'a',label:'Ordini',context:'Gestione',kind:'module'},{id:'b',label:'Gestione ordini',context:'Commerciale',kind:'module'},{id:'c',label:'Profilo',context:'Preferenze',kind:'action'},{id:'d',label:'Società',context:'Anagrafica',kind:'module'}];
 assert.deepEqual(keys(m.searchCommandItems(items,'ordini')),['Ordini','Gestione ordini']);assert.deepEqual(keys(m.searchCommandItems(items,'gestione ordini')),['Gestione ordini','Ordini']);assert.deepEqual(keys(m.searchCommandItems(items,'societa')) ,['Società']);assert.deepEqual(keys(m.searchCommandItems(items,'no match')),[]);assert.equal(m.searchCommandItems(items,'',2).length,2);
});
test('P06 cross-bundle source lifecycle is document scoped and old cleanup cannot remove replacement',()=>{
 const {m,module,details,window}=fixture();const copy=module();let changes=0,requests=0;
 const stop=copy.subscribeCommandSource(()=>changes++);window.addEventListener(copy.COMMAND_CENTER_REQUEST,()=>requests++);
 assert.equal(copy.readLegacyCommandRoutes('/legacy'),null);const old=m.registerLegacyCommandSource('token',details,[node('a','/a')]);assert.deepEqual(keys(copy.readLegacyCommandRoutes('/legacy')),['a']);
 const next=m.registerLegacyCommandSource('token',details,[node('b','/b')]);old();assert.deepEqual(keys(copy.readLegacyCommandRoutes('/legacy')),['b']);
 copy.requestCommandCenter();assert.equal(requests,1);next();assert.equal(copy.readLegacyCommandRoutes('/legacy'),null);assert.equal(changes,3);stop();
});
test('P06 group refresh, logout, token change and stale cross-tab details fail closed at lookup',()=>{
 const {m,details,state}=fixture();const cleanup=m.registerLegacyCommandSource('token',details,[node('a','/a')]);
 assert.equal(m.readLegacyCommandRoutes('/legacy').length,1);state.stored.authz.activeGroupId='other';assert.equal(m.readLegacyCommandRoutes('/legacy'),null);state.stored.authz.activeGroupId='g1';
 state.session={...state.session,details:{...details,authz:{...details.authz}}};assert.equal(m.readLegacyCommandRoutes('/legacy'),null);state.session={token:'token',details,issuedAt:1};
 details.authz.caps.push('changed');state.stored.authz.caps.push('changed');assert.equal(m.readLegacyCommandRoutes('/legacy'),null);
 state.token='new';assert.equal(m.readCommandSession(),null);state.token='token';state.session=null;assert.equal(m.readCommandSession(),null);cleanup();
});
test('P06 no navigation outside active Legacy and no caller mutation of authorized routes',()=>{
 const {m,details,window}=fixture();const cleanup=m.registerLegacyCommandSource('token',details,[node('a','/a')]);const copy=m.readLegacyCommandRoutes('/legacy');copy[0].path='/legacy/forbidden';assert.equal(m.readLegacyCommandRoutes('/legacy')[0].path,'/legacy/a');
 assert.equal(m.readLegacyCommandRoutes('/access-builder'),null);window.location.pathname='/access-builder';assert.equal(m.readLegacyCommandRoutes('/legacy'),null);window.location.pathname='/legacy-other';assert.equal(m.readLegacyCommandRoutes('/legacy-other'),null);cleanup();
});
test('P06 reset or missing active scope never produces a command session',()=>{
 const {m,details,state}=fixture();details.stato.ultimoAccesso='';assert.equal(m.readCommandSession(),null);details.stato.ultimoAccesso='set';details.authz.activeGroupId=null;assert.equal(m.readCommandSession(),null);state.token=null;assert.equal(m.readCommandSession(),null);
});
test('P06 actual Shell host is authenticated, uses existing navigation/panels and re-resolves before execution',()=>{
 const app=read('apps/shell/src/shell/App.tsx'),s=read(ui),legacy=read('apps/nex-legacy/src/App.tsx'),bridge=read(source);
 assert.match(app,/<AuthGate>\s*<CommandCenter \/>\s*<ShellLayout>/);assert.equal((app.match(/<CommandCenter \/>/g)||[]).length,1);
 assert.match(legacy,/<AppShell[\s\S]*?<LegacyCommandSource[\s\S]*?routes=\{effectiveRoutes\}[\s\S]*?!navigationRuntime\.failedClosed[\s\S]*?\{shellContent\}/);
 assert.match(bridge,/return registerLegacyCommandSource\(token, details, routes\)/);
 assert.match(s,/availableItems\(window\.location\.pathname\)\?\.find\(item => item\.id === id\)/);assert.match(s,/navigateToPath\(current\.path\)/);assert.match(s,/openGlobalPanel\("notifications"/);assert.match(s,/setMode\("dark"\)/);
 assert.doesNotMatch(s,/fetch\(|localStorage|sessionStorage|window\.location\.href\s*=/);
 assert.match(read('apps/shell/src/shell/ShellLayout.tsx'),/aria-keyshortcuts="Control\+K Meta\+K"[^\n]*onClick=\{requestCommandCenter\}/);
 const nav='apps/nex-legacy/src/examples/Navbars/index.tsx';assert.match(require('./navigation-refinement-contract.cjs').undoNavigationRefinement(nav,read(nav)),/aria-keyshortcuts="Control\+K Meta\+K"[^\n]*onClick=\{requestCommandCenter\}/);assert.match(read('apps/nex-legacy/src/examples/Sidenav/NavigationActions.tsx'),/aria-keyshortcuts="Control\+K Meta\+K"[^\n]*onClick=\{onRequest\}/);
});
test('P06 modal and shortcuts support native focus containment, IME, existing overlays and cleanup',()=>{
 const s=read(ui);for(const r of [/node\.showModal\(\)/,/input\.current\?\.focus\(\)/,/onCancel=\{event => \{ event\.preventDefault\(\); close\(\); \}\}/,/if \(editable\(event\.target\)\) return/,/event\.isComposing/,/hasOtherOverlay\(\)/,/unsubscribeSource\(\)/,/subscribeSessionSnapshot\(close\)/,/SESSION_EVENTS\.invalidated, close/,/aria-activedescendant=/,/role="listbox"/,/event\.key === "Enter"/,/event\.key === "ArrowDown"/])assert.match(s,r);
 assert.match(read(css),/@media \(prefers-reduced-motion: reduce\)/);assert.doesNotMatch(read(css),/#[0-9a-f]{3,8}\b|rgba?\(/i);
});
test('P06 existing integration edits are exactly reversible, parse and reject unexpected mutations',()=>{
 for(const f of Object.keys(contracts)){const s=read(f),before=undoCommandCenter(f,s);assert.equal(undoCommandCenter(f,s.replace(/\n/g,'\r\n')),before);assert.throws(()=>undoCommandCenter(f,s+'\n// drift'));}
 for(const f of [...Object.keys(contracts),model,ui,source])assert.equal(ts.createSourceFile(f,read(f),ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,f);
});
const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const geometry=load('packages/theme-system/src/fdEvolutionTokens.ts');
const {fdEvolutionStyles}=load('packages/theme-system/src/fdEvolutionPresentation.ts',{'./fdEvolutionTokens':geometry});
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`P06 ${mode}/${accent}: all command presentation variables have canonical definitions`,()=>{
 const tokens={...getSemanticThemeTokens({mode,accent}),...fdEvolutionStyles[':root']};
 for(const m of read(css).matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(tokens[m[1]],m[1]);
});
