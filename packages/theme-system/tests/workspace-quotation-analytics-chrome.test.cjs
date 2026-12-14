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
const colorTokens=new Set(["text-neutral-950", "dark:text-neutral-50", "nex-op-text", "text-neutral-500", "dark:text-neutral-400", "nex-op-muted", "focus-visible:ring-sky-500/40", "nex-op-analytics-focus", "ring-sky-300/70", "dark:ring-sky-500/40", "nex-op-analytics-ring", "border-sky-500", "text-sky-800", "dark:border-sky-400", "dark:text-sky-300", "nex-op-analytics-accent-border", "nex-op-accent", "border-transparent", "hover:border-neutral-300", "hover:text-neutral-900", "dark:hover:border-neutral-700", "dark:hover:text-neutral-100", "nex-op-analytics-transparent-border", "nex-op-analytics-border-hover", "nex-op-hover-text", "text-amber-500", "nex-op-warning", "text-rose-500", "nex-op-danger", "text-sky-500", "nex-op-info", "border-neutral-300", "bg-white/50", "dark:border-neutral-700", "dark:bg-neutral-950/40", "nex-op-panel-border-strong", "nex-op-analytics-wash", "border-t-sky-500", "nex-op-analytics-spinner", "border-neutral-200", "nex-op-border", "bg-gradient-to-br", "nex-op-analytics-emphasis", "border-sky-200/80", "bg-white/90", "dark:border-sky-500/30", "dark:bg-neutral-950/85", "nex-op-panel-info-border", "nex-op-panel-translucent", "border-white/70", "bg-white/80", "dark:border-white/5", "dark:bg-neutral-900/70", "border-neutral-200/80", "text-neutral-600", "hover:bg-white", "dark:bg-neutral-900/80", "dark:text-neutral-300", "dark:hover:bg-neutral-900", "nex-op-secondary", "nex-op-hover", "focus-visible:ring-sky-500/50", "dark:bg-neutral-900/85", "border-neutral-200/70", "dark:border-neutral-800/80", "border-neutral-200/90", "bg-white/95", "shadow-[0_8px_24px_-18px_rgba(15,23,42,0.45)]", "dark:border-neutral-800", "dark:bg-neutral-950/92", "nex-op-analytics-header-shadow", "nex-op-analytics-header", "text-neutral-400", "dark:text-neutral-500", "bg-emerald-50", "text-emerald-700", "dark:bg-emerald-500/10", "dark:text-emerald-300", "nex-op-analytics-accent-bg", "text-neutral-800", "dark:text-neutral-100", "bg-emerald-500", "nex-op-progress-active", "dark:text-white", "nex-op-analytics-tab-active", "nex-op-analytics-tab-idle", "bg-neutral-100", "dark:bg-neutral-900", "nex-op-panel-subtle", "dark:bg-neutral-800", "bg-white/45", "dark:bg-neutral-950/30", "hover:bg-neutral-50", "dark:hover:bg-neutral-900/60", "bg-neutral-50", "border-neutral-200/60", "dark:bg-neutral-950/55", "dark:bg-neutral-950/70", "text-neutral-900", "dark:text-gray-200", "border-amber-200/70", "dark:border-amber-500/20", "nex-op-panel-warning-border", "nex-op-analytics-focus-banner", "text-amber-900", "dark:text-amber-200", "dark:text-neutral-200", "nex-op-status-neutral", "from-white", "via-slate-50", "to-neutral-50/90", "dark:from-neutral-950", "dark:via-neutral-950", "dark:to-neutral-900/80", "nex-op-analytics-emphasis-neutral", "border-emerald-200", "text-emerald-800", "dark:border-emerald-500/30", "nex-op-status-success", "border-emerald-200/80", "bg-emerald-50/80", "dark:border-emerald-500/25", "dark:bg-emerald-950/20", "nex-op-panel-success-border", "nex-op-panel-success-bg", "via-emerald-50", "to-emerald-100/60", "dark:via-emerald-950/20", "nex-op-analytics-emphasis-success", "nex-op-panel-success-text", "border-amber-200", "bg-amber-50", "text-amber-800", "dark:border-amber-500/30", "dark:bg-amber-500/10", "dark:text-amber-300", "nex-op-status-warning", "border-amber-200/80", "bg-amber-50/80", "dark:border-amber-500/25", "dark:bg-amber-950/20", "nex-op-panel-warning-bg", "via-amber-50", "to-amber-100/60", "dark:via-amber-950/20", "nex-op-analytics-emphasis-warning", "border-sky-200", "bg-sky-50", "dark:bg-sky-500/10", "nex-op-status-info", "bg-sky-50/80", "dark:border-sky-500/25", "dark:bg-sky-950/20", "nex-op-panel-info-bg", "via-sky-50", "to-sky-100/60", "dark:via-sky-950/20", "nex-op-analytics-emphasis-info", "border-rose-200", "bg-rose-50", "text-rose-800", "dark:border-rose-500/30", "dark:bg-rose-500/10", "dark:text-rose-300", "nex-op-status-danger", "border-rose-200/80", "bg-rose-50/80", "dark:border-rose-500/25", "dark:bg-rose-950/20", "nex-op-panel-danger-border", "nex-op-panel-danger-bg", "via-rose-50", "to-rose-100/60", "dark:via-rose-950/20", "nex-op-analytics-emphasis-danger", "border-neutral-700", "bg-neutral-800", "text-neutral-200", "nex-op-analytics-dark-pill", "nex-op-analytics-elevated", "from-neutral-800", "via-neutral-850", "to-neutral-900", "nex-op-analytics-emphasis-dark", "bg-amber-500", "nex-op-status-bar-warning", "bg-sky-500", "nex-op-status-bar-info"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/shared.tsx": "9e4d6e185aa5f29877611fbdfa100c93891377c5c983ed1dfa95c1e5f835be11",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsWorkspaceTabs.tsx": "a8304ea1f51efca0e0ec2928f93903e827b9182b6ed228247fccbfafef1ab4bc",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsCollapsibleSection.tsx": "26501e28d0fe00ff360d5bcf60ba9371c00f390e8a9f9ee50420a350563b8c97",
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsSectionSkeletons.tsx": "7a6d07d91a9a7da46669dd83f5e330d407995c682edf7cfb155c5241e0a309a4",
  "apps/nex-legacy/src/layouts/quotazioni/pages/analytics.tsx": "e5491c621ba0aa698ced0c1b41027e7406a355df0e08d36d4d2fed0abedad0be",
  "apps/nex-legacy/src/layouts/quotazioni/utils/analyticsColorSystem.ts": "802d91d319594e4d9a681056095f9350ac8cdddeb7bffb6dda840dcf54aae843"
};
function fingerprint(file,body) {
 body=body.replace(/\r\n/g,'\n').replace('// Le classi semantiche sono definite da @nex/theme-system; le chiavi delle tonalità restano compatibili.','// Le classi sono dichiarate per esteso affinché Tailwind possa includerle nella build di produzione.');
 if(file.endsWith("/analyticsColorSystem.ts")) {
  body=body.replace("// Le serie usano token NEX adattivi e indipendenti dall’accento personale.","// I valori esadecimali corrispondono alle famiglie Tailwind scelte per i grafici Analytics.");
  for(const key of Object.keys(chartPaletteCompatibility)) body=body.replace(JSON.stringify(chartPaletteCompatibility[key]),JSON.stringify(previousChartPalette[key]));
 }
 // P02.3e.3c.2c: restore only the dormant presentation spans for the historical fingerprint.
 // The new statistics test independently guards exact candidate spans and all other source.
 if(file.endsWith('/AnalyticsWorkspaceTabs.tsx')) {
  body=body.replace('nex-op-text sm:self-auto','text-neutral-800 dark:text-neutral-100 sm:self-auto');
  body=body.replace('rounded-md nex-op-analytics-accent-bg nex-op-accent">','rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">');
 }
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

const chartPaletteCompatibility={"info":"var(--nex-color-info)","success":"var(--nex-color-success)","warning":"var(--nex-color-warning)","danger":"var(--nex-color-danger)","economic":"var(--nex-color-chart-economic)","comparison":"var(--nex-color-evolution-ink)","neutral":"var(--nex-color-text-muted)"};
const previousChartPalette={"info":"#0ea5e9","success":"#059669","warning":"#f59e0b","danger":"#f43f5e","economic":"#ffdf5d","comparison":"#c084fc","neutral":"#a3a3a3"};
const paletteFile=Object.keys(contracts).find(f=>f.endsWith('/analyticsColorSystem.ts'));
const analyticsExports={};
vm.runInNewContext(ts.transpileModule(read(paletteFile),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:analyticsExports});
const {analyticsToneClasses,analyticsChartColors,getAnalyticsQuotationStateBarClass}=analyticsExports;
function rule(classes,property){let value; for(const selector of Object.keys(styles)){if(classes.split(' ').includes(selector.slice(1))&&styles[selector][property]!==undefined)value=styles[selector][property];} assert.ok(value,classes+' '+property);return value;}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation analytics chrome ${mode}/${accent}: tone and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const [tone,classes] of Object.entries(analyticsToneClasses)){
  const pillBg=resolve(rule(classes.pill,'backgroundColor')),pillFg=resolve(rule(classes.pill,'color'));
  assert.ok(contrast(pillFg,pillBg)>=4.5,tone+' pill');
  const fg=resolve(rule(classes.value,'color'));
  const bg=tone==='neutral'?t['--nex-color-surface']:tone==='dark'?t['--nex-color-surface-elevated']:t['--nex-color-'+tone+'-soft'];
  for(const s of [bg,t['--nex-color-surface']]){assert.ok(contrast(fg,s)>=4.5,tone+' value');assert.ok(contrast(t['--nex-color-text-muted'],s)>=4.5,tone+' helper');}
  const gradient=resolve(rule(classes.accent,'backgroundImage')); assert.match(gradient,/linear-gradient/);assert.ok(!gradient.includes('var('));
 }
 assert.ok(contrast(t['--nex-color-accent-ink'],t['--nex-color-accent-soft'])>=4.5);
 assert.equal(styles['.nex-op-analytics-focus:focus-visible']['--tw-ring-color'],'var(--nex-color-focus-ring)');
 assert.equal(styles['.nex-op-analytics-spinner'].borderTopColor,'var(--nex-color-accent)');
 assert.equal(operationalSharedStyles['.nex-fd-box.nex-op-analytics-header'].backgroundImage,'none');
});
test('six analytics chrome sources preserve non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const body=read(f);assert.equal(fingerprint(f,body).sha256,h,f);for(const m of body.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);}
});
test('analytics tone mapping, pipeline states, chart series and mounted accordion contract remain compatible',()=>{
 assert.deepEqual(Object.keys(analyticsToneClasses),['neutral','success','warning','info','danger','dark']);
 assert.equal(getAnalyticsQuotationStateBarClass('VALIDAZIONE'),'nex-op-status-bar-warning');assert.equal(getAnalyticsQuotationStateBarClass('APERTA'),'nex-op-status-bar-info');assert.equal(getAnalyticsQuotationStateBarClass('DA_CHIUDERE'),'nex-op-status-bar-warning');
 assert.deepEqual(JSON.parse(JSON.stringify(analyticsChartColors)),chartPaletteCompatibility);
 const f=Object.keys(contracts).find(f=>f.endsWith('/AnalyticsCollapsibleSection.tsx')),s=read(f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,contracts[f]);
 for(const [a,b] of [['onClick={onToggle}','onClick={undefined}'],['hidden={!expanded}','hidden={expanded}'],['gap-4','gap-3']]){assert.ok(s.includes(a));assert.notEqual(fingerprint(f,s.replace(a,b)).sha256,contracts[f]);}
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits analytics tone, focus and explicit FD chrome overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-fd-box.nex-op-analytics-header','.nex-fd-button.nex-op-analytics-tab-active','.nex-fd-button.nex-op-analytics-tab-idle:hover','.nex-op-analytics-focus:focus-visible','.nex-op-analytics-emphasis-success','.nex-op-analytics-emphasis-warning'])assert.ok(markup.includes(key),key);});
