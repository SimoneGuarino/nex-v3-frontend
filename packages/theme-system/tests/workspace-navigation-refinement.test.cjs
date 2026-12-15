const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoNavigationRefinement}=require('./navigation-refinement-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const nav='apps/nex-legacy/src/examples/Sidenav/';
const navbar='apps/nex-legacy/src/examples/Navbars/index.tsx';
function load(f,modules={},globals={}){
 const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true,fileName:f});
 assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
 vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.hasOwn(modules,n),n);return modules[n];},...globals});return exports;
}
const el=(type,props,...children)=>({type,props:props||{},children});
const walk=(n,fn)=>{if(!n||typeof n!=='object')return [];return [...(fn(n)?[n]:[]),...(n.children||[]).flatMap(x=>Array.isArray(x)?x.flatMap(y=>walk(y,fn)):walk(x,fn))];};
function actionsFixture(){
 let allowed=true,open=false,count=4,requests=0,before=0;const caps=[],sets=[];const Button=()=>null,Icon=()=>null,Badge=()=>null,React={createElement:el,Fragment:'fragment',useContext:()=>({open,setOpen:v=>sets.push(v),aiUnreadCount:count})};
 const a=load(nav+'NavigationActions.tsx',{react:React,'@mui/material/Badge':Badge,'@nex/fd-ui':{FDButton:Button,FDIconButton:Icon},'context/AIContext':{AIContext:{}},'authz/useAuthz':{useAuthz:()=>({hasCap:c=>{caps.push(c);return allowed;}})},'authz/caps':{CAPS:{BUYER_ASSISTANT_USE:'buyer.use'}},'@nex/shared-platform':{requestCommandCenter:()=>requests++},'./navigationActions.css':{}});
 return {a,Button,Icon,Badge,caps,sets,requests:()=>requests,before:()=>before,onBeforeOpen:()=>before++,setAllowed:v=>allowed=v,setOpen:v=>open=v,setCount:v=>count=v};
}
test('P08.0 shared NEX AI entry retains the exact capability, state toggle and unread badge in expanded and compact modes',()=>{
 const f=actionsFixture();f.setAllowed(false);assert.equal(f.a.NavigationAIEntry({}),null);assert.equal(f.caps.at(-1),'buyer.use');assert.equal(f.sets.length,0);
 f.setAllowed(true);let n=f.a.NavigationAIEntry({onBeforeOpen:f.onBeforeOpen});assert.equal(n.type,f.Button);assert.equal(n.props['aria-expanded'],false);assert.match(n.props['aria-label'],/4 non letti/);assert.equal(walk(n,x=>x.type===f.Badge&&x.props.badgeContent===4).length,1);n.props.onClick();assert.equal(f.before(),1);assert.deepEqual(f.sets,[true]);
 f.setOpen(true);n=f.a.NavigationAIEntry({compact:true});assert.equal(n.props['aria-expanded'],true);assert.match(n.props.className,/is-icon-only/);assert.equal(walk(n,x=>x.type===f.Badge&&x.props.badgeContent===4).length,1);assert.equal(walk(n,x=>x.props.className==='nex-navigation-ai-label').length,0);n.props.onClick();assert.deepEqual(f.sets,[true,false]);
 f.setCount(0);assert.equal(f.a.NavigationAIEntry({}).props['aria-label'],'NEX AI');
});
test('P08.0 shared Command button uses existing request event, shortcut metadata and explicit mobile handoff',()=>{
 const f=actionsFixture(),n=f.a.NavigationCommandButton({});assert.equal(n.type,f.Icon);assert.equal(n.props['aria-keyshortcuts'],'Control+K Meta+K');assert.equal(n.props.type,'button');n.props.onClick();assert.equal(f.requests(),1);let handoff=0;f.a.NavigationCommandButton({onRequest:()=>handoff++}).props.onClick();assert.equal(handoff,1);assert.equal(f.requests(),1);
});
test('P08.0 actual sidebar owns tools, uses FDInput, retains filtering and keeps sidebarless fallback only',()=>{
 const s=read(nav+'Sidebar.tsx'),n=read(navbar),a=read(nav+'NavigationActions.tsx');assert.match(s,/<FDInput id="nex-nav-filter" type="search" variant="filled"[^\n]*value=\{query\} onChange=\{event => setQuery\(event.target.value\)\} disabled=\{loading \|\| !!error\}/);assert.match(s,/filterNavigation\(routes, compact \? '' : query\)/);assert.match(s,/<label htmlFor="nex-nav-filter">Moduli<\/label>/);assert.match(s,/compact \? <NavigationCommandButton onRequest=\{onCommand\}/);assert.match(s,/<NavigationAIEntry compact=\{compact\} onBeforeOpen=\{onNavigate\}/);assert.match(n,/\{!hasSidebar && <><NavigationCommandButton\/><NavigationAIEntry compact\/><\/>\}/);assert.doesNotMatch(n,/CommandSearchIcon|canUseBuyerAssistant|nex-adaptive-ai-button/);assert.equal((n.match(/<NavigationCommandButton/g)||[]).length,1);assert.match(a,/if \(!hasCap\(CAPS.BUYER_ASSISTANT_USE\)\) return null/);assert.match(a,/setOpen\(!open\)/);assert.match(a,/badgeContent=\{aiUnreadCount\}/);assert.doesNotMatch(a,/fetch\(|localStorage|setAiScope|setAiPresentationMode/);
});
test('P08.0 mobile drawer delays command dispatch until exit, cancels stale handoffs and retains overlay guards',()=>{
 const s=read(nav+'Sidebar.tsx'),d=read(nav+'SidebarContainer.tsx'),c=read('apps/shell/src/commands/CommandCenter.tsx');assert.match(s,/if \(!isMobile\) \{ requestCommandCenter\(\); return; \}/);assert.match(s,/if \(!sidebarOpen\) return;\s*pendingCommand.current = true;\s*close\(\)/);assert.match(s,/if \(!pendingCommand.current\) return;\s*pendingCommand.current = false;\s*commandFrame.current = requestAnimationFrame\(\(\) => \{\s*commandFrame.current = null;\s*requestCommandCenter\(\)/);assert.match(s,/useLayoutEffect\(\(\) => \(\) => \{[\s\S]*?cancelAnimationFrame\(commandFrame.current\)[\s\S]*?\[location.pathname, isMobile, userContext\?\.details, userContext\?\.token\]\)/);assert.match(s,/onClose=\{\(\) => \{ cancelCommand\(\); close\(\); \}\} onExited=\{onDrawerExited\}/);assert.match(d,/SlideProps=\{\{ onExited \}\}/);assert.doesNotMatch(d,/disableEnforceFocus|disableAutoFocus|disableRestoreFocus/);assert.match(c,/if \(dialog.current\?\.open \|\| hasOtherOverlay\(\)\) return false/);assert.match(c,/node\.showModal\(\)/);
});
test('P08.0 all navigation refinements reverse exactly and reject mutation, with no route host or Tailwind edits',()=>{
 for(const [f,c] of Object.entries(contracts)){const s=read(f),before=undoNavigationRefinement(f,s);assert.equal(undoNavigationRefinement(f,s.replace(/\n/g,'\r\n')),before);assert.throws(()=>undoNavigationRefinement(f,s+'\n/* drift */'));if(c.before!==null)assert.equal(undoNavigationRefinement(f,before,false),before);if(f.endsWith('.tsx'))assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);}
 assert.equal(Object.keys(contracts).length,5);assert.ok(Object.keys(contracts).every(f=>f.startsWith(nav)||f===navbar));
 const f=nav+'NavigationActions.tsx',s=read(f);assert.throws(()=>undoNavigationRefinement(f,s.replace('hasCap(CAPS.BUYER_ASSISTANT_USE)','true')));assert.throws(()=>undoNavigationRefinement(navbar,read(navbar).replace('!hasSidebar &&','hasSidebar &&')));
});
test('P08.0 filter and Light Signature use canonical tokens, visible keyboard focus and no continuous animation',()=>{
 const css=read(nav+'navigationActions.css');assert.match(css,/grid-template-columns: minmax\(0, 1fr\) var\(--nex-navigation-tool-height\)/);assert.match(css,/border: 1px solid transparent/);assert.match(css,/var\(--nex-gradient-signature\) border-box/);assert.match(css,/outline: 2px solid var\(--nex-color-focus-ring\)/);assert.match(css,/prefers-reduced-motion: reduce/);assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(|animation:[^;]*infinite|border-strong/i);
 const t=load('packages/theme-system/src/tokens.ts').getSemanticThemeTokens;
 for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){const p=t({mode,accent});for(const m of css.matchAll(/var\((--nex-(?:color|gradient)-[\w-]+)\)/g))assert.ok(p[m[1]],`${mode}/${accent} ${m[1]}`);}
});
