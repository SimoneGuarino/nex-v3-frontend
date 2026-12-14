const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const src = path.resolve(__dirname, '../src');
const legacy = path.resolve(__dirname, '../../../apps/nex-legacy/src');
function load(file, dependencies = {}) {
    const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        reportDiagnostics: true,
    });
    assert.equal(diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
    const exports = {};
    vm.runInNewContext(outputText, { exports, require: name => {
        assert.ok(Object.hasOwn(dependencies, name), `unexpected dependency: ${name}`);
        return dependencies[name];
    }});
    return exports;
}
const tokens = load(path.join(src, 'tokens.ts'));
const mui = load(path.join(src, 'muiPalette.ts'), { './tokens': tokens });
const md = load(path.join(src, 'legacyMdPresentation.ts'), { './tokens': tokens });
const modes = ['light', 'dark'];
const accents = ['core', 'blue', 'violet', 'emerald'];
function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
// The retired adapter is deliberately not loaded or recreated. All current MUI colors
// come from the canonical projection, while explicit MD grey-N inputs preserve exact legacy values.
const fixedGreyKeys = {
    100: ['light','bg-app'], 200: ['light','surface-subtle'], 300: ['light','pressed'],
    400: ['light','border'], 500: ['dark','text-muted'], 600: ['light','text-muted'],
    700: ['light','text-secondary'], 800: ['dark','surface-elevated'], 900: ['dark','bg-app'],
};
for (const mode of modes) for (const accent of accents) {
    test(`canonical MUI projection ${mode}/${accent} and exact fixed MD grey compatibility`, () => {
        const p = { mode, accent }, t = tokens.getSemanticThemeTokens(p), palette = mui.getNexMuiPalette(p);
        const allowed = new Set([mode, ...Object.values(t)]);
        const inspect = value => {
            if (value && typeof value === 'object') Object.values(value).forEach(inspect);
            else assert.ok(allowed.has(value), `independent or missing color: ${value}`);
        };
        inspect(palette);
        assert.equal(palette.mode, mode);
        assert.equal(palette.primary.main, t['--nex-color-accent']);
        assert.equal(palette.primary.dark, t['--nex-color-accent-hover']);
        assert.equal(palette.error.main, t['--nex-color-danger']);
        assert.equal(palette.background.paper, t['--nex-color-surface']);
        assert.equal(palette.action.disabledBackground, t['--nex-color-disabled-bg']);
        assert.ok(contrast(palette.primary.main, palette.primary.contrastText) >= 4.5);
        assert.ok(contrast(palette.primary.dark, palette.primary.contrastText) >= 4.5);
        assert.ok(contrast(palette.error.main, palette.error.contrastText) >= 4.5);
        assert.ok(contrast(t['--nex-color-text-secondary'], t['--nex-color-surface-subtle']) >= 4.5);
        const greys = Object.entries(fixedGreyKeys).map(([key,[fixedMode,token]]) => {
            const expected = tokens.getSemanticThemeTokens({ mode:fixedMode, accent:'core' })['--nex-color-'+token];
            for(const usage of ['foreground','background']) assert.equal(md.resolveLegacyMdColor(`grey-${key}`,usage),expected);
            return luminance(expected);
        });
        assert.ok(greys.every((value, i) => !i || value < greys[i - 1]));
    });
}
function* walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, e.name);
        if (e.isDirectory() && !['node_modules','dist','build','coverage','.git','.vite','.cache'].includes(e.name)) yield* walk(file);
        else if (e.isFile() && /\.[cm]?[jt]sx?$/.test(e.name)) yield file;
    }
}
test('MainTheme facade and transitional projection are absent; no source consumer or MainColors remains', () => {
    const root=path.resolve(__dirname,'../../..');
    assert.equal(fs.existsSync(path.join(legacy,'assets/settingsTheme.tsx')),false);
    assert.equal(fs.existsSync(path.join(src,'legacyConsumerPalette.ts')),false);
    for (const parent of ['apps','packages']) for (const project of fs.readdirSync(path.join(root,parent),{withFileTypes:true})) {
        if(!project.isDirectory() || project.name==='nex-legacy-v2')continue;
        const dir=path.join(root,parent,project.name,'src');if(!fs.existsSync(dir))continue;
        for (const file of walk(dir)) {
            const source = fs.readFileSync(file, 'utf8');
            assert.doesNotMatch(source, /\b(?:MainTheme|MainColors|getLegacyConsumerPalette|settingsTheme|legacyConsumerPalette)\b/, file);
        }
    }
});
test('Fido and Orders status helpers are pure and preserve status mapping', () => {
    const fido = load(path.join(legacy, 'layouts/fido/status.js'));
    const orders = load(path.join(legacy, 'layouts/ordini/sbloccoOrdini/statusToColor.ts'));
    assert.deepEqual(Array.from(fido.listOfRequestStatus), ['in attesa', 'in lavorazione', 'approvata', 'rifiutata']);
    assert.deepEqual(Array.from(orders.statusList), ['in Attesa', 'Accettata', 'Rifiutata']);
    const f = ['in attesa', 'in lavorazione', 'approvata', 'rifiutata'];
    const o = ['in Attesa', 'in lavorazione', 'Accettata', 'Rifiutata'];
    const states = ['text-muted', 'warning', 'success', 'danger'];
    for (let i = 0; i < states.length; i++) {
        const foreground = `var(--nex-color-${states[i]})`;
        const background = i ? `var(--nex-color-${states[i]}-soft)` : 'var(--nex-color-surface-subtle)';
        for (const style of [fido.GenStatusColor(f[i]), orders.StatusToColor(o[i], false), orders.StatusToColor(o[i], true)]) {
            assert.equal(style.color, foreground);
            assert.equal(style.backgroundColor, background);
        }
    }
});
test('MessageBox icon styles are semantic and do not require a React context', () => {
    const icons = Object.fromEntries(['icon_allertContained', 'icon_infoContained', 'icon_sucessContained', 'icon_warningContained'].map(key => [key, style => ({ key, ...style })]));
    const { TypeToIcon } = load(path.join(legacy, 'components/MessageBox/utils/typeToIcon.ts'), { 'config/icons': icons });
    for (const [type, role, key] of [['error', 'danger', 'icon_allertContained'], ['success', 'success', 'icon_sucessContained'], ['warning', 'warning', 'icon_warningContained'], ['info', 'info', 'icon_infoContained'], ['unknown', 'info', 'icon_infoContained']]) {
        const icon = TypeToIcon({ type });
        assert.equal(icon.key, key);
        assert.equal(icon.color, `var(--nex-color-${role})`);
        assert.equal(icon.backgroundColor, `var(--nex-color-${role}-soft)`);
        assert.equal(icon.width, 50);
    }
});
