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
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentFolderNavigation.tsx": {
    "changedStrings": 10,
    "sha256": "419a3dbb81eb29f17b751c306f4acf1d2b7eeac8cfc8442030abd19e5062a5f0"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentPreviewDialog.tsx": {
    "changedStrings": 15,
    "sha256": "4686ffdbdc49140c0e7f805d25cfebbf85fa7bf34631e2e6948932b8c40d77e4"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentTagManagerDialog.tsx": {
    "changedStrings": 9,
    "sha256": "e4a510058c740cfce14144560955230991a60a58db5fb382e998cb8fdf462ebf"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentTagsDialog.tsx": {
    "changedStrings": 3,
    "sha256": "562cf5709b223d57413d1e84995da201bb2a6d9ce76c3ab345a22d9c6a7ea62d"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentUploadClassificationDialog.tsx": {
    "changedStrings": 26,
    "sha256": "1d2d771d37307f0c3b481cbed947790d5b35326bfbbad20eb912c7469db3da41"
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/DocumentsTab.tsx": {
    "changedStrings": 60,
    "sha256": "33475b9e3697c613c5738b855d085e6ff7056a5eb5ecd703247c669335609af7"
  }
};
const protectedHashes={
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/documentTags.ts": "4f44b6fd78336ffa1c46c2c2d91e7dda5339dd0da8df20eb56b6b40e1caafbd9",
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/FDColorPicker.tsx": "bdaddbdd6e0401daaa398fe7bf5a3763341539146597f049c36b85d4a7078a34"
};
const colorTokens=new Set(["!bg-sky-50","!border-sky-500","accent-blue-600","bg-amber-50","bg-amber-50/60","bg-blue-100","bg-blue-50","bg-blue-50/50","bg-blue-50/70","bg-blue-600","bg-red-50/50","bg-sky-100","bg-sky-50","bg-sky-50/60","bg-sky-500/15","bg-slate-100","bg-slate-200/70","bg-slate-50","bg-slate-50/70","bg-slate-950/45","bg-white","bg-white/70","border-amber-100","border-amber-200","border-blue-100","border-blue-200","border-sky-100","border-sky-300","border-sky-500","border-slate-100","border-slate-200","border-white/50","dark:!bg-sky-950/50","dark:bg-amber-950/10","dark:bg-amber-950/30","dark:bg-blue-950/10","dark:bg-blue-950/20","dark:bg-blue-950/30","dark:bg-blue-950/40","dark:bg-blue-950/60","dark:bg-neutral-800","dark:bg-neutral-900","dark:bg-neutral-900/60","dark:bg-neutral-950","dark:bg-neutral-950/60","dark:bg-red-950/10","dark:bg-sky-950/20","dark:bg-sky-950/40","dark:bg-sky-950/60","dark:border-amber-900/40","dark:border-blue-900/40","dark:border-blue-900/50","dark:border-blue-900/60","dark:border-neutral-700","dark:border-neutral-800","dark:border-sky-700","dark:border-sky-900/50","dark:divide-neutral-800","dark:fill-amber-900","dark:fill-blue-900","dark:hover:bg-neutral-800","dark:hover:bg-neutral-900","dark:hover:text-neutral-100","dark:ring-offset-neutral-900","dark:text-amber-100","dark:text-amber-200","dark:text-amber-300","dark:text-blue-100","dark:text-blue-200","dark:text-blue-400","dark:text-neutral-100","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-red-300","dark:text-sky-100","dark:text-sky-200","dark:text-sky-300","dark:text-sky-400","dark:text-white","divide-slate-100","fill-amber-100","fill-blue-100","focus:border-blue-400","hover:bg-blue-50","hover:bg-blue-700","hover:bg-slate-100","hover:bg-slate-50","hover:border-sky-300","hover:text-slate-700","ring-sky-300","ring-sky-400","ring-sky-500","shadow-2xl","shadow-blue-600/20","text-amber-500","text-amber-700","text-amber-800","text-amber-900","text-blue-500","text-blue-600","text-blue-700","text-blue-800","text-blue-900","text-emerald-500","text-emerald-600","text-red-500","text-red-600","text-red-700","text-sky-600","text-sky-700","text-sky-800","text-slate-400","text-slate-500","text-slate-600","text-slate-700","text-slate-900","text-slate-950","text-violet-500","text-white","nex-op-accent","nex-op-border","nex-op-danger","nex-op-document-divider","nex-op-document-folder-corpus","nex-op-document-folder-workspace","nex-op-document-info-hover","nex-op-document-marquee","nex-op-document-ring","nex-op-document-ring-offset","nex-op-document-row-danger","nex-op-document-row-warning","nex-op-document-selected","nex-op-document-selected-option","nex-op-hover","nex-op-hover-text","nex-op-info","nex-op-interview-active-bg","nex-op-interview-checkbox","nex-op-muted","nex-op-panel-info-bg","nex-op-panel-info-border","nex-op-panel-subtle","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-panel-warning-bg","nex-op-panel-warning-border","nex-op-portfolio-action","nex-op-portfolio-action-hover","nex-op-portfolio-action-text","nex-op-portfolio-backdrop","nex-op-portfolio-dialog-shadow","nex-op-profile-accent-border","nex-op-profile-accent-border-hover","nex-op-profile-evolution-text","nex-op-profile-field-focus","nex-op-progress-active","nex-op-progress-track","nex-op-secondary","nex-op-status-action-shadow","nex-op-text","nex-op-warning"]);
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
 test(`MEPA documents ${mode}/${accent}: selection, status, folders and upload contrast`,()=>{
  const t=getSemanticThemeTokens({mode,accent});
  const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
  const value=(s,p)=>resolve(styles[s][p]);
  const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
  for(const name of ['corpus','workspace']) pair(value('.nex-op-document-folder-'+name,'color'),value('.nex-op-document-folder-'+name,'fill'));
  const selected=".nex-op-document-selected[data-document-selected='true']";
  pair(t['--nex-color-text-primary'],value(selected,'backgroundColor'));
  pair(t['--nex-color-accent-ink'],value(selected,'backgroundColor'));
  pair(value(selected,'borderColor'),t['--nex-color-surface'],3);
  pair(value('.nex-op-danger','color'),value('.nex-op-document-row-danger, .nex-op-panel-surface.nex-op-document-row-danger','backgroundColor'));
  pair(value('.nex-op-warning','color'),value('.nex-op-document-row-warning, .nex-op-panel-surface.nex-op-document-row-warning','backgroundColor'));
  pair(value('.nex-op-info','color'),value('.nex-op-panel-info-bg','backgroundColor'));
  pair(value('.nex-op-portfolio-action-text','color'),value('.nex-op-portfolio-action','backgroundColor'));
  pair(value('.nex-op-portfolio-action-text','color'),value('.nex-op-portfolio-action-hover:enabled:hover','backgroundColor'));
  for(const rule of Object.values(styles)) for(const v of Object.values(rule)) assert.ok(resolve(v));
 });
}
test('six MEPA document consumers preserve complete non-color source and structural utilities',()=>{
 const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,expected] of Object.entries(contracts)) {
  const s=read(f);assert.deepEqual(fingerprint(f,s),expected,f);
  assert.doesNotMatch(s,/\b(?:bg|text|border|ring|shadow|from|via|to|accent|fill|divide)-(?:white|black|(?:gray|neutral|slate|rose|red|sky|blue|indigo|emerald|amber|orange|violet)-\d+)(?:\/\d+)?\b/,f);
  assert.doesNotMatch(s,/\bdark:/,f);
  for(const m of s.matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
 }
});
test('document drag, selection, upload classification and tag content contracts remain intact',()=>{
 for(const [f,hash] of Object.entries(protectedHashes)) {
  let body=read(f);
  // P02.3e.3c.3d.3: restore only the explicitly approved picker chrome edits.
  // Keep the original protected hash, palette, callbacks and content check logic.
  if(f.endsWith('/FDColorPicker.tsx')) for(const [after,before] of [
  [
    "`h-5 w-5 shrink-0 rounded-full border nex-op-field-border shadow-sm ${",
    "`h-5 w-5 shrink-0 rounded-full border border-black/10 shadow-sm ${"
  ],
  [
    "\"truncate text-xs font-semibold nex-fd-overlay-text\"",
    "\"truncate text-xs font-semibold text-slate-700 dark:text-neutral-200\""
  ],
  [
    "`h-3.5 w-3.5 shrink-0 nex-fd-overlay-secondary transition-transform ${",
    "`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${"
  ],
  [
    "`h-5 w-5 rounded-full border nex-op-field-border shadow-sm ${",
    "`h-5 w-5 rounded-full border border-black/10 shadow-sm ${"
  ],
  [
    "`relative flex h-7 w-7 items-center justify-center rounded-full border nex-op-field-border shadow-sm transition-transform group-hover:scale-110 ${",
    "`relative flex h-7 w-7 items-center justify-center rounded-full border border-black/10 shadow-sm transition-transform group-hover:scale-110 ${"
  ],
  [
    "`h-4 w-4 shrink-0 rounded-full border nex-op-field-border ${",
    "`h-4 w-4 shrink-0 rounded-full border border-black/10 ${"
  ]
]) {
   assert.equal(body.split(after).length-1,1,after);body=body.replace(after,before);
  }
  assert.equal(crypto.createHash('sha256').update(body).digest('hex'),hash,f);
 }
 const f=Object.keys(contracts).find(f=>f.endsWith('/DocumentsTab.tsx')),body=read(f),expected=contracts[f];
 assert.deepEqual(fingerprint(f,body.replace(/\n/g,'\r\n')),expected);
 for(const [a,b] of [['onDragEnd={resetDrag}','onDragEnd={() => {}}'],['min-h-[140px]','min-h-[130px]']]) {assert.ok(body.includes(a));assert.notEqual(fingerprint(f,body.replace(a,b)).sha256,expected.sha256);}
 assert.match(body,/"data-document-selected": selectedIds.has\(doc.documentId\) \? "true" : "false"/);
 assert.match(body,/documentTagColorClass\[tag.color\]/);
 assert.match(body,/PENDING_DELETE"\) return "nex-op-document-row-danger"/);
 assert.match(body,/PENDING_ADD"\) return "nex-op-document-row-warning"/);
 const keys=Object.keys(styles), selected=keys.indexOf(".nex-op-document-selected[data-document-selected='true']");assert.ok(selected>keys.indexOf('.nex-op-document-row-warning, .nex-op-panel-surface.nex-op-document-row-warning'));
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits document row, drag selection, folder and upload semantic rules',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-document-selected','.nex-op-document-row-danger','.nex-op-document-folder-corpus','.nex-op-document-marquee','--tw-ring-color','--tw-ring-offset-color']) assert.ok(markup.includes(s),s);
});
