const {undoQuotationResidual}=require("./quotation-residual-group-native-contract.cjs");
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
function fingerprint(f,body,changes,side){body=undoQuotationResidual(f,body);const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}

const contracts = {
  "apps/nex-legacy/src/layouts/quotazioni/components/createQuotation.tsx": {
    "sha256": "372cfe542544d229d7bf85176645e1dc1f21c2849f04e2c354f7918cbc640a87",
    "changes": [
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"flex flex-col items-center border-b border-gray-200 dark:border-neutral-900 pb-4 w-full p-4\"",
        "after": "\"flex flex-col items-center border-b nex-op-border pb-4 w-full p-4\""
      },
      {
        "i": 102,
        "kind": "StringLiteral",
        "before": "\"text-sm text-gray-500 text-center\"",
        "after": "\"text-sm nex-op-secondary text-center\""
      },
      {
        "i": 104,
        "kind": "StringLiteral",
        "before": "\"flex mt-4 gap-2 p-2 items-center\n                                    bg-red-500/20 dark:bg-red-800/40 w-full rounded-md text-xs\"",
        "after": "\"flex mt-4 gap-2 p-2 items-center\n                                    nex-op-filter-danger w-full rounded-md text-xs\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"text-red-500\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 111,
        "kind": "StringLiteral",
        "before": "\"p-2  border border-dashed border-blue-300/70 dark:border-blue-700/60 bg-blue-50/40 dark:bg-blue-900/10\"",
        "after": "\"p-2  border border-dashed nex-op-panel-info-border nex-op-panel-info-bg\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"h-5 w-5 rounded-xl border border-gray-300 dark:border-gray-600 accent-blue-500 cursor-pointer\"",
        "after": "\"h-5 w-5 rounded-xl border nex-op-field-border nex-op-native-choice nex-op-focus cursor-pointer\""
      },
      {
        "i": 137,
        "kind": "StringLiteral",
        "before": "\"bg-yellow-500/80\"",
        "after": "\"nex-op-check-active\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"text-[10px] px-2 py-[2px] rounded-full bg-blue-500/20 text-blue-200\"",
        "after": "\"text-[10px] px-2 py-[2px] rounded-full nex-op-status-info\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"ml-2 text-[10px] px-2 py-[2px] rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30\"",
        "after": "\"ml-2 text-[10px] px-2 py-[2px] rounded-full nex-op-status-warning border\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap gap-2 text-[10px] text-gray-500 dark:text-gray-400\"",
        "after": "\"flex flex-wrap gap-2 text-[10px] nex-op-secondary\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"text-amber-700 dark:text-amber-300 font-medium\"",
        "after": "\"nex-op-warning font-medium\""
      },
      {
        "i": 155,
        "kind": "StringLiteral",
        "before": "\"text-xs text-gray-500 dark:text-gray-400 p-2 rounded-md bg-gray-100/50 dark:bg-neutral-800/50\"",
        "after": "\"text-xs nex-op-secondary p-2 rounded-md nex-op-panel-subtle\""
      },
      {
        "i": 162,
        "kind": "StringLiteral",
        "before": "\"h-1 w-full pb-4 border-b border-gray-200 dark:border-neutral-900\"",
        "after": "\"h-1 w-full pb-4 border-b nex-op-border\""
      },
      {
        "i": 170,
        "kind": "StringLiteral",
        "before": "\"p-3 bg-yellow-200/40 dark:bg-yellow-800/40 rounded-md text-xs text-gray-600 dark:text-yellow-400 flex items-center gap-2\"",
        "after": "\"p-3 nex-op-status-warning rounded-md text-xs flex items-center gap-2\""
      },
      {
        "i": 171,
        "kind": "StringLiteral",
        "before": "\"w-12 h-12 text-yellow-500\"",
        "after": "\"w-12 h-12 nex-op-warning\""
      },
      {
        "i": 175,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/80 dark:bg-neutral-900/50 px-2 py-1\"",
        "after": "\"inline-flex items-center gap-2 rounded-full border nex-op-border nex-op-panel-subtle px-2 py-1\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-panel-selected\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-secondary nex-op-hover-text\""
      },
      {
        "i": 186,
        "kind": "StringLiteral",
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-panel-selected\""
      },
      {
        "i": 187,
        "kind": "StringLiteral",
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-secondary nex-op-hover-text\""
      },
      {
        "i": 238,
        "kind": "StringLiteral",
        "before": "\"h-1 w-full pb-4 border-b border-gray-200 dark:border-neutral-900\"",
        "after": "\"h-1 w-full pb-4 border-b nex-op-border\""
      },
      {
        "i": 261,
        "kind": "StringLiteral",
        "before": "\"p-4 space-y-4 w-full flex flex-col border-t border-gray-200 dark:border-neutral-900 mt-auto\"",
        "after": "\"p-4 space-y-4 w-full flex flex-col border-t nex-op-border mt-auto\""
      },
      {
        "i": 262,
        "kind": "StringLiteral",
        "before": "\"p-4 flex flex-col space-y-2\n                                bg-blue-100/50 dark:bg-blue-800/10 text-blue-500 dark:text-blue-400\n                                border border-blue-500 border-dashed \n                                text-xs rounded-md\"",
        "after": "\"p-4 flex flex-col space-y-2\n                                nex-op-status-info\n                                border nex-op-panel-info-border border-dashed\n                                text-xs rounded-md\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/OkLinksSidePanel.tsx": {
    "sha256": "0dc1723932745b0cd3d76ea8e689a6a91ae960e4de5ee5e1741a30453548b8a8",
    "changes": [
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-500/10 dark:text-emerald-300 text-emerald-600 border-emerald-400/20\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"bg-sky-500/10 dark:text-sky-300 text-sky-600 border-sky-400/20\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"bg-amber-500/10 text-amber-300 border-amber-400/20\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"dark:bg-white/5 bg-black/5 text-neutral-300 border-white/10\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-black/5 border-black/10 dark:bg-white/5 border dark:border-white/10\"",
        "after": "\"mb-4 flex h-16 w-16 items-center justify-center rounded-2xl nex-op-panel-subtle nex-op-border border\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"text-2xl dark:text-neutral-300 text-neutral-500\"",
        "after": "\"text-2xl nex-op-secondary\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"text-lg font-semibold text-neutral-100\"",
        "after": "\"text-lg font-semibold nex-op-text\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"mt-2 max-w-sm text-sm text-neutral-400\"",
        "after": "\"mt-2 max-w-sm text-sm nex-op-secondary\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/10 border border-sky-400/20\"",
        "after": "\"flex h-10 w-10 items-center justify-center rounded-2xl nex-op-status-info border\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"text-sky-300 text-sm\"",
        "after": "\"nex-op-info text-sm\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"border-t border-black/10 dark:border-white/10 dark:border-neutral-800/80 px-5 py-4 flex items-center justify-between gap-3\"",
        "after": "\"border-t nex-op-border px-5 py-4 flex items-center justify-between gap-3\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 78,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-2xl font-semibold dark:text-neutral-100\"",
        "after": "\"mt-1 text-2xl font-semibold nex-op-text\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 84,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-2xl font-semibold text-emerald-300\"",
        "after": "\"mt-1 text-2xl font-semibold nex-op-panel-success-text\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 89,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-2xl font-semibold text-sky-300\"",
        "after": "\"mt-1 text-2xl font-semibold nex-op-info\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-2xl font-semibold text-amber-300\"",
        "after": "\"mt-1 text-2xl font-semibold nex-op-warning\""
      },
      {
        "i": 113,
        "kind": "StringLiteral",
        "before": "\"h-20 w-20 rounded-2xl overflow-hidden border dark:border-white/10 dark:bg-white/5 bg-black/5 border-neutral-200 flex items-center justify-center\"",
        "after": "\"h-20 w-20 rounded-2xl overflow-hidden border nex-op-border nex-op-panel-subtle flex items-center justify-center\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"text-[14px] text-neutral-400\"",
        "after": "\"text-[14px] nex-op-secondary\""
      },
      {
        "i": 121,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold dark:text-neutral-100 text-neutral-700 truncate\"",
        "after": "\"text-sm font-semibold nex-op-text truncate\""
      },
      {
        "i": 122,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] text-sky-300\"",
        "after": "\"mt-1 text-[11px] nex-op-info\""
      },
      {
        "i": 123,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-neutral-400 break-all\"",
        "after": "\"mt-1 text-xs nex-op-secondary break-all\""
      },
      {
        "i": 141,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 142,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 143,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-medium dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-medium nex-op-text\""
      },
      {
        "i": 148,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-medium dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-medium nex-op-text\""
      },
      {
        "i": 155,
        "kind": "StringLiteral",
        "before": "\"p-3 border-neutral-200 dark:border-white/5\"",
        "after": "\"p-3 nex-op-quote-links-metric\""
      },
      {
        "i": 156,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-secondary\""
      },
      {
        "i": 157,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-medium dark:text-neutral-100\"",
        "after": "\"mt-1 text-sm font-medium nex-op-text\""
      },
      {
        "i": 158,
        "kind": "StringLiteral",
        "before": "\"mt-3 rounded-2xl border border-amber-400/10 bg-amber-500/5 px-3 py-2\"",
        "after": "\"mt-3 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-2\""
      },
      {
        "i": 159,
        "kind": "StringLiteral",
        "before": "\"text-[11px] uppercase tracking-wide text-amber-300/80\"",
        "after": "\"text-[11px] uppercase tracking-wide nex-op-warning\""
      },
      {
        "i": 160,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-amber-100/90\"",
        "after": "\"mt-1 text-sm nex-op-warning\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/CartImportFileGuideDialog.tsx": {
    "sha256": "085c244a2fd09a109915fb337d4767d0d046a51e293b0b3f9afba73221c25e61",
    "changes": [
      {
        "i": 11,
        "kind": "StringLiteral",
        "before": "\"text-neutral-700 dark:text-neutral-200\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden\"",
        "after": "\"rounded-xl border nex-op-border overflow-hidden\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"p-3 bg-neutral-50 dark:bg-neutral-800/50 font-semibold\"",
        "after": "\"p-3 nex-op-panel-subtle font-semibold\""
      },
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"bg-neutral-50 dark:bg-neutral-800/30\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"divide-y divide-neutral-100 dark:divide-neutral-800\"",
        "after": "\"divide-y nex-op-workplane-divider\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 p-3 space-y-2\"",
        "after": "\"rounded-xl border nex-op-border p-3 space-y-2\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"overflow-x-auto rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-3 text-xs leading-6 text-neutral-800 dark:text-neutral-100\"",
        "after": "\"overflow-x-auto rounded-lg nex-op-panel-subtle px-3 py-3 text-xs leading-6 nex-op-text\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 p-3\"",
        "after": "\"rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 p-3\"",
        "after": "\"rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/20 px-3 py-3 text-amber-900 dark:text-amber-100\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-3 nex-op-warning\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/CartImportPreviewDialog.tsx": {
    "sha256": "2da1071d6a5fbf4ea7cb2797e494691723145d2bb5e871b9d8eb86d935f05b9b",
    "changes": [
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"text-neutral-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-amber-400 bg-amber-50 p-4 text-amber-950 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-100\"",
        "after": "\"rounded-xl border nex-op-status-warning p-4\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 p-3\"",
        "after": "\"rounded-xl border nex-op-border p-3\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"text-lg font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-lg font-semibold nex-op-text\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"text-neutral-700 dark:text-neutral-200\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"text-neutral-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-red-200 dark:border-red-900 p-3 text-red-800 dark:text-red-200\"",
        "after": "\"rounded-xl border nex-op-panel-danger-border p-3 nex-op-danger\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-amber-300/70 bg-amber-50 dark:bg-amber-950/20 p-3\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"text-amber-900 dark:text-amber-200\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-x-auto\"",
        "after": "\"rounded-xl border nex-op-border overflow-x-auto\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 54,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-100 dark:border-neutral-800\"",
        "after": "\"border-t nex-op-border\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"px-3 py-2 text-xs text-neutral-500\"",
        "after": "\"px-3 py-2 text-xs nex-op-secondary\""
      },
      {
        "i": 60,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-amber-300/70 p-3 text-amber-800 dark:text-amber-200\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border p-3 nex-op-warning\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"overflow-auto max-h-64 border border-neutral-200 dark:border-neutral-700 rounded-xl\"",
        "after": "\"overflow-auto max-h-64 border nex-op-border rounded-xl\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"sticky top-0 bg-neutral-100 dark:bg-neutral-800\"",
        "after": "\"sticky top-0 nex-op-panel-subtle\""
      },
      {
        "i": 72,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-100 dark:border-neutral-800\"",
        "after": "\"border-t nex-op-border\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-500\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"text-xs text-neutral-500\"",
        "after": "\"text-xs nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/DuplicateQuotationModal.tsx": {
    "sha256": "a13fea4812775a1a47f9cb93c6873d53fea2f2b5eb0da1a460a0aad5d3085694",
    "changes": [
      {
        "i": 5,
        "kind": "StringLiteral",
        "before": "\"absolute inset-0 bg-black/50 backdrop-blur-sm\"",
        "after": "\"absolute inset-0 nex-op-portfolio-backdrop backdrop-blur-sm\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden border border-black/5 dark:border-white/10 bg-white/85 dark:bg-neutral-900/85\"",
        "after": "\"overflow-hidden border nex-op-quote-duplicate-sheet\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"px-5 py-4 border-b border-white/10 dark:border-neutral-800/80\"",
        "after": "\"px-5 py-4 border-b nex-op-border\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-amber-700 dark:text-amber-200\"",
        "after": "\"flex items-center gap-2 nex-op-warning\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-neutral-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 p-4 flex items-start justify-between gap-3\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 flex items-start justify-between gap-3\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50 truncate\"",
        "after": "\"text-sm font-semibold nex-op-text truncate\""
      },
      {
        "i": 26,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-neutral-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"px-5 py-4 border-t border-white/10 dark:border-neutral-800/80 flex items-center justify-end gap-2\"",
        "after": "\"px-5 py-4 border-t nex-op-border flex items-center justify-end gap-2\""
      }
    ]
  }
};

const quote='apps/nex-legacy/src/layouts/quotazioni/components/';
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation creation/import/links ${mode}/${accent}: accessible feedback, surfaces and selection`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b)=>assert.ok(contrast(a,b)>=4.5,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','warning','neutral','success','danger']){
  const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));
 }
 for(const selector of ['.nex-op-text','.nex-op-secondary','.nex-op-info','.nex-op-warning','.nex-op-danger','.nex-op-panel-success-text']) for(const bg of ['surface','surface-overlay','surface-subtle','pressed'])pair(resolve(styles[selector].color),t['--nex-color-'+bg]);
 for(const role of ['warning','info'])pair(resolve(styles['.nex-op-'+role].color),resolve(styles['.nex-op-panel-'+role+'-bg'].backgroundColor));
 const selected=styles['.nex-op-panel-selected'];pair(resolve(selected.color),resolve(selected.backgroundColor));
 assert.equal(resolve(styles['.nex-op-native-choice'].accentColor),t['--nex-color-accent']);
 assert.ok(contrast(resolve(styles['.nex-op-check-active'].backgroundColor),selected.backgroundColor ? resolve(selected.backgroundColor):t['--nex-color-surface'])>=3);
 const sheet=operationalSharedStyles['.nex-fd-box.nex-op-quote-duplicate-sheet'];pair(resolve(sheet.color),resolve(sheet.backgroundColor));assert.equal(sheet.backgroundImage,'none');
 assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-quote-links-metric'].borderColor),t['--nex-color-border']);
});
test('five quotation sources retain exact non-presentation source and approved literal changes',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after'),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after'),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|accent)-(?:slate|gray|neutral|red|amber|yellow|emerald|sky|blue|white|black)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('quotation fingerprints reject operational and structural edits, including template and callback edits',()=>{
 for(const [f,from,to] of [
  ['createQuotation.tsx','setHasExistingCustomer(checked)','setHasExistingCustomer(!checked)'],
  ['OkLinksSidePanel.tsx','i?.final_ok_link?.oc','i?.final_ok_link?.fb'],
  ['details/CartImportFileGuideDialog.tsx','10.000 righe','20.000 righe'],
  ['details/CartImportPreviewDialog.tsx','item.operation === "INCREMENT"','item.operation === "NEW"'],
  ['details/DuplicateQuotationModal.tsx','onOpenExisting(c._id)','onOpenExisting("other")'],
  ['details/CartImportPreviewDialog.tsx','max-h-64','max-h-32'],
 ]){const file=quote+f,s=read(file);assert.notEqual(s.replace(from,to),s);const h=contracts[file];let got;try{got=fingerprint(file,s.replace(from,to),h.changes,'after');}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256);}
});
test('final link badge mapping and import workflow keep their explicit presentation contracts',()=>{
 const links=read(quote+'OkLinksSidePanel.tsx');
 assert.match(links,/tone === "success"\s*\? "nex-op-status-success"[\s\S]*tone === "info"\s*\? "nex-op-status-info"[\s\S]*tone === "warning"\s*\? "nex-op-status-warning"\s*:\s*"nex-op-status-neutral"/);
 assert.equal((links.match(/className="p-3 nex-op-quote-links-metric"/g)||[]).length,7);
 const create=read(quote+'createQuotation.tsx');assert.match(create,/selected \? "nex-op-check-active"/);assert.match(create,/!formState\.isEndUser\s*\? "nex-op-panel-selected"/);assert.match(create,/formState\.isEndUser\s*\? "nex-op-panel-selected"/);
 const guide=read(quote+'details/CartImportFileGuideDialog.tsx');assert.match(guide,/divide-y nex-op-workplane-divider/);assert.ok(guide.includes('\\uFEFFcodiceProduttore;quantita\\r\\n'));
 const preview=read(quote+'details/CartImportPreviewDialog.tsx');assert.match(preview,/role="alert" className="rounded-xl border nex-op-status-warning p-4"/);assert.match(preview,/onClick=\{onDownloadRejected\}/);
 const dup=read(quote+'details/DuplicateQuotationModal.tsx');assert.match(dup,/nex-op-portfolio-backdrop backdrop-blur-sm/);assert.match(dup,/onClick=\{onContinue\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits final-link FD border, duplicate surface and import selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-fd-box.nex-op-quote-links-metric','.nex-fd-box.nex-op-quote-duplicate-sheet','.nex-op-panel-selected','.nex-op-status-warning','.nex-op-workplane-divider','.nex-op-native-choice'])assert.ok(markup.includes(key),key);
});
