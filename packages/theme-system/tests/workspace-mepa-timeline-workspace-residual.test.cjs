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
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineTab.tsx": {
    "sha256": "46d481e94452320f3b5ba83191f78362fe92649cb9bbb4f6d191c88a5a638ec4",
    "changes": [
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"space-y-4 rounded-[28px] border border-white/70 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"space-y-4 rounded-[28px] border p-6 shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"h-24 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-900\"",
        "after": "\"h-24 animate-pulse rounded-3xl nex-op-skeleton\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-900\"",
        "after": "\"h-24 animate-pulse rounded-2xl nex-op-skeleton\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"h-[420px] animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-900\"",
        "after": "\"h-[420px] animate-pulse rounded-3xl nex-op-skeleton\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm dark:border-rose-900/70 dark:bg-rose-950/25 dark:text-rose-100\"",
        "after": "\"rounded-[28px] border p-6 shadow-sm nex-op-status-danger\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm opacity-80\"",
        "after": "\"mt-1 text-sm\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs opacity-60\"",
        "after": "\"mt-2 text-xs\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"relative overflow-hidden rounded-[26px] border border-slate-200 bg-slate-950 px-5 py-5 text-white shadow-xl shadow-slate-950/10 dark:border-neutral-800 sm:px-6\"",
        "after": "\"relative overflow-hidden rounded-[26px] border px-5 py-5 shadow-xl sm:px-6 nex-op-border nex-op-panel-surface nex-op-text nex-op-wizard-neutral-shadow\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-sky-500/25 blur-3xl\"",
        "after": "\"pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full blur-3xl nex-op-panel-subtle\""
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute bottom-[-120px] left-[30%] h-64 w-64 rounded-full bg-violet-500/20 blur-3xl\"",
        "after": "\"pointer-events-none absolute bottom-[-120px] left-[30%] h-64 w-64 rounded-full blur-3xl nex-op-panel-subtle\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/80 backdrop-blur\"",
        "after": "\"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] backdrop-blur nex-op-status-neutral\""
      },
      {
        "i": 55,
        "kind": "StringLiteral",
        "before": "\"border-amber-300/30 bg-amber-400/15 text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"border-emerald-300/20 bg-emerald-400/15 text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-3xl text-sm leading-6 text-slate-300\"",
        "after": "\"mt-2 max-w-3xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-[11px] text-slate-400\"",
        "after": "\"mt-3 text-[11px] nex-op-secondary\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"border-white/20 bg-white/10 text-white hover:bg-white/15\"",
        "after": "\"nex-op-timeline-refresh\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-100\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 89,
        "kind": "StringLiteral",
        "before": "\"bg-rose-100 dark:bg-rose-900/40\"",
        "after": "\"nex-op-panel-danger-bg\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 dark:bg-amber-900/40\"",
        "after": "\"nex-op-panel-warning-bg\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 opacity-80\"",
        "after": "\"mt-1 text-xs leading-5\""
      },
      {
        "i": 99,
        "kind": "StringLiteral",
        "before": "\"mt-1.5 line-clamp-2 text-[10px] opacity-60\"",
        "after": "\"mt-1.5 line-clamp-2 text-[10px]\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"from-rose-500 to-orange-400 text-white\"",
        "after": "\"nex-op-product-danger-fill\""
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"from-sky-500 to-cyan-400 text-white\"",
        "after": "\"nex-op-product-info-fill\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"from-violet-500 to-fuchsia-400 text-white\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"from-amber-400 to-orange-400 text-amber-950\"",
        "after": "\"nex-op-product-warning-fill\""
      },
      {
        "i": 125,
        "kind": "StringLiteral",
        "before": "\"group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"group relative overflow-hidden rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 126,
        "kind": "TemplateHead",
        "before": "`absolute right-[-20px] top-[-22px] h-24 w-24 rounded-full bg-gradient-to-br opacity-10 blur-xl ${",
        "after": "`absolute right-[-20px] top-[-22px] h-24 w-24 rounded-full opacity-10 blur-xl ${"
      },
      {
        "i": 129,
        "kind": "TemplateHead",
        "before": "`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br shadow-lg ${",
        "after": "`grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-lg ${"
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 137,
        "kind": "TemplateTail",
        "before": "} font-bold tracking-tight text-slate-950 dark:text-white`",
        "after": "} font-bold tracking-tight nex-op-text`"
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"mt-1 truncate text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 truncate text-[11px] nex-op-secondary\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border p-2 shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"grid min-w-0 grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-neutral-900 max-w-120\"",
        "after": "\"grid min-w-0 grid-cols-3 gap-1 rounded-xl p-1 max-w-120 nex-op-panel-subtle\""
      },
      {
        "i": 149,
        "kind": "TemplateHead",
        "before": "`inline-flex min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${",
        "after": "`inline-flex min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 nex-op-analytics-focus ${"
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"bg-white text-slate-950 shadow-sm dark:bg-neutral-800 dark:text-white\"",
        "after": "\"shadow-sm nex-op-panel-selected\""
      },
      {
        "i": 151,
        "kind": "StringLiteral",
        "before": "\"text-slate-500 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white\"",
        "after": "\"nex-op-secondary nex-op-hover-text\""
      },
      {
        "i": 157,
        "kind": "StringLiteral",
        "before": "\"block text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"block text-[9px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 158,
        "kind": "StringLiteral",
        "before": "\"block max-w-[150px] truncate text-[11px] font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"block max-w-[150px] truncate text-[11px] font-bold nex-op-text\""
      },
      {
        "i": 161,
        "kind": "TemplateHead",
        "before": "`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${",
        "after": "`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 nex-op-analytics-focus ${"
      },
      {
        "i": 163,
        "kind": "StringLiteral",
        "before": "\"border-sky-200 bg-sky-50 text-sky-800 shadow-sm dark:border-sky-800 dark:bg-sky-950/35 dark:text-sky-200\"",
        "after": "\"shadow-sm nex-op-status-accent\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-text nex-op-hover nex-op-profile-border-hover\""
      },
      {
        "i": 168,
        "kind": "StringLiteral",
        "before": "\"grid h-5 min-w-5 place-items-center rounded-full bg-sky-600 px-1 text-[9px] text-white\"",
        "after": "\"grid h-5 min-w-5 place-items-center rounded-full px-1 text-[9px] nex-op-check-active\""
      },
      {
        "i": 176,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-[24px] border p-4 shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white\"",
        "after": "\"flex items-center gap-2 text-sm font-bold nex-op-text\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"text-violet-500\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 180,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 181,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 dark:bg-violet-950/35 dark:text-violet-300\"",
        "after": "\"rounded-full px-2.5 py-1 text-[10px] font-bold nex-op-status-neutral\""
      },
      {
        "i": 182,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"",
        "after": "\"mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-thin nex-op-timeline-scroll\""
      },
      {
        "i": 184,
        "kind": "TemplateHead",
        "before": "`flex w-[230px] shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${",
        "after": "`flex w-[230px] shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 nex-op-analytics-focus ${"
      },
      {
        "i": 187,
        "kind": "StringLiteral",
        "before": "\"ring-2 ring-slate-950/15 dark:ring-white/20\"",
        "after": "\"ring-2 nex-op-document-ring\""
      },
      {
        "i": 196,
        "kind": "StringLiteral",
        "before": "\"mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 block truncate text-[10px] nex-op-secondary\""
      },
      {
        "i": 197,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 block truncate text-[10px] font-semibold text-slate-400\"",
        "after": "\"mt-0.5 block truncate text-[10px] font-semibold nex-op-secondary\""
      },
      {
        "i": 200,
        "kind": "StringLiteral",
        "before": "\"overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"",
        "after": "\"overflow-x-auto pb-2 scrollbar-thin nex-op-timeline-scroll\""
      },
      {
        "i": 202,
        "kind": "StringLiteral",
        "before": "\"w-[280px] rounded-[22px] border border-slate-200 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-900/55\"",
        "after": "\"w-[280px] rounded-[22px] border p-3 nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 204,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 205,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-sm font-bold text-slate-950 dark:text-white\"",
        "after": "\"mt-0.5 text-sm font-bold nex-op-text\""
      },
      {
        "i": 206,
        "kind": "StringLiteral",
        "before": "\"grid h-7 min-w-7 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-slate-500 shadow-sm dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"grid h-7 min-w-7 place-items-center rounded-full px-1 text-[10px] font-bold shadow-sm nex-op-panel-surface nex-op-secondary\""
      },
      {
        "i": 209,
        "kind": "TemplateHead",
        "before": "`group flex w-full items-start gap-3 rounded-2xl border bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-neutral-950 ${",
        "after": "`group flex w-full items-start gap-3 rounded-2xl border p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 nex-op-panel-surface nex-op-analytics-focus ${"
      },
      {
        "i": 211,
        "kind": "StringLiteral",
        "before": "\"ring-2 ring-slate-950/15 dark:ring-white/20\"",
        "after": "\"ring-2 nex-op-document-ring\""
      },
      {
        "i": 217,
        "kind": "TemplateHead",
        "before": "`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-neutral-950 ${",
        "after": "`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 nex-op-neg-timeline-border ${"
      },
      {
        "i": 220,
        "kind": "StringLiteral",
        "before": "\"block line-clamp-2 text-xs font-bold text-slate-900 dark:text-white\"",
        "after": "\"block line-clamp-2 text-xs font-bold nex-op-text\""
      },
      {
        "i": 221,
        "kind": "StringLiteral",
        "before": "\"mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 block truncate text-[10px] nex-op-secondary\""
      },
      {
        "i": 225,
        "kind": "StringLiteral",
        "before": "\"mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-neutral-700\"",
        "after": "\"mt-1 shrink-0 transition group-hover:translate-x-0.5 nex-op-secondary nex-op-portfolio-arrow-hover\""
      },
      {
        "i": 228,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"overflow-hidden rounded-[22px] border shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 229,
        "kind": "StringLiteral",
        "before": "\"flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/60\"",
        "after": "\"flex items-center justify-between gap-3 border-b px-4 py-3 nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 230,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-950 dark:text-white\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 231,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-[10px] nex-op-secondary\""
      },
      {
        "i": 232,
        "kind": "StringLiteral",
        "before": "\"grid h-8 min-w-8 place-items-center rounded-full bg-white px-1 text-xs font-bold text-slate-500 shadow-sm dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"grid h-8 min-w-8 place-items-center rounded-full px-1 text-xs font-bold shadow-sm nex-op-panel-surface nex-op-secondary\""
      },
      {
        "i": 233,
        "kind": "StringLiteral",
        "before": "\"divide-y divide-slate-100 dark:divide-neutral-800\"",
        "after": "\"divide-y nex-op-workplane-divider\""
      },
      {
        "i": 235,
        "kind": "TemplateHead",
        "before": "`grid w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:hover:bg-neutral-900 sm:grid-cols-[auto_minmax(0,1fr)_180px_150px] sm:items-center ${",
        "after": "`grid w-full gap-3 px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset sm:grid-cols-[auto_minmax(0,1fr)_180px_150px] sm:items-center nex-op-hover nex-op-analytics-focus ${"
      },
      {
        "i": 236,
        "kind": "StringLiteral",
        "before": "\"bg-sky-50/70 dark:bg-sky-950/20\"",
        "after": "\"nex-op-timeline-row-selected\""
      },
      {
        "i": 242,
        "kind": "TemplateHead",
        "before": "`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-neutral-950 ${",
        "after": "`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 nex-op-neg-timeline-border ${"
      },
      {
        "i": 245,
        "kind": "StringLiteral",
        "before": "\"block truncate text-xs font-bold text-slate-950 dark:text-white\"",
        "after": "\"block truncate text-xs font-bold nex-op-text\""
      },
      {
        "i": 246,
        "kind": "StringLiteral",
        "before": "\"mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 block truncate text-[10px] nex-op-secondary\""
      },
      {
        "i": 247,
        "kind": "StringLiteral",
        "before": "\"truncate text-[11px] font-semibold text-slate-600 dark:text-neutral-300\"",
        "after": "\"truncate text-[11px] font-semibold nex-op-secondary\""
      },
      {
        "i": 254,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-slate-400 dark:text-neutral-600\"",
        "after": "\"mt-0.5 nex-op-secondary\""
      },
      {
        "i": 256,
        "kind": "StringLiteral",
        "before": "\"text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500\"",
        "after": "\"text-[9px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 257,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 break-words text-[11px] font-semibold leading-5 text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-0.5 break-words text-[11px] font-semibold leading-5 nex-op-text\""
      },
      {
        "i": 258,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center dark:border-neutral-700 dark:bg-neutral-900/40\"",
        "after": "\"rounded-[24px] border border-dashed p-6 text-center nex-op-field-border nex-op-panel-subtle\""
      },
      {
        "i": 259,
        "kind": "StringLiteral",
        "before": "\"mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-200 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400\"",
        "after": "\"mx-auto grid h-12 w-12 place-items-center rounded-2xl nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 260,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-sm font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-3 text-sm font-bold nex-op-text\""
      },
      {
        "i": 261,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 262,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950 lg:sticky lg:top-4\"",
        "after": "\"overflow-hidden rounded-[24px] border shadow-sm lg:sticky lg:top-4 nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 263,
        "kind": "TemplateHead",
        "before": "`relative overflow-hidden bg-gradient-to-br ${",
        "after": "`relative overflow-hidden nex-op-panel-subtle ${"
      },
      {
        "i": 264,
        "kind": "TemplateTail",
        "before": "} px-5 py-5 text-white`",
        "after": "} px-5 py-5 nex-op-text`"
      },
      {
        "i": 265,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-white/15 blur-2xl\"",
        "after": "\"pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-2xl nex-op-panel-subtle\""
      },
      {
        "i": 267,
        "kind": "StringLiteral",
        "before": "\"relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 text-xl shadow-lg backdrop-blur\"",
        "after": "\"relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border text-xl shadow-lg backdrop-blur nex-op-border nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 269,
        "kind": "TemplateHead",
        "before": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white ${",
        "after": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 nex-op-neg-timeline-border ${"
      },
      {
        "i": 272,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white\"",
        "after": "\"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 nex-op-border nex-op-panel-surface nex-op-text nex-op-hover nex-op-analytics-focus\""
      },
      {
        "i": 274,
        "kind": "StringLiteral",
        "before": "\"relative mt-1 text-xs text-white/75\"",
        "after": "\"relative mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 276,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]\"",
        "after": "\"rounded-full border px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-status-neutral\""
      },
      {
        "i": 277,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]\"",
        "after": "\"rounded-full border px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-status-neutral\""
      },
      {
        "i": 280,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]\"",
        "after": "\"rounded-full border px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-status-neutral\""
      },
      {
        "i": 281,
        "kind": "StringLiteral",
        "before": "\"max-h-[calc(100vh-210px)] overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"",
        "after": "\"max-h-[calc(100vh-210px)] overflow-y-auto p-4 scrollbar-thin nex-op-timeline-scroll\""
      },
      {
        "i": 284,
        "kind": "StringLiteral",
        "before": "\"mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"mb-3 rounded-xl border p-3 text-xs nex-op-status-warning\""
      },
      {
        "i": 290,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-secondary\""
      },
      {
        "i": 291,
        "kind": "StringLiteral",
        "before": "\"mt-4 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-4 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 292,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900/60 dark:bg-sky-950/20\"",
        "after": "\"mt-4 rounded-2xl border p-3 nex-op-panel-info-bg nex-op-panel-info-border\""
      },
      {
        "i": 294,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-info\""
      },
      {
        "i": 295,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] leading-5 text-sky-900/75 dark:text-sky-100/70\"",
        "after": "\"mt-1 text-[11px] leading-5 nex-op-text\""
      },
      {
        "i": 306,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100\"",
        "after": "\"mt-3 rounded-xl border p-3 text-xs nex-op-status-info\""
      },
      {
        "i": 307,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20\"",
        "after": "\"mt-4 rounded-2xl border px-3 py-2.5 nex-op-panel-success-bg nex-op-panel-success-border\""
      },
      {
        "i": 308,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-panel-success-text\""
      },
      {
        "i": 312,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] leading-5 text-emerald-900/70 dark:text-emerald-100/65\"",
        "after": "\"mt-1 text-[11px] leading-5 nex-op-text\""
      },
      {
        "i": 313,
        "kind": "StringLiteral",
        "before": "\"mt-4 divide-y divide-slate-100 border-y border-slate-100 dark:divide-neutral-800 dark:border-neutral-800\"",
        "after": "\"mt-4 divide-y border-y nex-op-workplane-divider nex-op-border\""
      },
      {
        "i": 347,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 349,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full px-2 py-1 text-[10px] font-semibold nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 351,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 354,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-[10px] font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-sky-800 dark:hover:bg-sky-950/25 dark:hover:text-sky-300\"",
        "after": "\"flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 nex-op-border nex-op-secondary nex-op-timeline-evidence-hover nex-op-focus\""
      },
      {
        "i": 357,
        "kind": "StringLiteral",
        "before": "\"shrink-0 text-slate-400\"",
        "after": "\"shrink-0 nex-op-secondary\""
      },
      {
        "i": 358,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-neutral-900\"",
        "after": "\"mt-4 rounded-2xl p-3 nex-op-panel-subtle\""
      },
      {
        "i": 359,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 360,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[10px] leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-[10px] leading-5 nex-op-secondary\""
      },
      {
        "i": 362,
        "kind": "StringLiteral",
        "before": "\"mt-4 break-all text-[9px] leading-4 text-slate-300 dark:text-neutral-700\"",
        "after": "\"mt-4 break-all text-[9px] leading-4 nex-op-secondary\""
      },
      {
        "i": 365,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"flex items-center gap-3 rounded-2xl border px-4 py-3 nex-op-status-warning\""
      },
      {
        "i": 380,
        "kind": "StringLiteral",
        "before": "\"border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 381,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 390,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 sm:p-5\"",
        "after": "\"rounded-[24px] border p-4 shadow-sm sm:p-5 nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 392,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-950 dark:text-white\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 393,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 394,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full px-2.5 py-1 text-[10px] font-bold nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 399,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-200 bg-white py-12 shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-[24px] border py-12 shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 402,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20\"",
        "after": "\"rounded-2xl border p-4 nex-op-panel-warning-bg nex-op-panel-warning-border\""
      },
      {
        "i": 403,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-amber-900 dark:text-amber-100\"",
        "after": "\"text-sm font-bold nex-op-warning\""
      },
      {
        "i": 404,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-amber-800 dark:text-amber-200\"",
        "after": "\"mt-1 text-xs nex-op-warning\""
      },
      {
        "i": 407,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2 text-left text-xs text-amber-900 hover:bg-white dark:border-amber-900/60 dark:bg-neutral-900 dark:text-amber-100\"",
        "after": "\"flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs nex-op-timeline-review-candidate nex-op-focus\""
      },
      {
        "i": 412,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-2xl border p-4 nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 415,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-200 p-3 text-xs dark:border-neutral-800\"",
        "after": "\"rounded-xl border p-3 text-xs nex-op-border\""
      },
      {
        "i": 427,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-slate-500\"",
        "after": "\"mt-1 nex-op-secondary\""
      },
      {
        "i": 439,
        "kind": "StringLiteral",
        "before": "\"text-rose-500\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 444,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 445,
        "kind": "StringLiteral",
        "before": "\"text-slate-900 dark:text-white\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 446,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200\"",
        "after": "\"rounded-xl border px-3 py-2 text-xs leading-5 nex-op-status-warning\""
      }
    ],
    "spans": [
      [
        "\"nex-op-status-info\" \n                : \"nex-op-status-warning\"",
        "\"nex-op-status-info\"\n                : \"nex-op-status-warning\""
      ],
      [
        "className={`relative overflow-hidden nex-op-panel-subtle ${appearance.gradient} px-5 py-5 nex-op-text`}",
        "className=\"relative overflow-hidden px-5 py-5 nex-op-panel-subtle nex-op-text\""
      ],
      [
        "className=\"pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-2xl nex-op-panel-subtle\"",
        "className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-2xl bg-gradient-to-br opacity-10 ${appearance.gradient}`}"
      ],
      [
        "className=\"relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border text-xl shadow-lg backdrop-blur nex-op-border nex-op-panel-surface nex-op-text\"",
        "className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border text-xl shadow-lg backdrop-blur nex-op-border ${appearance.node}`}"
      ]
    ]
  }
};
function restoreAppearanceStatus(s){const after="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"nex-op-status-ring-warning\",\n            dot: \"nex-op-status-bar-warning\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"nex-op-status-ring-danger\",\n            dot: \"nex-op-status-bar-danger\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-success\",\n            dot: \"nex-op-status-bar-success\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"nex-op-timeline-status-ring-neutral\",\n        dot: \"nex-op-status-bar-success\",\n        label: \"Corrente\",\n    };\n}\n\n",before="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-600\",\n            dot: \"bg-slate-400\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"ring-amber-300 dark:ring-amber-700\",\n            dot: \"bg-amber-500\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"ring-violet-300 dark:ring-violet-700\",\n            dot: \"bg-violet-500\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-700\",\n            dot: \"bg-slate-400\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"ring-rose-300 dark:ring-rose-800\",\n            dot: \"bg-rose-500\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"ring-emerald-300 dark:ring-emerald-700\",\n            dot: \"bg-emerald-500\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"ring-cyan-300 dark:ring-cyan-800\",\n            dot: \"bg-cyan-500\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"ring-white/80 dark:ring-neutral-700\",\n        dot: \"bg-emerald-500\",\n        label: \"Corrente\",\n    };\n}\n\n";assert.equal(s.split(after).length-1,1);return s.replace(after,before);}
function restoreTimelineLegend(s){for(const [after,before] of [["\"h-2 w-2 rounded-full nex-op-status-bar-success\"", "\"h-2 w-2 rounded-full bg-emerald-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-warning\"", "\"h-2 w-2 rounded-full bg-amber-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-info\"", "\"h-2 w-2 rounded-full bg-violet-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-neutral\"", "\"h-2 w-2 rounded-full bg-slate-400\""]]){assert.equal(s.split(after).length-1,1);s=s.replace(after,before);}return s;}
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.appearance.tsx": "0b863f33a017401008f21a40356063283fe73211117201c3b1467622a748eee1",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/UnifiedTimelineRail.tsx": "14e3c8138d9582f97f1d7adfea11c78c128e2ae90a699cdf3eb91d8c0bfd473a",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineAppearancePanel.tsx": "703534edb3dd8057a23704250313349ff831536fab35333564bfbbc76c42d7bf"
};

const [timeline]=Object.keys(contracts);
function verifiedFingerprint(s){const c=contracts[timeline];s=s.replace(/\r\n/g,'\n');for(const [intermediate,after] of c.spans){assert.equal(s.split(after).length-1,1,after);s=s.replace(after,intermediate);}return fingerprint(timeline,s,c.changes,'after');}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA timeline workspace ${mode}/${accent}: chrome, review, summary, focus and selection contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});const get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover','accent-soft','info-soft','warning-soft','success-soft','danger-soft']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));}
 for(const role of ['info','success','warning','danger','neutral','accent']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 for(const role of ['info','warning','danger']){const r=styles['.nex-op-product-'+role+'-fill'];pair(resolve(r.color),resolve(r.backgroundColor));pair(resolve(r.backgroundColor),get('surface'),3);}
 for(const bg of ['surface','surface-subtle','accent-soft','hover'])pair(get('focus-ring'),get(bg),3);
 pair(get('border-strong'),get('surface'),3);pair(get('accent'),get('surface'),3);
 assert.equal(resolve(styles['.nex-op-analytics-focus:focus-visible']['--tw-ring-color']),get('focus-ring'));
 assert.equal(resolve(styles['.nex-op-document-ring']['--tw-ring-color']),get('accent'));
 const row=styles['.nex-op-timeline-row-selected.nex-op-timeline-row-selected'];assert.equal(resolve(row.backgroundColor),get('accent-soft'));
 const refresh=operationalSharedStyles['.nex-fd-button.nex-op-timeline-refresh:enabled'];pair(resolve(refresh.color),resolve(refresh.backgroundColor));pair(resolve(refresh.borderColor),resolve(refresh.backgroundColor),3);
 const refreshHover=operationalSharedStyles['.nex-fd-button.nex-op-timeline-refresh:enabled:hover'];pair(resolve(refreshHover.color),resolve(refreshHover.backgroundColor));
 const evidence=styles['.nex-op-timeline-evidence-hover:enabled:hover'];pair(resolve(evidence.color),resolve(evidence.backgroundColor));pair(resolve(evidence.borderColor),get('surface'),3);
 const review=styles['.nex-op-timeline-review-candidate'];pair(resolve(review.color),resolve(review.backgroundColor));pair(resolve(review.color),get('warning-soft'));
 const reviewSelected=styles[".nex-op-timeline-review-candidate[aria-pressed='true'], .nex-op-timeline-review-candidate[aria-pressed='true']:enabled:hover"];pair(resolve(reviewSelected.color),resolve(reviewSelected.backgroundColor));pair(resolve(reviewSelected.borderColor),get('warning-soft'),3);
 // Content palette combinations are deliberately not certified by these semantic token checks.
});
test('MEPA timeline workspace retains exact non-presentation source, approved literals, structural utilities and protected marker sources',()=>{
 const c=contracts[timeline],s=read(timeline);assert.equal(c.changes.length,134);assert.equal(c.spans.length,4);assert.equal(verifiedFingerprint(s),c.sha256);assert.equal(verifiedFingerprint(s.replace(/\n/g,'\r\n')),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|shadow|from|via|to|divide|scrollbar-thumb)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|fuchsia|sky|rose|orange|cyan|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 // P02.3e.3c.3c.3: retain the original protected rail hash via exact approved literal reversal.
 for(const [file,expected] of Object.entries(protectedFiles)){
  let body=read(file);
  if(file.endsWith("/timeline.appearance.tsx"))body=restoreAppearanceStatus(body);
  if(file.endsWith('/UnifiedTimelineRail.tsx')){
   body=restoreTimelineLegend(body);
   const edits=[{"i":35,"kind":"TemplateHead","before":"`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-900 ${","after":"`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 nex-op-neg-timeline-border ${"},{"i":47,"kind":"TemplateTail","before":"} bg-white/70 dark:bg-neutral-950/50`","after":"} nex-op-panel-surface`"},{"i":48,"kind":"StringLiteral","before":"\"inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-bold text-slate-500 dark:bg-neutral-950/50 dark:text-neutral-400\"","after":"\"inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold nex-op-panel-surface nex-op-secondary\""},{"i":50,"kind":"StringLiteral","before":"\"mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-neutral-400\"","after":"\"mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] nex-op-secondary\""},{"i":57,"kind":"TemplateHead","before":"`grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white/70 text-slate-500 shadow-sm transition hover:-translate-y-px hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 dark:bg-neutral-950/50 dark:text-neutral-400 dark:hover:text-white ${","after":"`grid h-9 w-9 shrink-0 place-items-center rounded-xl border shadow-sm transition hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 nex-op-panel-surface nex-op-secondary nex-op-hover-text nex-op-analytics-focus-offset ${"},{"i":61,"kind":"StringLiteral","before":"\"mt-3 line-clamp-2 border-t border-black/5 pt-2 text-xs leading-5 text-slate-500 dark:border-white/10 dark:text-neutral-400\"","after":"\"mt-3 line-clamp-2 border-t pt-2 text-xs leading-5 nex-op-border nex-op-secondary\""},{"i":75,"kind":"TemplateHead","before":"`rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center dark:border-neutral-700 dark:bg-neutral-900/40 ${","after":"`rounded-2xl border border-dashed px-5 py-8 text-center nex-op-field-border nex-op-panel-subtle ${"},{"i":77,"kind":"StringLiteral","before":"\"mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-200 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400\"","after":"\"mx-auto grid h-11 w-11 place-items-center rounded-2xl nex-op-status-neutral\""},{"i":79,"kind":"StringLiteral","before":"\"mt-3 text-sm font-semibold text-slate-700 dark:text-neutral-200\"","after":"\"mt-3 text-sm font-semibold nex-op-text\""},{"i":80,"kind":"StringLiteral","before":"\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"","after":"\"mt-1 text-xs nex-op-secondary\""},{"i":81,"kind":"StringLiteral","before":"\"relative mt-3 overflow-hidden rounded-[22px] border border-slate-200 bg-[radial-gradient(circle_at_1px_1px,rgba(148,163,184,0.22)_1px,transparent_0)] bg-[length:20px_20px] dark:border-neutral-800 dark:bg-[radial-gradient(circle_at_1px_1px,rgba(82,82,91,0.35)_1px,transparent_0)]\"","after":"\"relative mt-3 overflow-hidden rounded-[22px] border bg-[length:20px_20px] nex-op-border nex-op-panel-surface nex-op-timeline-grid\""},{"i":82,"kind":"StringLiteral","before":"\"pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white via-white/80 to-transparent dark:from-neutral-950 dark:via-neutral-950/75\"","after":"\"pointer-events-none absolute inset-x-0 top-0 h-20 nex-op-timeline-grid-fade\""},{"i":83,"kind":"StringLiteral","before":"\"overflow-x-auto overscroll-x-contain px-3 pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"","after":"\"overflow-x-auto overscroll-x-contain px-3 pb-2 pt-1 scrollbar-thin nex-op-timeline-scroll\""},{"i":87,"kind":"StringLiteral","before":"\"absolute bottom-7 top-3 w-px bg-slate-200/70 dark:bg-neutral-800/80\"","after":"\"absolute bottom-7 top-3 w-px nex-op-timeline-grid-line\""},{"i":91,"kind":"StringLiteral","before":"\"text-slate-700 dark:text-neutral-300\"","after":"\"nex-op-text\""},{"i":92,"kind":"StringLiteral","before":"\"text-slate-400 dark:text-neutral-600\"","after":"\"nex-op-secondary\""},{"i":95,"kind":"StringLiteral","before":"\"absolute left-0 right-0 h-1 rounded-full bg-slate-200 shadow-inner dark:bg-neutral-800\"","after":"\"absolute left-0 right-0 h-1 rounded-full shadow-inner nex-op-timeline-axis-track\""},{"i":97,"kind":"StringLiteral","before":"\"absolute left-0 h-1 rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-fuchsia-500 shadow-[0_0_18px_rgba(14,165,233,0.35)]\"","after":"\"absolute left-0 h-1 rounded-full nex-op-timeline-axis-progress\""},{"i":102,"kind":"StringLiteral","before":"\"absolute bottom-7 top-4 z-10 w-px bg-rose-500/60\"","after":"\"absolute bottom-7 top-4 z-10 w-px nex-op-timeline-today-line\""},{"i":105,"kind":"StringLiteral","before":"\"absolute -left-5 -top-2 inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-white shadow-lg shadow-rose-500/20\"","after":"\"absolute -left-5 -top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] shadow-lg nex-op-check-active nex-op-status-action-shadow\""},{"i":111,"kind":"TemplateHead","before":"`group absolute flex h-7 min-w-7 items-center overflow-hidden rounded-full border bg-white/90 pr-2 text-left shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:bg-neutral-900/90 dark:focus-visible:ring-offset-neutral-950 ${","after":"`group absolute flex h-7 min-w-7 items-center overflow-hidden rounded-full border pr-2 text-left shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 nex-op-panel-surface nex-op-analytics-focus-offset ${"},{"i":114,"kind":"StringLiteral","before":"\"ring-2 ring-slate-950/15 dark:ring-white/20\"","after":"\"ring-2 nex-op-document-ring\""},{"i":135,"kind":"TemplateHead","before":"`absolute z-20 grid -translate-x-1/2 place-items-center rounded-2xl border-4 border-white shadow-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:border-neutral-950 dark:focus-visible:ring-offset-neutral-950 ${","after":"`absolute z-20 grid -translate-x-1/2 place-items-center rounded-2xl border-4 shadow-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 nex-op-neg-timeline-border nex-op-analytics-focus-offset ${"},{"i":148,"kind":"TemplateHead","before":"`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-950 ${","after":"`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 nex-op-neg-timeline-border ${"},{"i":151,"kind":"TemplateHead","before":"`absolute -translate-x-1/2 text-center focus-visible:outline-none ${","after":"`absolute -translate-x-1/2 text-center focus-visible:outline-none nex-op-focus ${"},{"i":159,"kind":"StringLiteral","before":"\"text-slate-500 dark:text-neutral-400\"","after":"\"nex-op-secondary\""},{"i":162,"kind":"StringLiteral","before":"\"mt-0.5 block truncate text-[9px] text-slate-400 dark:text-neutral-600\"","after":"\"mt-0.5 block truncate text-[9px] nex-op-secondary\""},{"i":164,"kind":"StringLiteral","before":"\"absolute bottom-7 left-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600\"","after":"\"absolute bottom-7 left-0 text-[9px] font-semibold nex-op-secondary\""},{"i":167,"kind":"StringLiteral","before":"\"absolute bottom-7 right-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600\"","after":"\"absolute bottom-7 right-0 text-[9px] font-semibold nex-op-secondary\""},{"i":170,"kind":"StringLiteral","before":"\"mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 dark:text-neutral-400\"","after":"\"mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] nex-op-secondary\""}];
   const nodes=literals(file,body);
   for(const c of [...edits].reverse()){const n=nodes[c.i];assert.equal(n.kind,c.kind);assert.equal(n.raw,c.after);body=body.slice(0,n.start)+c.before+body.slice(n.end);}
  }
  assert.equal(hash(body),expected,file);
 }
});
test('MEPA timeline workspace fingerprint rejects authorization, review, planning, mutation, selection, evidence and geometry edits',()=>{
 const s=read(timeline),c=contracts[timeline];for(const [from,to] of [
 ['canManageTimeline && !interactionLocked','canManageTimeline || !interactionLocked'],['timeline?.manualOverlay?.writable !== false','timeline?.manualOverlay?.writable === false'],['if (reviewSubmittingRef.current || !onSubmitTemporalReviews) return;','if (reviewSubmittingRef.current && !onSubmitTemporalReviews) return;'],['await onSubmitTemporalReviews(input)','await onSubmitTemporalReviews({})'],['timeline.planningAvailable === true && !officialBlocked','timeline.planningAvailable === true || !officialBlocked'],['await onSubmitTemporalPlan(input)','await onSubmitTemporalPlan({})'],['onUpdateManualTimelineEvent?.({','onCreateManualTimelineEvent?.({'],['onDeleteManualTimelineEvent?.({','onUpdateManualTimelineEvent?.({'],['onCreateManualTimelineEvent?.(input)','onCreateManualTimelineEvent?.({})'],['disabled={!sourceChunkId(source)}','disabled={false}'],['onClick={() => openSource(source)}','onClick={() => {}}'],['onUpdate={appearanceStore.updatePreference}','onUpdate={() => {}}'],['onReset={appearanceStore.resetPreference}','onReset={() => {}}'],['selectedEventId === event.eventId','selectedEventId !== event.eventId'],['xl:grid-cols-[minmax(0,1fr)_360px]','xl:grid-cols-[minmax(0,1fr)_300px]'],['${appearance.gradient}','${appearance.node}'],['${appearance.node}`}','${appearance.gradient}`}'],['aria-pressed={selected}','aria-pressed={false}']]){
  const changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=verifiedFingerprint(changed)}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,from);
 }
});
test('MEPA timeline workspace retains official and internal date governance, review access, marker customization and explicit semantic chrome',()=>{
 const s=read(timeline);for(const x of ['const canWriteManual = canManageTimeline && !interactionLocked && timeline?.manualOverlay?.writable !== false','filterTimelineEvents(officialBlocked ? operationalEvents : timeline.currentEvents, filter)','timeline.planningAvailable === true && !officialBlocked','const reviewAccessParams = { timeline, locked: interactionLocked','await onSubmitTemporalReviews(input)','buildTimelinePlanSubmission(timeline,selectedEvent,plan)','onUpdate={appearanceStore.updatePreference}','onReset={appearanceStore.resetPreference}','${appearance.gradient}','${appearance.node}','${appearance.border}','${appearance.soft}','${appearance.strongText}','${status.dot}','disabled={!sourceChunkId(source)}','onClick={() => openSource(source)}','nex-op-timeline-row-selected','nex-op-timeline-review-candidate','nex-op-timeline-refresh','nex-op-document-ring','divide-y nex-op-workplane-divider','focus-visible:ring-inset','panelPresentation="adaptive"'])assert.ok(s.includes(x),x);
 assert.match(s,/icon: <FiClockIcon \/>,\s*classes: "nex-op-status-neutral"/);assert.match(s,/icon: <FiAlertTriangleIcon \/>,\s*classes: "nex-op-product-warning-fill"/);assert.match(s,/reviewFeedbackVisible\.success \? "nex-op-status-info"/);
 const c=contracts[timeline];assert.ok(c.changes.some(x=>x.kind==='TemplateHead'));assert.ok(c.spans.some(x=>x[1].includes('opacity-10 ${appearance.gradient}')));
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits timeline refresh, evidence, selection and review chrome independently of marker content',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-fd-button.nex-op-timeline-refresh:enabled','.nex-op-timeline-row-selected','.nex-op-timeline-evidence-hover:enabled:hover','.nex-op-timeline-review-candidate[aria-pressed=','.nex-op-analytics-focus:focus-visible','.nex-op-workplane-divider','.nex-op-timeline-scroll'])assert.ok(markup.includes(key),key);
});
