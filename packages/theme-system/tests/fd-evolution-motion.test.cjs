const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const src = fs.readFileSync(path.join(__dirname, '../src/fdEvolutionTokens.ts'), 'utf8');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
assert.equal(out.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
const exportsObject = {};
vm.runInNewContext(out.outputText, { exports: exportsObject });
const { getFDEvolutionMotionSpec, resolveFDEvolutionMotion, getFDEvolutionTokens } = exportsObject;
for (const preference of ['system', 'full', 'reduced']) for (const systemReduced of [false, true]) {
    test(`policy/${preference}/${systemReduced}`, () => {
        assert.equal(resolveFDEvolutionMotion(preference, systemReduced), systemReduced || preference === 'reduced' ? 'reduced' : 'full');
    });
}
for (const [role, ms] of Object.entries({ instant: 80, quick: 160, standard: 240, spatial: 260, signature: 600 })) for (const motion of ['full', 'reduced']) {
    test(`timing/${role}/${motion}`, () => {
        const expected = motion === 'full' ? ms : 0;
        const spec = getFDEvolutionMotionSpec(role, motion);
        assert.equal(spec.durationMs, expected);
        assert.equal(spec.durationSeconds, expected / 1000);
        assert.equal(spec.cssDuration, `${expected}ms`);
        assert.equal(spec.cssDuration, getFDEvolutionTokens('comfortable', motion)[`--nex-motion-${role}`]);
        assert.equal(spec.cssEase, getFDEvolutionTokens()['--nex-motion-ease-out']);
        assert.equal(spec.enabled, motion === 'full');
        assert.notEqual(spec, getFDEvolutionMotionSpec(role, motion));
    });
}
test('motion spec defaults and mutation isolation', () => {
    const spec = getFDEvolutionMotionSpec('quick');
    spec.durationMs = 1;
    assert.equal(getFDEvolutionMotionSpec('quick').durationMs, 160);
});
