const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(source) {
    const exports = {};
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports});
    return exports;
}
const { getSemanticThemeTokens } = load(read('packages/theme-system/src/tokens.ts'));
const { workspacePresentationStyles: styles } = load(read('packages/theme-system/src/workspacePresentation.ts'));
const selector = name => Object.keys(styles).find(s=>s.split(', ').includes('.nex-access-'+name));
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`access builder ${mode}/${accent}: graph, grant and inspector contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(n,p)=>resolve(styles[selector(n)][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
        for(const [sel,rule] of Object.entries(styles).filter(([s])=>s.includes('nex-access-'))) for(const v of Object.values(rule)) {
            assert.doesNotMatch(v,/#[0-9a-f]{3,8}\b|rgba?\(/i,sel); assert.ok(resolve(v));
        }
        for(const n of ['info-fill','success-fill','evolution-fill','warning-fill','neutral-fill','allow-action','deny-action','none-action','active','canvas']) pair(value(n,'color'),value(n,'backgroundColor'));
        for(const n of ['info','success','danger','warning','evolution']) pair(value(n+'-text','color'),value(n+'-soft','backgroundColor'));
        for(const bg of ['surface','surface-subtle','bg-app','hover','accent-soft']) for(const n of ['text','muted','secondary']) pair(value(n,'color'),t['--nex-color-'+bg]);
        for(const n of ['neutral','info','danger']) {
            const stroke=value('edge-'+n,'stroke');
            assert.equal(stroke,value('arrow-'+n,'fill'));
            pair(stroke,t['--nex-color-bg-app'],3);
        }
        for(const n of ['selected','multi','connect','drop']) {
            const outline=value(n,'outline').split(' ').at(-1);
            pair(outline,t['--nex-color-bg-app'],3); pair(outline,t['--nex-color-surface'],3);
        }
        assert.match(value('canvas','backgroundImage'),/radial-gradient/);
        assert.notEqual(value('allow-action','backgroundColor'),value('deny-action','backgroundColor'));
        assert.equal(value('checkbox','accentColor'),t['--nex-color-accent']);
    });
}
const folder='apps/access-builder/src/components/';
const files=['OrganizationCanvas','NavigationResourcesCanvas','NavigationResourceInspectorPanel','ResourceLibraryPanel','GroupTreePanel','GroupInspectorPanel','EffectiveAccessPreviewPanel'].map(n=>folder+n+'.tsx');
test('seven access consumers parse and all semantic classes resolve without fixed color utilities',()=>{
    const fd=load(read('packages/theme-system/src/fdPresentation.ts')).fdPresentationStyles;
    const selectors=Object.keys(styles).concat(Object.keys(fd)).join(' ');
    for(const f of files) {
        const s=read(f);
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|fill|stroke|from|via|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#[0-9a-f]{6}\b|rgba?\(|dark:/i,f);
        const classes=new Set(s.match(/nex-(?:access|workspace|fd)-[\w-]+/g));
        assert.ok(classes.size,f);
        for(const cls of classes) assert.ok(selectors.includes('.'+cls),`${f}: ${cls}`);
    }
});
test('actual grant state calculation and labels remain distinct; graph and inspector handlers retained',()=>{
    const f=folder+'ResourceLibraryPanel.tsx';
    const src=ts.createSourceFile(f,read(f),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const names=['getGrantState','stateLabel','stateTone','permissionRows','pendingGrantPermissions'];
    const declarations=src.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text));
    assert.equal(declarations.length,names.length);
    const {getGrantState,stateLabel,stateTone,permissionRows,pendingGrantPermissions}=load(declarations.map(s=>(s.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)?'':'export ')+s.getText(src)).join('\n'));
    const allow={permission:'p',effect:'ALLOW'},deny={permission:'p',effect:'DENY'};
    for(const [grants,state,expected] of [[[],'NONE','subtle'],[[allow],'ALLOW','success-soft'],[[deny],'DENY','danger-soft'],[[allow,deny],'CONFLICT','warning-soft'],[[{...allow,permission:'q'}],'NONE','subtle']]) {
        assert.equal(getGrantState(grants,'p'),state); assert.ok(stateLabel(state).length); assert.match(stateTone(state),new RegExp('nex-access-'+expected));
    }
    const rows=permissionRows([{_id:'a',permission:'p',type:'PANEL'},{_id:'b',permission:'p',type:'ACTION'},{_id:'c',permission:''}], [allow,deny,{permission:'unlisted',effect:'ALLOW'}]);
    assert.equal(rows.length,3); assert.equal(rows[0].resources.length,2); assert.equal(rows[0].grants.length,2);
    assert.equal(rows[1].resources.length,1); assert.equal(rows[1].grants.length,0);
    assert.equal(rows[2].permission,'unlisted'); assert.equal(rows[2].resources.length,0); assert.equal(rows[2].grants.length,1);
    const changes=[{type:'GRANT_ADD',payload:{principalType:'GROUP',principalId:'g',permission:'p'}},{type:'GRANT_REMOVE',payload:{principalType:'GROUP',principalId:'g',permission:'q'}},{type:'GRANT_ADD',payload:{principalType:'GROUP',principalId:'other',permission:'r'}},{type:'GROUP_UPDATE',payload:{principalType:'GROUP',principalId:'g',permission:'s'}}];
    assert.deepEqual([...pendingGrantPermissions(changes,'g')],['p','q']);
    assert.match(read(f),/label: "Non assegnato", effect: null/);
    assert.match(read(f),/label: "Consenti", effect: "ALLOW"/);
    assert.match(read(f),/label: "Nega", effect: "DENY"/);
    const org=read(files[0]), nav=read(files[1]), inspector=read(files[2]);
    for(const p of [/onPointerDown=\{startCanvasGesture\}/,/addEventListener\("wheel", listener, \{ passive: false \}\)/,/removeEventListener\("wheel", listener\)/,/onDeleteEdge\(edge._id\)/,/onClick=\{onOpenMembers\}/,/userDropTarget && "nex-access-drop"/]) assert.match(org,p);
    const members=read(folder+'GroupInspectorPanel.tsx');
    assert.match(members,/onRemoveMembership\(membership._id\)/);
    assert.match(members,/onMoveMembership\(membership._id, moveTargets\[membership._id\]\)/);
    for(const p of [/requestAction\("detach", \[connection.child._id\]\)/,/onClearParent\(r.id\)/,/onPointerDown=\{handleBackgroundPointerDown\}/,/resource.status === "DISABLED"/]) assert.match(nav,p);
    for(const p of [/onChange\(\{ permission: event.target.value \}\)/,/onChange\(\{ parentKey: typeof next === "string" && next \? next : null \}\)/,/<FDCheckbox\s+checked=\{checked\}\s+onChange=\{onChange\}/]) assert.match(inspector,p);
    assert.match(read('packages/theme-system/src/provider.tsx'),/<GlobalStyles styles=\{workspacePresentationStyles\} \/>/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits shared access graph and grant presentation',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const sel of ['.nex-access-canvas','.nex-access-edge-danger','.nex-access-drop','.nex-access-allow-action','.nex-access-deny-action','.nex-access-checkbox:focus-visible','.nex-fd-box.nex-access-warning-border']) assert.ok(markup.includes(sel),sel);
    assert.match(markup,/stroke:var\(--nex-color-danger\)/);
});


test('Dedicated account creation uses only FD and shared semantic classes',()=>{
    const f=folder+'CreateUserDialog.tsx',s=read(f);
    const fd=load(read('packages/theme-system/src/fdPresentation.ts')).fdPresentationStyles;
    const selectors=Object.keys(styles).concat(Object.keys(fd)).join(' ');
    assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0);
    assert.doesNotMatch(s,/#[0-9a-f]{6}\b|rgba?\(|dark:/i);
    assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|fill|stroke|from|via|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/);
    for(const cls of new Set(s.match(/nex-(?:access|workspace|fd)-[\w-]+/g))) assert.ok(selectors.includes('.'+cls),cls);
    assert.match(s,/from "@nex\/fd-ui"/);
});
