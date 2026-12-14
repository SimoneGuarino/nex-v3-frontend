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
  "apps/nex-legacy/src/layouts/mepaTools/features/collaboration/TenderDelegationsPanel.tsx": {
    "sha256": "a5a2dc830a3a95da82d87e0b416a7e3d6f076605df3051f29a87f8d287246d36",
    "changes": [
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"ml-1 text-sm font-normal text-slate-500\"",
        "after": "\"ml-1 text-sm font-normal nex-op-secondary\""
      },
      {
        "i": 124,
        "kind": "StringLiteral",
        "before": "\"space-y-4 text-slate-900 dark:text-slate-100\"",
        "after": "\"space-y-4 nex-op-text\""
      },
      {
        "i": 125,
        "kind": "StringLiteral",
        "before": "\"flex gap-2 rounded-xl bg-slate-100 p-3 text-sm dark:bg-neutral-800\"",
        "after": "\"flex gap-2 rounded-xl nex-op-panel-subtle p-3 text-sm\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-300\"",
        "after": "\"rounded-xl nex-op-status-danger p-3 text-sm\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-300\"",
        "after": "\"rounded-xl nex-op-status-success p-3 text-sm\""
      },
      {
        "i": 134,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300\"",
        "after": "\"rounded-xl nex-op-status-warning p-3 text-sm\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 144,
        "kind": "StringLiteral",
        "before": "\"flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-neutral-800\"",
        "after": "\"flex gap-1 rounded-xl nex-op-panel-subtle p-1\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "'!bg-white !text-slate-900 dark:!bg-neutral-700 dark:!text-white shadow-sm'",
        "after": "'nex-op-mepa-delegation-segment shadow-sm'"
      },
      {
        "i": 176,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 180,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 p-3 text-sm dark:border-neutral-700\"",
        "after": "\"rounded-2xl border nex-op-border p-3 text-sm\""
      },
      {
        "i": 182,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-neutral-800 dark:text-slate-300\"",
        "after": "\"rounded-full nex-op-status-neutral px-2 py-1 text-xs font-medium\""
      },
      {
        "i": 187,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 195,
        "kind": "StringLiteral",
        "before": "\"mt-2 border-t border-slate-100 pt-2 dark:border-neutral-700\"",
        "after": "\"mt-2 border-t nex-op-border pt-2\""
      },
      {
        "i": 212,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-dashed p-4 text-center text-sm text-slate-500\"",
        "after": "\"rounded-xl border nex-op-border border-dashed p-4 text-center text-sm nex-op-secondary\""
      },
      {
        "i": 217,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-slate-200 p-3 dark:border-neutral-700\"",
        "after": "\"rounded-2xl border nex-op-border p-3\""
      },
      {
        "i": 230,
        "kind": "StringLiteral",
        "before": "\"grid grid-cols-7 gap-1 text-center text-xs text-slate-500\"",
        "after": "\"grid grid-cols-7 gap-1 text-center text-xs nex-op-secondary\""
      },
      {
        "i": 240,
        "kind": "StringLiteral",
        "before": "'border-blue-200 bg-blue-50 dark:bg-blue-950/30'",
        "after": "'nex-op-status-info'"
      },
      {
        "i": 241,
        "kind": "StringLiteral",
        "before": "'border-slate-100 dark:border-neutral-700'",
        "after": "'nex-op-border'"
      },
      {
        "i": 243,
        "kind": "StringLiteral",
        "before": "\"block text-blue-700\"",
        "after": "\"block nex-op-info\""
      },
      {
        "i": 244,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-500\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 246,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 258,
        "kind": "StringLiteral",
        "before": "\"hidden self-center text-slate-400 sm:block\"",
        "after": "\"hidden self-center nex-op-muted sm:block\""
      },
      {
        "i": 266,
        "kind": "StringLiteral",
        "before": "\"space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700\"",
        "after": "\"space-y-3 border-t nex-op-border pt-4\""
      },
      {
        "i": 275,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 277,
        "kind": "StringLiteral",
        "before": "\"text-xs text-rose-600\"",
        "after": "\"text-xs nex-op-danger\""
      },
      {
        "i": 278,
        "kind": "StringLiteral",
        "before": "\"space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700\"",
        "after": "\"space-y-3 border-t nex-op-border pt-4\""
      },
      {
        "i": 290,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 291,
        "kind": "StringLiteral",
        "before": "\"space-y-2 rounded-xl border border-slate-200 p-3 dark:border-neutral-700\"",
        "after": "\"space-y-2 rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 294,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 300,
        "kind": "StringLiteral",
        "before": "\"text-xs text-rose-600\"",
        "after": "\"text-xs nex-op-danger\""
      },
      {
        "i": 302,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 307,
        "kind": "StringLiteral",
        "before": "\"block break-words text-xs text-slate-600 dark:text-slate-300\"",
        "after": "\"block break-words text-xs nex-op-secondary\""
      },
      {
        "i": 309,
        "kind": "StringLiteral",
        "before": "\"py-3 text-xs text-slate-500\"",
        "after": "\"py-3 text-xs nex-op-secondary\""
      },
      {
        "i": 317,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 318,
        "kind": "StringLiteral",
        "before": "\"space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700\"",
        "after": "\"space-y-3 border-t nex-op-border pt-4\""
      },
      {
        "i": 323,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-slate-50 p-3 text-sm dark:bg-neutral-800\"",
        "after": "\"rounded-xl nex-op-panel-subtle p-3 text-sm\""
      },
      {
        "i": 324,
        "kind": "StringLiteral",
        "before": "\"mb-2 text-xs font-semibold text-slate-500\"",
        "after": "\"mb-2 text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 327,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 328,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 333,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 337,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 339,
        "kind": "StringLiteral",
        "before": "'border-blue-300 bg-blue-50/40 dark:border-blue-800 dark:bg-blue-950/20'",
        "after": "'nex-op-status-accent'"
      },
      {
        "i": 340,
        "kind": "StringLiteral",
        "before": "'border-slate-200 dark:border-neutral-700'",
        "after": "'nex-op-border'"
      },
      {
        "i": 343,
        "kind": "StringLiteral",
        "before": "\"shrink-0 text-blue-600\"",
        "after": "\"shrink-0 nex-op-accent\""
      },
      {
        "i": 351,
        "kind": "StringLiteral",
        "before": "\"mt-1 break-all text-xs text-slate-500\"",
        "after": "\"mt-1 break-all text-xs nex-op-secondary\""
      },
      {
        "i": 352,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs font-medium text-blue-700 dark:text-blue-300\"",
        "after": "\"mt-1 text-xs font-medium nex-op-accent\""
      },
      {
        "i": 353,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500\"",
        "after": "\"text-sm nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/collaboration/TenderTeamPanel.tsx": {
    "sha256": "5627b45cd8222facf55b4bbf224a5478695df3f025e6afcbf67608a05a16bb68",
    "changes": [
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-neutral-700 dark:bg-neutral-950'",
        "after": "'w-full rounded-xl border nex-op-field-border nex-op-panel-surface nex-op-text px-3 py-2 text-sm outline-none nex-op-collab-field-focus nex-op-focus nex-op-collab-placeholder'"
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "'rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:hover:bg-neutral-800'",
        "after": "'rounded-xl border nex-op-border px-3 py-2 text-sm font-semibold transition nex-op-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-40'"
      },
      {
        "i": 51,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-xs text-rose-600\"",
        "after": "\"flex items-center gap-2 text-xs nex-op-danger\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"flex h-8 w-8 items-center justify-center rounded-xl border border-dashed text-slate-400\"",
        "after": "\"flex h-8 w-8 items-center justify-center rounded-xl border nex-op-border border-dashed nex-op-muted\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"m-0 text-[10px] leading-[14px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400\"",
        "after": "\"m-0 text-[10px] leading-[14px] font-bold uppercase tracking-wider nex-op-info\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"m-0 max-w-[180px] truncate text-sm leading-[18px] font-semibold text-slate-900 dark:text-slate-100\"",
        "after": "\"m-0 max-w-[180px] truncate text-sm leading-[18px] font-semibold nex-op-text\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"ml-1 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-slate-200\"",
        "after": "\"ml-1 inline-flex h-8 w-8 items-center justify-center rounded-xl border nex-op-border nex-op-panel-surface nex-op-secondary transition nex-op-collab-option-hover nex-op-profile-link-hover focus-visible:ring-2 nex-op-workplane-focus\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"hidden h-7 w-px bg-slate-200 dark:bg-neutral-700 sm:block\"",
        "after": "\"hidden h-7 w-px nex-op-neg-timeline-line sm:block\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400\"",
        "after": "\"flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider nex-op-secondary\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-400\"",
        "after": "\"text-xs nex-op-muted\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-neutral-800 dark:text-slate-200\"",
        "after": "\"rounded-full nex-op-status-neutral px-2 py-0.5 text-xs font-semibold\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-700 transition hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300\"",
        "after": "\"inline-flex h-8 w-8 items-center justify-center rounded-xl border nex-op-status-accent transition nex-op-hover focus-visible:ring-2 nex-op-workplane-focus\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-6\"",
        "after": "\"fixed inset-0 z-[1300] flex items-center justify-center nex-op-portfolio-backdrop p-3 backdrop-blur-[2px] sm:p-6\""
      },
      {
        "i": 93,
        "kind": "StringLiteral",
        "before": "\"flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-2xl outline-none dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border nex-op-border nex-op-panel-surface nex-op-text shadow-2xl outline-none\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-neutral-800\"",
        "after": "\"flex shrink-0 items-start justify-between gap-4 border-b nex-op-border px-5 py-4\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"text-lg font-bold text-slate-900 dark:text-white\"",
        "after": "\"text-lg font-bold nex-op-text\""
      },
      {
        "i": 99,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"rounded-xl p-2 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-neutral-800\"",
        "after": "\"rounded-xl p-2 nex-op-hover nex-op-focus disabled:opacity-40\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200\"",
        "after": "\"rounded-xl nex-op-status-danger p-3 text-sm\""
      },
      {
        "i": 108,
        "kind": "StringLiteral",
        "before": "\"mb-1 text-xs font-semibold text-slate-500\"",
        "after": "\"mb-1 text-xs font-semibold nex-op-secondary\""
      },
      {
        "i": 111,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-600 dark:text-slate-300\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs dark:bg-neutral-800\"",
        "after": "\"inline-flex items-center gap-2 rounded-full nex-op-panel-subtle px-3 py-1 text-xs\""
      },
      {
        "i": 119,
        "kind": "StringLiteral",
        "before": "\"rounded-full p-0.5 hover:bg-rose-100 hover:text-rose-600\"",
        "after": "\"rounded-full p-0.5 nex-op-menu-danger-action nex-op-focus\""
      },
      {
        "i": 121,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-700 dark:text-slate-300\"",
        "after": "\"inline-flex items-center gap-2 text-xs font-semibold nex-op-secondary nex-op-profile-link-hover nex-op-focus\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 124,
        "kind": "StringLiteral",
        "before": "\"rounded-lg bg-slate-50 p-2 text-xs dark:bg-neutral-950\"",
        "after": "\"rounded-lg nex-op-panel-subtle p-2 text-xs\""
      },
      {
        "i": 126,
        "kind": "StringLiteral",
        "before": "\"flex shrink-0 justify-end gap-2 border-t border-slate-100 px-5 py-4 dark:border-neutral-800\"",
        "after": "\"flex shrink-0 justify-end gap-2 border-t nex-op-border px-5 py-4\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40\"",
        "after": "\"rounded-xl nex-op-portfolio-action nex-op-portfolio-action-text nex-op-focus px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/collaboration/TenderOrganizationPanel.tsx": {
    "sha256": "3dd547e02850e949c2c2c7812adc7b65d3c12eb0e163997e7ae48f5a96804b41",
    "changes": [
      {
        "i": 6,
        "kind": "StringLiteral",
        "before": "'w-full rounded-lg border border-slate-300 bg-white p-2 text-sm dark:border-neutral-700 dark:bg-neutral-950'",
        "after": "'w-full rounded-lg border nex-op-field-border nex-op-panel-surface nex-op-text p-2 text-sm nex-op-collab-field-focus nex-op-focus nex-op-collab-placeholder'"
      },
      {
        "i": 7,
        "kind": "StringLiteral",
        "before": "'rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-neutral-700'",
        "after": "'rounded-lg border nex-op-field-border px-3 py-2 text-sm font-semibold disabled:opacity-40 nex-op-focus'"
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"space-y-4 text-sm text-slate-800 dark:text-slate-200\"",
        "after": "\"space-y-4 text-sm nex-op-text\""
      },
      {
        "i": 50,
        "kind": "StringLiteral",
        "before": "\"rounded-lg border p-3 text-xs\"",
        "after": "\"rounded-lg border nex-op-border p-3 text-xs\""
      },
      {
        "i": 55,
        "kind": "StringLiteral",
        "before": "\"rounded-lg border p-2\"",
        "after": "\"rounded-lg border nex-op-border p-2\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"space-y-2 rounded-xl border p-3\"",
        "after": "\"space-y-2 rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"space-y-2 rounded-xl border p-3\"",
        "after": "\"space-y-2 rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center justify-between gap-3 border-b py-2\"",
        "after": "\"flex flex-wrap items-center justify-between gap-3 border-b nex-op-border py-2\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"border-b py-1 text-xs\"",
        "after": "\"border-b nex-op-border py-1 text-xs\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"space-y-2 rounded-xl border p-3\"",
        "after": "\"space-y-2 rounded-xl border nex-op-border p-3\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/collaboration/contracts.ts": "aabf05ddaab9293fac168ec2f928d330411a1bd8498611f5b38174aa4fa97bda",
  "apps/nex-legacy/src/layouts/mepaTools/collaboration/policy.ts": "06afb46bfe0c6df305886a77b051624d45532be3cdf498fc31f4c75119f365cb",
  "apps/nex-legacy/src/layouts/mepaTools/fetchData/tenderCollaborationApi.ts": "bebeed03839bc2338d2cc63657eb24e6aa53b83da79ef5b214fc4bfc656b1f45",
  "apps/nex-legacy/src/layouts/mepaTools/fetchData/tenderOrganizationApi.ts": "4eab2e1fad09725028a98192c2ded8ff963680e124931e20aa36ea1afa48c631",
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderTeamAvatarCell.tsx": "0f6a3e2c212ca7c3cdfd3dedaafd7c4293ab74d1f04db6be7c4a8af9a30be382",
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/teamAvatarDirectory.ts": "b0aede3dc204624704415db569c47105bed2318e857d6d23b1a28b8829d34e47"
};

const [deleg,team,org]=Object.keys(contracts);
const segment='.nex-fd-button.nex-op-mepa-delegation-segment:enabled, .nex-fd-button.nex-op-mepa-delegation-segment:enabled:hover, .nex-fd-button.nex-op-mepa-delegation-segment:enabled:active';
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA collaboration ${mode}/${accent}: team, delegation, organization, status and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover']){for(const r of ['text-primary','text-secondary','text-muted','info','accent-ink','danger'])pair(get(r),get(bg));pair(get('focus-ring'),get(bg),3);}
 for(const role of ['neutral','info','success','warning','danger','accent']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));pair(get('focus-ring'),resolve(r.backgroundColor),3);}
 pair(get('text-secondary'),get('accent-soft'));pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));
 const selected=operationalSharedStyles[segment];assert.equal(resolve(selected.backgroundColor),get('accent-soft'));assert.equal(resolve(selected.color),get('accent-ink'));pair(resolve(selected.color),resolve(selected.backgroundColor));
 assert.equal(resolve(styles['.nex-op-field-border'].borderColor),get('border-strong'));pair(get('border-strong'),get('surface'),3);
});
test('MEPA team, delegation and organization retain exact non-presentation source, geometry and approved literals',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring(?:-offset)?|shadow|outline|from|via|to|placeholder)-(?:slate|gray|neutral|red|amber|emerald|green|blue|violet|purple|fuchsia|sky|rose|orange|cyan|teal|white|black)(?:-\d+)?\b/);
 assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('MEPA collaboration fingerprints reject authorization, CAS, idempotency, selection and layout changes',()=>{
 const mutations=[[deleg,[['isReady&&hasCap(CAPS.MEPA_TENDERS_MANAGE_DELEGATIONS)','true'],["ids.includes('gare')",'true'],['selectedIds.length<=32','selectedIds.length<=64'],['reason.trim().length<=500','reason.trim().length<=1000'],['expectedRevision:item.revision','expectedRevision:0'],['idempotencyKey:revokeKeyRef.current.key','idempotencyKey:uuidv4()'],['validateDelegationDraft(payload,Date.now())','null'],['grid-cols-7','grid-cols-6']]], [team,[['isPersistedEditableTeam(team.state,team.effectiveAccess.manageTeam)','true'],['team.state.assignmentRevision===0','team.state.assignmentRevision===1'],['expectedAssignmentRevision:team.state.assignmentRevision','expectedAssignmentRevision:0'],['if (await refresh())','if (true)'],['controller.signal.aborted','false'],['scopeKey={directoryScopeKey(user)}','scopeKey={"global"}'],['minQueryLength={2}','minQueryLength={0}'],['max-w-xl','max-w-2xl']]], [org,[["hasCap('mepa.tenders.org.approve')","hasCap('mepa.tenders.org.request')"],['expectedGrantRevision:targetRevision??0','expectedGrantRevision:0'],['reason.trim().length<10','reason.trim().length<1'],['expectedAssignmentRevision:0 as const','expectedAssignmentRevision:1 as const'],["r.status==='PENDING'&&canApprove","r.status==='PENDING'"],["reviewOrgRequest(r._id,'reject')","reviewOrgRequest(r._id,'approve')"]]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA collaboration retains canonical server authorization, fresh validation, revision and retry contracts',()=>{
 const d=read(deleg),t=read(team),o=read(org);
 for(const x of ['isReady&&hasCap(CAPS.MEPA_TENDERS_MANAGE_DELEGATIONS)',"ids.includes('gare')",'validateDelegationDraft(payload,Date.now())','expectedRevision:item.revision','selectedIds.length<=32','reason.trim().length<=500','idempotencyKey:idempotencyRef.current.key','idempotencyKey:revokeKeyRef.current.key','aria-pressed={segment===s.key}',"segment===s.key?'nex-op-mepa-delegation-segment shadow-sm':''",'nex-op-status-success','nex-op-status-danger','nex-op-status-warning'])assert.ok(d.includes(x),x);
 for(const x of ['scopeKey={directoryScopeKey(user)}','isPersistedEditableTeam(team.state,team.effectiveAccess.manageTeam)','expectedAssignmentRevision:team.state.assignmentRevision','putTenderInitialAssignment','putTenderResponsible','putTenderParticipants','if (await refresh())','triggerRef.current?.focus()','createPortal(','document.body','nex-op-portfolio-backdrop','nex-op-portfolio-action-text'])assert.ok(t.includes(x),x);
 for(const x of ["hasCap('mepa.tenders.org.request')","hasCap('mepa.tenders.org.approve')","hasCap('mepa.tenders.manageAssignments')",'expectedGrantRevision:targetRevision??0','expectedAssignmentRevision:0 as const','retry?.fingerprint===fingerprint',"r.status==='PENDING'&&canApprove","reviewOrgRequest(r._id,'approve')","reviewOrgRequest(r._id,'reject')",'nex-op-field-border'])assert.ok(o.includes(x),x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits collaboration segment override, focus, native field and status selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-fd-button.nex-op-mepa-delegation-segment:enabled','.nex-op-collab-field-focus:focus-visible','.nex-op-workplane-focus:focus-visible','.nex-op-portfolio-backdrop','.nex-op-portfolio-action','.nex-op-status-info','.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-field-border'])assert.ok(markup.includes(key),key);
});
