const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');
const src = path.resolve(__dirname, '../src');
const fd = path.resolve(__dirname, '../../fd-ui/src/components/UI');
function load(file) {
    const source = fs.readFileSync(file, 'utf8');
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
    assert.equal(out.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
    const exports = {};
    vm.runInNewContext(out.outputText, { exports });
    return exports;
}
const { getSemanticThemeTokens } = load(path.join(src, 'tokens.ts'));
const { fdTones, fdPresentationStyles: styles } = load(path.join(src, 'fdPresentation.ts'));
function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for (const mode of ['light','dark']) for (const accent of ['core','blue','violet','emerald']) {
    test(`FD overlays ${mode}/${accent}: resolved tokens and readable content`, () => {
        const t = getSemanticThemeTokens({mode,accent});
        const resolve = (value, role) => value.replace(/var\((--nex-[\w-]+)\)/g, (_, key) => {
            if (key.startsWith('--nex-fd-')) {
                assert.ok(role?.[key.slice(9)], key);
                return resolve(role[key.slice(9)], role);
            }
            assert.ok(t[key], key); return t[key];
        });
        const roles = ['primary','warning','error','success','neutral'];
        for (const [selector,rule] of Object.entries(styles)) if (selector.includes('nex-fd-overlay-')) {
            for (const value of Object.values(rule)) if (typeof value === 'string') {
                for (const role of roles) assert.ok(resolve(value, fdTones[role]));
                assert.doesNotMatch(value, /#[0-9a-f]{3,8}\b|rgba?\(/i, selector);
            }
        }
        const pair = (a,b) => assert.ok(contrast(a,b) >= 4.5, `${a}/${b}: ${contrast(a,b)}`);
        const value = (selector, property, role) => resolve(styles[selector][property], role);
        const ink = t['--nex-color-text-primary'], muted = t['--nex-color-text-muted'], secondary = t['--nex-color-text-secondary'];
        for (const bg of ['surface-elevated','surface-subtle','accent-soft','hover']) {
            for (const color of [ink,muted,secondary]) pair(color,t[`--nex-color-${bg}`]);
        }
        for (const name of roles) {
            const role = fdTones[name];
            const bg = value('.nex-fd-overlay-notice','backgroundColor',role);
            pair(ink,bg); pair(muted,bg); pair(secondary,bg);
            pair(value('.nex-fd-overlay-notice-icon','color',role), value('.nex-fd-overlay-notice-icon','backgroundColor',role));
        }
        for (const selector of ['.nex-fd-overlay-highlight','.nex-fd-overlay-accent-icon','.nex-fd-overlay-item.nex-fd-overlay-selected, .nex-fd-overlay-item[aria-pressed=true]']) pair(value(selector,'color'),value(selector,'backgroundColor'));
        assert.equal(value('.nex-fd-overlay-backdrop','backgroundColor'), t['--nex-overlay-backdrop']);
    });
}
const files = ['box/FDBackdrop','box/FDDialog','box/FDConfirmationDialog','box/FDSkeleton','panels/SidePanelShell','search/FDSearchPanel','share/FDSharePanel','share/FDUserSearchPicker'];
const read = f => fs.readFileSync(path.join(fd,f+'.tsx'),'utf8');
test('eight overlay consumers parse and use only semantic default color classes', () => {
    for (const name of files) {
        const s=read(name);
        assert.equal(ts.createSourceFile(name+'.tsx',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,name);
        const code=s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
        assert.doesNotMatch(code,/\b(?:bg|text|border|ring|accent|placeholder|outline|from|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|red|green|emerald|teal|yellow|amber|rose|white|black)(?:-\d+)?\b/,name);
        assert.doesNotMatch(code,/#[0-9a-f]{3,8}\b|rgba?\(/i,name);
        const classes = new Set(code.match(/nex-fd-overlay-[\w-]+/g));
        assert.ok(classes.size,name);
        for (const cls of classes) assert.ok(Object.keys(styles).some(s=>s.includes('.'+cls)),`${name}: ${cls}`);
    }
});
test('portal, dismissal, tour, selection and share contracts remain present', () => {
    const dialog=read('box/FDDialog'), backdrop=read('box/FDBackdrop'), confirm=read('box/FDConfirmationDialog'), panel=read('panels/SidePanelShell'), search=read('search/FDSearchPanel'), share=read('share/FDSharePanel'), picker=read('share/FDUserSearchPicker');
    assert.match(dialog,/createPortal\(content, document.body\)/);
    assert.match(dialog,/shouldDismissBackdropGesture\(/);
    assert.match(dialog,/onDismissReason\?\.\("escape"\)/);
    assert.match(dialog,/onDismissReason\?\.\("backdrop"\)/);
    assert.match(dialog,/data-tour=\{dataTour\}/);
    assert.match(backdrop,/onClick=\{!passThrough \? onClick : undefined\}/);
    assert.match(confirm,/danger: "error"/);
    assert.match(confirm,/if \(!loading && !confirmDisabled\) void onConfirm\(\)/);
    assert.match(confirm,/disableBackdropClose=\{disableBackdropClose \|\| loading\}/);
    assert.match(panel,/rest.gradientFrom \|\| rest.gradientTo \? "gradient" : "solid"/);
    assert.match(panel,/\{\.\.\.rest\}/);
    assert.match(panel,/lockBodyInteractions && "pointer-events-none"/);
    assert.match(search,/aria-selected=\{isActive\}/);
    assert.match(search,/onKeyDown=\{handleKey\}/);
    assert.match(share,/onClick=\{submit\}/);
    assert.match(share,/key=\{props.scopeKey \?\? props.args.API_USERS\}/);
    assert.match(picker,/aria-pressed=\{selected.has\(directoryId\(user._id\)\)\}/);
    assert.match(picker,/visible.slice\(start,end\)/);
    assert.ok(styles['.nex-fd-overlay-item:focus-visible'].outline);
});
let globalStylesPath;
try { globalStylesPath = require.resolve('@mui/material/GlobalStyles'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real MUI emits shared overlay selectors and variable-based shadows', {skip: !globalStylesPath && 'MUI not installed in this runtime'}, () => {
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-fd-overlay-surface','.nex-fd-overlay-backdrop','.nex-fd-overlay-notice-icon','.nex-fd-overlay-item:focus-visible','.nex-fd-overlay-skeleton']) assert.ok(markup.includes(selector),selector);
    assert.match(markup,/box-shadow:var\(--nex-panel-shadow\)/);
    assert.match(markup,/background-color:var\(--nex-overlay-backdrop\)/);
});
