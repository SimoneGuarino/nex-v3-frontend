const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const prefix='apps/access-builder/src/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(source,modules={}){
    const exports={}; const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
    assert.equal(code.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(code.outputText,{exports,require:n=>modules[n]});return exports;
}
const {selectionRect,selectIntersecting,moveSelection,resourceTree,isProtectedResource,detachableResources}=load(read(prefix+'engine/canvas/graphInteraction.ts'));
const plain=x=>JSON.parse(JSON.stringify(x));
const nodes=[{id:'a',rect:{left:10,top:10,right:50,bottom:40}},{id:'b',rect:{left:55,top:10,right:95,bottom:40}},{id:'c',rect:{left:120,top:120,right:160,bottom:160}}];
test('Graph First marquee normalizes all four drag directions and intersects actual client bounds',()=>{
    for(const [a,b] of [[{x:0,y:0},{x:75,y:45}],[{x:75,y:0},{x:0,y:45}],[{x:75,y:45},{x:0,y:0}],[{x:0,y:45},{x:75,y:0}]]) assert.deepEqual(plain(selectIntersecting(selectionRect(a,b),nodes)),['a','b']);
    assert.deepEqual(plain(selectIntersecting(selectionRect({x:96,y:0},{x:110,y:45}),nodes)),[]);
    assert.deepEqual(plain(selectIntersecting(selectionRect({x:51,y:0},{x:75,y:45}),nodes,['c','a','c'])),['c','a','b']);
});
test('Graph First group move applies equal world deltas at every supported zoom without mutating originals',()=>{
    const before={a:{x:10,y:15},b:{x:500,y:-40}};
    for(const z of [.35,.65,1,1.5,2.25]){const next=moveSelection(before,137,-42,z);assert.equal(next.b.x-next.a.x,490);assert.equal(next.b.y-next.a.y,-55);assert.equal(next.a.x,Math.round(10+137/z));}
    assert.deepEqual(before,{a:{x:10,y:15},b:{x:500,y:-40}});assert.deepEqual(plain(moveSelection(before,1,1,0)),{});
});
const resource=(id,key,parentKey,type='PANEL',extra={})=>({_id:id,key,parentKey,type,appId:'legacy',name:key,status:'ACTIVE',permission:'p.'+key,...extra});
const graph=[resource('a','Commerciale',null,'GROUP'),resource('b','Quotazioni','Commerciale'),resource('c','Agent','Quotazioni','ACTION'),resource('d','Orfano','missing'),resource('e','Altro','Commerciale','PANEL',{appId:'shell'}),resource('f','cycle1','cycle2'),resource('g','cycle2','cycle1'),resource('h','Disabilitata','Commerciale','PANEL',{status:'DISABLED'})];
test('Graph First explorer retains disabled and orphan resources, separates app identities, and safely traverses cycles',()=>{
    const rows=resourceTree(graph,new Set(),'');assert.equal(rows.length,graph.length);assert.equal(new Set(rows.map(r=>r.resource._id)).size,graph.length);
    assert.equal(rows.find(r=>r.resource._id==='c').depth,2);assert.equal(rows.find(r=>r.resource._id==='e').depth,0);
    assert.ok(rows.some(r=>r.resource._id==='h'));
    const closed=resourceTree(graph,new Set(['a']),'');assert.ok(!closed.some(r=>['b','c','h'].includes(r.resource._id)));
    assert.deepEqual(plain(resourceTree(graph,new Set(['a']),'agent').map(r=>r.resource._id)),['a','b','c']);
});
test('Graph First detach excludes roots, inactive and protected resources without changing permissions',()=>{
    const protectedNode=resource('p','system','Commerciale','PANEL',{context:{system:true}}),publicNode=resource('q','public','Commerciale','PANEL',{context:{alwaysVisible:true}});
    assert.equal(isProtectedResource(protectedNode),true);assert.equal(isProtectedResource(publicNode),true);
    const before=JSON.stringify(graph);assert.deepEqual(plain(detachableResources([...graph,protectedNode,publicNode],['a','b','c','h','p','q']).map(r=>r._id)),['b','c']);assert.equal(JSON.stringify(graph),before);
});
test('Graph First App exact reversal retains P05.6 historical fixture and rejects unapproved mutation',()=>{
    const {undoGraphFirst,contract}=require('./graph-first-contract.cjs'),f=prefix+'App.tsx',s=read(f);
    const old=undoGraphFirst(f,s);assert.equal(undoGraphFirst(f,s.replace(/\n/g,'\r\n')),old);assert.throws(()=>undoGraphFirst(f,s+'// drift'));
    assert.match(old,/setActivePanel\("navigation"\)/);assert.match(s,/GraphOverlay title="Esplora risorse"/);
});
test('Graph First actual graph wires pointer capture, marquee and group drag to the existing layout persistence, not parent changes',()=>{
    const s=read(prefix+'components/NavigationResourcesCanvas.tsx');
    for(const p of [/setPointerCapture\(event.pointerId\)/,/selectIntersecting\(selectionRect\(gesture.start, end\), gesture.nodes, gesture.base\)/,/getBoundingClientRect\(\)/,/scheduleNodeTransforms\(moveSelection\(drag.startPositions/,/commitPositions\(\)/,/onLayoutPositionsChange\?\.\(next\)/,/onPointerCancel=\{event => cancelGesture\(event.pointerId\)\}/,/scheduleNodeTransforms\(drag.startPositions\)/,/event.detail !== 0/,/event.code === "Space"/])assert.match(s,p);
    const drag=s.slice(s.indexOf('const handlePointerMove'),s.indexOf('const cancelGesture'));assert.doesNotMatch(drag,/onSetParent\(|onClearParent\(|onDisableResource\(/);
});
test('Graph First actual panels do not resize the canvas; explorer and graph share selected resource; creation preserves existing contracts',()=>{
    const app=read(prefix+'App.tsx'),css=read(prefix+'graphFirst.css'),inspector=read(prefix+'components/NavigationResourceInspectorPanel.tsx');
    for(const p of [/onSelectResources=\{selectNavigationResources\}/,/onSelect=\{selectFromExplorer\}/,/setExplorerOpen\(value => !value\)/,/onCreateResource=\{payload =>/])assert.match(app,p);
    assert.match(css,/\.ab-graph-overlay\s*\{\s*position: absolute/);assert.match(css,/#mfe-content-root \.ab-workspace/);assert.match(inspector,/onCreateResource\(normalizedCreateDraft\(createDraft\)\)/);assert.match(inspector,/onUpdateResource\(selectedResource._id, draft\)/);
});
test('Graph First contextual detach and disable require an explicit draft confirmation and revalidate identity; delete remains unavailable',()=>{
    const s=read(prefix+'components/NavigationResourcesCanvas.tsx');for(const p of [/role="toolbar"/,/FDConfirmationDialog open=\{!!actionRequest\}/,/r.appId === target.appId/,/r.key === target.key/,/\(r.parentKey \?\? null\) === target.parentKey/,/current.some\(r => !r\)/,/onClearParent\(r.id\)/,/onDisableResource\(r.id\)/,/ariaLabel="Eliminazione definitiva non disponibile" disabled/])assert.match(s,p);
    assert.doesNotMatch(s,/NAV_RESOURCE_DELETE|onDeleteResource/);
});
test('Graph First real draft publishing rejects fixture success and missing or incomplete server acknowledgement; preserves draft on rejection',async()=>{
    const api=read(prefix+'api/accessBuilderApi.ts');const start=api.indexOf('export async function publishAccessBuilderChanges'),end=api.indexOf('export function buildBuilderCanvasLayoutChange',start);const body=api.slice(start,end);
    assert.doesNotMatch(body,/withMockFallback/);
    const compiled=ts.transpileModule(body,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
    const exports={};let result={ok:true,applied:2,revision:'2'},calls=0,fail=false;
    vm.runInNewContext(compiled,{exports,accessUrl:p=>p,normalizeConflictError:e=>{throw e;},requestJson:async()=>{calls++;if(fail)throw Error('offline');return result;}});
    const publish=exports.publishAccessBuilderChanges,changes=[{},{}];
    await assert.rejects(publish(changes,'Focelda',undefined),/revisione/);assert.equal(calls,0);
    assert.deepEqual(await publish(changes,'Focelda','1'),result);for(const bad of [{ok:true,applied:2},{ok:true,applied:1,revision:'2'},{ok:false,applied:2,revision:'2'},null]){result=bad;await assert.rejects(publish(changes,'Focelda','1'),/non verificabile/);}
    fail=true;await assert.rejects(publish(changes,'Focelda','1'),/offline/);
    const hook=read(prefix+'hooks/useAccessBuilderState.ts'),publishHook=hook.slice(hook.indexOf('const publish = useCallback'));assert.match(publishHook,/await publishAccessBuilderChanges[\s\S]*setPendingChanges\(\[\]\)/);assert.match(publishHook,/setPublishError/);assert.match(publishHook,/refreshSnapshot\(true\)/);
});
test('Graph First all changed TS and TSX parse; CSS uses only existing theme colors',()=>{
    const files=['App.tsx','components/NavigationResourceExplorer.tsx','components/NavigationResourceInspectorPanel.tsx','components/NavigationResourcesCanvas.tsx','engine/canvas/graphInteraction.ts','api/accessBuilderApi.ts','hooks/useAccessBuilderState.ts'];
    for(const f of files){const s=read(prefix+f);assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true).parseDiagnostics.length,0,f);}
    const css=read(prefix+'graphFirst.css'),{getSemanticThemeTokens}=load(read('packages/theme-system/src/tokens.ts'));
    assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
    for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){const tokens=getSemanticThemeTokens({mode,accent});for(const name of css.match(/--nex-color-[a-z-]+/g))assert.ok(tokens[name],`${mode}/${accent}: ${name}`);}
});
