const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const vm = require('node:vm');
const src = path.resolve(__dirname, '../src');
const fd = path.resolve(__dirname, '../../fd-ui/src/components');
function load(file) {
    const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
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
    test(`FD editors ${mode}/${accent}: resolved chrome and readable text`, () => {
        const t = getSemanticThemeTokens({mode,accent});
        const resolve = (value, role) => value.replace(/var\((--nex-[\w-]+)\)/g, (_, key) => {
            if (key.startsWith('--nex-fd-')) {
                assert.ok(role?.[key.slice(9)], key);
                return resolve(role[key.slice(9)], role);
            }
            assert.ok(t[key], key); return t[key];
        });
        for (const [selector,rule] of Object.entries(styles)) if (/nex-fd-(?:code|editor|color-swatch)/.test(selector)) {
            for (const value of Object.values(rule)) if (typeof value === 'string') {
                for (const role of Object.values(fdTones)) assert.ok(resolve(value,role));
                assert.doesNotMatch(value, /#[0-9a-f]{3,8}\b|rgba?\(/i, selector);
            }
        }
        const value = (selector, property) => resolve(styles[selector][property]);
        const pair = (a,b) => assert.ok(contrast(a,b) >= 4.5, `${a}/${b}: ${contrast(a,b)}`);
        for (const bg of ['surface','surface-subtle','surface-elevated','hover']) {
            pair(value('.nex-fd-editor-content','color'), t[`--nex-color-${bg}`]);
            pair(value('.nex-fd-editor-muted','color'), t[`--nex-color-${bg}`]);
        }
        pair(value('.nex-fd-code-gutter','color'),value('.nex-fd-code-gutter','backgroundColor'));
        const selected = '.nex-fd-editor-tool[aria-pressed=true], .nex-fd-editor-tool[aria-pressed=true]:enabled:hover';
        pair(value(selected,'color'),value(selected,'backgroundColor'));
        pair(t['--nex-color-accent-contrast'],t['--nex-color-accent-hover']);
    });
}
const read = f => fs.readFileSync(path.join(fd,f),'utf8').replace(/\r\n/g,'\n');
const editors = ['FDCodeEditor','MarkdownEditor','RichTextEditor'].map(n=>`UI/input/${n}.tsx`);
const colorClasses = /\b(?:bg|text|border|ring|accent|placeholder|outline|from|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|red|green|emerald|teal|yellow|amber|rose|white|black)(?:-\d+)?\b/;
test('all three editors parse and have no independent UI color palette', () => {
    for (const f of editors) {
        const s=read(f);
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,colorClasses,f);
        const classes = new Set(s.match(/nex-fd-(?:editor|code)-[\w-]+/g));
        assert.ok(classes.size,f);
        for(const cls of classes) assert.ok(Object.keys(styles).some(s=>s.includes('.'+cls)),`${f}: ${cls}`);
    }
    const old = read('palette/palette.ts');
    assert.doesNotMatch(old,/export const palette|bg-/);
    assert.match(old,/export type FDColor/);
    assert.match(old,/export type FDButtonVariant/);
});
test('ColorSwitch preserves exact default content data and callback contracts', () => {
    const s = read('UI/colors/ColorSwitch.tsx');
    const catalog = s.match(/const defaultColorOptions: ColorOption\[\] = \[[\s\S]*?\n\];/)[0];
    assert.equal(crypto.createHash('sha256').update(catalog).digest('hex'),'a65b527fe37233dbc3e6de58e4185ca60862a7adbf1b21eccf95c2cdfceefe2d');
    assert.doesNotMatch(s.replace(catalog,''),colorClasses);
    assert.match(s,/onClick=\{\(\) => onChange\(color\)\}/);
    assert.match(s,/onClick=\{\(\) => onChange\(null\)\}/);
    assert.match(s,/colorOptions \|\| defaultColorOptions/);
    assert.match(s,/aria-pressed=\{selectedColor === color.main\}/);
    assert.match(s,/\(color.icon \|\| color.main\), color.type.text, color.type.title, color.type.subtitle/);
});
test('editing, formatting and custom overrides retain their source contracts', () => {
    const code=read(editors[0]), md=read(editors[1]), rich=read(editors[2]);
    for(const pattern of [/onValueChange\?\.\(nextValue\)/,/onKeyDown=\{handleKeyDown\}/,/onBlur=\{handleBlur\}/,/onScroll=\{handleScroll\}/,/editorClassName,/,/gutterClassName,/,/codeClassName,/,/fdTone\(color\)/,/aria-invalid=\{!!error\}/]) assert.match(code,pattern);
    for(const pattern of [/onKeyDown=\{handleKeyDown\}/,/onChange=\{handleChange\}/,/onClick=\{insertTable\}/,/onClick=\{history.undo\}/,/onClick=\{history.redo\}/]) assert.match(md,pattern);
    for(const pattern of [/contentEditable=\{!disabled\}/,/onInput=\{handleInput\}/,/onPaste=\{handlePaste\}/,/onClick=\{applyLink\}/,/aria-pressed=\{pressed\}/]) assert.match(rich,pattern);
});
let globalStylesPath;
try { globalStylesPath = require.resolve('@mui/material/GlobalStyles'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real MUI emits shared editor and swatch focus selectors', {skip: !globalStylesPath && 'MUI not installed in this runtime'}, () => {
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-fd-code-gutter','.nex-fd-editor-content::placeholder','.nex-fd-editor-tool[aria-pressed=true]','.nex-fd-color-swatch[aria-pressed=true]']) assert.ok(markup.includes(selector),selector);
    assert.match(markup,/color:var\(--nex-color-text-muted\)/);
});
