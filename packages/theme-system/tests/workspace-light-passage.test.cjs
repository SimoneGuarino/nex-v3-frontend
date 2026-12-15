const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoLightPassage}=require('./light-passage-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const nav='apps/nex-legacy/src/examples/Sidenav/';
function load(f,globals={}) { const exports={}; const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true,fileName:f}); assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);vm.runInNewContext(out.outputText,{exports,...globals});return exports; }
const model=load(nav+'navigationModel.ts'), {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
test('Light Passage exact source reversals preserve P03 postimages and reject unapproved mutations',()=>{
 for(const [f,c] of Object.entries(contracts)){const s=read(f),before=undoLightPassage(f,s);assert.equal(undoLightPassage(f,s.replace(/\n/g,'\r\n')),before,f);assert.throws(()=>undoLightPassage(f,s+'\n'),f);if(/\.tsx?$/.test(f)){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true);assert.equal(ast.parseDiagnostics.length,0,f);}}
 for(const [f,from,to] of [[nav+'Sidebar.tsx','if (runtimeManaged) return routes','if (!runtimeManaged) return routes'],[nav+'SidebarGroup.tsx','unmountOnExit',''],[nav+'Sidebar.tsx','if (isMobile) { close(); return; }',''],[nav+'adaptiveNavigation.css','var(--nex-gradient-signature)','#fff']]) {const s=read(f);assert.ok(s.includes(from));assert.throws(()=>undoLightPassage(f,s.replace(from,to)));}
});
test('submenu restores MUI height transition with exit lifetime, accessible caret and reduced motion',()=>{
 const s=read(nav+'SidebarGroup.tsx');assert.match(s,/import Collapse from '@mui\/material\/Collapse'/);assert.match(require('./functional-motion-contract.cjs').undoFunctionalMotion(nav+'SidebarGroup.tsx',s),/<Collapse in=\{open\} timeout=\{reduceMotion \? 0 : \{ enter: 240, exit: 200 \}\}/);assert.match(s,/timeout=\{\{ enter: getFunctionalMotionSpec\("overlay", reduceMotion\)\.durationMs, exit: getFunctionalMotionSpec\("dismiss", reduceMotion\)\.durationMs \}\}/);assert.match(s,/mountOnEnter unmountOnExit/);assert.match(s,/aria-expanded=\{open\}/);assert.match(s,/aria-controls=\{!compact && open \? childrenId : undefined\}/);assert.match(s,/aria-hidden=\{!open \|\| undefined\}/);assert.match(s,/!open \? \{ inert: "" \}/);assert.match(s,/\[active, locationKey\]/);assert.match(require('./functional-motion-contract.cjs').undoFunctionalMotion(nav+'SidebarGroup.tsx',s),/<Popover transitionDuration=\{reduceMotion \? 0 : "auto"\}/);assert.match(s,/<Popover transitionDuration=\{getFunctionalMotionSpec\("overlay", reduceMotion\)\.durationMs\}/);assert.doesNotMatch(s,/disableEnforceFocus|disableAutoFocus|disableRestoreFocus/);
});
test('desktop mode persistence is strictly scoped and never writes on resize or mobile close',()=>{
 const a=model.favoriteScope('a','u','g'),b=model.favoriteScope('a','u','g2');assert.notEqual(model.navigationModeScope(a),model.navigationModeScope(b));assert.notEqual(model.navigationModeScope(a),a);assert.equal(model.navigationModeScope(null),null);assert.equal(model.navigationModeScope('foreign'),null);
 for(const v of [null,'','true','false','expanded','{','COMPACT'])assert.equal(model.decodeNavigationMode(v),false);assert.equal(model.decodeNavigationMode('compact'),true);for(const v of [true,false])assert.equal(model.decodeNavigationMode(model.encodeNavigationMode(v)),v);
 const s=read(nav+'Sidebar.tsx');assert.match(s,/useLayoutEffect\(\(\) => \{\s*if \(!modeScope\) return;/);assert.match(s,/decodeNavigationMode\(localStorage.getItem\(modeScope\)\)/);assert.match(s,/\[modeScope, dispatch\]/);assert.match(s,/if \(isMobile\) \{ close\(\); return; \}[\s\S]*?localStorage.setItem\(modeScope, encodeNavigationMode\(next\)\)/);assert.doesNotMatch(read(nav+'useResponsiveSidebar.tsx'),/localStorage|setMiniSidenav/);
});
// Deterministic hook harness: execute the hook with explicit render/effect lifecycle and fake timers.
function hookHarness(initial){
 let ref,state,initialized=false,previousDeps,cleanup,pending,dirty=false,seq=0;const timers=new Map();
 const React={useRef:v=>ref??(ref={current:v}),useState:v=>{if(!initialized){state=v;initialized=true;}return [state,next=>{if(next!==state){state=next;dirty=true;}}];},useEffect:(fn,deps)=>{if(!previousDeps||!deps.every((d,i)=>d===previousDeps[i])){previousDeps=deps;pending=fn;}}};
 const window={setTimeout(fn,ms){timers.set(++seq,{fn,ms});return seq;},clearTimeout:id=>timers.delete(id)};
 const {useNavigationPassage,NAVIGATION_PASSAGE_MS}=load(nav+'useNavigationPassage.ts',{require:name=>{assert.equal(name,'react');return React;},window});
 function render(id){let result;do{dirty=false;result=useNavigationPassage(id);if(pending){const effect=pending;pending=null;cleanup?.();cleanup=effect();}}while(dirty);return result;}
 function flush(){for(const [id,t] of [...timers]){timers.delete(id);assert.equal(t.ms,NAVIGATION_PASSAGE_MS);t.fn();}}
 return {render,flush,timers,initial:render(initial)};
}
test('one-shot passage ignores hydration and same-module renders, cancels rapid changes and expires',()=>{
 const h=hookHarness(null);assert.equal(h.initial,undefined);assert.equal(h.render('dashboard'),undefined);assert.equal(h.render('dashboard'),undefined);assert.equal(h.timers.size,0);
 assert.equal(h.render('orders'),'orders');assert.equal(h.timers.size,1);assert.equal(h.render('orders'),'orders');assert.equal(h.timers.size,1);
 assert.equal(h.render('mepa'),'mepa');assert.equal(h.timers.size,1);h.flush();assert.equal(h.render('mepa'),undefined);assert.equal(h.timers.size,0);
 assert.equal(h.render('orders'),'orders');assert.equal(h.render(null),undefined);assert.equal(h.timers.size,0);assert.equal(h.render('dashboard'),undefined);
});
test('passage belongs to canonical active destination or compact ancestor, not a second pinned row',()=>{
 const s=read(nav+'Sidebar.tsx'),item=read(nav+'SidebarItem.tsx'),group=read(nav+'SidebarGroup.tsx');assert.match(s,/useNavigationPassage\(selectedId\)/);assert.match(s,/!pinned && selectedId === key \? passage : undefined/);assert.match(s,/!pinned && rail && current.length > 1 && routeId\(current\[0\]\) === key/);assert.match(s,/renderRoutes\(pinned, false, true\)/);assert.match(s,/false, pinned \|\| rail/);assert.match(item,/active && passageKey && <span key=\{passageKey\} className="nex-adaptive-passage" aria-hidden="true"/);assert.match(group,/active && compact && passageKey/);
});
test('signature uses canonical gradient only; hover, marker, spatial motion and reduced-motion remain semantic',()=>{
 const s=read(nav+'adaptiveNavigation.css');assert.match(s,/background: var\(--nex-gradient-signature\)/);assert.match(s,/box-shadow: inset 3px 0 var\(--nex-color-accent\)/);assert.match(s,/pointer-events: none/);assert.match(require('./functional-motion-contract.cjs').undoFunctionalMotion(nav+'adaptiveNavigation.css',s),/animation: nex-navigation-light-passage 600ms/);assert.match(s,/animation: nex-navigation-light-passage var\(--nex-fd-motion-signature\)/);assert.doesNotMatch(s,/animation:[^;]*infinite|#[0-9a-f]{3,8}\b|rgba?\(/i);assert.match(s,/transition: width var\(--nex-navigation-motion-spatial\)/);assert.match(s,/transition: margin-left var\(--nex-navigation-motion-spatial\)/);assert.match(s,/transition: padding-left var\(--nex-navigation-motion-spatial\)/);assert.match(s,/prefers-reduced-motion: reduce/);assert.match(s,/focus-within .nex-adaptive-star/);assert.match(s,/hover: hover\) and \(pointer: fine/);
 for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){const t=getSemanticThemeTokens({mode,accent});assert.ok(t['--nex-gradient-signature']);for(const m of s.matchAll(/var\((--nex-color-[\w-]+)\)/g))assert.ok(t[m[1]],`${mode}/${accent} ${m[1]}`);}
});
