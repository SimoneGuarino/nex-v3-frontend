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
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/OpportunityQualificationOverview.tsx": {
    "sha256": "47a2c667330d4c433adc5321539d6d4a850e5909deeb9a733d0b52ff389405fb",
    "changes": [
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/20\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20\"",
        "after": "\"nex-op-panel-info-border nex-op-panel-info-bg\""
      },
      {
        "i": 24,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 26,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-700 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/50\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[22px] border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200\"",
        "after": "\"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1 text-[10px] font-semibold nex-op-secondary\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] nex-op-info\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xl font-bold leading-tight text-slate-950 sm:text-2xl dark:text-white\"",
        "after": "\"mt-3 text-xl font-bold leading-tight nex-op-text sm:text-2xl\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 max-w-4xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 112,
        "kind": "StringLiteral",
        "before": "\"mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200\"",
        "after": "\"mt-5 flex items-start gap-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-4 nex-op-warning\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/30\"",
        "after": "\"mt-5 rounded-2xl border nex-op-panel-danger-border nex-op-panel-danger-bg p-4\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-red-700 dark:text-red-200\"",
        "after": "\"flex items-center gap-2 nex-op-danger\""
      },
      {
        "i": 124,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-red-700 dark:text-red-200\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-danger\""
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-emerald-100 bg-white p-4 dark:border-emerald-900/50 dark:bg-neutral-900\"",
        "after": "\"rounded-[22px] border nex-op-panel-success-border nex-op-panel-surface p-4\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-emerald-600 dark:text-emerald-300\"",
        "after": "\"h-4 w-4 nex-op-panel-success-text\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-emerald-50/70 p-3 dark:bg-emerald-950/25\"",
        "after": "\"rounded-2xl nex-op-panel-success-bg p-3\""
      },
      {
        "i": 148,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 152,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3 dark:border-neutral-700 dark:bg-neutral-950\"",
        "after": "\"mt-3 rounded-2xl border border-dashed nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 153,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"text-sm font-semibold nex-op-secondary\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 155,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-amber-100 bg-white p-4 dark:border-amber-900/50 dark:bg-neutral-900\"",
        "after": "\"rounded-[22px] border nex-op-panel-warning-border nex-op-panel-surface p-4\""
      },
      {
        "i": 157,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-amber-600 dark:text-amber-300\"",
        "after": "\"h-4 w-4 nex-op-warning\""
      },
      {
        "i": 158,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-amber-50/70 p-3 dark:bg-amber-950/25\"",
        "after": "\"rounded-2xl nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 165,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 167,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 169,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 text-sm nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/PrequalificationOverview.tsx": {
    "sha256": "0ee7cc2045e4f8683b7592a2a0c43bfe98e70adf7b9b6a57dd963cc23d37e961",
    "changes": [
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 24,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50/50 dark:border-red-900/60 dark:bg-red-950/20\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 26,
        "kind": "StringLiteral",
        "before": "\"bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20\"",
        "after": "\"nex-op-panel-info-border nex-op-panel-info-bg\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-700 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/50\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[22px] border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 55,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-extrabold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-extrabold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 60,
        "kind": "StringLiteral",
        "before": "\"rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"rounded-[22px] border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-emerald-600\"",
        "after": "\"h-4 w-4 nex-op-panel-success-text\""
      },
      {
        "i": 65,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-amber-600\"",
        "after": "\"h-4 w-4 nex-op-warning\""
      },
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"h-4 w-4 text-red-600\"",
        "after": "\"h-4 w-4 nex-op-danger\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 70,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-800/70\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 72,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 73,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] nex-op-info\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-lg font-bold text-slate-950 dark:text-white\"",
        "after": "\"mt-2 text-lg font-bold nex-op-text\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-[10px] font-extrabold uppercase tracking-[0.16em] nex-op-info\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xl font-bold leading-tight text-slate-950 sm:text-2xl dark:text-white\"",
        "after": "\"mt-3 text-xl font-bold leading-tight nex-op-text sm:text-2xl\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 max-w-4xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex flex-col gap-3 rounded-[22px] border border-blue-100 bg-white/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/50 dark:bg-neutral-900/70\"",
        "after": "\"mt-4 flex flex-col gap-3 rounded-[22px] border nex-op-panel-info-border nex-op-panel-surface p-4 sm:flex-row sm:items-center sm:justify-between\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"max-w-3xl text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"max-w-3xl text-xs leading-5 nex-op-secondary\""
      }
    ]
  }
};

const base='apps/nex-legacy/src/layouts/mepaTools/features/participation/';
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA qualification ${mode}/${accent}: outcome, confidence and blocker contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor);
 const backgrounds=[surface,subtle];
 for(const role of ['info','success','warning','danger']){
  const badge=styles['.nex-op-status-'+role],bg=resolve(badge.backgroundColor);backgrounds.push(bg);
  assert.equal(bg,resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));
  assert.equal(resolve(badge.borderColor),resolve(styles['.nex-op-panel-'+role+'-border'].borderColor));
  assert.equal(resolve(badge['--tw-ring-color']),resolve(badge.borderColor));pair(resolve(badge.color),bg);pair(resolve(badge.color),surface,3);
 }
 const neutral=styles['.nex-op-status-neutral'];pair(resolve(neutral.color),resolve(neutral.backgroundColor));
 for(const bg of backgrounds){
  pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);pair(resolve(styles['.nex-op-info'].color),bg);
 }
});
test('MEPA opportunity and prequalification sources retain exact non-presentation fingerprints and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after'),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after'),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring)-(?:slate|neutral|red|amber|emerald|blue|white)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('MEPA qualification fingerprints detect changed outcome, metric, threshold and geometry',()=>{
 for(const [file,from,to] of [
 ['OpportunityQualificationOverview.tsx','PRIORITARIA: { label: "Prioritaria", tone: "emerald" }','PRIORITARIA: { label: "Prioritaria", tone: "red" }'],
 ['OpportunityQualificationOverview.tsx','Math.round(weightedFit * 100)','Math.round(weightedFit * 10)'],
 ['OpportunityQualificationOverview.tsx','hardBlockers.slice(0, 3)','hardBlockers.slice(0, 1)'],
 ['OpportunityQualificationOverview.tsx','xl:grid-cols-4','xl:grid-cols-3'],
 ['PrequalificationOverview.tsx','NON_PERCORRIBILE: { label: "Non percorribile", tone: "red" }','NON_PERCORRIBILE: { label: "Non percorribile", tone: "emerald" }'],
 ['PrequalificationOverview.tsx','deadline.status === "OPEN"','deadline.status === "CLOSED"'],
 ['PrequalificationOverview.tsx','onClick={onOpenWorkplan}','onClick={onOpenProducts}'],
 ]){const f=base+file,s=read(f),changed=s.replace(from,to);assert.notEqual(s,changed,f);const h=contracts[f];let got;try{got=fingerprint(f,changed,h.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256,f);}
});
test('MEPA outcome badge taxonomy and explicit projection interactions remain compatible',()=>{
 const a=read(base+'OpportunityQualificationOverview.tsx'),b=read(base+'PrequalificationOverview.tsx');
 for(const s of [a,b]) for(const [tone,role] of Object.entries({emerald:'success',blue:'info',amber:'warning',red:'danger',slate:'neutral'})) assert.match(s,new RegExp(tone+': \\{\\s*badge: "nex-op-status-'+role+'"'));
 assert.match(a,/if \(normalized === "POSITIVE"\) return \{ label: "Favorevole", tone: "emerald"/);assert.match(a,/if \(normalized === "NEGATIVE"\) return \{ label: "Critico", tone: "red"/);assert.match(a,/if \(normalized === "NEUTRAL"\) return \{ label: "Da pesare", tone: "amber"/);
 assert.match(a,/onClick=\{onShowDetails\}/);assert.match(b,/onClick=\{onOpenWorkplan\}/);assert.match(b,/onClick=\{onOpenProducts\}/);assert.match(b,/onClick=\{onOpenDocuments\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared MEPA qualification status and panel selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-info','.nex-op-status-neutral','.nex-op-panel-surface','.nex-op-panel-success-bg','.nex-op-panel-danger-border'])assert.ok(markup.includes(key),key);
});
