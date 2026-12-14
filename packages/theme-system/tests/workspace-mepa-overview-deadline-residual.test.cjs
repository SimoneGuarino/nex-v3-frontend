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
  "apps/nex-legacy/src/layouts/mepaTools/features/overview/OverviewTab.tsx": {
    "sha256": "059b1b13174ae5490aecb7831faf0df6664f2b0e078426b422887f29c94fb8f2",
    "changes": [
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"bg-purple-50 text-purple-700 ring-purple-100 dark:bg-purple-950/40 dark:text-purple-200 dark:ring-purple-900\"",
        "after": "\"nex-op-status-evolution\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl nex-op-portfolio-action px-3 py-2 text-xs font-bold nex-op-portfolio-action-text shadow-sm nex-op-status-action-shadow transition nex-op-focus disabled:cursor-not-allowed disabled:opacity-50\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"inline-flex items-center justify-center gap-2 rounded-xl border nex-op-field-border px-3 py-2 text-xs font-bold nex-op-text transition nex-op-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-50\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2 text-xs dark:bg-neutral-950\"",
        "after": "\"mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl nex-op-panel-subtle px-3 py-2 text-xs\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"text-slate-500 dark:text-neutral-400\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 65,
        "kind": "StringLiteral",
        "before": "\"font-bold text-blue-600 hover:text-blue-700 dark:text-blue-300\"",
        "after": "\"font-bold nex-op-accent nex-op-hover-text nex-op-focus\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"text-sm text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"divide-y divide-slate-100 dark:divide-neutral-800\"",
        "after": "\"divide-y nex-op-document-divider\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 ring-1 ring-slate-100 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl nex-op-status-neutral ring-1\""
      },
      {
        "i": 96,
        "kind": "StringLiteral",
        "before": "\"truncate text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"truncate text-sm font-semibold nex-op-text\""
      },
      {
        "i": 97,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 99,
        "kind": "StringLiteral",
        "before": "\"text-red-600 dark:text-red-400\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"text-emerald-600 dark:text-emerald-400\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 101,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-400\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 106,
        "kind": "StringLiteral",
        "before": "\"rounded-xl bg-slate-50 px-4 py-6 text-sm text-slate-500 dark:bg-neutral-800/60 dark:text-neutral-400\"",
        "after": "\"rounded-xl nex-op-panel-subtle px-4 py-6 text-sm nex-op-secondary\""
      },
      {
        "i": 109,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-neutral-800\"",
        "after": "\"flex flex-wrap items-center justify-between gap-3 border-t nex-op-border pt-3\""
      },
      {
        "i": 110,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 116,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600\"",
        "after": "\"inline-flex items-center gap-1.5 rounded-xl nex-op-portfolio-action px-3 py-2 text-xs font-semibold nex-op-portfolio-action-text transition nex-op-focus\""
      },
      {
        "i": 127,
        "kind": "StringLiteral",
        "before": "\"h-4 w-36 animate-pulse rounded-full bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-4 w-36 animate-pulse rounded-full nex-op-skeleton\""
      },
      {
        "i": 128,
        "kind": "StringLiteral",
        "before": "\"h-20 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-20 animate-pulse rounded-3xl nex-op-skeleton\""
      },
      {
        "i": 129,
        "kind": "StringLiteral",
        "before": "\"h-10 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800\"",
        "after": "\"h-10 animate-pulse rounded-2xl nex-op-skeleton\""
      },
      {
        "i": 131,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20\"",
        "after": "\"rounded-3xl border nex-op-status-warning p-4\""
      },
      {
        "i": 132,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-amber-900 dark:text-amber-100\"",
        "after": "\"text-sm font-bold nex-op-warning\""
      },
      {
        "i": 133,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-warning\""
      },
      {
        "i": 139,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/20\"",
        "after": "\"rounded-3xl border nex-op-status-danger p-4\""
      },
      {
        "i": 146,
        "kind": "StringLiteral",
        "before": "\"text-sm font-bold text-red-900 dark:text-red-100\"",
        "after": "\"text-sm font-bold nex-op-danger\""
      },
      {
        "i": 147,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-red-800 dark:text-red-200\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-danger\""
      },
      {
        "i": 159,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 160,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 163,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/20\"",
        "after": "\"rounded-3xl border nex-op-panel-info-border nex-op-panel-info-bg p-4\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-300\"",
        "after": "\"text-xs font-bold uppercase tracking-[0.14em] nex-op-info\""
      },
      {
        "i": 165,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-base font-bold text-slate-950 dark:text-white\"",
        "after": "\"mt-2 text-base font-bold nex-op-text\""
      },
      {
        "i": 166,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm font-semibold text-blue-800 dark:text-blue-200\"",
        "after": "\"mt-1 text-sm font-semibold nex-op-info\""
      },
      {
        "i": 167,
        "kind": "StringLiteral",
        "before": "\"mt-2 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-xs nex-op-secondary\""
      },
      {
        "i": 168,
        "kind": "StringLiteral",
        "before": "\"rounded-3xl border border-slate-100 bg-slate-50 p-4 dark:border-neutral-800 dark:bg-neutral-950/60\"",
        "after": "\"rounded-3xl border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 169,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold text-slate-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "i": 170,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 178,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"text-xs font-medium text-slate-400\"",
        "after": "\"text-xs font-medium nex-op-secondary\""
      },
      {
        "i": 192,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 194,
        "kind": "StringLiteral",
        "before": "\"min-w-0 rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-hidden\"",
        "after": "\"min-w-0 rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-hidden\""
      },
      {
        "i": 196,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-profile-evolution-text\""
      },
      {
        "i": 224,
        "kind": "StringLiteral",
        "before": "\"whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-neutral-200\"",
        "after": "\"whitespace-pre-line text-sm leading-6 nex-op-text\""
      },
      {
        "i": 225,
        "kind": "StringLiteral",
        "before": "\"text-sm leading-6 text-slate-500 dark:text-neutral-400\"",
        "after": "\"text-sm leading-6 nex-op-secondary\""
      },
      {
        "i": 229,
        "kind": "StringLiteral",
        "before": "\"text-blue-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 234,
        "kind": "StringLiteral",
        "before": "\"text-amber-500\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 238,
        "kind": "StringLiteral",
        "before": "\"text-emerald-500\"",
        "after": "\"nex-op-panel-success-text\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/OperationalDeadlineSummary.tsx": {
    "sha256": "7c1fc03c04a971915f23849ff1efeee9d2902d2d359e5f093522f7202a0be754",
    "changes": [
      {
        "i": 2,
        "kind": "StringLiteral",
        "before": "\"border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 3,
        "kind": "StringLiteral",
        "before": "\"border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 4,
        "kind": "StringLiteral",
        "before": "\"border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 5,
        "kind": "StringLiteral",
        "before": "\"border-slate-200 bg-slate-50 text-slate-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 9,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-slate-900 dark:text-white\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"rounded-full border border-current/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]\"",
        "after": "\"rounded-full border nex-op-deadline-source-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]\""
      },
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs opacity-80\"",
        "after": "\"mt-0.5 text-xs\""
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/utils/operationalDeadline.ts": "c3ff6ca7505ddf945528eea7cce021e53882791175842849cdd9d641af3adf2a",
  "apps/nex-legacy/src/layouts/mepaTools/domain/operationalDeadline.types.ts": "14d26cd9fabf0a73de32311bae1309f9aa1f7e2e414c0fdec90ee9b8c1f51f72"
};

const [overview,deadline]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA overview and deadline ${mode}/${accent}: document states, deadline, AI, navigation and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover','info-soft']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));pair(get('info'),get(bg));}
 for(const bg of ['surface','surface-subtle']){for(const r of ['success','warning','danger','evolution-ink','accent-ink'])pair(get(r),get(bg));pair(get('focus-ring'),get(bg),3);}
 for(const role of ['neutral','info','warning','danger','success','evolution']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 pair(get('accent-contrast'),get('accent'));pair(get('accent-contrast'),get('accent-hover'));pair(get('border-strong'),get('surface'),3);
 assert.equal(resolve(styles['.nex-op-portfolio-action:enabled:hover'].backgroundColor),get('accent-hover'));
 assert.equal(styles['.nex-op-deadline-source-border'].borderColor,'currentColor');
});
test('MEPA overview and deadline retain exact presentation edits and non-presentation fingerprints',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|ring(?:-offset)?|shadow|outline|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|purple|fuchsia|sky|rose|orange|cyan|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('MEPA overview and deadline fingerprints reject altered totals, governance, navigation, AI lifecycle and layout',()=>{
 const mutations=[[overview,[['const OVERVIEW_PREVIEW_LIMIT = 3','const OVERVIEW_PREVIEW_LIMIT = 4'],['Number.isFinite(explicitTotal)','!Number.isFinite(explicitTotal)'],['failedCount === 0 && pendingCount === 0','failedCount >= 0 && pendingCount === 0'],['!timeline.consumerSafe || !timeline.coverage.consumerSafe','!timeline.consumerSafe && !timeline.coverage.consumerSafe'],['timeline.nextCriticalEvent','null'],['props.setActiveTab?.("documents")','props.setActiveTab?.("chat")'],['[0, 80, 240].map','[0, 80].map'],['interactionLock={props.workspaceInteractionLock ?? null}','interactionLock={null}'],['xl:h-[620px]','xl:h-[320px]'],['role="region"','role="alert"']]],[deadline,[['operationalDeadlineTone(deadline)','"success"'],['operationalDeadlinePrimaryText(deadline)','"test"'],['if (compact)','if (!compact)'],['deadline?.internal &&','deadline?.official &&'],['deadline.internal.startsAt','deadline.official.startsAt'],['min-w-[150px]','min-w-[100px]']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA deadline precedence, date precision, summary tone and overview navigation remain explicit',()=>{
 const s=read(overview),d=read(deadline),utils=load(Object.keys(protectedFiles)[0]);
 for(const [input,role] of [[null,'neutral'],[{status:'UNAVAILABLE'},'neutral'],[{status:'BLOCKED'},'danger'],[{status:'CURRENT_WITH_REVIEW',official:{temporalStatus:'OVERDUE'}},'warning'],[{status:'LEGACY_FALLBACK'},'warning'],[{status:'CURRENT',official:{temporalStatus:'OVERDUE'}},'danger'],[{status:'CURRENT',official:{temporalStatus:'TODAY'}},'warning'],[{status:'CURRENT',official:{temporalStatus:'UPCOMING'}},'success']])assert.equal(utils.operationalDeadlineTone(input),role);
 assert.equal(utils.operationalDeadlinePrimaryText({status:'BLOCKED',official:{startsAt:'2026-12-14T12:00:00Z'}}),'Scadenza da verificare');
 assert.equal(utils.operationalDeadlinePrimaryText({status:'CURRENT',official:{startsAt:'2026-12-14T12:00:00Z',datePrecision:'DATE'}}),'14/12/2026');
 assert.match(utils.operationalDeadlinePrimaryText({status:'CURRENT',official:{startsAt:'2026-12-14T12:00:00Z',datePrecision:'DATETIME'}}),/13:00/);
 const start=s.indexOf('function toneBadgeClass('),end=s.indexOf('/** Shared button style helper');const ex={};vm.runInNewContext(ts.transpileModule(s.slice(start,end)+'\nexports.toneBadgeClass=toneBadgeClass;', {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:ex});
 for(const [tone,role] of Object.entries({emerald:'success',amber:'warning',red:'danger',blue:'info',slate:'neutral',purple:'evolution'}))assert.equal(ex.toneBadgeClass(tone),'nex-op-status-'+role);
 for(const x of ['!timeline.consumerSafe || !timeline.coverage.consumerSafe || timeline.coverage.status === "BLOCKED"','<OperationalDeadlineSummary deadline={timeline.operationalDeadline} />','<HiOutlineSparkles className="nex-op-profile-evolution-text"','onOpenWorkplan={() => props.setActiveTab?.("adminDossier")}','interactionLock={props.workspaceInteractionLock ?? null}','return () => timers.forEach(window.clearTimeout)','React.memo(OverviewTabBase)'])assert.ok(s.includes(x),x);
 for(const x of ['toneClasses[tone]','if (compact)','deadline?.internal &&','formatOperationalDeadlineDate(deadline.internal.startsAt)','nex-op-deadline-source-border'])assert.ok(d.includes(x),x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits overview and deadline status, source badge, document divider and focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-success','.nex-op-status-warning','.nex-op-status-danger','.nex-op-deadline-source-border','.nex-op-document-divider','.nex-op-profile-evolution-text','.nex-op-portfolio-action:enabled:hover','.nex-op-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
