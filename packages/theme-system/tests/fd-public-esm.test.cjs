const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ts = require('typescript');

const entry = path.resolve(__dirname, '../../fd-ui/src/index.ts');
// Resolve local declarations using the checker; no external runtime dependencies
// are needed to distinguish interfaces/type aliases from JS values.
const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true, noEmit: true,
});
const checker = program.getTypeChecker();
const source = program.getSourceFile(entry);
assert.ok(source, entry);
const exportsByName = new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(source)).map(s => [s.name, s]));
function isRuntimeValue(symbol) {
    assert.ok(symbol);
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    assert.notEqual(target.name, 'unknown', `unresolved export: ${symbol.name}`);
    return Boolean(target.flags & ts.SymbolFlags.Value);
}

test('FD UI source barrel marks every type-only named re-export explicitly', () => {
    const invalid = [];
    for (const statement of source.statements) {
        if (!ts.isExportDeclaration(statement) || !statement.exportClause || !ts.isNamedExports(statement.exportClause)) continue;
        for (const specifier of statement.exportClause.elements) {
            if (!statement.isTypeOnly && !specifier.isTypeOnly && !isRuntimeValue(exportsByName.get(specifier.name.text))) {
                invalid.push(specifier.name.text);
            }
        }
    }
    assert.deepEqual(invalid, []);
});

test('isolated ESM transpilation preserves value exports and removes type-only exports', () => {
    const emitted = ts.transpileModule(source.text, {
        fileName: entry,
        compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, isolatedModules: true },
    }).outputText;
    const js = ts.createSourceFile('index.js', emitted, ts.ScriptTarget.ES2020, true, ts.ScriptKind.JS);
    const actual = js.statements.flatMap(statement =>
        ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)
            ? statement.exportClause.elements.map(s => s.name.text) : []);
    const expected = [...exportsByName].filter(([, symbol]) => isRuntimeValue(symbol)).map(([name]) => name);
    assert.deepEqual(actual.sort(), expected.sort());
});

test('public TypeScript contracts remain available alongside FDBox runtime export', () => {
    for (const name of ['FDBoxProps', 'FDColor', 'FDButtonVariant']) {
        assert.ok(exportsByName.has(name), name);
        assert.equal(isRuntimeValue(exportsByName.get(name)), false, name);
    }
    assert.equal(isRuntimeValue(exportsByName.get('FDBox')), true);
});
