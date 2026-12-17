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
    test(`dashboard widgets ${mode}/${accent}: KPI, chart and calendar contrast`,()=>{
        const t=getSemanticThemeTokens({mode,accent});
        const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
        const value=(s,p)=>resolve(styles[s][p]);
        const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
        for(const [selector,rule] of Object.entries(styles).filter(([s])=>s.includes('nex-widget-'))) for(const v of Object.values(rule)) {
            assert.doesNotMatch(v,/#[0-9a-f]{3,8}\b|rgba?\(/i,selector); assert.ok(resolve(v));
        }
        for(const role of ['success','warning','danger','info','evolution']) {
            const s='.nex-widget-kpi-'+role,bg=value(s,'backgroundColor');
            pair(value(s,'color'),bg);
            pair(value('.nex-widget-subtitle','color'),bg);
            pair(t['--nex-color-text-primary'],bg);
        }
        for(const s of ['.nex-widget-success-action','.nex-widget-info-fill']) pair(value(s,'color'),value(s,'backgroundColor'));
        pair(value('.nex-widget-success-action','color'),value('.nex-widget-success-action:enabled:hover','backgroundColor'));
        const series=['info','warning','success','danger'].map(r=>t['--nex-color-'+r]);
        assert.equal(new Set(series).size,4);
        for(const bg of ['surface','surface-subtle','surface-elevated']) {
            for(const r of ['success','warning','evolution','info']) pair(value('.nex-widget-event-'+r,'backgroundColor'),t['--nex-color-'+bg],3);
            for(const c of series) pair(c,t['--nex-color-'+bg],3);
            for(const state of ['active','inactive']) pair(value('.nex-widget-chart-'+state,'fill'),t['--nex-color-'+bg],3);
            pair(value('.nex-widget-calendar-selected','outline').split(' ').at(-1),t['--nex-color-'+bg],3);
        }
    });
}
// All non-presentation JSX attributes (except fallback wrapping styled JSX), baseline P02.3c.4a.
const contract = {
  "apps/nex-legacy/src/layouts/dashboard/widgets/CalendarWidget.tsx": {
    "count": 62,
    "sha256": "af1b09e43925b56d33b7a6ada4fb70963a58e6fbf8a7c8d0cca769dca55f11da"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/CompareStatsWidget.tsx": {
    "count": 44,
    "sha256": "e1947f8c005a530a8b5c554fdf568399ae737bcc00448cf02de2d08035d06fa0"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/FidiStatusWidget.tsx": {
    "count": 18,
    "sha256": "318658fb6dde6fc119c21c0986f31d25e7e62f21436793cac36dd0bbb7b9e957"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/NotesWidget.tsx": {
    "count": 47,
    "sha256": "8edd5d21a725e59b7cd7cf697a76c8c0a81422ad19ededa2c4be7c3a3a0f5a67"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/OrderFBWidget.tsx": {
    "count": 30,
    "sha256": "7ba01fcd4ad02308916e7ade4c45f896c983b3f3aedcd57a5b02f1c6aae7bf63"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/ReleaseNotesWidget.tsx": {
    "count": 8,
    "sha256": "da8db5f5ec0d82efa481241a641d6f1c1be20a6bae3d3715384c47229744d1ea"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/StocksTargetWidget.tsx": {
    "count": 32,
    "sha256": "250c7103d2b7457d90166c5c00f256414b2fa2af58ea2bc163823f9a7a95795a"
  },
  "apps/nex-legacy/src/layouts/dashboard/widgets/WelcomeBackWidget.tsx": {
    "count": 24,
    "sha256": "0669c6127c8d051fe749ef66c9be784144413d6421aaf65ae330fb99e99f7ce8"
  }
};
function operational(src) {
    const attrs=[];
    function visit(n){if(ts.isJsxAttribute(n)&&!/^(className|style|color|fallback)$/.test(n.name.getText(src))) attrs.push(n.getText(src));ts.forEachChild(n,visit);}
    visit(src);return {count:attrs.length,sha256:crypto.createHash('sha256').update(JSON.stringify(attrs)).digest('hex')};
}
test('eight widgets parse; no fixed UI color utilities; non-presentation JSX attributes preserved',()=>{
    const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-[\w-]+/g)||[]));
    for(const [f,expected] of Object.entries(contract)) {
        const s=read(f),src=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
        assert.equal(src.parseDiagnostics.length,0,f);
        assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|fill|stroke|accent)-(?:blue|sky|violet|purple|fuchsia|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b/,f);
        assert.doesNotMatch(s,/dark:/,f);
        for(const cls of new Set(s.match(/nex-(?:legacy|workspace|widget)-[\w-]+/g))) assert.ok(selectors.has('.'+cls),`${f}: ${cls}`);
        // GN-02.3B.R03: only the two KPI destinations are intentionally changed.
        const baseline = f.endsWith('/CompareStatsWidget.tsx')
            ? ts.createSourceFile(f, s
                .replace('disp=1&dfcat=0&dfval=0")}', 'skip=0&disp=1&dfcat=0&dfval=0.1")}')
                .replace('disp=1&dfcat=1&dfval=-0.1")}', 'skip=0&disp=1&dfcat=0&dfval=-0.1")}'), ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
            : src;
        assert.deepEqual(operational(baseline),expected,f);
    }
});
test('saved drawing and calendar colors remain compatible; Fido state mapping and chart data retained',()=>{
    const dir='apps/nex-legacy/src/layouts/dashboard/widgets/';
    const note=read(dir+'NotesWidget.tsx'),calendar=read(dir+'CalendarWidget.tsx'),fido=read(dir+'FidiStatusWidget.tsx'),stock=read(dir+'StocksTargetWidget.tsx');
    assert.match(note,/const PALETTE = \["#6EE7B7", "#60A5FA", "#F59E0B", "#A78BFA", "#F87171", "#10B981"\];/);
    for(const p of [/smartdash\.papernote\.v1/,/localStorage.setItem\(LS_KEY, JSON.stringify\(state\)\)/,/destination-out/,/ctx.strokeStyle = s.tool === "eraser" \? "rgba\(0,0,0,1\)" : s.color/,/const exportRTF =/]) assert.match(note,p);
    for(const p of [/smartdash\.calendar\.events\.v1/,/type EventColor = "emerald" \| "amber" \| "violet" \| "sky"/,/emerald: "nex-widget-event-success"/,/amber: "nex-widget-event-warning"/,/violet: "nex-widget-event-evolution"/,/sky: "nex-widget-event-info"/]) assert.match(calendar,p);
    for(const p of [/"in lavorazione": \{ base: "var\(--nex-color-info\)" \}/,/"in attesa": \{ base: "var\(--nex-color-warning\)" \}/,/"approvata": \{ base: "var\(--nex-color-success\)" \}/,/"rifiutata": \{ base: "var\(--nex-color-danger\)" \}/,/Math.round\(\(value \/ yMax\) \* CHART_H\)/,/FidiAPI\(/]) assert.match(fido,p);
    for(const p of [/const h = \(v \/ max\) \* \(H - 8\)/,/top4.map/,/growthPct\(totalNow, totalPrev\)/]) assert.match(stock,p);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }
test('real MUI emits dashboard widget semantic selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'); const {renderToString}=require('react-dom/server');
    const markup=renderToString(React.createElement(require(globalStylesPath).default,{styles}));
    for(const sel of ['.nex-widget-kpi-success','.nex-widget-event-info','.nex-widget-calendar-selected','.nex-widget-chart-active','.nex-widget-swatch:focus-visible']) assert.ok(markup.includes(sel),sel);
    assert.match(markup,/fill:var\(--nex-color-evolution-ink\)/);
});
