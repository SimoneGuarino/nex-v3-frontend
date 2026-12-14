const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');
const src = path.resolve(__dirname, '../src');
const fd = path.resolve(__dirname, '../../fd-ui/src/components');
function load(file) {
    const source = fs.readFileSync(file, 'utf8');
    const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
    assert.equal(output.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
    const exports = {};
    vm.runInNewContext(output.outputText, { exports });
    return exports;
}
const { getSemanticThemeTokens } = load(path.join(src, 'tokens.ts'));
const { fdTones, fdPresentationStyles } = load(path.join(src, 'fdPresentation.ts'));
const classes = load(path.join(fd, 'palette/semanticClasses.ts'));
const resolve = (value, t) => value.replace(/var\((--nex-[\w-]+)\)/g, (_, key) => {
    assert.ok(t[key], `unknown token: ${key}`); return t[key];
});
function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for (const mode of ['light','dark']) for (const accent of ['core','blue','violet','emerald']) {
    test(`FD roles ${mode}/${accent}: all references resolve and contrast >= 4.5`, () => {
        const t = getSemanticThemeTokens({mode,accent});
        const core = getSemanticThemeTokens({mode,accent:'core'});
        assert.equal(t['--nex-color-core-action'],core['--nex-color-accent']);
        for (const [name, role] of Object.entries(fdTones)) {
            for (const value of Object.values(role)) assert.ok(resolve(value,t));
            for (const field of ['fill','hover','pressed']) {
                const bg=resolve(role[field],t);
                if (bg !== 'transparent') assert.ok(contrast(bg,resolve(role.on,t)) >= 4.5, `${name}/${field}`);
            }
            for (const bg of [resolve(role.soft,t),t['--nex-color-surface']]) if (bg !== 'transparent') assert.ok(contrast(bg,resolve(role.ink,t)) >= 4.5, `${name}/ink`);
            assert.equal(fdPresentationStyles[`.nex-fd-tone-${name}`]['--nex-fd-fill'],role.fill);
        }
    });
}
test('FD class contract and explicit gradient overrides', () => {
    assert.equal(classes.fdTone('primary'),'nex-fd-tone-primary');
    assert.equal(classes.fdTone('unknown'),'nex-fd-tone-neutral');
    for (const name of Object.keys(fdTones)) assert.equal(classes.fdTone(name),`nex-fd-tone-${name}`);
    assert.equal(classes.fdGradient(),'nex-fd-variant-gradient');
    assert.match(classes.fdGradient('from-red-500'),/from-red-500.*to-\[color:var\(--nex-fd-pressed\)\]/);
    assert.match(classes.fdGradient(undefined,'to-blue-500'),/from-\[color:var\(--nex-fd-fill\)\].*to-blue-500/);
    assert.ok(fdPresentationStyles['.nex-fd-button:disabled'].backgroundColor);
    assert.ok(fdPresentationStyles['.nex-fd-button:focus-visible'].outline);
});
test('FDButton, FDIconButton and FDBox no longer define independent color classes', () => {
    for (const f of ['UI/buttons/FDButton.tsx','UI/buttons/FDIconButton.tsx','UI/box/FDBox.tsx']) {
        const s = fs.readFileSync(path.join(fd,f),'utf8');
        const parsed=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(parsed.parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\bconst palette\s*=/);
        // Ignore illustrative comments in public prop documentation.
        const code=s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
        assert.doesNotMatch(code,/\b(?:bg|text|border|ring|from|to)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|red|green|emerald|teal|yellow|amber|rose|white|black)(?:-\d+)?\b/);
        assert.match(code,/fdTone\(/);
    }
    const provider=fs.readFileSync(path.join(src,'provider.tsx'),'utf8');
    assert.match(provider,/<GlobalStyles styles=\{fdPresentationStyles\} \/>/);
});

let globalStylesPath;
try { globalStylesPath = require.resolve('@mui/material/GlobalStyles'); } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
}
test('real MUI GlobalStyles emits FD semantic selectors and token variables', { skip: !globalStylesPath && 'MUI not installed in this runtime' }, () => {
    const React = require('react');
    const { renderToString } = require('react-dom/server');
    const GlobalStyles = require(globalStylesPath).default;
    const markup = renderToString(React.createElement(GlobalStyles, { styles: fdPresentationStyles }));
    assert.match(markup, /\.nex-fd-tone-primary/);
    assert.match(markup, /--nex-fd-fill:var\(--nex-color-accent\)/);
    assert.match(markup, /\.nex-fd-button:focus-visible/);
    assert.match(markup, /\.nex-fd-button:disabled/);
    assert.match(markup, /background-color:var\(--nex-fd-fill\)/);
});
