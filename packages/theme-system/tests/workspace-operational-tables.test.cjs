const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read('packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
const {workspacePresentationStyles:styles}=load('workspacePresentation.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`operational tables ${mode}/${accent}: selection, labels and data indicators`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        const backgrounds=['surface','surface-subtle','surface-elevated','accent-soft','warning-soft'].map(k=>t['--nex-color-'+k]);
        for(const bg of backgrounds){
            pair(value('.nex-table-row','color'),bg);
            pair(value('.nex-table-label','color'),bg);
            pair(t['--nex-color-danger'],bg);
        }
        pair(value('.nex-table-sort-active','color'),t['--nex-color-surface']);
        pair(t['--nex-color-warning'],t['--nex-color-warning-contrast']);
        pair(t['--nex-color-warning'],t['--nex-color-warning-soft']);
        pair(t['--nex-color-text-primary'],t['--nex-color-surface']);
        pair(value('.nex-table-tag-dot','backgroundColor'),value('.nex-table-tag-neutral','backgroundColor'),3);
        assert.equal(value('.nex-table-row.nex-table-row-selected','backgroundColor'),t['--nex-color-accent-soft']);
        for(const [selector,rule] of Object.entries(styles).filter(([s])=>s.includes('nex-table-'))) for(const v of Object.values(rule)) {
            assert.doesNotMatch(v,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector); assert.ok(resolve(v));
        }
    });
}
const contract = {
  "apps/nex-legacy/src/components/Virtualized/table/index.tsx": {
    "count": 65,
    "sha256": "e8c93544140e6fc9f6f952302b0aceb3157e0b2efa199f36006e44752cf0b8e1"
  },
  "apps/nex-legacy/src/components/Virtualized/table/headerVirtualized/headerFIled.tsx": {
    "count": 22,
    "sha256": "94e933400366cdfc86d987960ab42301b999f46c0b89512dfa8c73dac558f380"
  },
  "apps/nex-legacy/src/components/Virtualized/table/headerVirtualized/index.tsx": {
    "count": 25,
    "sha256": "678e54bb343b039a13f343390281cfc768f6795aaabaa0d23ed327c509fcacda"
  },
  "apps/nex-legacy/src/components/Virtualized/grouped/GroupedVirtuoso.tsx": {
    "count": 31,
    "sha256": "4bfa53fab014b2d0e98a1bb23b8f41397973f170cf53e5ac9d63cd43aa6061a2"
  },
  "apps/nex-legacy/src/components/Virtualized/table/retriveElement/index.tsx": {
    "count": 95,
    "sha256": "0bcf3f11e8c0c155c4b98d87382599bc1612e5265893577938d0df81a1e1b0fb"
  },
  "apps/nex-legacy/src/components/Virtualized/table/retriveElement/conditions/type_supplier_eur.tsx": {
    "count": 0,
    "sha256": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "apps/nex-legacy/src/components/Virtualized/table/footerTable/settingsTable/index.tsx": {
    "count": 36,
    "sha256": "4f0bfbdaffcebdb1cfeb1f1a6af37857dcb5167f23fae762461dff9529044bfa"
  },
  "apps/nex-legacy/src/components/Virtualized/table/infoPoupUpMenu/index.tsx": {
    "count": 6,
    "sha256": "d32ba0dacb00dc589664e3398e89b318aa4d101d296752349602fb411121d99e"
  }
};
function operational(src){
    const presentation = n => ts.isJsxAttribute(n) && /^(className|style|sx|color|PaperProps)$/.test(n.name.getText(src));
    // Compare source tokens, not TypeScript printer output (which varies by compiler version).
    function tokens(n, out) {
        if (presentation(n)) return;
        const children = n.getChildren(src);
        if (children.length) {
            for (const child of children) tokens(child,out);
        } else {
            const text = n.getText(src);
            if (text) out.push(text);
        }
    }
    const attrs = [];
    function visit(n) {
        if (presentation(n)) return;
        if (ts.isJsxAttribute(n)) {
            const values = [];
            tokens(n,values);
            attrs.push(values);
        }
        ts.forEachChild(n,visit);
    }
    visit(src);
    return {count:attrs.length,sha256:crypto.createHash('sha256').update(JSON.stringify(attrs)).digest('hex')};
}
test('operational fingerprint ignores presentation and formatting, detects changed handlers and values',()=>{
    const fingerprint = code => operational(ts.createSourceFile('fixture.tsx',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX));
    const original = '<Box onClick={ () => select(row) } data-id={row.id} render={() => <Cell className="old" value={row.total} />} />';
    const styled = '<Box onClick={()=>select(row)} data-id={row.id} render={()=><Cell className="new" value={row.total} style={{color:"red"}}/>}/>';
    assert.deepEqual(fingerprint(original),fingerprint(styled));
    assert.notDeepEqual(fingerprint(original),fingerprint(styled.replace('select(row)','remove(row)')));
    assert.notDeepEqual(fingerprint(original),fingerprint(styled.replace('row.total','row.price')));
});
test('eight table consumers parse, token references resolve and non-presentation JSX attributes are unchanged',()=>{
    const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-[\w-]+/g)||[]));
    const t=getSemanticThemeTokens({mode:'light',accent:'core'});
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/\bdark:/,f);
        assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|rgba?\(/i,f);
        assert.doesNotMatch(s,/MainTheme\(|useNexTheme\(|useMaterialUIController\(/,f);
        for(const cls of new Set(s.match(/nex-(?:table|workspace)-[\w-]+/g))) assert.ok(selectors.has('.'+cls),`${f}: ${cls}`);
        for(const m of s.matchAll(/var\((--nex-[\w-]+)\)/g)) assert.ok(t[m[1]],`${f}: ${m[1]}`);
        assert.deepEqual(operational(src),expected,f);
    }
});
test('table row selection takes precedence and custom data presentation remains compatible',()=>{
    const dir='apps/nex-legacy/src/components/Virtualized/';
    const file=dir+'table/index.tsx',s=read(file),src=ts.createSourceFile(file,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const declaration=src.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='variantClasses');
    assert.ok(declaration);
    const js=ts.transpileModule(declaration.getText(src),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
    const variant=vm.runInNewContext(js+'\nvariantClasses',{clsx:(...args)=>args.filter(Boolean).join(' ')});
    for(const name of ['striped','default']) for(const i of [0,1,2,3]){
        assert.match(variant(name,i,true),/nex-table-row-selected/);
        assert.doesNotMatch(variant(name,i,true),/nex-table-row-(striped|alternate)/);
        assert.equal(variant(name,i,false).includes(name==='striped'?'nex-table-row-striped':'nex-table-row-alternate'),i%2===0);
    }
    for(const p of [/bodySettings\.isSelected\(elm\)/,/bodySettings\?\.onSelect\?\.\(elm, e.ctrlKey \|\| e.metaKey\)/,/onDoubleClick\(elm, e\)/,/elm.onEvidance/,/normalizeConfigColumn/]) assert.match(s,p);
    const cell=read(dir+'table/retriveElement/index.tsx');
    for(const p of [/tableOfColors\?\.\[value\]/,/colorKey.dotDark/,/colIndex.sx \|\| \{\}/,/eval\(blockCondition.condition\)/,/backgroundColor: blockCondition.bg/,/colIndex.render\(\{ elm, index \}\)/]) assert.match(cell,p);
    const supplier=read(dir+'table/retriveElement/conditions/type_supplier_eur.tsx');
    assert.match(supplier,/Math.min\(\.\.\.lows\) \+ \(prop\?\.Siae \?\? 0\) \+ \(prop\?\.Raee \?\? 0\)/);
    for(const cssFile of ['table/ScrollSync.css','grouped/style.css']){
        const css=read(dir+cssFile);assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);assert.match(css,/var\(--nex-color-/);
    }
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits operational table selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const selector of ['.nex-table-row.nex-table-row-selected','.nex-table-row.nex-table-row-striped','.nex-table-sort-active','.nex-table-tag-neutral'])assert.ok(markup.includes(selector),selector);
    assert.match(markup,/background-color:var\(--nex-color-accent-soft\)/);
});
