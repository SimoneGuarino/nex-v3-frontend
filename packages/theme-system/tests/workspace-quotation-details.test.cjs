const {undoQuotationResidual}=require("./quotation-residual-group-native-contract.cjs");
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
const colorTokens=new Set(["bg-white/90","dark:bg-neutral-900/80","border-black/5","dark:border-white/10","dark:text-neutral-200","text-neutral-400","text-neutral-500","bg-sky-50","text-sky-600","dark:bg-sky-900/40","dark:text-sky-200","dark:text-white","text-red-400","bg-neutral-50","dark:bg-neutral-900","border-neutral-200","dark:border-neutral-700","bg-white","dark:text-neutral-500","text-gray-400","dark:text-inherit","border-gray-200","dark:text-neutral-300","bg-amber-50","text-amber-700","dark:bg-amber-900/40","dark:text-amber-200","border-amber-100","dark:border-amber-700","bg-emerald-50","text-emerald-700","dark:bg-emerald-900/40","dark:text-emerald-200","border-emerald-100","dark:border-emerald-700","bg-rose-50","text-rose-700","dark:bg-rose-900/40","dark:text-rose-200","border-rose-100","dark:border-rose-700","hover:border-black/10","dark:hover:border-white/20","ring-black/5","dark:ring-white/10","text-neutral-900","dark:text-neutral-50","dark:text-neutral-400","bg-neutral-100","dark:bg-neutral-800/80","text-neutral-700","bg-blue-50","dark:bg-blue-900/40","text-blue-700","dark:text-blue-200","text-neutral-600","border-blue-200/60","dark:border-blue-700/40","text-neutral-800","dark:text-neutral-100","dark:text-neutral-700","border-neutral-200/70","dark:border-neutral-800","bg-white/70","dark:bg-neutral-900/50","border-amber-200","text-amber-800","bg-amber-50/70","dark:border-amber-500/20","dark:bg-amber-500/10","border-violet-200","bg-violet-50","dark:border-violet-900/50","dark:bg-violet-950/20","text-purple-800","bg-amber-50/80","dark:border-amber-900/60","dark:bg-amber-950/20","bg-amber-100","dark:text-amber-300","text-amber-900","text-amber-800/90","dark:text-amber-300/90","dark:bg-emerald-950/50","border-emerald-200","text-emerald-600","dark:text-emerald-300","bg-orange-400","text-white","bg-slate-500","border-sky-200","bg-sky-50/80","dark:border-sky-900/60","dark:bg-sky-950/20","bg-neutral-50/70","dark:bg-neutral-950/30","bg-sky-100","text-sky-700","dark:bg-sky-900/50","bg-neutral-200/70","dark:bg-neutral-800","dark:border-sky-800","dark:bg-sky-950/50","bg-white/80","dark:bg-neutral-900/60","border-neutral-300","bg-white/40","dark:bg-neutral-900/30","border-gray-700","stroke-amber-500","stroke-sky-500","stroke-emerald-500","dark:text-sky-400","focus-visible:ring-sky-400/60","rgba(2,6,23,0.06)","dark:stroke-white/10","text-sky-500","bg-sky-50/70","dark:bg-sky-950/30","border-gray-200/80","text-green-600","text-gray-800","bg-gray-200","bg-gray-500","dark:bg-gray-900","text-orange-800","bg-orange-200","bg-orange-500","dark:bg-orange-900","text-blue-800","bg-blue-200","bg-blue-500","dark:bg-blue-900","text-red-800","bg-red-200","bg-red-500","dark:bg-red-900","text-green-800","bg-green-200","bg-green-500","dark:bg-green-900","nex-op-quote-detail-card","nex-op-border","nex-op-secondary","nex-op-muted","nex-op-panel-info-bg","nex-op-info","nex-op-text","nex-op-danger","nex-op-panel-subtle","nex-op-panel-surface","nex-op-quote-qty","nex-op-panel-warning-bg","nex-op-warning","nex-op-panel-warning-border","nex-op-panel-success-bg","nex-op-panel-success-text","nex-op-panel-success-border","nex-op-panel-danger-bg","nex-op-panel-danger-border","nex-op-quote-detail-hover","nex-op-status-ring-neutral","nex-op-panel-info-border","nex-op-panel-translucent","nex-op-profile-evolution-border","nex-op-profile-evolution-bg","nex-op-profile-evolution-text","nex-op-quote-type","nex-op-status-neutral","nex-op-quote-note-surface","nex-op-panel-border-strong","nex-op-quote-gauge-warning","nex-op-quote-gauge-info","nex-op-quote-gauge-success","nex-op-interview-focus-ring","var(--nex-color-border)","nex-op-quote-gauge-track","nex-op-status-action-border","nex-op-status-bar-neutral","nex-op-status-bar-warning","nex-op-status-bar-info","nex-op-status-bar-danger","nex-op-status-bar-success"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/details/cards/cart.tsx": "d1ae332407e031054b9e3886132d39980e6de32aa8df09d7fd9dd6d9573648c0",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/cards/customers.tsx": "f52fbf63986f9de4b8659cd30f6b925b08ce73572a6eaacf9cd82e901a32a0ea",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/cards/quotation.tsx": "e0bccc135195ed49d0d6fb48ab35ac36554f0685b8c20916b32e4f2dd05ba0b0",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/cards/quoteProgress.tsx": "683178d98ec8dca672805131fe1f40b1d074c04e8cd31b5fb2d52e74b12bc5c2",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/internalBar.tsx": "af248096e70e1a087e5be981d2d43d87bde681b34788d71db073f4c7a5e7e484",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/TextRequestForm.tsx": "9965b16ed3385543735aecc01c21d385b7b58bd9aea144a3b078efcdb70ee18c",
  "apps/nex-legacy/src/layouts/quotazioni/types/quotations.ts": "a1fd46ea57e27c223522a217a534911c68249061cacfce4d724cfc436534a215"
};
function fingerprint(file,body) {
 body=undoQuotationResidual(file,body);
 // P02.3e.3c.2b: preserve the historical fingerprint for this dormant presentation span.
 // Exact new text and the disabled block are guarded by the residual details test.
 if(file.endsWith('/cards/quotation.tsx')) body=body.replace('className="text-[11px] uppercase tracking-[0.16em] nex-op-secondary">Dettagli extra:','className="text-[11px] uppercase tracking-[0.16em] text-neutral-400">Dettagli extra:');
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation details ${mode}/${accent}: header status, progress and input contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const r of [...Object.values(styles),...Object.entries(operationalSharedStyles).filter(([k])=>k.startsWith('.')).map(([,v])=>v)]) for(const v of Object.values(r)) assert.ok(resolve(v));
 const pair=(a,b)=>assert.ok(contrast(resolve(a),resolve(b))>=4.5,a+' / '+b);
 for(const tone of ['warning','info','success','danger']) {pair('var(--nex-color-'+tone+')','var(--nex-color-'+tone+'-soft)');}
 pair(styles['.nex-op-quote-type'].color,styles['.nex-op-quote-type'].backgroundColor);
 pair(styles['.nex-op-quote-qty'].color,styles['.nex-op-quote-qty'].backgroundColor);
 for(const tone of ['warning','info','success'])assert.equal(resolve(styles['.nex-op-quote-gauge-'+tone].stroke),t['--nex-color-'+tone]);
});
test('seven quotation detail sources retain non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const body=read(f);assert.equal(fingerprint(f,body).sha256,h,f);for(const m of body.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);}
});
test('quotation header state keys and progress thresholds are preserved; source fingerprints detect operational edits',()=>{
 const f=Object.keys(contracts).find(f=>f.endsWith('/quoteProgress.tsx')),s=read(f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,contracts[f]);
 for(const [a,b] of [['clamped >= 100','clamped >= 90'],['onClick={onLinkClick}','onClick={undefined}'],['rounded-md','rounded-xl']]){assert.ok(s.includes(a));assert.notEqual(fingerprint(f,s.replace(a,b)).sha256,contracts[f]);}
 const states=read(Object.keys(contracts).find(f=>f.endsWith('/types/quotations.ts')));const header=states.slice(states.indexOf('export const STATE_COLOR_STYLES'),states.indexOf('export type RigaStato'));
 for(const [key,tone] of Object.entries({BOZZA:'neutral',VALIDAZIONE:'warning',APERTA:'info',KO:'danger',OK:'success',ANNULLATA:'danger',DA_CHIUDERE:'warning'}))assert.match(header,new RegExp('"'+key+'"[^\n]*nex-op-status-bar-'+tone));
 assert.match(s,/stroke="var\(--nex-color-border\)"/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits quotation detail surface, gauge, quantity and note overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-op-quote-gauge-success','.nex-op-quote-qty:focus-visible','.nex-fd-box.nex-op-quote-detail-card','.nex-fd-field.nex-op-quote-note-surface'])assert.ok(markup.includes(key),key);});
