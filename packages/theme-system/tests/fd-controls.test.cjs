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
const { fdTones, fdPresentationStyles: styles } = load(path.join(src, 'fdPresentation.ts'));
const { fdFieldClasses } = load(path.join(fd, 'palette/semanticClasses.ts'));
function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
for (const mode of ['light','dark']) for (const accent of ['core','blue','violet','emerald']) {
    test(`FD controls ${mode}/${accent}: resolved colors and readable field text`, () => {
        const t = getSemanticThemeTokens({mode,accent});
        const resolve = value => value.replace(/var\((--nex-[\w-]+)\)/g, (_, key) => {
            assert.ok(t[key], `unknown token: ${key}`); return t[key];
        });
        for (const [selector,rule] of Object.entries(styles)) {
            if (!/field|select|checkbox|switch/.test(selector)) continue;
            for (const value of Object.values(rule)) if (typeof value === 'string') {
                for (const [,key] of value.matchAll(/var\((--nex-[\w-]+)\)/g)) {
                    if (key.startsWith('--nex-fd-')) assert.ok(Object.values(fdTones).every(tone => key.slice(9) in tone), key);
                    else assert.ok(t[key], key);
                }
            }
        }
        const surface = t['--nex-color-surface'];
        const ink = t['--nex-color-text-primary'];
        const muted = t['--nex-color-text-muted'];
        for (const [name,role] of Object.entries(fdTones)) {
            const bg = name === 'light' || name === 'transparent' ? surface : name === 'dark' ? t['--nex-color-surface-overlay'] : resolve(role.soft);
            assert.ok(contrast(bg,ink) >= 4.5, `${name}/text`);
            assert.ok(contrast(bg,muted) >= 4.5, `${name}/placeholder`);
        }
        assert.ok(contrast(t['--nex-color-accent-soft'],t['--nex-color-accent-ink']) >= 4.5);
        assert.ok(contrast(t['--nex-color-surface-elevated'],ink) >= 4.5);
        assert.ok(contrast(surface,t['--nex-color-border-strong']) >= 3);
        for (const name of ['primary','success','warning','error','purple']) {
            const role = fdTones[name]; assert.ok(contrast(resolve(role.fill),resolve(role.on)) >= 3, name);
        }
    });
}
test('field class helper preserves variants and maps date auto to adaptive light surface', () => {
    for (const variant of ['outline','filled','underline','ghost','text']) {
        const c = fdFieldClasses(variant,'primary');
        assert.match(c.base,/nex-fd-field nex-fd-field-/);
        assert.ok(c.base.includes(`nex-fd-field-${variant}`));
        assert.match(c.floating,/nex-fd-field-floating/);
        assert.match(c.base,/nex-fd-tone-primary/);
        assert.equal(c.error,'nex-fd-field-error');
    }
    assert.match(fdFieldClasses('underline','auto').base,/nex-fd-tone-light border-0 border-b/);
});
test('six migrated controls parse and have no independent color classes', () => {
    for (const name of ['FDInput','FDTextArea','FDDate','FDSelect','FDCheckbox','FDSwitch']) {
        const f=path.join(fd,'UI/input',name+'.tsx'), s=fs.readFileSync(f,'utf8');
        assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0,name);
        const code=s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
        assert.doesNotMatch(code,/\b(?:bg|text|border|ring|accent|placeholder|outline)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|slate|red|green|emerald|teal|yellow|amber|rose|white|black)(?:-\d+)?\b/,name);
        assert.doesNotMatch(code,/\bconst palette\s*[:=]|palette\[/,name);
    }
});
test('select portal, keyboard selection, native date scope and disabled/error styling contracts', () => {
    const select=fs.readFileSync(path.join(fd,'UI/input/FDSelect.tsx'),'utf8');
    const date=fs.readFileSync(path.join(fd,'UI/input/FDDate.tsx'),'utf8');
    assert.match(select,/createPortal\(menuContent, document.body\)/);
    assert.match(select,/data-active=\{active\}/);
    assert.match(select,/aria-selected=\{sel\}/);
    assert.match(select,/error \? vCfg.error/);
    assert.match(date,/hideNativeIndicator \? "nex-fd-field-hide-native"/);
    assert.doesNotMatch(date,/<style>/);
    assert.ok(styles['.nex-fd-field:disabled'].backgroundColor);
    assert.ok(styles['.nex-fd-field.nex-fd-field-error'].borderColor);
    assert.ok(styles['.nex-fd-field:focus, .nex-fd-field[aria-expanded=true]'].outline);
    assert.ok(styles['.nex-fd-select-option[aria-selected=true]'].backgroundColor);
});
let globalStylesPath;
try { globalStylesPath = require.resolve('@mui/material/GlobalStyles'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real MUI emits semantic control rules including portal and native indicators', {skip: !globalStylesPath && 'MUI not installed in this runtime'}, () => {
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-fd-field::placeholder','.nex-fd-select-menu','.nex-fd-switch-thumb','.nex-fd-checkbox-input','.nex-fd-field-hide-native::-webkit-calendar-picker-indicator']) assert.ok(markup.includes(selector),selector);
    assert.match(markup,/accent-color:var\(--nex-color-accent\)/);
});
