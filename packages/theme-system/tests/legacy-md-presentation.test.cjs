const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');
const src = path.resolve(__dirname, '../src');
const legacy = path.resolve(__dirname, '../../../apps/nex-legacy/src');
function load(file, dependencies = {}) {
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
        reportDiagnostics: true,
    });
    assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, file);
    const exports = {};
    vm.runInNewContext(result.outputText, { exports, require: name => {
        assert.ok(Object.hasOwn(dependencies, name), `unexpected dependency: ${name}`);
        return dependencies[name];
    }});
    return exports;
}
const tokens = load(path.join(src, 'tokens.ts'));
const mui = load(path.join(src, 'muiPalette.ts'), { './tokens': tokens });
const palette = load(path.join(src, 'legacyConsumerPalette.ts'), { './tokens': tokens, './muiPalette': mui });
const md = load(path.join(src, 'legacyMdPresentation.ts'), { './tokens': tokens, './legacyConsumerPalette': palette });
const roles = ['primary', 'secondary', 'info', 'success', 'warning', 'error', 'light', 'dark', 'white'];
const modes = ['light', 'dark'];
const accents = ['core', 'blue', 'violet', 'emerald'];
const resolve = (value, t) => value.replace(/var\((--nex-[\w-]+)\)/g, (_, key) => {
    assert.ok(t[key], `unknown token: ${key}`); return t[key];
});
function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for (const mode of modes) for (const accent of accents) {
    test(`MD semantic actions ${mode}/${accent}: all roles resolve and filled contrast >= 4.5`, () => {
        const t = tokens.getSemanticThemeTokens({ mode, accent });
        for (const name of roles) {
            const role = md.getLegacyMdAction(name);
            for (const v of Object.values(role)) assert.ok(resolve(v,t));
            for (const key of ['fill', 'hover', 'pressed']) {
                assert.ok(contrast(resolve(role[key],t),resolve(role.on,t)) >= 4.5, `${name}/${key}`);
            }
            assert.ok(contrast(resolve(role.ink,t), t['--nex-color-surface']) >= 4.5, `${name}/ink`);
        }
        for (const key of ['purple','lightPurple','text','dark','light','white','black','transparent','inherit','grey-100','grey-900']) {
            for (const use of ['foreground','background']) assert.ok(resolve(md.resolveLegacyMdColor(key,use),t));
        }
    });
}
function root(file, component) {
    let forward;
    const exports = load(path.join(legacy,file), {
        '@mui/material/styles': { styled: (_base, options) => { forward = options.shouldForwardProp; return callback => callback; } },
        [`@mui/material/${component}`]: { __esModule: true, default: {} },
        '@nex/theme-system': md,
    });
    return { styles: exports.default, forward };
}
const button = root('components/MDButton/MDButtonRoot.ts','Button');
const avatar = root('components/MDAvatar/MDAvatarRoot.ts','Avatar');
const box = root('components/MDBox/MDBoxRoot.ts','Box');
const typography = root('components/MDTypography/MDTypographyRoot.ts','Typography');
test('MD roots execute without a custom MUI theme; button sizes, variants and focus contract', () => {
    const theme = {}; // deliberately contains no palette/functions/borders/boxShadows
    for (const role of roles) for (const variant of ['text','outlined','contained','gradient']) for (const size of ['small','medium','large']) {
        const s = button.styles({theme,ownerState:{color:role,variant,size}});
        assert.ok(s.color); assert.ok(s.background); assert.ok(s['&.Mui-disabled'].color);
        assert.ok(s['&.Mui-focusVisible, &:focus-visible'].outline);
        assert.equal(s.minHeight, {small:32,medium:40,large:47}[size]);
        assert.equal(Boolean(s.border), variant === 'outlined');
        assert.equal(button.styles({theme,ownerState:{color:role,variant,size,iconOnly:true,circular:true}}).width,{small:25.4,medium:38,large:52}[size]);
    }
    assert.equal(button.forward('variant'), true); assert.equal(button.forward('size'), true); assert.equal(button.forward('ownerState'), false);
    for (const size of ['xs','sm','md','lg','xl','xxl']) assert.ok(avatar.styles({theme,ownerState:{size,bgColor:'primary',shadow:'md'}}).width);
    assert.equal(avatar.styles({theme,ownerState:{size:'md',bgColor:'transparent',shadow:'none'}}).background,'transparent');
    assert.equal(box.styles({theme,ownerState:{bgColor:'white',color:'dark',borderRadius:'xl',shadow:'none'}}).borderRadius,'0.75rem');
    assert.equal(box.styles({theme,ownerState:{bgColor:'rebeccapurple'}}).background,'rebeccapurple');
    assert.equal(typography.styles({theme,ownerState:{color:'dark',fontWeight:'medium'}}).fontWeight,600);
    assert.equal(typography.styles({theme,ownerState:{color:'inherit'}}).color,'inherit');
});
test('MD presentation keeps arbitrary CSS, radius and fixed historical grey compatibility', () => {
    assert.equal(md.resolveLegacyMdColor('currentColor','foreground'),'currentColor');
    assert.equal(md.resolveLegacyMdColor(undefined,'background'),undefined);
    assert.equal(md.resolveLegacyMdRadius('18px'),'18px');
    assert.equal(md.resolveLegacyMdShadow('none'),'none');
    assert.notEqual(md.resolveLegacyMdShadow('xs'),md.resolveLegacyMdShadow('lg'));
    assert.equal(md.resolveLegacyMdShadow('none','unknown'),'none');
    assert.equal(md.resolveLegacyMdColor('grey-900','foreground'),palette.getLegacyConsumerPalette({mode:'light',accent:'core'}).grey[900]);
});
test('all migrated roots and auxiliary consumers parse and no longer require custom theme fields', () => {
    const files = ['components/MDBox/MDBoxRoot.ts','components/MDButton/MDButtonRoot.ts','components/MDAvatar/MDAvatarRoot.ts','components/MDTypography/MDTypographyRoot.ts','examples/ReqFidoStatus/ReqFidoStatusRoot.ts','examples/Navbars/styles.ts','layouts/authentication/components/CoverLayout/index.js','layouts/administration/users/checkOperator/userLastAction.js'];
    for (const file of files) {
        const text = fs.readFileSync(path.join(legacy,file),'utf8');
        const ast = ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('.js')?ts.ScriptKind.JSX:ts.ScriptKind.TS);
        assert.equal(ast.parseDiagnostics.length,0,file);
        assert.doesNotMatch(text,/\b(?:functions|boxShadows|borders|gradients)\b/,file);
    }
});
