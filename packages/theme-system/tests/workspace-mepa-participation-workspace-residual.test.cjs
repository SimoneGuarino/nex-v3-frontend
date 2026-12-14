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
  "apps/nex-legacy/src/layouts/mepaTools/features/participation/ParticipationTab.tsx": {
    "sha256": "a76675c2007813d18e1a88cef93b56f12369bcd3ce91c706bf67b23cb56a7f04",
    "changes": [
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white dark:border-emerald-900/60 dark:from-emerald-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-success-border nex-op-panel-success-bg\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white dark:border-amber-900/60 dark:from-amber-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-gradient-to-br from-red-50 via-white to-white dark:border-red-900/60 dark:from-red-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-danger-border nex-op-panel-danger-bg\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"border-blue-200 bg-gradient-to-br from-blue-50 via-white to-white dark:border-blue-900/60 dark:from-blue-950/35 dark:via-neutral-900 dark:to-neutral-900\"",
        "after": "\"nex-op-panel-info-border nex-op-panel-info-bg\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"rounded-[26px] border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400\"",
        "after": "\"rounded-[26px] border border-dashed nex-op-border nex-op-panel-subtle p-5 text-sm nex-op-secondary\""
      },
      {
        "i": 70,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 72,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-lg font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"mt-3 text-lg font-semibold nex-op-text\""
      },
      {
        "i": 73,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary\""
      },
      {
        "i": 81,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"mt-3 rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 97,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 99,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20\"",
        "after": "\"mt-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-warning\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 110,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 115,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-xs font-semibold nex-op-text\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-secondary\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 118,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 121,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 122,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-xs font-semibold nex-op-text\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 129,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-600 dark:text-emerald-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-panel-success-text\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 131,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 133,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-amber-600 dark:text-amber-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-warning\""
      },
      {
        "i": 134,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 135,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 136,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 152,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 153,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 154,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-1 text-xs font-semibold nex-op-text\""
      },
      {
        "i": 162,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20\"",
        "after": "\"mt-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 163,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-warning\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 168,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 169,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 172,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 175,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 176,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-600 dark:text-emerald-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-panel-success-text\""
      },
      {
        "i": 177,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3\""
      },
      {
        "i": 180,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-amber-600 dark:text-amber-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-warning\""
      },
      {
        "i": 181,
        "kind": "StringLiteral",
        "before": "\"mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 space-y-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 182,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 183,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 186,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-blue-100 bg-blue-50 p-3 text-sm leading-6 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200\"",
        "after": "\"rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg p-3 text-sm leading-6 nex-op-info\""
      },
      {
        "i": 188,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 194,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 p-3 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border p-3\""
      },
      {
        "i": 195,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 199,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 200,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-neutral-950 dark:text-neutral-400\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3 text-xs nex-op-secondary\""
      },
      {
        "i": 201,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 205,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 p-3 dark:border-neutral-800\"",
        "after": "\"rounded-2xl border nex-op-border p-3\""
      },
      {
        "i": 206,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-700 dark:text-neutral-200\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 207,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 208,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-neutral-950 dark:text-neutral-400\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3 text-xs nex-op-secondary\""
      },
      {
        "i": 209,
        "kind": "StringLiteral",
        "before": "\"rounded-[24px] border border-slate-200 bg-slate-50 p-4 dark:border-neutral-700 dark:bg-neutral-950\"",
        "after": "\"rounded-[24px] border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 210,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 211,
        "kind": "StringLiteral",
        "before": "\"mt-3 block text-xs font-semibold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 block text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 213,
        "kind": "StringLiteral",
        "before": "\"mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200\"",
        "after": "\"mt-1 w-full rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text outline-none nex-op-profile-ring-color focus:ring-2 nex-op-collab-placeholder\""
      },
      {
        "i": 214,
        "kind": "StringLiteral",
        "before": "\"mt-3 block text-xs font-semibold text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-3 block text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 216,
        "kind": "StringLiteral",
        "before": "\"mt-1 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200\"",
        "after": "\"mt-1 w-full resize-y rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text outline-none nex-op-profile-ring-color focus:ring-2 nex-op-collab-placeholder\""
      },
      {
        "i": 218,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-red-600 dark:text-red-300\"",
        "after": "\"mt-2 text-xs nex-op-danger\""
      },
      {
        "i": 259,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 264,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 265,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-lg font-bold text-slate-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-lg font-bold nex-op-text\""
      },
      {
        "i": 281,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-white/75 p-3 ring-1 ring-slate-100 dark:bg-neutral-900/70 dark:ring-neutral-800\"",
        "after": "\"rounded-2xl nex-op-panel-surface p-3 ring-1 nex-op-status-ring-neutral\""
      },
      {
        "i": 282,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 283,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-bold nex-op-text\""
      },
      {
        "i": 284,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20\"",
        "after": "\"mt-4 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 285,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-warning\""
      },
      {
        "i": 287,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 ring-1 ring-amber-100 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-amber-900/50\"",
        "after": "\"rounded-full nex-op-panel-surface px-2.5 py-1 text-[10px] font-semibold nex-op-secondary ring-1 nex-op-status-ring-warning\""
      },
      {
        "i": 290,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 295,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100\"",
        "after": "\"w-full rounded-2xl border nex-op-border nex-op-panel-surface px-3 py-2.5 text-sm outline-none transition nex-op-profile-field-focus nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 297,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 303,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100\"",
        "after": "\"w-full rounded-2xl border nex-op-border nex-op-panel-surface px-3 py-2.5 text-sm outline-none transition nex-op-profile-field-focus nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 305,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 311,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100\"",
        "after": "\"w-full rounded-2xl border nex-op-border nex-op-panel-surface px-3 py-2.5 text-sm outline-none transition nex-op-profile-field-focus nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 314,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 315,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 321,
        "kind": "StringLiteral",
        "before": "\"grid grid-cols-1 gap-3 rounded-[22px] border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950 md:grid-cols-[1.05fr_1.25fr_0.7fr_1.25fr_auto]\"",
        "after": "\"grid grid-cols-1 gap-3 rounded-[22px] border nex-op-border nex-op-panel-subtle p-3 md:grid-cols-[1.05fr_1.25fr_0.7fr_1.25fr_auto]\""
      },
      {
        "i": 322,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 324,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 329,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 331,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 339,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-neutral-700 dark:text-neutral-400\"",
        "after": "\"rounded-2xl border border-dashed nex-op-border p-4 text-sm nex-op-secondary\""
      },
      {
        "i": 341,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 343,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100\"",
        "after": "\"w-full rounded-2xl border nex-op-border nex-op-panel-surface px-3 py-2.5 text-sm outline-none transition nex-op-profile-field-focus nex-op-text nex-op-collab-placeholder\""
      },
      {
        "i": 382,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 385,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200\"",
        "after": "\"rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3 text-xs leading-5 nex-op-warning\""
      },
      {
        "i": 396,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-3 rounded-[24px] border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"flex flex-col gap-3 rounded-[24px] border nex-op-border nex-op-panel-subtle p-4 sm:flex-row sm:items-center sm:justify-between\""
      },
      {
        "i": 397,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 398,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 399,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 415,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 417,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 418,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 420,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 421,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 424,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 425,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 428,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl nex-op-panel-subtle p-3\""
      },
      {
        "i": 429,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 432,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 text-xs nex-op-secondary\""
      },
      {
        "i": 433,
        "kind": "StringLiteral",
        "before": "\"mt-4 overflow-hidden rounded-2xl border border-slate-100 dark:border-neutral-800\"",
        "after": "\"mt-4 overflow-hidden rounded-2xl border nex-op-border\""
      },
      {
        "i": 434,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-1 border-t border-slate-100 px-3 py-2 first:border-t-0 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800\"",
        "after": "\"flex flex-col gap-1 border-t nex-op-border px-3 py-2 first:border-t-0 sm:flex-row sm:items-center sm:justify-between\""
      },
      {
        "i": 435,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-xs font-semibold nex-op-text\""
      },
      {
        "i": 436,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "i": 440,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-slate-400\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "i": 441,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-xs text-slate-400\"",
        "after": "\"mt-3 text-xs nex-op-secondary\""
      },
      {
        "i": 444,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 447,
        "kind": "StringLiteral",
        "before": "\"text-emerald-600 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 449,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 451,
        "kind": "StringLiteral",
        "before": "\"text-red-600 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 453,
        "kind": "StringLiteral",
        "before": "\"text-slate-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 455,
        "kind": "StringLiteral",
        "before": "\"text-red-700 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 459,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 460,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 461,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 464,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-4 flex flex-wrap items-center gap-2 text-xs nex-op-secondary\""
      },
      {
        "i": 465,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 468,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-red-600 dark:text-red-300\"",
        "after": "\"font-semibold nex-op-danger\""
      },
      {
        "i": 471,
        "kind": "StringLiteral",
        "before": "\"text-amber-500\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 474,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 476,
        "kind": "StringLiteral",
        "before": "\"text-slate-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 478,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 480,
        "kind": "StringLiteral",
        "before": "\"text-red-700 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 482,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 484,
        "kind": "StringLiteral",
        "before": "\"text-slate-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 485,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 486,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 489,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-4 flex flex-wrap gap-2 text-xs nex-op-secondary\""
      },
      {
        "i": 492,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 495,
        "kind": "StringLiteral",
        "before": "\"text-emerald-600 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 497,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 499,
        "kind": "StringLiteral",
        "before": "\"text-red-700 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 501,
        "kind": "StringLiteral",
        "before": "\"text-slate-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 503,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 507,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 508,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 509,
        "kind": "StringLiteral",
        "before": "\"text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 512,
        "kind": "StringLiteral",
        "before": "\"mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-4 flex flex-wrap gap-2 text-xs nex-op-secondary\""
      },
      {
        "i": 516,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 520,
        "kind": "StringLiteral",
        "before": "\"border-blue-400 bg-blue-50 shadow-sm dark:border-blue-600 dark:bg-blue-950/25\"",
        "after": "\"nex-op-portfolio-selected nex-op-panel-selected shadow-sm\""
      },
      {
        "i": 521,
        "kind": "StringLiteral",
        "before": "\"border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-profile-border-hover hover:shadow-sm\""
      },
      {
        "i": 524,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-bold nex-op-text\""
      },
      {
        "i": 525,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 528,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400\"",
        "after": "\"mt-3 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-secondary\""
      },
      {
        "i": 534,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 537,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-600 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 538,
        "kind": "StringLiteral",
        "before": "\"border-blue-100 bg-blue-50/70 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 545,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400\"",
        "after": "\"pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 nex-op-secondary\""
      },
      {
        "i": 548,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-blue-600 dark:focus:ring-blue-950\"",
        "after": "\"w-full rounded-2xl border nex-op-border nex-op-panel-surface py-2.5 pl-10 pr-3 text-sm nex-op-text outline-none transition nex-op-collab-placeholder nex-op-profile-field-focus focus:ring-2 nex-op-profile-ring-color\""
      },
      {
        "i": 577,
        "kind": "StringLiteral",
        "before": "\"border-blue-400 bg-blue-50 dark:border-blue-600 dark:bg-blue-950/25\"",
        "after": "\"nex-op-portfolio-selected nex-op-panel-selected\""
      },
      {
        "i": 578,
        "kind": "StringLiteral",
        "before": "\"border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700 dark:hover:bg-neutral-950\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-profile-border-hover nex-op-hover\""
      },
      {
        "i": 583,
        "kind": "StringLiteral",
        "before": "\"min-w-0 flex-1 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"min-w-0 flex-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 586,
        "kind": "StringLiteral",
        "before": "\"mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 line-clamp-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 587,
        "kind": "StringLiteral",
        "before": "\"mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.07em] text-slate-400\"",
        "after": "\"mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.07em] nex-op-secondary\""
      },
      {
        "i": 590,
        "kind": "StringLiteral",
        "before": "\"border-blue-300 bg-blue-50/60 dark:border-blue-700 dark:bg-blue-950/20\"",
        "after": "\"nex-op-portfolio-selected nex-op-panel-selected\""
      },
      {
        "i": 591,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 594,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-start gap-3 p-3 text-left hover:bg-slate-50 dark:hover:bg-neutral-950\"",
        "after": "\"flex w-full items-start gap-3 p-3 text-left nex-op-hover\""
      },
      {
        "i": 595,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 nex-op-status-warning\""
      },
      {
        "i": 600,
        "kind": "StringLiteral",
        "before": "\"min-w-0 flex-1 text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"min-w-0 flex-1 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 601,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-slate-600 ring-1 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ring-1 nex-op-status-neutral\""
      },
      {
        "i": 604,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 605,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs font-medium text-blue-700 dark:text-blue-300\"",
        "after": "\"mt-2 text-xs font-medium nex-op-info\""
      },
      {
        "i": 606,
        "kind": "StringLiteral",
        "before": "\"space-y-2 border-t border-slate-100 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-950/50\"",
        "after": "\"space-y-2 border-t nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 609,
        "kind": "StringLiteral",
        "before": "\"border-blue-400 bg-white dark:border-blue-600 dark:bg-neutral-900\"",
        "after": "\"nex-op-portfolio-selected nex-op-panel-surface\""
      },
      {
        "i": 610,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-white hover:border-slate-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-profile-border-hover\""
      },
      {
        "i": 614,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-700 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 617,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 618,
        "kind": "StringLiteral",
        "before": "\"shrink-0 text-[10px] font-bold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-300\"",
        "after": "\"shrink-0 text-[10px] font-bold uppercase tracking-[0.08em] nex-op-accent\""
      },
      {
        "i": 622,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      }
    ]
  }
};

const [file]=Object.keys(contracts);const contract=contracts[file];
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA participation workspace ${mode}/${accent}: evidence, economic inputs, selection and native focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor),hover=resolve(styles['.nex-op-hover:hover'].backgroundColor),selected=resolve(styles['.nex-op-panel-selected'].backgroundColor);
 const backgrounds=[surface,subtle,hover,selected,t['--nex-color-bg-app']];
 for(const role of ['info','success','warning','danger','neutral']){
  const badge=styles['.nex-op-status-'+role],bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,surface);if(role!=='neutral'){
   assert.equal(bg,resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));assert.equal(resolve(badge.borderColor),resolve(styles['.nex-op-panel-'+role+'-border'].borderColor));assert.equal(resolve(badge['--tw-ring-color']),resolve(badge.borderColor));backgrounds.push(bg);
  }
 }
 for(const bg of backgrounds){pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);}
 for(const role of ['info','warning','danger'])for(const bg of [surface,subtle,selected])pair(resolve(styles['.nex-op-'+role].color),bg);
 for(const bg of [surface,subtle,selected])pair(resolve(styles['.nex-op-panel-success-text'].color),bg);
 pair(resolve(styles['.nex-op-accent'].color),surface);pair(resolve(styles['.nex-op-panel-selected'].color),selected);
 const selection=resolve(styles['.nex-op-portfolio-selected'].borderColor),focus=resolve(styles['.nex-op-profile-field-focus:focus'].borderColor);
 assert.equal(selection,t['--nex-color-accent']);assert.equal(focus,t['--nex-color-focus-ring']);assert.equal(resolve(styles['.nex-op-profile-ring-color:focus']['--tw-ring-color']),focus);pair(selection,surface,3);pair(selection,selected,3);pair(focus,surface,3);pair(focus,subtle,3);
 pair(resolve(styles['.nex-op-collab-placeholder::placeholder'].color),surface);assert.equal(styles['.nex-op-collab-placeholder::placeholder'].opacity,'1');
});
test('MEPA participation workspace retains entire non-presentation source, approved literals and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 const s=read(file);assert.equal(contract.changes.length,201);assert.equal(fingerprint(file,s,contract.changes,'after'),contract.sha256);assert.equal(fingerprint(file,s.replace(/\n/g,'\r\n'),contract.changes,'after'),contract.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|from|via|to)-(?:slate|neutral|red|amber|emerald|blue|purple|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);assert.doesNotMatch(s,/bg-gradient-to-br/);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
});
test('MEPA participation workspace fingerprint rejects permission, economic validation, review, filters, navigation and geometry mutations',()=>{
 for(const [from,to] of [
 ['requirement.userCanOverride !== false','true'],['canReviewParticipation\n                                ? onUpdateParticipationRequirements','true\n                                ? onUpdateParticipationRequirements'],['canManageParticipationEconomic\n                            ? onUpdateParticipationEconomicInputs','true\n                            ? onUpdateParticipationEconomicInputs'],['status === "NOT_SATISFIED" && note.trim().length < 5','status === "NOT_SATISFIED" && note.trim().length < 1'],['status: status === "AUTOMATIC" ? null : status','status: status === "AUTOMATIC" ? "UNKNOWN" : status'],['Number(item.amount) >= 0','Number(item.amount) > 0'],['Number(item.amount) > 0 || item.note.trim().length >= 5','Number(item.amount) > 0 || item.note.trim().length >= 1'],['validCosts.length !== costItems.length','false'],['currency: "EUR"','currency: "USD"'],['setSelectedGate(active ? null : gate.key)','setSelectedGate(gate.key)'],['setSearchTerm(event.target.value)','setSearchTerm("")'],['setFilter(key)','setFilter("ALL")'],['toggleRequirementGroup(group.key)','toggleRequirementGroup("all")'],['setActiveTab?.("adminDossier")','setActiveTab?.("decision")'],['xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]','xl:grid-cols-1'],
 ]){const s=read(file),changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=fingerprint(file,changed,contract.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,contract.sha256,from);}
});
test('MEPA participation workspace preserves status choices, review permissions and economic payload while selection uses accent',()=>{
 const s=read(file);
 for(const [tone,role] of Object.entries({emerald:'success',amber:'warning',red:'danger',blue:'info',slate:'neutral'}))assert.match(s,new RegExp(tone+':\\s*"nex-op-status-'+role+'"'));
 for(const status of ['AUTOMATIC','SATISFIED','REVIEW_REQUIRED','NOT_SATISFIED','UNKNOWN','NOT_APPLICABLE'])assert.match(s,new RegExp('value: "'+status+'"'));
 assert.match(s,/requirement.userCanOverride !== false/);assert.match(s,/canReviewParticipation\s*\? onUpdateParticipationRequirements\s*: undefined/);assert.match(s,/canManageParticipationEconomic\s*\? onUpdateParticipationEconomicInputs\s*: undefined/);
 assert.match(s,/status: status === "AUTOMATIC" \? null : status/);assert.match(s,/Number\(item.amount\) > 0 \|\| item.note.trim\(\).length >= 5/);assert.match(s,/validCosts.length !== costItems.length/);assert.match(s,/source: "MANUAL"/);
 assert.equal((s.match(/nex-op-portfolio-selected nex-op-panel-selected/g)||[]).length,3);assert.equal((s.match(/nex-op-portfolio-selected nex-op-panel-surface/g)||[]).length,1);assert.match(s,/nex-op-profile-field-focus focus:ring-2 nex-op-profile-ring-color/);assert.match(s,/type="search"/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits participation workspace shared status, selection, native focus and placeholder selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-neutral','.nex-op-status-info','.nex-op-portfolio-selected','.nex-op-panel-selected','.nex-op-profile-field-focus:focus','.nex-op-profile-ring-color:focus','.nex-op-collab-placeholder::placeholder','.nex-op-profile-border-hover:hover','.nex-op-hover:hover'])assert.ok(markup.includes(key),key);
});
