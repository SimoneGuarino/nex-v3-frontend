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


const contracts={
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineEvidenceReviewForm.tsx": {
    "sha256": "bca75235eb29dc14978154814961f6b5b7221f5fb191d001457244ef89414aa4",
    "changes": [
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"mt-4 overflow-hidden rounded-2xl border nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:text-white dark:hover:bg-neutral-800\"",
        "after": "\"flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold nex-op-text transition-colors nex-op-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset nex-op-analytics-focus\""
      },
      {
        "i": 21,
        "kind": "TemplateHead",
        "before": "`h-4 w-4 shrink-0 text-slate-500 transition-transform motion-reduce:transition-none dark:text-neutral-400 ${",
        "after": "`h-4 w-4 shrink-0 nex-op-secondary transition-transform motion-reduce:transition-none ${"
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"space-y-3 border-t border-slate-200 px-3 pb-3 pt-3 dark:border-neutral-800\"",
        "after": "\"space-y-3 border-t nex-op-border px-3 pb-3 pt-3\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"text-[11px] leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-[11px] leading-5 nex-op-secondary\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100\"",
        "after": "\"rounded-lg border nex-op-status-warning p-2 text-xs\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"text-[10px] leading-4 text-slate-500\"",
        "after": "\"text-[10px] leading-4 nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineManualEventDialog.tsx": {
    "sha256": "ccd1b056e87f4c8e150097c7f9e90f2d06dff3cd8cd7d59e16992322b85eb649",
    "changes": [
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"text-sky-500\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-sky-100\"",
        "after": "\"rounded-2xl border nex-op-status-info px-4 py-3 text-xs leading-5\""
      },
      {
        "i": 73,
        "kind": "StringLiteral",
        "before": "\"mt-1 opacity-75\"",
        "after": "\"mt-1\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-900 dark:text-white\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/55\"",
        "after": "\"space-y-3 rounded-2xl border nex-op-border nex-op-panel-subtle p-4\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-sky-600 shadow-sm dark:bg-neutral-800 dark:text-sky-300\"",
        "after": "\"grid h-9 w-9 shrink-0 place-items-center rounded-xl nex-op-panel-surface nex-op-info shadow-sm\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"text-xs font-bold text-slate-900 dark:text-white\"",
        "after": "\"text-xs font-bold nex-op-text\""
      },
      {
        "i": 89,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "i": 115,
        "kind": "StringLiteral",
        "before": "\"rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-200\"",
        "after": "\"rounded-xl border nex-op-status-danger px-3 py-2 text-xs font-semibold\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelinePlanningForm.tsx": {
    "sha256": "691152b0cb77f518d15c79890d775e5a0176f82904f2d7a2fd4dfd3669ff122b",
    "changes": [
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900\"",
        "after": "\"mt-4 overflow-hidden rounded-2xl border nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:text-white dark:hover:bg-neutral-800\"",
        "after": "\"flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold nex-op-text transition-colors nex-op-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset nex-op-analytics-focus\""
      },
      {
        "i": 41,
        "kind": "TemplateHead",
        "before": "`h-4 w-4 shrink-0 text-slate-500 transition-transform ${",
        "after": "`h-4 w-4 shrink-0 nex-op-secondary transition-transform ${"
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"space-y-3 border-t border-slate-200 p-3 dark:border-neutral-800\"",
        "after": "\"space-y-3 border-t nex-op-border p-3\""
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"text-[11px] leading-5 text-slate-600 dark:text-neutral-300\"",
        "after": "\"text-[11px] leading-5 nex-op-secondary\""
      },
      {
        "i": 51,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-slate-500\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "i": 53,
        "kind": "StringLiteral",
        "before": "\"text-xs font-semibold text-sky-700 dark:text-sky-300\"",
        "after": "\"text-xs font-semibold nex-op-info\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"text-xs text-amber-700 dark:text-amber-300\"",
        "after": "\"text-xs nex-op-warning\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"text-xs text-amber-700 dark:text-amber-300\"",
        "after": "\"text-xs nex-op-warning\""
      },
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"text-[11px] text-slate-500\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "i": 126,
        "kind": "StringLiteral",
        "before": "\"text-xs text-amber-700 dark:text-amber-300\"",
        "after": "\"text-xs nex-op-warning\""
      },
      {
        "i": 139,
        "kind": "StringLiteral",
        "before": "\"text-[10px] leading-4 text-slate-500\"",
        "after": "\"text-[10px] leading-4 nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.appearance.tsx": {
    "sha256": "7df9b7cb447ab7fec02c6680a777eebd570ad52f540cd986c4cfedb07df086d8",
    "changes": [
      {
        "i": 263,
        "kind": "StringLiteral",
        "before": "\"ring-slate-300 dark:ring-neutral-600\"",
        "after": "\"nex-op-timeline-status-ring-neutral\""
      },
      {
        "i": 264,
        "kind": "StringLiteral",
        "before": "\"bg-slate-400\"",
        "after": "\"nex-op-status-bar-neutral\""
      },
      {
        "i": 269,
        "kind": "StringLiteral",
        "before": "\"ring-amber-300 dark:ring-amber-700\"",
        "after": "\"nex-op-status-ring-warning\""
      },
      {
        "i": 270,
        "kind": "StringLiteral",
        "before": "\"bg-amber-500\"",
        "after": "\"nex-op-status-bar-warning\""
      },
      {
        "i": 273,
        "kind": "StringLiteral",
        "before": "\"ring-violet-300 dark:ring-violet-700\"",
        "after": "\"nex-op-status-ring-info\""
      },
      {
        "i": 274,
        "kind": "StringLiteral",
        "before": "\"bg-violet-500\"",
        "after": "\"nex-op-status-bar-info\""
      },
      {
        "i": 279,
        "kind": "StringLiteral",
        "before": "\"ring-slate-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-timeline-status-ring-neutral\""
      },
      {
        "i": 280,
        "kind": "StringLiteral",
        "before": "\"bg-slate-400\"",
        "after": "\"nex-op-status-bar-neutral\""
      },
      {
        "i": 283,
        "kind": "StringLiteral",
        "before": "\"ring-rose-300 dark:ring-rose-800\"",
        "after": "\"nex-op-status-ring-danger\""
      },
      {
        "i": 284,
        "kind": "StringLiteral",
        "before": "\"bg-rose-500\"",
        "after": "\"nex-op-status-bar-danger\""
      },
      {
        "i": 287,
        "kind": "StringLiteral",
        "before": "\"ring-emerald-300 dark:ring-emerald-700\"",
        "after": "\"nex-op-timeline-status-ring-success\""
      },
      {
        "i": 288,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-status-bar-success\""
      },
      {
        "i": 291,
        "kind": "StringLiteral",
        "before": "\"ring-cyan-300 dark:ring-cyan-800\"",
        "after": "\"nex-op-status-ring-info\""
      },
      {
        "i": 292,
        "kind": "StringLiteral",
        "before": "\"bg-cyan-500\"",
        "after": "\"nex-op-status-bar-info\""
      },
      {
        "i": 294,
        "kind": "StringLiteral",
        "before": "\"ring-white/80 dark:ring-neutral-700\"",
        "after": "\"nex-op-timeline-status-ring-neutral\""
      },
      {
        "i": 295,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-status-bar-success\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/UnifiedTimelineRail.tsx": {
    "sha256": "4decbc2afdba161cd1f154e8fb528b30ced2c1c3ea2488e14ca2c1299dd5ae3e",
    "changes": [
      {
        "i": 173,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-emerald-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-success\""
      },
      {
        "i": 175,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-amber-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-warning\""
      },
      {
        "i": 177,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-violet-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-info\""
      },
      {
        "i": 179,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-slate-400\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-neutral\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineCalendarView.tsx": {
    "sha256": "5077172c9b0a93df94db43feeb6fab3c5bcfab70c2c0e3e44e703c1c94448b05",
    "changes": [
      {
        "i": 88,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-emerald-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-success\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-amber-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-warning\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-violet-500\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-info\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"h-2 w-2 rounded-full bg-slate-400\"",
        "after": "\"h-2 w-2 rounded-full nex-op-status-bar-neutral\""
      }
    ]
  }
};
const protectedFiles={
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineAppearancePanel.tsx": "703534edb3dd8057a23704250313349ff831536fab35333564bfbbc76c42d7bf",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.utils.ts": "24343c4342f7d28dcb27841ddf37802e69743793344f324fbfdc6a7169c40880",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timelinePlanning.ts": "778599fd5797359b4da99a084f30b3fc95add8a76dd8440981701458689b24b7",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timelineReviewAccess.ts": "54bd32e44dab34e5cf0da43428bcbe42a505a16da672b3f31444acf28a16da6c"
};

const [review,manual,planning,appearance,rail,calendar]=Object.keys(contracts);
const cut=s=>s.slice(s.indexOf('export function timelineStatusAccent('),s.indexOf('export function TimelineEventGlyph('));
function statusResolver(){const exports={};const out=ts.transpileModule(cut(read(appearance)),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});vm.runInNewContext(out.outputText,{exports});return exports.timelineStatusAccent;}
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`MEPA timeline forms and status ${mode}/${accent}: accessible feedback, legend and focus`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k],resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));pair(get('focus-ring'),get(bg),3);for(const role of ['info','warning','danger','success'])pair(get(role),get(bg));}
 for(const role of ['info','warning','danger']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 for(const role of ['neutral','info','warning','success','danger']){const r=styles['.nex-op-status-bar-'+role];pair(resolve(r.backgroundColor),get('surface'),3);pair(resolve(r.backgroundColor),get('surface-subtle'),3);}
 assert.equal(resolve(styles['.nex-op-analytics-focus:focus-visible']['--tw-ring-color']),get('focus-ring'));
 assert.equal(resolve(styles['.nex-op-timeline-status-ring-neutral']['--tw-ring-color']),get('border-strong'));
 assert.equal(resolve(styles['.nex-op-timeline-status-ring-success']['--tw-ring-color']),get('success'));
 pair(get('border-strong'),get('surface'),3);
});
test('timeline forms, status and legends preserve exact approved literals and non-presentation source',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);const inspect=f===appearance?cut(s):s;
 assert.doesNotMatch(inspect,/(?<![\w-])(?:bg|text|border|ring(?:-offset)?|shadow|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|fuchsia|sky|rose|orange|cyan|white|black)(?:-\d+)?\b/);
 for(const cls of inspect.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('timeline status resolver preserves exact status precedence and legend mapping',()=>{
 const resolve=statusResolver();const rows=[[{semanticStatus:'SUPERSEDED',temporalStatus:'OVERDUE'},'Sostituito','neutral'],[{origin:'REVIEW_REQUIRED',calendarization:{status:'WAITING_FOR_CALENDAR_POLICY'}},'Da verificare','warning'],[{calendarization:{status:'WAITING_FOR_CALENDAR_POLICY'}},'Calendario da definire','info'],[{calendarization:{status:'WAITING_FOR_ANCHOR_PRECISION'}},'In attesa','neutral'],[{temporalStatus:'OVERDUE'},'Scaduto','danger'],[{temporalStatus:'TODAY'},'Oggi','success'],[{calendarization:{status:'MATERIALIZED'}},'Calendarizzato','info'],[{},'Corrente','success']];
 for(const [input,label,role] of rows){const r=resolve(input);assert.equal(r.label,label);assert.equal(r.dot,'nex-op-status-bar-'+role);assert.ok(styles['.'+r.ring],r.ring);}
 for(const f of [rail,calendar])for(const role of ['success','warning','info','neutral'])assert.equal(read(f).split('h-2 w-2 rounded-full nex-op-status-bar-'+role).length-1,1);
});
test('timeline forms and appearance fingerprints reject payload, authorization, catalog, preference and geometry mutations',()=>{
 const mutations=[[review,[['!canSubmit','canSubmit'],['claimId: candidate.claimId','claimId: "changed"'],['note.trim().length <= 2000','note.trim().length <= 1000']]],[manual,[['if (success) onClose();','if (!success) onClose();'],['title: form.title.trim()','title: form.title'],['md:grid-cols-3','md:grid-cols-2']]],[planning,[['if(pending.current||locked||blockReason)return','if(pending.current&&locked||blockReason)return'],['expectedRevision:event.planningRevision??0','expectedRevision:0'],['conditionAcknowledged:condition','conditionAcknowledged:false']]],[appearance,[['label: "Blu"','label: "Verde"'],['bg-sky-600 text-white','bg-sky-500 text-white'],['TIMELINE_APPEARANCE_STORAGE_VERSION = 1','TIMELINE_APPEARANCE_STORAGE_VERSION = 2'],['preference?.color ?? defaultConfig.color','defaultConfig.color'],['event.semanticStatus === "SUPERSEDED"','event.semanticStatus !== "SUPERSEDED"'],['"nex-op-status-bar-danger"','"nex-op-status-bar-success"']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits timeline status ring, legend and form focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-timeline-status-ring-neutral','.nex-op-timeline-status-ring-success','.nex-op-status-bar-info','.nex-op-status-bar-warning','.nex-op-analytics-focus:focus-visible'])assert.ok(markup.includes(key),key);
});
