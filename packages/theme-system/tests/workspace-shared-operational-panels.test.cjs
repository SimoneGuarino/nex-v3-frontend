// NEX DS-01: shared operational panels, exact reversible presentation edits only.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ts=require('typescript');
const root=path.resolve(__dirname,'../../..');
const {readWithCreditRetirement}=require('./credit-gn062d-retirement-contract.cjs');
const readLive=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const {historicalAccounting}=require("./accounting-gn072a-contract.cjs");
const read=f=>historicalAccounting(f,readWithCreditRetirement(f,readLive));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function load(f){const exports={};const source=read(f);const out=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React},reportDiagnostics:true});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports});return exports;}
const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const {operationalSharedStyles}=load('packages/theme-system/src/operationalSharedPresentation.ts');
const styles={...operationalSharedStyles,...operationalSharedStyles['@layer components']};
const contracts = {
  "apps/nex-legacy/src/components/UI/panels/customerNotes/CustomerNotesPanel.tsx": {
    "beforeSha256": "7270af35b27ccc92ab596a94e9ad14d6388c9c3943afe7198a3e60cc8c2b279e",
    "edits": [
      {
        "offset": 5554,
        "before": "\"bg-black/35 dark:bg-black/55\"",
        "after": "\"nex-op-portfolio-backdrop\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/utils.ts": {
    "beforeSha256": "4587b81f3a763ed095b376f1cd5c49070d2e13b3438e99665ea1a448aa167454",
    "edits": [
      {
        "offset": 9922,
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-profile-success-dot\""
      },
      {
        "offset": 9993,
        "before": "\"bg-orange-500\"",
        "after": "\"nex-op-profile-warning-dot\""
      },
      {
        "offset": 10061,
        "before": "\"bg-amber-500\"",
        "after": "\"nex-op-info-dot\""
      },
      {
        "offset": 10091,
        "before": "\"bg-neutral-400\"",
        "after": "\"nex-op-profile-neutral-dot\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/index.tsx": {
    "beforeSha256": "b6859e19b87cc93d7c7ee60089570d102f25fb4607f19d68dfb21629f1914d24",
    "edits": [
      {
        "offset": 8506,
        "before": "\"bg-black/35 dark:bg-black/55\"",
        "after": "\"nex-op-portfolio-backdrop\""
      },
      {
        "offset": 19883,
        "before": "\"fixed inset-0 bg-black/35 dark:bg-black/55\"",
        "after": "\"fixed inset-0 nex-op-portfolio-backdrop\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/CreditSafe.tsx": {
    "beforeSha256": "9533eb059d1d91b1d59f3f5ccca5ea0e8824c3d2e537d336b146216df90a6efe",
    "edits": [
      {
        "offset": 7221,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 overflow-hidden\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden\""
      },
      {
        "offset": 7317,
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70\"",
        "after": "\"px-4 py-3 border-b nex-op-border\""
      },
      {
        "offset": 7378,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 7489,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 7762,
        "before": "\"text-left text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-left nex-op-muted\""
      },
      {
        "offset": 8298,
        "before": "\"text-neutral-800 dark:text-neutral-100\"",
        "after": "\"nex-op-text\""
      },
      {
        "offset": 8503,
        "before": "\"border-t border-neutral-200/60 dark:border-neutral-800/60 align-top\"",
        "after": "\"border-t nex-op-border align-top\""
      },
      {
        "offset": 9232,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 9549,
        "before": "\"text-[12px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[12px] font-semibold uppercase tracking-[0.08em] nex-op-muted\""
      },
      {
        "offset": 9720,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 10157,
        "before": "\"flex min-w-max items-center gap-1 rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-1\"",
        "after": "\"flex min-w-max items-center gap-1 rounded-2xl border nex-op-border nex-op-panel-surface p-1\""
      },
      {
        "offset": 14990,
        "before": "\"rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/60 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "offset": 15076,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 23805,
        "before": "\"mt-1 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-muted\""
      },
      {
        "offset": 29008,
        "before": "\"bg-white/70 dark:bg-neutral-900/40\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "offset": 29517,
        "before": "\"bg-white/70 dark:bg-neutral-900/40\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "offset": 40581,
        "before": "\"bg-emerald-500\"",
        "after": "\"nex-op-profile-success-dot\""
      },
      {
        "offset": 40715,
        "before": "\"sticky top-0 z-10 -mx-4 px-4 pt-4 pb-4 space-y-3 border-b border-neutral-200/70 dark:border-neutral-800/70 bg-white/95 dark:bg-neutral-950/95 backdrop-blur\"",
        "after": "\"sticky top-0 z-10 -mx-4 px-4 pt-4 pb-4 space-y-3 border-b nex-op-border nex-op-panel-translucent backdrop-blur\""
      },
      {
        "offset": 40942,
        "before": "\"rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "offset": 41060,
        "before": "\"text-[11px] font-semibold text-amber-800 dark:text-amber-200\"",
        "after": "\"text-[11px] font-semibold nex-op-warning\""
      },
      {
        "offset": 41290,
        "before": "\"mt-1 text-[11px] text-amber-700/90 dark:text-amber-200/80\"",
        "after": "\"mt-1 text-[11px] nex-op-warning\""
      },
      {
        "offset": 41578,
        "before": "\"mt-1 text-[11px] text-amber-700/90 dark:text-amber-200/80\"",
        "after": "\"mt-1 text-[11px] nex-op-warning\""
      },
      {
        "offset": 45930,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 47224,
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/60 dark:bg-neutral-950/30 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface p-3\""
      },
      {
        "offset": 47524,
        "before": "\"text-[11px] font-medium text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[11px] font-medium nex-op-text\""
      },
      {
        "offset": 48253,
        "before": "\"mt-2 text-[11px] leading-5 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"mt-2 text-[11px] leading-5 nex-op-secondary\""
      },
      {
        "offset": 48725,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 52567,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 60887,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 overflow-hidden\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden\""
      },
      {
        "offset": 61027,
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 space-y-3\"",
        "after": "\"px-4 py-3 border-b nex-op-border space-y-3\""
      },
      {
        "offset": 61478,
        "before": "\"block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"block text-[11px] font-semibold uppercase tracking-[0.08em] nex-op-muted\""
      },
      {
        "offset": 61803,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 69516,
        "before": "\"mt-1 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-muted\""
      },
      {
        "offset": 71958,
        "before": "\"mt-1 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Profilazione.tsx": {
    "beforeSha256": "2d9c4358b022fdb93d16c1b5e6ee1a8ad046d2bf56453bdbd794ee6a1b42ba79",
    "edits": [
      {
        "offset": 1659,
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-3 flex flex-col gap-2\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface p-3 flex flex-col gap-2\""
      },
      {
        "offset": 1845,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 2270,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 2534,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 3164,
        "before": "\"bg-white/95 dark:bg-neutral-900/80 text-neutral-800 dark:text-neutral-100\"",
        "after": "\"nex-op-panel-surface nex-op-text\""
      },
      {
        "offset": 3228,
        "before": "\"border-neutral-300 dark:border-neutral-700\"",
        "after": "\"nex-op-panel-border-strong\""
      },
      {
        "offset": 3286,
        "before": "\"placeholder:text-neutral-400 dark:placeholder:text-neutral-500\"",
        "after": "\"nex-op-profile-placeholder\""
      },
      {
        "offset": 3344,
        "before": "\"focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500\"",
        "after": "\"focus:outline-none focus:ring-2 nex-op-profile-ring-color nex-op-profile-field-focus\""
      },
      {
        "offset": 3815,
        "before": "\"rounded-lg border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/50 p-2.5 flex flex-col gap-1.5\"",
        "after": "\"rounded-lg border nex-op-border nex-op-panel-subtle p-2.5 flex flex-col gap-1.5\""
      },
      {
        "offset": 4036,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 4627,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 9519,
        "before": "\"border-amber-300 dark:border-amber-700 ring-1 ring-amber-300/45 dark:ring-amber-700/35 bg-amber-50/40 dark:bg-amber-950/10\"",
        "after": "\"nex-op-panel-warning-border ring-1 nex-op-shared-warning-ring nex-op-panel-warning-bg\""
      },
      {
        "offset": 9754,
        "before": "\"cursor-pointer hover:bg-amber-50/70 dark:hover:bg-amber-950/25 transition\"",
        "after": "\"cursor-pointer nex-op-shared-warning-hover transition\""
      },
      {
        "offset": 9832,
        "before": "\"cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/80 transition\"",
        "after": "\"cursor-pointer nex-op-hover transition\""
      },
      {
        "offset": 10137,
        "before": "\"bg-amber-500 animate-pulse\"",
        "after": "\"nex-op-profile-warning-dot animate-pulse\""
      },
      {
        "offset": 10182,
        "before": "\"bg-sky-500\"",
        "after": "\"nex-op-info-dot\""
      },
      {
        "offset": 12867,
        "before": "\"rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-3\""
      },
      {
        "offset": 12985,
        "before": "\"text-[12px] font-semibold text-amber-900 dark:text-amber-200\"",
        "after": "\"text-[12px] font-semibold nex-op-warning\""
      },
      {
        "offset": 13166,
        "before": "\"mt-1 text-[11px] text-amber-800/90 dark:text-amber-200/90\"",
        "after": "\"mt-1 text-[11px] nex-op-warning\""
      },
      {
        "offset": 13612,
        "before": "\"inline-flex items-center rounded-full border border-amber-300 dark:border-amber-700 px-2 py-[2px] text-[10px] font-medium text-amber-900 dark:text-amber-200 bg-white/75 dark:bg-amber-950/25\"",
        "after": "\"inline-flex items-center rounded-full border nex-op-panel-warning-border px-2 py-[2px] text-[10px] font-medium nex-op-warning nex-op-panel-warning-bg\""
      },
      {
        "offset": 14053,
        "before": "\"inline-flex items-center rounded-full border border-amber-300 dark:border-amber-700 px-2 py-[2px] text-[10px] font-medium text-amber-900 dark:text-amber-200 bg-white/75 dark:bg-amber-950/25\"",
        "after": "\"inline-flex items-center rounded-full border nex-op-panel-warning-border px-2 py-[2px] text-[10px] font-medium nex-op-warning nex-op-panel-warning-bg\""
      },
      {
        "offset": 14497,
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/60 dark:bg-neutral-900/40 p-3\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "offset": 14597,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 14772,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/ProfilazioneNex.tsx": {
    "beforeSha256": "6ede7b42cad09e243037414e66dd7d5ccc9823d7854cf05306baf50758078cf9",
    "edits": [
      {
        "offset": 9238,
        "before": "\"!p-0.5 text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300\"",
        "after": "\"!p-0.5 nex-op-shared-profile-info-button\""
      },
      {
        "offset": 10019,
        "before": "\"fixed z-[11000] overflow-y-auto rounded-xl border border-neutral-200 bg-white p-3.5 text-left shadow-2xl dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"fixed z-[11000] overflow-y-auto rounded-xl border nex-op-border nex-op-panel-surface p-3.5 text-left shadow-2xl\""
      },
      {
        "offset": 10886,
        "before": "\"text-xs font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 11065,
        "before": "\"mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] leading-relaxed nex-op-muted\""
      },
      {
        "offset": 11483,
        "before": "\"rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100\"",
        "after": "\"rounded-md p-1 nex-op-muted nex-op-hover nex-op-hover-text focus-visible:outline focus-visible:outline-2 nex-op-profile-outline\""
      },
      {
        "offset": 11889,
        "before": "\"mt-3 space-y-3 text-[11px] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"mt-3 space-y-3 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 11975,
        "before": "\"rounded-lg border border-sky-100 bg-sky-50/70 p-2.5 dark:border-sky-900 dark:bg-sky-950/30\"",
        "after": "\"rounded-lg border nex-op-panel-info-border nex-op-panel-info-bg p-2.5\""
      },
      {
        "offset": 12184,
        "before": "\"font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "offset": 12287,
        "before": "\"text-sm font-bold tabular-nums text-sky-700 dark:text-sky-300\"",
        "after": "\"text-sm font-bold tabular-nums nex-op-info\""
      },
      {
        "offset": 12419,
        "before": "\"mt-1 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-muted\""
      },
      {
        "offset": 13102,
        "before": "\"font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "offset": 13203,
        "before": "\"text-xs font-bold tabular-nums text-sky-700 dark:text-sky-300\"",
        "after": "\"text-xs font-bold tabular-nums nex-op-info\""
      },
      {
        "offset": 13334,
        "before": "\"mt-1 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[10px] nex-op-muted\""
      },
      {
        "offset": 13826,
        "before": "\"rounded-lg bg-neutral-100/80 p-2.5 dark:bg-neutral-800/70\"",
        "after": "\"rounded-lg nex-op-panel-subtle p-2.5\""
      },
      {
        "offset": 13909,
        "before": "\"flex justify-between gap-2 font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"flex justify-between gap-2 font-semibold nex-op-text\""
      },
      {
        "offset": 14321,
        "before": "\"border-t border-neutral-200 pt-2 text-[10px] leading-relaxed text-neutral-500 dark:border-neutral-700 dark:text-neutral-400\"",
        "after": "\"border-t nex-op-border pt-2 text-[10px] leading-relaxed nex-op-muted\""
      },
      {
        "offset": 15094,
        "before": "\"flex items-center justify-between gap-2 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"flex items-center justify-between gap-2 text-[10px] nex-op-muted\""
      },
      {
        "offset": 15378,
        "before": "\"font-semibold text-neutral-800 dark:text-neutral-200\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "offset": 15489,
        "before": "\"mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800\"",
        "after": "\"mt-1.5 h-2 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "offset": 15605,
        "before": "\"h-full rounded-full bg-sky-500 transition-[width] duration-300\"",
        "after": "\"h-full rounded-full nex-op-progress-active transition-[width] duration-300\""
      },
      {
        "offset": 30432,
        "before": "\"text-sm font-semibold text-neutral-800 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 31386,
        "before": "\"text-[11px] font-medium text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] font-medium nex-op-muted\""
      },
      {
        "offset": 32604,
        "before": "\"text-[11px] font-medium text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-[11px] font-medium nex-op-secondary\""
      },
      {
        "offset": 33095,
        "before": "\"mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800\"",
        "after": "\"mt-2 h-1.5 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "offset": 33267,
        "before": "\"h-full rounded-full bg-sky-500 transition-[width] duration-300\"",
        "after": "\"h-full rounded-full nex-op-progress-active transition-[width] duration-300\""
      },
      {
        "offset": 37372,
        "before": "\"truncate text-[13px] font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"truncate text-[13px] font-semibold nex-op-text\""
      },
      {
        "offset": 37567,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 38063,
        "before": "\"sticky top-0 z-30 isolate border-b border-neutral-200/70 bg-white/80 backdrop-blur-[26px] backdrop-saturate-[180%] dark:border-neutral-800/70 dark:bg-neutral-900/80\"",
        "after": "\"sticky top-0 z-30 isolate border-b nex-op-border nex-op-panel-translucent backdrop-blur-[26px] backdrop-saturate-[180%]\""
      },
      {
        "offset": 38375,
        "before": "\"pointer-events-none absolute inset-0 bg-white/20 dark:bg-neutral-900/20\"",
        "after": "\"pointer-events-none absolute inset-0 nex-op-shared-profile-glass-surface\""
      },
      {
        "offset": 38649,
        "before": "\"pointer-events-none absolute inset-0 bg-gradient-to-b from-white/60 via-white/10 to-transparent shadow-[0_12px_28px_-18px_rgba(15,23,42,0.38)] dark:from-white/[0.08] dark:via-transparent\"",
        "after": "\"pointer-events-none absolute inset-0 nex-op-shared-profile-glass\""
      },
      {
        "offset": 39239,
        "before": "\"shrink-0 text-right text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"shrink-0 text-right text-[11px] nex-op-muted\""
      },
      {
        "offset": 42566,
        "before": "\"rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-3 dark:border-neutral-800 dark:bg-neutral-900/40\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle px-3 py-3\""
      },
      {
        "offset": 42826,
        "before": "\"text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] font-semibold uppercase tracking-wide nex-op-muted\""
      },
      {
        "offset": 43320,
        "before": "\"text-[11px] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "offset": 43637,
        "before": "\"mt-2 text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-[10px] nex-op-muted\""
      },
      {
        "offset": 43742,
        "before": "\"font-semibold text-neutral-700 dark:text-neutral-200\"",
        "after": "\"font-semibold nex-op-secondary\""
      },
      {
        "offset": 44058,
        "before": "\"mt-2 text-[10px] text-amber-700 dark:text-amber-300\"",
        "after": "\"mt-2 text-[10px] nex-op-warning\""
      },
      {
        "offset": 46173,
        "before": "\"mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-800\"",
        "after": "\"mt-3 border-t nex-op-border pt-3\""
      },
      {
        "offset": 48424,
        "before": "\"rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 dark:border-amber-800 dark:bg-amber-950/25\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-2.5\""
      },
      {
        "offset": 48546,
        "before": "\"text-[11px] text-amber-800 dark:text-amber-200\"",
        "after": "\"text-[11px] nex-op-warning\""
      },
      {
        "offset": 48910,
        "before": "\"rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2.5\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-2.5\""
      },
      {
        "offset": 49032,
        "before": "\"text-[12px] font-semibold text-amber-900 dark:text-amber-200\"",
        "after": "\"text-[12px] font-semibold nex-op-warning\""
      },
      {
        "offset": 49145,
        "before": "\"mt-1 text-[11px] text-amber-800/80 dark:text-amber-200/80\"",
        "after": "\"mt-1 text-[11px] nex-op-warning\""
      },
      {
        "offset": 49513,
        "before": "\"rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 px-3 py-3\"",
        "after": "\"rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-3\""
      },
      {
        "offset": 49781,
        "before": "\"text-[12px] font-semibold text-amber-900 dark:text-amber-100\"",
        "after": "\"text-[12px] font-semibold nex-op-warning\""
      },
      {
        "offset": 49906,
        "before": "\"mt-1 text-[11px] text-amber-800/80 dark:text-amber-200/80\"",
        "after": "\"mt-1 text-[11px] nex-op-warning\""
      },
      {
        "offset": 50843,
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 px-3 py-2.5 text-[11px] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle px-3 py-2.5 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 52701,
        "before": "\"text-xs text-amber-700 dark:text-amber-300 md:col-span-2\"",
        "after": "\"text-xs nex-op-warning md:col-span-2\""
      },
      {
        "offset": 53095,
        "before": "\"text-xs text-amber-700 dark:text-amber-300 md:col-span-2\"",
        "after": "\"text-xs nex-op-warning md:col-span-2\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Sconti.tsx": {
    "beforeSha256": "206dbc92849c2b3bb8c9c0a24cee0bcd22318241ba74c27d69ffa1055d266ac8",
    "edits": [
      {
        "offset": 733,
        "before": "\"px-3 py-2 text-[12px] text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 text-[12px] nex-op-secondary\""
      },
      {
        "offset": 976,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 3299,
        "before": "\"rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-surface\""
      },
      {
        "offset": 3382,
        "before": "\"px-4 py-3 border-b border-neutral-200/60 dark:border-neutral-800/70 flex items-start justify-between gap-3\"",
        "after": "\"px-4 py-3 border-b nex-op-border flex items-start justify-between gap-3\""
      },
      {
        "offset": 3532,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2\"",
        "after": "\"text-[12px] font-semibold nex-op-text line-clamp-2\""
      },
      {
        "offset": 3702,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 truncate\"",
        "after": "\"mt-1 text-[11px] nex-op-muted truncate\""
      },
      {
        "offset": 6954,
        "before": "\"inline-flex items-center gap-2 rounded-full border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/80 dark:bg-neutral-900/50 px-2 py-1\"",
        "after": "\"inline-flex items-center gap-2 rounded-full border nex-op-border nex-op-panel-subtle px-2 py-1\""
      },
      {
        "offset": 7349,
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-shared-accent-bg nex-op-accent\""
      },
      {
        "offset": 7415,
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-muted nex-op-hover-text\""
      },
      {
        "offset": 8238,
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-shared-accent-bg nex-op-accent\""
      },
      {
        "offset": 8304,
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-muted nex-op-hover-text\""
      },
      {
        "offset": 11188,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 11760,
        "before": "\"border-b border-neutral-200 dark:border-neutral-800\"",
        "after": "\"border-b nex-op-border\""
      },
      {
        "offset": 12804,
        "before": "\"border-b border-neutral-100 dark:border-neutral-800/50 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition\"",
        "after": "\"border-b nex-op-border nex-op-hover transition\""
      },
      {
        "offset": 13887,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 14233,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 15870,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "offset": 15964,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Statement.tsx": {
    "beforeSha256": "047c26ea6df442581041f0c5a0f11b4a773f5a8b6c588faf981fd7ba747e84da",
    "edits": [
      {
        "offset": 4062,
        "before": "\"border-b border-neutral-100 dark:border-neutral-800/50 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition\"",
        "after": "\"border-b nex-op-border nex-op-hover transition\""
      },
      {
        "offset": 4155,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 4255,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 4353,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 4446,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 4544,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 4642,
        "before": "\"px-3 py-2 text-right text-neutral-700 dark:text-neutral-300 font-medium\"",
        "after": "\"px-3 py-2 text-right nex-op-secondary font-medium\""
      },
      {
        "offset": 4815,
        "before": "\"px-3 py-2 text-neutral-700 dark:text-neutral-300\"",
        "after": "\"px-3 py-2 nex-op-secondary\""
      },
      {
        "offset": 7410,
        "before": "\"inline-flex items-center gap-2 rounded-full border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/80 dark:bg-neutral-900/50 px-2 py-1\"",
        "after": "\"inline-flex items-center gap-2 rounded-full border nex-op-border nex-op-panel-subtle px-2 py-1\""
      },
      {
        "offset": 7799,
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-shared-accent-bg nex-op-accent\""
      },
      {
        "offset": 7865,
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-muted nex-op-hover-text\""
      },
      {
        "offset": 8667,
        "before": "\"bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-200\"",
        "after": "\"nex-op-shared-accent-bg nex-op-accent\""
      },
      {
        "offset": 8733,
        "before": "\"text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200\"",
        "after": "\"nex-op-muted nex-op-hover-text\""
      },
      {
        "offset": 9380,
        "before": "\"h-8 rounded-lg border border-neutral-200/70 dark:border-neutral-800/70 bg-white dark:bg-neutral-900 px-2 text-[12px] text-neutral-800 dark:text-neutral-200\"",
        "after": "\"h-8 rounded-lg border nex-op-panel-border-strong nex-op-panel-surface px-2 text-[12px] nex-op-text\""
      },
      {
        "offset": 9848,
        "before": "\"border-b border-neutral-200 dark:border-neutral-800\"",
        "after": "\"border-b nex-op-border\""
      },
      {
        "offset": 9900,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10028,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10153,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10274,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10399,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10523,
        "before": "\"px-3 py-2 text-right text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-right text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10648,
        "before": "\"px-3 py-2 text-left text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/50\"",
        "after": "\"px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle\""
      },
      {
        "offset": 10887,
        "before": "\"h-3 w-40 rounded bg-neutral-200/70 dark:bg-neutral-800/70 animate-pulse\"",
        "after": "\"h-3 w-40 rounded nex-op-skeleton animate-pulse\""
      },
      {
        "offset": 10962,
        "before": "\"h-2 w-full rounded bg-neutral-200/60 dark:bg-neutral-800/60 animate-pulse\"",
        "after": "\"h-2 w-full rounded nex-op-skeleton animate-pulse\""
      },
      {
        "offset": 11039,
        "before": "\"h-2 w-5/6 rounded bg-neutral-200/60 dark:bg-neutral-800/60 animate-pulse\"",
        "after": "\"h-2 w-5/6 rounded nex-op-skeleton animate-pulse\""
      },
      {
        "offset": 29020,
        "before": "\"text-[12px] font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-[12px] font-semibold nex-op-text\""
      },
      {
        "offset": 30716,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 32002,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 34373,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "offset": 34596,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "offset": 34835,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 p-4\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4\""
      },
      {
        "offset": 34933,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 35260,
        "before": "\"rounded-2xl border border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-900/40 overflow-hidden\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface overflow-hidden\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/ProductDetailsReporting.tsx": {
    "beforeSha256": "fe9a13502ee310ee1bd563c2782831f0730949761026c64be548e0302e14f6b5",
    "edits": [
      {
        "offset": 4367,
        "before": "\"text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 4643,
        "before": "\"rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-neutral-800 outline-none transition focus:border-sky-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-sky-600 disabled:bg-neutral-100 disabled:text-neutral-500 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-400\"",
        "after": "\"rounded-lg border nex-op-panel-border-strong nex-op-panel-surface px-2.5 py-2 text-xs nex-op-text outline-none transition nex-op-profile-field-focus nex-op-profile-action-disabled-bg nex-op-profile-action-disabled-text\""
      },
      {
        "offset": 5120,
        "before": "\"text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 5438,
        "before": "\"rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-neutral-800 outline-none transition focus:border-sky-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-sky-600\"",
        "after": "\"rounded-lg border nex-op-panel-border-strong nex-op-panel-surface px-2.5 py-2 text-xs nex-op-text outline-none transition nex-op-profile-field-focus\""
      },
      {
        "offset": 5759,
        "before": "\"inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200\"",
        "after": "\"inline-flex items-center gap-2 rounded-full border nex-op-border nex-op-panel-subtle px-2.5 py-1 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 6060,
        "before": "\"h-3.5 w-3.5 rounded border-neutral-300 text-sky-600 focus:ring-sky-500 dark:border-neutral-700\"",
        "after": "\"h-3.5 w-3.5 rounded nex-op-panel-border-strong nex-op-accent nex-op-native-choice nex-op-profile-ring-color\""
      },
      {
        "offset": 9742,
        "before": "\"inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-700 shadow-sm transition hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70\"",
        "after": "\"inline-flex h-8 w-8 items-center justify-center rounded-full border nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning shadow-sm transition nex-op-shared-warning-hover\""
      },
      {
        "offset": 10597,
        "before": "\"h-10 w-10 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent dark:border-neutral-700\"",
        "after": "\"h-10 w-10 animate-spin rounded-full border-2 nex-op-panel-border-strong border-t-transparent\""
      },
      {
        "offset": 10736,
        "before": "\"text-sm text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-sm nex-op-muted\""
      },
      {
        "offset": 11121,
        "before": "\"text-sm text-red-500\"",
        "after": "\"text-sm nex-op-danger\""
      },
      {
        "offset": 11272,
        "before": "\"rounded-full border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-900\"",
        "after": "\"rounded-full border nex-op-panel-border-strong px-4 py-2 text-sm font-medium nex-op-text nex-op-hover\""
      },
      {
        "offset": 13736,
        "before": "\"rounded-2xl border border-neutral-200/80 bg-white/95 p-4 shadow-sm dark:border-neutral-700/80 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 13874,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 14138,
        "before": "\"text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "offset": 14729,
        "before": "\"rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-700 dark:bg-neutral-900/80\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle p-3\""
      },
      {
        "offset": 19335,
        "before": "\"rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 19477,
        "before": "\"text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "offset": 22129,
        "before": "\"rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 22425,
        "before": "\"text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] font-semibold uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 22660,
        "before": "\"text-xs text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "offset": 25973,
        "before": "\"mt-2 text-xs text-red-500\"",
        "after": "\"mt-2 text-xs nex-op-danger\""
      },
      {
        "offset": 26236,
        "before": "\"mt-3 flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300\"",
        "after": "\"mt-3 flex items-start justify-between gap-2 rounded-lg border nex-op-panel-success-border nex-op-panel-success-bg px-3 py-2 text-xs nex-op-panel-success-text\""
      },
      {
        "offset": 26679,
        "before": "\"inline-flex h-5 w-5 items-center justify-center rounded-full text-emerald-700/80 hover:bg-emerald-100 hover:text-emerald-900 dark:text-emerald-300/80 dark:hover:bg-emerald-900/40 dark:hover:text-emerald-200\"",
        "after": "\"inline-flex h-5 w-5 items-center justify-center rounded-full nex-op-panel-success-text nex-op-shared-success-hover nex-op-shared-success-text-hover\""
      },
      {
        "offset": 27337,
        "before": "\"max-w-[15vw] min-w-[150px] !text-xs text-center z-50 !rounded-md !bg-white !text-neutral-900 dark:!bg-neutral-900 dark:!text-neutral-100\"",
        "after": "\"max-w-[15vw] min-w-[150px] !text-xs text-center z-50 !rounded-md nex-op-product-report-tooltip-bg nex-op-product-report-tooltip-text\""
      },
      {
        "offset": 27617,
        "before": "\"max-w-[260px] !text-xs text-center z-50 !rounded-md !bg-white !text-neutral-900 dark:!bg-neutral-900 dark:!text-neutral-100\"",
        "after": "\"max-w-[260px] !text-xs text-center z-50 !rounded-md nex-op-product-report-tooltip-bg nex-op-product-report-tooltip-text\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/HeaderSection.tsx": {
    "beforeSha256": "f0967c1b4099a9741fb56df0dbe02bbf40166293190518b165e38cfec4995470",
    "edits": [
      {
        "offset": 1820,
        "before": "\"\n                                relative flex items-center justify-center\n                                h-40 w-40 md:h-48 md:w-48\n                                rounded-2xl border border-neutral-200\n                                bg-neutral-50\n                                dark:border-neutral-700 dark:bg-neutral-900\n                                overflow-hidden\n                                group\n                            \"",
        "after": "\"\n                                relative flex items-center justify-center\n                                h-40 w-40 md:h-48 md:w-48\n                                rounded-2xl border nex-op-border\n                                nex-op-panel-subtle\n\n                                overflow-hidden\n                                group\n                            \""
      },
      {
        "offset": 2709,
        "before": "\"\n                                        h-full w-full object-contain\n                                        bg-white dark:bg-neutral-900\n                                        transition-transform duration-200\n                                        group-hover:scale-[1.04]\n                                    \"",
        "after": "\"\n                                        h-full w-full object-contain\n                                        nex-op-panel-surface\n                                        transition-transform duration-200\n                                        group-hover:scale-[1.04]\n                                    \""
      },
      {
        "offset": 3134,
        "before": "\"flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-neutral-400 dark:text-neutral-500\"",
        "after": "\"flex h-full w-full flex-col items-center justify-center gap-2 text-xs nex-op-muted\""
      },
      {
        "offset": 3887,
        "before": "\"\n                                            inline-flex items-center gap-1 rounded-full\n                                            bg-black/55 px-2 py-1\n                                            text-[10px] text-white\n                                            opacity-0 group-hover:opacity-100\n                                            transition-opacity\n                                        \"",
        "after": "\"\n                                            inline-flex items-center gap-1 rounded-full\n                                            nex-op-shared-media-control px-2 py-1\n                                            text-[10px]\n                                            opacity-0 group-hover:opacity-100\n                                            transition-opacity\n                                        \""
      },
      {
        "offset": 5785,
        "before": "\"\n                                            inline-flex items-center rounded-full\n                                            border border-neutral-200 bg-neutral-50\n                                            px-3 py-1 text-[11px] font-medium uppercase\n                                            tracking-[0.12em] text-neutral-700\n                                            dark:border-neutral-700 dark:bg-neutral-900\n                                            dark:text-neutral-200\n                                        \"",
        "after": "\"\n                                            inline-flex items-center rounded-full\n                                            border nex-op-border nex-op-panel-subtle\n                                            px-3 py-1 text-[11px] font-medium uppercase\n                                            tracking-[0.12em] nex-op-secondary\n\n\n                                        \""
      },
      {
        "offset": 6477,
        "before": "\"flex flex-wrap items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 6826,
        "before": "\"text-neutral-400 dark:text-neutral-600\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 7059,
        "before": "\"rounded-full bg-neutral-100 px-2 py-0.5 dark:bg-neutral-800 dark:text-neutral-200\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2 py-0.5 nex-op-text\""
      },
      {
        "offset": 7516,
        "before": "\"text-base md:text-lg font-semibold leading-snug text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-base md:text-lg font-semibold leading-snug nex-op-text\""
      },
      {
        "offset": 7956,
        "before": "\"mt-1 flex flex-wrap gap-2 text-[11px] text-neutral-600 dark:text-neutral-400\"",
        "after": "\"mt-1 flex flex-wrap gap-2 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 8111,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-neutral-50 px-2 py-1 font-mono dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-subtle px-2 py-1 font-mono nex-op-text\""
      },
      {
        "offset": 8262,
        "before": "\"text-neutral-400 dark:text-neutral-500\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 8619,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-neutral-50 px-2 py-1 font-mono dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-subtle px-2 py-1 font-mono nex-op-text\""
      },
      {
        "offset": 8770,
        "before": "\"text-neutral-400 dark:text-neutral-500\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 9122,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-neutral-50 px-2 py-1 font-mono dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-subtle px-2 py-1 font-mono nex-op-text\""
      },
      {
        "offset": 9273,
        "before": "\"text-neutral-400 dark:text-neutral-500\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 9608,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-neutral-50 px-2 py-1 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-subtle px-2 py-1 nex-op-text\""
      },
      {
        "offset": 9749,
        "before": "\"h-1.5 w-1.5 rounded-full bg-emerald-500/80\"",
        "after": "\"h-1.5 w-1.5 rounded-full nex-op-profile-success-dot\""
      },
      {
        "offset": 9858,
        "before": "\"text-[11px] font-medium text-neutral-700 dark:text-neutral-100\"",
        "after": "\"text-[11px] font-medium nex-op-secondary\""
      },
      {
        "offset": 10624,
        "before": "\"\n                                    flex h-16 w-16 flex-shrink-0 items-center justify-center\n                                    rounded-xl border border-neutral-200 bg-neutral-50\n                                    overflow-hidden\n                                    hover:border-sky-300 hover:bg-sky-50\n                                    dark:border-neutral-700 dark:bg-neutral-900\n                                    dark:hover:border-sky-500 dark:hover:bg-sky-950/40\n                                    transition-colors\n                                \"",
        "after": "\"\n                                    flex h-16 w-16 flex-shrink-0 items-center justify-center\n                                    rounded-xl border nex-op-border nex-op-panel-subtle\n                                    overflow-hidden\n                                    nex-op-profile-accent-border-hover nex-op-shared-accent-hover\n\n\n                                    transition-colors\n                                \""
      },
      {
        "offset": 11316,
        "before": "\"h-full w-full object-contain bg-white dark:bg-neutral-900\"",
        "after": "\"h-full w-full object-contain nex-op-panel-surface\""
      },
      {
        "offset": 11706,
        "before": "\"fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm\"",
        "after": "\"fixed inset-0 z-[70] flex items-center justify-center nex-op-portfolio-backdrop backdrop-blur-sm\""
      },
      {
        "offset": 12105,
        "before": "\"relative max-h-[90vh] max-w-[90vw] rounded-2xl bg-neutral-950/90 p-3 shadow-2xl\"",
        "after": "\"relative max-h-[90vh] max-w-[90vw] rounded-2xl nex-op-profile-tooltip p-3 shadow-2xl\""
      },
      {
        "offset": 12754,
        "before": "\"absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-neutral-100 hover:bg-black/80 text-sm\"",
        "after": "\"absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full nex-op-shared-media-control nex-op-hover text-sm\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/MainInfoSection.tsx": {
    "beforeSha256": "414cf19f61f50d112e956f0dd53e3cce9374a0a612128ac007f6d325ce3aae83",
    "edits": [
      {
        "offset": 1176,
        "before": "\"\n                flex flex-col gap-4\n                rounded-2xl border border-neutral-200/80\n                bg-white/95\n                shadow-sm\n                p-4 md:p-5\n                dark:border-neutral-700/80 dark:bg-neutral-900/80 dark:shadow-none\n            \"",
        "after": "\"\n                flex flex-col gap-4\n                rounded-2xl border nex-op-border\n                nex-op-panel-surface\n                shadow-sm\n                p-4 md:p-5\n dark:shadow-none\n            \""
      },
      {
        "offset": 1687,
        "before": "\"\n                                rounded-xl border border-neutral-200\n                                bg-neutral-50 px-3 py-2\n                                text-xs\n                                transition\n                                hover:border-neutral-300 hover:bg-white\n                                dark:border-neutral-700 dark:bg-neutral-900\n                                dark:hover:border-neutral-500 dark:hover:bg-neutral-800\n                            \"",
        "after": "\"\n                                rounded-xl border nex-op-border\n                                nex-op-panel-subtle px-3 py-2\n                                text-xs\n                                transition\n                                nex-op-profile-border-hover nex-op-hover\n\n\n                            \""
      },
      {
        "offset": 2072,
        "before": "\"text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 2250,
        "before": "\"mt-0.5 text-neutral-900 dark:text-neutral-50\"",
        "after": "\"mt-0.5 nex-op-text\""
      },
      {
        "offset": 2627,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 2814,
        "before": "\"list-disc space-y-1 pl-4 text-xs text-neutral-700 dark:text-neutral-300\"",
        "after": "\"list-disc space-y-1 pl-4 text-xs nex-op-secondary\""
      },
      {
        "offset": 3135,
        "before": "\"text-xs leading-relaxed text-neutral-700 whitespace-pre-line dark:text-neutral-300\"",
        "after": "\"text-xs leading-relaxed nex-op-secondary whitespace-pre-line\""
      },
      {
        "offset": 3575,
        "before": "\"mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300\"",
        "after": "\"mt-2 inline-flex items-center gap-1 text-xs font-medium nex-op-accent nex-op-hover-text\""
      },
      {
        "offset": 4158,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 4384,
        "before": "\"rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[11px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-full border nex-op-border nex-op-panel-subtle px-2.5 py-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 4869,
        "before": "\"\n                                        inline-flex items-center gap-1\n                                        rounded-full border border-neutral-200\n                                        bg-white px-2.5 py-1\n                                        text-[11px] font-medium text-neutral-700\n                                        shadow-sm\n                                        hover:bg-neutral-50\n                                        transition\n                                        dark:border-neutral-700 dark:bg-neutral-900\n                                        dark:text-neutral-200 dark:hover:bg-neutral-800\n                                    \"",
        "after": "\"\n                                        inline-flex items-center gap-1\n                                        rounded-full border nex-op-border\n                                        nex-op-panel-surface px-2.5 py-1\n                                        text-[11px] font-medium nex-op-secondary\n                                        shadow-sm\n                                        nex-op-hover\n                                        transition\n\n\n                                    \""
      },
      {
        "offset": 7179,
        "before": "\"\n                                                flex flex-col\n                                                rounded-xl border border-neutral-100\n                                                bg-neutral-50/80\n                                                px-3 py-2\n                                                text-xs\n                                                transition\n                                                hover:border-neutral-200 hover:bg-white\n                                                dark:border-neutral-700 dark:bg-neutral-900/80\n                                                dark:hover:border-neutral-500 dark:hover:bg-neutral-800\n                                            \"",
        "after": "\"\n                                                flex flex-col\n                                                rounded-xl border nex-op-border\n                                                nex-op-panel-subtle\n                                                px-3 py-2\n                                                text-xs\n                                                transition\n                                                nex-op-profile-border-hover nex-op-hover\n\n\n                                            \""
      },
      {
        "offset": 7868,
        "before": "\"text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 8152,
        "before": "\"text-[11px] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"text-[11px] nex-op-secondary\""
      },
      {
        "offset": 8356,
        "before": "\"mt-0.5 text-neutral-900 dark:text-neutral-50\"",
        "after": "\"mt-0.5 nex-op-text\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/RelatedProductsSection.tsx": {
    "beforeSha256": "909d824cbff94ebfdc71c505ae331e65f8e74a0fa9df7c48e6e85346200d0248",
    "edits": [
      {
        "offset": 823,
        "before": "\"\n                rounded-2xl border border-neutral-200\n                bg-white/95 p-4 shadow-sm\n                dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\n            \"",
        "after": "\"\n                rounded-2xl border nex-op-border\n                nex-op-panel-surface p-4 shadow-sm\n dark:shadow-none\n            \""
      },
      {
        "offset": 1067,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 1260,
        "before": "\"rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[11px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-full border nex-op-border nex-op-panel-subtle px-2.5 py-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 1677,
        "before": "\"\n                                inline-flex items-center gap-1\n                                rounded-full border border-neutral-200\n                                bg-white px-2.5 py-1\n                                text-[11px] font-medium text-neutral-700\n                                shadow-sm\n                                hover:bg-neutral-50\n                                transition\n                                dark:border-neutral-700 dark:bg-neutral-900\n                                dark:text-neutral-200 dark:hover:bg-neutral-800\n                            \"",
        "after": "\"\n                                inline-flex items-center gap-1\n                                rounded-full border nex-op-border\n                                nex-op-panel-surface px-2.5 py-1\n                                text-[11px] font-medium nex-op-secondary\n                                shadow-sm\n                                nex-op-hover\n                                transition\n\n\n                            \""
      },
      {
        "offset": 3841,
        "before": "\"\n                                        flex gap-3 rounded-xl border border-neutral-200\n                                        bg-neutral-50/80 p-2\n                                        cursor-pointer\n                                        dark:border-neutral-700 dark:bg-neutral-900\n                                    \"",
        "after": "\"\n                                        flex gap-3 rounded-xl border nex-op-border\n                                        nex-op-panel-subtle p-2\n                                        cursor-pointer\n\n                                    \""
      },
      {
        "offset": 4576,
        "before": "\"h-12 w-12 rounded-md bg-white object-contain p-1 dark:bg-neutral-900\"",
        "after": "\"h-12 w-12 rounded-md nex-op-panel-surface object-contain p-1\""
      },
      {
        "offset": 4791,
        "before": "\"flex h-12 w-12 items-center justify-center rounded-md bg-neutral-200 text-[10px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400\"",
        "after": "\"flex h-12 w-12 items-center justify-center rounded-md nex-op-panel-subtle text-[10px] nex-op-muted\""
      },
      {
        "offset": 5233,
        "before": "\"truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"truncate text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 5510,
        "before": "\"truncate text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"truncate text-[11px] nex-op-muted\""
      },
      {
        "offset": 5823,
        "before": "\"text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[10px] uppercase tracking-[0.14em] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/SideInfoSection.tsx": {
    "beforeSha256": "f3def7555a35c77093b9f8fbd5d12137376b74ab136835b35960f7149131d350",
    "edits": [
      {
        "offset": 705,
        "before": "\"bg-neutral-100 text-neutral-800 border border-neutral-200 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-700\"",
        "after": "\"nex-op-panel-subtle nex-op-text border nex-op-border\""
      },
      {
        "offset": 863,
        "before": "\"bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-900\"",
        "after": "\"nex-op-panel-success-bg nex-op-panel-success-text border nex-op-panel-success-border\""
      },
      {
        "offset": 1121,
        "before": "\"bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-900\"",
        "after": "\"nex-op-panel-danger-bg nex-op-danger border nex-op-panel-danger-border\""
      },
      {
        "offset": 1257,
        "before": "\"bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-900\"",
        "after": "\"nex-op-panel-warning-bg nex-op-warning border nex-op-panel-warning-border\""
      },
      {
        "offset": 1351,
        "before": "\"bg-neutral-100 text-neutral-800 border border-neutral-200 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-700\"",
        "after": "\"nex-op-panel-subtle nex-op-text border nex-op-border\""
      },
      {
        "offset": 2260,
        "before": "\"\n                    rounded-2xl border border-neutral-200\n                    bg-white/95\n                    p-4 shadow-sm\n                    dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\n                \"",
        "after": "\"\n                    rounded-2xl border nex-op-border\n                    nex-op-panel-surface\n                    p-4 shadow-sm\n dark:shadow-none\n                \""
      },
      {
        "offset": 2611,
        "before": "\"text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] font-medium uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 3347,
        "before": "\"text-[11px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 3520,
        "before": "\"mt-0.5 max-w-[180px] truncate font-mono text-xs text-neutral-800 dark:text-neutral-100\"",
        "after": "\"mt-0.5 max-w-[180px] truncate font-mono text-xs nex-op-text\""
      },
      {
        "offset": 3877,
        "before": "\"text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] font-medium uppercase tracking-[0.14em] nex-op-muted\""
      },
      {
        "offset": 4053,
        "before": "\"mt-1 flex flex-wrap gap-1 text-[11px] text-neutral-800 dark:text-neutral-100\"",
        "after": "\"mt-1 flex flex-wrap gap-1 text-[11px] nex-op-text\""
      },
      {
        "offset": 4353,
        "before": "\"px-0.5 text-neutral-400 dark:text-neutral-600\"",
        "after": "\"px-0.5 nex-op-muted\""
      },
      {
        "offset": 4561,
        "before": "\"rounded-full bg-neutral-50 px-2 py-0.5 dark:bg-neutral-800\"",
        "after": "\"rounded-full nex-op-panel-subtle px-2 py-0.5\""
      },
      {
        "offset": 4952,
        "before": "\"rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 5070,
        "before": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "offset": 5479,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 5618,
        "before": "\"max-w-[65%] truncate font-mono text-neutral-900 dark:text-neutral-50\"",
        "after": "\"max-w-[65%] truncate font-mono nex-op-text\""
      },
      {
        "offset": 5947,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 6089,
        "before": "\"max-w-[65%] truncate font-mono text-neutral-900 dark:text-neutral-50\"",
        "after": "\"max-w-[65%] truncate font-mono nex-op-text\""
      },
      {
        "offset": 6415,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 6481,
        "before": "\"max-w-[65%] truncate font-mono text-neutral-900 dark:text-neutral-50\"",
        "after": "\"max-w-[65%] truncate font-mono nex-op-text\""
      },
      {
        "offset": 6796,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 6864,
        "before": "\"max-w-[65%] truncate font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"max-w-[65%] truncate font-semibold nex-op-text\""
      },
      {
        "offset": 7220,
        "before": "\"rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/70 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-panel-success-border nex-op-panel-success-bg p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 7359,
        "before": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800 dark:text-emerald-200\"",
        "after": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-panel-success-text\""
      },
      {
        "offset": 7627,
        "before": "\"mt-2 grid grid-cols-2 gap-2 text-[11px] text-emerald-900 dark:text-emerald-100\"",
        "after": "\"mt-2 grid grid-cols-2 gap-2 text-[11px] nex-op-panel-success-text\""
      },
      {
        "offset": 7864,
        "before": "\"text-emerald-800/80 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 8519,
        "before": "\"text-emerald-800/80 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 9279,
        "before": "\"text-emerald-800/80 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 9871,
        "before": "\"text-emerald-800/70 dark:text-emerald-300/80\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 10446,
        "before": "\"col-span-2 text-[10px] text-emerald-900/80 dark:text-emerald-200/80\"",
        "after": "\"col-span-2 text-[10px] nex-op-panel-success-text\""
      },
      {
        "offset": 10965,
        "before": "\"rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 11087,
        "before": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "offset": 11562,
        "before": "\"inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100\"",
        "after": "\"inline-flex items-center rounded-full border nex-op-border nex-op-panel-subtle px-2 py-0.5 text-[11px] nex-op-text\""
      },
      {
        "offset": 11911,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 12274,
        "before": "\"rounded-2xl border border-neutral-200 bg-white/95 p-4 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:shadow-none\"",
        "after": "\"rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm dark:shadow-none\""
      },
      {
        "offset": 12396,
        "before": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] nex-op-secondary\""
      },
      {
        "offset": 12999,
        "before": "\"max-w-[55%] truncate text-neutral-500 dark:text-neutral-400\"",
        "after": "\"max-w-[55%] truncate nex-op-muted\""
      },
      {
        "offset": 13243,
        "before": "\"max-w-[45%] truncate text-neutral-900 dark:text-neutral-50\"",
        "after": "\"max-w-[45%] truncate nex-op-text\""
      },
      {
        "offset": 13546,
        "before": "\"mt-2 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-2 text-[11px] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/examples/productDetails/components/SuppliersSection.tsx": {
    "beforeSha256": "3490040cef2466bca56c52cb38a2326982e28d5b2ec08d872fb6d4168a4f192a",
    "edits": [
      {
        "offset": 7078,
        "before": "\"\n                rounded-2xl border border-neutral-200/80\n                bg-white/95\n                shadow-sm\n                p-4 md:p-5\n                flex flex-col gap-4\n                dark:border-neutral-700/80 dark:bg-neutral-900/80 dark:shadow-none\n            \"",
        "after": "\"\n                rounded-2xl border nex-op-border\n                nex-op-panel-surface\n                shadow-sm\n                p-4 md:p-5\n                flex flex-col gap-4\n dark:shadow-none\n            \""
      },
      {
        "offset": 7503,
        "before": "\"h-4 w-4 text-sky-500\"",
        "after": "\"h-4 w-4 nex-op-info\""
      },
      {
        "offset": 7562,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 7813,
        "before": "\"rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[11px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300\"",
        "after": "\"rounded-full border nex-op-border nex-op-panel-subtle px-2.5 py-0.5 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 8230,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-info-bg px-2.5 py-0.5 text-[10px] nex-op-info border nex-op-panel-info-border\""
      },
      {
        "offset": 10738,
        "before": "\"border-sky-400 bg-sky-50/80 dark:border-sky-500 dark:bg-sky-950/40\"",
        "after": "\"nex-op-profile-accent-border nex-op-shared-accent-bg\""
      },
      {
        "offset": 10839,
        "before": "\"border-neutral-200 bg-neutral-50/80 hover:border-sky-200 hover:bg-sky-50/60 dark:border-neutral-700 dark:bg-neutral-900/80 dark:hover:border-sky-600 dark:hover:bg-sky-950/30\"",
        "after": "\"nex-op-border nex-op-panel-subtle nex-op-profile-accent-border-hover nex-op-shared-accent-hover\""
      },
      {
        "offset": 11726,
        "before": "\"mt-0.5 h-9 w-9 rounded-full bg-white object-cover shadow-inner dark:bg-neutral-900\"",
        "after": "\"mt-0.5 h-9 w-9 rounded-full nex-op-panel-surface object-cover shadow-inner\""
      },
      {
        "offset": 11943,
        "before": "\"mt-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-sky-600 shadow-inner dark:bg-neutral-900 dark:text-sky-400\"",
        "after": "\"mt-0.5 flex h-9 w-9 items-center justify-center rounded-full nex-op-panel-surface text-sm font-semibold nex-op-info shadow-inner\""
      },
      {
        "offset": 12775,
        "before": "\"truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"truncate text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 13163,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-900\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-warning-bg px-2 py-0.5 text-[10px] font-medium nex-op-warning border nex-op-panel-warning-border\""
      },
      {
        "offset": 14063,
        "before": "\"bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-200 dark:border-red-800\"",
        "after": "\"nex-op-panel-danger-bg nex-op-danger nex-op-panel-danger-border\""
      },
      {
        "offset": 14292,
        "before": "\"bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-700\"",
        "after": "\"nex-op-panel-success-bg nex-op-panel-success-text nex-op-panel-success-border\""
      },
      {
        "offset": 14442,
        "before": "\"bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-900/80 dark:text-neutral-300 dark:border-neutral-700\"",
        "after": "\"nex-op-panel-subtle nex-op-secondary nex-op-border\""
      },
      {
        "offset": 15643,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-800 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-900\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-warning-bg px-2 py-0.5 text-[10px] nex-op-warning border nex-op-panel-warning-border\""
      },
      {
        "offset": 16223,
        "before": "\"flex flex-wrap items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-400\"",
        "after": "\"flex flex-wrap items-center gap-2 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 16433,
        "before": "\"inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-200\"",
        "after": "\"inline-flex items-center rounded-full nex-op-panel-success-bg px-2 py-0.5 text-[10px] nex-op-panel-success-text\""
      },
      {
        "offset": 17050,
        "before": "\"inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200\"",
        "after": "\"inline-flex items-center rounded-full nex-op-panel-subtle px-2 py-0.5 text-[10px] nex-op-secondary\""
      },
      {
        "offset": 17497,
        "before": "\"text-[10px] text-neutral-500 dark:text-neutral-500\"",
        "after": "\"text-[10px] nex-op-muted\""
      },
      {
        "offset": 18014,
        "before": "\"font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "offset": 18415,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 18882,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-200\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-success-bg px-1.5 py-0.5 text-[10px] font-medium nex-op-panel-success-text\""
      },
      {
        "offset": 19799,
        "before": "`\n                        mt-1 w-full flex-shrink-0 rounded-2xl border border-neutral-200\n                        bg-white p-4 shadow-sm lg:mt-0\n                        dark:border-neutral-700 dark:bg-neutral-900\n                        transition-[max-width,flex-basis] duration-300\n                        ${",
        "after": "`\n                        mt-1 w-full flex-shrink-0 rounded-2xl border nex-op-border\n                        nex-op-panel-surface p-4 shadow-sm lg:mt-0\n\n                        transition-[max-width,flex-basis] duration-300\n                        ${"
      },
      {
        "offset": 20387,
        "before": "\"text-xs font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 20610,
        "before": "\"inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-900\"",
        "after": "\"inline-flex items-center gap-1 rounded-full nex-op-panel-warning-bg px-2 py-0.5 text-[10px] font-medium nex-op-warning border nex-op-panel-warning-border\""
      },
      {
        "offset": 21245,
        "before": "\"inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-1 text-[10px] text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"inline-flex items-center gap-1 rounded-full border nex-op-border nex-op-panel-subtle px-2 py-1 text-[10px] nex-op-secondary nex-op-hover\""
      },
      {
        "offset": 22040,
        "before": "\"mt-3 grid grid-cols-2 gap-2 text-[11px] text-neutral-700 dark:text-neutral-300\"",
        "after": "\"mt-3 grid grid-cols-2 gap-2 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 22263,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 22769,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 22914,
        "before": "\"font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "offset": 23305,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 23975,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 24132,
        "before": "\"inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300\"",
        "after": "\"inline-flex items-center gap-1 font-medium nex-op-panel-success-text\""
      },
      {
        "offset": 24638,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 25177,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 25828,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 26451,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 26868,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 27395,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 27924,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 28435,
        "before": "\"mt-3 space-y-1 rounded-xl bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-100 dark:border-amber-900\"",
        "after": "\"mt-3 space-y-1 rounded-xl nex-op-panel-warning-bg px-3 py-2 text-[11px] nex-op-warning border nex-op-panel-warning-border\""
      },
      {
        "offset": 29895,
        "before": "`\n                                mt-4 overflow-hidden rounded-2xl border border-neutral-200\n                                bg-neutral-50 cursor-pointer\n                                dark:border-neutral-700 dark:bg-neutral-900\n                            `",
        "after": "`\n                                mt-4 overflow-hidden rounded-2xl border nex-op-border\n                                nex-op-panel-subtle cursor-pointer\n\n                            `"
      },
      {
        "offset": 30339,
        "before": "\"flex items-center gap-1 text-[11px] text-neutral-600 dark:text-neutral-300\"",
        "after": "\"flex items-center gap-1 text-[11px] nex-op-secondary\""
      },
      {
        "offset": 30691,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-50\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 31336,
        "before": "\"text-emerald-600 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 31498,
        "before": "\"text-red-600 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "offset": 31568,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 32325,
        "before": "\"text-neutral-500 dark:text-neutral-400\"",
        "after": "\"nex-op-muted\""
      },
      {
        "offset": 32738,
        "before": "\"inline-flex rounded-full border border-neutral-200 bg-neutral-50 p-0.5 text-[10px] dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"inline-flex rounded-full border nex-op-border nex-op-panel-subtle p-0.5 text-[10px]\""
      },
      {
        "offset": 33358,
        "before": "\"bg-sky-500 text-white\"",
        "after": "\"nex-op-progress-active nex-op-profile-action-text\""
      },
      {
        "offset": 33468,
        "before": "\"text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"nex-op-secondary nex-op-hover\""
      },
      {
        "offset": 34028,
        "before": "\"inline-flex rounded-full border border-neutral-200 bg-white p-[1px] dark:border-neutral-700 dark:bg-neutral-900\"",
        "after": "\"inline-flex rounded-full border nex-op-border nex-op-panel-surface p-[1px]\""
      },
      {
        "offset": 35017,
        "before": "\"bg-sky-500 text-white\"",
        "after": "\"nex-op-progress-active nex-op-profile-action-text\""
      },
      {
        "offset": 35131,
        "before": "\"text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800\"",
        "after": "\"nex-op-secondary nex-op-hover\""
      },
      {
        "offset": 36617,
        "before": "\"h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent dark:border-neutral-600\"",
        "after": "\"h-6 w-6 animate-spin rounded-full border-2 nex-op-panel-border-strong border-t-transparent\""
      },
      {
        "offset": 36765,
        "before": "\"text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"text-[11px] nex-op-muted\""
      },
      {
        "offset": 37070,
        "before": "\"flex h-full items-center justify-center px-3 text-center text-[11px] text-red-500\"",
        "after": "\"flex h-full items-center justify-center px-3 text-center text-[11px] nex-op-danger\""
      },
      {
        "offset": 37333,
        "before": "\"flex h-full items-center justify-center px-3 text-center text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"flex h-full items-center justify-center px-3 text-center text-[11px] nex-op-muted\""
      },
      {
        "offset": 45454,
        "before": "\"border-t border-amber-100 bg-amber-50/80 px-3 py-1.5 text-[10px] text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-100\"",
        "after": "\"border-t nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-1.5 text-[10px] nex-op-warning\""
      },
      {
        "offset": 46079,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/components/AddressesDialog.tsx": {
    "beforeSha256": "d42458e90f4d9be3c6bf4a44e94337df9e4878b8836b1b1dc19047763deca321",
    "edits": [
      {
        "offset": 3494,
        "before": "\"h-full w-full flex items-center justify-center text-sm text-neutral-600 dark:text-neutral-300\"",
        "after": "\"h-full w-full flex items-center justify-center text-sm nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/components/CustomerProfileCompletionCell.tsx": {
    "beforeSha256": "8c1c78b817d37a4ba0985a19c1472c5d88ebda96d95cd95307c4ef5ae3cb78b2",
    "edits": [
      {
        "offset": 1135,
        "before": "\"inline-flex rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-2 py-0.5 text-[10px] font-medium text-neutral-500 dark:text-neutral-400\"",
        "after": "\"inline-flex rounded-full border nex-op-border nex-op-panel-subtle px-2 py-0.5 text-[10px] font-medium nex-op-muted\""
      },
      {
        "offset": 1572,
        "before": "\"w-10 shrink-0 text-right text-[11px] font-semibold tabular-nums text-neutral-800 dark:text-neutral-100\"",
        "after": "\"w-10 shrink-0 text-right text-[11px] font-semibold tabular-nums nex-op-text\""
      },
      {
        "offset": 1728,
        "before": "\"h-1.5 min-w-[54px] flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800\"",
        "after": "\"h-1.5 min-w-[54px] flex-1 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "offset": 1859,
        "before": "\"h-full rounded-full bg-sky-500\"",
        "after": "\"h-full rounded-full nex-op-progress-active\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/components/ExternalProfileBulkAssignmentDialog.tsx": {
    "beforeSha256": "3d9b8c3673f4b63e76509ca4d75cfb84834577667450fbd990983e55bafd4a2a",
    "edits": [
      {
        "offset": 1628,
        "before": "\"text-emerald-700 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "offset": 1696,
        "before": "\"text-sky-700 dark:text-sky-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "offset": 1749,
        "before": "\"text-amber-700 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "offset": 1778,
        "before": "\"text-rose-700 dark:text-rose-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "offset": 11602,
        "before": "\"rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/60\"",
        "after": "\"rounded-xl border nex-op-border nex-op-panel-subtle px-4 py-3\""
      },
      {
        "offset": 11702,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 11866,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 12203,
        "before": "\"mt-3 grid gap-1 text-[11px] text-neutral-600 dark:text-neutral-300 sm:grid-cols-2\"",
        "after": "\"mt-3 grid gap-1 text-[11px] nex-op-secondary sm:grid-cols-2\""
      },
      {
        "offset": 12924,
        "before": "\"font-medium text-neutral-500 dark:text-neutral-400\"",
        "after": "\"font-medium nex-op-muted\""
      },
      {
        "offset": 13268,
        "before": "\"rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 dark:border-sky-900/50 dark:bg-sky-950/20 dark:text-sky-200\"",
        "after": "\"rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-4 py-3 text-sm nex-op-info\""
      },
      {
        "offset": 13528,
        "before": "\"rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-900/50 dark:bg-rose-950/20\"",
        "after": "\"rounded-xl border nex-op-panel-danger-border nex-op-panel-danger-bg px-4 py-3\""
      },
      {
        "offset": 13648,
        "before": "\"flex items-start gap-2 text-sm text-rose-800 dark:text-rose-200\"",
        "after": "\"flex items-start gap-2 text-sm nex-op-danger\""
      },
      {
        "offset": 14932,
        "before": "\"mt-2 max-h-56 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800\"",
        "after": "\"mt-2 max-h-56 overflow-y-auto rounded-xl border nex-op-border divide-y nex-op-profile-divider\""
      },
      {
        "offset": 15170,
        "before": "\"flex items-start gap-2 text-sm text-rose-700 dark:text-rose-300\"",
        "after": "\"flex items-start gap-2 text-sm nex-op-danger\""
      },
      {
        "offset": 15542,
        "before": "\"p-4 text-sm text-neutral-500\"",
        "after": "\"p-4 text-sm nex-op-muted\""
      },
      {
        "offset": 15784,
        "before": "\"p-4 text-sm text-neutral-500\"",
        "after": "\"p-4 text-sm nex-op-muted\""
      },
      {
        "offset": 15972,
        "before": "\"p-4 text-sm text-neutral-500\"",
        "after": "\"p-4 text-sm nex-op-muted\""
      },
      {
        "offset": 16647,
        "before": "\"bg-sky-50 dark:bg-sky-950/30\"",
        "after": "\"nex-op-shared-accent-bg\""
      },
      {
        "offset": 16675,
        "before": "\"hover:bg-neutral-50 dark:hover:bg-neutral-800/60\"",
        "after": "\"nex-op-hover\""
      },
      {
        "offset": 16778,
        "before": "\"text-sm font-semibold text-neutral-900 dark:text-neutral-100\"",
        "after": "\"text-sm font-semibold nex-op-text\""
      },
      {
        "offset": 16977,
        "before": "\"mt-1 text-[11px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-1 text-[11px] nex-op-muted\""
      },
      {
        "offset": 17431,
        "before": "\"space-y-3 rounded-xl border border-neutral-200 px-4 py-3 dark:border-neutral-800\"",
        "after": "\"space-y-3 rounded-xl border nex-op-border px-4 py-3\""
      },
      {
        "offset": 17525,
        "before": "\"text-xs font-semibold text-neutral-800 dark:text-neutral-200\"",
        "after": "\"text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 17796,
        "before": "\"rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-950/20\"",
        "after": "\"rounded-lg nex-op-panel-success-bg px-3 py-2\""
      },
      {
        "offset": 17891,
        "before": "\"text-lg font-bold text-emerald-800 dark:text-emerald-200\"",
        "after": "\"text-lg font-bold nex-op-panel-success-text\""
      },
      {
        "offset": 18021,
        "before": "\"text-[10px] text-emerald-700 dark:text-emerald-300\"",
        "after": "\"text-[10px] nex-op-panel-success-text\""
      },
      {
        "offset": 18167,
        "before": "\"rounded-lg bg-amber-50 px-3 py-2 dark:bg-amber-950/20\"",
        "after": "\"rounded-lg nex-op-panel-warning-bg px-3 py-2\""
      },
      {
        "offset": 18262,
        "before": "\"text-lg font-bold text-amber-800 dark:text-amber-200\"",
        "after": "\"text-lg font-bold nex-op-warning\""
      },
      {
        "offset": 18371,
        "before": "\"text-[10px] text-amber-700 dark:text-amber-300\"",
        "after": "\"text-[10px] nex-op-warning\""
      },
      {
        "offset": 18499,
        "before": "\"rounded-lg bg-sky-50 px-3 py-2 dark:bg-sky-950/20\"",
        "after": "\"rounded-lg nex-op-panel-info-bg px-3 py-2\""
      },
      {
        "offset": 18591,
        "before": "\"text-lg font-bold text-sky-800 dark:text-sky-200\"",
        "after": "\"text-lg font-bold nex-op-info\""
      },
      {
        "offset": 18693,
        "before": "\"text-[10px] text-sky-700 dark:text-sky-300\"",
        "after": "\"text-[10px] nex-op-info\""
      },
      {
        "offset": 18817,
        "before": "\"rounded-lg bg-neutral-100 px-3 py-2 dark:bg-neutral-900\"",
        "after": "\"rounded-lg nex-op-panel-subtle px-3 py-2\""
      },
      {
        "offset": 18908,
        "before": "\"text-lg font-bold text-neutral-800 dark:text-neutral-200\"",
        "after": "\"text-lg font-bold nex-op-text\""
      },
      {
        "offset": 19012,
        "before": "\"text-[10px] text-neutral-600 dark:text-neutral-400\"",
        "after": "\"text-[10px] nex-op-secondary\""
      },
      {
        "offset": 19227,
        "before": "\"flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:bg-amber-950/20 dark:text-amber-200\"",
        "after": "\"flex items-start gap-2 rounded-lg nex-op-panel-warning-bg px-3 py-2 text-[11px] nex-op-warning\""
      },
      {
        "offset": 19834,
        "before": "\"rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 dark:border-sky-900/50 dark:bg-sky-950/20\"",
        "after": "\"rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-4 py-3\""
      },
      {
        "offset": 19950,
        "before": "\"flex items-center justify-between text-xs font-semibold text-sky-900 dark:text-sky-100\"",
        "after": "\"flex items-center justify-between text-xs font-semibold nex-op-info\""
      },
      {
        "offset": 20235,
        "before": "\"mt-2 h-2 overflow-hidden rounded-full bg-sky-100 dark:bg-sky-900/40\"",
        "after": "\"mt-2 h-2 overflow-hidden rounded-full nex-op-progress-track\""
      },
      {
        "offset": 20373,
        "before": "\"h-full rounded-full bg-sky-600 transition-all\"",
        "after": "\"h-full rounded-full nex-op-progress-active transition-all\""
      },
      {
        "offset": 20752,
        "before": "\"rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden\"",
        "after": "\"rounded-xl border nex-op-border overflow-hidden\""
      },
      {
        "offset": 20842,
        "before": "\"px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 text-xs font-semibold text-neutral-800 dark:text-neutral-200\"",
        "after": "\"px-4 py-2.5 nex-op-panel-subtle text-xs font-semibold nex-op-text\""
      },
      {
        "offset": 21027,
        "before": "\"max-h-64 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800\"",
        "after": "\"max-h-64 overflow-y-auto divide-y nex-op-profile-divider\""
      },
      {
        "offset": 21329,
        "before": "\"font-medium text-neutral-800 dark:text-neutral-200\"",
        "after": "\"font-medium nex-op-text\""
      },
      {
        "offset": 21715,
        "before": "\"mt-0.5 max-w-sm text-[10px] text-neutral-500 dark:text-neutral-400\"",
        "after": "\"mt-0.5 max-w-sm text-[10px] nex-op-muted\""
      },
      {
        "offset": 22053,
        "before": "\"flex flex-wrap justify-end gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-800\"",
        "after": "\"flex flex-wrap justify-end gap-2 border-t nex-op-border pt-4\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/components/InfoPanel.tsx": {
    "beforeSha256": "f8a9bb562cb70e97fe532808af887f2e5b33d0def5ee7993ddabb151e56d9ed8",
    "edits": [
      {
        "offset": 1794,
        "before": "\"bg-gray-700\"",
        "after": "\"nex-op-panel-subtle\""
      },
      {
        "offset": 1818,
        "before": "\"bg-gray-300\"",
        "after": "\"nex-op-panel-subtle\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/components/TopBar.tsx": {
    "beforeSha256": "72c07158edad6d7feaf07912a1b5159c0dd040ed43fbbf29b83d03561f72d347",
    "edits": [
      {
        "offset": 18814,
        "before": "\"text-xs text-sky-500 ml-1 font-bold\"",
        "after": "\"text-xs nex-op-info ml-1 font-bold\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/clienti/views/AnagraficaView.tsx": {
    "beforeSha256": "7dfe41a83cf8264e367cd020751f4ff668a04dfc95debb8fb748ea259e17b2ff",
    "edits": [
      {
        "offset": 7788,
        "before": "\"h-4 w-4 cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-30\"",
        "after": "\"h-4 w-4 cursor-pointer nex-op-native-choice disabled:cursor-not-allowed disabled:opacity-30\""
      },
      {
        "offset": 8778,
        "before": "\"h-4 w-4 cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-30\"",
        "after": "\"h-4 w-4 cursor-pointer nex-op-native-choice disabled:cursor-not-allowed disabled:opacity-30\""
      },
      {
        "offset": 17870,
        "before": "\"mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2 dark:border-sky-900/50 dark:bg-sky-950/20\"",
        "after": "\"mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border nex-op-profile-accent-border nex-op-shared-accent-bg px-3 py-2\""
      },
      {
        "offset": 18576,
        "before": "\"h-7 w-7 shrink-0 border-sky-200 hover:bg-sky-100 dark:border-sky-800 dark:hover:bg-sky-950/50\"",
        "after": "\"h-7 w-7 shrink-0 nex-op-shared-assignment-exit\""
      },
      {
        "offset": 18886,
        "before": "\"text-xs font-semibold text-sky-900 dark:text-sky-100\"",
        "after": "\"text-xs font-semibold nex-op-accent\""
      },
      {
        "offset": 19091,
        "before": "\"rounded-full border border-sky-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200\"",
        "after": "\"rounded-full border nex-op-profile-accent-border nex-op-panel-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide nex-op-accent\""
      },
      {
        "offset": 19401,
        "before": "\"mt-0.5 text-[11px] text-sky-700 dark:text-sky-300\"",
        "after": "\"mt-0.5 text-[11px] nex-op-accent\""
      }
    ]
  },
  "packages/theme-system/src/operationalSharedPresentation.ts": {
    "beforeSha256": "e860a9577d616b19ec73396fd06db4134d0c679eb291aa07955b747203edec23",
    "edits": [
      {
        "offset": 14190,
        "before": "",
        "after": "    // Explicit shared panel overrides retain FD and tooltip cascade precedence.\n    \".nex-op-product-report-tooltip-bg\": {\"backgroundColor\": \"var(--nex-color-surface-overlay) !important\"},\n    \".nex-op-product-report-tooltip-text\": {\"color\": \"var(--nex-color-text-primary) !important\"},\n    \".nex-fd-button.nex-op-shared-profile-info-button:enabled\": {\"color\": \"var(--nex-color-accent-ink)\"},\n    \".nex-fd-button.nex-op-shared-profile-info-button:enabled:hover\": {\"color\": \"var(--nex-color-text-primary)\"},\n    \".nex-fd-button.nex-op-shared-assignment-exit:enabled\": {\"borderColor\": \"var(--nex-color-accent)\"},\n    \".nex-fd-button.nex-op-shared-assignment-exit:enabled:hover\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\", \"borderColor\": \"var(--nex-color-accent)\", \"color\": \"var(--nex-color-accent-ink)\"},\n"
      },
      {
        "offset": 15030,
        "before": "",
        "after": "        // Customer and product panel presentation; shared token authority only.\n        \".nex-op-shared-accent-bg\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\"},\n        \".nex-op-shared-accent-hover:hover\": {\"backgroundColor\": \"var(--nex-color-accent-soft)\"},\n        \".nex-op-shared-warning-hover:hover\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-warning-soft) 92%, var(--nex-color-warning) 8%)\"},\n        \".nex-op-shared-success-hover:hover\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-success-soft) 92%, var(--nex-color-success) 8%)\"},\n        \".nex-op-shared-success-text-hover:hover\": {\"color\": \"var(--nex-color-success)\"},\n        \".nex-op-shared-warning-ring\": {\"--tw-ring-color\": \"var(--nex-color-warning)\"},\n        \".nex-op-shared-media-control\": {\"backgroundColor\": \"var(--nex-color-surface-overlay)\", \"color\": \"var(--nex-color-text-primary)\"},\n        \".nex-op-shared-profile-glass-surface\": {\"backgroundColor\": \"color-mix(in srgb, var(--nex-color-surface) 20%, transparent)\"},\n        \".nex-op-shared-profile-glass\": {\"backgroundImage\": \"linear-gradient(to bottom, color-mix(in srgb, var(--nex-color-surface) 60%, transparent), color-mix(in srgb, var(--nex-color-surface) 10%, transparent), transparent)\", \"boxShadow\": \"0 12px 28px -18px var(--nex-overlay-backdrop)\"},\n"
      }
    ]
  }
};
const palette='packages/theme-system/src/operationalSharedPresentation.ts';
const colorWord=/^(?:(?:dark|hover|focus|focus-visible|disabled|placeholder):)*!?(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|decoration|divide(?:-[xy])?|accent|caret|shadow|from|via|to|placeholder)-(?:white|black|(?:neutral|gray|sky|emerald|amber|rose|red|orange)-\d+)(?:\/(?:\d+|\[[^\]\r\n]+\]))?$/;
const colorOccurrence=/(?<![\w-])(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|decoration|divide(?:-[xy])?|accent|caret|shadow|from|via|to|placeholder)-(?:white|black|(?:neutral|gray|sky|emerald|amber|rose|red|orange)-\d+)(?![\w-])(?:\/(?:\d+|\[[^\]\r\n]+\]))?/g;
function parse(f,s){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true);assert.equal(ast.parseDiagnostics.length,0,f);return ast;}
function literals(f,s){const ast=parse(f,s),out=new Map();function visit(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n))out.set(n.getStart(ast),n.getText(ast));ts.forEachChild(n,visit);}visit(ast);return out;}
// Financial & Operational Workflows: reverse only the exact additive style rules before historical verification.
const approvedFinancialStyleEdits = [
  {
    "offset": 810,
    "before": "",
    "after": "    // Financial and operational workflows: scoped overrides outrank FD variant defaults.\n    \".nex-fd-box.nex-op-finance-row\": { backgroundColor: surface, backgroundImage: \"none\", color: text, borderColor: border },\n    \".nex-fd-box.nex-op-finance-row:hover\": { backgroundColor: hover },\n    \".nex-fd-box.nex-op-finance-row:active\": { backgroundColor: css(\"--nex-color-pressed\") },\n    \".nex-fd-box.nex-op-finance-row[data-selected='true'], .nex-fd-box.nex-op-finance-row[data-selected='true']:hover, .nex-fd-box.nex-op-finance-row[data-selected='true']:active\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-fd-button.nex-op-finance-export:enabled\": { backgroundColor: surface, borderColor: css(\"--nex-color-border-strong\"), color: text },\n    \".nex-fd-button.nex-op-finance-export:enabled:hover\": { backgroundColor: hover },\n    \".nex-fd-button.nex-op-finance-close:enabled\": { color: muted },\n    \".nex-fd-button.nex-op-finance-close:enabled:hover\": { color: text },\n    \".nex-op-finance-filter-label label\": { backgroundColor: `${surface} !important` },\n"
  },
  {
    "offset": 26760,
    "before": "",
    "after": "        // Shared native controls, data indicators and adaptive financial chrome.\n        \".nex-op-finance-divider\": { backgroundColor: border },\n        \".nex-op-finance-series-profit\": { backgroundColor: css(\"--nex-color-core-ink\") },\n        \".nex-op-finance-series-margin\": { backgroundColor: css(\"--nex-color-text-secondary\") },\n        \".nex-op-finance-danger-fill\": { backgroundColor: css(\"--nex-color-danger\"), color: css(\"--nex-color-danger-contrast\") },\n        \".nex-op-finance-glass\": { backgroundColor: `color-mix(in srgb, ${surface} 75%, transparent)` },\n        \".nex-op-finance-scrim\": { backgroundColor: css(\"--nex-overlay-backdrop\") },\n        \".nex-op-finance-scrim-light\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-overlay-backdrop\")} 20%, transparent)` },\n        \".nex-op-finance-field\": { backgroundColor: surface, color: text },\n        \".nex-op-finance-focus:focus-visible\": { \"--tw-ring-color\": focus, outline: `2px solid ${focus}`, outlineOffset: \"2px\" },\n        \".nex-op-finance-top-shadow\": { boxShadow: `0 -2rem 2rem ${css(\"--nex-overlay-backdrop\")}` },\n"
  }
];
function stripFinancialStyles(body){
 for(const e of [...approvedFinancialStyleEdits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,"financial style addition drift");
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 return body;
}
// Commercial & AI: reverse the exact approved additive rules before historical verification.
const approvedCommercialStyleEdits = [
  {
    "offset": 810,
    "before": "",
    "after": "    // Commercial & AI: explicit presentation overrides, using the same semantic authority.\n    \".nex-op-commercial-important-hover:hover, .nex-fd-button.nex-op-commercial-important-hover:enabled:hover\": { backgroundColor: `${hover} !important` },\n    \".nex-op-commercial-important-muted\": { color: `${muted} !important` },\n    \".nex-op-commercial-important-text\": { color: `${text} !important` },\n    \".nex-op-commercial-segment-active, .nex-op-commercial-segment-active:hover, .nex-op-commercial-segment-active:active\": { backgroundColor: `${css(\"--nex-color-accent\")} !important`, color: `${css(\"--nex-color-accent-contrast\")} !important` },\n    \".nex-op-commercial-segment-idle\": { backgroundColor: `${surface} !important`, color: `${text} !important` },\n    \".nex-op-commercial-card\": { backgroundColor: `${surface} !important` },\n    \".nex-op-commercial-card-subtle\": { backgroundColor: subtle },\n    \".nex-fd-box.nex-op-commercial-product-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border },\n    \".MuiTypography-root.nex-op-commercial-mui-muted, .nex-op-commercial-mui-muted\": { color: muted },\n    \".MuiTypography-root.nex-op-commercial-mui-text, .nex-op-commercial-mui-text\": { color: text },\n    \".MuiTypography-root.nex-op-commercial-mui-secondary, .nex-op-commercial-mui-secondary\": { color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-commercial-selection-bg\": { backgroundColor: css(\"--nex-color-accent-soft\") },\n    \".nex-op-commercial-selection-hover:hover\": { backgroundColor: `color-mix(in srgb, ${css(\"--nex-color-accent-soft\")} 90%, ${accent})`, color: css(\"--nex-color-accent-ink\") },\n    \".nex-op-commercial-selection-border\": { borderColor: accent },\n    \".nex-op-commercial-filter-tag, .nex-fd-box.nex-op-commercial-filter-tag\": { backgroundColor: css(\"--nex-color-warning-soft\"), backgroundImage: \"none\", color: css(\"--nex-color-warning\") },\n    \".nex-op-commercial-tag-remove\": { color: css(\"--nex-color-danger\") },\n    \".nex-fd-button.nex-op-commercial-tag-hover:enabled:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-info-hover:hover\": { backgroundColor: hover },\n    \".nex-op-commercial-zebra:nth-child(even)\": { backgroundColor: subtle },\n    \".nex-op-commercial-spinner\": { borderColor: accent, borderTopColor: \"transparent\" },\n    \".nex-op-commercial-danger-marker\": { backgroundColor: css(\"--nex-color-danger-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-danger\")}` },\n    \".nex-op-commercial-info-marker\": { backgroundColor: css(\"--nex-color-info-soft\"), boxShadow: `inset 0 0 0 1px ${css(\"--nex-color-info\")}` },\n    \".nex-op-commercial-exceeded\": { backgroundColor: css(\"--nex-color-success\"), color: css(\"--nex-color-success-contrast\") },\n    \".nex-op-commercial-neutral-strong\": { backgroundColor: css(\"--nex-color-surface-elevated\") },\n"
  }
];
// Documents & Tools: reverse only the exact additive shared rules.
const documentsStyleAddition="    // Documents and tools: scoped FD overrides, adaptive preview chrome and SQL tokens.\n    \".nex-op-doc-card, .nex-fd-box.nex-op-doc-card\": { backgroundColor: surface, backgroundImage: \"none\", borderColor: border, color: text },\n    \".nex-op-doc-card.nex-op-doc-hover:hover, .nex-fd-box.nex-op-doc-card.nex-op-doc-hover:hover\": { backgroundColor: hover },\n    \".nex-op-doc-card.nex-op-doc-selected, .nex-fd-box.nex-op-doc-card.nex-op-doc-selected\": { backgroundColor: css(\"--nex-color-accent-soft\"), borderColor: accent, \"--tw-ring-color\": accent },\n    \".nex-op-doc-sticky\": { backgroundColor: `color-mix(in srgb, ${surface} 95%, transparent)` },\n    \".nex-op-doc-avatar\": { backgroundColor: subtle, color: css(\"--nex-color-text-secondary\") },\n    \".nex-op-doc-preview-gradient\": { \"--tw-gradient-stops\": `${css(\"--nex-color-disabled-bg\")}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${css(\"--nex-color-disabled-bg\")}, ${subtle})` },\n    \".nex-op-doc-folder-gradient\": { \"--tw-gradient-stops\": `${surface}, ${subtle}`, backgroundImage: `linear-gradient(to bottom right, ${surface}, ${subtle})` },\n    \".nex-op-doc-overlay-message\": { backgroundColor: surface, color: text },\n    \".nex-op-doc-overlay-error\": { backgroundColor: css(\"--nex-color-danger-soft\"), color: css(\"--nex-color-danger\") },\n    \".nex-op-doc-tool-icon\": { backgroundColor: css(\"--nex-color-accent-soft\"), color: css(\"--nex-color-accent-ink\") },\n    \".nex-fd-button.nex-op-doc-query-token:enabled\": { backgroundColor: css(\"--nex-color-info-soft\"), color: css(\"--nex-color-info\"), borderColor: css(\"--nex-color-info\"), backgroundImage: \"none\" },\n    \".nex-fd-button.nex-op-doc-query-token:enabled:hover\": { backgroundColor: hover, color: css(\"--nex-color-info\") },\n    \".nex-op-doc-control-border, .nex-fd-button.nex-op-doc-control-border, .nex-fd-icon-button.nex-op-doc-control-border\": { borderColor: border },\n    \".nex-fd-box.nex-op-doc-box-muted\": { color: muted },\n    \".nex-op-doc-responsive-border\": { borderRightColor: border },\n";
function stripDocumentsStyles(body){const index=body.indexOf(documentsStyleAddition);assert.ok(index>=0,"documents style addition drift");assert.equal(body.indexOf(documentsStyleAddition,index+1),-1);return body.slice(0,index)+body.slice(index+documentsStyleAddition.length);}
function stripCommercialStyles(body){
 body=stripDocumentsStyles(body);
 for(const e of [...approvedCommercialStyleEdits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,"commercial style addition drift");
  body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
 }
 return body;
}
const {undoInline}=require('./inline-presentation-contract.cjs');
const sharedTransitions=require('./shared-operational-gn-transition-history.json');
function historicalSharedSource(f,s){
 s=s.replace(/\r\n/g,'\n');
 const entry=sharedTransitions[f];if(!entry)return s;
 assert.equal(hash(entry.historicalSource),entry.historicalSha256,f+': historical source integrity');
 const actual=hash(s);
 assert.ok(actual===entry.approvedIntermediateSha256||actual===entry.historicalSha256,f+': unregistered shared operational intermediate transition '+actual);
 return entry.historicalSource;
}
function reverse(f,s){s=undoInline(f,historicalSharedSource(f,s));const c=contracts[f];if(f===palette)s=stripCommercialStyles(s);if(f===palette)s=stripFinancialStyles(s);if(f!==palette){const ast=literals(f,s);for(const e of c.edits)assert.equal(ast.get(e.offset),e.after,`${f}: approved literal at ${e.offset}`);}for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){assert.equal(s.slice(e.offset,e.offset+e.after.length),e.after,f);s=s.slice(0,e.offset)+e.before+s.slice(e.offset+e.after.length);}assert.equal(hash(s),c.beforeSha256,`${f}: non-presentation source drift`);return s;}
function structural(raw){return raw.slice(1,raw.endsWith('${')?-2:-1).split(/\s+/).filter(Boolean).filter(t=>!colorWord.test(t)&&!t.startsWith('nex-op-')&&!['bg-gradient-to-b','to-transparent','dark:via-transparent','shadow-[0_12px_28px_-18px_rgba(15,23,42,0.38)]'].includes(t));}
test('all 20 active sources retain exact non-presentation preimages and structural utility sequences; canonical style additions are reversible',()=>{
 let count=0;
 for(const [f,c] of Object.entries(contracts)){const live=readLive(f),s=read(f),before=reverse(f,s);parse(f,live);parse(f,s);parse(f,before);assert.equal(reverse(f,s.replace(/\n/g,'\r\n')),before,f);
  if(sharedTransitions[f]){
   assert.throws(()=>reverse(f,s+'\n// unregistered shared operational change'),/unregistered shared operational intermediate transition/,f);
   assert.equal(reverse(f,sharedTransitions[f].historicalSource),before,f);
  }
  if(f===palette)continue;
  assert.equal([...live.matchAll(colorOccurrence)].length,0,f);assert.equal([...s.matchAll(colorOccurrence)].length,0,f);count+=[...before.matchAll(colorOccurrence)].length;
  const prev=literals(f,before);let delta=0;for(const e of c.edits){assert.equal(prev.get(e.offset-delta),e.before,f);assert.deepEqual(structural(e.after),structural(e.before),`${f}: ${e.before}`);delta+=e.after.length-e.before.length;}
 }
 assert.equal(count,1143);assert.equal(Object.keys(contracts).length,21);
});
test('mutation guards reject operational, data, selection, and layout changes',()=>{
 const mutations=[['customerProfile/utils.ts','status === "PROFILATO"','status === "DA_RIVEDERE"'],['customersPanel/index.tsx','props.closeOnBackdrop === false','props.closeOnBackdrop === true'],['SuppliersSection.tsx','onChangeSelectedKey(s.name)','onChangeSelectedKey(selected.name)'],['ExternalProfileBulkAssignmentDialog.tsx','plan.reassignments','plan.unavailable'],['InfoPanel.tsx','keyProp: "sfrs"','keyProp: "sftot"'],['HeaderSection.tsx','max-h-[90vh]','max-h-[80vh]']];
 for(const [suffix,from,to] of mutations){const f=Object.keys(contracts).find(f=>f.endsWith(suffix));assert.ok(f,suffix);const s=read(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>reverse(f,s.replace(from,to)),f);}
});
test('profile status dot mapping retains distinct review, progress, success and fallback; existing status variants are unchanged',()=>{
 const f=Object.keys(contracts).find(f=>f.endsWith('customerProfile/utils.ts'));const {profileStatusDotClass}=load(f);
 assert.equal(profileStatusDotClass('PROFILATO'),'nex-op-profile-success-dot');assert.equal(profileStatusDotClass('DA_RIVEDERE'),'nex-op-profile-warning-dot');assert.equal(profileStatusDotClass('IN_CORSO'),'nex-op-info-dot');assert.equal(profileStatusDotClass(null),'nex-op-profile-neutral-dot');
 const s=read(f);assert.match(s,/status === "IN_CORSO" \|\| status === "DA_RIVEDERE"\) return "warn"/);
});
test('comment-only residual is byte-preserved and replaced customer panel implementations remain untouched',()=>{
 const prefix='apps/nex-legacy/src/components/UI/panels/';const f=prefix+'customerNotes/components/dialogs/CustomerNotesDiscussionDialog.tsx';
 assert.equal(hash(read(f)),"3828a748d23938db3a0f41672029b9591c5e7e1eabb7e05b8b456f199de42c15");assert.equal([...read(f).matchAll(colorOccurrence)].length,4);
 for(const [f,h] of Object.entries({"apps/nex-legacy/src/components/UI/panels/customersPanel/components/Fido.tsx": "9f3fdf8219ecb1665dcf2e4f07c2fd74acbf1335bffcc551a7c24761df0ac334", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Credit.tsx": "060044e97549debd31b7a8c7e5e1e3cfdcdfa5c0663523881056f3104996e0c1", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Backorders.tsx": "b85ff65cd2e6e123a528c85c8ed13e09d2a38237f4075f056196c671ca97599a", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Payments.tsx": "57e0ae543e67ac9295ea24097acf08e742da686ce40ed623e54ea0738dc0f8d4", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/Anagrafica.tsx": "144dfeb1ca1329cc7070d34347954b475fe386edac9645aebad74c656f23c998"}))assert.equal(hash(read(f)),h,f);
});
function lum(rgb){const x=typeof rgb==='string'?[1,3,5].map(i=>parseInt(rgb.slice(i,i+2),16)):rgb;assert.equal(x.length,3);const a=x.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const blend=(a,b,p)=>rgb(a).map((v,i)=>v*p+rgb(b)[i]*(1-p));
const selectorNames=new Set(Object.keys(styles).flatMap(x=>x.match(/\.nex-op-[\w-]+/g)||[]));
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`shared panels ${mode}/${accent}: resolved colors, controls, status and selection contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const x=t['--nex-color-'+k];assert.match(x,/^#[0-9a-f]{6}$/i,k);return x;};
 for(const bg of ['surface','surface-subtle','surface-overlay','bg-app','accent-soft'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const tone of ['warning','success','danger','info']){assert.ok(ratio(v(tone),v(tone+'-soft'))>=4.5,tone);assert.ok(ratio(v(tone),v('surface'))>=3,tone);}
 for(const tone of ['warning','success'])assert.ok(ratio(v(tone),blend(v(tone+'-soft'),v(tone),.92))>=4.5,`${tone} hover`);
 for(const bg of ['surface','surface-subtle','accent-soft'])assert.ok(ratio(v('accent-ink'),v(bg))>=4.5,`accent-ink/${bg}`);
 assert.ok(ratio(v('accent-contrast'),v('accent'))>=4.5);assert.ok(ratio(v('accent'),v('disabled-bg'))>=3);assert.ok(ratio(v('border-strong'),v('surface'))>=3);assert.ok(ratio(v('focus-ring'),v('surface'))>=3);
 for(const bg of ['surface','surface-subtle','surface-overlay'])for(const fg of ['text-primary','text-secondary','text-muted'])assert.ok(ratio(v(fg),blend(v('surface'),v(bg),.9))>=4.5,`${fg}/glass`);
 for(const [f,c] of Object.entries(contracts)){if(f===palette)continue;for(const e of c.edits){const old=new Set(e.before.match(/\bnex-op-[\w-]+/g)||[]);for(const name of new Set(e.after.match(/\bnex-op-[\w-]+/g)||[]))if(!old.has(name))assert.ok(selectorNames.has('.'+name),`${f}: ${name}`);}}
 for(const [s,p] of Object.entries(styles)){if(!s.includes('nex-op-shared-')&&!s.includes('nex-op-product-report-tooltip-'))continue;for(const value of Object.values(p))for(const m of String(value).matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],`${s}: ${m[1]}`);}
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits shared panel semantic roles, FD override precedence, glass and media controls',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const x of ['.nex-fd-button.nex-op-shared-profile-info-button:enabled:hover','.nex-fd-button.nex-op-shared-assignment-exit:enabled:hover','.nex-op-shared-media-control','.nex-op-shared-profile-glass','.nex-op-product-report-tooltip-bg','var(--nex-color-surface-overlay)'])assert.ok(markup.includes(x),x);
});
