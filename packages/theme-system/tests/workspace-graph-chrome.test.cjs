const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const prefix='apps/access-builder/src/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const app=read(prefix+'App.tsx'), css=read(prefix+'graphFirst.css'), explorer=read(prefix+'components/NavigationResourceExplorer.tsx'), graph=read(prefix+'components/NavigationResourcesCanvas.tsx');
test('Graph chrome removes the redundant selected title and uses a separate explorer trigger and semantic FD controls',()=>{
    assert.doesNotMatch(app,/selectedWorkspaceTitle|Nessuna route selezionata/);
    assert.match(app,/className="ab-explorer-trigger ab-chrome-surface"/);
    assert.match(app,/label="Navigazione"/);
    assert.match(app,/variant=\{active \? "soft" : "ghost"\}/);
    assert.match(app,/variant=\{active \? "primary" : "text"\}/);
    assert.match(explorer,/<FDInput aria-label="Cerca risorsa" variant="filled"/);
    assert.match(app,/<FDBox asMotion=\{false\} radius="xl" variant="solid" role="complementary"/);
});
test('Graph chrome shares canvas controls across Navigation and Accessi without removing link mode',()=>{
    assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "navigation"\) \? \(\s*<CanvasActionToolbar/);
    assert.match(app,/access=\{workspaceMode === "access"\}/);
    assert.match(app,/onChangeMode=\{setCanvasMode\}/);
    assert.match(app,/onToggleUsers=\{\(\) => setShowUsersOnCanvas/);
    assert.match(graph,/if \(mode === "connect"\)/);
    assert.match(graph,/onSetParent\(linkSourceId, resource._id\)/);
    assert.match(graph,/if \(mode !== "connect"\) setLinkSourceId\(null\)/);
    assert.match(graph,/mode === "move" \|\| mode === "multi-select"/);
    assert.match(graph,/requestAction\("detach", selection.selectedIds\)/);
});
test('Graph chrome docks the full-height explorer inside the Shell with its own scrolling tree',()=>{
    assert.match(css,/\.ab-graph-overlay-left\s*\{\s*inset: 0 auto 0 0;/);
    assert.match(css,/\.ab-graph-overlay-left \.ab-resource-tree\s*\{[^}]*overflow: auto/);
    assert.match(css,/\.ab-topbar-region\s*\{\s*position: absolute/);
    assert.match(css,/\.ab-zoom-toolbar\s*\{\s*position: absolute/);
    assert.match(css,/#mfe-content-root \.ab-workspace \{ width: 100%; height: 100%; \}/);
    assert.match(css,/\.ab-explorer-open \.ab-topbar-region, \.ab-explorer-open \.ab-zoom-toolbar \{ left: calc\(var\(--ab-explorer-width\) \+ 12px\);/);
    assert.match(app,/window.matchMedia\("\(max-width: 900px\)"\)/);
});
test('Graph chrome keeps graph node geometry and selection focus, and consumes only registered theme tokens',()=>{
    assert.match(graph,/w-\[302px\]/);assert.match(css,/\.ab-graph-node \{ height: 124px; \}/);
    assert.match(graph,/selected && "nex-access-selected"/);assert.match(graph,/linkSource && "nex-access-connect"/);
    assert.match(css,/\.ab-workspace \.ab-graph-node-surface\s*\{[^}]*border: 0;/);
    assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
    const load=f=>{const exports={};vm.runInNewContext(ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports});return exports;};
    const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
    const {getFDEvolutionTokens}=load('packages/theme-system/src/fdEvolutionTokens.ts');
    for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){
        const tokens={...getSemanticThemeTokens({mode,accent}),...getFDEvolutionTokens()};
        for(const m of css.matchAll(/var\((--nex-[\w-]+)(,)?/g)) if(!m[2])assert.ok(tokens[m[1]],`${mode}/${accent}: ${m[1]}`);
    }
});
test('Graph chrome exact inverse preserves historical Graph First hash and rejects unrelated edits',()=>{
    const f=prefix+'App.tsx', {undoGraphChrome,contract}=require('./graph-chrome-contract.cjs');
    const old=undoGraphChrome(f,app);
    assert.equal(contract.before,require('./graph-first-contract.cjs').contract.after);
    assert.match(old,/Nessuna route selezionata/);
    assert.equal(undoGraphChrome(f,app.replace(/\n/g,'\r\n')),old);
    assert.throws(()=>undoGraphChrome(f,app+'// unrelated'));
});
