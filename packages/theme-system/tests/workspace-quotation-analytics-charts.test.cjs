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
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
const colorTokens=new Set(["border-neutral-200", "bg-white/90", "dark:border-neutral-800", "dark:bg-neutral-900/60", "nex-op-border", "nex-op-panel-translucent", "text-neutral-950", "dark:text-neutral-50", "nex-op-text", "text-neutral-500", "dark:text-neutral-400", "nex-op-muted", "border-neutral-200/80", "bg-neutral-50/70", "dark:bg-neutral-950/55", "nex-op-panel-subtle", "border-neutral-200/70", "bg-neutral-200", "text-neutral-700", "dark:bg-neutral-800", "dark:text-neutral-200", "nex-op-secondary", "text-emerald-800", "dark:text-emerald-300", "nex-op-panel-success-text", "border-neutral-300", "dark:border-neutral-700", "nex-op-panel-border-strong", "border-sky-200/70", "bg-sky-50/60", "dark:border-sky-500/20", "dark:bg-sky-950/15", "nex-op-panel-info-border", "nex-op-panel-info-bg", "text-sky-800", "dark:text-sky-300", "nex-op-info", "dark:text-neutral-300", "bg-white/85", "dark:bg-neutral-900/50", "divide-neutral-200/80", "dark:divide-neutral-800", "nex-op-analytics-divider", "dark:bg-neutral-950/45", "text-neutral-600", "nex-op-analytics-chart", "bg-neutral-950/50", "nex-op-analytics-backdrop", "bg-neutral-50/95", "dark:bg-neutral-950/80", "bg-white/70", "dark:bg-neutral-900/40", "dark:bg-neutral-950/70", "bg-gradient-to-br", "from-white", "via-sky-50", "to-sky-100/60", "dark:from-neutral-950", "dark:via-sky-950/20", "dark:to-neutral-900", "nex-op-analytics-emphasis-info", "text-amber-800", "dark:text-amber-300", "nex-op-warning", "bg-sky-100", "text-sky-700", "dark:bg-sky-500/10", "bg-violet-100", "text-violet-700", "dark:bg-violet-500/10", "dark:text-violet-300", "nex-op-profile-evolution-bg", "nex-op-profile-evolution-text", "bg-emerald-100", "text-emerald-700", "dark:bg-emerald-500/10", "nex-op-panel-success-bg", "bg-amber-100", "text-amber-700", "dark:bg-amber-500/10", "nex-op-panel-warning-bg", "bg-rose-100", "text-rose-700", "dark:bg-rose-500/10", "dark:text-rose-300", "nex-op-panel-danger-bg", "nex-op-danger", "dark:bg-neutral-950/65", "nex-op-analytics-card", "bg-neutral-100", "bg-neutral-50/80", "text-neutral-400", "dark:bg-neutral-900/65", "dark:text-neutral-500", "hover:text-neutral-700", "dark:hover:text-neutral-200", "nex-op-analytics-sort-hover", "nex-op-analytics-sort", "divide-neutral-200/70", "bg-emerald-50/70", "hover:bg-emerald-50", "dark:bg-emerald-950/15", "dark:hover:bg-emerald-950/25", "nex-op-analytics-success-hover", "bg-sky-50/80", "hover:bg-sky-50", "dark:bg-sky-950/20", "dark:hover:bg-sky-950/30", "nex-op-analytics-info-hover", "hover:bg-sky-50/45", "hover:shadow-[inset_3px_0_0_0_rgb(14_165_233/0.35)]", "dark:bg-neutral-950/20", "dark:hover:bg-sky-950/10", "nex-op-analytics-row-hover-shadow", "nex-op-analytics-list-row", "bg-amber-50", "bg-neutral-50/75", "ring-neutral-200/55", "dark:bg-neutral-900/45", "dark:ring-neutral-800/70", "nex-op-status-ring-neutral", "bg-emerald-500", "nex-op-status-bar-success", "bg-neutral-50", "dark:bg-neutral-950", "dark:bg-neutral-950/60", "bg-sky-50", "border-neutral-200/90", "dark:bg-neutral-900", "nex-op-analytics-toggle", "bg-violet-50", "text-amber-500", "border-emerald-300", "bg-emerald-50/75", "dark:border-emerald-800/70", "dark:bg-emerald-950/25", "nex-op-panel-success-border", "border-sky-300", "bg-sky-50/75", "dark:border-sky-800/70", "dark:bg-sky-950/25", "border-sky-200/80", "bg-white", "nex-op-panel-surface", "border-emerald-200/80", "dark:border-emerald-500/20", "border-violet-200/70", "dark:border-violet-500/20", "nex-op-profile-evolution-border", "divide-neutral-200", "dark:border-emerald-800", "dark:hover:bg-emerald-950/35", "dark:border-sky-800", "dark:bg-sky-950/30", "dark:hover:bg-sky-950/40", "hover:border-sky-300", "hover:bg-sky-50/60", "dark:hover:border-sky-700", "dark:hover:bg-sky-950/20", "nex-op-analytics-info-border-hover", "focus-visible:ring-sky-500/40", "nex-op-analytics-focus", "dark:bg-emerald-950/50", "dark:bg-sky-950/60", "border-white/10", "bg-neutral-950/95", "text-neutral-200", "nex-op-analytics-tooltip", "nex-op-analytics-tooltip-shadow", "text-white", "text-neutral-300"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsCustomerParticipants.tsx": "b56a8b8a605fcd8cf8a5e2c845630175a5a6cbdbd4db98d954d3e790bd90ad02",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsDrilldownTimeseries.tsx": "9b32aa833830f9eeba081dd64b8c51ab9f95c7e13a6db7bfd1c2ed4e141d0b99",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsDrilldownTray.tsx": "e7b37c3827a5868f18fe635c6d18fddb12fe7f41d6a934f86955de24c859c82f",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsEconomicSummary.tsx": "00127d92548dd859bcf47ad21419fc76a6a77a133a794b7976b9852aa88c2523",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsEntityCollection.tsx": "f44a3ffcf2c539c395ecd5f17a74fd0166c1450c8a2e77a36a33c2a8c4421c03",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsEntitySidePanel.tsx": "0e48287369986948d0b5ab014f2eed99efbbcd5b0da7c57f205bf500b0b14523",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsEntityTrend.tsx": "e9c379ec1725477830892e2cdf5e595379e879be0e1fee973e029fadce22b425",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsOverview.tsx": "8a7914537f529b3431215517bb33a0550cee0f6342840c3bc5a97c5e31093f1a",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsPerformanceSection.tsx": "18e4d80ebd795320909b98ea67c7232fb790edb5ebc74d78d8c76afc1ed6d3ce",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsTopCustomersList.tsx": "a3eb061873d23f4b6db01ace79060082792c61144933d74e58179258c1a36f90",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsTrendChart.tsx": "4e97c8b1da78cefba9093d7abe643000977fad8ce3d969de7458de9c603ca0b3"
};
function fingerprint(file,body) {
 body=body.replace(/\r\n/g,'\n');
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail){
   const raw=n.getText(source),end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
   const inner=raw.slice(1,-end),tokens=inner.split(/\s+/).filter(Boolean);
   if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}

const paletteFile="apps/nex-legacy/src/layouts/quotazioni/utils/analyticsColorSystem.ts";

const analyticsExports={};
vm.runInNewContext(ts.transpileModule(read(paletteFile),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:analyticsExports});
const {analyticsChartColors,getAnalyticsDrilldownSeriesPresentation}=analyticsExports;
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation analytics charts ${mode}/${accent}: series and section contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const base=getSemanticThemeTokens({mode,accent:'core'});
 const colors=Object.values(analyticsChartColors).map(resolve);
 assert.equal(new Set(colors).size,7);
 for(const series of Object.values(analyticsChartColors)){
  const key=series.slice(4,-1);
  assert.equal(t[key],base[key],'series must be independent of personal accent');
  for(const surface of ['surface','surface-overlay','surface-subtle','surface-elevated']) assert.ok(contrast(resolve(series),t['--nex-color-'+surface])>=3,series+'/'+surface);
 }
 for(const [foreground,background] of [['success','success-soft'],['info','info-soft'],['warning','warning-soft'],['danger','danger-soft'],['evolution-ink','surface-subtle'],['text-muted','surface-overlay'],['text-secondary','surface-overlay'],['text-primary','surface-overlay'],['text-muted','success-soft'],['text-muted','info-soft']]) assert.ok(contrast(t['--nex-color-'+foreground],t['--nex-color-'+background])>=4.5,foreground+'/'+background);
 assert.equal(styles['.nex-op-analytics-chart .recharts-cartesian-axis-tick-value'].fill,'var(--nex-color-text-muted)');
 assert.equal(styles['.nex-op-analytics-tooltip'].backgroundColor,'var(--nex-color-surface-overlay)');
});
test('eleven analytics sections retain full non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s).sha256,h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,h,f);for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|divide|from|via|to)-(?:neutral|gray|slate|white|black|emerald|amber|sky|rose|violet|blue)(?:-\d+)?\b/,f);}
});
test('chart series mapping, fallback and widths retained; chart and ranking presentation use shared classes',()=>{
 for(const [label,key,width] of [['Documenti','neutral',2],['Righe collegate','comparison',2],['Valore collegato','economic',2],['Valore vinto','success',3],['OK','success',3],['Tasso di chiusura','warning',3],['Quotazioni create','info',2],['Chiuse','success',2],['KO','danger',2],['Pendenti','warning',2]]){
  const actual=getAnalyticsDrilldownSeriesPresentation(label,'fallback');assert.equal(actual.color,analyticsChartColors[key],label);assert.equal(actual.strokeWidth,width,label);
 }
 const fallback=getAnalyticsDrilldownSeriesPresentation('altra metrica','fallback');assert.equal(fallback.color,'fallback');assert.equal(fallback.strokeWidth,2);
 const chart=Object.keys(contracts).find(f=>f.endsWith('/AnalyticsTrendChart.tsx')),trend=read(chart);assert.match(trend,/nex-op-analytics-chart/);assert.match(trend,/nex-op-analytics-tooltip/);assert.notEqual(fingerprint(chart,trend.replace('dataKey="label"','dataKey="other"')).sha256,contracts[chart]);
 const top=read(Object.keys(contracts).find(f=>f.endsWith('/AnalyticsTopCustomersList.tsx')));assert.match(top,/nex-op-panel-success-border nex-op-panel-success-bg/);assert.match(top,/nex-op-panel-info-border nex-op-panel-info-bg/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits adaptive chart, tooltip and analytics section overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-op-analytics-chart .recharts-cartesian-axis-tick-value','.nex-op-analytics-chart .recharts-cartesian-grid line','.nex-op-analytics-tooltip','.nex-fd-box.nex-op-analytics-card','.nex-fd-button.nex-op-analytics-sort:hover'])assert.ok(markup.includes(key),key);});
