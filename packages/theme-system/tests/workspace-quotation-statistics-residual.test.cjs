const {undoQuotationKpiChanges}=require("./quotation-kpi-group-native-contract.cjs");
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
function fingerprint(f,body,changes,side,comments=[]){body=side==='after'?undoQuotationKpiChanges(f,body):body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/quotazioni/components/StatsPanel.tsx": {
    "sha256": "13b0e249d3b341419b10e94681f4d8c6420129a6b2fad9145a3b9a94b77333f5",
    "changes": [
      {
        "i": 41,
        "kind": "StringLiteral",
        "before": "\"\n                relative mb-2 w-full shrink-0 overflow-hidden\n                border-slate-200/80\n                bg-gradient-to-br from-white via-white to-blue-50/60\n                p-3\n                dark:border-white/10\n                dark:from-neutral-950 dark:via-neutral-950 dark:to-blue-950/25\n            \"",
        "after": "\"\n                relative mb-2 w-full shrink-0 overflow-hidden\n                nex-op-analytics-card\n                p-3\n            \""
      },
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full bg-blue-500/20 blur-3xl\"",
        "after": "\"pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full nex-op-panel-info-bg blur-3xl\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"pointer-events-none absolute -bottom-24 left-24 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl\"",
        "after": "\"pointer-events-none absolute -bottom-24 left-24 h-44 w-44 rounded-full nex-op-panel-success-bg blur-3xl\""
      },
      {
        "i": 47,
        "kind": "TemplateHead",
        "before": "`\n                      flex w-full items-center gap-3 rounded-xl text-left\n                      focus:outline-none\n                      focus-visible:ring-2 focus-visible:ring-blue-500\n                      focus-visible:ring-offset-2\n                      dark:focus-visible:ring-offset-neutral-950\n                      ${",
        "after": "`\n                      flex w-full items-center gap-3 rounded-xl text-left\n                      focus:outline-none\n                      focus-visible:ring-2 nex-op-analytics-focus-offset\n                      focus-visible:ring-offset-2\n                      ${"
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"\n                          grid h-10 w-10 shrink-0 place-items-center rounded-2xl\n                          bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100\n                          dark:bg-blue-500/15 dark:text-blue-300\n                          dark:ring-blue-500/20\n                        \"",
        "after": "\"\n                          grid h-10 w-10 shrink-0 place-items-center rounded-2xl\n                          nex-op-status-info shadow-sm ring-1\n                        \""
      },
      {
        "i": 57,
        "kind": "StringLiteral",
        "before": "\"text-base font-bold tracking-tight text-slate-950 dark:text-white\"",
        "after": "\"text-base font-bold tracking-tight nex-op-text\""
      },
      {
        "i": 58,
        "kind": "StringLiteral",
        "before": "\"\n                inline-flex items-center gap-1 rounded-full\n                bg-blue-100 px-2 py-0.5\n                text-[10px] font-bold uppercase tracking-wide text-blue-700\n                dark:bg-blue-500/15 dark:text-blue-200\n              \"",
        "after": "\"\n                inline-flex items-center gap-1 rounded-full\n                nex-op-status-info px-2 py-0.5\n                text-[10px] font-bold uppercase tracking-wide\n              \""
      },
      {
        "i": 60,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-slate-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 61,
        "kind": "StringLiteral",
        "before": "\"text-xs text-slate-500 dark:text-slate-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-300\"",
        "after": "\"flex shrink-0 items-center gap-2 text-xs font-semibold nex-op-secondary\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/PannelloQuotazioni.tsx": {
    "sha256": "caf1291f8d70ca863a6c3d0b11232e64ba8c2d36c5f347d879b9d176f07be773",
    "changes": [
      {
        "i": 13,
        "kind": "StringLiteral",
        "before": "\"border-emerald-400 bg-emerald-500/40 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"border-red-400 bg-red-500/40 text-red-700 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"bg-gradient-to-br from-white/90 to-white/60 dark:from-neutral-900/80 dark:to-neutral-900/60\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"border border-black/5 dark:border-white/10\"",
        "after": "\"border nex-op-border\""
      },
      {
        "i": 39,
        "kind": "StringLiteral",
        "before": "\"rounded-md border border-black/10 bg-black/[0.03] p-1 dark:border-white/10 dark:bg-white/[0.04]\"",
        "after": "\"rounded-md border nex-op-border nex-op-panel-subtle p-1\""
      },
      {
        "i": 47,
        "kind": "StringLiteral",
        "before": "\"font-semibold text-gray-800 dark:text-gray-200\"",
        "after": "\"font-semibold nex-op-text\""
      },
      {
        "i": 49,
        "kind": "StringLiteral",
        "before": "\"w-full rounded-md border border-black/10 bg-black/[0.03] p-1 dark:border-white/10 dark:bg-white/[0.04] text-[11px] leading-4\"",
        "after": "\"w-full rounded-md border nex-op-border nex-op-panel-subtle p-1 text-[11px] leading-4\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\" w-full rounded-md border border-black/10 bg-black/[0.03] p-1 dark:border-white/10 dark:bg-white/[0.04]\"",
        "after": "\" w-full rounded-md border nex-op-border nex-op-panel-subtle p-1\""
      },
      {
        "i": 76,
        "kind": "StringLiteral",
        "before": "\"flex-1 flex items-center justify-center text-xs text-gray-600 dark:text-gray-400\"",
        "after": "\"flex-1 flex items-center justify-center text-xs nex-op-secondary\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/PannelloTopCustomer.tsx": {
    "sha256": "7be577f10882295fa4dac8cfa6fe80c70c424247f4f868796fe6704e805d7eda",
    "changes": [
      {
        "i": 43,
        "kind": "StringLiteral",
        "before": "\"bg-gradient-to-br from-white/90 to-white/60 dark:from-neutral-900/80 dark:to-neutral-900/60\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "i": 44,
        "kind": "StringLiteral",
        "before": "\"border border-black/5 dark:border-white/10\"",
        "after": "\"border nex-op-border\""
      },
      {
        "i": 56,
        "kind": "StringLiteral",
        "before": "\"text-xs text-gray-600 dark:text-gray-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 62,
        "kind": "StringLiteral",
        "before": "\"border-emerald-400 bg-emerald-500/40 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 63,
        "kind": "StringLiteral",
        "before": "\"border-red-400 bg-red-500/40 text-red-700 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/PannelloTopOperator.tsx": {
    "sha256": "b03f7c73462c72613585f200809bbca6f34e0be26873b71634c5108f5e51b525",
    "changes": [
      {
        "i": 51,
        "kind": "StringLiteral",
        "before": "\"bg-gradient-to-br from-white/90 to-white/60 dark:from-neutral-900/80 dark:to-neutral-900/60\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"border border-black/5 dark:border-white/10\"",
        "after": "\"border nex-op-border\""
      },
      {
        "i": 64,
        "kind": "StringLiteral",
        "before": "\"text-xs text-gray-600 dark:text-gray-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 70,
        "kind": "StringLiteral",
        "before": "\"border-emerald-400 bg-emerald-500/40 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 71,
        "kind": "StringLiteral",
        "before": "\"border-red-400 bg-red-500/40 text-red-700 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/mostRequestedProduct.tsx": {
    "sha256": "6aa6daaed46b3412b0355e2b04f272ac723d7c683132cf18df8d9c637d12a6af",
    "changes": [
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"bg-gradient-to-br from-white/90 to-white/60 dark:from-neutral-900/80 dark:to-neutral-900/60\"",
        "after": "\"nex-op-panel-surface\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"border border-black/5 dark:border-white/10\"",
        "after": "\"border nex-op-border\""
      },
      {
        "i": 45,
        "kind": "StringLiteral",
        "before": "\"text-xs text-gray-600 dark:text-gray-400\"",
        "after": "\"text-xs nex-op-secondary\""
      },
      {
        "i": 51,
        "kind": "StringLiteral",
        "before": "\"border-emerald-400 bg-emerald-500/40 text-emerald-700 dark:text-emerald-200\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 52,
        "kind": "StringLiteral",
        "before": "\"border-red-400 bg-red-500/40 text-red-700 dark:text-red-200\"",
        "after": "\"nex-op-status-danger\""
      }
    ],
    "comments": []
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/analytics/AnalyticsWorkspaceTabs.tsx": {
    "sha256": "553cae51abb00d32595383adbe1abf0a53f5ff7a2f358a6eb65b968ce3742cb1",
    "changes": [],
    "comments": [
      [
        "text-neutral-800 dark:text-neutral-100 sm:self-auto",
        "nex-op-text sm:self-auto"
      ],
      [
        "inline-flex p-2 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
        "inline-flex p-2 items-center justify-center rounded-md nex-op-analytics-accent-bg nex-op-accent"
      ]
    ]
  }
};

const inlineContracts = {
  "apps/nex-legacy/src/layouts/quotazioni/components/details/lock/index.tsx": {
    "sha256": "8efd8f524c405a2de5deebc310ad11a320d1b898a941155c06a3dba4ceeee271",
    "pairs": [
      [
        "background: \"rgba(96,165,250,0.18)\"",
        "background: \"var(--nex-color-info-soft)\""
      ],
      [
        "border: \"1px solid rgba(96,165,250,0.55)\"",
        "border: \"1px solid var(--nex-color-info)\""
      ]
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/charts/BarChart.tsx": {
    "sha256": "d68cdc3ebdd5778b18a1b27f76f889f581ab81824e6a171168655f01a90998bb",
    "pairs": [
      [
        "background: \"rgba(0,0,0,0.75)\"",
        "background: \"var(--nex-color-surface-overlay)\""
      ],
      [
        "color: \"#fff\"",
        "color: \"var(--nex-color-text-primary)\""
      ],
      [
        "className=\"w-full\" style={{ height }}",
        "className=\"w-full nex-op-analytics-chart\" style={{ height }}"
      ],
      [
        "fill=\"hsl(var(--bar))\"\n                        className=\"[--bar:221_83%_53%] dark:[--bar:217_91%_60%]\"",
        "fill=\"var(--nex-color-info)\""
      ]
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/statisticsCards/charts/LineChart.tsx": {
    "sha256": "a4c75b6fa734b11dc7373aaa31ae52e02d69441a54bd18f205760a5d93317958",
    "pairs": [
      [
        "background: \"rgba(0,0,0,0.75)\"",
        "background: \"var(--nex-color-surface-overlay)\""
      ],
      [
        "color: \"#fff\"",
        "color: \"var(--nex-color-text-primary)\""
      ],
      [
        "className=\"w-full\" style={{ height }}",
        "className=\"w-full nex-op-analytics-chart\" style={{ height }}"
      ],
      [
        "stroke=\"#2563eb\"",
        "stroke=\"var(--nex-color-info)\""
      ],
      [
        "stroke=\"#f97316\"",
        "stroke=\"var(--nex-color-warning)\""
      ]
    ]
  }
};
function inlineFingerprint(f,body,contract){body=body.replace(/\r\n/g,'\n');
 const source=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(source.parseDiagnostics.length,0,f);
 for(const [a,b] of contract.pairs){assert.equal(body.split(b).length-1,1,`${f}: ${b}`);body=body.replace(b,a);}
 return hash(body);
}
const quote='apps/nex-legacy/src/layouts/quotazioni/';
const cards=['PannelloQuotazioni','PannelloTopCustomer','PannelloTopOperator','mostRequestedProduct'];
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`quotation statistics ${mode}/${accent}: trend, panel and keyboard contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','success','danger']){
  const r=styles['.nex-op-status-'+role];const bg=resolve(r.backgroundColor);pair(resolve(r.color),bg);pair(resolve(r.borderColor),bg,3);
 }
 const surface=resolve(styles['.nex-op-panel-surface'].backgroundColor),subtle=resolve(styles['.nex-op-panel-subtle'].backgroundColor);
 const deco=[resolve(styles['.nex-op-panel-info-bg'].backgroundColor),resolve(styles['.nex-op-panel-success-bg'].backgroundColor)];
 const panel=operationalSharedStyles['.nex-fd-box.nex-op-analytics-card'];assert.equal(resolve(panel.backgroundColor),surface);assert.equal(panel.backgroundImage,'none');
 const focus=operationalSharedStyles['.nex-op-analytics-focus-offset:focus-visible'];assert.equal(resolve(focus['--tw-ring-offset-color']),surface);
 const tooltip=t['--nex-color-surface-overlay'], fg=t['--nex-color-text-primary'];
 pair(fg,tooltip);const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
 const blend=(a,b,alpha)=>'#'+rgb(a).map((v,i)=>Math.round(v*alpha+rgb(b)[i]*(1-alpha)).toString(16).padStart(2,'0')).join('');
 pair(blend(fg,tooltip,.9),tooltip);
 pair(t['--nex-color-info'],surface,3);pair(t['--nex-color-warning'],surface,3);
 pair(t['--nex-color-info'],surface);pair(t['--nex-color-warning'],surface); // Legend text uses series colors.
 pair(t['--nex-color-text-muted'],surface);
 pair(t['--nex-color-info'],t['--nex-color-info-soft']);
 for(const bg of [surface,subtle,...deco]){
  pair(resolve(styles['.nex-op-text'].color),bg);pair(resolve(styles['.nex-op-secondary'].color),bg);pair(resolve(focus['--tw-ring-color']),bg,3);
 }
});
test('nine quotation statistics and lock sources preserve complete non-presentation fingerprints including dormant markup',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.equal(fingerprint(f,s,h.changes,'after',h.comments),h.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),h.changes,'after',h.comments),h.sha256);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border|ring(?:-offset)?|from|via|to)-(?:slate|gray|neutral|red|amber|yellow|orange|emerald|sky|blue|white|black)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 } for(const [f,h] of Object.entries(inlineContracts)){
  const s=read(f);assert.equal(inlineFingerprint(f,s,h),h.sha256);assert.equal(inlineFingerprint(f,s.replace(/\n/g,'\r\n'),h),h.sha256);
  assert.doesNotMatch(s,/#(?:[\da-f]{3}|[\da-f]{6})\b|\b(?:rgba?|hsla?)\(|\[--bar:/i,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('quotation statistics fingerprints reject data, filter, ranking, motion, selection and dormant-code changes',()=>{
 for(const [f,from,to] of [
  ['components/StatsPanel.tsx','...filters,','...{},'],
  ['components/StatsPanel.tsx','onClick={toggleStatsPanel}','onClick={()=>{}}'],
  ['components/statisticsCards/PannelloQuotazioni.tsx','kpi?.totalQuotations','kpi?.previousTotalQuotations'],
  ['components/statisticsCards/PannelloTopCustomer.tsx','kpi?.topCustomers','kpi?.ranking'],
  ['components/statisticsCards/PannelloTopOperator.tsx','onClick={onToggleAgent}','onClick={()=>{}}'],
  ['components/statisticsCards/mostRequestedProduct.tsx','rotateY: showChart ? 180 : 0','rotateY: showChart ? 90 : 0'],
  ['components/analytics/AnalyticsWorkspaceTabs.tsx','onClick={() => onChange(tab.key)}','onClick={()=>{}}'],
  ['components/analytics/AnalyticsWorkspaceTabs.tsx','<CalendarIcon size={18} />','<CalendarIcon size={19} />'],
  ['components/StatsPanel.tsx','lg:grid-cols-4','lg:grid-cols-3'],
 ]){const file=quote+f,s=read(file);assert.notEqual(s.replace(from,to),s,file);const h=contracts[file];let got;try{got=fingerprint(file,s.replace(from,to),h.changes,'after',h.comments);}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,h.sha256,file);}
 for(const [f,a,b] of [
  ['components/details/lock/index.tsx','canManageUnlockEffective && needsUnlockDecision','needsUnlockDecision'],
  ['components/statisticsCards/charts/BarChart.tsx','dataKey="value"','dataKey="other"'],
  ['components/statisticsCards/charts/LineChart.tsx','dataKey="previous"','dataKey="current"'],
 ]){const file=quote+f,source=read(file);assert.notEqual(source.replace(a,b),source);assert.notEqual(inlineFingerprint(file,source.replace(a,b),inlineContracts[file]),inlineContracts[file].sha256);}
});
test('trend signs, card flip, tour and tab controls retain their explicit contracts',()=>{
 for(const name of cards){const s=read(quote+'components/statisticsCards/'+name+'.tsx');assert.match(s,/const isUp = typeof \w+ === "number" \? \w+ >= 0 : true/);assert.match(s,/isUp\s*\? "nex-op-status-success"\s*:\s*"nex-op-status-danger"/);assert.match(s,/animate=\{\{ rotateY: showChart \? 180 : 0 \}\}/);assert.match(s,/duration: 0\.6, ease: "easeInOut"/);assert.match(s,/pointerEvents: showChart \? "none" : "auto"/);assert.match(s,/pointerEvents: showChart \? "auto" : "none"/);}
 const stats=read(quote+'components/StatsPanel.tsx');assert.match(stats,/disabled=\{isTourOpen\}/);assert.match(stats,/aria-expanded=\{!isStatsPanelCollapsed\}/);assert.match(stats,/focus-visible:ring-2 nex-op-analytics-focus-offset\s+focus-visible:ring-offset-2/);assert.match(stats,/if \(isTourOpen\) setIsStatsPanelCollapsed\(false\)/);
 const bar=read(quote+'components/statisticsCards/charts/BarChart.tsx');assert.match(bar,/dataKey="value"[\s\S]*fill="var\(--nex-color-info\)"/);
 const line=read(quote+'components/statisticsCards/charts/LineChart.tsx');assert.match(line,/dataKey="current"[\s\S]*stroke="var\(--nex-color-info\)"/);assert.match(line,/dataKey="previous"[\s\S]*stroke="var\(--nex-color-warning\)"/);
 const tabs=read(quote+'components/analytics/AnalyticsWorkspaceTabs.tsx');assert.match(tabs,/\{\/\* <div className="flex min-h-9[\s\S]*<CalendarIcon size=\{18\} \/>[\s\S]*<\/div> \*\/\}/);assert.match(tabs,/aria-selected=\{selected\}/);assert.match(tabs,/onClick=\{\(\) => onChange\(tab.key\)\}/);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits statistics FD surface, trend and focus overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-fd-box.nex-op-analytics-card','.nex-op-analytics-focus-offset:focus-visible','--tw-ring-offset-color:var(--nex-color-surface)','.nex-op-status-success','.nex-op-status-danger','.nex-op-panel-subtle'])assert.ok(markup.includes(key),key);
});
