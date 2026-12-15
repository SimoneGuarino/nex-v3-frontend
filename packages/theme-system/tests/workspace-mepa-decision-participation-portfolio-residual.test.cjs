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
function fingerprint(f,body,changes,side,comments=[]){body=require('./fd-rollout-contract.cjs').undoRollout(f,body);body=body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/decision/DecisionTab.tsx": {
    "sha256": "afcb847eecb6dcd13b298d8ade93319fd5d7b03995a3df68623b399bfb2dda15",
    "changes": [
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"bg-purple-50 text-purple-700 ring-purple-100 dark:bg-purple-950/40 dark:text-purple-200 dark:ring-purple-900\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-950 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"rounded-[2rem] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 98,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-black uppercase tracking-[0.16em] nex-op-secondary\""
      },
      {
        "i": 102,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 103,
        "kind": "StringLiteral",
        "before": "\"mt-4 text-xl font-black text-slate-950 dark:text-neutral-50\"",
        "after": "\"mt-4 text-xl font-black nex-op-text\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 max-w-4xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-neutral-800\"",
        "after": "\"mt-5 flex flex-wrap items-center justify-between gap-3 border-t nex-op-border pt-4\""
      },
      {
        "i": 115,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"rounded-[2rem] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 125,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 rounded-xl bg-slate-100 p-2 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200\"",
        "after": "\"mt-0.5 rounded-xl nex-op-panel-subtle p-2 nex-op-secondary\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-slate-950 dark:text-neutral-50\"",
        "after": "\"text-sm font-black nex-op-text\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 px-4 py-3 dark:border-neutral-800\"",
        "after": "\"flex flex-wrap items-center justify-between gap-3 rounded-2xl border nex-op-border px-4 py-3\""
      },
      {
        "i": 133,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-black uppercase tracking-wide text-slate-400\"",
        "after": "\"text-[11px] font-black uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 135,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-semibold text-slate-400\"",
        "after": "\"text-[11px] font-semibold nex-op-secondary\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 139,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] text-slate-400\"",
        "after": "\"mt-1 text-[11px] nex-op-secondary\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"mt-4 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-4 text-sm nex-op-warning\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-amber-100 bg-amber-50/50 p-5 dark:border-amber-900/40 dark:bg-amber-950/10\"",
        "after": "\"rounded-[2rem] border nex-op-panel-warning-border nex-op-panel-warning-bg p-5\""
      },
      {
        "i": 151,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-amber-950 dark:text-amber-100\"",
        "after": "\"text-sm font-black nex-op-warning\""
      },
      {
        "i": 152,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-amber-800/80 dark:text-amber-200/80\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-warning\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-100 bg-white/70 px-4 py-3 dark:border-amber-900/30 dark:bg-neutral-950/50\"",
        "after": "\"rounded-2xl border nex-op-panel-warning-border nex-op-panel-surface px-4 py-3\""
      },
      {
        "i": 156,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 165,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 166,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"rounded-[2rem] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 168,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300\"",
        "after": "\"mt-0.5 rounded-xl nex-op-panel-info-bg p-2 nex-op-info\""
      },
      {
        "i": 170,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-slate-950 dark:text-neutral-50\"",
        "after": "\"text-sm font-black nex-op-text\""
      },
      {
        "i": 171,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 173,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 180,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[11px] font-semibold text-slate-400\"",
        "after": "\"mt-0.5 text-[11px] font-semibold nex-op-secondary\""
      },
      {
        "i": 182,
        "kind": "StringLiteral",
        "before": "\"mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-neutral-800\"",
        "after": "\"mt-4 space-y-2 border-t nex-op-border pt-4\""
      },
      {
        "i": 183,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 px-4 py-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-subtle px-4 py-3\""
      },
      {
        "i": 184,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 186,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 187,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"rounded-[2rem] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 188,
        "kind": "StringLiteral",
        "before": "\"text-sm font-black text-slate-950 dark:text-neutral-50\"",
        "after": "\"text-sm font-black nex-op-text\""
      },
      {
        "i": 189,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 191,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 px-4 py-3 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border px-4 py-3\""
      },
      {
        "i": 193,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 205,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 206,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-white/90 p-5 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"rounded-[2rem] border nex-op-border nex-op-panel-surface p-5\""
      },
      {
        "i": 208,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs font-black uppercase tracking-[0.16em] nex-op-secondary\""
      },
      {
        "i": 209,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-lg font-black text-slate-950 dark:text-neutral-50\"",
        "after": "\"mt-2 text-lg font-black nex-op-text\""
      },
      {
        "i": 216,
        "kind": "StringLiteral",
        "before": "\"mt-1 max-w-3xl text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 max-w-3xl text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 217,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 234,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20\"",
        "after": "\"mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-4\""
      },
      {
        "i": 236,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 h-4 w-4 rounded border-amber-300 text-blue-600 focus:ring-blue-500\"",
        "after": "\"mt-0.5 h-4 w-4 rounded nex-op-panel-warning-border nex-op-native-choice nex-op-focus\""
      },
      {
        "i": 237,
        "kind": "StringLiteral",
        "before": "\"text-xs leading-5 text-amber-900 dark:text-amber-100\"",
        "after": "\"text-xs leading-5 nex-op-warning\""
      },
      {
        "i": 257,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/ParticipationPortfolioPanel.tsx": {
    "sha256": "c4a10c114b7a54c5d68552e42eb5845764baa954360a2b43f73c5b419d5287ba",
    "changes": [
      {
        "i": 11,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"rounded-[28px] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300\"",
        "after": "\"rounded-[28px] border nex-op-panel-warning-border nex-op-panel-warning-bg p-5 text-sm nex-op-warning\""
      },
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"h-40 animate-pulse rounded-[28px] bg-slate-100 dark:bg-neutral-900\"",
        "after": "\"h-40 animate-pulse rounded-[28px] nex-op-panel-subtle\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-[28px] border border-white/70 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"overflow-hidden rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-blue-700 dark:bg-blue-950/40 dark:text-blue-300\"",
        "after": "\"inline-flex items-center gap-2 rounded-full nex-op-panel-info-bg px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] nex-op-info\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xl font-bold text-slate-950 dark:text-white\"",
        "after": "\"mt-3 text-xl font-bold nex-op-text\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"mt-1 max-w-3xl text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 max-w-3xl text-sm nex-op-secondary\""
      },
      {
        "i": 46,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xl font-bold text-slate-900 dark:text-white\"",
        "after": "\"mt-1 text-xl font-bold nex-op-text\""
      },
      {
        "i": 51,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 54,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs opacity-80\"",
        "after": "\"mt-1 text-xs\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/55 px-3 py-2 dark:bg-black/20\"",
        "after": "\"rounded-2xl nex-op-panel-surface px-3 py-2\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"text-[9px] font-bold uppercase tracking-[0.08em] opacity-70\"",
        "after": "\"text-[9px] font-bold uppercase tracking-[0.08em]\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"mt-5 overflow-x-auto rounded-2xl border border-slate-100 dark:border-neutral-800\"",
        "after": "\"mt-5 overflow-x-auto rounded-2xl border nex-op-border\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"bg-slate-50 text-[10px] uppercase tracking-[0.08em] text-slate-400 dark:bg-neutral-950\"",
        "after": "\"nex-op-panel-subtle text-[10px] uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 93,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer border-t border-slate-100 transition hover:bg-slate-50/80 dark:border-neutral-800 dark:hover:bg-neutral-950/70\"",
        "after": "\"cursor-pointer border-t nex-op-border transition nex-op-hover\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"max-w-[320px] truncate font-semibold text-slate-900 dark:text-white\"",
        "after": "\"max-w-[320px] truncate font-semibold nex-op-text\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 110,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300\"",
        "after": "\"nex-op-status-warning\""
      }
    ]
  }
};

const [decisionFile,portfolioFile]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA decision and participation portfolio ${mode}/${accent}: outcome, readiness, native focus and report contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor),hover=resolve(styles['.nex-op-hover:hover'].backgroundColor);
 const backgrounds=[surface,subtle,hover,t['--nex-color-bg-app']];
 for(const role of ['info','success','warning','danger','neutral']){
  const badge=styles['.nex-op-status-'+role],bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,surface);if(role!=='neutral'){
   assert.equal(bg,resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));assert.equal(resolve(badge.borderColor),resolve(styles['.nex-op-panel-'+role+'-border'].borderColor));assert.equal(resolve(badge['--tw-ring-color']),resolve(badge.borderColor));pair(fg,surface,3);
  }
 }
 for(const bg of backgrounds){pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);}
 const warning=resolve(styles['.nex-op-panel-warning-bg'].backgroundColor), info=resolve(styles['.nex-op-panel-info-bg'].backgroundColor);
 pair(resolve(styles['.nex-op-warning'].color),warning);pair(resolve(styles['.nex-op-info'].color),info);pair(resolve(styles['.nex-op-info'].color),surface,3);
 // Focus and native checkbox accent use the canonical accent, not the original blue.
 const focus=styles['.nex-op-focus:focus-visible'].outline;assert.equal(focus,'2px solid var(--nex-color-focus-ring)');assert.equal(resolve(styles['.nex-op-native-choice'].accentColor),t['--nex-color-accent']);
 pair(t['--nex-color-focus-ring'],warning,3);pair(t['--nex-color-focus-ring'],surface,3);
});
test('MEPA DecisionTab and ParticipationPortfolioPanel preserve complete non-presentation fingerprints and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after'),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after'),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring)-(?:slate|neutral|red|amber|emerald|blue|purple|white|black)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('MEPA decision and portfolio fingerprints reject decision, authorization, report, data and geometry mutations',()=>{
 for(const [f,from,to] of [
 [decisionFile,'if (trimmed.length < 5) return;','if (trimmed.length < 1) return;'],[decisionFile,'overrideAcknowledged: nextDecision === "GO" ? overrideAcknowledged : false','overrideAcknowledged: true'],[decisionFile,'disabled={loading || (needsOverride && !overrideAcknowledged)}','disabled={loading}'],[decisionFile,'onClick={() => submit("GO")}','onClick={() => submit("NO_GO")}'],[decisionFile,'case "ON_HOLD":','case "READY":'],
 [portfolioFile,'{canQualify ? (','{true ? ('],[portfolioFile,'{canFinalize ? (','{true ? ('],[portfolioFile,'portfolio.items.length < 3','portfolio.items.length < 1'],[portfolioFile,'portfolio.items.slice(0, 20)','portfolio.items.slice(0, 200)'],[portfolioFile,'onOpenTender(item.tenderId)','onOpenTender(item.title)'],[portfolioFile,'report.reportMarkdown','report.qualificationId'],[portfolioFile,'min-w-[980px]','min-w-[480px]'],
 ]){const s=read(f),changed=s.replace(from,to);assert.notEqual(s,changed,f);const h=contracts[f];let got;try{got=fingerprint(f,changed,h.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256,f);}
});
test('MEPA formal decision, qualification and final report retain explicit status and native checkbox contracts',()=>{
 const a=read(decisionFile),b=read(portfolioFile);
 for(const [tone,role] of Object.entries({emerald:'success',amber:'warning',red:'danger',blue:'info',slate:'neutral',purple:'neutral'}))assert.match(a,new RegExp(tone+':\\s*"nex-op-status-'+role+'"'));
 assert.match(a,/case "ON_HOLD":\s*return "purple"/);assert.match(a,/case "ON_HOLD":\s*return "ON HOLD"/);
 assert.match(a,/type="checkbox"\s*checked=\{overrideAcknowledged\}/);assert.match(a,/nex-op-panel-warning-border nex-op-native-choice nex-op-focus/);
 assert.match(a,/if \(trimmed.length < 5\) return;/);assert.match(a,/disabled=\{loading \|\| \(needsOverride && !overrideAcknowledged\)\}/);
 assert.match(b,/if \(status === "FAIL"\) \{\s*return "nex-op-status-danger"/);assert.match(b,/if \(status === "PASS_WITH_REVIEW"\) \{\s*return "nex-op-status-warning"/);assert.match(b,/return "nex-op-status-success"/);
 assert.match(b,/item.readiness === "QUALIFIED"\s*\? "nex-op-status-success"\s*: item.readiness === "STALE"\s*\? "nex-op-status-danger"\s*: "nex-op-status-warning"/);
 assert.match(b,/onClick=\{\(\) => downloadFinalReport\(finalAcceptance\)\}/);assert.doesNotMatch(b,/opacity-(?:70|80)\b/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits decision and participation portfolio shared status, native focus and hover selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-neutral','.nex-op-status-info','.nex-op-native-choice','.nex-op-focus:focus-visible','.nex-op-hover:hover','.nex-op-panel-surface'])assert.ok(markup.includes(key),key);
});
