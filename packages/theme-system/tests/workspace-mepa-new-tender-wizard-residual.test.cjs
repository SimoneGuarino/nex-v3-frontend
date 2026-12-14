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
  "apps/nex-legacy/src/layouts/mepaTools/components/NewTenderWizard.tsx": {
    "sha256": "a6f95500e8617e8fe6428b534d89851add8d5e9910855fa77e8236f142640d10",
    "changes": [
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/25 dark:text-emerald-100\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 70,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 152,
        "kind": "StringLiteral",
        "before": "\"border-t border-white/10 bg-white/90 px-5 py-4 backdrop-blur-xl dark:border-neutral-800/80 dark:bg-neutral-950/90\"",
        "after": "\"border-t nex-op-border nex-op-panel-surface px-5 py-4 backdrop-blur-xl\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 166,
        "kind": "StringLiteral",
        "before": "\"min-h-[46px] bg-gradient-to-r from-fuchsia-600 via-violet-600 to-sky-500 px-5 text-white shadow-lg shadow-violet-500/25 disabled:opacity-50\"",
        "after": "\"min-h-[46px] px-5 shadow-lg disabled:opacity-50 nex-op-wizard-ai-shadow\""
      },
      {
        "i": 173,
        "kind": "StringLiteral",
        "before": "\"text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 204,
        "kind": "StringLiteral",
        "before": "\"flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-sky-400 text-white shadow-lg shadow-violet-500/25\"",
        "after": "\"flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-lg nex-op-product-evolution-fill nex-op-wizard-ai-shadow\""
      },
      {
        "i": 206,
        "kind": "StringLiteral",
        "before": "\"block truncate text-base font-semibold text-slate-950 dark:text-white\"",
        "after": "\"block truncate text-base font-semibold nex-op-text\""
      },
      {
        "i": 207,
        "kind": "StringLiteral",
        "before": "\"block truncate text-xs font-medium text-slate-500 dark:text-neutral-400\"",
        "after": "\"block truncate text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 208,
        "kind": "StringLiteral",
        "before": "\"bg-slate-50/80 dark:bg-neutral-950/70\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 210,
        "kind": "StringLiteral",
        "before": "\"relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/80 sm:p-6\"",
        "after": "\"relative overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface p-5 sm:p-6\""
      },
      {
        "i": 212,
        "kind": "StringLiteral",
        "before": "\"mb-3 inline-flex items-center gap-2 rounded-full border border-violet-200/70 bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-violet-700 shadow-sm dark:border-violet-900/50 dark:bg-neutral-950/70 dark:text-violet-200\"",
        "after": "\"mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] shadow-sm nex-op-status-evolution\""
      },
      {
        "i": 213,
        "kind": "StringLiteral",
        "before": "\"text-xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-2xl\"",
        "after": "\"text-xl font-semibold tracking-tight nex-op-text sm:text-2xl\""
      },
      {
        "i": 214,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 215,
        "kind": "StringLiteral",
        "before": "\"grid min-w-0 grid-cols-3 gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-2 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"grid min-w-0 grid-cols-3 gap-2 rounded-3xl border nex-op-border nex-op-panel-subtle p-2\""
      },
      {
        "i": 218,
        "kind": "StringLiteral",
        "before": "\"bg-slate-950 text-white shadow-lg dark:bg-white dark:text-neutral-950\"",
        "after": "\"shadow-lg nex-op-check-active\""
      },
      {
        "i": 219,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 220,
        "kind": "StringLiteral",
        "before": "\"text-slate-500 dark:text-neutral-400\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 223,
        "kind": "StringLiteral",
        "before": "\"mt-1 hidden truncate text-[11px] opacity-80 sm:block\"",
        "after": "\"mt-1 hidden truncate text-[11px] sm:block\""
      },
      {
        "i": 225,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-violet-200 bg-white p-4 shadow-sm dark:border-violet-900/40 dark:bg-neutral-900/90\"",
        "after": "\"rounded-[28px] border p-4 shadow-sm nex-op-panel-surface nex-op-product-evolution-border\""
      },
      {
        "i": 228,
        "kind": "StringLiteral",
        "before": "\"relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/25\"",
        "after": "\"relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-lg nex-op-product-evolution-fill nex-op-wizard-ai-shadow\""
      },
      {
        "i": 229,
        "kind": "StringLiteral",
        "before": "\"absolute inset-0 animate-ping rounded-2xl bg-violet-400/25\"",
        "after": "\"absolute inset-0 animate-ping rounded-2xl nex-op-wizard-ai-pulse\""
      },
      {
        "i": 232,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-950 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 234,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/50\"",
        "after": "\"ring-1 nex-op-status-success\""
      },
      {
        "i": 235,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/50\"",
        "after": "\"ring-1 nex-op-status-warning\""
      },
      {
        "i": 239,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 240,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] font-semibold uppercase tracking-[0.10em] text-slate-400 dark:text-neutral-500\"",
        "after": "\"mt-1 text-[11px] font-semibold uppercase tracking-[0.10em] nex-op-secondary\""
      },
      {
        "i": 241,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-right dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"shrink-0 rounded-2xl border nex-op-border nex-op-panel-subtle px-3 py-2 text-right\""
      },
      {
        "i": 242,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 243,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 245,
        "kind": "StringLiteral",
        "before": "\"flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"flex items-center justify-between text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 246,
        "kind": "StringLiteral",
        "before": "\"mt-2 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"mt-2 h-3 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "i": 247,
        "kind": "StringLiteral",
        "before": "\"h-full rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 transition-all duration-700\"",
        "after": "\"h-full rounded-full transition-all duration-700 nex-op-wizard-ai-progress\""
      },
      {
        "i": 250,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-[11px] nex-op-secondary\""
      },
      {
        "i": 251,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 253,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 254,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 255,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 258,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 259,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 260,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 261,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 262,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 263,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 264,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 265,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 266,
        "kind": "StringLiteral",
        "before": "\"mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 truncate text-sm font-semibold nex-op-text\""
      },
      {
        "i": 270,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-3xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800 dark:border-violet-900/40 dark:bg-violet-950/30 dark:text-violet-100\"",
        "after": "\"flex items-center gap-3 rounded-3xl border p-4 text-sm nex-op-status-evolution\""
      },
      {
        "i": 271,
        "kind": "StringLiteral",
        "before": "\"relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white\"",
        "after": "\"relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl nex-op-product-evolution-fill\""
      },
      {
        "i": 272,
        "kind": "StringLiteral",
        "before": "\"absolute inset-0 animate-ping rounded-2xl bg-violet-400/30\"",
        "after": "\"absolute inset-0 animate-ping rounded-2xl nex-op-wizard-ai-pulse\""
      },
      {
        "i": 274,
        "kind": "StringLiteral",
        "before": "\"text-xs opacity-80\"",
        "after": "\"text-xs\""
      },
      {
        "i": 277,
        "kind": "StringLiteral",
        "before": "\"cursor-not-allowed border-slate-200 bg-slate-50/80 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"cursor-not-allowed nex-op-border nex-op-panel-subtle nex-op-text\""
      },
      {
        "i": 278,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer -translate-y-0.5 border-violet-500 bg-violet-50 shadow-xl shadow-violet-500/15 ring-4 ring-violet-500/10 dark:border-violet-400 dark:bg-violet-950/30\"",
        "after": "\"cursor-pointer -translate-y-0.5 shadow-xl ring-4 nex-op-upload-active nex-op-document-ring nex-op-status-action-shadow\""
      },
      {
        "i": 279,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer border-slate-300 bg-white hover:-translate-y-0.5 hover:border-violet-400 hover:bg-violet-50/40 hover:shadow-lg hover:shadow-violet-500/10 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-violet-700 dark:hover:bg-violet-950/20\"",
        "after": "\"cursor-pointer hover:-translate-y-0.5 hover:shadow-lg nex-op-upload nex-op-wizard-upload-hover\""
      },
      {
        "i": 281,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/88 p-6 backdrop-blur-sm dark:bg-neutral-950/82\"",
        "after": "\"pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6 backdrop-blur-sm nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 282,
        "kind": "StringLiteral",
        "before": "\"max-w-sm rounded-3xl border border-blue-200 bg-white px-6 py-5 text-center shadow-2xl shadow-blue-500/10 dark:border-blue-900/50 dark:bg-neutral-900\"",
        "after": "\"max-w-sm rounded-3xl border nex-op-panel-info-border nex-op-panel-surface px-6 py-5 text-center shadow-2xl nex-op-wizard-neutral-shadow\""
      },
      {
        "i": 283,
        "kind": "StringLiteral",
        "before": "\"mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/20\"",
        "after": "\"mx-auto flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg nex-op-product-info-fill nex-op-wizard-neutral-shadow\""
      },
      {
        "i": 284,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-base font-semibold text-slate-950 dark:text-white\"",
        "after": "\"mt-3 text-base font-semibold nex-op-text\""
      },
      {
        "i": 285,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm leading-5 nex-op-secondary\""
      },
      {
        "i": 286,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/82 backdrop-blur-sm dark:bg-neutral-950/75\"",
        "after": "\"pointer-events-none absolute inset-0 z-10 flex items-center justify-center backdrop-blur-sm nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 287,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-violet-200 bg-white px-6 py-5 text-center shadow-2xl shadow-violet-500/20 dark:border-violet-800 dark:bg-neutral-900\"",
        "after": "\"rounded-3xl border px-6 py-5 text-center shadow-2xl nex-op-panel-surface nex-op-portfolio-selected nex-op-wizard-neutral-shadow\""
      },
      {
        "i": 288,
        "kind": "StringLiteral",
        "before": "\"mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/25\"",
        "after": "\"mx-auto flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg nex-op-check-active nex-op-status-action-shadow\""
      },
      {
        "i": 289,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-base font-semibold text-slate-950 dark:text-white\"",
        "after": "\"mt-3 text-base font-semibold nex-op-text\""
      },
      {
        "i": 290,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 291,
        "kind": "TemplateHead",
        "before": "`relative mb-4 flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-lg transition ${",
        "after": "`relative mb-4 flex h-16 w-16 items-center justify-center rounded-3xl shadow-lg transition ${"
      },
      {
        "i": 292,
        "kind": "StringLiteral",
        "before": "\"bg-violet-600 shadow-violet-500/30\"",
        "after": "\"nex-op-check-active nex-op-status-action-shadow\""
      },
      {
        "i": 293,
        "kind": "StringLiteral",
        "before": "\"bg-gradient-to-br from-violet-600 to-sky-500 shadow-violet-500/25\"",
        "after": "\"nex-op-status-accent nex-op-status-action-shadow\""
      },
      {
        "i": 295,
        "kind": "StringLiteral",
        "before": "\"relative text-lg font-semibold text-slate-950 dark:text-white\"",
        "after": "\"relative text-lg font-semibold nex-op-text\""
      },
      {
        "i": 296,
        "kind": "StringLiteral",
        "before": "\"relative mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"relative mt-2 max-w-md text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 297,
        "kind": "StringLiteral",
        "before": "\"relative mt-4 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-violet-700 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/80 dark:text-violet-200\"",
        "after": "\"relative mt-4 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm nex-op-border nex-op-panel-surface nex-op-secondary\""
      },
      {
        "i": 302,
        "kind": "StringLiteral",
        "before": "\"rounded-[30px] border border-white/70 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[30px] border nex-op-border nex-op-panel-surface p-4 shadow-sm\""
      },
      {
        "i": 304,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-950 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 305,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 306,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full px-3 py-1 text-xs font-semibold nex-op-status-neutral\""
      },
      {
        "i": 311,
        "kind": "StringLiteral",
        "before": "\"flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"flex items-start gap-3 rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 313,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 314,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 317,
        "kind": "StringLiteral",
        "before": "\"block truncate text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"block truncate text-sm font-semibold nex-op-text\""
      },
      {
        "i": 318,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs text-slate-400\"",
        "after": "\"mt-1 block text-xs nex-op-secondary\""
      },
      {
        "i": 321,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-400 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border border-dashed nex-op-border p-5 text-center text-sm nex-op-secondary\""
      },
      {
        "i": 331,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 opacity-80\"",
        "after": "\"mt-2 text-sm leading-6\""
      },
      {
        "i": 335,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-current/15 bg-white/65 px-3 py-1 text-xs font-semibold shadow-sm dark:bg-neutral-950/30\"",
        "after": "\"rounded-full border px-3 py-1 text-xs font-semibold shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 338,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-current/15 bg-white/65 px-3 py-1 text-xs font-semibold shadow-sm dark:bg-neutral-950/30\"",
        "after": "\"rounded-full border px-3 py-1 text-xs font-semibold shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 339,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-2xl border border-current/10 bg-white/65 px-3 py-2 text-right shadow-sm dark:bg-neutral-950/30\"",
        "after": "\"shrink-0 rounded-2xl border px-3 py-2 text-right shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 341,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.14em] opacity-60\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.14em]\""
      },
      {
        "i": 343,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-200\"",
        "after": "\"rounded-2xl p-3 text-xs nex-op-status-warning\""
      },
      {
        "i": 347,
        "kind": "TemplateHead",
        "before": "`mt-2 w-full rounded-2xl border bg-white p-3 text-sm outline-none transition focus:ring-4 dark:bg-neutral-900 dark:text-white ${",
        "after": "`mt-2 w-full rounded-2xl border p-3 text-sm outline-none transition focus:ring-4 nex-op-menu-surface ${"
      },
      {
        "i": 348,
        "kind": "StringLiteral",
        "before": "\"border-amber-300 focus:border-amber-400 focus:ring-amber-500/10 dark:border-amber-800\"",
        "after": "\"nex-op-panel-warning-border nex-op-neg-field-focus\""
      },
      {
        "i": 349,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 focus:border-violet-400 focus:ring-violet-500/10 dark:border-neutral-800\"",
        "after": "\"nex-op-field-border nex-op-neg-field-focus\""
      },
      {
        "i": 354,
        "kind": "StringLiteral",
        "before": "\"flex items-center justify-between gap-2 text-slate-700 dark:text-neutral-200\"",
        "after": "\"flex items-center justify-between gap-2 nex-op-text\""
      },
      {
        "i": 355,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:bg-amber-950/50 dark:text-amber-200\"",
        "after": "\"rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] nex-op-status-warning\""
      },
      {
        "i": 357,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-semibold text-emerald-700 dark:text-emerald-300\"",
        "after": "\"text-[10px] font-semibold nex-op-panel-success-text\""
      },
      {
        "i": 359,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-semibold text-amber-700 dark:text-amber-300\"",
        "after": "\"text-[10px] font-semibold nex-op-warning\""
      },
      {
        "i": 361,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] font-semibold nex-op-secondary\""
      },
      {
        "i": 369,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs text-red-700\"",
        "after": "\"mt-1 block text-xs nex-op-danger\""
      },
      {
        "i": 370,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs text-slate-500\"",
        "after": "\"mt-1 block text-xs nex-op-secondary\""
      },
      {
        "i": 373,
        "kind": "StringLiteral",
        "before": "\"flex items-center justify-between gap-2 text-slate-700 dark:text-neutral-200\"",
        "after": "\"flex items-center justify-between gap-2 nex-op-text\""
      },
      {
        "i": 374,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700\"",
        "after": "\"rounded-full px-2 py-0.5 text-[10px] font-bold uppercase nex-op-status-warning\""
      },
      {
        "i": 375,
        "kind": "StringLiteral",
        "before": "\"mt-2 w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-white\"",
        "after": "\"mt-2 w-full rounded-2xl border p-3 text-sm nex-op-menu-surface nex-op-field-border nex-op-focus\""
      },
      {
        "i": 379,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs font-medium text-emerald-700\"",
        "after": "\"mt-1 block text-xs font-medium nex-op-panel-success-text\""
      },
      {
        "i": 380,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs text-slate-600 dark:text-neutral-400\"",
        "after": "\"mt-1 block text-xs nex-op-secondary\""
      },
      {
        "i": 382,
        "kind": "StringLiteral",
        "before": "\"mt-1 block text-xs text-slate-600 dark:text-neutral-400\"",
        "after": "\"mt-1 block text-xs nex-op-secondary\""
      },
      {
        "i": 383,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm font-medium dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"flex items-center gap-3 rounded-2xl border p-3 text-sm font-medium nex-op-border nex-op-panel-surface nex-op-text nex-op-wizard-choice\""
      },
      {
        "i": 386,
        "kind": "StringLiteral",
        "before": "\"block text-xs text-emerald-700\"",
        "after": "\"block text-xs nex-op-panel-success-text\""
      },
      {
        "i": 388,
        "kind": "StringLiteral",
        "before": "\"block text-xs text-slate-500\"",
        "after": "\"block text-xs nex-op-secondary\""
      },
      {
        "i": 390,
        "kind": "StringLiteral",
        "before": "\"block text-xs text-amber-700\"",
        "after": "\"block text-xs nex-op-warning\""
      },
      {
        "i": 392,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 393,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"flex items-center gap-2 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 394,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 395,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 dark:border-neutral-700 dark:bg-neutral-950/40\"",
        "after": "\"mt-4 flex cursor-pointer items-start gap-2 rounded-xl border nex-op-border nex-op-panel-subtle p-3 text-xs leading-5\""
      },
      {
        "i": 397,
        "kind": "StringLiteral",
        "before": "\"mt-1\"",
        "after": "\"mt-1 nex-op-native-choice nex-op-focus\""
      },
      {
        "i": 398,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 399,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"flex items-center gap-2 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 400,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 408,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 410,
        "kind": "StringLiteral",
        "before": "\"rounded-[30px] border border-emerald-200 bg-emerald-50 p-7 text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-100\"",
        "after": "\"rounded-[30px] border p-7 nex-op-status-success\""
      }
    ]
  }
};

const [wizard]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA new tender wizard ${mode}/${accent}: AI identity, document selection, evidence and native field contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});const get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','success','warning','neutral','evolution','accent']){
  const badge=styles['.nex-op-status-'+role];const bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,get('surface'));pair(fg,get('surface-subtle'));
  if(['info','success','warning'].includes(role)){assert.equal(bg,get(role+'-soft'));assert.equal(fg,get(role));pair(get('text-primary'),bg);pair(get('text-secondary'),bg);}
 }
 for(const bg of ['surface','surface-subtle','hover','accent-soft','info-soft','warning-soft','success-soft']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));}
 for(const role of ['info','evolution']){const fill=styles['.nex-op-product-'+role+'-fill'];pair(resolve(fill.color),resolve(fill.backgroundColor));}
 const active=styles['.nex-op-check-active'];assert.equal(resolve(active.backgroundColor),get('accent'));pair(resolve(active.color),resolve(active.backgroundColor));
 const upload=styles['.nex-op-upload-active'];assert.equal(resolve(upload.backgroundColor),get('accent-soft'));pair(resolve(upload.color),resolve(upload.backgroundColor));pair(resolve(upload.borderColor),get('surface'),3);
 const hover=styles['.nex-op-wizard-upload-hover:hover'];assert.equal(resolve(hover.borderColor),get('accent'));assert.equal(resolve(hover.backgroundColor),get('accent-soft'));
 const progress=styles['.nex-op-wizard-ai-progress'];assert.equal(resolve(progress.backgroundColor),get('evolution-ink'));pair(resolve(progress.backgroundColor),resolve(styles['.nex-op-progress-track'].backgroundColor),3);
 for(const bg of ['surface','surface-subtle','accent-soft'])pair(get('focus-ring'),get(bg),3);
 pair(get('border-strong'),get('surface'),3);pair(get('warning'),get('surface'),3);pair(get('danger'),get('surface'));
 const native=operationalSharedStyles[".nex-op-wizard-choice input[type='checkbox']"];assert.equal(resolve(native.accentColor),get('accent'));assert.equal(resolve(styles['.nex-op-native-choice'].accentColor),get('accent'));
 assert.equal(resolve(operationalSharedStyles['.nex-op-neg-field-focus:focus']['--tw-ring-color']),get('focus-ring'));
});
test('MEPA wizard preserves entire non-presentation source, approved literals, structural utilities and template segments',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));const c=contracts[wizard],s=read(wizard);assert.equal(c.changes.length,118);assert.equal(fingerprint(wizard,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(wizard,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|shadow|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|fuchsia|sky|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 assert.ok(c.changes.some(x=>x.kind==='TemplateHead'));assert.ok(c.changes.some(x=>x.before.includes('shadow-violet')));
});
test('MEPA wizard fingerprint rejects draft, upload, ingestion, prefill, finalization and geometry mutations',()=>{
 const s=read(wizard),c=contracts[wizard];for(const [from,to] of [
 ['if (!files.length || documentSelectionLocked) return;','if (!files.length && documentSelectionLocked) return;'],['if (!uploadFiles.length) return;','if (uploadFiles.length) return;'],['const uploadFiles = [...readableFiles]','const uploadFiles = [...files]'],['forceRebuild: true','forceRebuild: false'],['idempotencyKey: `wizard-upload-${id}-${Date.now()}`','idempotencyKey: id'],['await waitForMepaDocumentIngestionReady({','void waitForMepaDocumentIngestionReady({'],['documents: [],','documents,'],['forceRebuild: false','forceRebuild: true'],['setHumanReviewed(false)','setHumanReviewed(true)'],['if (!tenderId || !canFinalizeWizard(form, humanReviewed))','if (!tenderId && !canFinalizeWizard(form, humanReviewed))'],['deadlineAt: normalizeTenderLocalDateTime(form.deadlineAt)','deadlineAt: form.deadlineAt'],['runAnalysis: true','runAnalysis: false'],['onCreated?.(result?.data?.tender ?? result?.data)','onCreated?.(null)'],['const progress = clampPercent(Math.max(serverProgress, derivedProgress));','const progress = clampPercent(serverProgress);'],['disabled={documentSelectionLocked}','disabled={false}'],['duration-700','duration-100'],['min-h-[270px]','min-h-[200px]'],['checked={humanReviewed}','checked={true}']]){
  const changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=fingerprint(wizard,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,from);
 }
});
test('MEPA wizard preserves sequential API orchestration, review gates, progress, and explicit AI vs selection roles',()=>{
 const s=read(wizard);const order=['await createMepaTenderDraft','await uploadMepaTenderDocuments','await waitForMepaDocumentIngestionReady','await runMepaTenderFormPrefillAgent','await finalizeMepaTenderWorkspace'].map(x=>s.indexOf(x));assert.ok(order.every(x=>x>=0));assert.deepEqual(order,[...order].sort((a,b)=>a-b));
 for(const x of ['if (!tenderId || !canFinalizeWizard(form, humanReviewed))','const documentSelectionLocked = isTenderWizardDocumentSelectionLocked(loading)','disabled={documentSelectionLocked}','const progress = clampPercent(Math.max(serverProgress, derivedProgress))','style={{ width: `${ingestionUi.progress}%` }}','deadlineAt: normalizeTenderLocalDateTime(form.deadlineAt)','setHumanReviewed(false); setForm','checked={humanReviewed}','nex-op-wizard-choice','nex-op-native-choice nex-op-focus','color="purple"','variant="gradient"','nex-op-wizard-ai-progress','nex-op-product-evolution-fill','nex-op-upload-active nex-op-document-ring','nex-op-wizard-upload-hover','isDragActive ? "nex-op-check-active nex-op-status-action-shadow" : "nex-op-status-accent nex-op-status-action-shadow"','nex-op-neg-field-focus'])assert.ok(s.includes(x),x);
 assert.equal((s.match(/animate-ping/g)||[]).length,2);assert.equal((s.match(/nex-op-wizard-ai-pulse/g)||[]).length,2);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits wizard AI decoration, native choice, selection, and field focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-wizard-ai-progress','.nex-op-wizard-ai-pulse','.nex-op-wizard-ai-shadow','.nex-op-wizard-neutral-shadow','.nex-op-wizard-upload-hover:hover','.nex-op-wizard-choice','.nex-op-upload-active','.nex-op-neg-field-focus:focus','.nex-op-status-accent'])assert.ok(markup.includes(key),key);
});
