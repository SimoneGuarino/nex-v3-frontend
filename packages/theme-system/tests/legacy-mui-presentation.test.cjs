const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const ts = require('typescript');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nex-mui-presentation-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const src = path.resolve(__dirname, '../src');
const legacy = path.resolve(__dirname, '../../../apps/nex-legacy/src');
for (const name of ['tokens', 'muiPalette', 'legacyMdPresentation', 'legacyMuiPresentation']) {
    const source = fs.readFileSync(path.join(src, `${name}.ts`), 'utf8');
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
    assert.equal(out.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, name);
    fs.writeFileSync(path.join(tmp, `${name}.js`), out.outputText);
}
const { getSemanticThemeTokens } = require(path.join(tmp, 'tokens.js'));
const { getLegacyMuiPresentation } = require(path.join(tmp, 'legacyMuiPresentation.js'));
for (const mode of ['light', 'dark']) for (const accent of ['core', 'blue', 'violet', 'emerald']) {
    test(`MUI presentation ${mode}/${accent}: semantic colors and stable operational geometry`, () => {
        const p = { mode, accent }, t = getSemanticThemeTokens(p), o = getLegacyMuiPresentation(p), c = o.components;
        assert.equal(o.palette, undefined);
        assert.equal(o.functions, undefined);
        assert.equal(o.boxShadows, undefined);
        assert.equal(o.borders, undefined);
        assert.deepEqual(o.breakpoints.values, { xs: 0, sm: 576, md: 768, lg: 992, xl: 1280, xxl: 1400 });
        assert.equal(c.MuiDrawer.styleOverrides.paper.width, 250);
        assert.equal(c.MuiDrawer.styleOverrides.paper.backgroundColor, t['--nex-color-surface']);
        assert.equal(c.MuiDialog.styleOverrides.paper.backgroundColor, t['--nex-color-surface-overlay']);
        assert.equal(c.MuiDialog.styleOverrides.paperFullScreen.borderRadius, 0);
        assert.equal(c.MuiBackdrop.styleOverrides.root['&.MuiBackdrop-invisible'].backgroundColor, 'transparent');
        assert.equal(c.MuiMenuItem.styleOverrides.root['&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible'].color, t['--nex-color-accent-ink']);
        assert.equal(c.MuiOutlinedInput.styleOverrides.notchedOutline.borderColor, t['--nex-color-border-strong']);
        assert.equal(c.MuiOutlinedInput.styleOverrides.root['&.Mui-error .MuiOutlinedInput-notchedOutline'].borderColor, t['--nex-color-danger']);
        assert.equal(c.MuiButton.styleOverrides.containedSizeSmall.minHeight, 32);
        assert.equal(c.MuiIcon.defaultProps.baseClassName, 'material-icons-round');
        assert.equal(c.MuiCheckbox.styleOverrides.root['& .MuiSvgIcon-root'].color, undefined);
        assert.equal(c.MuiRadio.styleOverrides.root['& .MuiSvgIcon-root'].color, undefined);
        // Every concrete color in the presentation is a current semantic token.
        for (const match of JSON.stringify(o).matchAll(/#[\da-fA-F]{6}\b/g)) assert.ok(Object.values(t).includes(match[0]), match[0]);
    });
}
test('provider composes geometry and one canonical palette, Legacy root opts in only once', () => {
    const provider = fs.readFileSync(path.join(src, 'provider.tsx'), 'utf8');
    assert.match(provider, /presentation === "legacy-operational" \? getLegacyMuiPresentation\(preferences\)/);
    assert.match(provider, /\.\.\.compatibility,\s*palette: getNexMuiPalette\(preferences\)/);
    assert.equal((provider.match(/\bcreateTheme\(/g) || []).length, 1);
    const root = fs.readFileSync(path.join(legacy, 'LegacyRoot.tsx'), 'utf8');
    assert.equal((root.match(/<NexThemeProvider\b/g) || []).length, 1);
    assert.match(root, /<NexThemeProvider presentation="legacy-operational">/);
    const shell = fs.readFileSync(path.join(legacy, 'shell/AppShell.tsx'), 'utf8');
    assert.doesNotMatch(shell, /ThemeProvider|CssBaseline|activeTheme|assets\/theme/);
    assert.doesNotMatch(shell,/ReqFidoStatus/);
    assert.match(require('./fido-gn061c-historical.cjs').undoFidoGN061C('apps/nex-legacy/src/shell/AppShell.tsx',shell),/ReqFidoStatus/);
    for (const marker of ['maintenanceMode && !canAccess', 'ResetWelcomePassword', 'SearchDataProvider', 'Sidenav', 'DashboardNavbar', 'AILayout', '{children}']) assert.ok(shell.includes(marker), marker);
});
test('cart close action no longer accesses custom MUI typography/palette; dead helper gone', () => {
    const cart = require('./fido-gn061d-retirement-contract.cjs').retiredSource('apps/nex-legacy/src/examples/ReqFidoStatus/index.tsx');
    assert.doesNotMatch(cart, /typography:\s*\{\s*size\s*\}|palette:\s*\{\s*dark, white\s*\}/);
    assert.match(cart, /fontSize: "1\.125rem !important"/);
    assert.match(cart, /onClick=\{handleCloseQuoteCart\}/);
    assert.equal(fs.existsSync(path.join(legacy, 'components/MDBox/paletteUtils.ts')), false);
});
test('modified TS/TSX parse without diagnostics', () => {
    for (const f of [path.join(src, 'legacyMuiPresentation.ts'), path.join(src, 'provider.tsx'), ...['LegacyRoot.tsx','App.tsx','shell/AppShell.tsx','examples/ReqFidoStatus/index.tsx'].map(p => path.join(legacy,p))]) {
        const ast = ts.createSourceFile(f, require('./fido-gn061d-retirement-contract.cjs').readWithRetirementHistory(path.relative(path.resolve(__dirname,'../../..'),f).split(path.sep).join('/')), ts.ScriptTarget.Latest, true, f.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
        assert.equal(ast.parseDiagnostics.length, 0, f);
    }
});
// The offline reconstruction has no installed MUI. On a real workspace this
// exercises actual createTheme (not a stub) for every supported preference.
let createTheme;
try { createTheme = require('@mui/material/styles').createTheme; }
catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
const { getNexMuiPalette } = require(path.join(tmp, 'muiPalette.js'));
test('real MUI createTheme composes all eight modes/accents with the same semantic palette', { skip: !createTheme && 'MUI not installed in this runtime' }, () => {
    for (const mode of ['light', 'dark']) for (const accent of ['core', 'blue', 'violet', 'emerald']) {
        const p = { mode, accent }, options = getLegacyMuiPresentation(p), palette = getNexMuiPalette(p);
        const theme = createTheme({ ...options, palette, typography: { ...options.typography, fontFamily: 'Inter, system-ui, sans-serif' }, shape: { borderRadius: 16 } });
        assert.equal(theme.palette.mode, mode);
        assert.equal(theme.palette.primary.main, palette.primary.main);
        assert.equal(theme.palette.background.paper, palette.background.paper);
        assert.equal(theme.palette.text.primary, palette.text.primary);
        assert.equal(theme.breakpoints.values.sm, 576);
        assert.equal(theme.components.MuiIcon.defaultProps.baseClassName, 'material-icons-round');
    }
});
