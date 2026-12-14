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
    test(`operational filters ${mode}/${accent}: menu labels and option indicators`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const role of ['info','count']) pair(value('.nex-op-filter-'+role,'color'),value('.nex-op-filter-'+role,'backgroundColor'));
        for(const key of ['--nex-color-surface','--nex-color-surface-elevated','--nex-color-accent-soft','--nex-color-hover']) {
            pair(value('.nex-op-text','color'),t[key]);
            pair(value('.nex-op-muted','color'),t[key]);
            pair(value('.nex-op-filter-marker','backgroundColor'),t[key],3);
        }
        for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
    });
}
const contract={
  "apps/nex-legacy/src/layouts/clienti/components/FiltersMenu.tsx": {
    "count": 83,
    "sha256": "fca12e242222fe7216d31eb3603e8392f1b0b3cc5d083c7468a41a589f82809a"
  },
  "apps/nex-legacy/src/layouts/preventivi/components/FiltersMenu.tsx": {
    "count": 68,
    "sha256": "6d8931e916c56064da9b82bb677cdef98c6ddae3b0ac198eb6b5c77f1369b458"
  },
  "apps/nex-legacy/src/layouts/purchases/components/FiltersMenu.tsx": {
    "count": 43,
    "sha256": "df3f263f3da5fe140bc682bf7a3b7d8c864c599b31b3ef316f8caab0980b5679"
  },
  "apps/nex-legacy/src/layouts/trackings/components/FiltersMenu.tsx": {
    "count": 53,
    "sha256": "0dda5933078d9c700294d01029fadc05826306dc9b341a61f076170436c8d568"
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/FiltersMenu.tsx": {
    "count": 139,
    "sha256": "dd8308c20ecb7ceead974ddf933feeec57646e412bf4d69cc33d327c91f95139"
  },
  "apps/nex-legacy/src/layouts/listiniPromo/components/CsvMenu.tsx": {
    "count": 30,
    "sha256": "7c37afb6b8620a3eed394807e345c9c227382f1273eb1be3dc0b28343cac2186"
  },
  "apps/nex-legacy/src/layouts/sellout/components/FiltersPanel.tsx": {
    "count": 92,
    "sha256": "184f2ddadc752abdacf4a86d532a83af42a72235ae9de29bd192bd172f6f3b62"
  },
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceFiltersMenu.tsx": {
    "count": 55,
    "sha256": "524ef8e7baa1d00accab5c1abc3f2207e557c63d9a023bb620b3609e466dde9c"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/products/ProductReviewFiltersMenu.tsx": {
    "count": 61,
    "sha256": "01528a013dde821320afe6a96e381262ed7451cb67dcebcc01390c8e3f8cf15f"
  }
};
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
test('nine filter consumers use adaptive menus, central color rules and preserve non-class JSX attributes',()=>{
    const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.equal((s.match(/panelPresentation="adaptive"/g)||[]).length,1,f);
        assert.doesNotMatch(s,/legacy-dark|\bdark:/,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/#(?:[0-9a-f]{3,8})\b|rgba?\(/i,f);
        for(const cls of new Set(s.match(/nex-op-[\w-]+/g)||[])) assert.ok(selectors.has('.'+cls),f+': '+cls);
        assert.deepEqual(operational(src),expected,f);
    }
});
test('filter fingerprint includes style, color, menu appearance and event handlers',()=>{
    const fingerprint=code=>operational(ts.createSourceFile('fixture.tsx',code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX));
    const original='<ContextMenu panelPresentation="adaptive" onClose={()=>close()} panel={<FDSelect color="dark" style={{width:100}} value={filter} onChange={setFilter} className="old"/>}/>';
    assert.deepEqual(fingerprint(original),fingerprint(original.replace('className="old"','className="new"')));
    for(const [a,b] of [['adaptive','legacy-dark'],['close()','reset()'],['width:100','width:200'],['color="dark"','color="light"'],['value={filter}','value={other}']]) assert.notDeepEqual(fingerprint(original),fingerprint(original.replace(a,b)),a);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits adaptive filter indicator selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['@layer components','.nex-op-filter-info','.nex-op-filter-count','.nex-op-filter-marker','var(--nex-color-info-contrast)','var(--nex-color-warning)']) assert.ok(markup.includes(s),s);
});
