const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoAdaptive}=require('./adaptive-navigation-contract.cjs');
const {undoLightPassage}=require('./light-passage-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const nav='apps/nex-legacy/src/examples/Sidenav/';
const top='apps/nex-legacy/src/examples/Navbars/index.tsx';
const shell='apps/shell/src/shell/ShellLayout.tsx';
function load(f){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true,fileName:f});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports});return exports;}
const m=load(nav+'navigationModel.ts'), {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const panel=(key,name,route,extra={})=>({key,name,route,type:'visible',...extra});
const dashboard=panel('dashboard','Dashboard','/dashboard'), orders=panel('orders','Ordini','/ordini'), details=panel('detail','Dettaglio','/ordini/:id'), archive=panel('archive','Archivio','/ordini/archivio'), secret=panel('secret','Riservato','/secret',{hide:true}), redirect=panel('access','Access Builder','/access',{redirect:'/access-builder'});
const group={key:'commerce',name:'Commerciale',type:'nested',nested:{elements:[orders,details,archive,secret]}};
const routes=[dashboard,group,redirect,{key:'hidden',name:'Nascosto',type:'nested',hide:true,nested:[panel('h','Proibito','/h')]}];
const keys=nodes=>Array.from(nodes,n=>n.key);
test('adaptive navigation filters authorized hierarchy without introducing routes or exposing hidden children',()=>{
 assert.deepEqual(keys(m.filterNavigation(routes,'')),['dashboard','commerce','access']);
 const result=m.filterNavigation(routes,'ARCHIVIO');assert.deepEqual(keys(result),['commerce']);assert.deepEqual(keys(m.childrenOf(result[0])),['archive']);
 assert.deepEqual(keys(m.filterNavigation(routes,'Riservato')),[]);assert.deepEqual(keys(m.filterNavigation(routes,'Proibito')),[]);
 assert.deepEqual(keys(m.filterNavigation(routes,'commerciale')),['commerce']);assert.deepEqual(keys(m.childrenOf(m.filterNavigation(routes,'commerciale')[0])),['orders','detail','archive']);
 assert.deepEqual(keys(m.favoriteOptions(routes)),['dashboard','orders','detail','archive']);
 assert.deepEqual(keys(m.favoriteOptions([])),[]);
 assert.deepEqual(keys(m.filterNavigation([{key:'title',type:'title',title:'Sezione'},dashboard],'Dashboard')),['dashboard']);
});
test('active route trail resolves actual paths, static-over-parameter and nested deep links without prefix collision',()=>{
 assert.deepEqual(keys(m.activeTrail(routes,'/ordini/123')),['commerce','detail']);
 assert.deepEqual(keys(m.activeTrail(routes,'/ordini/archivio')),['commerce','archive']);
 assert.deepEqual(keys(m.activeTrail(routes,'/ordini')),['commerce','orders']);
 assert.deepEqual(keys(m.activeTrail(routes,'/ordinisecondari')),[]);
 assert.deepEqual(keys(m.activeTrail(routes,'/secret')),[]);assert.deepEqual(keys(m.activeTrail(routes,'/h')),[]);
 assert.equal(m.routeMatches('/ordini/1','/ordini/*'),true);assert.equal(m.routeMatches('/ordini/1','/'),false);
});
test('favorites are isolated by tenant/user/group, decode safely, and never reconstruct authorization from storage',()=>{
 const s=m.favoriteScope('tenant-a','u1','g1');assert.ok(s);assert.notEqual(s,m.favoriteScope('tenant-a','u1','g2'));assert.notEqual(s,m.favoriteScope('tenant-b','u1','g1'));assert.notEqual(s,m.favoriteScope('tenant-a','u2','g1'));assert.equal(m.favoriteScope('tenant-a','u1',null),null);
 const ids=m.decodeFavorites(JSON.stringify([m.routeId(orders),m.routeId(orders),m.routeId(secret),m.routeId(redirect),17,{},m.routeId(archive)]));
 assert.deepEqual(keys(m.authorizedFavorites(routes,ids)),['orders','archive']);assert.deepEqual(keys(m.authorizedFavorites([archive],ids)),['archive']);assert.deepEqual(keys(m.authorizedFavorites([],ids)),[]);
 assert.equal(m.decodeFavorites('{').length,0);assert.equal(m.decodeFavorites('{"admin":true}').length,0);assert.equal(m.decodeFavorites(JSON.stringify(Array.from({length:200},(_,i)=>String(i)))).length,100);
});
test('responsive drawer state is independent of desktop preference; flyouts and drawer use existing MUI focus/dismiss contracts',()=>{
 const hook=read(nav+'useResponsiveSidebar.tsx'),s=read(nav+'Sidebar.tsx'),drawer=read(nav+'SidebarContainer.tsx'),g=read(nav+'SidebarGroup.tsx'),n=read(top);
 assert.match(hook,/SIDEBAR_BREAKPOINT = 1280/);assert.match(hook,/matchMedia/);assert.match(hook,/removeEventListener\('change', update\)/);assert.doesNotMatch(hook,/setMiniSidenav|setSidebarOpen|localStorage/);
 assert.match(s,/const compact = !isMobile && miniSidenav/);assert.match(undoLightPassage(nav+'Sidebar.tsx',s),/isMobile \? close\(\) : setMiniSidenav\(dispatch, !miniSidenav\)/);assert.match(s,/if \(isMobile\) \{ close\(\); return; \}/);assert.match(s,/setMiniSidenav\(dispatch, next\)/);assert.match(s,/key=\{scope \?\? 'unscoped'\}/);
 assert.match(drawer,/<Drawer [^>]+open=\{open\} onClose=\{onClose\}/);assert.match(g,/<Popover [^>]+open=\{!!anchor\} anchorEl=\{anchor\} onClose=/);
 assert.match(drawer,/prefers-reduced-motion/);assert.match(g,/useNexReducedMotion\(\)/);assert.match(require('./functional-motion-contract.cjs').undoFunctionalMotion(nav+'SidebarGroup.tsx',g),/prefers-reduced-motion/);for(const f of [drawer,g])assert.doesNotMatch(f,/disableEnforceFocus|disableAutoFocus|disableRestoreFocus/);
 assert.match(n,/setSidebarOpen\(dispatch, !sidebarOpen\)/);assert.doesNotMatch(n,/window\.innerWidth/);
});
test('adaptive topbar keeps the original capabilities, callbacks, group switching, realtime counts and tour selectors',()=>{
 const live=read(top),s=require('./navigation-refinement-contract.cjs').undoNavigationRefinement(top,live),original=undoAdaptive(top,live);
 for(const marker of ['hasCap(CAPS.BUYER_ASSISTANT_USE)','hasCap(CAPS.USERS_ONLINE_VIEW)','onClick={() => setOpen(!open)}','badgeContent={aiUnreadCount}','onClick={handleOpenChat}','anchorEl={chatRef.current}','getAnchorRectFromElement(event.currentTarget)','source: "legacy-navbar-notifications"','onClick={() => setReleaseNotesMenu(true)}','ChangeSessionGroupContext({ userContext, setUserContext, abortController, groupId: group._id','if (menuAutoLock) return;','window as any).__fdUI','toggleMode("light")','toggleMode("dark")','<UserInfo menuRef={userMenuRef} open={() => setUserMenu(true)} status={userMenu} />']){assert.ok(original.includes(marker),marker);assert.ok(s.includes(marker),marker);}
 const user=read('apps/nex-legacy/src/examples/Navbars/components/userInfo.tsx');assert.match(user,/data-tour="global-tour-entry"/);assert.match(user,/onClick=\{open\}/);assert.match(user,/onKeyDown=/);
 const sidebar=read(nav+'Sidebar.tsx');assert.match(sidebar,/if \(!details \|\| navigationLoading \|\| navigationError\) return \[\]/);assert.match(sidebar,/if \(runtimeManaged\) return routes/);assert.match(sidebar,/Permission.RouteToShow/);
});
test('shell hidden mode has a stable content outlet; no new registered microfrontend, panel host or router',()=>{
 const s=read(shell),a=read('apps/nex-legacy/src/shell/AppShell.tsx');
 assert.match(s,/chromeMode !== "hidden" \? <ShellHeader/);assert.match(s,/chromeMode === "full"/);assert.equal((s.match(/\{children\}/g)||[]).length,1);assert.match(s,/<main className="nex-shell-adaptive-content nex-workspace-canvas">/);
 for(const p of [/toggleGlobalPanel\("chat"/,/toggleGlobalPanel\("notifications"/,/getAnchorRectFromElement\(event.currentTarget\)/,/toggleGlobalPanel\("profile"/])assert.match(s,p);
 assert.match(a,/hasSidebar=\{layout === "dashboard"\}/);assert.match(a,/navigationRuntimeManaged && !navigationLoading && !navigationError \? routes : \[\]/);assert.match(a,/<AILayout \/>/);assert.equal((a.match(/<DashboardNavbar/g)||[]).length,1);
 for(const f of ['apps/shell/src/root-config.ts','apps/shell/src/config/microfrontends.ts','apps/nex-legacy/src/runtime/navigation/legacyRouteBuilder.ts','apps/nex-legacy/src/legacy/LegacyRoutesHost.tsx'])assert.equal(contracts[f],undefined,f);
});
test('adaptive geometry uses one width contract and semantic CSS, not new Tailwind color utilities',()=>{
 const css=read(nav+'adaptiveNavigation.css');assert.match(css,/--nex-navigation-expanded: 264px; --nex-navigation-compact: 64px/);assert.match(css,/--nex-navigation-width: var\(--nex-navigation-expanded\)/);assert.match(css,/--nex-navigation-offset: var\(--nex-navigation-expanded\)/);assert.match(css,/--nex-navigation-offset: var\(--nex-navigation-compact\)/);assert.match(css,/@media \(max-width: 1279.98px\)[^\n]+--nex-navigation-offset: 0px/);
 assert.match(read('apps/nex-legacy/src/examples/LayoutContainers/DashboardLayout/index.tsx'),/nex-adaptive-content nex-adaptive-offset/);assert.match(read(top),/nex-adaptive-topbar/);assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
});
test('all approved P03 source changes parse, reverse exactly and reject mutation',()=>{
 for(const [f,c] of Object.entries(contracts)){const s=read(f),before=undoAdaptive(f,s);assert.equal(undoAdaptive(f,s.replace(/\n/g,'\r\n')),before,f);assert.throws(()=>undoAdaptive(f,s+'\n'),f);if(/\.tsx?$/.test(f)){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true);assert.equal(ast.parseDiagnostics.length,0,f);}}
 for(const [f,from,to] of [[nav+'Sidebar.tsx','if (runtimeManaged) return routes','if (!runtimeManaged) return routes'],[nav+'navigationModel.ts','!node.hide','node.hide'],[top,'!hasSidebar &&','hasSidebar &&'],[shell,'chromeMode !== "hidden"','chromeMode === "hidden"']]){const s=read(f);assert.ok(s.includes(from));assert.throws(()=>undoAdaptive(f,s.replace(from,to)));}
});
function lum(hex){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`adaptive navigation ${mode}/${accent}: CSS tokens resolve and text/action contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];for(const f of [nav+'adaptiveNavigation.css','apps/shell/src/shell/adaptiveShell.css'])for(const x of read(f).matchAll(/var\((--nex-color-[\w-]+)\)/g))assert.ok(t[x[1]],`${f} ${x[1]}`);
 for(const [a,b] of [['text-primary','surface'],['text-secondary','surface'],['text-secondary','surface-subtle'],['text-secondary','bg-app'],['accent-ink','accent-soft'],['text-primary','surface-elevated'],['warning','surface'],['info','surface']])assert.ok(ratio(v(a),v(b))>=4.5,`${mode}/${accent} ${a}/${b}`);
 assert.ok(ratio(v('focus-ring'),v('surface'))>=3);assert.ok(ratio(v('border-strong'),v('bg-app'))>=3);
});
