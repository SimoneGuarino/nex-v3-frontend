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
  "apps/nex-legacy/src/layouts/mepaTools/features/submission/SubmissionWorkspaceTab.tsx": {
    "sha256": "cfdce4e50c7443904d0631a86465e1db5a511da85f9c5f41bf5df483d44fca2c",
    "changes": [
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"rounded-[1.5rem] border border-slate-200 bg-white/80 p-3 dark:border-neutral-800 dark:bg-neutral-950/40 sm:p-4\"",
        "after": "\"rounded-[1.5rem] border nex-op-border nex-op-panel-surface p-3 sm:p-4\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"mb-3 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400\"",
        "after": "\"mb-3 text-[11px] font-black uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"nex-op-panel-info-border nex-op-panel-info-bg nex-op-info\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400\"",
        "after": "\"nex-op-border nex-op-panel-subtle nex-op-secondary\""
      },
      {
        "i": 97,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-white text-slate-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300\"",
        "after": "\"nex-op-border nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 102,
        "kind": "StringLiteral",
        "before": "\"bg-white/70 dark:bg-black/20\"",
        "after": "\"nex-op-panel-surface nex-op-text\""
      },
      {
        "i": 103,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"nex-op-panel-subtle nex-op-text\""
      },
      {
        "i": 107,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[11px] opacity-75\"",
        "after": "\"mt-0.5 text-[11px]\""
      },
      {
        "i": 108,
        "kind": "StringLiteral",
        "before": "\"absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-slate-300 md:block\"",
        "after": "\"absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 nex-op-secondary md:block\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"rounded-[1.6rem] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/50 sm:p-5\"",
        "after": "\"rounded-[1.6rem] border nex-op-border nex-op-panel-surface p-4 shadow-sm sm:p-5\""
      },
      {
        "i": 111,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300\"",
        "after": "\"mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-info-bg nex-op-info\""
      },
      {
        "i": 117,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-black text-white dark:bg-white dark:text-neutral-950\"",
        "after": "\"rounded-full px-2.5 py-1 text-[10px] font-black nex-op-submission-mandatory\""
      },
      {
        "i": 118,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 119,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-base font-black leading-6 text-slate-950 dark:text-neutral-50\"",
        "after": "\"mt-3 text-base font-black leading-6 nex-op-text\""
      },
      {
        "i": 120,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 121,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400\"",
        "after": "\"mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs nex-op-secondary\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"mt-4 rounded-xl nex-op-panel-subtle px-3 py-2.5 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"rounded-[1.6rem] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/50 sm:p-5\"",
        "after": "\"rounded-[1.6rem] border nex-op-border nex-op-panel-surface p-4 shadow-sm sm:p-5\""
      },
      {
        "i": 146,
        "kind": "StringLiteral",
        "before": "\"rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-black text-white dark:bg-white dark:text-neutral-950\"",
        "after": "\"rounded-full px-2.5 py-1 text-[10px] font-black nex-op-submission-mandatory\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400\"",
        "after": "\"text-[11px] font-bold uppercase tracking-[0.12em] nex-op-secondary\""
      },
      {
        "i": 148,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-base font-black leading-6 text-slate-950 dark:text-neutral-50\"",
        "after": "\"mt-3 text-base font-black leading-6 nex-op-text\""
      },
      {
        "i": 149,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 150,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400\"",
        "after": "\"mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs nex-op-secondary\""
      },
      {
        "i": 189,
        "kind": "StringLiteral",
        "before": "\"rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-5 dark:border-neutral-800 dark:from-neutral-950 dark:to-neutral-900 sm:p-6\"",
        "after": "\"rounded-[2rem] border p-5 sm:p-6 nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 192,
        "kind": "StringLiteral",
        "before": "\"flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300\"",
        "after": "\"flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] nex-op-info\""
      },
      {
        "i": 194,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xl font-black text-slate-950 dark:text-white\"",
        "after": "\"mt-2 text-xl font-black nex-op-text\""
      },
      {
        "i": 195,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"mt-2 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 205,
        "kind": "StringLiteral",
        "before": "\"mt-5 rounded-2xl bg-blue-50/70 px-4 py-3 text-sm text-blue-950 dark:bg-blue-950/20 dark:text-blue-100\"",
        "after": "\"mt-5 rounded-2xl nex-op-panel-info-bg px-4 py-3 text-sm nex-op-info\""
      },
      {
        "i": 217,
        "kind": "StringLiteral",
        "before": "\"rounded-[1.6rem] border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/50 dark:bg-amber-950/20\"",
        "after": "\"rounded-[1.6rem] border nex-op-panel-warning-border nex-op-panel-warning-bg p-5\""
      },
      {
        "i": 219,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 h-5 w-5 shrink-0 text-amber-600\"",
        "after": "\"mt-0.5 h-5 w-5 shrink-0 nex-op-warning\""
      },
      {
        "i": 220,
        "kind": "StringLiteral",
        "before": "\"font-black text-amber-950 dark:text-amber-100\"",
        "after": "\"font-black nex-op-warning\""
      },
      {
        "i": 223,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-amber-900/80 dark:text-amber-100/80\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-warning\""
      },
      {
        "i": 235,
        "kind": "StringLiteral",
        "before": "\"rounded-[1.6rem] border border-red-200 bg-red-50/70 p-5 dark:border-red-900/50 dark:bg-red-950/20\"",
        "after": "\"rounded-[1.6rem] border nex-op-panel-danger-border nex-op-panel-danger-bg p-5\""
      },
      {
        "i": 237,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 h-5 w-5 text-red-600\"",
        "after": "\"mt-0.5 h-5 w-5 nex-op-danger\""
      },
      {
        "i": 238,
        "kind": "StringLiteral",
        "before": "\"font-black text-red-950 dark:text-red-100\"",
        "after": "\"font-black nex-op-danger\""
      },
      {
        "i": 239,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-red-900/80 dark:text-red-100/80\"",
        "after": "\"mt-1 text-sm nex-op-danger\""
      },
      {
        "i": 241,
        "kind": "StringLiteral",
        "before": "\"text-xs font-black uppercase tracking-[0.14em] text-slate-400\"",
        "after": "\"text-xs font-black uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "i": 244,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-lg font-black text-slate-950 dark:text-white\"",
        "after": "\"mt-1 text-lg font-black nex-op-text\""
      },
      {
        "i": 247,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm nex-op-secondary\""
      },
      {
        "i": 259,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-neutral-800 dark:bg-neutral-950/50 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-4 rounded-2xl border nex-op-border nex-op-panel-surface px-4 py-3 text-xs nex-op-secondary\""
      },
      {
        "i": 267,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/validation/ValidationControls.tsx": {
    "sha256": "b9a4d58609e8f1f96c115a38b7b83048b15415fa94d3250b7f6bca294428a5a3",
    "changes": [
      {
        "i": 6,
        "kind": "StringLiteral",
        "before": "\"mb-2 rounded-2xl border border-slate-100 p-3 text-sm dark:border-neutral-800\"",
        "after": "\"mb-2 rounded-2xl border nex-op-border p-3 text-sm\""
      },
      {
        "i": 12,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"mb-2 rounded-2xl border border-slate-100 p-3 text-sm dark:border-neutral-800\"",
        "after": "\"mb-2 rounded-2xl border nex-op-border p-3 text-sm\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs font-medium text-slate-500\"",
        "after": "\"mt-1 text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs leading-5 nex-op-secondary\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 40,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 50,
        "kind": "StringLiteral",
        "before": "\"!bg-gray-100 dark:!bg-neutral-800\"",
        "after": "\"nex-op-validation-approved\""
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"text-gray-500\"",
        "after": "\"nex-op-product-icon-inherit\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"text-gray-500\"",
        "after": "\"nex-op-product-icon-inherit\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"!bg-gray-100 dark:!bg-neutral-800\"",
        "after": "\"nex-op-validation-rejected\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"text-gray-500\"",
        "after": "\"nex-op-product-icon-inherit\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"text-gray-500\"",
        "after": "\"nex-op-product-icon-inherit\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-[11px] text-blue-600 dark:text-blue-300\"",
        "after": "\"mt-2 text-[11px] nex-op-info\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-left text-[11px] font-semibold text-blue-600 underline-offset-2 hover:underline dark:text-blue-300\"",
        "after": "\"mt-2 text-left text-[11px] font-semibold underline-offset-2 hover:underline nex-op-accent nex-op-focus\""
      }
    ]
  }
};

const [submission,validation]=Object.keys(contracts);
const approved='.nex-fd-button.nex-op-validation-approved:enabled, .nex-fd-button.nex-op-validation-approved:enabled:hover, .nex-fd-button.nex-op-validation-approved:enabled:active';
const rejected='.nex-fd-button.nex-op-validation-rejected:enabled, .nex-fd-button.nex-op-validation-rejected:enabled:hover, .nex-fd-button.nex-op-validation-rejected:enabled:active';
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA submission and validation ${mode}/${accent}: gating, mandatory flag, feedback and evidence contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});const get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','success','warning','danger','neutral']){
  const badge=styles['.nex-op-status-'+role];const bg=resolve(badge.backgroundColor),fg=resolve(badge.color);pair(fg,bg);pair(fg,get('surface'));pair(fg,get('surface-subtle'));
  if(role!=='neutral'){assert.equal(bg,get(role+'-soft'));assert.equal(fg,get(role));pair(get('text-primary'),bg);pair(get('text-secondary'),bg);}
 }
 for(const bg of ['surface','surface-subtle','hover','info-soft','warning-soft','danger-soft']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));}
 for(const bg of ['surface','surface-subtle','hover']){pair(get('accent-ink'),get(bg));pair(get('focus-ring'),get(bg),3);}
 pair(get('info'),get('surface'));pair(get('warning'),get('warning-soft'));pair(get('danger'),get('danger-soft'));
 const flag=styles['.nex-op-submission-mandatory'];assert.equal(resolve(flag.backgroundColor),get('text-primary'));assert.equal(resolve(flag.color),get('surface'));pair(resolve(flag.color),resolve(flag.backgroundColor));
 for(const [key,role] of [[approved,'success'],[rejected,'danger']]){const style=operationalSharedStyles[key];assert.equal(resolve(style.backgroundColor),get(role+'-soft'));assert.equal(resolve(style.color),get(role));pair(resolve(style.color),resolve(style.backgroundColor));pair(get('focus-ring'),resolve(style.backgroundColor),3);}
 assert.equal(styles['.nex-op-product-icon-inherit'].color,'inherit');
});
test('MEPA submission and validation preserve exact non-presentation source, approved literals and geometry',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));assert.equal(contracts[submission].changes.length,47);assert.equal(contracts[validation].changes.length,17);
 for(const [file,c] of Object.entries(contracts)){const s=read(file);assert.equal(fingerprint(file,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(file,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring|shadow|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
});
test('MEPA submission and validation fingerprints reject access gate, revision, review, evidence and geometry edits',()=>{
 for(const [file,mutations] of [[submission,[
 ['workspace.access !== "OPEN" || !workspace.consumerSafe','workspace.access !== "OPEN" && !workspace.consumerSafe'],['workspace.access === "LOCKED_PENDING_GO"','workspace.access === "OPEN"'],['expectedRevision: item.revision','expectedRevision: 0'],['status: backendStatus(status)','status: "READY"'],['ownerRole: ownerRole.trim() || null','ownerRole: null'],['notes: notes.trim() || null','notes: null'],['disabled={loading || !changed}','disabled={loading}'],['if (status === "DONE") return "READY"','if (status === "DONE") return "BLOCKED"'],['locked ? (','!locked ? ('],['menuZIndex={1700}','menuZIndex={1}'],['maxLength={4000}','maxLength={40}'],['md:grid-cols-4','md:grid-cols-2']]], [validation,[
 ['if (!onValidate) return null;','if (onValidate) return null;'],['decision: isValidated ? "NEEDS_REVIEW" : "VALIDATED"','decision: "VALIDATED"'],['decision: isRejected ? "NEEDS_REVIEW" : "REJECTED"','decision: "REJECTED"'],['targetType="CRITICALITY"','targetType="SUGGESTED_ACTION"'],['summary?.validated ?? 0','summary?.rejected ?? 0'],['detail: { chunkId }','detail: { chunkId: "other" }'],['if (!chunkId) return','if (chunkId) return']]]]){
  const s=read(file),c=contracts[file];for(const [from,to] of mutations){const changed=s.replace(from,to);assert.notEqual(s,changed,from);let got;try{got=fingerprint(file,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,from);}
 }
});
test('MEPA submission status, GO gate, revision, human validation and evidence event retain explicit contracts',()=>{
 const s=read(submission),v=read(validation);
 for(const [state,role] of [['DONE','success'],['IN_PROGRESS','info'],['TO_VERIFY','warning'],['BLOCKED','danger']])assert.ok(s.includes(`case "${state}": return "nex-op-status-${role}"`));
 assert.ok(s.includes('default: return "nex-op-status-neutral"'));assert.ok(s.includes('const locked = workspace.access !== "OPEN" || !workspace.consumerSafe;'));assert.ok(s.includes('items.map((item) => locked ? ('));assert.ok(s.includes('expectedRevision: item.revision'));assert.ok(s.includes('status: backendStatus(status)'));assert.ok(s.includes('if (status === "TO_DO") return "TO_PREPARE"'));assert.ok(s.includes('if (status === "DONE") return "READY"'));assert.equal((s.match(/nex-op-submission-mandatory/g)||[]).length,2);
 assert.ok(v.includes('isValidated ? "nex-op-validation-approved" : ""'));assert.ok(v.includes('isRejected ? "nex-op-validation-rejected" : ""'));assert.ok(v.includes('decision: isValidated ? "NEEDS_REVIEW" : "VALIDATED"'));assert.ok(v.includes('decision: isRejected ? "NEEDS_REVIEW" : "REJECTED"'));assert.ok(v.includes('new CustomEvent("nex:mepa:evidence:open", { detail: { chunkId } })'));assert.ok(v.includes('if (!chunkId) return <p'));assert.ok(v.includes('hover:underline nex-op-accent nex-op-focus'));
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits submission mandatory and human validation selected feedback selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-submission-mandatory','.nex-fd-button.nex-op-validation-approved:enabled:hover','.nex-fd-button.nex-op-validation-rejected:enabled:active','.nex-op-product-icon-inherit','.nex-op-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
