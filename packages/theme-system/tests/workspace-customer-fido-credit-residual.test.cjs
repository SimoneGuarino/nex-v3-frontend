const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const {readWithCreditRetirement}=require('./credit-gn062d-retirement-contract.cjs');
const readLive=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const read=f=>readWithCreditRetirement(f,readLive);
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
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Fido.tsx": {
    "sha256": "30dad7c8cc76607bd298a682a7d0baa77a56d49003acdeb5bdf9f4f1dbacd949",
    "changes": [
      {
        "i": 9,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "i": 10,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-medium text-neutral-900 dark:text-neutral-100 text-right break-words max-w-[65%]\"",
        "after": "\"text-[11px] font-medium nex-op-text text-right break-words max-w-[65%]\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80\"",
        "after": "\"rounded-2xl border nex-op-border\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"bg-white/80 dark:bg-neutral-900/60 shadow-sm\"",
        "after": "\"nex-op-panel-surface shadow-sm\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/80 transition\"",
        "after": "\"cursor-pointer nex-op-hover nex-op-focus transition\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-start justify-between gap-3\"",
        "after": "\"px-4 py-3 border-b nex-op-border flex items-start justify-between gap-3\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-2 w-2 rounded-full bg-sky-500\"",
        "after": "\"inline-flex h-2 w-2 rounded-full nex-op-info-dot\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"text-[13px] font-semibold text-neutral-900 dark:text-neutral-50 truncate\"",
        "after": "\"text-[13px] font-semibold nex-op-text truncate\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2\"",
        "after": "\"mt-1 text-[11px] nex-op-muted line-clamp-2\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full px-3 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-[11px] text-neutral-800 dark:text-neutral-200 shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition\"",
        "after": "\"inline-flex items-center gap-2 rounded-full px-3 py-1.5 nex-op-panel-surface border nex-op-panel-border-strong text-[11px] nex-op-accent shadow-sm nex-op-hover nex-op-focus transition\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-ok\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 46,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 50,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-ok\""
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 54,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 65,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 66,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3 space-y-2\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3 space-y-2\""
      },
      {
        "i": 73,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3 space-y-2\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3 space-y-2\""
      },
      {
        "i": 78,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 93,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3 space-y-2\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3 space-y-2\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 103,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      }
    ],
    "removed": 173
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Credit.tsx": {
    "sha256": "0b24325233aa36133197a2b8a32ebced297657a277c5c4cb74d4fa466a975d02",
    "changes": [
      {
        "i": 10,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/60 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "i": 11,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80\"",
        "after": "\"rounded-2xl border nex-op-border\""
      },
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"bg-white/80 dark:bg-neutral-900/60 shadow-sm\"",
        "after": "\"nex-op-panel-surface shadow-sm\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/80 transition\"",
        "after": "\"cursor-pointer nex-op-hover nex-op-focus transition\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-start justify-between gap-3\"",
        "after": "\"px-4 py-3 border-b nex-op-border flex items-start justify-between gap-3\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-2 w-2 rounded-full bg-sky-500\"",
        "after": "\"inline-flex h-2 w-2 rounded-full nex-op-info-dot\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"text-[13px] font-semibold text-neutral-900 dark:text-neutral-50 truncate\"",
        "after": "\"text-[13px] font-semibold nex-op-text truncate\""
      },
      {
        "i": 24,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2\"",
        "after": "\"mt-1 text-[11px] nex-op-muted line-clamp-2\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-2 rounded-full px-3 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-[11px] text-neutral-800 dark:text-neutral-200 shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition\"",
        "after": "\"inline-flex items-center gap-2 rounded-full px-3 py-1.5 nex-op-panel-surface border nex-op-panel-border-strong text-[11px] nex-op-accent shadow-sm nex-op-hover nex-op-focus transition\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-[13px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"mt-1 text-[13px] font-semibold nex-op-text\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 overflow-hidden\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden\""
      },
      {
        "i": 46,
        "kind": "StringLiteral",
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-center justify-between\"",
        "after": "\"px-4 py-3 border-b nex-op-border flex items-center justify-between\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"text-left text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-left nex-op-muted\""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"text-neutral-800 dark:text-neutral-100\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-200/60 dark:border-neutral-800/60\"",
        "after": "\"border-t nex-op-border\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-200/60 dark:border-neutral-800/60\"",
        "after": "\"border-t nex-op-border\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 overflow-hidden\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden\""
      },
      {
        "i": 69,
        "kind": "StringLiteral",
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-center justify-between\"",
        "after": "\"px-4 py-3 border-b nex-op-border flex items-center justify-between\""
      },
      {
        "i": 70,
        "kind": "StringLiteral",
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300\"",
        "after": "\"inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium nex-op-pill-neutral\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"text-left text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-left nex-op-muted\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"text-neutral-800 dark:text-neutral-100\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-200/60 dark:border-neutral-800/60\"",
        "after": "\"border-t nex-op-border\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"border-t border-neutral-200/60 dark:border-neutral-800/60\"",
        "after": "\"border-t nex-op-border\""
      }
    ],
    "removed": 95
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Fido.tsx": "d142dd1cddb2c83235158d9053853f7dba23b388d0740b064186bca5369506bd",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Credit.tsx": "100a3b31d0ffc9a3159daad571f0a12cc75f4d2df5bce59bdd60fe238cbf5317",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelSummaryContent.tsx": "48ebea2d8ffe0eb73662f3f2a7978abeb432c6f5e2f980a4289b1fec2f4a6eb9",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelDetailsContent.tsx": "dccb0e99ba8047806b433c213fd6e4fe2f02672d0625905dc3955779446682f8",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/helpers/panelUtils.ts": "154d55253bb7004fe321396f15ffdf6a6fb2865e90499d17eabf90729b03000b",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/types.ts": "0788f36c5cbe5dcc62d12e8dcf49c0a038a89417635e23e97efe4565dccd53f6",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/index.tsx": "b6859e19b87cc93d7c7ee60089570d102f25fb4607f19d68dfb21629f1914d24",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionActionButton.tsx": "419eade57c1a07b2686b650ca3b8dc14918aab9a23f33e29634fffe8f856db94",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionBlock.tsx": "ccd775b0afc92872bf8ed9490ae239e429a8310233e1a27c959a5220d2af2010",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionContainer.tsx": "55c25d1e2667cdf9cdd5f1e724aa1b763a84a51a55e0579739d170decec5533e",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionHeader.tsx": "2eb136f2e5ddf80639a8693215064ca5d266f90c1d8a8ad1a54448daa3b0faf1",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionKeyValue.tsx": "b58014a5dfe6f271222bc916fde63b26a4eca80da400da1b59e631ab05756e7f",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/SectionPill.tsx": "c523be9dbe9db6fa8c8d1a0a00d8b6ddf119057f6f688acef3faa52e76ca409d",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/sectionUi/index.ts": "991d5820b03aacf9c9d1f46feb3afabef610e94d487a45523c034dd0dab1baf4"
};

const twColor = /(?<![\w-])(?:bg|text|border)-(?:white|black|(?:neutral|emerald|sky)-\d+)(?:\/\d+)?(?![\w-])/g;
const colorWord = /^(?:(?:dark|hover):)*(?:bg|text|border)-(?:white|black|(?:neutral|emerald|sky)-\d+)(?:\/\d+)?$/;
const structural = (literal,side) => literal.slice(1,-1).split(' ').filter(x=>side==='before'?!colorWord.test(x):!x.startsWith('nex-op-'));
for(const [f,c] of Object.entries(contracts)) test(`${f}: exact reversible presentation fingerprint and structural parity`,()=>{
    const body=read(f); assert.equal(fingerprint(f,body,c.changes,'after'),c.sha256);
    assert.equal(fingerprint(f,body.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
    assert.equal([...body.matchAll(twColor)].length,0);
    const nodes=literals(f,body),edits=[];
    for(const ch of c.changes){assert.deepEqual(structural(ch.before,'before'),structural(ch.after,'after'));const n=nodes[ch.i];edits.push([n.start,n.end,ch.before]);}
    let original=body; for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))original=original.slice(0,a)+v+original.slice(b);
    assert.equal(fingerprint(f,original,c.changes,'before'),c.sha256);
    assert.equal([...original.matchAll(twColor)].length,c.removed);
    assert.equal(hash(original), preimages[f]);
});
const preimages = {
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Fido.tsx": "aba95fd9f5e1ddc0e0b29bb228f0ead892f544a41b967b23c27552ed9d492ee0",
  "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Credit.tsx": "d9d01f1080b655562b9be2e48a960aedcb17413e4df41298525f8e5467bc25c0"
};
test('mutation guards reject financial, fallback, callback, keyboard, mode and geometry changes',()=>{
    for(const [f,c] of Object.entries(contracts)){
        const body=read(f);const mutations=[['Number(val)','Number(val) + 1'],['isSummary && onOpenDetails?.()','onOpenDetails?.()'],['e.stopPropagation();','e.preventDefault();'],['e.key === "Enter"','e.key === "Escape"'],['mode === "summary"','mode === "details"'],['rounded-2xl','rounded-xl']];
        if(f.endsWith('/Fido.tsx'))mutations.push(['det?.SaldoCliente','det?.Scaduto'],['f?.FidoResiduo','f?.FidoTotale'],['assicurato?.Esito','assicurato?.Valore'],['rating != null','rating == null']);
        else mutations.push(['foc.Corrente ?? 0','foc.Corrente ?? 1'],['foc[`${y}Insoluti`]','iot[`${y}Insoluti`]'],['yearKeys[yearKeys.length - 1]','yearKeys[0]']);
        for(const [a,b] of mutations){assert.ok(body.includes(a),a);let rejected=false;try{rejected=fingerprint(f,body.replace(a,b),c.changes,'after')!==c.sha256;}catch{rejected=true;}assert.ok(rejected,`${f}: ${a}`);}
    }
});
test('customer panel active sections, call sites and shared section components stay unchanged',()=>{for(const [f,h] of Object.entries(protectedFiles)){
    let body=read(f);
    // Shared Operational Panels reconciles only the two backdrop classes; the original call-site hash remains authoritative.
    if(f.endsWith('/customersPanel/index.tsx')){assert.equal((body.match(/nex-op-portfolio-backdrop/g)||[]).length,2);body=body.replace(/nex-op-portfolio-backdrop/g,'bg-black/35 dark:bg-black/55');}
    const creditHistory=require("./credit-gn062c-history.json");
    if(f===creditHistory.path){
        assert.equal(hash(body),creditHistory.after,f);
        assert.equal(hash(creditHistory.source),creditHistory.before,f);
        body=creditHistory.source;
    }
    assert.equal(hash(body),h,f);
}});
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`Fido Credit ${mode}/${accent}: resolved shared roles and contrast`,()=>{
    const tokens=getSemanticThemeTokens({mode,accent}); const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(tokens[k],k);return tokens[k]});const val=(selector,prop)=>resolve(styles[selector][prop]);
    const surface=val('.nex-op-panel-surface','backgroundColor'),subtle=val('.nex-op-panel-subtle','backgroundColor'),hover=val('.nex-op-hover:hover','backgroundColor');
    const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a} vs ${b}: ${contrast(a,b)} < ${min}`);
    for(const bg of [surface,subtle,hover])for(const fg of ['text','muted','accent'])pair(val('.nex-op-'+fg,'color'),bg);
    for(const tone of ['ok','neutral'])pair(val('.nex-op-pill-'+tone,'color'),val('.nex-op-pill-'+tone,'backgroundColor'));
    for(const bg of [surface,hover,tokens['--nex-color-bg-app'],subtle])pair(tokens['--nex-color-focus-ring'],bg,3);
    for(const bg of [surface,hover]){pair(val('.nex-op-info-dot','backgroundColor'),bg,3);pair(val('.nex-op-panel-border-strong','borderColor'),bg,3);}
    assert.equal(styles['.nex-op-focus:focus-visible'].outline,'2px solid var(--nex-color-focus-ring)');
    assert.equal(styles['.nex-op-hover:hover'].backgroundColor,'var(--nex-color-hover)');
    for(const f of Object.keys(contracts))for(const m of read(f).matchAll(/\bnex-op-[\w-]+/g))assert.ok(styles['.'+m[0]]||Object.keys(styles).some(k=>k.startsWith('.'+m[0]+':')),m[0]);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits all Fido and Credit role selectors including focus and hover',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
    const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
    const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
    for(const f of Object.keys(contracts))for(const m of read(f).matchAll(/\bnex-op-[\w-]+/g))assert.ok(markup.includes('.'+m[0]),m[0]);
    for(const value of ['.nex-op-hover:hover','.nex-op-focus:focus-visible','var(--nex-color-accent-ink)','var(--nex-color-success-soft)','var(--nex-color-focus-ring)'])assert.ok(markup.includes(value),value);
});

test('static graph: only the two active sections have incoming module references',()=>{
 const panel='apps/nex-legacy/src/components/UI/panels/customersPanel/';const refs=[];const norm=p=>path.relative(root,p).split(path.sep).join('/');
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):/\.[cm]?[jt]sx?$/.test(e.name)?[path.join(d,e.name)]:[]);
 for(const group of ['apps','packages'])for(const name of fs.readdirSync(path.join(root,group))){
  const base=path.join(root,group,name),src=path.join(base,'src');if(!fs.existsSync(src))continue;
  const config=path.join(base,'tsconfig.json');let opts={moduleResolution:ts.ModuleResolutionKind.NodeJs,allowJs:true};
  if(fs.existsSync(config)){const c=ts.readConfigFile(config,ts.sys.readFile);opts={...opts,...ts.parseJsonConfigFileContent(c.config,ts.sys,base).options};}
  const cache=ts.createModuleResolutionCache(base,x=>x,opts);
  for(const file of walk(src)){const body=fs.readFileSync(file,'utf8'),sf=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,/\.jsx?$/.test(file)?ts.ScriptKind.JSX:undefined);
   function add(n){if(!n||!ts.isStringLiteralLike(n))return;const spec=n.text;if(!/(?:Fido|Credit)(?:\.[jt]sx?)?$/.test(spec))return;const resolved=ts.resolveModuleName(spec,file,opts,ts.sys,cache).resolvedModule?.resolvedFileName;if(resolved){const to=norm(resolved);if(to.startsWith(panel)&&/\/(?:Fido|Credit)\.tsx$/.test(to))refs.push(norm(file)+' -> '+to);}}
   function visit(n){if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n))add(n.moduleSpecifier);if(ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference))add(n.moduleReference.expression);if(ts.isCallExpression(n)&&(n.expression.getText(sf)==='import'||n.expression.getText(sf)==='require'))add(n.arguments[0]);ts.forEachChild(n,visit);}visit(sf);
  }
 }
 const expected=['Details','Summary'].flatMap(mode=>['Credit','Fido'].map(name=>panel+'components/CustomersPanel'+mode+'Content.tsx -> '+panel+'sections/'+name+'.tsx'));
 assert.deepEqual(refs.sort(),expected.sort());
});
