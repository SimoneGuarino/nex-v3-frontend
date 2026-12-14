const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read('packages/theme-system/src/'+f), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports});
    return exports;
}
const { getSemanticThemeTokens } = load('tokens.ts');
const { workspacePresentationStyles: styles } = load('workspacePresentation.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`workspace ${mode}/${accent}: resolved tokens and operational contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        for(const [selector,rule] of Object.entries(styles)) for(const value of Object.values(rule)) if(typeof value==='string') {
            assert.doesNotMatch(value,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector); assert.ok(resolve(value));
        }
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b)=>assert.ok(contrast(a,b)>=4.5,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
        for(const name of ['canvas','surface','neutral','success','warning','accent-fill','accent-soft','action','field']) {
            const s='.nex-workspace-'+name; pair(value(s,'color'),value(s,'backgroundColor'));
        }
        for(const bg of ['bg-app','surface','surface-subtle','surface-elevated','hover']) {
            for(const name of ['muted','secondary']) pair(value('.nex-workspace-'+name,'color'),t['--nex-color-'+bg]);
        }
        pair(value('.nex-workspace-field::placeholder','color'),value('.nex-workspace-field','backgroundColor'));
        pair(value('.nex-workspace-nav','color'),value('.nex-workspace-nav:hover','backgroundColor'));
        const nav='.nex-workspace-nav.nex-workspace-nav-active, .nex-workspace-nav.nex-workspace-nav-active:hover';
        pair(value(nav,'color'),value(nav,'backgroundColor'));
        const active='.nex-workspace-action.nex-workspace-action-active';
        for(const s of [active,active+':enabled:hover',active+':enabled:active']) pair(value(active,'color'),value(s,'backgroundColor'));
        const danger='.nex-workspace-action.nex-workspace-danger';
        pair(value(danger,'color'),value(danger,'backgroundColor'));
        pair(value(danger,'color'),value(danger+':enabled:hover','backgroundColor'));
        assert.ok(contrast(value('.nex-workspace-action','borderColor'),t['--nex-color-surface'])>=3);
    });
}
const files=['apps/shell/src/shell/ShellLayout.tsx','apps/shell/src/panels/GlobalPanelHost.tsx','apps/shell/src/panels/components/ChatPanel.tsx','apps/shell/src/panels/components/ProfilePanel.tsx','apps/access-builder/src/App.tsx','apps/access-builder/src/components/AccessBuilderHeader.tsx','apps/access-builder/src/components/PendingChangesBar.tsx'];
test('seven migrated chrome consumers parse, use shared classes, and contain no local color literals',()=>{
    for(const f of files) {
        const s=read(f);
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#[0-9a-f]{6}\b|rgba?\(/i,f);
        const classes=new Set(s.match(/nex-workspace-[\w-]+/g));
        assert.ok(classes.size,f);
        for(const cls of classes) assert.ok(Object.keys(styles).some(sel=>sel.includes('.'+cls)),`${f}: ${cls}`);
    }
});
test('provider installs workspace styles; navigation, loading, panel and publish callbacks retained',()=>{
    assert.match(read('packages/theme-system/src/provider.tsx'),/<GlobalStyles styles=\{workspacePresentationStyles\} \/>/);
    const [shell,host,chat,profile,access,header,pending]=files.map(read);
    for(const pattern of [/chromeMode === "hidden"/,/chromeMode === "full"/,/resolveActiveMicrofrontend/,/toggleGlobalPanel\("chat"/,/toggleGlobalPanel\("notifications"/]) assert.match(shell,pattern);
    for(const pattern of [/getContainerStyle\(panelId, placement, anchorRect, offset\)/,/aria-modal=\{modal\}/,/closeGlobalPanel\("overlay"\)/]) assert.match(host,pattern);
    for(const pattern of [/onClick=\{\(\) => openConversation\(user\)\}/,/onClick=\{handleSend\}/,/disabled=\{busy \|\| !activeBlock\}/]) assert.match(chat,pattern);
    assert.match(profile,/clearSession\(\); window.location.assign\('\/login'\)/);
    for(const pattern of [/state.isLoading/,/state.error \|\| !state.snapshot/,/state.publishConflict/,/onClick=\{onZoomReset\}/,/onClick=\{onClose\}/,/onCreateEdge=\{state.createEdge\}/,/onSetParent=\{state.setNavigationParent\}/]) assert.match(access,pattern);
    assert.match(header,/onClick=\{onPublish\}/); assert.match(pending,/onClick=\{onDiscard\}/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits shared workspace colors, interaction and focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-workspace-canvas','.nex-workspace-action:disabled','.nex-workspace-action.nex-workspace-action-active:enabled:hover','.nex-workspace-field::placeholder','.nex-workspace-action:focus-visible']) assert.ok(markup.includes(selector),selector);
    assert.match(markup,/background-color:var\(--nex-color-bg-app\)/);
});
