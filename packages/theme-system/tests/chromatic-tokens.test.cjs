const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nex-chromatic-tokens-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
for (const name of ['tokens', 'muiPalette']) {
    const source = fs.readFileSync(path.join(__dirname, '../src', `${name}.ts`), 'utf8');
    const result = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        reportDiagnostics: true,
    });
    assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
    fs.writeFileSync(path.join(tmp, `${name}.js`), result.outputText);
}
const { getSemanticThemeTokens, defaultThemePreferences, isThemeAccent } = require(path.join(tmp, 'tokens.js'));
const { getNexMuiPalette } = require(path.join(tmp, 'muiPalette.js'));
function luminance(hex) {
    assert.match(hex, /^#[0-9A-Fa-f]{6}$/);
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
const accents = ['core', 'blue', 'violet', 'emerald'];
const surfaces = ['bg-app', 'surface', 'surface-elevated', 'surface-overlay', 'surface-subtle'];
const states = ['success', 'warning', 'danger', 'info'];
const keys = Object.keys(getSemanticThemeTokens(defaultThemePreferences)).sort();
for (const mode of ['light', 'dark']) {
    for (const accent of accents) {
        test(`${mode}/${accent}: contract, contrast and MUI parity`, () => {
            const p = { mode, accent }, t = getSemanticThemeTokens(p), mui = getNexMuiPalette(p);
            const color = key => t[`--nex-color-${key}`];
            const pair = (a, b, min = 4.5) => {
                const ratio = contrast(color(a), color(b));
                assert.ok(ratio >= min, `${a}/${b}: ${ratio.toFixed(3)} < ${min}`);
            };
            assert.equal(keys.length, 52);
            for (const k of ["rating-b", "rating-b-soft", "rating-d", "rating-d-soft"]) assert.ok(keys.includes("--nex-color-"+k));
            assert.deepEqual(Object.keys(t).sort(), keys);
            assert.ok(Object.values(t).every(v => typeof v === 'string' && v.length));
            for (const surface of surfaces) {
                for (const ink of ['text-primary', 'text-secondary', 'text-muted', 'accent-ink', 'evolution-ink']) pair(ink, surface);
                pair('focus-ring', surface, 3);
                pair('border-strong', surface, 3);
            }
            for (const background of ['accent', 'accent-hover', 'accent-pressed']) pair('accent-contrast', background);
            pair('accent-ink', 'accent-soft');
            pair('brand-evolution', 'evolution-contrast');
            for (const state of states) {
                pair(state, `${state}-contrast`);
                pair(state, `${state}-soft`);
            }
            assert.equal(mui.mode, mode);
            assert.deepEqual(mui.primary, { main: color('accent'), contrastText: color('accent-contrast'), dark: color('accent-hover') });
            assert.deepEqual(mui.secondary, { main: color('brand-evolution'), contrastText: color('evolution-contrast') });
            assert.deepEqual(mui.background, { default: color('bg-app'), paper: color('surface') });
            assert.deepEqual(mui.text, { primary: color('text-primary'), secondary: color('text-secondary'), disabled: color('disabled-text') });
            assert.equal(mui.divider, color('border'));
            for (const state of states) assert.deepEqual(mui[state === 'danger' ? 'error' : state], { main: color(state), contrastText: color(`${state}-contrast`) });
            assert.deepEqual(mui.action, { active: color('text-secondary'), hover: color('hover'), selected: color('accent-soft'), disabled: color('disabled-text'), disabledBackground: color('disabled-bg'), focus: color('accent-soft') });
            assert.notEqual(getSemanticThemeTokens(p), t);
        });
    }
}
test('fixed brand identity is independent of personal accent; core is default', () => {
    assert.deepEqual(defaultThemePreferences, { mode: 'light', accent: 'core' });
    for (const mode of ['light', 'dark']) {
        const core = getSemanticThemeTokens({ mode, accent: 'core' });
        for (const accent of accents) {
            assert.ok(isThemeAccent(accent));
            const tokens = getSemanticThemeTokens({ mode, accent });
            for (const key of ['--nex-color-brand-core', '--nex-color-brand-evolution', '--nex-gradient-signature']) assert.equal(tokens[key], core[key]);
        }
        assert.deepEqual(getSemanticThemeTokens({ mode, accent: 'invalid' }), core);
    }
    assert.equal(isThemeAccent('invalid'), false);
});
