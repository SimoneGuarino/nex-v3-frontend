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
 if(side==='after')body=require('./context-command-contract.cjs').undoContextCommands(f,require('./quotation-detail-access-contract.cjs').undoQuotationDetailAccess(f,body));
 // P02.3e.3c.2c: restore the two inline badge presentation values for the previous contract only.
 if(f.endsWith('/components/details/lock/index.tsx') && side==='after') {
  assert.equal(body.split("background: \"var(--nex-color-info-soft)\"").length-1,1);body=body.replace("background: \"var(--nex-color-info-soft)\"","background: \"rgba(96,165,250,0.18)\"");
  assert.equal(body.split("border: \"1px solid var(--nex-color-info)\"").length-1,1);body=body.replace("border: \"1px solid var(--nex-color-info)\"","border: \"1px solid rgba(96,165,250,0.55)\"");
 }
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/quotazioni/components/SkeletonLoader.tsx": {
    "sha256": "fe6ff727a3144b383e45e49b90487175af456900d3cf0ea7a51f37219a8a9892",
    "changes": [
      {
        "i": 3,
        "kind": "TemplateHead",
        "before": "`w-full gap-4 flex dark:bg-neutral-800 ${",
        "after": "`w-full gap-4 flex nex-op-quote-skeleton-shell ${"
      },
      {
        "i": 7,
        "kind": "NoSubstitutionTemplateLiteral",
        "before": "`col-span-1 w-full \n                    md:w-[calc((100%-16px)/2)] xl:w-[calc((100%-64px)/4)] bg-gray-200 dark:bg-gray-700 rounded`",
        "after": "`col-span-1 w-full \n                    md:w-[calc((100%-16px)/2)] xl:w-[calc((100%-64px)/4)] nex-op-skeleton rounded`"
      }
    ],
    "comments": [
      [
        "Usa tailwindcss (animate-pulse, bg-gray-200 / dark:bg-gray-700)",
        "Usa tailwindcss (animate-pulse); colori semantici condivisi."
      ]
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/cards/quotation.tsx": {
    "sha256": "4ad32f18b62716708108002441286495e99c127f9e900a0227d86465411582e9",
    "changes": [],
    "comments": [
      [
        "className=\"text-[11px] uppercase tracking-[0.16em] text-neutral-400\">Dettagli extra:",
        "className=\"text-[11px] uppercase tracking-[0.16em] nex-op-secondary\">Dettagli extra:"
      ]
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/ClosureWizard.tsx": {
    "sha256": "198fc8101360412a7f23a1682d1b1ace5dd43c36793b31ca914bc5b6ca340f42",
    "changes": [],
    "comments": [
      [
        "className=\"mb-4 border border-blue-200/70 dark:border-blue-500/20 bg-blue-50/70 dark:bg-blue-500/10\"",
        "className=\"mb-4 border nex-op-panel-info-border nex-op-panel-info-bg\""
      ],
      [
        "className=\"text-sm text-blue-800 dark:text-blue-200\">Nella testata",
        "className=\"text-sm nex-op-info\">Nella testata"
      ]
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/closure/OCFBMappingTable.tsx": {
    "sha256": "c8afcaec24cc13ba1334929ab37397e6bb899a9468c7b8b1454f52ccf658ce52",
    "changes": [
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"divide-y divide-neutral-200/70 dark:divide-neutral-800\"",
        "after": "\"divide-y nex-op-workplane-divider\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"md:hidden divide-y divide-neutral-200/70 dark:divide-neutral-800\"",
        "after": "\"md:hidden divide-y nex-op-workplane-divider\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/lock/index.tsx": {
    "sha256": "8f89613e751aaa6d202b07f5ff06f427cfbb1e5887b8d0806f42d8dededfaa9d",
    "changes": [
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"border-blue-300 text-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700/30 dark:text-blue-300\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"border-yellow-300 text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-700/30 dark:text-yellow-300\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 26,
        "kind": "StringLiteral",
        "before": "\"border-red-300 text-red-600 bg-red-50 dark:bg-red-900/20 dark:border-red-700/30 dark:text-red-300\"",
        "after": "\"nex-op-status-danger\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx": {
    "sha256": "0581b9d070f4fb0f0178486d94037b358961cb0511911c1d040aacdd952e3e51",
    "changes": [
      {
        "i": 55,
        "kind": "StringLiteral",
        "before": "\"text-orange-400 size-5\"",
        "after": "\"nex-op-warning size-5\""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"text-red-500 size-6\"",
        "after": "\"nex-op-danger size-6\""
      },
      {
        "i": 59,
        "kind": "StringLiteral",
        "before": "\"text-red-500 size-6\"",
        "after": "\"nex-op-danger size-6\""
      },
      {
        "i": 278,
        "kind": "StringLiteral",
        "before": "\"mb-2 flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100\"",
        "after": "\"mb-2 flex items-center gap-3 rounded-lg border nex-op-status-warning px-4 py-2 text-sm\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/pages/quotationDetails.tsx": {
    "sha256": "350c9af4cef25e5e07d864a2d6c88fb55e91a7792c6b63f3d4b246c236032ed4",
    "changes": [
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"rounded-2xl border border-red-200 bg-red-50 \n                dark:border-red-500/40 dark:bg-red-900/10 px-4 py-3 text-sm mt-2\"",
        "after": "\"rounded-2xl border nex-op-status-danger\n                px-4 py-3 text-sm mt-2\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"inline-block mr-2 text-red-500\"",
        "after": "\"inline-block mr-2 nex-op-danger\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"text-red-700 dark:text-red-400\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 90,
        "kind": "StringLiteral",
        "before": "\"flex items-start gap-2 rounded-xl border border-sky-200/80 bg-sky-50/55 px-3 py-2 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/20 dark:text-sky-100\"",
        "after": "\"flex items-start gap-2 rounded-xl border nex-op-status-info px-3 py-2\""
      },
      {
        "i": 91,
        "kind": "StringLiteral",
        "before": "\"mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500\"",
        "after": "\"mt-1 h-1.5 w-1.5 shrink-0 rounded-full nex-op-info-dot\""
      },
      {
        "i": 94,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[10px] leading-4 text-sky-800/75 dark:text-sky-200/75\"",
        "after": "\"mt-0.5 text-[10px] leading-4 nex-op-info\""
      },
      {
        "i": 99,
        "kind": "StringLiteral",
        "before": "\"flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/20 dark:text-amber-100\"",
        "after": "\"flex items-start gap-2 rounded-xl border nex-op-status-warning px-3 py-2\""
      },
      {
        "i": 100,
        "kind": "StringLiteral",
        "before": "\"mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500\"",
        "after": "\"mt-1 h-1.5 w-1.5 shrink-0 rounded-full nex-op-status-bar-warning\""
      },
      {
        "i": 103,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 text-[10px] leading-4 text-amber-800/75 dark:text-amber-200/75\"",
        "after": "\"mt-0.5 text-[10px] leading-4 nex-op-warning\""
      },
      {
        "i": 211,
        "kind": "StringLiteral",
        "before": "\"border border-neutral-200 dark:border-neutral-700\"",
        "after": "\"border nex-op-quote-search-border\""
      },
      {
        "i": 252,
        "kind": "StringLiteral",
        "before": "\"mt-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100\"",
        "after": "\"mt-2 rounded-lg border nex-op-status-warning px-4 py-2 text-sm\""
      },
      {
        "i": 300,
        "kind": "StringLiteral",
        "before": "\"text-sm text-neutral-500\"",
        "after": "\"text-sm nex-op-secondary\""
      },
      {
        "i": 320,
        "kind": "StringLiteral",
        "before": "\"text-sm text-neutral-700 dark:text-neutral-200\"",
        "after": "\"text-sm nex-op-text\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/sidePanel/SidePanelShell.tsx": {
    "sha256": "3349c7fdd6e2cd437f5525c6986c91942f3b15b746f5ced5ef2f83adec12bd56",
    "changes": [
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4 dark:border-neutral-800/80\"",
        "after": "\"flex shrink-0 items-center justify-between border-b nex-op-border px-5 py-4\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 truncate\"",
        "after": "\"text-sm font-semibold tracking-tight nex-op-text truncate\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/5 bg-white/70 text-neutral-600 shadow-sm transition dark:border-white/10 dark:bg-neutral-900/70 dark:text-neutral-300\"",
        "after": "\"inline-flex h-8 w-8 items-center justify-center rounded-full border nex-op-border nex-op-panel-surface nex-op-secondary shadow-sm transition\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"hover:bg-white hover:text-neutral-900 dark:hover:bg-neutral-900\"",
        "after": "\"nex-op-hover nex-op-hover-text\""
      }
    ],
    "comments": []
  }
};

const quote='apps/nex-legacy/src/layouts/quotazioni/';
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation residual details ${mode}/${accent}: lock, delegation and panel contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','warning','danger']){
  const r=styles['.nex-op-status-'+role];const bg=resolve(r.backgroundColor);pair(resolve(r.color),bg);pair(resolve(styles['.nex-op-'+role].color),bg);
  for(const key of ['surface','surface-subtle','surface-elevated','surface-overlay'])pair(resolve(styles['.nex-op-'+role].color),t['--nex-color-'+key]);
 }
 pair(resolve(styles['.nex-op-info-dot'].backgroundColor),resolve(styles['.nex-op-status-info'].backgroundColor),3);
 pair(resolve(styles['.nex-op-status-bar-warning'].backgroundColor),resolve(styles['.nex-op-status-warning'].backgroundColor),3);
 for(const key of ['surface','surface-subtle','surface-elevated','surface-overlay','pressed','hover']){
  pair(resolve(styles['.nex-op-text'].color),t['--nex-color-'+key]);pair(resolve(styles['.nex-op-secondary'].color),t['--nex-color-'+key]);
 }
 pair(resolve(styles['.nex-op-secondary'].color),resolve(styles['.nex-op-panel-surface'].backgroundColor));
 pair(resolve(styles['.nex-op-hover-text:hover'].color),resolve(styles['.nex-op-hover:hover'].backgroundColor));
 assert.equal(resolve(operationalSharedStyles['.nex-fd-box.nex-op-quote-skeleton-shell'].backgroundColor),t['--nex-color-surface-subtle']);
 assert.equal(resolve(styles['.nex-op-skeleton'].backgroundColor),t['--nex-color-disabled-bg']);
 assert.equal(resolve(operationalSharedStyles['.nex-fd-button.nex-op-quote-search-border'].borderColor),t['--nex-color-border']);
 assert.equal(resolve(styles['.nex-op-quote-search-border'].borderColor),t['--nex-color-border']);
 assert.equal(resolve(styles['.nex-op-workplane-divider > :not(:last-child)'].borderColor),t['--nex-color-border']);
});
test('eight residual quotation sources retain exact non-presentation fingerprints, including dormant code',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after',h.comments),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after',h.comments),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|divide|accent)-(?:slate|gray|neutral|red|amber|yellow|orange|emerald|sky|blue|white|black)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('quotation residual fingerprints reject callback, geometry, state and dormant-code mutations',()=>{
 for(const [f,from,to] of [
  ['components/SkeletonLoader.tsx','height = 360','height = 180'],
  ['components/details/cards/quotation.tsx','{/*(((quotation.extra','{/*(((quotation.extraX'],
  ['components/details/closure/ClosureWizard.tsx','await onConfirm(draft)','await onConfirm({...draft})'],
  ['components/details/closure/OCFBMappingTable.tsx','onChange(next)','onChange([])'],
  ['components/details/lock/index.tsx','await onRejectUnlock(reason)','await onRejectUnlock("")'],
  ['pages/index.tsx','value: "APERTA"','value: "BOZZA"'],
  ['pages/quotationDetails.tsx','removeFromCart(d._id)','removeFromCart("other")'],
  ['sidePanel/SidePanelShell.tsx','event.stopPropagation()','event.preventDefault()'],
  ['components/SkeletonLoader.tsx','gap-4 flex','gap-2 flex'],
 ]){const file=quote+f,s=read(file);assert.notEqual(s.replace(from,to),s,file);const h=contracts[file];let got;try{got=fingerprint(file,s.replace(from,to),h.changes,'after',h.comments);}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256,file);}
});
test('quotation lock, mapping, delegation and panel presentation retains explicit status and interaction contracts',()=>{
 const lock=read(quote+'components/details/lock/index.tsx');for(const tone of ['info','warning','danger'])assert.ok(lock.includes(`tone === "${tone}" ? "nex-op-status-${tone}" : ""`));assert.match(lock,/role=\{tone === "danger" \? "alert" : "status"\}/);assert.match(lock,/aria-live=\{tone === "danger" \? "assertive" : "polite"\}/);
 const map=read(quote+'components/details/closure/OCFBMappingTable.tsx');assert.equal((map.match(/divide-y nex-op-workplane-divider/g)||[]).length,2);
 const pages=read(quote+'pages/index.tsx');assert.match(pages,/value: "APERTA", icon: <TfiTimerIcon className="nex-op-warning size-5"/);for(const v of ['KO','ANNULLATA'])assert.ok(pages.includes(`value: "${v}", icon: <IoCloseCircleOutlineIcon className="nex-op-danger size-6"`));
 const details=read(quote+'pages/quotationDetails.tsx');assert.match(details,/nex-op-status-info px-3 py-2[\s\S]*nex-op-info-dot[\s\S]*Operi in sostituzione di/);assert.match(details,/nex-op-status-warning px-3 py-2[\s\S]*nex-op-status-bar-warning[\s\S]*Proposta lavorata in sostituzione/);assert.match(details,/className="border nex-op-quote-search-border"/);
 const panel=read(quote+'sidePanel/SidePanelShell.tsx');assert.match(panel,/disabled=\{closeDisabled\}/);assert.match(panel,/closeDisabled\s*\? "cursor-not-allowed opacity-50"\s*:\s*"nex-op-hover nex-op-hover-text"/);assert.match(panel,/onWheelCapture=\{\(event\) => event.stopPropagation\(\)\}/);
 const wizard=read(quote+'components/details/closure/ClosureWizard.tsx');assert.match(wizard,/\{\/\*qts\?\.tipologia == "BID_PASSIVO"[\s\S]*0019 BID DA VENDOR[\s\S]*<\/FDBox>\*\/\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits residual quotation lock, search border, skeleton and divider selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-fd-box.nex-op-quote-skeleton-shell','.nex-fd-button.nex-op-quote-search-border','.nex-op-workplane-divider','.nex-op-status-warning','.nex-op-status-danger','.nex-op-status-info','.nex-op-hover-text:hover'])assert.ok(markup.includes(key),key);
});
