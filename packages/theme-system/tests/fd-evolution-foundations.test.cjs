const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const src = path.resolve(__dirname, '../src');
function load(name) {
    const source = fs.readFileSync(path.join(src, `${name}.ts`), 'utf8');
    const out = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
    assert.equal(out.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
    const exports = {};
    vm.runInNewContext(out.outputText, { exports });
    return exports;
}
const { getFDEvolutionTokens } = load('fdEvolutionTokens');
const { getSemanticThemeTokens } = load('tokens');
const modes = ['light', 'dark'];
const accents = ['core', 'blue', 'violet', 'emerald'];
const densities = [['compact','32px','8px','36px'], ['comfortable','38px','16px','48px'], ['standard','38px','16px','48px'], ['touch','48px','16px','52px']];
const timings = { instant: '80ms', quick: '160ms', standard: '240ms', spatial: '260ms', signature: '600ms' };
for (const mode of modes) for (const accent of accents) for (const [density,height,padding,row] of densities) for (const motion of ['full','reduced']) {
    test(`${mode}/${accent}/${density}/${motion}`, () => {
        const semantic = getSemanticThemeTokens({mode,accent});
        const tokens = getFDEvolutionTokens(density,motion);
        assert.equal(Object.keys(semantic).length,52);
        assert.equal(tokens['--nex-density-control-height'],height);
        assert.equal(tokens['--nex-density-control-padding-inline'],padding);
        assert.equal(tokens['--nex-density-row-min-height'],row);
        for (const [k,v] of Object.entries(tokens)) {
            assert.ok(!(k in semantic), `overwrites existing token ${k}`);
            for (const [, ref] of v.matchAll(/var\((--nex-[\w-]+)\)/g)) assert.ok(semantic[ref], `unresolved ${ref}`);
        }
        for (const [k,v] of Object.entries(timings)) assert.equal(tokens[`--nex-motion-${k}`],motion==='reduced'?'0ms':v);
        assert.equal(tokens['--nex-material-chromatic'],'var(--nex-gradient-signature)');
        assert.notEqual(tokens,getFDEvolutionTokens(density,motion));
    });
}
test('defaults, fresh values and opt-in isolation', () => {
    const tokens = getFDEvolutionTokens();
    assert.equal(tokens['--nex-density-control-height'],'38px');
    tokens['--nex-density-control-height']='1px';
    assert.equal(getFDEvolutionTokens()['--nex-density-control-height'],'38px');
    for (const name of ['provider.tsx','themeStore.ts','fdPresentation.ts']) {
        assert.doesNotMatch(fs.readFileSync(path.join(src,name),'utf8'), /fdEvolutionTokens|getFDEvolutionTokens/);
    }
    assert.match(fs.readFileSync(path.join(src,'index.ts'),'utf8'), /export \* from "\.\/fdEvolutionTokens"/);
});
