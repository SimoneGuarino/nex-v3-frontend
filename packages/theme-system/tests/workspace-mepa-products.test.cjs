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
const contracts={
  "apps/nex-legacy/src/layouts/mepaTools/features/products/ProductsTab.tsx": {
    "changedStrings": 274,
    "sha256": "8de0716c09579bb2be7b0b4766a613c3f1baeb4a2653d7edd953869fd4ea1350"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/products/products.utils.ts": {
    "changedStrings": 20,
    "sha256": "a196ecb3a3e25ff324992a3f9114d57bcf82ea39dead9214b27d96e27b1382fc"
  }
};
const protectedHashes={
  "apps/nex-legacy/src/layouts/mepaTools/features/products/products.selectors.ts": "f13301308d17434a383c1e6ddc9f797365355f91cc649a16bb2259d363627229",
  "apps/nex-legacy/src/layouts/mepaTools/features/products/products.types.ts": "5c2e5b091dc313655e3b01aeda784d8a322b364cec3efd2d9307d3900dec5c93",
  "apps/nex-legacy/src/layouts/mepaTools/features/products/ProductReviewFiltersMenu.tsx": "95f23e771d3dbada6376f35095a5bb9b73eed336caa12e50f6d760dadb8aa574"
};
const colorTokens=new Set(["!text-amber-700","!text-red-600","accent-rose-600","bg-amber-100","bg-amber-50","bg-amber-50/40","bg-amber-50/80","bg-amber-500","bg-blue-100","bg-blue-50","bg-blue-50/40","bg-blue-50/50","bg-blue-50/70","bg-blue-500","bg-blue-600","bg-emerald-100","bg-emerald-50","bg-emerald-50/40","bg-emerald-50/60","bg-emerald-50/70","bg-emerald-500","bg-emerald-600","bg-gradient-to-r","bg-neutral-100/70","bg-neutral-200","bg-neutral-50/60","bg-red-50","bg-rose-100","bg-rose-50","bg-rose-50/40","bg-rose-50/80","bg-rose-500","bg-sky-100","bg-sky-50","bg-sky-50/65","bg-sky-500","bg-slate-100","bg-slate-400","bg-slate-50","bg-slate-50/70","bg-slate-50/80","bg-slate-50/90","bg-slate-900","bg-slate-950/30","bg-slate-950/92","bg-violet-100","bg-violet-50","bg-violet-50/40","bg-violet-500","bg-violet-600","bg-white","bg-white/70","bg-white/80","bg-white/90","bg-white/95","border-amber-200","border-amber-200/70","border-amber-200/80","border-black/5","border-blue-100","border-blue-200","border-blue-200/80","border-blue-300","border-emerald-100","border-emerald-200","border-emerald-200/80","border-neutral-100/80","border-neutral-200","border-neutral-200/70","border-neutral-200/80","border-red-200","border-rose-200","border-rose-200/80","border-sky-200","border-slate-100","border-slate-200","border-slate-200/80","border-violet-100","border-violet-200","border-violet-200/80","border-white/70","dark:!text-amber-200","dark:!text-red-300","dark:bg-amber-400","dark:bg-amber-500/10","dark:bg-amber-500/15","dark:bg-amber-950/30","dark:bg-amber-950/40","dark:bg-amber-950/60","dark:bg-blue-500/10","dark:bg-blue-950/20","dark:bg-blue-950/30","dark:bg-blue-950/40","dark:bg-blue-950/60","dark:bg-emerald-500/10","dark:bg-emerald-500/15","dark:bg-emerald-950/30","dark:bg-emerald-950/40","dark:bg-emerald-950/60","dark:bg-neutral-500","dark:bg-neutral-700","dark:bg-neutral-800","dark:bg-neutral-900","dark:bg-neutral-900/40","dark:bg-neutral-900/60","dark:bg-neutral-900/70","dark:bg-neutral-900/80","dark:bg-neutral-900/95","dark:bg-neutral-950","dark:bg-neutral-950/70","dark:bg-neutral-950/75","dark:bg-neutral-950/90","dark:bg-neutral-950/95","dark:bg-red-950/30","dark:bg-rose-500/10","dark:bg-rose-500/20","dark:bg-rose-950/40","dark:bg-sky-500/10","dark:bg-sky-950/30","dark:bg-sky-950/40","dark:bg-sky-950/60","dark:bg-violet-500/10","dark:bg-violet-500/15","dark:bg-violet-950/30","dark:bg-white","dark:bg-white/10","dark:bg-white/5","dark:border-amber-500/20","dark:border-amber-500/25","dark:border-amber-500/30","dark:border-blue-400/40","dark:border-blue-400/50","dark:border-blue-500/25","dark:border-blue-500/30","dark:border-blue-800","dark:border-blue-900/40","dark:border-blue-900/60","dark:border-emerald-500/25","dark:border-emerald-500/30","dark:border-emerald-800","dark:border-neutral-700/80","dark:border-neutral-800","dark:border-neutral-800/70","dark:border-neutral-800/80","dark:border-red-900/50","dark:border-rose-500/25","dark:border-rose-500/30","dark:border-rose-800","dark:border-sky-500/30","dark:border-sky-800","dark:border-violet-500/20","dark:border-violet-500/25","dark:border-violet-500/30","dark:border-white/10","dark:from-violet-500/10","dark:hover:bg-amber-900/30","dark:hover:bg-neutral-200","dark:hover:bg-neutral-800","dark:hover:bg-neutral-900","dark:hover:bg-neutral-900/80","dark:hover:bg-red-950/30","dark:hover:bg-rose-500/15","dark:hover:border-rose-400/40","dark:hover:border-white/20","dark:hover:text-violet-200","dark:ring-amber-500/20","dark:ring-amber-800","dark:ring-amber-800/50","dark:ring-amber-900/40","dark:ring-blue-400/30","dark:ring-blue-500/20","dark:ring-blue-800","dark:ring-blue-900/40","dark:ring-emerald-500/20","dark:ring-emerald-800","dark:ring-emerald-900/40","dark:ring-neutral-700","dark:ring-red-900/40","dark:ring-rose-500/20","dark:ring-rose-800/60","dark:ring-sky-800","dark:ring-sky-900/40","dark:ring-violet-500/20","dark:ring-violet-900/40","dark:ring-white/10","dark:text-amber-100","dark:text-amber-200","dark:text-amber-200/80","dark:text-amber-300","dark:text-amber-950","dark:text-blue-100","dark:text-blue-200","dark:text-blue-200/80","dark:text-emerald-100","dark:text-emerald-200","dark:text-neutral-100","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-50","dark:text-neutral-500","dark:text-red-200","dark:text-rose-100","dark:text-rose-200","dark:text-rose-200/80","dark:text-rose-300","dark:text-sky-200","dark:text-slate-900","dark:text-violet-100","dark:text-violet-200","dark:to-neutral-950","dark:via-neutral-950","focus:ring-sky-300","from-violet-50","hover:bg-amber-100/70","hover:bg-neutral-100","hover:bg-red-50","hover:bg-rose-100","hover:bg-rose-50","hover:bg-slate-100","hover:bg-slate-50","hover:bg-slate-800","hover:border-rose-300","hover:border-slate-300","hover:border-violet-200","hover:text-violet-700","ring-amber-100","ring-amber-200","ring-blue-100","ring-blue-200","ring-blue-300/60","ring-emerald-100","ring-emerald-200","ring-red-100","ring-rose-100","ring-rose-200","ring-sky-100","ring-sky-200","ring-slate-200","ring-violet-100","ring-violet-200","text-amber-700","text-amber-800","text-amber-800/90","text-amber-900","text-amber-950","text-blue-500","text-blue-600","text-blue-700","text-blue-700/80","text-blue-800","text-blue-900","text-blue-950","text-emerald-500","text-emerald-600","text-emerald-700","text-emerald-950","text-neutral-500","text-neutral-600","text-neutral-700","text-neutral-900","text-red-700","text-rose-600","text-rose-700","text-rose-950","text-sky-700","text-slate-100","text-slate-300","text-slate-400","text-slate-500","text-slate-600","text-slate-700","text-slate-800","text-slate-900","text-slate-950","text-violet-500","text-violet-700","text-violet-950","text-white","to-slate-50","via-white","nex-op-border","nex-op-hover","nex-op-info","nex-op-muted","nex-op-panel-info-bg","nex-op-panel-subtle","nex-op-panel-surface","nex-op-panel-translucent","nex-op-portfolio-action","nex-op-portfolio-action-text","nex-op-portfolio-backdrop","nex-op-product-checkbox","nex-op-product-core-bg","nex-op-product-core-border","nex-op-product-core-fill","nex-op-product-core-ring","nex-op-product-core-text","nex-op-product-danger-bg","nex-op-product-danger-border","nex-op-product-danger-border-hover","nex-op-product-danger-fill","nex-op-product-danger-hover","nex-op-product-danger-ring","nex-op-product-danger-text","nex-op-product-delete-action","nex-op-product-evolution-bg","nex-op-product-evolution-border","nex-op-product-evolution-border-hover","nex-op-product-evolution-fill","nex-op-product-evolution-ring","nex-op-product-evolution-text","nex-op-product-evolution-text-hover","nex-op-product-icon-inherit","nex-op-product-info-bg","nex-op-product-info-border","nex-op-product-info-fill","nex-op-product-info-ring","nex-op-product-info-text","nex-op-product-neutral-ring","nex-op-product-pin-action","nex-op-product-reasons","nex-op-product-selected","nex-op-product-solution-header","nex-op-product-success-bg","nex-op-product-success-border","nex-op-product-success-fill","nex-op-product-success-ring","nex-op-product-success-text","nex-op-product-warning-bg","nex-op-product-warning-border","nex-op-product-warning-fill","nex-op-product-warning-ring","nex-op-product-warning-text","nex-op-profile-border-hover","nex-op-profile-ring-color","nex-op-secondary","nex-op-skeleton","nex-op-status-bar-neutral","nex-op-text"]);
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
 test(`MEPA products ${mode}/${accent}: review, candidate and selection contrast`,()=>{
  const t=getSemanticThemeTokens({mode,accent});
  const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
  const value=(s,p)=>resolve(styles[s][p]);
  const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
  for(const name of ['success','warning','danger','info','core','evolution']) {
   const prefix='.nex-op-product-'+name;
   if(styles[prefix+'-fill']) pair(value(prefix+'-fill','color'),value(prefix+'-fill','backgroundColor'));
   pair(value(prefix+'-text','color'),value(prefix+'-bg','backgroundColor'));
   pair(value(prefix+'-text','color'),t['--nex-color-surface']);
  }
  const selected='.nex-op-product-selected.nex-op-product-selected';
  pair(t['--nex-color-text-primary'],value(selected,'backgroundColor'));
  pair(value(selected,'borderColor'),t['--nex-color-surface'],3);
  pair(t['--nex-color-text-secondary'],t['--nex-color-surface-overlay']);
  pair(t['--nex-color-text-primary'],t['--nex-color-surface-overlay']);
  for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
 });
}
test('MEPA product workspace and utility state mappings preserve non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,expected] of Object.entries(contracts)) {
  const s=read(f);assert.deepEqual(fingerprint(f,s),expected,f);
  assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|accent|fill|divide)-(?:white|black|(?:gray|neutral|slate|rose|red|sky|blue|indigo|emerald|amber|orange|violet|teal)-\d+)(?:\/\d+)?\b/,f);
  assert.doesNotMatch(s,/\bdark:/,f);
  for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
 }
});
test('product matching selectors, filters and types are unchanged; fingerprint detects operational edits',()=>{
 for(const [f,hash] of Object.entries(protectedHashes)) assert.equal(crypto.createHash('sha256').update(read(f)).digest('hex'),hash,f);
 const f=Object.keys(contracts).find(f=>f.endsWith('/ProductsTab.tsx')),body=read(f),expected=contracts[f];
 assert.deepEqual(fingerprint(f,body.replace(/\n/g,'\r\n')),expected);
 for(const [a,b] of [['onClick={() => onSelect(rowId)}','onClick={() => {}}'],['rounded-[24px]','rounded-[20px]']]) {assert.ok(body.includes(a));assert.notEqual(fingerprint(f,body.replace(a,b)).sha256,expected.sha256);}
 assert.match(body,/status === "VALIDATED" \|\| status === "CORRECTED"/);
 assert.match(body,/onConfirmSelections/);
 assert.match(body,/nex-op-product-selected/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits product review, selection, matching and FD action overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-product-selected','.nex-op-product-reasons','.nex-op-product-success-fill','.nex-fd-button.nex-op-product-delete-action','.nex-fd-button.nex-op-product-pin-action','--tw-ring-color']) assert.ok(markup.includes(s),s);
});
