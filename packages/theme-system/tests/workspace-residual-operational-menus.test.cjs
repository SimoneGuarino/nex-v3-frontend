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
    test(`residual operational menus ${mode}/${accent}: validation, native fields and text contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        pair(value('.nex-op-filter-danger','color'),value('.nex-op-filter-danger','backgroundColor'));
        pair(value('.nex-op-filter-danger','borderColor'),value('.nex-op-filter-danger','backgroundColor'),3);
        for(const key of ['--nex-color-surface','--nex-color-surface-elevated','--nex-color-surface-overlay']) {
            for(const role of ['text','muted','secondary','info','danger','accent']) pair(value('.nex-op-'+role,'color'),t[key]);
            pair(t['--nex-color-focus-ring'],t[key],3);
        }
        for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
    });
}
const contract={
  "apps/nex-legacy/src/layouts/clienti/components/TopBar.tsx": {
    "count": 127,
    "sha256": "6d46800616b80094fda01a3055deec3a2be53808b178ca6b24e6b8e421d47ae4"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentsPanel.tsx": {
    "count": 217,
    "sha256": "1ff850a568f05714d56e6b5987db02482c4d71ad7fc980c567d3bcbc7873829a"
  },
  "apps/nex-legacy/src/layouts/movimenti/components/Topbar.tsx": {
    "count": 44,
    "sha256": "dd991b8a9ee7c202fb6f9508fe0c128fac1dfc4d544048ee344a58db49ded80e"
  },
  "apps/nex-legacy/src/layouts/fatturati/components/TopBar.tsx": {
    "count": 142,
    "sha256": "0c45b8a84dfc06756aaa16cff93cfb38ad1842120ebd81b8fc51d7d29f3f71cb"
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/index.tsx": {
    "count": 41,
    "sha256": "8683e549c70f84cab77547835feb08338f85c08f27def9155491bb70853e40fd"
  },
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceTrendCharts.tsx": {
    "count": 138,
    "sha256": "756c68b1c3b06ae5b774e4c97583fdd2fa7d6bd2447962f216e2ddeb442bdb10"
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentFiltersMenu.tsx": {
    "count": 56,
    "sha256": "0b922ede37104a2f59d018a8e6df05c7ea20e3521c1159e33b6d34fe0b85e391"
  },
  "apps/nex-legacy/src/layouts/movimenti/components/FiltersMenu.tsx": {
    "count": 57,
    "sha256": "44dd818775b0f4bd7411f59dd94ee4441994472ac2f94313271692afae547849"
  },
  "apps/nex-legacy/src/layouts/fatturati/components/FiltersMenu.tsx": {
    "count": 79,
    "sha256": "051e4068aa83ea1b66e1fc7d65a7ba63ebcd85f63f0a9667ef89bdada5628b6b"
  },
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/comments/CommentsPanel.tsx": {
    "count": 31,
    "sha256": "443d4f4e75f0a873a60a3c68b86977e06db210ad784a42d6afd54ab0f37646a2"
  }
};
const parents={
  "apps/nex-legacy/src/layouts/clienti/components/TopBar.tsx": 1,
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentsPanel.tsx": 1,
  "apps/nex-legacy/src/layouts/movimenti/components/Topbar.tsx": 1,
  "apps/nex-legacy/src/layouts/fatturati/components/TopBar.tsx": 2,
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/index.tsx": 1,
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceTrendCharts.tsx": 1
};
const children=[
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerAttachments/CustomerAttachmentFiltersMenu.tsx",
  "apps/nex-legacy/src/layouts/movimenti/components/FiltersMenu.tsx",
  "apps/nex-legacy/src/layouts/fatturati/components/FiltersMenu.tsx",
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/comments/CommentsPanel.tsx"
];
const cofacePaint = {
  "var(--nex-color-warning)": "#f59e0b",
  "var(--nex-color-info)": "#06b6d4",
  "var(--nex-color-evolution-ink)": "#8b5cf6",
  "var(--nex-color-success)": "#10b981",
  "var(--nex-color-danger)": "#ef4444",
  "var(--nex-color-core-ink)": "#84cc16",
  "var(--nex-color-surface)": "#ffffff",
  "var(--nex-color-border-strong)": "rgba(15, 23, 42, 0.18)",
  "var(--nex-color-hover)": "rgba(15, 23, 42, 0.06)"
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
            if (text) {
                let value = text;
                if (src.fileName.endsWith('/CofaceTrendCharts.tsx') && ts.isStringLiteral(n)) {
                    const attr = (function ancestor(node) { return !node ? undefined : ts.isJsxAttribute(node) ? node : ancestor(node.parent); })(n);
                    if (attr && /^(fill|stroke|cursor|dot|activeDot)$/.test(attr.name.getText(src)) && Object.hasOwn(cofacePaint,n.text)) {
                        value = JSON.stringify(cofacePaint[n.text]);
                    }
                }
                out.push(value);
            }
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
// Approved commercial presentation only, retaining historical operational fingerprints.
const commercialPresentationEdits={
  "apps/nex-legacy/src/layouts/compare/virtualziedTable/index.tsx": [
    {
      "offset": 8696,
      "before": "                    { key: 'Variance', type: 'button', title: 'Variazioni Prezzo & Stock Fornitori', ariaLabel: 'escludi', icon: <GoGraphIcon />, funcAction: IteamInspectVariation, onHoverColor: '#9797976b', dataTour: \"comp-variaz\" },\n",
      "after": "                    { key: 'Variance', type: 'button', title: 'Variazioni Prezzo & Stock Fornitori', ariaLabel: 'escludi', icon: <GoGraphIcon />, funcAction: IteamInspectVariation, onHoverColor: 'var(--nex-color-hover)', dataTour: \"comp-variaz\" },\n"
    },
    {
      "offset": 12058,
      "before": "                color: { prop: ['Prezzo', 'PrezzoListino'], type: 'lowest', cond: '>=', exclude: [0, null, undefined], true: '#ff62621f', false: '#9bc3ff29' },\n",
      "after": "                color: { prop: ['Prezzo', 'PrezzoListino'], type: 'lowest', cond: '>=', exclude: [0, null, undefined], true: 'var(--nex-color-danger-soft)', false: 'var(--nex-color-info-soft)' },\n"
    }
  ]
};
function historicalCommercialSource(f,s){
 const edits=commercialPresentationEdits[f];if(!edits)return s;
 s=s.replace(/\r\n/g,"\n");
 for(const e of [...edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,"commercial edit drift");s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}
 return s;
}
test('seven contextual menus become adaptive and portable JSX contracts are preserved',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.deepEqual(operational(ts.createSourceFile(f,historicalCommercialSource(f,s),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)),expected,f);
        if(parents[f]) {
            assert.equal((s.match(/panelPresentation="adaptive"/g)||[]).length,parents[f],f);
            assert.doesNotMatch(s,/panelPresentation="legacy-dark"/,f);
        }
        for(const cls of new Set(s.match(/nex-op-[\w-]+/g)||[])) assert.ok(selectors.has('.'+cls),f+': '+cls);
        if(children.includes(f)) {
            assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
            assert.doesNotMatch(s,/\[color-scheme:dark\]|\bdark:/,f);
        }
    }
});
test('native attachment fields and comment input use central field styles, while chart series and filter callbacks retain their contracts',()=>{
    const attachment=read(children[0]);
    assert.match(attachment,/const dateClass = "[^"\n]*nex-fd-field/);
    assert.match(attachment,/validateAttachmentFilters\(value\)/);
    assert.match(attachment,/onApply\(value\)/);
    assert.match(attachment,/menuZIndex=\{1700\}/);
    const comments=read(children[3]);
    assert.match(comments,/nex-fd-field nex-fd-field-ghost/);
    assert.match(comments,/AddNote\(uniqueString, row, postText, userContext, abortController\)/);
    assert.match(comments,/RemoveNote\(comments, row,/);
    const coface=read(Object.keys(parents).find(p=>p.endsWith('CofaceTrendCharts.tsx')));
    const metrics=coface.slice(coface.indexOf('panelPresentation="adaptive"'));
    assert.match(metrics,/backgroundColor: metric.color/);
    assert.match(metrics,/setActiveMetricKey\(metric.key\)/);
    assert.match(metrics,/nex-op-border/);
    const calendar=read('apps/nex-legacy/src/layouts/fatturati/components/CalendarMenu.tsx');
    assert.doesNotMatch(calendar,/\b(?:bg|text|border|ring)-(?:neutral|gray|white|black|sky|blue|red|green)(?:-\d+)?\b|\bdark:/);
    assert.match(read('packages/theme-system/src/fdPresentation.ts'),/"\.nex-fd-field:focus, \.nex-fd-field\[aria-expanded=true\]"/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits residual operational menu validation selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const s of ['@layer components','.nex-op-filter-danger','.nex-op-danger','.nex-op-info','var(--nex-color-danger-soft)']) assert.ok(markup.includes(s),s);
});
