const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const coface = 'apps/nex-legacy/src/layouts/sinistriCoface/';
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const {operationalSharedStyles}=load('packages/theme-system/src/operationalSharedPresentation.ts');
const {fdPresentationStyles}=load('packages/theme-system/src/fdPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const colors=new Set(["bg-amber-50", "bg-amber-500", "bg-cyan-500", "bg-emerald-500", "bg-emerald-500/15", "bg-neutral-100", "bg-neutral-100/80", "bg-neutral-200", "bg-neutral-50", "bg-neutral-50/80", "bg-rose-50", "bg-rose-50/70", "bg-rose-500", "bg-rose-500/15", "bg-sky-100", "bg-sky-50", "bg-sky-500/15", "bg-slate-950/95", "bg-white", "bg-white/70", "bg-white/80", "border-amber-200", "border-amber-200/80", "border-neutral-200", "border-neutral-200/80", "border-neutral-300", "border-neutral-300/90", "border-rose-200", "border-rose-200/80", "border-sky-200", "border-sky-500/20", "border-white/10", "dark:bg-amber-950/40", "dark:bg-neutral-800", "dark:bg-neutral-900", "dark:bg-neutral-900/40", "dark:bg-neutral-900/50", "dark:bg-neutral-900/60", "dark:bg-neutral-900/70", "dark:bg-neutral-950", "dark:bg-neutral-950/40", "dark:bg-neutral-950/65", "dark:bg-rose-950/25", "dark:bg-rose-950/35", "dark:bg-rose-950/40", "dark:bg-sky-950/40", "dark:bg-sky-950/60", "dark:border-amber-900/50", "dark:border-amber-900/60", "dark:border-neutral-600", "dark:border-neutral-700", "dark:border-neutral-800", "dark:border-neutral-800/80", "dark:border-rose-900/60", "dark:border-rose-900/70", "dark:border-sky-900/70", "dark:text-amber-100", "dark:text-amber-200", "dark:text-amber-300", "dark:text-emerald-300", "dark:text-neutral-100", "dark:text-neutral-200", "dark:text-neutral-300", "dark:text-neutral-400", "dark:text-rose-200", "dark:text-rose-300", "dark:text-sky-200", "dark:text-sky-300", "nex-op-analytics-tooltip", "nex-op-border", "nex-op-coface-tab-active", "nex-op-coface-tab-invalid", "nex-op-muted", "nex-op-panel-border-strong", "nex-op-panel-danger-bg", "nex-op-panel-danger-border", "nex-op-panel-subtle", "nex-op-panel-surface", "nex-op-panel-warning-bg", "nex-op-panel-warning-border", "nex-op-secondary", "nex-op-skeleton", "nex-op-status-bar-danger", "nex-op-status-bar-info", "nex-op-status-bar-success", "nex-op-status-bar-warning", "nex-op-status-danger", "nex-op-status-info", "nex-op-status-neutral", "nex-op-status-success", "nex-op-status-warning", "nex-op-text", "nex-op-warning", "text-amber-700", "text-amber-800", "text-amber-900", "text-emerald-700", "text-neutral-500", "text-neutral-600", "text-neutral-700", "text-neutral-900", "text-rose-700", "text-sky-700", "text-slate-300", "text-slate-400", "text-white"]);
const seriesColors=new Set(["#f59e0b", "#06b6d4", "#8b5cf6", "#10b981", "#ef4444", "#84cc16", "#ffffff", "rgba(15, 23, 42, 0.18)", "rgba(15, 23, 42, 0.06)", "var(--nex-color-warning)", "var(--nex-color-info)", "var(--nex-color-evolution-ink)", "var(--nex-color-success)", "var(--nex-color-danger)", "var(--nex-color-core-ink)", "var(--nex-color-surface)", "var(--nex-color-border-strong)", "var(--nex-color-hover)"]);
const paintBack={"var(--nex-color-warning)": "#f59e0b", "var(--nex-color-info)": "#06b6d4", "var(--nex-color-evolution-ink)": "#8b5cf6", "var(--nex-color-success)": "#10b981", "var(--nex-color-danger)": "#ef4444", "var(--nex-color-core-ink)": "#84cc16", "var(--nex-color-surface)": "#ffffff", "var(--nex-color-border-strong)": "rgba(15, 23, 42, 0.18)", "var(--nex-color-hover)": "rgba(15, 23, 42, 0.06)"};
function fingerprint(file,body) {
    body=body.replace(/\r\n/g,'\n');
    if(file.endsWith('/CofaceTrendCharts.tsx')) body=body.replace(' className="nex-op-analytics-card nex-op-analytics-chart"','');
    const src=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
    assert.equal(src.parseDiagnostics.length,0,file);
    const edits=[];
    function visit(n) {
        if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail) {
            const raw=n.getText(src),suffix=n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle?2:1;
            const inner=raw.slice(1,-suffix),parts=inner.split(/\s+/).filter(Boolean);
            if(file.endsWith('/CofaceTrendCharts.tsx') && ts.isStringLiteral(n) && seriesColors.has(n.text)) {
                edits.push([n.getStart(src),n.end,JSON.stringify(paintBack[n.text]||n.text)]);
            } else if(parts.some(t=>colors.has(t))) {
                const remaining=parts.filter(t=>!colors.has(t)).join(' ');
                const leading=/^\s/.test(inner)?' ':'';
                const trailing=/\s$/.test(inner)?' ':'';
                edits.push([n.getStart(src),n.end,raw[0]+leading+remaining+trailing+raw.slice(-suffix)]);
            }
        } else ts.forEachChild(n,visit);
    }
    visit(src);
    for(const [a,b,v] of edits.reverse()) body=body.slice(0,a)+v+body.slice(b);
    return crypto.createHash('sha256').update(body).digest('hex');
}




const transition = require("./coface-gn063b-r03-history.json");
const gn063c = require("./coface-gn063c-history.json");
const sha256 = s => crypto.createHash("sha256").update(s.replace(/\r\n/g,"\n")).digest("hex");
const contracts={
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceClaimDialog.tsx": "cd6dbb8f7c57bb8903838fbf830ef0cd768dc4d3835ef4390fbf391240c803b8",
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceImportDialog.tsx": "8359590404e7a27b83e927a0367ace6262b82913f7927a85baba491f61a35e0d",
  "apps/nex-legacy/src/layouts/sinistriCoface/components/CofaceTrendCharts.tsx": "2d0d709fddb8e0a78b5ef7c0d59eee872b7f80c0411c4e2f0c6201a791165f53"
};
const metrics=[['unpaidCredit','Insoluti','warning','warning'],['insuredCredit','Insoluti assicurati','info','primary'],['grossCompensationExpected','Indennizzi lordi','evolution-ink','purple'],['netCompensationReceived','Indennizzi netti','success','success'],['losses','Perdite','danger','error'],['recoveries','Recuperi','core-ink','success']];
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`Coface dialogs and charts ${mode}/${accent}: validation, tooltip, chart series and focus contrast`,()=>{
    const t=getSemanticThemeTokens({mode,accent}),v=k=>t['--nex-color-'+k];
    const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
    const rule=(cls,prop)=>resolve(styles[cls][prop]);
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)} < ${min}`);
    for(const bg of ['surface','surface-subtle','surface-overlay','danger-soft','warning-soft']) {
        for(const fg of ['text-primary','text-muted','text-secondary']) pair(v(fg),v(bg));
    }
    for(const tone of ['warning','info','danger','success','neutral']) pair(rule('.nex-op-status-'+tone,'color'),rule('.nex-op-status-'+tone,'backgroundColor'));
    pair(v('warning'),v('warning-soft'));pair(v('warning'),v('surface'));
    pair(v('focus-ring'),v('surface'),3);
    assert.equal(resolve(operationalSharedStyles['.nex-fd-button.nex-op-coface-tab-invalid:enabled'].borderColor),v('danger'));
    assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-analytics-card'].backgroundColor),v('surface'));
    assert.equal(operationalSharedStyles['.nex-fd-box.nex-op-analytics-card'].backgroundImage,'none');
    assert.equal(rule('.nex-op-analytics-chart .recharts-cartesian-axis-tick-value','fill'),v('text-muted'));
    assert.equal(rule('.nex-op-analytics-tooltip','backgroundColor'),v('surface-overlay'));
    const core=getSemanticThemeTokens({mode,accent:'core'});
    for(const [,,token] of metrics){pair(v(token),v('surface'),3);assert.equal(v(token),core['--nex-color-'+token]);}
    assert.equal(new Set(metrics.map(m=>v(m[2]))).size,6);
});
test('three Coface dialog and chart sources retain full non-color fingerprints and resolve semantic selectors',()=>{
    const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
    for(const [f,h] of Object.entries(contracts)) {
        const live=read(f),next=gn063c[f];
        if(next){assert.equal(sha256(live),next.approvedLiveSha256,f);assert.equal(sha256(next.historicalSource),next.historicalSha256,f);}
        const s=next ? next.historicalSource : live,entry=transition[f];
        if(entry){
            assert.equal(sha256(entry.historicalSource),entry.historicalSha256,f);
            assert.equal(sha256(s),entry.approvedLiveSha256,f);
            assert.equal(fingerprint(f,entry.historicalSource),h,f);
            assert.equal(fingerprint(f,entry.historicalSource.replace(/\n/g,'\r\n')),h,f);
            assert.equal(fingerprint(f,s),fingerprint(f,s.replace(/\n/g,'\r\n')),f);
        }else{assert.equal(fingerprint(f,s),h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);}
        for(const m of live.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
        assert.doesNotMatch(live,/(?<![\w-])(?:bg|text|border)-(?:neutral|gray|sky|blue|yellow|amber|indigo|cyan|violet|emerald|rose|lime|white|slate)(?:-\d+)?\b|\bdark:/,f);
        assert.doesNotMatch(live,/#[0-9a-f]{6}\b|\brgba?\(/i,f);
    }
});
test('Coface fingerprints reject staged attachment, import, chart data, series and geometry edits',()=>{
    const mutations=[
        ['CofaceClaimDialog.tsx','onSubmit(draft)','onSubmit({ ...draft, stagedFiles: [] })'],
        ['CofaceClaimDialog.tsx','selectedFile={draft.stagedFiles}','selectedFile={[]}'],
        ['CofaceImportDialog.tsx','onConfirmImport(selectedFile)','onPreviewImport(selectedFile)'],
        ['CofaceTrendCharts.tsx','dataKey="insuredCredit"','dataKey="unpaidCredit"'],
        ['CofaceTrendCharts.tsx','fill="var(--nex-color-info)"','fill="var(--nex-color-danger)"'],
        ['CofaceTrendCharts.tsx','maxBarSize={56}','maxBarSize={20}'],
    ];
    for(const [name,old,replacement] of mutations){const f=coface+'components/'+name,s=read(f);assert.ok(s.includes(old),name);assert.notEqual(fingerprint(f,s.replace(old,replacement)),fingerprint(f,s),name);}
});
test('Coface chart series, snapshot, import status and staged workflow stay aligned',()=>{
    const chart=read(coface+'components/CofaceTrendCharts.tsx'),claim=read(coface+'components/CofaceClaimDialog.tsx'),imp=read(coface+'components/CofaceImportDialog.tsx');
    const {buildCofacePortfolioSnapshotRows}=load(coface+'utils.ts');
    const rows=buildCofacePortfolioSnapshotRows(null);
    for(const [key,label,token,switchColor] of metrics){
        const row=rows.find(r=>r.key===key);assert.equal(row.label,label);assert.equal(row.color,`var(--nex-color-${token})`);
        assert.ok(chart.includes(`key: "${key}",\n            label: "${label}",\n            color: "${row.color}",\n            switchColor: "${switchColor}"`),key);
    }
    assert.match(chart,/dataKey="insuredCredit"\s+stackId="credit"\s+fill="var\(--nex-color-info\)"/);
    assert.match(chart,/dataKey="uncoveredCredit"\s+stackId="credit"\s+fill="var\(--nex-color-warning\)"/);
    assert.match(chart,/dataKey="netIndemnity"\s+name="Indennizzo netto"\s+stroke="var\(--nex-color-success\)"/);
    assert.equal((chart.match(/stroke: "var\(--nex-color-surface\)"/g)||[]).length,4);
    assert.match(chart,/className="nex-op-analytics-card nex-op-analytics-chart"/);
    assert.match(chart,/cursor=\{\{ stroke: "var\(--nex-color-border-strong\)"/);
    assert.match(chart,/cursor=\{\{ fill: "var\(--nex-color-hover\)"/);
    for(const [status,tone] of [['COMPLETED','success'],['FAILED','danger'],['RUNNING','info']])assert.ok(imp.includes(`case "${status}":\n                return "nex-op-status-${tone}";`));
    assert.match(claim,/selectedFile=\{draft.stagedFiles\}/);assert.match(claim,/onSubmit\(draft\)/);
    assert.match(claim,/aria-invalid=\{isInvalid \|\| undefined\}/);
    assert.match(claim,/nex-op-coface-tab-invalid/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits Coface dialog override and adaptive chart selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles:fdPresentationStyles}),React.createElement(GlobalStyles,{styles:operationalSharedStyles})));
    for(const key of ['@layer components','.nex-fd-button.nex-op-coface-tab-invalid:enabled','.nex-fd-box.nex-op-analytics-card','.nex-op-analytics-chart .recharts-cartesian-axis-tick-value','.nex-op-analytics-tooltip','.nex-op-status-danger','var(--nex-color-surface-overlay)']) assert.ok(markup.includes(key),key);
});
