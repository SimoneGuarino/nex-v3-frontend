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
const ship = 'apps/nex-legacy/src/layouts/shipmentCosts/';
const colors = new Set(["border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200", "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200", "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-200", "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300", "nex-op-secondary", "nex-op-status-info", "nex-op-status-neutral", "nex-op-status-success", "nex-op-status-warning", "nex-op-text", "text-neutral-500", "text-neutral-800 dark:text-neutral-200", "text-neutral-900 dark:text-neutral-200"]);
function fingerprint(f, body) {
 body=require('./fd-rollout-contract.cjs').undoRollout(f,body);
 body=body.replace(/\r\n/g,'\n');
 const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 assert.equal(src.parseDiagnostics.length,0,f);
 const edits=[];
 function visit(n) {
  if ((ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) && colors.has(n.text)) edits.push([n.getStart(src),n.end,'"<presentation>"']);
  ts.forEachChild(n,visit);
 }
 visit(src);
 for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0])) body=body.slice(0,a)+v+body.slice(b);
 return {sha256:crypto.createHash('sha256').update(body).digest('hex'),count:edits.length};
}
const contracts = {"apps/nex-legacy/src/layouts/shipmentCosts/helpers/internalWarnings.ts":{"sha256":"c32a20bd1b8c3e311e6e087e8a188d253a6d537f292eaeb1086e05244b2daa56","count":4},"apps/nex-legacy/src/layouts/shipmentCosts/helpers/manualCompletion.ts":{"sha256":"218560316935dfb6db32021192c7683e9d41a3aecdf19bc6b3eef6a830c15fe1","count":3},"apps/nex-legacy/src/layouts/shipmentCosts/components/TopBar.tsx":{"sha256":"40c371ca5c3ff7421fd59e25ceed2d476a3ce423036e179368debcce64f7c41b","count":4}};

for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`shipment residual ${mode}/${accent}: warning, origin and tab contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent});
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b)=>assert.ok(contrast(a,b)>=4.5,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const role of ['info','warning','neutral','success']){
  const rule=styles['.nex-op-status-'+role];
  pair(resolve(rule.color),resolve(rule.backgroundColor));
  assert.ok(resolve(rule.borderColor));
 }
 // FDBox uses the default light tone; gradient endpoints are surface and pressed.
 for(const selector of ['.nex-op-text','.nex-op-secondary']) for(const bg of ['surface','pressed','surface-subtle']) pair(resolve(styles[selector].color),t['--nex-color-'+bg]);
});
test('three shipment residual consumers retain complete source outside enumerated color literals',()=>{
 const selectors=new Set(Object.keys(styles).flatMap(s=>s.match(/\.nex-op-[\w-]+/g)||[]));
 for(const [f,h] of Object.entries(contracts)){
  const s=read(f);assert.deepEqual(fingerprint(f,s),h,f);assert.deepEqual(fingerprint(f,s.replace(/\n/g,'\r\n')),h,f);
  assert.doesNotMatch(s,/(?<![\w-])(?:bg|text|border)-(?:sky|amber|slate|neutral|emerald|white)(?:-\d+)?\b/,f);
  for(const cls of s.matchAll(/\bnex-op-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);
 }
});
test('shipment classification precedence, monetary policy and mapping remain exact',()=>{
 const w=load(ship+'helpers/internalWarnings.ts'), m=load(ship+'helpers/manualCompletion.ts');
 const warning=w.TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING;
 for(const [type, warnings, label, icon, cls, assoc, money] of [
  [warning,[], 'Trasporto non a carico Focelda','external','info',true,true],
  ['MISSING_SUPPLIER_MATCH',[' transport_not_paid_by_focelda '],'Trasporto non a carico Focelda','external','info',true,true],
  ['AS400_CARRIER_NOT_CONFIGURED',[], 'Corriere non configurato','unconfigured','warning',true,false],
  ['MISSING_SUPPLIER_MATCH',[], 'Nessun match nel file corriere','missing','warning',false,false],
  [undefined,null,'Classificazione non disponibile','missing','neutral',false,false],
 ]){
  const result=w.getInternalWarningPresentation(type,warnings);assert.equal(result.label,label);assert.equal(result.icon,icon);assert.equal(result.className,'nex-op-status-'+cls);assert.ok(result.tooltip.length);
  assert.equal(w.isInternalAssociationBlocked(type,warnings),assoc);assert.equal(w.isInternalMonetaryCompletionBlocked(type,warnings),money);
 }
 for(const [warnings,manual,expected] of [[[' manual_monetary_completion ','MANUAL_MATCH'],true,'MONETARY_COMPLETION'],[['MANUAL_MATCH'],false,'ROW_ASSOCIATION'],[null,true,'ROW_ASSOCIATION'],[[],false,'AUTOMATIC']]){
  const result=m.getMatchedOriginPresentation(warnings,manual);assert.equal(result.origin,expected);assert.equal(result.className,'nex-op-status-success');assert.ok(result.tooltip.length&&result.label.length);
 }
 assert.equal(m.normalizeReadOnlyAs400Money(null),null);assert.equal(m.normalizeReadOnlyAs400Money(''),null);assert.equal(m.normalizeReadOnlyAs400Money('0'),0);
 assert.equal(m.validateManualRealInput('12,34').value,12.34);assert.equal(m.validateManualRealInput('-1').value,null);
 assert.equal(m.getManualCompletionModeAvailability({matched:false,unmatchedType:'interno',supplierAssociationBlocked:true,canAssociateRows:true,canCompleteMonetary:true,monetaryCompletionBlocked:true,hasReconciliationId:true}).panel,false);
});
test('shipment tab mappings and non-color fingerprint reject policy, data and geometry edits',()=>{
 const f=ship+'components/TopBar.tsx',s=read(f);
 assert.match(s,/tab === "MATCHED" \? "nex-op-text" : "nex-op-secondary"/);
 assert.match(s,/isTabUnMatched\s*\? "nex-op-text"\s*:\s*"nex-op-secondary"/);
 assert.match(s,/onChange=\{\(\) => setTab\(isTabUnMatched \? "MATCHED" : "UNMATCHED"\)\}/);
 for(const [file,from,to] of [[f,'gap-4 w-max','gap-2 w-max'],[f,'setTab(isTabUnMatched ? "MATCHED" : "UNMATCHED")','setTab("MATCHED")'],[ship+'helpers/internalWarnings.ts','AS400_CARRIER_NOT_CONFIGURED','DIFFERENT_POLICY'],[ship+'helpers/manualCompletion.ts','MANUAL_MONETARY_COMPLETION','MANUAL_MATCH']]){
  const b=read(file);assert.notEqual(b.replace(from,to),b);assert.notEqual(fingerprint(file,b.replace(from,to)).sha256,contracts[file].sha256);
 }
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits residual shipment status and tab text selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;
 const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}));
 for(const key of ['.nex-op-status-info','.nex-op-status-warning','.nex-op-status-neutral','.nex-op-status-success','.nex-op-text','.nex-op-secondary'])assert.ok(markup.includes(key),key);
});
