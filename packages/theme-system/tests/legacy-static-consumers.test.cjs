const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');

const legacyRoot = path.resolve(__dirname, '../../../apps/nex-legacy/src');
const legacyThemes = ['assets/theme', 'assets/theme-dark'];

const migrated = [
    'components/FDSearch/searchHere.tsx',
    'components/Virtualized/table/footerTable/index.tsx',
    'config/icons.js',
    'examples/Footer/index.tsx',
    'examples/Navbars/components/dayNightMode.tsx',
    'layouts/compare/filter/Search/searchHere.tsx',
    'layouts/configuratore/obiettiviCommerciali/index.tsx',
    'layouts/configuratore/obiettiviStocks/index.tsx',
    'layouts/contribuzione/table/actionsBar/index.js',
    'layouts/contribuzione/table/extraBar/components/contribution_comp.tsx',
    'layouts/contribuzione/table/extraBar/index.tsx',
    'layouts/contribuzione/table/extraBar/tag.tsx',
    'layouts/contribuzione/table/paramBar/index.js',
    'layouts/drive/brandsDrive/search/hintBox.js',
    'layouts/ordini/sbloccoOrdini/management/components/filters/index.tsx',
    'layouts/ordini/sbloccoOrdini/requests/components/blocks/fatturati.tsx',
    'layouts/pesiVolumi/components/chrono.tsx',
    'layouts/pesiVolumi/components/subHeader.tsx',
    'layouts/pesiVolumi/index.tsx',
];
const normalize = value => value.split(path.sep).join('/');
const isOldTheme = rel => legacyThemes.some(dir => rel === dir || rel.startsWith(`${dir}/`));
function* walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (isOldTheme(normalize(path.relative(legacyRoot, full)))) continue;
        if (entry.isDirectory()) yield* walk(full);
        else if (/\.[jt]sx?$/.test(entry.name)) yield full;
    }
}
function parse(file) {
    const source = fs.readFileSync(file, 'utf8');
    // Legacy Vite permits JSX inside .js files.
    const kind = /\.jsx?$/.test(file) ? ts.ScriptKind.JSX : /\.tsx$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
}
function oldImports(file, sourceFile) {
    const imports = [];
    function visit(node) {
        let spec;
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) spec = node.moduleSpecifier;
        if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
            (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) spec = node.arguments[0];
        if (spec && ts.isStringLiteralLike(spec)) {
            const rel = spec.text.startsWith('.') ? normalize(path.relative(legacyRoot, path.resolve(path.dirname(file), spec.text))) : spec.text;
            if (isOldTheme(rel)) imports.push(rel);
        }
        ts.forEachChild(node, visit);
    }
    visit(sourceFile);
    return imports;
}
const tokenSource = fs.readFileSync(path.resolve(__dirname, '../src/tokens.ts'), 'utf8');
const result = ts.transpileModule(tokenSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, reportDiagnostics: true });
assert.equal(result.diagnostics.filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
const exportsObject = {};
vm.runInNewContext(result.outputText, { exports: exportsObject });

test('no direct Legacy theme imports or old theme directories remain', () => {
    const actual = [];
    for (const file of walk(legacyRoot)) {
        if (oldImports(file, parse(file)).length) actual.push(normalize(path.relative(legacyRoot, file)));
    }
    assert.deepEqual(actual.sort(), []);
    for (const dir of legacyThemes) assert.equal(fs.existsSync(path.join(legacyRoot, dir)), false, dir);
});
test('all 19 migrated consumer files parse and contain no direct static Legacy theme import', () => {
    for (const rel of migrated) {
        const file = path.join(legacyRoot, rel);
        const ast = parse(file);
        assert.equal(ast.parseDiagnostics.length, 0, rel);
        assert.deepEqual(oldImports(file, ast), [], rel);
    }
});
test('semantic CSS references in migrated consumers resolve for all eight theme combinations', () => {
    const refs = new Set();
    for (const rel of migrated) {
        const text = fs.readFileSync(path.join(legacyRoot, rel), 'utf8');
        for (const match of text.matchAll(/var\((--nex-color-[\w-]+)\)/g)) refs.add(match[1]);
    }
    assert.ok(refs.size >= 15);
    for (const mode of ['light', 'dark']) {
        for (const accent of ['core', 'blue', 'violet', 'emerald']) {
            const tokens = exportsObject.getSemanticThemeTokens({ mode, accent });
            for (const ref of refs) assert.ok(tokens[ref], `${mode}/${accent}: missing ${ref}`);
        }
    }
});
test('icon helpers keep the caller sx spread after the semantic default', () => {
    const text = fs.readFileSync(path.join(legacyRoot, 'config/icons.js'), 'utf8');
    assert.match(text, /const defaultIconColor = "var\(--nex-color-text-secondary\)"/);
    assert.equal((text.match(/color:\s*defaultIconColor,\s*\.\.\.sx/g) || []).length, 81);
    assert.doesNotMatch(text, /theme\.palette/);
});
test('removed theme prop is not passed through the migrated subheaders', () => {
    for (const rel of ['layouts/pesiVolumi/index.tsx', 'layouts/pesiVolumi/components/subHeader.tsx', 'layouts/contribuzione/table/extraBar/index.tsx', 'layouts/contribuzione/table/extraBar/tag.tsx', 'layouts/contribuzione/table/extraBar/components/contribution_comp.tsx']) {
        const text = fs.readFileSync(path.join(legacyRoot, rel), 'utf8');
        assert.doesNotMatch(text, /theme\s*=\s*\{theme\}|theme:\s*any\b/, rel);
    }
});
