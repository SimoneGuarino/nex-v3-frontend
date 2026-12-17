const {undoQuotationResidual}=require("./quotation-residual-group-native-contract.cjs");
const {undoQuotationKpiChanges}=require("./quotation-kpi-group-native-contract.cjs");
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
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
    test(`advanced operational menus ${mode}/${accent}: selection, status and text contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        pair(value('.nex-op-check-active','color'),value('.nex-op-check-active','backgroundColor'));
        for(const key of ['--nex-color-surface','--nex-color-surface-elevated','--nex-color-surface-overlay']) {
            for(const role of ['text','muted','secondary','info','danger','warning']) pair(value('.nex-op-'+role,'color'),t[key]);
            pair(value('.nex-op-check-inactive','borderColor'),t[key],3);
            pair(value('.nex-op-check-active','backgroundColor'),t[key],3);
            pair(t['--nex-color-focus-ring'],t[key],3);
        }
        for(const role of ['info','warn','neutral']) pair(value('.nex-op-pill-'+role,'color'),value('.nex-op-pill-'+role,'backgroundColor'));
        for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
    });
}
const contract={
  "apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx": {
    "count": 129,
    "sha256": "00c05e0dc0fbbed0edc8d2fedeba94aa2ce7f729b8e78d27c4e06450f9aeddc4"
  },
  "apps/nex-legacy/src/layouts/quotazioni/pages/quotationDetails.tsx": {
    "count": 292,
    "sha256": "92ab888eea5e9a39b2d3cce7b731617fc2d81b6cd6ece3d7c41b3f4295050390"
  },
  "apps/nex-legacy/src/layouts/shipmentCosts/components/TopBar.tsx": {
    "count": 64,
    "sha256": "5cbf373918301a7d5964abd679e0e8171c916e9c2d325e70a306f6d4c68d52ef"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/main/filters.tsx": {
    "count": 144,
    "sha256": "2009c773454a345b61633d12d3edd14ef216939a21f2c6ce1b41ba2abc10b0c5"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/filters.tsx": {
    "count": 28,
    "sha256": "dca0f461c8aa640b83f7a7f3ac70dea782ccfc0cdde04346852321b336724138"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsFiltersDrawer.tsx": {
    "count": 140,
    "sha256": "4083e1fd6eb589ca96580e01bc4fc747b9c7ee9ee135abab0251b43a911b6d5e"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderPortfolioControls.tsx": {
    "count": 101,
    "sha256": "7e580b657b7a66a5558ddf5577e421314c844d04c3cf633e76e898d3dadeed57"
  },
  "apps/nex-legacy/src/layouts/shipmentCosts/components/tables/SupplierFieldsHeaderMenu.tsx": {
    "count": 49,
    "sha256": "ec9428187b2418bd4375088390b8be91f5b552426cef01790ac4042e544564aa"
  }
};
const parents=[
  "apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx",
  "apps/nex-legacy/src/layouts/quotazioni/pages/quotationDetails.tsx",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/TopBar.tsx",
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderPortfolioControls.tsx",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/tables/SupplierFieldsHeaderMenu.tsx"
];
const children=[
  "apps/nex-legacy/src/layouts/quotazioni/components/main/filters.tsx",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/filters.tsx",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsFiltersDrawer.tsx",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/tables/SupplierFieldsHeaderMenu.tsx"
];
function operational(src){
    const presentation = n => ts.isJsxAttribute(n) && /^(className)$/.test(n.name.getText(src));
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
test('five advanced menus become adaptive and portable JSX contracts are preserved',()=>{
    const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.deepEqual(operational(ts.createSourceFile(f,undoQuotationKpiChanges(f,require("./quotation-detail-access-contract.cjs").undoQuotationDetailAccess(f,undoQuotationResidual(f,s))),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)),expected,f);
        if(parents.includes(f)) {
            assert.equal((s.match(/panelPresentation="adaptive"/g)||[]).length,1,f);
            assert.doesNotMatch(s,/panelPresentation="legacy-dark"/,f);
        }
        for(const cls of new Set(s.match(/nex-op-[\w-]+/g)||[])) assert.ok(selectors.has('.'+cls),f+': '+cls);
        if(children.includes(f)) {
            assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
            assert.doesNotMatch(s,/\[color-scheme:dark\]|\bdark:/,f);
        }
    }
});
test('analytics accordion stays mounted; MEPA draft and supplier selection keep their original interaction contracts',()=>{
    const analytics=read(children.find(p=>p.endsWith('AnalyticsFiltersDrawer.tsx')));
    assert.doesNotMatch(analytics,/pinnedDarkMode=\{true\}/);
    assert.match(analytics,/hidden=\{!expanded\}/);
    assert.match(analytics,/onClickEvent\?\.\(\)/);
    assert.match(analytics,/nex-op-pill-info.*nex-op-pill-neutral/);
    const portfolio=read(parents.find(p=>p.endsWith('TenderPortfolioControls.tsx'))).split('const MdFilterListIcon')[1];
    assert.doesNotMatch(portfolio,/className="dark |\bdark:/);
    assert.match(portfolio,/onChange\(normalizePortfolioFilters\(draft\)\)/);
    assert.match(portfolio,/validatePortfolioFilters\(draft\)/);
    const suppliers=read(parents.find(p=>p.endsWith('SupplierFieldsHeaderMenu.tsx')));
    assert.match(suppliers,/aria-checked=\{allSelected \? true : partiallySelected \? "mixed" : false\}/);
    assert.match(suppliers,/if \(allSelected\) onClear\(\)/);
    assert.match(suppliers,/else onSelectAll\(\)/);
    assert.match(suppliers,/nex-op-check-active/);
    assert.match(suppliers,/nex-op-menu-action/);
    assert.match(suppliers,/disableOpenAnimation/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits advanced operational menu selection and keyboard focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['@layer components','.nex-op-check-active','.nex-op-check-inactive','.nex-op-menu-action:focus-visible','.nex-op-menu-spinner','var(--nex-color-accent-contrast)']) assert.ok(markup.includes(s),s);
});
