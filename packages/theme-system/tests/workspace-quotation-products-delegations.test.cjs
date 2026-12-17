const {undoQuotationResidual}=require("./quotation-residual-group-native-contract.cjs");
const {undoDelegationChanges}=require("./quotation-delegations-group-native-contract.cjs");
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
const colorTokens=new Set(["bg-gray-200","dark:bg-neutral-800","bg-white","text-gray-400","dark:text-neutral-400","border-gray-200","dark:border-gray-700","bg-neutral-200","dark:bg-neutral-800/50","text-neutral-500","text-neutral-800","dark:text-neutral-300","bg-neutral-50","dark:bg-neutral-900","border-neutral-200","dark:border-neutral-700","text-neutral-400","dark:text-neutral-500","text-red-500","bg-red-100","dark:bg-red-900/20","bg-emerald-100","text-emerald-800","dark:bg-emerald-500/10","dark:text-emerald-200","bg-emerald-500","bg-amber-100","text-amber-800","dark:bg-amber-300/20","dark:text-amber-200","text-red-800","dark:bg-red-500/10","dark:text-red-200","dark:text-neutral-200","bg-amber-400","border-sky-200/70","bg-sky-50/80","dark:border-sky-700/70","dark:bg-sky-900/30","bg-sky-500/10","text-sky-600","dark:bg-sky-700/30","dark:text-sky-300","text-sky-700","dark:text-sky-200","text-neutral-600","bg-white/80","dark:bg-neutral-900/70","dark:text-neutral-100","border-sky-100","bg-white/70","dark:border-sky-900/70","dark:bg-sky-950/20","text-neutral-700","border-emerald-100","dark:border-emerald-900/70","dark:bg-emerald-950/20","border-emerald-200","dark:border-emerald-800","border-sky-200","dark:border-sky-800","text-neutral-900","border-blue-300","dark:border-blue-300/40","!bg-blue-100","dark:!bg-blue-300/10","bg-emerald-500/10","text-emerald-700","dark:text-emerald-300","border-emerald-500/20","border-sky-500/20","bg-neutral-500/10","border-neutral-500/20","bg-rose-500/10","text-rose-700","dark:text-rose-300","border-rose-500/20","dark:border-neutral-800","dark:bg-neutral-950/20","text-sky-500","dark:bg-neutral-900/40","hover:text-neutral-800","dark:hover:text-neutral-200","bg-sky-50/50","bg-neutral-900","text-white","dark:bg-neutral-100","dark:text-neutral-900","bg-sky-600","border-sky-200/80","dark:border-sky-800/70","dark:bg-neutral-950/30","border-amber-200/80","dark:border-amber-800/70","bg-amber-50/70","dark:bg-amber-950/20","dark:text-amber-300","border-amber-300/70","bg-amber-50/80","text-amber-700/90","dark:text-amber-400","dark:bg-neutral-950","focus:border-sky-400","focus:ring-sky-500/10","bg-neutral-100","hover:text-neutral-700","border-neutral-300","dark:text-sky-400","hover:bg-neutral-50","dark:hover:bg-neutral-900","border-neutral-100","dark:border-neutral-900","dark:bg-neutral-950/10","bg-neutral-50/60","dark:bg-neutral-900/20","dark:text-neutral-600","border-amber-200","bg-amber-50","text-amber-700","dark:bg-amber-950/30","dark:text-gray-600","text-red-700","dark:bg-red-500/20","dark:text-red-300","bg-orange-100","text-orange-700","dark:bg-orange-500/20","dark:text-orange-300","bg-green-100","text-green-700","dark:bg-green-500/20","dark:text-green-300","dark:bg-neutral-700","bg-sky-50","dark:bg-sky-900/40","dark:border-sky-700","bg-red-50","border-red-200","dark:bg-rose-950/40","dark:text-rose-200","dark:border-rose-700","dark:bg-amber-950/40","dark:border-amber-700","bg-orange-50","border-orange-200","dark:bg-orange-950/40","dark:text-orange-200","dark:border-orange-700","bg-yellow-50","text-yellow-700","border-yellow-200","dark:bg-yellow-950/40","dark:text-yellow-200","dark:border-yellow-700","nex-op-panel-subtle","nex-op-quote-row-thumb","nex-op-muted","nex-op-border","nex-op-text","nex-op-panel-surface","nex-op-danger","nex-op-panel-danger-bg","nex-op-panel-success-bg","nex-op-panel-success-text","nex-op-status-bar-success","nex-op-panel-warning-bg","nex-op-warning","nex-op-status-bar-warning","nex-op-panel-info-border","nex-op-panel-info-bg","nex-op-info","nex-op-secondary","nex-op-panel-translucent","nex-op-quote-row-dot","nex-op-panel-success-border","nex-op-quote-row-highlight","nex-op-quote-product-grid","nex-op-status-success","nex-op-status-info","nex-op-status-neutral","nex-op-status-danger","nex-op-quote-delegation-tab","nex-op-hover-text","nex-op-quote-delegation-step","nex-op-quote-delegation-info-step","nex-op-panel-warning-border","nex-op-quote-delegation-focus","nex-op-skeleton","nex-op-panel-border-strong","nex-op-hover","nex-op-quote-delegation-today","nex-op-status-warning","nex-op-quote-state-requested","nex-op-quote-state-sent"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/details/tables/ProductCard.tsx": "28d11b2c135734d99fd51d4989fc399f4fbfceed4609aca631ff148b5744cc70",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/tables/QuotationCard.tsx": "f7c8217b71f88fd84bc60c2edba1022966b6526a1f27d9eafb3feb5ce87e50de",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/tables/TextRequestCard.tsx": "13d312be835d745f40284e49911d8b26c8ea5a0633d7541ef391933d98ec5664",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/tables/DocumentsVirtualView.tsx": "492158a9bfdfb7e1e0adf560713e1d890af2c40505bed0262b98b81492d18a89",
  "apps/nex-legacy/src/layouts/quotazioni/components/main/DelegationManagerDialog.tsx": "944d173e2476f810b9dd01e89bf74ca050e06d1e581f5f51b6498f6bc7125e03",
  "apps/nex-legacy/src/layouts/quotazioni/components/main/TableSubObj.tsx": "1355f47d3ad1a80d3a8acf5cbba91cb90816cf30548b7b69cd772b90a90245a6",
  "apps/nex-legacy/src/layouts/quotazioni/types/quotations.ts": "6c6643f3b069143ed81229dc287ec14f49dfba552eeb14cfe37f2f459708edbf"
};
function fingerprint(file,body) {
 body=undoDelegationChanges(file,undoQuotationResidual(file,body));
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation products and delegations ${mode}/${accent}: states and selection contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const keys=['.nex-op-status-neutral','.nex-op-status-info','.nex-op-status-success','.nex-op-status-danger','.nex-op-status-warning','.nex-op-quote-state-requested','.nex-op-quote-state-sent','.nex-op-quote-delegation-tab','.nex-op-quote-delegation-step','.nex-op-quote-delegation-info-step','.nex-op-quote-delegation-today'];
 for(const k of keys){const r=styles[k];assert.ok(r,k);assert.ok(contrast(resolve(r.color),resolve(r.backgroundColor))>=4.5,k);}
 const dot=styles['.nex-op-quote-row-dot.nex-op-status-info'];assert.ok(contrast(resolve(dot.backgroundColor),t['--nex-color-surface'])>=3);
 const selected=operationalSharedStyles['.nex-fd-box.nex-op-quote-row-highlight'];assert.equal(resolve(selected.backgroundColor),t['--nex-color-accent-soft']);assert.equal(selected.backgroundImage,'none');
});
test('seven quotation product and delegation sources retain non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const body=read(f);assert.equal(fingerprint(f,body).sha256,h,f);for(const m of body.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);}
});
test('row palette, delegation statuses, callbacks and geometry are preserved',()=>{
 const f=Object.keys(contracts).find(f=>f.endsWith('/DelegationManagerDialog.tsx')),s=read(f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,contracts[f]);
 for(const [key,tone] of Object.entries({ACTIVE:'success',UPCOMING:'info',EXPIRED:'neutral',REVOKED:'danger'}))assert.match(s,new RegExp(key+': "nex-op-status-'+tone+'"'));
 for(const [a,b] of [['entries.slice(0, 2)','entries.slice(0, 3)'],['onClick={() => void load()}','onClick={undefined}'],['min-h-[92px]','min-h-[90px]']]){assert.ok(s.includes(a),a);assert.notEqual(fingerprint(f,s.replace(a,b)).sha256,contracts[f]);}
 const q=read(Object.keys(contracts).find(f=>f.endsWith('/types/quotations.ts')));const palette=q.slice(q.indexOf('export const stateProductOptionsPalette'),q.indexOf('export const stateProductLabels'));
 for(const [key,tone] of Object.entries({"ATTESA_VALUTAZIONE":"neutral","VALUTAZIONE_COMPLETATA":"info","VALUTAZIONE_RIFIUTATA":"danger","ATTESA_APPROVAZIONE":"warning","CONTROPROPOSTA_RICHIESTA":"requested","CONTROPROPOSTA_INVIATA":"sent","CONTROPROPOSTA_ACCETTATA":"info","CONTROPROPOSTA_RIFIUTATA":"danger"}))assert.match(palette,new RegExp(key+':\\s*"nex-op-'+(['requested','sent'].includes(tone)?'quote-state-':'status-')+tone+'"'));
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits quotation product and delegation selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-fd-box.nex-op-quote-row-highlight','.nex-fd-box.nex-op-quote-product-grid','.nex-op-quote-delegation-focus:focus','.nex-op-quote-delegation-tab','.nex-op-quote-state-sent','.nex-op-quote-row-dot.nex-op-status-info'])assert.ok(markup.includes(key),key);});
