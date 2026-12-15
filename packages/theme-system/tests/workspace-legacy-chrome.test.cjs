const { test } = require('node:test');
const {undoAdaptive}=require('./adaptive-navigation-contract.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read('packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
const {workspacePresentationStyles:styles}=load('workspacePresentation.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`legacy chrome ${mode}/${accent}: readable navigation and dashboard controls`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const [selector,rule] of Object.entries(styles).filter(([s])=>s.includes('nex-legacy-'))) for(const v of Object.values(rule)) {
            assert.doesNotMatch(v,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector); assert.ok(resolve(v));
        }
        const icon='.nex-legacy-nav-icon, .nex-legacy-nav-icon.MuiListItemIcon-root';
        const activeIcon='.nex-workspace-nav-active .nex-legacy-nav-icon, .nex-workspace-nav-active .nex-legacy-nav-icon.MuiListItemIcon-root';
        for(const bg of ['surface','surface-subtle','hover','bg-app']) pair(value(icon,'color'),t['--nex-color-'+bg]);
        pair(value(activeIcon,'color'),t['--nex-color-accent-soft']);
        for(const s of ['.nex-legacy-danger-soft','.nex-legacy-dashboard-overlay','.nex-fd-button.nex-legacy-ai-button','.nex-legacy-remove-action:enabled:hover']) pair(value(s,'color'),value(s,'backgroundColor'));
        pair(value('.nex-fd-button.nex-legacy-ai-button','color'),value('.nex-fd-button.nex-legacy-ai-button:enabled:hover','backgroundColor'));
        for(const key of ['surface','surface-subtle','bg-app']) {
            pair(value('.nex-legacy-resize-handle','backgroundColor'),t['--nex-color-'+key],3);
            pair(value('.nex-legacy-slot-selected','outline').split(' ').at(-1),t['--nex-color-'+key],3);
        }
        assert.match(value('.nex-legacy-layout-grid','backgroundImage'),/linear-gradient/);
    });
}
// Hashes of ordered operational JSX attributes from the P02.3c.3 baseline (LF normalized).
const contract = {
    "apps/nex-legacy/src/examples/Navbars/components/usersOnline/index.tsx": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/examples/Navbars/index.tsx": {
        "count": 18,
        "sha256": "ef0f86b92079836729ac3ef22bfd7d2d96fe79c5dbf7466513479a138f6ab6fc"
    },
    "apps/nex-legacy/src/examples/Sidenav/Sidebar.tsx": {
        "count": 6,
        "sha256": "c2e4ada49933881306401ec4f22939db6dd1173190fc332ffac207157941be63"
    },
    "apps/nex-legacy/src/examples/Sidenav/SidebarContainer.tsx": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/examples/Sidenav/SidebarGroup.tsx": {
        "count": 2,
        "sha256": "d9440b91a1367e3d28b73b36937553041f0e9b582a5daca79e9da65fe5a181ba"
    },
    "apps/nex-legacy/src/examples/Sidenav/SidebarItem.tsx": {
        "count": 4,
        "sha256": "856c66bc403ca07d2c86b79049dd0007fdbdf00a90cf4c96a565b008a33cda99"
    },
    "apps/nex-legacy/src/examples/Sidenav/footer/footer.tsx": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/examples/Sidenav/footer/multiRole/index.tsx": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/examples/Sidenav/header/header.tsx": {
        "count": 1,
        "sha256": "ac5fcd8e428ec1e84b78fe4cf7801f2afc5cb3fd7b49ca2cd6d463d0ad8f36f6"
    },
    "apps/nex-legacy/src/examples/Sidenav/useResponsiveSidebar.tsx": {
        "count": 0,
        "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
    },
    "apps/nex-legacy/src/layouts/dashboard/CustomLayoutBuilder.tsx": {
        "count": 7,
        "sha256": "0746dac6e94c0ed645d1587a2ceaf3d574c5cfb2db1fbaca741e10302662f1ee"
    },
    "apps/nex-legacy/src/layouts/dashboard/WidgetDrawer.tsx": {
        "count": 22,
        "sha256": "4181a8c82429e67c6ac915a6c02868a77182483c8d9241a7d20e30495b2fcf8a"
    },
    "apps/nex-legacy/src/layouts/dashboard/index.tsx": {
        "count": 32,
        "sha256": "58c34681d7bcf1618ec2ca03e97c196c830571b34eb9c4eb69574263ba66d452"
    }
};
function operational(src) {
    const attrs=[];
    function visit(n){if(ts.isJsxAttribute(n)&&/^(on[A-Z]|aria-|data-tour|draggable$|disabled$|role$|to$|href$|tabIndex$)/.test(n.name.getText(src))) attrs.push(n.getText(src));ts.forEachChild(n,visit);}
    visit(src);return {count:attrs.length,sha256:crypto.createHash('sha256').update(JSON.stringify(attrs)).digest('hex')};
}
test('legacy navigation and dashboard chrome parse; fixed color utilities removed; operational JSX attributes preserved',()=>{
    const selectors=Object.keys(styles).join(' ');
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#[0-9a-f]{6}\b|rgba?\(|dark:/i,f);
        for(const cls of new Set(s.match(/nex-(?:legacy|workspace)-[\w-]+/g))) assert.ok(selectors.includes('.'+cls),`${f}: ${cls}`);
        const original=ts.createSourceFile(f,undoAdaptive(f,s),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.deepEqual(operational(original),expected,f);
    }
});
test('sidebar resize is independent of theme; route and widget persistence contracts retained',()=>{
    const nav='apps/nex-legacy/src/examples/Sidenav/';
    const hook=undoAdaptive(nav+'useResponsiveSidebar.tsx',read(nav+'useResponsiveSidebar.tsx')),side=undoAdaptive(nav+'Sidebar.tsx',read(nav+'Sidebar.tsx')),item=undoAdaptive(nav+'SidebarItem.tsx',read(nav+'SidebarItem.tsx'));
    assert.doesNotMatch(hook,/useNexTheme|darkMode|setWhiteSidenav/);
    assert.match(hook,/\[dispatch, breakpoint\]/);
    assert.match(hook,/window.addEventListener\("resize", onResize/);
    assert.match(side,/if \(runtimeManaged\)/);assert.match(side,/Permission.RouteToShow/);
    assert.match(item,/active && "nex-workspace-nav-active font-normal"/);
    assert.doesNotMatch(item,/activeGradientByColor|sidenavColor|darkMode/);
    const dash=read('apps/nex-legacy/src/layouts/dashboard/index.tsx');
    for(const p of [/canUseWidget\(def, currentRole\)/,/localStorage.getItem\("smart-dashboard.locked"\)/,/localStorage.setItem\("smart-dashboard.locked"/,/onDropToSlot/,/tryPlaceHere/,/mapGeomBetweenCols/,/onPatternChange/]) assert.match(dash,p);
    assert.match(read('packages/theme-system/src/provider.tsx'),/<GlobalStyles styles=\{workspacePresentationStyles\} \/>/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits legacy navigation and dashboard selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const sel of ['.nex-legacy-nav-icon.MuiListItemIcon-root','.nex-workspace-nav-active .nex-legacy-nav-icon','.nex-legacy-layout-grid','.nex-legacy-slot-selected','.nex-fd-button.nex-legacy-ai-button']) assert.ok(markup.includes(sel),sel);
    assert.match(markup,/background-color:var\(--nex-color-surface-elevated\)/);
});
