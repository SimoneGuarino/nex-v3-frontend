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
const file="apps/nex-legacy/src/components/UI/panels/customersPanel/customerProfile/interview/CustomerProfileInterviewWorkspace.tsx";
const colorTokens=new Set(["accent-sky-600","bg-amber-100","bg-amber-100/80","bg-amber-50","bg-amber-50/65","bg-emerald-200/35","bg-emerald-50","bg-emerald-50/70","bg-gradient-to-br","bg-neutral-100","bg-neutral-200","bg-neutral-50","bg-neutral-50/50","bg-neutral-50/70","bg-neutral-900","bg-red-50","bg-rose-100","bg-rose-50","bg-rose-50/65","bg-sky-100/80","bg-sky-50","bg-sky-50/50","bg-sky-50/70","bg-sky-500","bg-white","bg-white/50","bg-white/70","bg-white/95","border-amber-200","border-amber-200/75","border-amber-200/80","border-amber-400","border-emerald-200","border-emerald-200/70","border-emerald-300","border-emerald-400/45","border-neutral-100","border-neutral-200","border-neutral-200/80","border-neutral-300","border-red-200","border-rose-200","border-rose-200/80","border-sky-200","border-sky-400","border-sky-500","dark:bg-amber-500/10","dark:bg-amber-900/50","dark:bg-amber-950/20","dark:bg-amber-950/30","dark:bg-emerald-400/10","dark:bg-emerald-950","dark:bg-emerald-950/20","dark:bg-emerald-950/30","dark:bg-neutral-800","dark:bg-neutral-800/30","dark:bg-neutral-800/40","dark:bg-neutral-800/70","dark:bg-neutral-900","dark:bg-neutral-900/50","dark:bg-neutral-900/70","dark:bg-neutral-900/95","dark:bg-red-950/20","dark:bg-rose-900/50","dark:bg-rose-950/20","dark:bg-rose-950/30","dark:bg-sky-500/10","dark:bg-sky-950/20","dark:bg-sky-950/30","dark:bg-sky-950/40","dark:border-amber-800","dark:border-amber-800/50","dark:border-amber-800/60","dark:border-amber-900","dark:border-amber-900/60","dark:border-emerald-400/30","dark:border-emerald-700/50","dark:border-emerald-800","dark:border-emerald-900","dark:border-emerald-900/60","dark:border-neutral-600","dark:border-neutral-700","dark:border-neutral-700/80","dark:border-neutral-800","dark:border-red-900/60","dark:border-rose-900","dark:border-rose-900/60","dark:border-sky-500","dark:border-sky-700","dark:border-sky-900","dark:border-sky-900/60","dark:from-amber-950/65","dark:from-emerald-950/20","dark:hover:bg-neutral-800","dark:hover:bg-red-950/30","dark:hover:bg-sky-950/20","dark:hover:border-sky-700","dark:ring-sky-900/40","dark:text-amber-300","dark:text-amber-400","dark:text-emerald-300","dark:text-neutral-100","dark:text-neutral-200","dark:text-neutral-300","dark:text-neutral-400","dark:text-neutral-50","dark:text-red-300","dark:text-red-400","dark:text-rose-300","dark:text-sky-200","dark:text-sky-300","dark:text-sky-400","dark:to-neutral-900","dark:to-sky-950/15","dark:via-neutral-900","focus-visible:ring-sky-300","focus-visible:ring-sky-400","focus-visible:ring-sky-500","from-amber-50","from-emerald-50/70","hover:bg-neutral-100","hover:bg-red-100","hover:bg-red-50","hover:bg-sky-100","hover:bg-sky-50/50","hover:border-sky-300","hover:text-red-600","ring-sky-100","shadow-[0_18px_34px_-20px_rgba(217,119,6,0.6)]","shadow-[0_18px_40px_-18px_rgba(5,150,105,0.55)]","shadow-[0_28px_90px_-24px_rgba(15,23,42,0.35)]","text-amber-600","text-amber-700","text-amber-800","text-emerald-500","text-emerald-600","text-emerald-700","text-emerald-800","text-neutral-400","text-neutral-500","text-neutral-600","text-neutral-700","text-neutral-800","text-neutral-900","text-red-600","text-red-700","text-rose-700","text-sky-600","text-sky-700","text-sky-800","text-white","to-sky-50/65","to-white","via-white","nex-op-border","nex-op-danger","nex-op-field-border","nex-op-hover","nex-op-info","nex-op-interview-active-bg","nex-op-interview-celebration","nex-op-interview-checkbox","nex-op-interview-danger-hover","nex-op-interview-dialog-shadow","nex-op-interview-focus-ring","nex-op-interview-info-halo","nex-op-interview-info-hover","nex-op-interview-lock-scrim","nex-op-interview-replay-ring","nex-op-interview-restart-gradient","nex-op-interview-retry","nex-op-interview-success-halo","nex-op-interview-success-halo-border","nex-op-interview-success-shadow","nex-op-interview-warning-halo","nex-op-interview-warning-shadow","nex-op-muted","nex-op-panel-danger-bg","nex-op-panel-danger-border","nex-op-panel-info-bg","nex-op-panel-info-border","nex-op-panel-selected","nex-op-panel-subtle","nex-op-panel-success-bg","nex-op-panel-success-border","nex-op-panel-success-text","nex-op-panel-surface","nex-op-panel-translucent","nex-op-panel-warning-bg","nex-op-panel-warning-border","nex-op-profile-accent-border","nex-op-profile-accent-border-hover","nex-op-profile-danger-hover","nex-op-profile-tooltip","nex-op-profile-tooltip-text","nex-op-progress-active","nex-op-secondary","nex-op-skeleton","nex-op-text","nex-op-warning"]);
const sparkMap={"#10b981":"var(--nex-color-success)","#34d399":"var(--nex-color-brand-core)","#0ea5e9":"var(--nex-color-info)","#14b8a6":"var(--nex-color-core-action)","#f5b84c":"var(--nex-color-warning)"};
const contract={"changedStrings":139,"sha256":"7255408e9829aad3136fc3cda77c210ceca1b6cb73a5d7e1b6e8ca772241ef0d"};
function fingerprint(file,body) {
 body=body.replace(/\r\n/g,'\n');
 const source=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.equal(source.parseDiagnostics.length,0,file);
 const edits=[];
 function visit(n) {
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail){
   const raw=n.getText(source),end=(n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle)?2:1;
   const inner=raw.slice(1,-end),tokens=inner.split(/\s+/).filter(Boolean);
   if(ts.isStringLiteral(n)&&ts.isPropertyAssignment(n.parent)&&n.parent.name.getText(source)==='tint'&&Object.hasOwn(sparkMap,inner)) edits.push([n.getStart(source),n.end,raw[0]+sparkMap[inner]+raw.slice(-end)]);
   else if(ts.isStringLiteral(n)&&ts.isPropertyAssignment(n.parent)&&n.parent.name.getText(source)==='tint'&&Object.values(sparkMap).includes(inner)) edits.push([n.getStart(source),n.end,raw]);
   else if(tokens.some(t=>colorTokens.has(t))) edits.push([n.getStart(source),n.end,raw[0]+tokens.filter(t=>!colorTokens.has(t)).join(' ')+raw.slice(-end)]);
  } else ts.forEachChild(n,visit);
 }
 visit(source);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {changedStrings:edits.length,sha256:crypto.createHash('sha256').update(body).digest('hex')};
}
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) {
 test(`interview workspace ${mode}/${accent}: selection, status, focus and animation tokens`,()=>{
  const t=getSemanticThemeTokens({mode,accent});
  const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,key)=>{assert.ok(t[key],key);return t[key];});
  const value=(s,p)=>resolve(styles[s][p]);
  const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${a}/${b}: ${contrast(a,b)}`);
  for(const [tone,fg] of [['danger','danger'],['info','info'],['success','panel-success-text'],['warning','warning']]) pair(value('.nex-op-'+fg,'color'),value('.nex-op-panel-'+tone+'-bg','backgroundColor'));
  pair(value('.nex-op-panel-selected','color'),value('.nex-op-panel-selected','backgroundColor'));
  pair(value('.nex-op-profile-tooltip-text','color'),value('.nex-op-profile-tooltip','backgroundColor'));
  for(const bg of ['--nex-color-surface','--nex-color-surface-subtle','--nex-color-success-soft','--nex-color-info-soft','--nex-color-warning-soft']) {
   pair(t['--nex-color-text-primary'],t[bg]);pair(t['--nex-color-text-secondary'],t[bg]);
  }
  pair(value('.nex-op-interview-focus-ring:focus-visible','--tw-ring-color'),t['--nex-color-surface'],3);
  const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles)].flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
  for(const m of read(file).matchAll(/\bnex-op-[\w-]+/g)) assert.ok(selectors.has('.'+m[0]),m[0]);
  for(const v of Object.values(sparkMap)) resolve(v);
  for(const [sel,rules] of Object.entries(styles)) if(sel.includes('nex-op-interview')) for(const v of Object.values(rules)) if(typeof v==='string') resolve(v);
 });
}
test('interview workspace preserves full non-color source including motion, API calls and structural classes',()=>{
 const s=read(file);assert.deepEqual(fingerprint(file,s),contract);
 assert.doesNotMatch(s,/(?:bg|text|border(?:-[trblxy])?|ring|outline|divide|accent|from|via|to)-(?:white|black|(?:neutral|slate|rose|red|sky|blue|emerald|amber|orange|violet)-\d+)(?:\/\d+)?\b/);
 assert.doesNotMatch(s,/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(/i);
 assert.equal((s.match(/tint: "var\(--nex-color-[\w-]+\)"/g)||[]).length,12);
});
test('interview fingerprint detects altered motion, handlers and geometry and accepts CRLF',()=>{
 const s=read(file),before=fingerprint(file,s);
 assert.deepEqual(fingerprint(file,s.replace(/\n/g,'\r\n')),before);
 for(const [a,b] of [['duration: 1.5','duration: 1.6'],['rounded-xl','rounded-lg'],['onClick=','onDoubleClick=']]) {assert.ok(s.includes(a));assert.notEqual(fingerprint(file,s.replace(a,b)).sha256,before.sha256);}
});
let globalStylesPath;
try { globalStylesPath=require.resolve('@mui/material/GlobalStyles'); } catch(error) {if(error.code!=='MODULE_NOT_FOUND')throw error;}
test('real MUI emits interview decoration, focus and explicit FD retry overrides',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react');const {renderToString}=require('react-dom/server');const GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const s of ['.nex-op-interview-celebration','.nex-op-interview-focus-ring:focus-visible','.nex-fd-button.nex-op-interview-retry:enabled:hover','.nex-fd-overlay-shadow.nex-op-interview-dialog-shadow','var(--nex-color-focus-ring)','var(--nex-color-success-soft)']) assert.ok(markup.includes(s),s);
});
