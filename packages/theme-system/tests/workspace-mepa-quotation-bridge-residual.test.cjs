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
  "apps/nex-legacy/src/layouts/mepaTools/features/quotation/QuotationTab.tsx": {
    "sha256": "f3070bdace6f9f3c9f882dffc48866e2a5e0ab8f41f1abef178a10f05eb22eb7",
    "changes": [
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-700 dark:border-neutral-800 dark:bg-neutral-950/70 dark:text-neutral-200\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/20 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/20 dark:text-rose-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-100\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-100\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-start justify-between gap-3 text-left\"",
        "after": "\"flex w-full items-start justify-between gap-3 text-left nex-op-focus\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80\"",
        "after": "\"text-[11px] font-semibold uppercase tracking-[0.12em]\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 shrink-0 opacity-80\"",
        "after": "\"mt-0.5 shrink-0\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"mt-4 space-y-2 border-t border-current/15 pt-4\"",
        "after": "\"mt-4 space-y-2 border-t nex-op-deadline-source-border pt-4\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"dark:border-white/10 dark:bg-neutral-950/70\"",
        "after": "\"nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 84,
        "kind": "TemplateHead",
        "before": "`inline-flex items-center gap-2 rounded-full border border-current/15 bg-white/70 px-3 py-1 text-xs font-semibold dark:bg-neutral-950/50 ${",
        "after": "`inline-flex items-center gap-2 rounded-full border nex-op-deadline-source-border nex-op-panel-surface px-3 py-1 text-xs font-semibold ${"
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"mt-4 rounded-2xl border nex-op-status-warning px-4 py-3 text-sm\""
      },
      {
        "i": 108,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/20\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"text-amber-900 dark:text-amber-100\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 118,
        "kind": "StringLiteral",
        "before": "\"text-blue-900 dark:text-blue-100\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"text-amber-800 dark:text-amber-200\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 124,
        "kind": "StringLiteral",
        "before": "\"text-blue-800 dark:text-blue-200\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 126,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-dashed border-amber-200 bg-amber-50/80 p-5 dark:border-amber-900/70 dark:bg-amber-950/20\"",
        "after": "\"rounded-[24px] border border-dashed nex-op-status-warning p-5\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-xs font-semibold text-amber-700 dark:border-amber-900/60 dark:bg-neutral-950/60 dark:text-amber-200\"",
        "after": "\"inline-flex items-center gap-2 rounded-full border nex-op-deadline-source-border nex-op-panel-surface px-3 py-1 text-xs font-semibold nex-op-warning\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-sm text-amber-800 dark:text-amber-100\"",
        "after": "\"mt-2 space-y-1 text-sm nex-op-warning\""
      },
      {
        "i": 135,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-[24px] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 136,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-4 text-sm text-slate-600 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-300\"",
        "after": "\"mt-4 rounded-2xl border border-dashed nex-op-border nex-op-panel-subtle px-4 py-4 text-sm nex-op-secondary\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-emerald-500\"",
        "after": "\"h-4 w-4 nex-op-panel-success-text\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800\"",
        "after": "\"rounded-full nex-op-status-success px-2 py-0.5 text-[10px] font-semibold\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"mt-2 font-medium text-slate-900 dark:text-white\"",
        "after": "\"mt-2 font-medium nex-op-text\""
      },
      {
        "i": 151,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/quotation/MepaQuotationBridgeDialog.tsx": {
    "sha256": "ea3eb2850688ff4d4780e6f89dfd77e02fbb330dd2841b0e4b739696b7dd2e41",
    "changes": [
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50/70 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-100\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"border-rose-200 bg-rose-50/70 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-100\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-blue-500\"",
        "after": "\"h-4 w-4 nex-op-info\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 shadow-sm dark:bg-neutral-900/50\"",
        "after": "\"mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-surface shadow-sm\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm opacity-90\"",
        "after": "\"mt-1 text-sm\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full border border-current/15 bg-white/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] dark:bg-neutral-900/40\"",
        "after": "\"shrink-0 rounded-full border nex-op-deadline-source-border nex-op-panel-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"overflow-hidden rounded-2xl border nex-op-border nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-900/40 sm:flex-row sm:items-center sm:justify-between\"",
        "after": "\"flex flex-col gap-3 border-b nex-op-border nex-op-panel-subtle px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300\"",
        "after": "\"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-status-info\""
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"text-xs font-medium text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/30\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300\"",
        "after": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg nex-op-status-neutral\""
      },
      {
        "i": 144,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 159,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-3 py-3 dark:border-neutral-700 dark:bg-neutral-950/60\"",
        "after": "\"mt-4 flex items-center justify-between gap-4 rounded-xl border nex-op-border nex-op-panel-surface px-3 py-3\""
      },
      {
        "i": 161,
        "kind": "StringLiteral",
        "before": "\"text-sm font-medium text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-medium nex-op-text\""
      },
      {
        "i": 162,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 174,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/30\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 176,
        "kind": "StringLiteral",
        "before": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300\"",
        "after": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg nex-op-status-info\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 228,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/20\"",
        "after": "\"rounded-2xl border nex-op-status-warning p-4\""
      },
      {
        "i": 230,
        "kind": "StringLiteral",
        "before": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300\"",
        "after": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg nex-op-status-warning\""
      },
      {
        "i": 233,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-amber-900 dark:text-amber-100\"",
        "after": "\"text-sm font-semibold nex-op-warning\""
      },
      {
        "i": 237,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1.5 text-sm text-amber-800 dark:text-amber-200\"",
        "after": "\"mt-2 space-y-1.5 text-sm nex-op-warning\""
      },
      {
        "i": 242,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/20\"",
        "after": "\"rounded-2xl border nex-op-status-danger p-4\""
      },
      {
        "i": 244,
        "kind": "StringLiteral",
        "before": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300\"",
        "after": "\"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg nex-op-status-danger\""
      },
      {
        "i": 247,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-rose-900 dark:text-rose-100\"",
        "after": "\"text-sm font-semibold nex-op-danger\""
      },
      {
        "i": 248,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1.5 text-sm text-rose-800 dark:text-rose-200\"",
        "after": "\"mt-2 space-y-1.5 text-sm nex-op-danger\""
      },
      {
        "i": 253,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200\"",
        "after": "\"rounded-2xl border nex-op-status-danger px-4 py-3 text-sm\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/Panel.tsx": {
    "sha256": "e32250f2f46344244c5f3b976155d9e3eeaabc56908f0d058378b475b6dd4e46",
    "changes": [
      {
        "i": 2,
        "kind": "TemplateHead",
        "before": "`rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 ${",
        "after": "`rounded-[28px] border nex-op-border nex-op-panel-surface nex-op-text p-5 shadow-sm ${"
      },
      {
        "i": 7,
        "kind": "StringLiteral",
        "before": "\"ml-auto text-sky-600\"",
        "after": "\"ml-auto nex-op-info\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/quotation/quotationBridgeStatus.ts": "2357a451a741af542ca755fbe0de73d1a458bc68365efc394c518b06aba2c218",
  "apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaQuotationBridgeController.ts": "777bf032ef78effa00f2b76e5a6b01b50a2f52477b941ce6395fd94632d8ea8e",
  "apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaVisibleWindowResume.ts": "f545b23baa255d4a4beacfb783bbdba9c00f0d15dcfb295c2fd366d20f4dd92a"
};

const [tab,dialog,panel]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA quotation workspace and bridge ${mode}/${accent}: status, linked quotation, panel, warning and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle']){for(const r of ['text-primary','text-secondary','text-muted','info','success','warning','danger'])pair(get(r),get(bg));pair(get('focus-ring'),get(bg),3);}
 for(const role of ['neutral','info','success','warning','danger']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));pair(resolve(r.color),get('surface'));pair(get('text-muted'),resolve(r.backgroundColor));pair(get('focus-ring'),resolve(r.backgroundColor),3);}
 assert.equal(styles['.nex-op-deadline-source-border'].borderColor,'currentColor');assert.equal(resolve(styles['.nex-op-panel-surface'].backgroundColor),get('surface'));assert.equal(resolve(styles['.nex-op-panel-subtle'].backgroundColor),get('surface-subtle'));
 pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));
});
test('MEPA quotation and shared panel preserve exact non-presentation source, geometry and approved literals',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring(?:-offset)?|shadow|outline|from|via|to|placeholder)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|purple|fuchsia|sky|rose|orange|cyan|teal|white|black)(?:-\d+)?\b/);
 assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('MEPA quotation bridge fingerprints reject creation gate, payload, deadline, sync, navigation and geometry mutations',()=>{
 const mutations=[[tab,[['!handoffPreview?.canCreateQuotation','false'],['await Promise.all([','await Promise.race(['],['syncRequestIdRef.current !== requestId','false'],['debounceMs: 250','debounceMs: 500'],['syncedQuotationState.cart.filter(isProductRow)','syncedQuotationState.cart.filter(isTextRequestRow)'],['item?.kind !== "TEXT_REQUEST"','item?.kind === "TEXT_REQUEST"'],['navigate(`/quotazioni/${linkedQuotation.quotationId}`)','navigate("/quotazioni")'],['setPreCreateDescriptiveExpanded((current) => !current)','setPreCreateDescriptiveExpanded(true)'],['xl:grid-cols-4','xl:grid-cols-3']]], [dialog,[['tomorrow.getDate() + 1','tomorrow.getDate()'],['selectedDeadline.getTime() < minimumDeadline.getTime()','selectedDeadline.getTime() > minimumDeadline.getTime()'],['!handoffPreview.canCreateQuotation','false'],['await onSubmit(sanitizeOverrides(formState));','await onSubmit(formState);'],['blocked || loading || invalidRequiredDate','loading'],['disableBackdropClose={loading}','disableBackdropClose={false}'],['setFormState(createInitialOverrides(handoffPreview))','setFormState(null)'],['md:grid-cols-2','md:grid-cols-1']]], [panel,[['${className ?? ""}','${""}'],['{children}','{null}'],['p-5 shadow-sm','p-4 shadow-sm']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA quotation bridge retains exact status roles, date governance and read-only linked mirror contracts',()=>{
 const s=read(tab),d=read(dialog),p=read(panel);
 for(const x of ['slate: "nex-op-status-neutral"','blue: "nex-op-status-info"','emerald: "nex-op-status-success"','amber: "nex-op-status-warning"','rose: "nex-op-status-danger"','await Promise.all([','syncRequestIdRef.current !== requestId','detailsAbort.signal.aborted || cartAbort.signal.aborted','void loadSyncedQuotationState({ silent: true });','debounceMs: 250','syncedQuotationState.cart.filter(isProductRow)','syncedQuotationState.cart.filter(isTextRequestRow)','navigate(`/quotazioni/${linkedQuotation.quotationId}`)','getLinkedQuotationStatusPresentation(linkedQuotationHero.status)','bridgeDescriptiveReasonLabel(item)'])assert.ok(s.includes(x),x);
 for(const x of ['tomorrow.setDate(tomorrow.getDate() + 1)','selectedDeadline.getTime() < minimumDeadline.getTime()','setFormState(createInitialOverrides(handoffPreview))','!handoffPreview.canCreateQuotation','uniqueBlockingReasons.length','uniqueWarnings.length','await onSubmit(sanitizeOverrides(formState));','disabled={blocked || loading || invalidRequiredDate}','disableBackdropClose={loading}','blue: "nex-op-status-info"','emerald: "nex-op-status-success"','amber: "nex-op-status-warning"','rose: "nex-op-status-danger"'])assert.ok(d.includes(x),x);
 assert.ok(p.includes('${className ?? ""}'));assert.ok(p.includes('{children}'));assert.ok(p.includes('data-tooltip-content={onHoverTitle}'));
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared MEPA quotation status, panel, border and focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-info','.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-neutral','.nex-op-panel-surface','.nex-op-panel-subtle','.nex-op-deadline-source-border','.nex-op-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
