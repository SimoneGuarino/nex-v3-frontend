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
  "apps/nex-legacy/src/layouts/mepaTools/features/dossier/DossierTab.tsx": {
    "sha256": "66885970977367a8373c8880ebbadb90a6d149a832a64783c3bedc8c388879b8",
    "changes": [
      {
        "i": 54,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"mb-3 text-sm font-bold uppercase tracking-[0.14em] text-slate-400\"",
        "after": "\"mb-3 text-sm font-bold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"text-amber-500\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 103,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mb-2 text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"space-y-1.5 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"space-y-1.5 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 126,
        "kind": "StringLiteral",
        "before": "\"bg-blue-500\"",
        "after": "\"nex-op-status-bar-info\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"bg-violet-500\"",
        "after": "\"nex-op-status-bar-neutral\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-status-bar-success\""
      },
      {
        "i": 129,
        "kind": "StringLiteral",
        "before": "\"bg-amber-500\"",
        "after": "\"nex-op-status-bar-warning\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"bg-rose-500\"",
        "after": "\"nex-op-status-bar-danger\""
      },
      {
        "i": 132,
        "kind": "TemplateHead",
        "before": "`rounded-xl border border-slate-100 bg-white dark:border-neutral-800 dark:bg-neutral-950 ${",
        "after": "`rounded-xl border nex-op-border nex-op-panel-surface ${"
      },
      {
        "i": 137,
        "kind": "TemplateHead",
        "before": "`text-xs leading-5 text-slate-700 dark:text-neutral-200 ${",
        "after": "`text-xs leading-5 nex-op-text ${"
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/50\"",
        "after": "\"ring-1 nex-op-status-success\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/50\"",
        "after": "\"ring-1 nex-op-status-warning\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[10px] text-slate-400\"",
        "after": "\"mt-2 text-[10px] nex-op-secondary\""
      },
      {
        "i": 152,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/70 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"overflow-hidden rounded-2xl border nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:hover:bg-neutral-900/70\"",
        "after": "\"flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition nex-op-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset nex-op-interview-focus-ring\""
      },
      {
        "i": 160,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 161,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[10px] text-slate-400 dark:text-neutral-500\"",
        "after": "\"mt-1 text-[10px] nex-op-secondary\""
      },
      {
        "i": 163,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-100 dark:bg-neutral-900 dark:ring-neutral-800\"",
        "after": "\"rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-secondary ring-1 nex-op-status-ring-neutral\""
      },
      {
        "i": 164,
        "kind": "TemplateHead",
        "before": "`h-4 w-4 text-slate-400 transition-transform ${",
        "after": "`h-4 w-4 nex-op-secondary transition-transform ${"
      },
      {
        "i": 169,
        "kind": "StringLiteral",
        "before": "\"border-t border-slate-100 px-3 py-3 dark:border-neutral-800\"",
        "after": "\"border-t nex-op-border px-3 py-3\""
      },
      {
        "i": 175,
        "kind": "StringLiteral",
        "before": "\"mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 transition hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300 dark:hover:text-sky-200\"",
        "after": "\"mt-2 inline-flex items-center gap-1 text-[11px] font-semibold nex-op-accent transition nex-op-hover-text focus-visible:outline-none focus-visible:ring-2 nex-op-interview-focus-ring\""
      },
      {
        "i": 184,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200\"",
        "after": "\"rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-3 text-xs leading-5 nex-op-panel-success-text\""
      },
      {
        "i": 188,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20\"",
        "after": "\"rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 189,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-warning\""
      },
      {
        "i": 190,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1.5 text-xs leading-5 text-amber-900 dark:text-amber-100\"",
        "after": "\"mt-2 space-y-1.5 text-xs leading-5 nex-op-warning\""
      },
      {
        "i": 194,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-red-100 bg-red-50/60 p-3 dark:border-red-900/40 dark:bg-red-950/20\"",
        "after": "\"rounded-2xl border nex-op-panel-danger-border nex-op-panel-danger-bg p-3\""
      },
      {
        "i": 195,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-red-700 dark:text-red-300\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-danger\""
      },
      {
        "i": 196,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1.5 text-xs leading-5 text-red-900 dark:text-red-100\"",
        "after": "\"mt-2 space-y-1.5 text-xs leading-5 nex-op-danger\""
      },
      {
        "i": 221,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 223,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 224,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-100 dark:bg-neutral-900 dark:ring-neutral-800\"",
        "after": "\"rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-secondary ring-1 nex-op-status-ring-neutral\""
      },
      {
        "i": 226,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-white p-3 text-xs dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-3 text-xs\""
      },
      {
        "i": 227,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 229,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 leading-5 nex-op-secondary\""
      },
      {
        "i": 231,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-xs leading-5 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200\"",
        "after": "\"rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-3 text-xs leading-5 nex-op-panel-success-text\""
      },
      {
        "i": 234,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/40 dark:bg-blue-950/20\"",
        "after": "\"rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg p-3\""
      },
      {
        "i": 236,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-blue-600\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-info\""
      },
      {
        "i": 237,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-blue-700 ring-1 ring-blue-100 dark:bg-neutral-950 dark:ring-blue-900/40\"",
        "after": "\"rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-bold nex-op-info ring-1 nex-op-status-ring-info\""
      },
      {
        "i": 239,
        "kind": "StringLiteral",
        "before": "\"mt-2 group rounded-2xl border border-blue-100 bg-white/70 p-3 text-xs dark:border-blue-900/40 dark:bg-neutral-950/70\"",
        "after": "\"mt-2 group rounded-2xl border nex-op-panel-info-border nex-op-panel-surface p-3 text-xs\""
      },
      {
        "i": 240,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer list-none font-bold text-blue-700 outline-none transition hover:text-blue-800 dark:text-blue-200\"",
        "after": "\"cursor-pointer list-none font-bold nex-op-info outline-none transition nex-op-hover-text\""
      },
      {
        "i": 242,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-blue-400 group-open:hidden\"",
        "after": "\"text-[10px] nex-op-info group-open:hidden\""
      },
      {
        "i": 243,
        "kind": "StringLiteral",
        "before": "\"hidden text-[10px] text-blue-400 group-open:inline\"",
        "after": "\"hidden text-[10px] nex-op-info group-open:inline\""
      },
      {
        "i": 245,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-blue-100 bg-white p-3 text-xs dark:border-blue-900/40 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-panel-info-border nex-op-panel-surface p-3 text-xs\""
      },
      {
        "i": 247,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 249,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-blue-100\"",
        "after": "\"rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 nex-op-status-info\""
      },
      {
        "i": 250,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 leading-5 nex-op-secondary\""
      },
      {
        "i": 256,
        "kind": "StringLiteral",
        "before": "\"border-blue-100 bg-blue-50/50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 257,
        "kind": "StringLiteral",
        "before": "\"border-violet-100 bg-violet-50/50 text-violet-700 dark:border-violet-900/40 dark:bg-violet-950/20 dark:text-violet-200\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 258,
        "kind": "StringLiteral",
        "before": "\"border-emerald-100 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 259,
        "kind": "StringLiteral",
        "before": "\"border-amber-100 bg-amber-50/60 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 260,
        "kind": "StringLiteral",
        "before": "\"border-red-100 bg-red-50/60 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 261,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 p-3 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border p-3\""
      },
      {
        "i": 263,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 266,
        "kind": "StringLiteral",
        "before": "\"space-y-2 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"space-y-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 267,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 268,
        "kind": "StringLiteral",
        "before": "\"group mt-2 rounded-2xl bg-slate-50/70 p-3 text-xs dark:bg-neutral-950/70\"",
        "after": "\"group mt-2 rounded-2xl nex-op-panel-subtle p-3 text-xs\""
      },
      {
        "i": 269,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer list-none font-bold text-slate-500 outline-none transition hover:text-slate-700 dark:text-neutral-300 dark:hover:text-neutral-100\"",
        "after": "\"cursor-pointer list-none font-bold nex-op-secondary outline-none transition nex-op-hover-text\""
      },
      {
        "i": 271,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-slate-400 group-open:hidden\"",
        "after": "\"text-[10px] nex-op-secondary group-open:hidden\""
      },
      {
        "i": 272,
        "kind": "StringLiteral",
        "before": "\"hidden text-[10px] text-slate-400 group-open:inline\"",
        "after": "\"hidden text-[10px] nex-op-secondary group-open:inline\""
      },
      {
        "i": 273,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-2 leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-2 leading-5 nex-op-secondary\""
      },
      {
        "i": 274,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white p-3 dark:bg-neutral-900\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 276,
        "kind": "StringLiteral",
        "before": "\"mb-3 rounded-2xl border border-slate-100 p-4 text-sm dark:border-neutral-800\"",
        "after": "\"mb-3 rounded-2xl border nex-op-border p-4 text-sm\""
      },
      {
        "i": 280,
        "kind": "StringLiteral",
        "before": "\"whitespace-pre-wrap text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"whitespace-pre-wrap text-xs leading-5 nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/evidence/EvidenceViewer.tsx": {
    "sha256": "36346b237fb3a4b862be5c654e66dbb57db00bfbb21602f0420c10acbbefe7d4",
    "changes": [
      {
        "i": 7,
        "kind": "StringLiteral",
        "before": "\"fixed inset-0 z-[1490] bg-slate-950/25 backdrop-blur-[2px]\"",
        "after": "\"fixed inset-0 z-[1490] nex-op-portfolio-backdrop backdrop-blur-[2px]\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"bg-neutral-100/70 dark:bg-neutral-950/75\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 bg-white p-4 dark:border-neutral-800/70 dark:bg-neutral-950/60\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-[15px] font-semibold leading-snug text-neutral-950 dark:text-neutral-50\"",
        "after": "\"mt-3 text-[15px] font-semibold leading-snug nex-op-text\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[12px] leading-5 text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-[12px] leading-5 nex-op-secondary\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 89,
        "kind": "StringLiteral",
        "before": "\"max-h-[54vh] overflow-auto rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4 dark:border-neutral-800/70 dark:bg-neutral-950/50\"",
        "after": "\"max-h-[54vh] overflow-auto rounded-xl border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"whitespace-pre-wrap text-[12px] leading-6 text-neutral-700 dark:text-neutral-200\"",
        "after": "\"whitespace-pre-wrap text-[12px] leading-6 nex-op-text\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"flex gap-2 text-[11px] leading-5 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"flex gap-2 text-[11px] leading-5 nex-op-secondary\""
      },
      {
        "i": 102,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 shrink-0 text-neutral-400\"",
        "after": "\"mt-0.5 shrink-0 nex-op-secondary\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"h-4 w-32 rounded-full bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"h-4 w-32 rounded-full nex-op-skeleton\""
      },
      {
        "i": 110,
        "kind": "StringLiteral",
        "before": "\"h-6 w-4/5 rounded-full bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"h-6 w-4/5 rounded-full nex-op-skeleton\""
      },
      {
        "i": 111,
        "kind": "StringLiteral",
        "before": "\"h-4 w-full rounded-full bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"h-4 w-full rounded-full nex-op-skeleton\""
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"h-4 w-2/3 rounded-full bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"h-4 w-2/3 rounded-full nex-op-skeleton\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 118,
        "kind": "StringLiteral",
        "before": "\"h-40 rounded-xl bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"h-40 rounded-xl nex-op-skeleton\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/evidence/EvidenceCollectionViewer.tsx": {
    "sha256": "b90b5e580a050faf5ed2483796bbf3e4dc605df66c6c1f5798a0639a5ba622e5",
    "changes": [
      {
        "i": 9,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-3 py-2 dark:border-blue-900/40 dark:bg-blue-950/20\"",
        "after": "\"mt-3 flex flex-wrap items-center gap-2 rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-3 py-2\""
      },
      {
        "i": 10,
        "kind": "StringLiteral",
        "before": "\"shrink-0 text-blue-500\"",
        "after": "\"shrink-0 nex-op-info\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"text-[11px] font-semibold nex-op-text\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-secondary\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"fixed inset-0 z-[1490] bg-slate-950/25 backdrop-blur-[2px]\"",
        "after": "\"fixed inset-0 z-[1490] nex-op-portfolio-backdrop backdrop-blur-[2px]\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"bg-neutral-100/70 dark:bg-neutral-950/75\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"p-4 text-[12px] leading-5 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"p-4 text-[12px] leading-5 nex-op-secondary\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden bg-white/90 dark:bg-neutral-900/70\"",
        "after": "\"overflow-hidden nex-op-panel-surface\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3 dark:border-neutral-800/70 dark:bg-neutral-950/50\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 46,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center gap-2 text-[10px] font-medium text-neutral-500 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-2 text-[10px] font-medium nex-op-secondary\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[12px] leading-5 text-neutral-700 dark:text-neutral-200\"",
        "after": "\"mt-2 text-[12px] leading-5 nex-op-text\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-400\"",
        "after": "\"text-[10px] nex-op-secondary\""
      }
    ]
  }
};

const [dossier,viewer,collection]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA dossier and evidence ${mode}/${accent}: provenance, category, status and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor),hover=resolve(styles['.nex-op-hover:hover'].backgroundColor);
 const backgrounds=[surface,subtle,hover];
 for(const role of ['info','success','warning','danger','neutral']){
  const badge=styles['.nex-op-status-'+role],bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,surface);pair(fg,subtle);
  const dot=resolve(styles['.nex-op-status-bar-'+role].backgroundColor);pair(dot,surface,3);pair(dot,subtle,3);pair(dot,hover,3);
  if(role!=='neutral'){
   assert.equal(bg,resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));assert.equal(resolve(badge.borderColor),resolve(styles['.nex-op-panel-'+role+'-border'].borderColor));assert.equal(resolve(badge['--tw-ring-color']),resolve(badge.borderColor));backgrounds.push(bg);
  }
 }
 for(const bg of backgrounds){pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);}
 pair(resolve(styles['.nex-op-info'].color),resolve(styles['.nex-op-panel-info-bg'].backgroundColor));
 pair(resolve(styles['.nex-op-accent'].color),subtle);pair(resolve(styles['.nex-op-hover-text:hover'].color),surface);pair(resolve(styles['.nex-op-hover-text:hover'].color),subtle);
 const focus=resolve(styles['.nex-op-interview-focus-ring:focus-visible']['--tw-ring-color']);assert.equal(focus,t['--nex-color-focus-ring']);for(const bg of [surface,subtle,hover])pair(focus,bg,3);
 assert.equal(resolve(styles['.nex-op-portfolio-backdrop'].backgroundColor),t['--nex-overlay-backdrop']);assert.equal(resolve(styles['.nex-op-skeleton'].backgroundColor),t['--nex-color-disabled-bg']);
});
test('MEPA dossier and evidence retain exact non-presentation fingerprints, geometry and approved literals',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 assert.equal(Object.values(contracts).reduce((n,c)=>n+c.changes.length,0),108);
 for(const [file,contract] of Object.entries(contracts)){
  const s=read(file);assert.equal(fingerprint(file,s,contract.changes,'after'),contract.sha256);assert.equal(fingerprint(file,s.replace(/\n/g,'\r\n'),contract.changes,'after'),contract.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|from|via|to)-(?:slate|neutral|red|amber|emerald|blue|sky|violet|rose|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('MEPA dossier and evidence fingerprints reject changes to validation, provenance, report, data and layout',()=>{
 for(const [file,from,to] of [
 [dossier,'item?.governance === "CONFIRMED"','item?.governance !== "CONFIRMED"'],[dossier,'values.slice(0, 3)','values.slice(0, 4)'],[dossier,'onClick: downloadMarkdown','onClick: copyMarkdown'],[dossier,'onLoadReport?.()','onLoadReport()'],[dossier,'isAggregateDossierEvidenceSection(section) ?','false ?'],[dossier,'setExpanded((current) => !current)','setExpanded(true)'],[dossier,'xl:grid-cols-4','xl:grid-cols-2'],
 [viewer,'Boolean(evidence || loading)','Boolean(evidence && loading)'],[viewer,'evidence?.text ?? evidence?.excerpt','evidence?.excerpt ?? evidence?.text'],[viewer,'quality === "HIGH" ? "ok"','quality === "HIGH" ? "warn"'],[viewer,'chunkId.slice(0, 12)','chunkId.slice(0, 4)'],[viewer,'max-h-[54vh]','max-h-[20vh]'],
 [collection,'if (!vm.evidenceCount) return null;','if (vm.evidenceCount) return null;'],[collection,'detail: { chunkId }','detail: { chunkId: "wrong" }'],[collection,'onClick={() => openEvidence(item.chunkId as string)}','onClick={onClose}'],[collection,'z-[1500]','z-[1300]'],
 ]){const s=read(file),changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=fingerprint(file,changed,contracts[file].changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,contracts[file].sha256,from);}
});
test('MEPA dossier categories, evidence governance and drawer handoff remain explicit',()=>{
 const d=read(dossier),v=read(viewer),c=read(collection);
 for(const [tone,role] of Object.entries({blue:'info',violet:'neutral',emerald:'success',amber:'warning',red:'danger'})){
  assert.match(d,new RegExp(tone+':\\s*"nex-op-status-bar-'+role+'"'));assert.match(d,new RegExp(tone+':\\s*"nex-op-status-'+role+'"'));
 }
 for(const key of ['TECHNICAL','OPERATIONAL','ADMINISTRATIVE','CONTRACTUAL','CERTIFICATION'])assert.match(d,new RegExp(key+': \\{ label:'));
 assert.match(d,/item\?\.governance === "CONFIRMED"/);assert.match(d,/onValidate=\{onValidate\}/);assert.match(d,/isAggregateDossierEvidenceSection\(section\) \? \(\s*<EvidenceCollectionHint evidenceRefs=\{section.evidenceRefs\}/);
 assert.match(v,/Boolean\(evidence \|\| loading\)/);assert.match(v,/quality === "HIGH" \? "ok" : quality === "LOW" \? "warn" : "neutral"/);assert.match(v,/evidence\?\.text \?\? evidence\?\.excerpt/);assert.match(v,/if \(loading\) \{\s*return <EvidenceLoadingState/);assert.match(v,/tone="neutral">Read-only/);
 assert.match(c,/if \(!vm.evidenceCount\) return null/);assert.match(c,/onClose\(\);[\s\S]*?window.setTimeout\(\(\) => \{\s*window.dispatchEvent\(new CustomEvent\("nex:mepa:evidence:open", \{ detail: \{ chunkId \} \}\)\);\s*\}, 0\)/);
 for(const s of [v,c]){assert.match(s,/nex-op-portfolio-backdrop backdrop-blur-\[2px\]/);assert.match(s,/bodyClassName="nex-op-panel-subtle"/);assert.match(s,/onClick=\{onClose\}/);}
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits dossier category, evidence backdrop, skeleton and keyboard focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-bar-info','.nex-op-status-bar-neutral','.nex-op-status-bar-success','.nex-op-status-bar-warning','.nex-op-status-bar-danger','.nex-op-portfolio-backdrop','.nex-op-skeleton','.nex-op-interview-focus-ring:focus-visible','.nex-op-hover-text:hover','.nex-op-panel-info-bg','.nex-op-status-success','.nex-op-status-warning'])assert.ok(markup.includes(key),key);
});
