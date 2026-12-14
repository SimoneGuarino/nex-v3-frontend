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
  "apps/nex-legacy/src/layouts/mepaTools/features/observability/ObservabilityTab.tsx": {
    "sha256": "baddff5ca4db0474a1f450949e215a0304b390441ef81b7fc616c87dd7c57669",
    "changes": [
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/20 dark:text-emerald-100\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 54,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/20 dark:text-red-100\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/20 dark:text-emerald-100\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 81,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/20 dark:text-red-100\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/70 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"text-amber-500\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 184,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em]\""
      },
      {
        "i": 187,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 opacity-85\"",
        "after": "\"mt-1 text-sm leading-6\""
      },
      {
        "i": 188,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs opacity-75\"",
        "after": "\"mt-1 text-xs\""
      },
      {
        "i": 190,
        "kind": "StringLiteral",
        "before": "\"w-fit rounded-full bg-white/70 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] dark:bg-neutral-950/60\"",
        "after": "\"w-fit rounded-full nex-op-panel-surface nex-op-text px-3 py-1 text-xs font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 206,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 209,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 213,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 216,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 220,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 223,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 229,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 232,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 236,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 239,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 241,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"rounded-3xl border nex-op-status-warning p-4 text-xs\""
      },
      {
        "i": 243,
        "kind": "StringLiteral",
        "before": "\"font-black uppercase tracking-[0.12em] opacity-70\"",
        "after": "\"font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 245,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-85\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 246,
        "kind": "StringLiteral",
        "before": "\"w-fit rounded-full bg-white/70 px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] dark:bg-neutral-950/60\"",
        "after": "\"w-fit rounded-full nex-op-panel-surface nex-op-text px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em]\""
      },
      {
        "i": 252,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white/70 px-2 py-1 text-[10px] font-black dark:bg-neutral-950/60\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black\""
      },
      {
        "i": 253,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-90\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 254,
        "kind": "StringLiteral",
        "before": "\"mt-2 leading-5 opacity-90\"",
        "after": "\"mt-2 leading-5\""
      },
      {
        "i": 255,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 font-semibold opacity-90\"",
        "after": "\"mt-1 leading-5 font-semibold\""
      },
      {
        "i": 257,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 258,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 264,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white/70 px-2 py-1 text-[10px] font-black dark:bg-neutral-950/60\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black\""
      },
      {
        "i": 265,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-90\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 266,
        "kind": "StringLiteral",
        "before": "\"mt-2 leading-5 font-semibold opacity-90\"",
        "after": "\"mt-2 leading-5 font-semibold\""
      },
      {
        "i": 268,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-white/80 p-4 text-xs dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4 text-xs\""
      },
      {
        "i": 269,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 283,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-blue-50 p-3 leading-5 text-blue-900 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"mt-4 rounded-2xl nex-op-status-info p-3 leading-5\""
      },
      {
        "i": 291,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 295,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 297,
        "kind": "StringLiteral",
        "before": "\"text-base font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-base font-bold nex-op-text\""
      },
      {
        "i": 306,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 308,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-amber-800 dark:text-amber-300\"",
        "after": "\"mt-2 text-xs nex-op-warning\""
      },
      {
        "i": 310,
        "kind": "StringLiteral",
        "before": "\"text-2xl font-black text-slate-950 dark:text-white\"",
        "after": "\"text-2xl font-black nex-op-text\""
      },
      {
        "i": 311,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 312,
        "kind": "StringLiteral",
        "before": "\"mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"mt-4 h-2.5 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "i": 315,
        "kind": "StringLiteral",
        "before": "\"bg-red-500\"",
        "after": "\"nex-op-status-bar-danger\""
      },
      {
        "i": 316,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-status-bar-success\""
      },
      {
        "i": 317,
        "kind": "StringLiteral",
        "before": "\"bg-blue-500\"",
        "after": "\"nex-op-status-bar-info\""
      },
      {
        "i": 335,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 text-xs nex-op-secondary\""
      },
      {
        "i": 336,
        "kind": "StringLiteral",
        "before": "\"font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-bold nex-op-text\""
      },
      {
        "i": 338,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 340,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 341,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 342,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.08em] text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-3 py-1 text-[10px] font-black uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 351,
        "kind": "StringLiteral",
        "before": "\"ring-2 ring-blue-400/40\"",
        "after": "\"ring-2 nex-op-status-ring-info\""
      },
      {
        "i": 357,
        "kind": "StringLiteral",
        "before": "\"mt-1 truncate opacity-70\"",
        "after": "\"mt-1 truncate\""
      },
      {
        "i": 358,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white/70 px-2 py-1 text-[10px] font-black dark:bg-neutral-950/60\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black\""
      },
      {
        "i": 359,
        "kind": "StringLiteral",
        "before": "\"mt-2 flex flex-wrap gap-x-3 gap-y-1 opacity-80\"",
        "after": "\"mt-2 flex flex-wrap gap-x-3 gap-y-1\""
      },
      {
        "i": 362,
        "kind": "StringLiteral",
        "before": "\"mt-3 border-t border-current/10 pt-2\"",
        "after": "\"mt-3 border-t nex-op-border pt-2\""
      },
      {
        "i": 368,
        "kind": "StringLiteral",
        "before": "\"opacity-75\"",
        "after": "\"\""
      },
      {
        "i": 369,
        "kind": "StringLiteral",
        "before": "\"opacity-75\"",
        "after": "\"\""
      },
      {
        "i": 370,
        "kind": "StringLiteral",
        "before": "\"mt-2 opacity-75\"",
        "after": "\"mt-2\""
      },
      {
        "i": 371,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3 text-xs nex-op-secondary\""
      },
      {
        "i": 384,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white/70 px-2 py-1 text-[10px] font-black dark:bg-neutral-950/60\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black\""
      },
      {
        "i": 385,
        "kind": "StringLiteral",
        "before": "\"mt-1 leading-5 opacity-90\"",
        "after": "\"mt-1 leading-5\""
      },
      {
        "i": 386,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white/80 p-4 text-xs dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"flex flex-wrap items-center justify-between gap-3 rounded-3xl border nex-op-border nex-op-panel-surface p-4 text-xs\""
      },
      {
        "i": 387,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 388,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 nex-op-secondary\""
      },
      {
        "i": 395,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 396,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 408,
        "kind": "StringLiteral",
        "before": "\"shrink-0 rounded-full bg-white/70 px-2 py-1 text-[10px] font-black dark:bg-neutral-950/60\"",
        "after": "\"shrink-0 rounded-full nex-op-panel-surface nex-op-text px-2 py-1 text-[10px] font-black\""
      },
      {
        "i": 409,
        "kind": "StringLiteral",
        "before": "\"mt-1 opacity-80\"",
        "after": "\"mt-1\""
      },
      {
        "i": 411,
        "kind": "StringLiteral",
        "before": "\"mt-2 break-words text-red-700 dark:text-red-200\"",
        "after": "\"mt-2 break-words nex-op-danger\""
      },
      {
        "i": 413,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3 text-xs nex-op-secondary\""
      },
      {
        "i": 416,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 418,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 433,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 441,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 442,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      },
      {
        "i": 462,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-4 rounded-2xl nex-op-status-warning p-3 text-xs leading-5\""
      },
      {
        "i": 466,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 467,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-blue-50 p-3 text-xs text-blue-800 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"rounded-2xl nex-op-status-info p-3 text-xs\""
      },
      {
        "i": 497,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-4 rounded-2xl nex-op-status-warning p-3 text-xs\""
      },
      {
        "i": 498,
        "kind": "StringLiteral",
        "before": "\"mt-4 max-h-[220px] overflow-auto rounded-2xl border border-slate-100 dark:border-neutral-800\"",
        "after": "\"mt-4 max-h-[220px] overflow-auto rounded-2xl border nex-op-border\""
      },
      {
        "i": 499,
        "kind": "StringLiteral",
        "before": "\"border-b border-slate-100 p-3 text-xs last:border-b-0 dark:border-neutral-800\"",
        "after": "\"border-b nex-op-border p-3 text-xs last:border-b-0\""
      },
      {
        "i": 502,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-slate-500\"",
        "after": "\"mt-1 nex-op-secondary\""
      },
      {
        "i": 507,
        "kind": "StringLiteral",
        "before": "\"text-purple-500\"",
        "after": "\"nex-op-profile-evolution-text\""
      },
      {
        "i": 509,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-purple-50 p-3 text-xs leading-5 text-purple-900 dark:bg-purple-950/20 dark:text-purple-100\"",
        "after": "\"rounded-2xl nex-op-status-evolution p-3 text-xs leading-5\""
      },
      {
        "i": 520,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"rounded-2xl border nex-op-status-warning p-3 text-xs leading-5\""
      },
      {
        "i": 525,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-white/80 p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-3 text-xs\""
      },
      {
        "i": 526,
        "kind": "StringLiteral",
        "before": "\"mb-2 font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"mb-2 font-bold nex-op-text\""
      },
      {
        "i": 531,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-slate-50 p-2 dark:bg-neutral-950\"",
        "after": "\"rounded-xl nex-op-panel-subtle p-2\""
      },
      {
        "i": 533,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 534,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-surface px-2 py-0.5 text-[10px] font-bold nex-op-secondary\""
      },
      {
        "i": 535,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 nex-op-secondary\""
      },
      {
        "i": 560,
        "kind": "StringLiteral",
        "before": "\"max-h-[320px] overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100\"",
        "after": "\"max-h-[320px] overflow-auto rounded-2xl nex-op-panel-subtle p-4 text-xs nex-op-text\""
      },
      {
        "i": 563,
        "kind": "StringLiteral",
        "before": "\"text-purple-500\"",
        "after": "\"nex-op-profile-evolution-text\""
      },
      {
        "i": 578,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/20 dark:text-red-100\"",
        "after": "\"rounded-2xl nex-op-status-danger p-3 text-xs\""
      },
      {
        "i": 583,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-purple-50 p-3 text-xs leading-5 text-purple-900 dark:bg-purple-950/20 dark:text-purple-100\"",
        "after": "\"rounded-2xl nex-op-status-evolution p-3 text-xs leading-5\""
      },
      {
        "i": 599,
        "kind": "StringLiteral",
        "before": "\"max-h-[360px] overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100\"",
        "after": "\"max-h-[360px] overflow-auto rounded-2xl nex-op-panel-subtle p-4 text-xs nex-op-text\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/observability/ComponentRestartPanel.tsx": {
    "sha256": "38ea7f22d56e836c47177a451438b66c41fa022dd44d1424937671a1e76aeb4b",
    "changes": [
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-xl border border-slate-200 bg-white p-2 text-sm dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"w-full rounded-xl border nex-op-field-border nex-op-panel-surface p-2 text-sm nex-op-text nex-op-focus\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"mt-3 rounded-2xl border nex-op-border nex-op-panel-surface p-4 nex-op-text\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100\"",
        "after": "\"mt-3 rounded-xl border nex-op-status-warning p-3 text-xs\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-red-600 dark:text-red-300\"",
        "after": "\"mt-3 text-xs nex-op-danger\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-emerald-700 dark:text-emerald-300\"",
        "after": "\"mt-3 text-xs nex-op-panel-success-text\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-slate-500\"",
        "after": "\"mt-3 text-xs nex-op-secondary\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50\"",
        "after": "\"rounded-xl nex-op-portfolio-action px-4 py-2 text-xs font-semibold nex-op-portfolio-action-text nex-op-focus disabled:opacity-50\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700\"",
        "after": "\"rounded-xl border nex-op-field-border px-4 py-2 text-xs font-semibold nex-op-text nex-op-hover nex-op-focus\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/observability/componentRestartOptions.ts": "4bdde903b13fee6926793feafd24aba57e2c0cb8daa105870b9723c646066e16"
};

const [obs,restart]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA observability ${mode}/${accent}: runtime status, AI, restart, progress and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));pair(get('focus-ring'),get(bg),3);for(const role of ['info','warning','danger','success'])pair(get(role),get(bg));}
 for(const role of ['neutral','info','warning','danger','success','evolution']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 for(const role of ['info','danger','success']){pair(resolve(styles['.nex-op-status-bar-'+role].backgroundColor),resolve(styles['.nex-op-progress-track'].backgroundColor),3);}
 for(const role of ['info','warning','danger','success']){pair(get('info'),get(role+'-soft'),3);pair(get('danger'),get(role+'-soft'));}
 pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));pair(get('border-strong'),get('surface'),3);
 assert.equal(resolve(styles['.nex-op-portfolio-action:enabled:hover'].backgroundColor),get('accent-hover'));
 assert.equal(resolve(styles['.nex-op-status-ring-info']['--tw-ring-color']),get('info'));
});
test('MEPA observability and restart preserve full non-presentation source and resolve all shared selectors',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring(?:-offset)?|shadow|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|purple|fuchsia|sky|rose|orange|cyan|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('observability and restart fingerprints reject authorization, DAG, confirmation, export, progress and layout mutations',()=>{
 const mutations=[[obs,[['props.isDev && workspaceExecution?.executionId','workspaceExecution?.executionId'],['workspaceExecution.workspaceRevision','workspaceExecution.executionId'],['onAccepted={() => { props.onRefresh?.(); }}','onAccepted={() => {}}'],['aria-valuenow={workspaceProgress.percent}','aria-valuenow={100}'],['onClick={handleCopyAgentRunRaw}','onClick={handleCopyCompanyContextRaw}'],['onClick={handleDownloadAgentRunRaw}','onClick={handleDownloadCompanyContextRaw}'],['max-h-[420px]','max-h-[200px]'],['normalized === "FAILED"','normalized === "READY"']]],[restart,[['execution.terminal && execution.executionOwner','execution.executionOwner'],['confirm && !plan','!confirm && !plan'],['confirmationToken: plan.confirmationToken','confirmationToken: "invalid"'],['if (!result.data.accepted)','if (result.data.accepted)'],['controller.current?.abort()','void 0'],['inFlight.current ||','false ||'],['onAccepted();','void 0;'],['disabled={!runnable}','disabled={false}'],['sm:grid-cols-2','sm:grid-cols-1']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA diagnostics preserve status mapping and restart safeguards, including two-phase confirmation and protected roots',()=>{
 const s=read(obs),r=read(restart),start=s.indexOf('const diagnosticStatusClass'),end=s.indexOf('const workspaceExecutionDiagnosticStatus');
 const code=ts.transpileModule(s.slice(start,end)+'\nexports.diagnosticStatusClass=diagnosticStatusClass;exports.runtimeCardClass=runtimeCardClass;exports.workspaceComponentStatusClass=workspaceComponentStatusClass;', {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const ex={};vm.runInNewContext(code,{exports:ex});
 for(const [fn,rows] of [[ex.diagnosticStatusClass,[['PASS','success'],['WARNING','warning'],['FAIL','danger'],[null,'neutral']]],[ex.runtimeCardClass,[['OK','success'],['DEGRADED','warning'],['DISABLED','warning'],['FAIL','danger'],[null,'neutral']]],[ex.workspaceComponentStatusClass,[['COMPLETED','success'],['COMPLETED_WITH_WARNINGS','warning'],['RETRY_WAIT','warning'],['RETRYING','warning'],['FAILED','danger'],['RUNNING','info'],['PENDING','neutral']]]])for(const [status,role] of rows)assert.equal(fn(status),'nex-op-status-'+role);
 for(const x of ['props.isDev && workspaceExecution?.executionId && props.selectedTender?._id','workspaceExecution.workspaceRevision','aria-valuenow={workspaceProgress.percent}','onClick={handleDownloadAgentRunRaw}','onClick={handleCopyCompanyContextRaw}','nex-op-status-ring-info','nex-op-profile-evolution-text'])assert.ok(s.includes(x),x);
 for(const x of ['execution.terminal && execution.executionOwner === "COMPONENT_DAG"','!busy && !accepted','inFlight.current || (confirm && !plan)','confirmationToken: plan.confirmationToken','if (!result.data.accepted)','onAccepted();','controller.current?.abort()','disabled={!runnable}','submit(Boolean(plan))','disabled:opacity-50','role="alert"','role="status"'])assert.ok(r.includes(x),x);
 const options=load(Object.keys(protectedFiles)[0]);const data=[{component:'UNKNOWN',status:'FAILED',priority:0},{component:'TIMELINE',status:'READY',priority:2},{component:'OBLIGATIONS',status:'FAILED',priority:1}];const result=options.getRestartOptions(data);assert.equal(result.map(x=>x.component).join(','),'OBLIGATIONS,TIMELINE');assert.equal(options.defaultRestartComponent(result),'OBLIGATIONS');
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits observability status, progress, AI and restart selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-bar-danger','.nex-op-status-ring-info','.nex-op-status-evolution','.nex-op-portfolio-action:enabled:hover','.nex-op-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
