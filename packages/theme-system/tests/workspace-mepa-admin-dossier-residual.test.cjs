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
    const out = ts.transpileModule(read(f.startsWith('apps/') ? f : 'packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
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
function literals(f,body){
 const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(src.parseDiagnostics.length,0,f);
 // SyntaxKind numeric values are compiler-version dependent; use stable predicate labels.
 const found=[];
 function visit(n){
  const kind=ts.isStringLiteral(n)?'StringLiteral':ts.isNoSubstitutionTemplateLiteral(n)?'NoSubstitutionTemplateLiteral':ts.isTemplateHead(n)?'TemplateHead':ts.isTemplateMiddle(n)?'TemplateMiddle':ts.isTemplateTail(n)?'TemplateTail':null;
  if(kind)found.push({start:n.getStart(src),end:n.end,raw:body.slice(n.getStart(src),n.end),kind});
  ts.forEachChild(n,visit);
 }
 visit(src);return found;
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex')}
function fingerprint(f,body,changes,side,comments=[]){body=body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/adminDossier/AdminDossierTab.tsx": {
    "sha256": "dffef66e2d4350a732239a5e84f763f2fd8ff263d7717cc84ef0be3abd4cb737",
    "changes": [
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 72,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 73,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 74,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"bg-purple-50 text-purple-700 ring-purple-100 dark:bg-purple-950/40 dark:text-purple-200 dark:ring-purple-900\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 nex-op-portfolio-action nex-op-portfolio-action-text nex-op-status-action-shadow nex-op-focus\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-red-600/20 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 nex-op-product-danger-fill nex-op-admin-danger-action nex-op-focus\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold nex-op-secondary transition nex-op-hover disabled:cursor-not-allowed disabled:opacity-50 nex-op-focus\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-xs font-bold nex-op-secondary transition nex-op-hover disabled:cursor-not-allowed disabled:opacity-50 nex-op-focus\""
      },
      {
        "i": 275,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.18em] opacity-70\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.18em]\""
      },
      {
        "i": 277,
        "kind": "StringLiteral",
        "before": "\"h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-2 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "i": 278,
        "kind": "StringLiteral",
        "before": "\"h-full rounded-full bg-blue-600 transition-all\"",
        "after": "\"h-full rounded-full transition-all nex-op-status-bar-info\""
      },
      {
        "i": 304,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.18em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.18em] nex-op-secondary\""
      },
      {
        "i": 305,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-black nex-op-text\""
      },
      {
        "i": 306,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 307,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 314,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-3\""
      },
      {
        "i": 315,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-2 text-[11px] font-bold nex-op-secondary\""
      },
      {
        "i": 316,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1 text-blue-600 dark:text-blue-300\"",
        "after": "\"inline-flex items-center gap-1 nex-op-info\""
      },
      {
        "i": 317,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 318,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 326,
        "kind": "StringLiteral",
        "before": "\"mb-6 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"mb-6 overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface shadow-sm\""
      },
      {
        "i": 327,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/50 sm:flex-row sm:items-start sm:justify-between\"",
        "after": "\"flex flex-col gap-4 border-b nex-op-border nex-op-panel-subtle px-5 py-4 sm:flex-row sm:items-start sm:justify-between\""
      },
      {
        "i": 329,
        "kind": "StringLiteral",
        "before": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900\"",
        "after": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl ring-1 nex-op-status-info\""
      },
      {
        "i": 331,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-[10px] font-black uppercase tracking-[0.18em] nex-op-info\""
      },
      {
        "i": 332,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-base font-black text-slate-950 dark:text-white\"",
        "after": "\"mt-1 text-base font-black nex-op-text\""
      },
      {
        "i": 333,
        "kind": "StringLiteral",
        "before": "\"mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 max-w-3xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 342,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-black uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 343,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 360,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mb-2 text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 366,
        "kind": "StringLiteral",
        "before": "\"min-h-[120px] bg-white dark:bg-neutral-900\"",
        "after": "\"min-h-[120px] nex-op-panel-surface\""
      },
      {
        "i": 367,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-slate-100 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"rounded-[22px] border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 369,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-black uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 370,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 387,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mb-2 text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 393,
        "kind": "StringLiteral",
        "before": "\"min-h-[108px] bg-white dark:bg-neutral-900\"",
        "after": "\"min-h-[108px] nex-op-panel-surface\""
      },
      {
        "i": 394,
        "kind": "StringLiteral",
        "before": "\"flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/40 sm:flex-row sm:items-center sm:justify-end\"",
        "after": "\"flex flex-col-reverse gap-2 border-t nex-op-border nex-op-panel-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-end\""
      },
      {
        "i": 420,
        "kind": "TemplateHead",
        "before": "`rounded-[24px] border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-neutral-900 ${",
        "after": "`rounded-[24px] border nex-op-panel-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${"
      },
      {
        "i": 421,
        "kind": "StringLiteral",
        "before": "\"border-red-200 ring-1 ring-red-100 dark:border-red-900 dark:ring-red-950\"",
        "after": "\"ring-1 nex-op-panel-danger-border nex-op-status-ring-danger\""
      },
      {
        "i": 422,
        "kind": "StringLiteral",
        "before": "\"border-slate-100 dark:border-neutral-800\"",
        "after": "\"nex-op-border\""
      },
      {
        "i": 434,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1 text-[11px] font-bold nex-op-secondary\""
      },
      {
        "i": 435,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700 ring-1 ring-purple-100 dark:bg-purple-950/30 dark:text-purple-200 dark:ring-purple-900\"",
        "after": "\"rounded-full px-2.5 py-1 text-[11px] font-black ring-1 nex-op-status-neutral\""
      },
      {
        "i": 436,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-sm font-black leading-5 text-slate-900 dark:text-white\"",
        "after": "\"mt-3 text-sm font-black leading-5 nex-op-text\""
      },
      {
        "i": 437,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 438,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3 nex-op-warning\""
      },
      {
        "i": 441,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-3 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"mt-3 rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg p-3 nex-op-info\""
      },
      {
        "i": 447,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"mt-4 rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 448,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.18em] nex-op-secondary\""
      },
      {
        "i": 449,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-text\""
      },
      {
        "i": 450,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 flex flex-wrap gap-2 text-[11px] font-bold nex-op-secondary\""
      },
      {
        "i": 451,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 dark:bg-neutral-800\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1\""
      },
      {
        "i": 452,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 dark:bg-neutral-800\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1\""
      },
      {
        "i": 454,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 transition hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-subtle px-2.5 py-1 transition nex-op-hover\""
      },
      {
        "i": 479,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-[22px] border border-red-100 bg-red-50/70 p-4 dark:border-red-900/50 dark:bg-red-950/20\"",
        "after": "\"mt-4 rounded-[22px] border nex-op-panel-danger-border nex-op-panel-danger-bg p-4\""
      },
      {
        "i": 480,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-red-800 dark:text-red-200\"",
        "after": "\"text-sm font-black nex-op-danger\""
      },
      {
        "i": 481,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-red-700/80 dark:text-red-300/80\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-danger\""
      },
      {
        "i": 492,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-[22px] border border-slate-100 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"mt-4 rounded-[22px] border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 493,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mb-2 text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 499,
        "kind": "StringLiteral",
        "before": "\"min-h-[108px] bg-white dark:bg-neutral-900\"",
        "after": "\"min-h-[108px] nex-op-panel-surface\""
      },
      {
        "i": 506,
        "kind": "StringLiteral",
        "before": "\"mt-4 overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"mt-4 overflow-hidden rounded-[22px] border nex-op-border nex-op-panel-surface shadow-sm\""
      },
      {
        "i": 507,
        "kind": "StringLiteral",
        "before": "\"border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"border-b nex-op-border nex-op-panel-subtle px-4 py-3\""
      },
      {
        "i": 509,
        "kind": "StringLiteral",
        "before": "\"grid h-8 w-8 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900\"",
        "after": "\"grid h-8 w-8 place-items-center rounded-xl ring-1 nex-op-status-info\""
      },
      {
        "i": 510,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black text-slate-900 dark:text-white\"",
        "after": "\"text-xs font-black nex-op-text\""
      },
      {
        "i": 511,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[11px] text-slate-400\"",
        "after": "\"mt-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "i": 528,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-bold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mb-2 text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 534,
        "kind": "StringLiteral",
        "before": "\"min-h-[112px] bg-white dark:bg-neutral-900\"",
        "after": "\"min-h-[112px] nex-op-panel-surface\""
      },
      {
        "i": 535,
        "kind": "StringLiteral",
        "before": "\"flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950/40 sm:flex-row sm:justify-end\"",
        "after": "\"flex flex-col-reverse gap-2 border-t nex-op-border nex-op-panel-subtle px-4 py-3 sm:flex-row sm:justify-end\""
      },
      {
        "i": 552,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-purple-100 bg-purple-50/70 p-4 dark:border-purple-900/60 dark:bg-purple-950/20\"",
        "after": "\"rounded-[28px] border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 554,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-purple-600 dark:text-purple-300\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-secondary\""
      },
      {
        "i": 555,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-lg font-black text-slate-900 dark:text-white\"",
        "after": "\"mt-2 text-lg font-black nex-op-text\""
      },
      {
        "i": 558,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 max-w-4xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 559,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-2 text-xs font-semibold text-purple-700 dark:text-purple-200\"",
        "after": "\"mt-3 flex flex-wrap gap-2 text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 592,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"rounded-2xl p-4 text-sm ring-1 nex-op-status-warning\""
      },
      {
        "i": 598,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 600,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-secondary\""
      },
      {
        "i": 601,
        "kind": "StringLiteral",
        "before": "\"mt-1 font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 font-bold nex-op-text\""
      },
      {
        "i": 602,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 608,
        "kind": "StringLiteral",
        "before": "\"mt-4 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950\"",
        "after": "\"mt-4 w-full rounded-2xl border px-3 py-2 text-sm outline-none nex-op-field-border nex-op-panel-surface nex-op-text nex-op-collab-field-focus nex-op-workplane-focus nex-op-collab-placeholder\""
      },
      {
        "i": 610,
        "kind": "StringLiteral",
        "before": "\"mt-3 min-h-[360px] w-full rounded-2xl border border-slate-200 bg-slate-950 px-3 py-3 font-mono text-xs leading-5 text-slate-100 outline-none focus:border-blue-400 dark:border-neutral-700\"",
        "after": "\"mt-3 min-h-[360px] w-full rounded-2xl border px-3 py-3 font-mono text-xs leading-5 outline-none nex-op-field-border nex-op-panel-surface nex-op-text nex-op-collab-field-focus nex-op-workplane-focus\""
      },
      {
        "i": 611,
        "kind": "StringLiteral",
        "before": "\"mt-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-200\"",
        "after": "\"mt-2 rounded-xl nex-op-panel-danger-bg p-3 text-xs font-semibold nex-op-danger\""
      },
      {
        "i": 613,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-secondary\""
      },
      {
        "i": 614,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-neutral-950\"",
        "after": "\"flex flex-wrap items-center justify-between gap-2 rounded-xl nex-op-panel-subtle p-3 text-xs\""
      },
      {
        "i": 615,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 621,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 p-4 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border p-4\""
      },
      {
        "i": 622,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-secondary\""
      },
      {
        "i": 624,
        "kind": "StringLiteral",
        "before": "\"flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-neutral-950\"",
        "after": "\"flex items-start justify-between gap-3 rounded-xl nex-op-panel-subtle p-3 text-xs\""
      },
      {
        "i": 625,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 626,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 nex-op-secondary\""
      },
      {
        "i": 627,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white px-2 py-1 font-bold text-slate-500 dark:bg-neutral-900\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface px-2 py-1 font-bold nex-op-secondary\""
      },
      {
        "i": 629,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 p-4 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border p-4\""
      },
      {
        "i": 630,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-secondary\""
      },
      {
        "i": 632,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-3 py-1 text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 633,
        "kind": "StringLiteral",
        "before": "\"mt-4 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-4 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 634,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[24px] border nex-op-border nex-op-panel-surface p-4 shadow-sm\""
      },
      {
        "i": 636,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-black nex-op-text\""
      },
      {
        "i": 637,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 640,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-neutral-950 dark:text-neutral-300\"",
        "after": "\"mt-3 rounded-xl nex-op-panel-subtle p-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 642,
        "kind": "StringLiteral",
        "before": "\"mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-300\"",
        "after": "\"mt-3 inline-flex items-center gap-1 text-xs font-bold nex-op-accent nex-op-hover-text nex-op-focus\""
      },
      {
        "i": 644,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-emerald-100 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200\"",
        "after": "\"rounded-[28px] border nex-op-panel-success-border nex-op-panel-success-bg p-4 nex-op-panel-success-text\""
      },
      {
        "i": 647,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-red-100 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200\"",
        "after": "\"rounded-[28px] border nex-op-panel-danger-border nex-op-panel-danger-bg p-4 nex-op-danger\""
      },
      {
        "i": 650,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 652,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 opacity-90\"",
        "after": "\"mt-1 text-xs leading-5\""
      },
      {
        "i": 653,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] font-bold uppercase tracking-[0.14em] opacity-70\"",
        "after": "\"mt-1 text-[11px] font-bold uppercase tracking-[0.14em]\""
      },
      {
        "i": 655,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-slate-100 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[28px] border nex-op-border nex-op-panel-surface p-4 shadow-sm\""
      },
      {
        "i": 658,
        "kind": "StringLiteral",
        "before": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl ring-1 nex-op-status-info\""
      },
      {
        "i": 659,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.18em] nex-op-secondary\""
      },
      {
        "i": 660,
        "kind": "StringLiteral",
        "before": "\"mt-1 font-black text-slate-900 dark:text-white\"",
        "after": "\"mt-1 font-black nex-op-text\""
      },
      {
        "i": 661,
        "kind": "StringLiteral",
        "before": "\"mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 max-w-3xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 663,
        "kind": "StringLiteral",
        "before": "\"mb-2 flex justify-between text-xs font-bold text-slate-500 dark:text-neutral-400\"",
        "after": "\"mb-2 flex justify-between text-xs font-bold nex-op-secondary\""
      },
      {
        "i": 683,
        "kind": "StringLiteral",
        "before": "\"bg-blue-600 text-white ring-blue-600\"",
        "after": "\"nex-op-portfolio-action nex-op-portfolio-action-text nex-op-portfolio-selected nex-op-focus\""
      },
      {
        "i": 684,
        "kind": "StringLiteral",
        "before": "\"bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700 dark:hover:bg-neutral-800\"",
        "after": "\"nex-op-panel-surface nex-op-secondary nex-op-status-ring-neutral nex-op-hover nex-op-focus\""
      },
      {
        "i": 698,
        "kind": "StringLiteral",
        "before": "\"text-blue-600\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 716,
        "kind": "StringLiteral",
        "before": "\"text-blue-600\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 720,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.22em] nex-op-info\""
      },
      {
        "i": 721,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-2xl font-black text-slate-950 dark:text-white\"",
        "after": "\"mt-2 text-2xl font-black nex-op-text\""
      },
      {
        "i": 722,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 723,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 756,
        "kind": "StringLiteral",
        "before": "\"text-blue-600\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 758,
        "kind": "StringLiteral",
        "before": "\"max-w-2xl text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"max-w-2xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 771,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-blue-100 bg-blue-50/60 p-4 text-sm leading-6 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"rounded-[28px] border nex-op-panel-info-border nex-op-panel-info-bg p-4 text-sm leading-6 nex-op-info\""
      },
      {
        "i": 774,
        "kind": "StringLiteral",
        "before": "\"text-purple-600\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 776,
        "kind": "StringLiteral",
        "before": "\"text-amber-500\"",
        "after": "\"nex-op-warning\""
      }
    ]
  }
};

const [file]=Object.keys(contracts);const contract=contracts[file];
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA admin dossier ${mode}/${accent}: checklist, destructive action, filter and native editor contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});const get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const mix=(a,b,x)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*x+parseInt(b.slice(i,i+2),16)*(1-x)).toString(16).padStart(2,'0')).join('');
 const backgrounds=['surface','surface-subtle','hover'];for(const role of ['info','success','warning','danger','neutral']){
  const badge=styles['.nex-op-status-'+role];const bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,get('surface'));pair(fg,get('surface-subtle'));
  if(role!=='neutral'){assert.equal(bg,get(role+'-soft'));assert.equal(fg,get(role));pair(get('text-primary'),bg);pair(get('text-secondary'),bg);}
 }
 for(const bg of backgrounds){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));pair(get('accent-ink'),get(bg));pair(get('focus-ring'),get(bg),3);}
 pair(get('text-muted'),get('surface'));pair(get('border-strong'),get('surface'),3);
 pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));
 pair(get('danger-contrast'),get('danger'));pair(get('danger-contrast'),mix(get('danger'),get('danger-contrast'),.92));
 assert.equal(styles['.nex-op-admin-danger-action:enabled:hover'].backgroundColor,'color-mix(in srgb, var(--nex-color-danger) 92%, var(--nex-color-danger-contrast) 8%)');
 assert.equal(resolve(styles['.nex-op-status-ring-danger']['--tw-ring-color']),get('danger'));
 assert.equal(resolve(styles['.nex-op-product-danger-fill'].backgroundColor),get('danger'));
 assert.equal(resolve(styles['.nex-op-portfolio-action'].backgroundColor),get('accent'));
 assert.equal(resolve(styles['.nex-op-portfolio-action:enabled:hover'].backgroundColor),get('accent-hover'));
 pair(resolve(styles['.nex-op-status-bar-info'].backgroundColor),resolve(styles['.nex-op-progress-track'].backgroundColor),3);
 assert.equal(resolve(operationalSharedStyles['.nex-op-collab-field-focus:focus-visible'].borderColor),get('focus-ring'));
 assert.equal(resolve(styles['.nex-op-collab-placeholder::placeholder'].color),get('text-muted'));
});
test('MEPA admin dossier preserves entire non-presentation source, approved literals and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));const s=read(file);
 assert.equal(contract.changes.length,123);assert.equal(fingerprint(file,s,contract.changes,'after'),contract.sha256);assert.equal(fingerprint(file,s.replace(/\n/g,'\r\n'),contract.changes,'after'),contract.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|shadow|from|via|to)-(?:slate|neutral|red|amber|emerald|blue|sky|violet|purple|rose|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
});
test('MEPA admin dossier fingerprint rejects checklist revisions, profile governance, callbacks and geometry edits',()=>{
 const s=read(file);for(const [from,to] of [
 ['title.trim().length < 3','title.trim().length < 2'],['if (ok !== false) onCancel();','if (ok !== true) onCancel();'],['expectedRevision: item.workItemRevision','expectedRevision: 0'],['status: nextStatus(item.status)','status: "VERIFIED"'],['status: "NOT_APPLICABLE"','status: "READY"'],['canManage && item.manual','canManage || item.manual'],['onDelete?.(item.itemId, item.workItemRevision)','onDelete?.(item.itemId)'],['onSaveVersion?.({ profile: parsed, changeReason, activate })','onSaveVersion?.({ profile: parsed, changeReason, activate: true })'],['JSON.parse(jsonDraft || "{}")','JSON.parse("{}")'],['version.status !== "ACTIVE"','version.status === "ACTIVE"'],['onRunAdminFinalCheck?.()','onExportAdminDossier?.()'],['Math.min(100, Math.max(0,','Math.min(50, Math.max(0,'],['min-h-[360px]','min-h-[180px]'],['blockers.slice(0, 6)','blockers.slice(0, 2)'],['onClick={() => onChange(option.value)}','onClick={() => onChange("all")}'],['onSaveVersion={props.onSaveCompanyProfileVersion}','onSaveVersion={undefined}']]){
  const changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=fingerprint(file,changed,contract.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,contract.sha256,from);
 }
});
test('MEPA admin dossier preserves status taxonomy, checklist revision and profile activation while using shared colors',()=>{
 const s=read(file);assert.match(s,/emerald:\s*"nex-op-status-success"/);assert.match(s,/amber:\s*"nex-op-status-warning"/);assert.match(s,/red:\s*"nex-op-status-danger"/);assert.match(s,/blue:\s*"nex-op-status-info"/);assert.match(s,/purple:\s*"nex-op-status-neutral"/);
 assert.match(s,/expectedRevision: item.workItemRevision/);assert.match(s,/onDelete\?\.\(item.itemId, item.workItemRevision\)/);assert.match(s,/onSaveVersion\?\.\(\{ profile: parsed, changeReason, activate \}\)/);assert.match(s,/onClick=\{\(\) => handleSave\(false\)\}/);assert.match(s,/onClick=\{\(\) => handleSave\(true\)\}/);assert.match(s,/disabled=\{loading \|\| Boolean\(parseError\)\}/);assert.match(s,/onClick=\{\(\) => onActivateVersion\?\.\(version._id\)\}/);assert.match(s,/nex-op-portfolio-action nex-op-portfolio-action-text nex-op-portfolio-selected/);assert.match(s,/nex-op-product-danger-fill nex-op-admin-danger-action/);assert.match(s,/nex-op-field-border nex-op-panel-surface nex-op-text nex-op-collab-field-focus nex-op-workplane-focus/);assert.match(s,/nex-op-collab-placeholder/);assert.match(s,/const canManage = true;/);assert.match(s,/style=\{\{ width: `\$\{safeValue\}%` \}\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits admin dossier status ring, destructive hover, selection and native editor selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-ring-danger','.nex-op-admin-danger-action:enabled:hover','.nex-op-product-danger-fill','.nex-op-portfolio-action:enabled:hover','.nex-op-portfolio-selected','.nex-op-collab-field-focus:focus-visible','.nex-op-collab-placeholder::placeholder','.nex-op-workplane-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
