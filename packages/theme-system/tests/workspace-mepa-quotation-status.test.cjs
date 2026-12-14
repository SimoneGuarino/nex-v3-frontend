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
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/MepaPageHeader.tsx": {
    "changedStrings": 26,
    "sha256": "f54679b7fc36b72e35957bd634afcbbec964486e2751ae900665a5af79ec3f36"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/ReadinessCard.tsx": {
    "changedStrings": 9,
    "sha256": "2eaf72235410eed5cc5110e4fd79864e0f8ebd57babd384696f4dcc01ae7afd0"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderTeamAvatarCell.tsx": {
    "changedStrings": 6,
    "sha256": "fdceafa2e4648e963c4005ccda2581c6a70c770c2175904b3c4b73ad13d87529"
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/StatusPill.tsx": {
    "changedStrings": 7,
    "sha256": "3d7e6839e9c87607c321e1a78021caa7a832b748d092e06ef8b928bc7e882539"
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/EmptyState.tsx": {
    "changedStrings": 1,
    "sha256": "b830e92afd31dd06187d74568bed8f4e3ea9c8f4ebe5f955a6606d0ab1421012"
  },
  "apps/nex-legacy/src/layouts/mepaTools/components/shared/InfoMini.tsx": {
    "changedStrings": 2,
    "sha256": "beb92245b698be549724b09443b24978171feb323a6d1131580f9d114ed2918a"
  },
  "apps/nex-legacy/src/layouts/mepaTools/utils/status.ts": {
    "changedStrings": 22,
    "sha256": "df630b6e062920291fddf91fd95dfc9bb3e0a10febc419136447e819e5aaa983"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/quotation/quotationBridgeStatus.ts": {
    "changedStrings": 25,
    "sha256": "cd8c64403cc41e05e753458c99edb8599e850f3f4ed35cecc89c7ed0ec0b224d"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/main/BuyerProgressCell.tsx": {
    "changedStrings": 9,
    "sha256": "725b5ff2c3dbcbbf30fdf196f44ea246baccee74cc5759dfbe88cce73152619a"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/main/topBar.tsx": {
    "changedStrings": 5,
    "sha256": "6b56db89e9cc6fdd76f51eb5bbe24e43a68192f7086d48a730d0f384a8ef8009"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/details/headerBar.tsx": {
    "changedStrings": 1,
    "sha256": "c00de102345e1dad1a569c056a068fc074dfc6fe86113e5a9ad7804de1bcfc50"
  },
  "apps/nex-legacy/src/layouts/quotazioni/components/NavigationControlsBar.tsx": {
    "changedStrings": 2,
    "sha256": "0fa3dd4e2d4f963cbda6699646db54c115672298b8ccd3d1d2b1b0bef5a2e5a9"
  }
};
const colorTokens=new Set(["bg-amber-100","bg-amber-200","bg-amber-400","bg-amber-50","bg-amber-50/60","bg-amber-500","bg-blue-200","bg-blue-50","bg-blue-50/60","bg-blue-600","bg-emerald-100","bg-emerald-200","bg-emerald-400","bg-emerald-50","bg-emerald-50/60","bg-emerald-600","bg-gray-100","bg-indigo-50","bg-neutral-100","bg-red-200","bg-red-50","bg-red-50/60","bg-red-600","bg-sky-100","bg-sky-400","bg-sky-50","bg-slate-100","bg-slate-200","bg-slate-300","bg-slate-50","bg-slate-500","bg-violet-50","bg-white","bg-white/70","bg-white/75","bg-white/90","border-amber-100","border-blue-100","border-emerald-100","border-indigo-100","border-neutral-200","border-red-100","border-sky-100","border-slate-100","border-slate-200","border-slate-300","border-violet-100","border-white/70","dark:bg-amber-400","dark:bg-amber-500","dark:bg-amber-800/40","dark:bg-amber-900/40","dark:bg-amber-950/30","dark:bg-amber-950/40","dark:bg-blue-600","dark:bg-blue-800/30","dark:bg-blue-950/30","dark:bg-blue-950/40","dark:bg-emerald-400","dark:bg-emerald-500","dark:bg-emerald-800/40","dark:bg-emerald-900/40","dark:bg-emerald-950/30","dark:bg-emerald-950/40","dark:bg-neutral-300","dark:bg-neutral-500","dark:bg-neutral-700","dark:bg-neutral-800","dark:bg-neutral-900/70","dark:bg-neutral-900/80","dark:bg-neutral-950","dark:bg-neutral-950/50","dark:bg-neutral-950/70","dark:bg-red-400","dark:bg-red-800/40","dark:bg-red-950/30","dark:bg-red-950/40","dark:bg-sky-500","dark:bg-sky-900/40","dark:border-amber-900","dark:border-amber-900/40","dark:border-blue-900/40","dark:border-emerald-900","dark:border-emerald-900/40","dark:border-neutral-700","dark:border-neutral-800","dark:border-red-900","dark:border-red-900/40","dark:ring-amber-900","dark:ring-amber-900/40","dark:ring-blue-900/40","dark:ring-emerald-900","dark:ring-emerald-900/40","dark:ring-neutral-700","dark:ring-red-900","dark:ring-red-900/40","dark:text-amber-200","dark:text-amber-300","dark:text-blue-200","dark:text-blue-300","dark:text-blue-400","dark:text-emerald-200","dark:text-gray-400","dark:text-gray-600","dark:text-neutral-100","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-600","dark:text-red-200","dark:text-sky-200","dark:text-sky-300","dark:text-slate-100","dark:text-slate-300","dark:text-white","ring-amber-100","ring-blue-100","ring-current/10","ring-emerald-100","ring-red-100","ring-slate-200","shadow-blue-600/20","text-amber-700","text-amber-800","text-blue-600","text-blue-700","text-emerald-700","text-emerald-800","text-gray-400","text-gray-500","text-indigo-700","text-neutral-700","text-red-700","text-red-800","text-sky-600","text-sky-700","text-sky-800","text-slate-300","text-slate-400","text-slate-500","text-slate-600","text-slate-700","text-slate-800","text-slate-900","text-slate-950","text-violet-700","nex-op-border","nex-op-danger","nex-op-info","nex-op-muted","nex-op-panel-info-bg","nex-op-panel-subtle","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-progress-active","nex-op-progress-track","nex-op-secondary","nex-op-skeleton","nex-op-status-accent","nex-op-status-action-border","nex-op-status-action-shadow","nex-op-status-bar-danger","nex-op-status-bar-info","nex-op-status-bar-neutral","nex-op-status-bar-success","nex-op-status-bar-warning","nex-op-status-danger","nex-op-status-dot","nex-op-status-evolution","nex-op-status-info","nex-op-status-neutral","nex-op-status-ring-neutral","nex-op-status-success","nex-op-status-warning","nex-op-text","nex-op-warning"]);
function fingerprint(file,body) {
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
 test(`MEPA and quotation shared status chrome ${mode}/${accent}: text, status and progress contrast`,()=>{
  const t=getSemanticThemeTokens({mode,accent});
  const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
  const value=(s,p)=>resolve(styles[s][p]);
  const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
  for(const tone of ['neutral','info','warning','success','danger','evolution','accent']) {
   const sel='.nex-op-status-'+tone;
   pair(value(sel,'color'),value(sel,'backgroundColor'));
   assert.equal(value(sel,'--tw-ring-color'),value(sel,'borderColor'));
   pair(value(sel,'color'),t['--nex-color-surface']);
  }
  for(const tone of ['neutral','info','warning','success','danger']) {
   pair(value('.nex-op-status-bar-'+tone,'backgroundColor'),value('.nex-op-progress-track','backgroundColor'),3);
  }
  const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
  for(const f of Object.keys(contracts)) for(const m of read(f).matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
 });
}
test('twelve MEPA and quotation consumers retain full non-color source and structural utilities',()=>{
 for(const [f,expected] of Object.entries(contracts)) {
  const s=read(f);assert.deepEqual(fingerprint(f,s),expected,f);
  assert.doesNotMatch(s,/(?:bg|text|border|ring|shadow)-(?:white|black|(?:gray|neutral|slate|rose|red|sky|blue|indigo|emerald|amber|orange|violet)-\d+)(?:\/\d+)?\b/,f);
  assert.doesNotMatch(s,/nex-op-[\w-]+\/\d+/,f);
 }
});
test('readiness and document statuses retain their mappings and the bridge keeps its status and progress contracts',()=>{
 const statusFile=Object.keys(contracts).find(f=>f.endsWith('/utils/status.ts'));
 const exports={};vm.runInNewContext(ts.transpileModule(read(statusFile),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports});
 for(const [fn,cases] of Object.entries({providerBadgeClass:{VESPA:'success',MONGO_FALLBACK:'warning',UNKNOWN:'neutral'},severityClass:{high:'danger',medium:'warning',LOW:'neutral'},readinessBadgeClass:{READY:'success',READY_WITH_WARNINGS:'warning',UNKNOWN:'danger'},readinessChecklistClass:{OK:'success',WARNING:'warning',UNKNOWN:'danger'},documentStatusBadgeClass:{PROCESSED:'success',READY:'success',STORED:'success',PENDING_ADD:'warning',PENDING_DELETE:'warning',CLIENT_UPLOADING:'info',PROCESSING:'info',FAILED:'danger',UNKNOWN:'neutral'},agentStatusClass:{SUCCESS:'success',RUNNING:'info',ERROR:'danger',UNKNOWN:'neutral'}})) for(const [value,tone] of Object.entries(cases)) assert.equal(exports[fn](value),'nex-op-status-'+tone,fn+' '+value);
 const f=Object.keys(contracts).find(f=>f.endsWith('quotationBridgeStatus.ts')),s=read(f);
 const bridge={};vm.runInNewContext(ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:bridge,require:()=>({})});
 for(const [status,tone] of Object.entries({BOZZA:'neutral',VALIDAZIONE:'warning',APERTA:'info',ANNULLATA:'danger',DA_CHIUDERE:'warning',OK:'success',KO:'danger',DA_CREARE:'neutral',NON_DISPONIBILE:'neutral',UNKNOWN:'neutral'})) {
  const p=bridge.getLinkedQuotationStatusPresentation(status);assert.equal(p.cardClassName,'nex-op-status-'+tone);assert.equal(p.progressBarClassName,'nex-op-status-bar-'+tone);assert.equal(p.progressTrackClassName,'nex-op-progress-track');
 }
 assert.equal(bridge.clampQuotationProgress(101),100);assert.equal(bridge.clampQuotationProgress(-1),0);
 const b=Object.keys(contracts).find(f=>f.endsWith('BuyerProgressCell.tsx')),body=read(b),expected=contracts[b];
 assert.deepEqual(fingerprint(b,body.replace(/\n/g,'\r\n')),expected);
 for(const [a,c] of [['(toDo / total)','(done / total)'],['onClick=','onDoubleClick=']].slice(0,1)){assert.ok(body.includes(a));assert.notEqual(fingerprint(b,body.replace(a,c)).sha256,expected.sha256);}
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits shared MEPA and quotation status, progress and action border rules',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-status-success','.nex-op-status-bar-warning','.nex-fd-button.nex-op-status-action-border','var(--nex-color-success-soft)','var(--nex-color-danger)','--tw-ring-color']) assert.ok(markup.includes(s),s);
});
