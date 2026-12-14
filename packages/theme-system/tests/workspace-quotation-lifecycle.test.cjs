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
const colorTokens=new Set(["bg-black/45","dark:bg-black/55","border-sky-300","text-sky-700","bg-white/80","dark:bg-neutral-900/70","dark:border-sky-500/40","dark:text-sky-200","border-neutral-200","text-neutral-600","bg-white/60","dark:bg-neutral-900/40","dark:border-neutral-700","dark:text-neutral-300","border-black/5","dark:border-white/10","bg-white/85","dark:bg-neutral-900/85","border-white/10","dark:border-neutral-800/80","text-neutral-500","dark:text-neutral-400","text-neutral-900","dark:text-neutral-50","border-rose-200/70","dark:border-rose-500/20","bg-rose-50/70","dark:bg-rose-500/10","text-rose-800","dark:text-rose-200","border-neutral-200/70","dark:border-neutral-800","bg-white/70","dark:bg-neutral-900/50","bg-neutral-50/70","text-neutral-800","dark:text-neutral-100","text-rose-700","border-emerald-200","text-emerald-700","bg-emerald-50/70","dark:border-emerald-500/20","dark:text-emerald-200","dark:bg-emerald-500/10","border-amber-200","text-amber-800","bg-amber-50/70","dark:border-amber-500/20","dark:text-amber-200","dark:bg-amber-500/10","bg-white/50","text-sky-500","dark:border-amber-800","dark:bg-amber-950/30","text-neutral-400","bg-amber-50/40","dark:bg-amber-500/5","ring-rose-400/70","bg-rose-50/60","dark:bg-rose-950/20","border-sky-200","dark:border-sky-800","text-amber-700","dark:bg-neutral-900/60","border-amber-500","border-slate-200","dark:border-slate-800","text-amber-600","text-slate-700","dark:text-slate-200","text-slate-900","dark:text-slate-100","bg-amber-50","dark:border-slate-700","dark:text-slate-300","dark:text-sky-300","text-slate-600","dark:text-slate-400","bg-sky-50/70","text-sky-800","dark:bg-sky-950/30","border-violet-200","bg-violet-50","text-violet-700","dark:border-violet-800","dark:bg-violet-950/30","dark:text-violet-200","dark:text-amber-300","dark:text-neutral-200","border-neutral-300","text-red-500","text-emerald-600","bg-amber-50/60","dark:bg-amber-950/20","border-sky-200/80","dark:border-sky-900/60","dark:bg-sky-950/20","text-sky-600","dark:bg-sky-950/40","text-slate-500","nex-op-portfolio-backdrop","nex-op-quote-step-active","nex-op-quote-step-idle","nex-op-quote-sheet","nex-op-border","nex-op-muted","nex-op-text","nex-op-panel-danger-border","nex-op-panel-danger-bg","nex-op-danger","nex-op-quote-card","nex-op-secondary","nex-op-quote-card-subtle","nex-op-info","nex-op-panel-success-border","nex-op-panel-success-text","nex-op-panel-success-bg","nex-op-panel-warning-border","nex-op-warning","nex-op-panel-warning-bg","nex-op-panel-translucent","nex-op-quote-mapping-missing","nex-op-quote-mapping-error","nex-op-panel-info-border","nex-op-quote-validity-warning","nex-op-panel-info-bg","nex-op-profile-evolution-border","nex-op-profile-evolution-bg","nex-op-profile-evolution-text","nex-op-panel-border-strong","nex-op-quote-revision"]);
const contracts={
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/ClosureWizard.tsx": "15a3a9acbe643eca89ec943a2140a34fb4e029567d46cd15bbf42b56da89448c",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/ExtendValidityDialog.tsx": "0457188aeffccbab1f78d7c9f325747af48407fa4b5a62267c59c694d8da2606",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/OCFBMappingTable.tsx": "03cfe71e111be83b5b766140dedc1e9b8555d7d5cdf5dd0ae436514ce5b05056",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/ValidityBanner.tsx": "54db56e21ef237f5ebf22176183bbda8de3c0c1b19562a84618dca13dcf2f58f",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/revision/PreviousRevisionConditionsDialog.tsx": "c12101a412521ff709fa9070755d3b929eab89174eb5ceb46461204e36594d6b",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/revision/ReopenQuotationDialog.tsx": "e480d3b8c3897abafc09d79e301c9c6fdf735fa0a0428decaa086a1821b42138",
  "apps/nex-legacy/src/layouts/quotazioni/components/details/revision/RevisionContextBanner.tsx": "71d8142e96e3b0e2502568fd818e8c5ea4e0ab464a815db27d3553f9634be05c"
};
function fingerprint(file,body) {
 body=body.replace(/\r\n/g,'\n');
 // P02.3e.3c.2b: project only the enumerated presentation edits back to the historical contract.
 // Exact new literals and full sources are independently guarded in workspace-quotation-residual-details.test.cjs.
 if(file.endsWith('/ClosureWizard.tsx')) {
  body=body.replace('className="mb-4 border nex-op-panel-info-border nex-op-panel-info-bg"','className="mb-4 border border-blue-200/70 dark:border-blue-500/20 bg-blue-50/70 dark:bg-blue-500/10"');
  body=body.replace('className="text-sm nex-op-info">Nella testata','className="text-sm text-blue-800 dark:text-blue-200">Nella testata');
 }
 if(file.endsWith('/OCFBMappingTable.tsx')) {
  body=body.replace('className="divide-y nex-op-workplane-divider"','className="divide-y divide-neutral-200/70 dark:divide-neutral-800"');
  body=body.replace('className="md:hidden divide-y nex-op-workplane-divider"','className="md:hidden divide-y divide-neutral-200/70 dark:divide-neutral-800"');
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
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation lifecycle ${mode}/${accent}: step, warning and revision contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 for(const r of [...Object.values(styles),...Object.entries(operationalSharedStyles).filter(([k])=>k.startsWith('.')).map(([,v])=>v)]) for(const v of Object.values(r)) assert.ok(resolve(v));
 const pair=(a,b)=>assert.ok(contrast(resolve(a),resolve(b))>=4.5,a+' / '+b);
 for(const name of ['active','idle']){const r=styles['.nex-op-quote-step-'+name];pair(r.color,r.backgroundColor);}
 pair('var(--nex-color-text-primary)',styles['.nex-op-quote-validity-warning.nex-op-quote-validity-warning'].backgroundColor);
 pair('var(--nex-color-text-primary)',styles['.nex-op-quote-mapping-error.nex-op-quote-mapping-error'].backgroundColor);
 const revision=operationalSharedStyles['.nex-fd-box.nex-op-quote-revision'];pair(revision.color,revision.backgroundColor);
});
test('seven quotation lifecycle components preserve non-color source and structural utilities',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){const body=read(f);assert.equal(fingerprint(f,body).sha256,h,f);for(const m of body.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+m[0]),m[0]);}
});
test('closure and revision source fingerprints are newline-portable and reject operational edits',()=>{
 const f=Object.keys(contracts).find(f=>f.endsWith('/ValidityBanner.tsx')),s=read(f);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n')).sha256,contracts[f]);
 for(const [a,b] of [['onClick={onOpenClosure}','onClick={onExtendValidity}'],['rounded-2xl','rounded-xl']]){assert.ok(s.includes(a));assert.notEqual(fingerprint(f,s.replace(a,b)).sha256,contracts[f]);}
 assert.match(s,/disabled=\{isBuyer \|\| !isRequester \|\| lockInteractions\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits quotation lifecycle and explicit FD surface overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));for(const key of ['.nex-op-quote-step-active','.nex-op-quote-mapping-error','.nex-fd-box.nex-op-quote-revision','.nex-fd-box.nex-op-quote-sheet'])assert.ok(markup.includes(key),key);});
