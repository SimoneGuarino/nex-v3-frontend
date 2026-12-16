const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoRollout}=require('./fd-rollout-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>require('./graph-first-contract.cjs').undoGraphFirst(f,fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n'));
const ast=(f,s)=>ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
function load(f,modules={}){
 const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true},reportDiagnostics:true,fileName:f});
 assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
 vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.prototype.hasOwnProperty.call(modules,n),n);return modules[n];}});return exports;
}
const theme='packages/theme-system/src/';
const {fdEvolutionStyles:styles}=load(theme+'fdEvolutionPresentation.ts',{'./fdEvolutionTokens':load(theme+'fdEvolutionTokens.ts')});
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
function attrs(f,s){const found=[];function visit(n){if(ts.isJsxAttribute(n)&&/^(on[A-Z].*|disabled|data-tour|aria-controls|aria-label|aria-selected|type|title)$/.test(n.name.getText()))found.push(n.getText().replace(/^aria-label=/,'ariaLabel='));else if(ts.isJsxAttribute(n)&&n.name.getText()==='ariaLabel')found.push(n.getText());ts.forEachChild(n,visit);}visit(ast(f,s));return found.sort();}
test('P05.6 live source changes reverse exactly, reject mutation and parse in TS',()=>{
 for(const f of Object.keys(contracts)){
  const s=read(f),before=undoRollout(f,s,true);
  assert.equal(ast(f,s).parseDiagnostics.length,0,f);
  assert.equal(undoRollout(f,s.replace(/\n/g,'\r\n'),true),before,f);
  assert.throws(()=>undoRollout(f,s+'\n// drift',true),f);
 }
});
test('P05.6 native-to-FD consumer migration retains callbacks, disabled, tab selection, labels and form types',()=>{
 for(const f of Object.keys(contracts).filter(f=>f.endsWith('.tsx'))){
  const s=read(f),o=undoRollout(f,s,true);assert.deepEqual(attrs(f,s),attrs(f,o),f);
 }
});
test('P05.6 actual native tables retain their geometry and data markup',()=>{
 for(const f of Object.keys(contracts).filter(f=>read(f).includes('nex-fd-evo-native-table'))){
  if(!f.endsWith('.tsx'))continue;
  const s=read(f),o=undoRollout(f,s,true);
  const table=x=>x.match(/<table[\s\S]*?<\/table>/g);
  assert.deepEqual(table(s.replace(/nex-fd-evo-native-table /g,'')),table(o),f);
 }
 for(const [selector,rule] of Object.entries(styles).filter(([k])=>k.startsWith('.nex-fd-evo-native-table'))){
  for(const property of Object.keys(rule))assert.ok(!/^(height|minHeight|maxHeight|width|minWidth|maxWidth|display|position|overflow|padding|margin|borderWidth)$/.test(property),selector+' '+property);
 }
});
test('P05.6 real shell actions, access builder and MEPA use shared FD controls; no standalone lab',()=>{
 for(const f of ['apps/shell/src/panels/components/ChatPanel.tsx','apps/shell/src/panels/components/ProfilePanel.tsx','apps/access-builder/src/App.tsx','apps/nex-legacy/src/layouts/mepaTools/features/shell/TenderListScreen.tsx']){
  assert.match(read(f),/import[^\n]+FDButton[^\n]+from "@nex\/fd-ui"/);assert.match(read(f),/<FDButton/);
 }
 assert.match(read('apps/access-builder/src/App.tsx'),/<FDIconButton/);
 assert.ok(!fs.existsSync(path.join(root,'apps/nex-legacy/tools/fd-ui-lab/main.tsx')));
});
test('P05.6 native tables and workspace inputs respect reduced motion',()=>{
 const media=styles['@media (prefers-reduced-motion: reduce)'];
 assert.equal(media['.nex-fd-evo-native-table > tbody > tr, .nex-fd-evo-workspace-input'].transition,'none !important');
 assert.equal(styles['.nex-fd-evo-tab[aria-selected=true]'].fontWeight,600);
});
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`P05.6 ${mode}/${accent}: all rollout CSS references resolve from canonical tokens`,()=>{
 const tokens=getSemanticThemeTokens({mode,accent});
 const vars={...tokens,...styles[':root']};
 const rules=Object.fromEntries(Object.entries(styles).filter(([k])=>/nex-fd-evo-(native-table|tablist|tab\[|operational-toolbar|workspace-input)/.test(k)));
 const text=JSON.stringify(rules);
 for(const [,name] of text.matchAll(/var\((--[\w-]+)\)/g))assert.ok(Object.prototype.hasOwnProperty.call(vars,name),name);
 assert.equal(Object.keys(tokens).length,52);
});
