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
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/UnifiedTimelineRail.tsx": {
    "sha256": "3922f098dcea66d9acc38c9ead361016540a7043ba5923acf3fb974cdf758d41",
    "changes": [
      {
        "i": 35,
        "kind": "TemplateHead",
        "before": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-900 ${",
        "after": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 nex-op-neg-timeline-border ${"
      },
      {
        "i": 47,
        "kind": "TemplateTail",
        "before": "} bg-white/70 dark:bg-neutral-950/50`",
        "after": "} nex-op-panel-surface`"
      },
      {
        "i": 48,
        "kind": "StringLiteral",
        "before": "\"inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-bold text-slate-500 dark:bg-neutral-950/50 dark:text-neutral-400\"",
        "after": "\"inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold nex-op-panel-surface nex-op-secondary\""
      },
      {
        "i": 50,
        "kind": "StringLiteral",
        "before": "\"mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] nex-op-secondary\""
      },
      {
        "i": 57,
        "kind": "TemplateHead",
        "before": "`grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white/70 text-slate-500 shadow-sm transition hover:-translate-y-px hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 dark:bg-neutral-950/50 dark:text-neutral-400 dark:hover:text-white ${",
        "after": "`grid h-9 w-9 shrink-0 place-items-center rounded-xl border shadow-sm transition hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 nex-op-panel-surface nex-op-secondary nex-op-hover-text nex-op-analytics-focus-offset ${"
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"mt-3 line-clamp-2 border-t border-black/5 pt-2 text-xs leading-5 text-slate-500 dark:border-white/10 dark:text-neutral-400\"",
        "after": "\"mt-3 line-clamp-2 border-t pt-2 text-xs leading-5 nex-op-border nex-op-secondary\""
      },
      {
        "i": 75,
        "kind": "TemplateHead",
        "before": "`rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center dark:border-neutral-700 dark:bg-neutral-900/40 ${",
        "after": "`rounded-2xl border border-dashed px-5 py-8 text-center nex-op-field-border nex-op-panel-subtle ${"
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-200 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400\"",
        "after": "\"mx-auto grid h-11 w-11 place-items-center rounded-2xl nex-op-status-neutral\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"mt-3 text-sm font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"mt-3 text-sm font-semibold nex-op-text\""
      },
      {
        "i": 80,
        "kind": "StringLiteral",
        "before": "\"mt-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-xs nex-op-secondary\""
      },
      {
        "i": 81,
        "kind": "StringLiteral",
        "before": "\"relative mt-3 overflow-hidden rounded-[22px] border border-slate-200 bg-[radial-gradient(circle_at_1px_1px,rgba(148,163,184,0.22)_1px,transparent_0)] bg-[length:20px_20px] dark:border-neutral-800 dark:bg-[radial-gradient(circle_at_1px_1px,rgba(82,82,91,0.35)_1px,transparent_0)]\"",
        "after": "\"relative mt-3 overflow-hidden rounded-[22px] border bg-[length:20px_20px] nex-op-border nex-op-panel-surface nex-op-timeline-grid\""
      },
      {
        "i": 82,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white via-white/80 to-transparent dark:from-neutral-950 dark:via-neutral-950/75\"",
        "after": "\"pointer-events-none absolute inset-x-0 top-0 h-20 nex-op-timeline-grid-fade\""
      },
      {
        "i": 83,
        "kind": "StringLiteral",
        "before": "\"overflow-x-auto overscroll-x-contain px-3 pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"",
        "after": "\"overflow-x-auto overscroll-x-contain px-3 pb-2 pt-1 scrollbar-thin nex-op-timeline-scroll\""
      },
      {
        "i": 87,
        "kind": "StringLiteral",
        "before": "\"absolute bottom-7 top-3 w-px bg-slate-200/70 dark:bg-neutral-800/80\"",
        "after": "\"absolute bottom-7 top-3 w-px nex-op-timeline-grid-line\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"text-slate-700 dark:text-neutral-300\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 92,
        "kind": "StringLiteral",
        "before": "\"text-slate-400 dark:text-neutral-600\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 95,
        "kind": "StringLiteral",
        "before": "\"absolute left-0 right-0 h-1 rounded-full bg-slate-200 shadow-inner dark:bg-neutral-800\"",
        "after": "\"absolute left-0 right-0 h-1 rounded-full shadow-inner nex-op-timeline-axis-track\""
      },
      {
        "i": 97,
        "kind": "StringLiteral",
        "before": "\"absolute left-0 h-1 rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-fuchsia-500 shadow-[0_0_18px_rgba(14,165,233,0.35)]\"",
        "after": "\"absolute left-0 h-1 rounded-full nex-op-timeline-axis-progress\""
      },
      {
        "i": 102,
        "kind": "StringLiteral",
        "before": "\"absolute bottom-7 top-4 z-10 w-px bg-rose-500/60\"",
        "after": "\"absolute bottom-7 top-4 z-10 w-px nex-op-timeline-today-line\""
      },
      {
        "i": 105,
        "kind": "StringLiteral",
        "before": "\"absolute -left-5 -top-2 inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-white shadow-lg shadow-rose-500/20\"",
        "after": "\"absolute -left-5 -top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] shadow-lg nex-op-check-active nex-op-status-action-shadow\""
      },
      {
        "i": 111,
        "kind": "TemplateHead",
        "before": "`group absolute flex h-7 min-w-7 items-center overflow-hidden rounded-full border bg-white/90 pr-2 text-left shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:bg-neutral-900/90 dark:focus-visible:ring-offset-neutral-950 ${",
        "after": "`group absolute flex h-7 min-w-7 items-center overflow-hidden rounded-full border pr-2 text-left shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 nex-op-panel-surface nex-op-analytics-focus-offset ${"
      },
      {
        "i": 114,
        "kind": "StringLiteral",
        "before": "\"ring-2 ring-slate-950/15 dark:ring-white/20\"",
        "after": "\"ring-2 nex-op-document-ring\""
      },
      {
        "i": 135,
        "kind": "TemplateHead",
        "before": "`absolute z-20 grid -translate-x-1/2 place-items-center rounded-2xl border-4 border-white shadow-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:border-neutral-950 dark:focus-visible:ring-offset-neutral-950 ${",
        "after": "`absolute z-20 grid -translate-x-1/2 place-items-center rounded-2xl border-4 shadow-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 nex-op-neg-timeline-border nex-op-analytics-focus-offset ${"
      },
      {
        "i": 148,
        "kind": "TemplateHead",
        "before": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-950 ${",
        "after": "`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 nex-op-neg-timeline-border ${"
      },
      {
        "i": 151,
        "kind": "TemplateHead",
        "before": "`absolute -translate-x-1/2 text-center focus-visible:outline-none ${",
        "after": "`absolute -translate-x-1/2 text-center focus-visible:outline-none nex-op-focus ${"
      },
      {
        "i": 159,
        "kind": "StringLiteral",
        "before": "\"text-slate-500 dark:text-neutral-400\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 162,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 block truncate text-[9px] text-slate-400 dark:text-neutral-600\"",
        "after": "\"mt-0.5 block truncate text-[9px] nex-op-secondary\""
      },
      {
        "i": 164,
        "kind": "StringLiteral",
        "before": "\"absolute bottom-7 left-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600\"",
        "after": "\"absolute bottom-7 left-0 text-[9px] font-semibold nex-op-secondary\""
      },
      {
        "i": 167,
        "kind": "StringLiteral",
        "before": "\"absolute bottom-7 right-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600\"",
        "after": "\"absolute bottom-7 right-0 text-[9px] font-semibold nex-op-secondary\""
      },
      {
        "i": 170,
        "kind": "StringLiteral",
        "before": "\"mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineCalendarView.tsx": {
    "sha256": "a3933e5649c1279bcc013e1eee588996ba3f13d0fd36db52e0d79ed7e5561b3a",
    "changes": [
      {
        "i": 19,
        "kind": "TemplateHead",
        "before": "`group flex w-full min-w-0 items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-neutral-900 ${",
        "after": "`group flex w-full min-w-0 items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 nex-op-analytics-focus-offset ${"
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"ring-2 ring-slate-900/15 dark:ring-white/20\"",
        "after": "\"ring-2 nex-op-document-ring\""
      },
      {
        "i": 29,
        "kind": "TemplateHead",
        "before": "`absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ring-1 ring-white dark:ring-neutral-900 ${",
        "after": "`absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ring-1 nex-op-timeline-marker-halo ${"
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950\"",
        "after": "\"overflow-hidden rounded-[24px] border shadow-sm nex-op-border nex-op-panel-surface\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"flex flex-col gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-sky-50/50 px-4 py-4 dark:border-neutral-800 dark:from-neutral-900 dark:via-neutral-950 dark:to-sky-950/20 sm:flex-row sm:items-center sm:justify-between\"",
        "after": "\"flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 38,
        "kind": "StringLiteral",
        "before": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/10 dark:bg-white dark:text-neutral-950\"",
        "after": "\"grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-lg nex-op-check-active nex-op-wizard-neutral-shadow\""
      },
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"truncate text-lg font-bold tracking-tight text-slate-950 dark:text-white\"",
        "after": "\"truncate text-lg font-bold tracking-tight nex-op-text\""
      },
      {
        "i": 42,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 text-xs nex-op-secondary\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"overflow-x-auto overscroll-x-contain scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700\"",
        "after": "\"overflow-x-auto overscroll-x-contain scrollbar-thin nex-op-timeline-scroll\""
      },
      {
        "i": 60,
        "kind": "StringLiteral",
        "before": "\"grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 dark:border-neutral-800 dark:bg-neutral-900/70\"",
        "after": "\"grid grid-cols-7 border-b nex-op-border nex-op-panel-subtle\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"text-rose-400\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"text-slate-400 dark:text-neutral-500\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 66,
        "kind": "TemplateHead",
        "before": "`relative min-h-[132px] border-b border-r border-slate-100 p-2 last:border-r-0 dark:border-neutral-800/80 ${",
        "after": "`relative min-h-[132px] border-b border-r p-2 last:border-r-0 nex-op-border ${"
      },
      {
        "i": 67,
        "kind": "StringLiteral",
        "before": "\"bg-slate-50/55 dark:bg-neutral-900/40\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "i": 68,
        "kind": "StringLiteral",
        "before": "\"bg-white dark:bg-neutral-950\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"opacity-45\"",
        "after": "\"nex-op-timeline-outside-month\""
      },
      {
        "i": 75,
        "kind": "StringLiteral",
        "before": "\"bg-slate-950 text-white shadow-md dark:bg-white dark:text-neutral-950\"",
        "after": "\"shadow-md nex-op-check-active\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"text-slate-700 dark:text-neutral-200\"",
        "after": "\"nex-op-text\""
      },
      {
        "i": 77,
        "kind": "StringLiteral",
        "before": "\"text-slate-400 dark:text-neutral-600\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 79,
        "kind": "StringLiteral",
        "before": "\"inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-400\"",
        "after": "\"inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold nex-op-status-neutral\""
      },
      {
        "i": 85,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-lg px-2 py-1 text-left text-[10px] font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white\"",
        "after": "\"w-full rounded-lg px-2 py-1 text-left text-[10px] font-bold transition nex-op-secondary nex-op-hover nex-op-hover-text nex-op-focus\""
      },
      {
        "i": 86,
        "kind": "StringLiteral",
        "before": "\"flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 px-4 py-3 text-[10px] font-semibold text-slate-500 dark:border-neutral-800 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-4 py-3 text-[10px] font-semibold nex-op-border nex-op-secondary\""
      }
    ]
  }
};
function restoreAppearanceStatus(s){const after="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"nex-op-status-ring-warning\",\n            dot: \"nex-op-status-bar-warning\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"nex-op-timeline-status-ring-neutral\",\n            dot: \"nex-op-status-bar-neutral\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"nex-op-status-ring-danger\",\n            dot: \"nex-op-status-bar-danger\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"nex-op-timeline-status-ring-success\",\n            dot: \"nex-op-status-bar-success\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"nex-op-status-ring-info\",\n            dot: \"nex-op-status-bar-info\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"nex-op-timeline-status-ring-neutral\",\n        dot: \"nex-op-status-bar-success\",\n        label: \"Corrente\",\n    };\n}\n\n",before="export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {\n    if (event.semanticStatus === \"SUPERSEDED\") {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-600\",\n            dot: \"bg-slate-400\",\n            label: \"Sostituito\",\n        };\n    }\n    if (\n        event.semanticStatus === \"REVIEW_REQUIRED\"\n        || event.origin === \"REVIEW_REQUIRED\"\n        || event.calendarization?.status === \"REVIEW_REQUIRED\"\n    ) {\n        return {\n            ring: \"ring-amber-300 dark:ring-amber-700\",\n            dot: \"bg-amber-500\",\n            label: \"Da verificare\",\n        };\n    }\n    if (event.calendarization?.status === \"WAITING_FOR_CALENDAR_POLICY\") {\n        return {\n            ring: \"ring-violet-300 dark:ring-violet-700\",\n            dot: \"bg-violet-500\",\n            label: \"Calendario da definire\",\n        };\n    }\n    if ([\"WAITING_FOR_ANCHOR\", \"WAITING_FOR_ANCHOR_PRECISION\"].includes(event.calendarization?.status ?? \"\")) {\n        return {\n            ring: \"ring-slate-300 dark:ring-neutral-700\",\n            dot: \"bg-slate-400\",\n            label: \"In attesa\",\n        };\n    }\n    if (event.temporalStatus === \"OVERDUE\") {\n        return {\n            ring: \"ring-rose-300 dark:ring-rose-800\",\n            dot: \"bg-rose-500\",\n            label: \"Scaduto\",\n        };\n    }\n    if (event.temporalStatus === \"TODAY\") {\n        return {\n            ring: \"ring-emerald-300 dark:ring-emerald-700\",\n            dot: \"bg-emerald-500\",\n            label: \"Oggi\",\n        };\n    }\n    if (event.calendarization?.status === \"MATERIALIZED\") {\n        return {\n            ring: \"ring-cyan-300 dark:ring-cyan-800\",\n            dot: \"bg-cyan-500\",\n            label: \"Calendarizzato\",\n        };\n    }\n    return {\n        ring: \"ring-white/80 dark:ring-neutral-700\",\n        dot: \"bg-emerald-500\",\n        label: \"Corrente\",\n    };\n}\n\n";assert.equal(s.split(after).length-1,1);return s.replace(after,before);}
function restoreTimelineLegend(s){for(const [after,before] of [["\"h-2 w-2 rounded-full nex-op-status-bar-success\"", "\"h-2 w-2 rounded-full bg-emerald-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-warning\"", "\"h-2 w-2 rounded-full bg-amber-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-info\"", "\"h-2 w-2 rounded-full bg-violet-500\""], ["\"h-2 w-2 rounded-full nex-op-status-bar-neutral\"", "\"h-2 w-2 rounded-full bg-slate-400\""]]){assert.equal(s.split(after).length-1,1);s=s.replace(after,before);}return s;}
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.appearance.tsx": "0b863f33a017401008f21a40356063283fe73211117201c3b1467622a748eee1",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/TimelineAppearancePanel.tsx": "703534edb3dd8057a23704250313349ff831536fab35333564bfbbc76c42d7bf",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timeline.utils.ts": "24343c4342f7d28dcb27841ddf37802e69743793344f324fbfdc6a7169c40880",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timelinePlanning.ts": "778599fd5797359b4da99a084f30b3fc95add8a76dd8440981701458689b24b7",
  "apps/nex-legacy/src/layouts/mepaTools/features/timeline/timelineReviewAccess.ts": "54bd32e44dab34e5cf0da43428bcbe42a505a16da672b3f31444acf28a16da6c"
};

const [rail,calendar]=Object.keys(contracts);
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA timeline rail/calendar ${mode}/${accent}: chrome, today, progress, month and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','bg-app','hover']){pair(get('text-primary'),get(bg));pair(get('text-secondary'),get(bg));pair(get('focus-ring'),get(bg),3);pair(get('accent'),get(bg),3);}
 pair(get('info'),get('surface-subtle'));
 const today=styles['.nex-op-check-active'];pair(resolve(today.color),resolve(today.backgroundColor));
 const axis=styles['.nex-op-timeline-axis-progress'],track=styles['.nex-op-timeline-axis-track'];pair(resolve(axis.backgroundColor),resolve(track.backgroundColor),3);pair(resolve(axis.backgroundColor),get('surface'),3);
 assert.equal(resolve(styles['.nex-op-timeline-today-line'].backgroundColor),get('accent'));
 assert.equal(resolve(styles['.nex-op-timeline-marker-halo']['--tw-ring-color']),get('surface'));
 assert.equal(resolve(styles['.nex-op-document-ring']['--tw-ring-color']),get('accent'));
 const focus=operationalSharedStyles['.nex-op-analytics-focus-offset:focus-visible'];assert.equal(resolve(focus['--tw-ring-color']),get('focus-ring'));assert.equal(resolve(focus['--tw-ring-offset-color']),get('surface'));
 assert.equal(resolve(styles['.nex-op-timeline-outside-month.nex-op-timeline-outside-month'].backgroundColor),get('bg-app'));
 for(const k of ['grid','grid-fade','grid-line','axis-track','axis-progress','today-line','marker-halo','outside-month.nex-op-timeline-outside-month'])for(const v of Object.values(styles['.nex-op-timeline-'+k]))assert.ok(resolve(v));
 // Custom marker and legacy legend contrast is intentionally outside these checks.
});
test('MEPA rail and calendar retain exact non-presentation fingerprints, geometry and protected marker and planning sources',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=restoreTimelineLegend(read(f));assert.equal(c.changes.length,f===rail?30:22);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 const rest=s.replace(/h-2 w-2 rounded-full bg-(?:emerald-500|amber-500|violet-500|slate-400)/g,'');assert.equal(s.match(/h-2 w-2 rounded-full bg-(?:emerald-500|amber-500|violet-500|slate-400)/g).length,4);
 assert.doesNotMatch(rest,/(?<![\w-])(?:bg|text|border|ring(?:-offset)?|shadow|from|via|to|divide|scrollbar-thumb)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|fuchsia|sky|rose|orange|cyan|white|black)(?:-\d+)?\b/);assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(f.endsWith("/timeline.appearance.tsx")?restoreAppearanceStatus(read(f)):read(f)),h,f);
});
test('MEPA rail and calendar fingerprints reject changes to dates, interactions, marker content, selection, motion and geometry',()=>{
 for(const [f,mutations] of [[rail,[['onSelectEvent?.(event)','onSelectEvent?.(defaultEvent)'],['contextEvent.preventDefault()','contextEvent.stopPropagation()'],['openAppearance(contextEvent.currentTarget, event)','openAppearance(contextEvent.currentTarget, defaultEvent)'],['onUpdate={appearanceStore.updatePreference}','onUpdate={() => {}}'],['onReset={appearanceStore.resetPreference}','onReset={() => {}}'],['timeline.projectionHash','timeline.tenderId'],['`${axis.progressPosition}%`','`0%`'],['item.endPosition - item.startPosition','item.startPosition'],['${appearance.node}','${appearance.soft}'],['${status.dot}','${status.ring}'],['bg-[length:20px_20px]','bg-[length:10px_10px]'],['aria-pressed={selected}','aria-pressed={false}']]],[calendar,[['shiftTimelineMonthKey(monthKey, -1)','shiftTimelineMonthKey(monthKey, 1)'],['buildTimelineCalendarMonth(events, monthKey)','buildTimelineCalendarMonth([], monthKey)'],['day.events.slice(0, 4)','day.events.slice(0, 3)'],['onSelectEvent(day.events[4])','onSelectEvent(day.events[0])'],['selectedEventId === event.eventId','selectedEventId !== event.eventId'],['${appearance.soft}','${appearance.node}'],['min-h-[132px]','min-h-[100px]'],['[selectedEventId]','[monthKey]']]]]){
  const s=restoreTimelineLegend(read(f)),c=contracts[f];for(const [a,b] of mutations){const changed=s.replace(a,b);assert.notEqual(s,changed,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}
 }
});
test('MEPA rail/calendar preserve personalized marker roles, legacy status legends, date geometry and navigation contracts',()=>{
 const a=restoreTimelineLegend(read(rail)),b=restoreTimelineLegend(read(calendar));
 for(const x of ['${appearance.node}','${appearance.nodeHover}','${appearance.focusRing}','${appearance.gradient}','${appearance.strongText}','${status.dot}','${status.ring}','onUpdate={appearanceStore.updatePreference}','onReset={appearanceStore.resetPreference}','axis.progressPosition','axis.todayPosition','axis.rangeLanes','axis.minWidth','onContextMenu=','bg-[length:20px_20px]','nex-op-timeline-grid','nex-op-timeline-axis-progress','nex-op-timeline-today-line','nex-op-analytics-focus-offset'])assert.ok(a.includes(x),x);
 for(const x of ['${appearance.node}','${appearance.border}','${appearance.soft}','${appearance.strongText}','${status.dot}','[selectedEventId]','shiftTimelineMonthKey(monthKey, -1)','shiftTimelineMonthKey(monthKey, 1)','day.events.slice(0, 4)','onSelectEvent(day.events[4])','min-w-[860px]','min-h-[132px]','nex-op-timeline-outside-month','nex-op-document-ring','nex-op-check-active'])assert.ok(b.includes(x),x);
 assert.doesNotMatch(b,/opacity-45/);for(const s of [a,b])for(const x of ['bg-emerald-500','bg-amber-500','bg-violet-500','bg-slate-400'])assert.equal(s.split(x).length-1,1,x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared rail and calendar grid, today, progress, halo and month selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-timeline-grid','.nex-op-timeline-grid-fade','.nex-op-timeline-axis-track','.nex-op-timeline-axis-progress','.nex-op-timeline-today-line','.nex-op-timeline-marker-halo','.nex-op-timeline-outside-month','.nex-op-analytics-focus-offset:focus-visible'])assert.ok(markup.includes(key),key);
});
