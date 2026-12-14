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
const colorTokens=new Set(["bg-neutral-100", "nex-op-panel-subtle", "text-neutral-700", "nex-op-secondary", "dark:bg-neutral-800", "dark:text-neutral-200", "border-neutral-200", "nex-op-border", "dark:border-neutral-800", "from-neutral-50", "nex-op-ship-gradient-neutral", "to-white", "dark:from-neutral-900/80", "dark:to-neutral-900/40", "text-neutral-950", "nex-op-text", "dark:text-neutral-50", "bg-blue-50", "nex-op-panel-info-bg", "text-blue-700", "nex-op-info", "dark:bg-blue-500/15", "dark:text-blue-300", "border-blue-100", "nex-op-panel-info-border", "dark:border-blue-500/20", "from-blue-50/90", "nex-op-ship-gradient-info", "dark:from-blue-500/10", "text-blue-800", "dark:text-blue-200", "bg-emerald-50", "nex-op-panel-success-bg", "text-emerald-700", "nex-op-panel-success-text", "dark:bg-emerald-500/15", "dark:text-emerald-300", "border-emerald-100", "nex-op-panel-success-border", "dark:border-emerald-500/20", "from-emerald-50/90", "nex-op-ship-gradient-success", "dark:from-emerald-500/10", "text-emerald-800", "dark:text-emerald-200", "bg-amber-50", "nex-op-panel-warning-bg", "text-amber-700", "nex-op-warning", "dark:bg-amber-500/15", "dark:text-amber-300", "border-amber-100", "nex-op-panel-warning-border", "dark:border-amber-500/20", "from-amber-50/90", "nex-op-ship-gradient-warning", "dark:from-amber-500/10", "text-amber-800", "dark:text-amber-200", "bg-rose-50", "nex-op-panel-danger-bg", "text-rose-700", "nex-op-danger", "dark:bg-rose-500/15", "dark:text-rose-300", "border-rose-100", "nex-op-panel-danger-border", "dark:border-rose-500/20", "from-rose-50/90", "nex-op-ship-gradient-danger", "dark:from-rose-500/10", "text-rose-800", "dark:text-rose-200", "bg-gradient-to-br", "focus:ring-blue-500/40", "nex-op-ship-focus", "bg-white/60", "nex-op-ship-glow-surface", "dark:bg-white/5", "text-neutral-500", "nex-op-muted", "dark:text-neutral-400", "border-neutral-200/80", "nex-op-ship-summary", "from-white", "via-white", "to-neutral-50/80", "dark:from-neutral-950", "dark:via-neutral-950", "dark:to-neutral-900/70", "bg-blue-500/20", "nex-op-ship-glow-info", "bg-emerald-500/20", "nex-op-ship-glow-success", "ring-blue-100", "nex-op-ship-info-ring", "dark:ring-blue-500/20", "text-neutral-600", "dark:text-neutral-300", "bg-neutral-100/80", "nex-op-ship-toggle", "dark:bg-neutral-900/80", "bg-slate-100", "text-slate-700", "dark:bg-white/10", "dark:text-slate-300", "text-slate-950", "dark:text-white", "border-slate-200/80", "bg-white/75", "nex-op-panel-surface", "dark:border-white/10", "dark:bg-white/[0.04]", "bg-blue-50/55", "nex-op-ship-wash-info", "dark:bg-blue-500/[0.06]", "bg-emerald-50/55", "nex-op-ship-wash-success", "dark:bg-emerald-500/[0.06]", "bg-amber-50/55", "nex-op-ship-wash-warning", "dark:bg-amber-500/[0.06]", "bg-violet-50", "nex-op-profile-evolution-bg", "text-violet-700", "nex-op-profile-evolution-text", "dark:bg-violet-500/15", "dark:text-violet-300", "text-violet-800", "dark:text-violet-200", "border-violet-100", "nex-op-profile-evolution-border", "bg-violet-50/55", "nex-op-ship-wash-evolution", "dark:border-violet-500/20", "dark:bg-violet-500/[0.06]", "text-slate-500", "dark:text-slate-400", "nex-op-ship-summary-info", "to-blue-50/60", "dark:to-blue-950/25", "bg-emerald-500/15", "focus-visible:ring-blue-500", "dark:focus-visible:ring-offset-neutral-950", "bg-blue-100", "border-amber-300", "bg-amber-50/70", "dark:border-amber-500/30", "text-amber-600", "text-amber-900", "dark:text-amber-100", "text-amber-800/80", "dark:text-amber-200/80", "bg-emerald-100", "bg-amber-100", "text-emerald-500", "text-rose-400", "text-neutral-800", "dark:text-neutral-100", "border-neutral-300/70", "dark:border-neutral-700/70", "bg-white/40", "nex-op-panel-translucent", "dark:bg-neutral-900/35", "text-sky-600", "dark:text-sky-400", "text-blue-500"]);
const contracts={
  "apps/nex-legacy/src/layouts/shipmentCosts/components/kpis/FirstCard.tsx": "c8d9de14d436d3a7e26a4ca6ea0324746ded43b3db51cd9eff5e35f165fadb56",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/kpis/PhaseOneSummaryCard.tsx": "440119f28313abfbfd784a1292bd7e6c663cf8277c738694e16d281821cb9210",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/UI/DetailsCard.tsx": "672c02ca9eb25cbdcf4c6268f0935270c037e58671ade7a616bd439ad87c3c82",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/UI/ResumeCard.tsx": "9c0bd9db2f7cb03ae9b2f92c17c692bcb685076be530b9c5255cff493453b513",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/dialogs/InfoDialog.tsx": "784ff09952dd4b4b324ffee8881ae4e23f16882014ed78d2bffec984e15f7b21",
  "apps/nex-legacy/src/layouts/shipmentCosts/components/tables/SupplierUnmatchedTable.tsx": "788f62c1d3c4a1292d5b01b4b305bdebf97608b4388f4335a07cc3c5cb8bac83"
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


for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`shipment summary light/dark ${mode}/${accent}: metric, status and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const [role,bg,ink] of [['neutral','surface-subtle','text-primary'],['info','info-soft','info'],['success','success-soft','success'],['warning','warning-soft','warning'],['danger','danger-soft','danger']]){
  const rule=styles['.nex-op-ship-gradient-'+role];assert.equal(resolve(rule.backgroundColor),t['--nex-color-surface']);
  assert.equal(resolve(rule.backgroundImage),`linear-gradient(to bottom right, ${t['--nex-color-'+bg]}, ${t['--nex-color-surface']})`);
  for(const fg of [ink,'text-muted','text-secondary'])for(const surface of [bg,'surface'])assert.ok(contrast(t['--nex-color-'+fg],t['--nex-color-'+surface])>=4.5,fg+'/'+surface);
 }
 assert.ok(contrast(t['--nex-color-evolution-ink'],t['--nex-color-surface-subtle'])>=4.5);
 const rule=operationalSharedStyles['.nex-op-ship-focus:focus-visible'];assert.equal(resolve(rule['--tw-ring-color']),t['--nex-color-focus-ring']);assert.ok(contrast(t['--nex-color-focus-ring'],t['--nex-color-surface'])>=3);
});
test('six shipment sources retain full non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s).sha256,h,f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,h,f);for(const m of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|ring-offset|from|via|to)-(?:neutral|gray|slate|white|black|emerald|amber|sky|rose|violet|blue)(?:-\d+)?\b/,f);}
});
test('shipment summary calculations, metric keys and interaction contracts are retained',()=>{
 const first=Object.keys(contracts).find(f=>f.endsWith('/FirstCard.tsx'));const summary=Object.keys(contracts).find(f=>f.endsWith('/PhaseOneSummaryCard.tsx'));const a=read(first),b=read(summary);
 assert.match(a,/if \(value > 0\) return "emerald";/);assert.match(a,/if \(value < 0\) return "rose";/);assert.match(a,/nex-op-ship-gradient-warning/);assert.match(a,/nex-op-ship-gradient-danger/);
 assert.match(b,/data\.matchedAutomaticOrders \+ data\.matchedManualOrders/);assert.match(b,/data\.missingSupplierMatchOrders \+ data\.unconfiguredCarrierOrders/);assert.match(b,/onClick=\{\(\) => setIsExpanded\(!isExpanded\)\}/);
 assert.notEqual(fingerprint(summary,b.replace('data.matchedAutomaticOrders + data.matchedManualOrders','data.matchedAutomaticOrders - data.matchedManualOrders')).sha256,contracts[summary]);
 assert.notEqual(fingerprint(first,a.replace('min-h-[360px]','min-h-[300px]')).sha256,contracts[first]);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shipment gradient, focus and explicit FD surface overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-fd-box.nex-op-ship-summary','.nex-fd-box.nex-op-ship-summary-info','.nex-fd-box.nex-op-ship-toggle','.nex-op-ship-focus:focus-visible','.nex-op-ship-gradient-danger','.nex-op-ship-wash-warning'])assert.ok(markup.includes(key),key);});
