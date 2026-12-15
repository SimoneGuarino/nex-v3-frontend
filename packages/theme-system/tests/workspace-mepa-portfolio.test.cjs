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
    const out = ts.transpileModule(read('packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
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
const contracts={
  "apps/nex-legacy/src/layouts/mepaTools/index.tsx": {
    "changedStrings": 1,
    "sha256": "d57cd4a1f62812b17885486d6573a9f2489ff1700d5d1e4143eacca02b5328a2"
  },
  "apps/nex-legacy/src/layouts/mepaTools/pages/MepaTenderDetailsPage.tsx": {
    "changedStrings": 6,
    "sha256": "273d8e328633e44d7c0a2713845f4acb734b963c7acf7ed8b24723591b4df856"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderListScreen.tsx": {
    "changedStrings": 36,
    "sha256": "f22af2c0e9f799f1ee3e49c767d1c9a9e010379c39a04658c5c02beb1c3e4733"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderPortfolioControls.tsx": {
    "changedStrings": 22,
    "sha256": "4835783dbb932fd755a5346b2c1e445830d975372c999c17d9f306081ba41b83"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderMetadataEditDialog.tsx": {
    "changedStrings": 8,
    "sha256": "620f843f653802abe8d3a2eaacdb7341ed0fe2aedfdb4d0b99b17f39dec71124"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TimelineWorkspaceHero.tsx": {
    "changedStrings": 22,
    "sha256": "ccf55a4faed9d61ecb0346467b18f6ebd8d6d967d330ab512a9d4d1f79c17e55"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/WorkspaceScreen.tsx": {
    "changedStrings": 1,
    "sha256": "b3063e3a472fb8a5c1ea1e1bb68a6b2542849ca3463b7fa5ddb185d30b1037a7"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/workspace/WorkspaceTabErrorBoundary.tsx": {
    "changedStrings": 5,
    "sha256": "54f5b0646d7ea6a86e5017b27275d7ec13f1a025fbd41ad2b66e3bcc5ea5ee3e"
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/WorkspaceProcessingLockNotice.tsx": {
    "changedStrings": 2,
    "sha256": "9b3468e34694e4835b710a0db37eff3d55f133b56631de7751b4c0a7feb2769b"
  }
};
const colorTokens=new Set(["bg-amber-50","bg-blue-100","bg-blue-50","bg-blue-50/90","bg-blue-600","bg-emerald-100","bg-emerald-50","bg-gradient-to-br","bg-gradient-to-r","bg-red-100","bg-red-50","bg-rose-100","bg-rose-50","bg-sky-400/10","bg-sky-50","bg-slate-100","bg-slate-200","bg-slate-50","bg-slate-950","bg-slate-950/55","bg-violet-100","bg-white","bg-white/70","bg-white/90","bg-white/95","border-amber-200","border-blue-200","border-blue-400","border-emerald-200","border-red-200","border-rose-200","border-sky-300","border-slate-100","border-slate-200","border-slate-300","border-white/70","dark:bg-amber-950/20","dark:bg-amber-950/30","dark:bg-blue-900/50","dark:bg-blue-950","dark:bg-blue-950/25","dark:bg-blue-950/30","dark:bg-emerald-950","dark:bg-emerald-950/30","dark:bg-emerald-950/50","dark:bg-neutral-800","dark:bg-neutral-900","dark:bg-neutral-900/50","dark:bg-neutral-900/80","dark:bg-neutral-950","dark:bg-neutral-950/95","dark:bg-red-500/15","dark:bg-red-950/20","dark:bg-red-950/30","dark:bg-rose-950","dark:bg-rose-950/30","dark:bg-sky-950/35","dark:bg-violet-950","dark:bg-white","dark:border-amber-800","dark:border-amber-800/70","dark:border-amber-900/60","dark:border-blue-800","dark:border-blue-900/60","dark:border-emerald-800","dark:border-neutral-700","dark:border-neutral-800","dark:border-red-500/30","dark:border-rose-800","dark:border-sky-800","dark:from-sky-950/45","dark:hover:bg-blue-950/20","dark:hover:bg-neutral-800","dark:hover:bg-red-950/50","dark:hover:bg-sky-950/25","dark:hover:border-sky-800","dark:ring-sky-900/50","dark:scrollbar-thumb-neutral-700","dark:text-amber-300","dark:text-blue-100","dark:text-blue-200","dark:text-blue-300","dark:text-emerald-300","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-700","dark:text-neutral-950","dark:text-red-100","dark:text-red-100/75","dark:text-red-200","dark:text-rose-200","dark:text-rose-300","dark:text-sky-300","dark:text-slate-300","dark:text-slate-400","dark:text-violet-300","dark:text-white","dark:to-violet-950/35","focus-visible:outline-blue-500","focus-visible:ring-sky-500","focus:border-blue-500","focus:ring-blue-500/10","from-emerald-500","from-sky-50","from-sky-500","group-hover:text-sky-500","hover:bg-blue-50/40","hover:bg-red-50","hover:bg-sky-50","hover:bg-slate-50","hover:border-sky-200","placeholder:text-slate-400","ring-blue-400/30","ring-sky-100","scrollbar-thumb-slate-200","shadow-2xl","text-amber-700","text-amber-800","text-blue-600","text-blue-700","text-blue-900","text-emerald-700","text-red-600","text-red-700","text-red-800/80","text-red-900","text-rose-700","text-rose-800","text-sky-600","text-sky-700","text-slate-300","text-slate-400","text-slate-500","text-slate-600","text-slate-700","text-slate-900","text-slate-950","text-violet-700","text-white","to-sky-500","to-violet-50","to-violet-500","nex-op-border","nex-op-danger","nex-op-hover","nex-op-info","nex-op-interview-focus-ring","nex-op-muted","nex-op-panel-danger-bg","nex-op-panel-danger-border","nex-op-panel-info-bg","nex-op-panel-subtle","nex-op-panel-success-bg","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-panel-warning-bg","nex-op-panel-warning-border","nex-op-portfolio-action","nex-op-portfolio-action-text","nex-op-portfolio-arrow-hover","nex-op-portfolio-backdrop","nex-op-portfolio-calendar-icon","nex-op-portfolio-calendar-selected","nex-op-portfolio-calendar-success","nex-op-portfolio-canvas","nex-op-portfolio-danger-hover","nex-op-portfolio-dialog-shadow","nex-op-portfolio-halo","nex-op-portfolio-outline","nex-op-portfolio-selected","nex-op-profile-accent-border-hover","nex-op-profile-field-focus","nex-op-profile-placeholder","nex-op-profile-ring-color","nex-op-secondary","nex-op-skeleton","nex-op-status-accent","nex-op-status-danger","nex-op-status-evolution","nex-op-status-info","nex-op-status-neutral","nex-op-status-success","nex-op-status-warning","nex-op-text","nex-op-timeline-scroll","nex-op-warning","nex-op-accent"]);
function fingerprint(file,body) {
 body=require('./context-command-contract.cjs').undoContextCommands(file,body);
 body=require('./fd-rollout-contract.cjs').undoRollout(file,body);
 body=body.replace(/\r\n/g,'\n');
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail){
   const raw=n.getText(source),end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
   const inner=raw.slice(1,-end),tokens=inner.split(/\s+/).filter(Boolean);
   if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
 test(`MEPA portfolio and workspace ${mode}/${accent}: selection, status, focus and action contrast`,()=>{
  const t=getSemanticThemeTokens({mode,accent});
  const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
  const value=(s,p)=>resolve(styles[s][p]);
  const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
  pair(value('.nex-op-portfolio-action-text','color'),value('.nex-op-portfolio-action','backgroundColor'));
  pair(value('.nex-op-portfolio-action-text','color'),value('.nex-op-portfolio-action:enabled:hover','backgroundColor'));
  for(const name of ['calendar-success','calendar-icon']) pair(value('.nex-op-portfolio-'+name,'color'),value('.nex-op-portfolio-'+name,'backgroundColor'));
  for(const tone of ['neutral','info','warning','success','danger','evolution','accent']) pair(value('.nex-op-status-'+tone,'color'),value('.nex-op-status-'+tone,'backgroundColor'));
  pair(value('.nex-op-portfolio-selected','borderColor'),t['--nex-color-surface'],3);
  pair(value('.nex-op-portfolio-outline:focus-visible','outlineColor'),t['--nex-color-surface'],3);
  pair(value('.nex-op-accent','color'),value('.nex-op-portfolio-calendar-selected','backgroundColor'));
  pair(value('.nex-op-muted','color'),value('.nex-op-portfolio-calendar-selected','backgroundColor'));
  pair(value('.nex-op-text','color'),value('.nex-op-portfolio-canvas','backgroundColor'));
  for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
 });
}
test('nine MEPA portfolio and workspace consumers preserve non-color source and structural utilities',()=>{
 const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,expected] of Object.entries(contracts)) {
  const s=read(f);assert.deepEqual(fingerprint(f,s),expected,f);
  assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|outline|scrollbar-thumb)-(?:white|black|(?:gray|neutral|slate|rose|red|sky|blue|indigo|emerald|amber|orange|violet)-\d+)(?:\/\d+)?\b/,f);
  assert.doesNotMatch(s,/\bdark:/,f);
  for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
 }
});
test('portfolio scope and workspace navigation retain their contracts; fingerprint detects handler and geometry edits',()=>{
 const list=Object.keys(contracts).find(f=>f.endsWith('TenderListScreen.tsx')),body=read(list),expected=contracts[list];
 assert.deepEqual(fingerprint(list,body.replace(/\n/g,'\r\n')),expected);
 for(const [a,b] of [['onOpenWorkspace(tender)','onOpenWorkspace(null)'],['min-w-[1100px]','min-w-[1000px]']]) {assert.ok(body.includes(a));assert.notEqual(fingerprint(list,body.replace(a,b)).sha256,expected.sha256);}
 assert.match(body,/mode === 'BLOCKED'/);assert.match(body,/availableViews.includes\(option.key\)/);
 const indicators=read(Object.keys(contracts).find(f=>f.endsWith('TenderPortfolioControls.tsx')));
 for(const [key,tone] of Object.entries({ALL:'neutral',PROCESSING:'evolution',READY:'success',FAILED:'danger',CONVERTED:'accent'})) assert.match(indicators,new RegExp("key: '"+key+"'[^\n]*tone: 'nex-op-status-"+tone+"'"));
 const screen=read(Object.keys(contracts).find(f=>f.endsWith('WorkspaceScreen.tsx')));assert.match(screen,/isWorkspaceTabVisible\(activeTab, canViewObservability\)/);assert.match(screen,/scheduleWorkspaceTabPreload\(resolvedActiveTab, canViewObservability\)/);
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits portfolio selection, calendar, focus and metadata dialog styles',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-portfolio-selected','.nex-op-portfolio-calendar-success','.nex-op-portfolio-outline:focus-visible','.nex-op-portfolio-dialog-shadow','var(--nex-overlay-backdrop)','--tw-ring-color']) assert.ok(markup.includes(s),s);
});
