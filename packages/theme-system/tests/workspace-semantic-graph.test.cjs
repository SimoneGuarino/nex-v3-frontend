const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const src='apps/access-builder/src/';
async function load(file){
    const source=read(file).replace(/^import type .*;\n/gm,'');
    const strip=require('node:module').stripTypeScriptTypes;
    if(strip)return import('data:text/javascript;base64,'+Buffer.from(strip(source)).toString('base64'));
    const ts=require('typescript'),exports={};
    require('node:vm').runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports});
    return exports;
}
const graph=()=>load(src+'engine/canvas/semanticGraph.ts');
const edge=(from,to)=>({id:from+':'+to,from,to});
const ids=['a','b','c','d','e','f'], links=[edge('a','c'),edge('b','c'),edge('c','d'),edge('d','e')];
test('semantic zoom has explicit 40% and 90% boundaries and typed resource roles',async()=>{
    const g=await graph();
    assert.deepEqual([.25,.399,.4,.899,.9,2.25].map(g.semanticZoom),['overview','overview','structure','structure','detail','detail']);
    assert.deepEqual(['GROUP','PANEL','ACTION','DATA_SCOPE'].map(g.semanticTone),['group','panel','action','scope']);
});
test('selection follows ancestors and direct children without inventing relationships',async()=>{
    const g=await graph(), before=JSON.stringify(links);
    const focus=g.graphFocus(['c'],links);
    assert.deepEqual([...focus.nodes].sort(),['a','b','c','d']);
    assert.deepEqual([...focus.edges].sort(),['a:c','b:c','c:d']);
    assert.equal(JSON.stringify(links),before);
    assert.equal(g.graphFocus(['a'],[edge('a','b'),edge('b','a')]).nodes.size,2);
});
test('collapse preserves shared children, isolates only cut branches and leaves data intact',async()=>{
    const g=await graph();
    assert.deepEqual([...g.visibleGraphIds(ids,links,new Set(['a']))],ids);
    assert.deepEqual([...g.visibleGraphIds(ids,links,new Set(['a','b']))],['a','b','f']);
    assert.deepEqual([...g.visibleGraphIds(ids,links,new Set(['c']))],['a','b','c','f']);
    assert.deepEqual([...g.visibleGraphIds(ids,links,new Set())],ids);
    assert.equal(g.visibleGraphIds(ids,[edge('d','e'),edge('e','d')],new Set()).size,ids.length);
});
test('layout is stable, respects hierarchy and separates every node even with malformed cycles',async()=>{
    const g=await graph(), p=g.hierarchicalLayout(ids,links);
    assert.deepEqual(JSON.parse(JSON.stringify(p)),JSON.parse(JSON.stringify(g.hierarchicalLayout(ids,links))));
    for(const l of links)assert.ok(p[l.to].x>p[l.from].x);
    const cycle=g.hierarchicalLayout(ids,[...links,edge('e','d')]);
    assert.equal(new Set(Object.values(cycle).map(p=>p.x+':'+p.y)).size,ids.length);
});
test('fit accounts for viewport offset, does not exceed zoom limits and handles empty data',async()=>{
    const g=await graph(), nodes=[{id:'a',x:200,y:300,width:100,height:100},{id:'b',x:500,y:300,width:100,height:100}];
    const v={x:280,width:500,height:400}, fit=g.fitGraph(nodes,v);
    assert.ok(fit.zoom>=.25&&fit.zoom<=2.25);
    assert.equal(fit.pan.x+400*fit.zoom,530);
    assert.equal(fit.pan.y+350*fit.zoom,200);
    assert.equal(g.fitGraph([],v),null);
});
test('both canvases wire semantic tiers, commands, collapse and camera to existing layout callbacks',()=>{
    for(const name of ['OrganizationCanvas','NavigationResourcesCanvas']){
        const s=read(src+'components/'+name+'.tsx');
        for(const pattern of [/semanticZoom\(zoom\)/,/visibleGraphIds\(/,/graphFocus\(/,/hierarchicalLayout\(/,/onLayoutPositionsChange\?\.\(next\)/,/GraphMinimap nodes=\{mapNodes\}/,/data-focused=/,/data-dimmed=/,/!collapsed.has\(/])assert.match(s,pattern);
    }
    const app=read(src+'App.tsx');
    for(const command of ['layout','fit','focus','collapse'])assert.ok(app.includes('sendGraphCommand("'+command+'")'));
    assert.match(app,/onSelectGroup=\{id => \{ openGroupProperties\(id\); sendGraphCommand\("focus", id\);/);
    const map=read(src+'components/GraphMinimap.tsx');
    assert.match(map,/onCenter\(\{/);assert.match(map,/ab-minimap-viewport/);
});
test('semantic CSS uses shared tokens stable across accents; motion is finite and reduced-motion aware',async()=>{
    const css=read(src+'graphFirst.css'), {getSemanticThemeTokens}=await load('packages/theme-system/src/tokens.ts');
    assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
    for(const mode of ['light','dark']){
        const base=getSemanticThemeTokens({mode,accent:'core'});
        for(const accent of ['blue','violet','emerald']){
            const t=getSemanticThemeTokens({mode,accent});
            for(const k of ['evolution-ink','info','warning','success'])assert.equal(t['--nex-color-'+k],base['--nex-color-'+k]);
            for(const k of css.match(/--nex-color-[a-z-]+/g))assert.ok(t[k],k);
        }
    }
    assert.match(css,/animation: ab-selection-passage .* ease-out 1/);
    assert.match(css,/prefers-reduced-motion: reduce/);
});
test('inspector keeps draft save/create and exposes three FD sections and draft-only preview',()=>{
    const s=read(src+'components/NavigationResourceInspectorPanel.tsx');
    for(const label of ['Generale','Menu','Tecnico','Runtime route','Permission','Component key','Redirect'])assert.ok(s.includes(label));
    assert.match(s,/onUpdateResource\(selectedResource._id, draft\)/);
    assert.match(s,/onCreateResource\(normalizedCreateDraft\(createDraft\)\)/);
    assert.match(s,/MenuDraftPreview draft=\{draft\}/);
    assert.match(s,/onSelectRelated\(r._id\)/);
    assert.match(s,/Proiezione locale del draft/);
});
test('exact historical App contract remains intact and rejects unrelated edits',()=>{
    const f=src+'App.tsx', source=read(f);
    const {undoAccessGraphChrome}=require('./access-graph-chrome-contract.cjs');
    assert.equal(undoAccessGraphChrome(f,source),undoAccessGraphChrome(f,source.replace(/\n/g,'\r\n')));
    assert.throws(()=>undoAccessGraphChrome(f,source+'// drift'));
});
