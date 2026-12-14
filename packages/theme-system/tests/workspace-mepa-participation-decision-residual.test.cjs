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
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/ParticipationDecisionOverview.tsx": {
    "sha256": "729e2a6f9a088646cf7e5fef663f0ce42ca8c258959bc0eb457468f730af87fa",
    "changes": [
      {
        "i": 9,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white dark:border-emerald-900/60 dark:from-emerald-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 10,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 11,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-600 text-white\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white dark:border-amber-900/60 dark:from-amber-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"bg-amber-500 text-white\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-gradient-to-br from-red-50 via-white to-white dark:border-red-900/60 dark:from-red-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 ring-red-200 dark:bg-red-950/60 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"bg-red-600 text-white\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white dark:border-neutral-700 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"bg-slate-600 text-white\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"border-emerald-100 bg-emerald-50/65 dark:border-emerald-900/50 dark:bg-emerald-950/20\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"border-red-100 bg-red-50/65 dark:border-red-900/50 dark:bg-red-950/20\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"border-amber-100 bg-amber-50/65 dark:border-amber-900/50 dark:bg-amber-950/20\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"border-slate-100 bg-slate-50/65 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 46,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-100 bg-white/75 p-4 dark:border-neutral-800 dark:bg-neutral-900/75\"",
        "after": "\"rounded-[24px] border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 55,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 60,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/25 dark:text-red-200\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg nex-op-danger\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.16em] nex-op-secondary\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"mt-3 max-w-4xl text-2xl font-bold leading-tight text-slate-950 dark:text-white md:text-3xl\"",
        "after": "\"mt-3 max-w-4xl text-2xl font-bold leading-tight nex-op-text md:text-3xl\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"mt-3 max-w-3xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 max-w-3xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 108,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs font-medium text-slate-400\"",
        "after": "\"mt-3 text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 131,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-900 dark:text-white\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold leading-5 text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-bold leading-5 nex-op-text\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-base font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-3 text-base font-bold nex-op-text\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm\""
      },
      {
        "i": 144,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.14em] text-blue-500\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.14em] nex-op-info\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xl font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-xl font-bold nex-op-text\""
      },
      {
        "i": 146,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 153,
        "kind": "StringLiteral",
        "before": "\"group flex gap-3 rounded-[22px] border border-slate-100 bg-slate-50/70 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/50 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70 dark:hover:border-blue-800 dark:hover:bg-blue-950/20\"",
        "after": "\"group flex gap-3 rounded-[22px] border nex-op-border nex-op-panel-subtle p-4 text-left transition nex-op-collab-option-hover hover:shadow-sm\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full nex-op-panel-warning-bg text-sm font-bold nex-op-warning\""
      },
      {
        "i": 157,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 158,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold leading-5 text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-bold leading-5 nex-op-text\""
      },
      {
        "i": 159,
        "kind": "StringLiteral",
        "before": "\"mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-500\"",
        "after": "\"mt-1 h-4 w-4 shrink-0 nex-op-secondary transition group-hover:translate-x-0.5 nex-op-portfolio-arrow-hover\""
      },
      {
        "i": 160,
        "kind": "StringLiteral",
        "before": "\"mt-2 line-clamp-3 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 line-clamp-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 161,
        "kind": "StringLiteral",
        "before": "\"col-span-full rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/25 dark:text-emerald-200\"",
        "after": "\"col-span-full rounded-2xl border border-dashed nex-op-panel-success-border nex-op-panel-success-bg p-5 text-sm nex-op-panel-success-text\""
      },
      {
        "i": 163,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center justify-between rounded-[22px] border border-slate-100 bg-white px-5 py-4 text-left shadow-sm transition hover:border-blue-200 hover:bg-blue-50/30 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-blue-800 dark:hover:bg-blue-950/20\"",
        "after": "\"flex w-full items-center justify-between rounded-[22px] border nex-op-border nex-op-panel-surface px-5 py-4 text-left shadow-sm transition nex-op-collab-option-hover\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 165,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 166,
        "kind": "StringLiteral",
        "before": "\"h-5 w-5 text-slate-400\"",
        "after": "\"h-5 w-5 nex-op-secondary\""
      },
      {
        "i": 167,
        "kind": "StringLiteral",
        "before": "\"h-5 w-5 text-slate-400\"",
        "after": "\"h-5 w-5 nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/ParticipationAutomaticSummary.tsx": {
    "sha256": "b3568274016e95feccd9dc5ad0bf54d098deb4dedd26d099e8d1f2c1a3809b02",
    "changes": [
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-600 text-white\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-amber-500 text-white\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"bg-red-600 text-white\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/70\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"bg-slate-600 text-white\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/70 px-3 py-2.5 dark:border-emerald-900/40 dark:bg-neutral-900/55\"",
        "after": "\"flex items-center gap-3 rounded-2xl border nex-op-panel-success-border nex-op-panel-surface px-3 py-2.5\""
      },
      {
        "i": 72,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl nex-op-panel-success-bg nex-op-panel-success-text\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"truncate text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"truncate text-xs font-semibold nex-op-text\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-3 py-2.5 ring-1 ring-blue-100 dark:border-blue-800 dark:bg-blue-950/25 dark:ring-blue-900/50\"",
        "after": "\"flex items-center gap-3 rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg px-3 py-2.5 ring-1 nex-op-status-ring-info\""
      },
      {
        "i": 78,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl nex-op-filter-count\""
      },
      {
        "i": 81,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-blue-500\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-info\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"truncate text-xs font-bold text-slate-900 dark:text-white\"",
        "after": "\"truncate text-xs font-bold nex-op-text\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/55 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900/45\"",
        "after": "\"flex items-center gap-3 rounded-2xl border nex-op-border nex-op-panel-surface px-3 py-2.5\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"truncate text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"truncate text-xs font-semibold nex-op-text\""
      },
      {
        "i": 97,
        "kind": "StringLiteral",
        "before": "\"mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-500\"",
        "after": "\"mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] nex-op-info\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 111,
        "kind": "TemplateTail",
        "before": "} font-bold leading-tight text-slate-950 dark:text-white`",
        "after": "} font-bold leading-tight nex-op-text`"
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 max-w-4xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-400\"",
        "after": "\"mt-2 flex items-center gap-1.5 text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 115,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs font-medium text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-emerald-100 bg-white/75 p-4 dark:border-emerald-900/40 dark:bg-neutral-900/60\"",
        "after": "\"rounded-[24px] border nex-op-panel-success-border nex-op-panel-surface p-4\""
      },
      {
        "i": 125,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl nex-op-panel-success-bg nex-op-panel-success-text\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-emerald-50/60 p-3 dark:bg-emerald-950/15\"",
        "after": "\"rounded-2xl nex-op-panel-success-bg p-3\""
      },
      {
        "i": 131,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 133,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 text-sm leading-5 text-slate-500 dark:bg-neutral-950/60 dark:text-neutral-400\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3 text-sm leading-5 nex-op-secondary\""
      },
      {
        "i": 134,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-amber-100 bg-white/75 p-4 dark:border-amber-900/40 dark:bg-neutral-900/60\"",
        "after": "\"rounded-[24px] border nex-op-panel-warning-border nex-op-panel-surface p-4\""
      },
      {
        "i": 136,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl nex-op-panel-warning-bg nex-op-warning\""
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 139,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"flex gap-3 rounded-2xl bg-amber-50/65 p-3 dark:bg-amber-950/15\"",
        "after": "\"flex gap-3 rounded-2xl nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-amber-700 ring-1 ring-amber-100 dark:bg-neutral-900 dark:text-amber-200 dark:ring-amber-900/60\"",
        "after": "\"inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full nex-op-panel-surface text-xs font-bold nex-op-warning ring-1 nex-op-status-ring-warning\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 146,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 148,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-emerald-50 p-3 text-sm leading-5 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-200\"",
        "after": "\"rounded-2xl nex-op-panel-success-bg p-3 text-sm leading-5 nex-op-panel-success-text\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"mt-5 flex flex-col gap-3 rounded-[22px] border border-blue-100 bg-blue-50/65 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/50 dark:bg-blue-950/20\"",
        "after": "\"mt-5 flex flex-col gap-3 rounded-[22px] border nex-op-panel-info-border nex-op-panel-info-bg p-4 sm:flex-row sm:items-center sm:justify-between\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-blue-500\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-info\""
      },
      {
        "i": 151,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 162,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-[22px] border border-slate-100 bg-white/65 p-3 dark:border-neutral-800 dark:bg-neutral-900/55\"",
        "after": "\"mt-4 rounded-[22px] border nex-op-border nex-op-panel-surface p-3\""
      },
      {
        "i": 170,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 171,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 172,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 173,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 174,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 175,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 176,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 177,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 180,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 181,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      }
    ]
  }
};

const [decisionFile,summaryFile]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA participation decision ${mode}/${accent}: outcome, readiness, path and hover contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor);
 const backgrounds=[surface,subtle,resolve(styles['.nex-op-collab-option-hover:enabled:hover'].backgroundColor)];
 for(const role of ['info','success','warning','danger']){
  const badge=styles['.nex-op-status-'+role],bg=resolve(badge.backgroundColor);backgrounds.push(bg);
  assert.equal(bg,resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));
  assert.equal(resolve(badge.borderColor),resolve(styles['.nex-op-panel-'+role+'-border'].borderColor));
  pair(resolve(badge.color),bg);pair(resolve(badge.color),surface,3);
 }
 const neutral=styles['.nex-op-status-neutral'];pair(resolve(neutral.color),resolve(neutral.backgroundColor));
 for(const bg of backgrounds){pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);pair(resolve(styles['.nex-op-info'].color),bg);}
 const stage=styles['.nex-op-filter-count'];pair(resolve(stage.color),resolve(stage.backgroundColor));
 for(const role of ['info','warning']){const ring=resolve(styles['.nex-op-status-ring-'+role]['--tw-ring-color']);assert.equal(ring,t['--nex-color-'+role]);pair(ring,surface,3);pair(ring,t['--nex-color-'+role+'-soft'],3);}
 pair(resolve(styles['.group:hover .nex-op-portfolio-arrow-hover'].color),resolve(styles['.nex-op-collab-option-hover:enabled:hover'].backgroundColor),3);
});
test('MEPA participation decision and summary preserve exact non-presentation fingerprints and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after'),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after'),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|from|via|to)-(?:slate|neutral|red|amber|emerald|blue|white)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('MEPA decision fingerprints reject changed outcomes, evidence, handlers, permissions and geometry',()=>{
 for(const [f,from,to] of [
 [decisionFile,'reasons.slice(0, 3)','reasons.slice(0, 1)'],[decisionFile,'disabled={!canEvaluate || loading === "participation-evaluate"}','disabled={false}'],[decisionFile,'onClick={onRefresh}','onClick={onToggleDetails}'],[decisionFile,'xl:grid-cols-2','xl:grid-cols-3'],
 [summaryFile,'outcome === "SCARTARE"','outcome === "APPROFONDIRE"'],[summaryFile,'left.priority - right.priority','right.priority - left.priority'],[summaryFile,'Math.round(projection.evidenceCoverage.coveragePct)','Math.floor(projection.evidenceCoverage.coveragePct)'],[summaryFile,'setQualityOpen((current) => !current)','setQualityOpen(true)'],[summaryFile,'compact && canOpenChecklist && onOpenChecklist','compact && onOpenChecklist'],
 ]){const s=read(f),changed=s.replace(from,to);assert.notEqual(s,changed,f);const h=contracts[f];let got;try{got=fingerprint(f,changed,h.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256,f);}
});
test('MEPA decision and summary retain outcome taxonomy, stage path and explicit action contracts',()=>{
 const a=read(decisionFile),b=read(summaryFile);
 for(const [state,role] of Object.entries({positive:'success',attention:'warning',negative:'danger',neutral:'neutral'})){
  assert.match(a,new RegExp(state+': \\{[\\s\\S]*?badge: "nex-op-status-'+role+'"'));
  assert.ok(b.includes('badge: "nex-op-status-'+role+'"'));
 }
 assert.match(a,/status === "READY"/);assert.match(a,/status === "BLOCKED"/);assert.match(a,/status === "REVIEW"/);
 assert.match(a,/onClick=\{handlePrimaryAction\}/);assert.match(a,/disabled=\{!canEvaluate \|\| loading === "participation-evaluate"\}/);
 assert.match(b,/ring-1 nex-op-status-ring-info/);assert.match(b,/nex-op-filter-count/);assert.match(b,/ring-1 nex-op-status-ring-warning/);assert.match(b,/onClick=\{onOpenChecklist\}/);assert.match(b,/\["YES", "PROBABLY_YES"\]\.includes/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared MEPA decision status, ring and hover selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-neutral','.nex-op-status-ring-info','.nex-op-status-ring-warning','.nex-op-collab-option-hover:enabled:hover','.nex-op-portfolio-arrow-hover','.nex-op-filter-count'])assert.ok(markup.includes(key),key);
});
