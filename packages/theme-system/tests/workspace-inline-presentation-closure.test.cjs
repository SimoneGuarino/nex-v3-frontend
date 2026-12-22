const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoInline}=require('./inline-presentation-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const history=require('./administration-retirement-history.json');
const fbHistory=require('./fb-solicitations-retirement-history.json');
const sbloccoHistory=require('./sblocco-ordini-ds01-history.json');
// Historical inline contracts validate exact approved GN transitions, not arbitrary drift.
const crypto=require('node:crypto');
const priorTransitions=require('./financial-gn-transition-history.json');
const inlineTransitions=require('./inline-gn-transition-history.json');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function exactHistorical(f,source){
 const entry=inlineTransitions[f]??priorTransitions[f];
 if(!entry)return source;
 const s=source.replace(/\r\n/g,'\n');
 assert.equal(hash(entry.historicalSource),entry.historicalSha256,f+': GN historical integrity');
 assert.ok([entry.historicalSha256,entry.approvedLiveSha256].includes(hash(s)),f+': unregistered GN transition');
 return entry.historicalSource;
}
const readHistorical=f=>Object.hasOwn(sbloccoHistory,f)?sbloccoHistory[f]:Object.hasOwn(fbHistory,f)?fbHistory[f]:Object.hasOwn(history.historicalInline,f)?history.historicalInline[f]:exactHistorical(f,read(f));
const file=suffix=>{const a=Object.keys(contracts).filter(f=>f.endsWith(suffix));assert.equal(a.length,1,suffix);return a[0];};
function parse(f,s){const ast=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,/\.tsx?$/.test(f)?(f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS):ts.ScriptKind.JSX);assert.equal(ast.parseDiagnostics.length,0,f);return ast;}
function load(f){const exports={};const out=ts.transpileModule(read(f),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React},reportDiagnostics:true,fileName:f});assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);vm.runInNewContext(out.outputText,{exports,require:n=>{throw Error('Unexpected dependency '+n)}});return exports;}
const {getSemanticThemeTokens}=load('packages/theme-system/src/tokens.ts');
const {generateFidoRequestStatusColor}=load(file('/generateFidoRequestStatusColor.ts'));
const {style_main,style_rounded}=load(file('/customerProfile/style.js'));
const structural=/(?<![\w-])(?:p[trblxyse]?|m[trblxyse]?|gap(?:-[xy])?|w|h|min-[wh]|max-[wh]|grid-cols|grid-rows|col-span|row-span|rounded|z|opacity|duration|transition|shadow|flex|items|justify|self|overflow(?:-[xy])?)-[\w\d.\[\]%/]+/g;
function refs(ast){const a=[];function visit(n){if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))a.push(n.moduleSpecifier.text);if(ts.isCallExpression(n)&&((ts.isIdentifier(n.expression)&&n.expression.text==='require')||n.expression.kind===ts.SyntaxKind.ImportKeyword)&&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0]))a.push(n.arguments[0].text);ts.forEachChild(n,visit);}visit(ast);return a;}
test('all inline presentation sources retain exact reversible preimages, module wiring and structural utility sequences',()=>{
 assert.equal(Object.keys(contracts).length,67);
 const failures=[];
 for(const [f,c] of Object.entries(contracts)){
  try{const s=readHistorical(f),before=undoInline(f,s);assert.equal(undoInline(f,s.replace(/\n/g,'\r\n')),before);assert.deepEqual(refs(parse(f,require('./functional-motion-contract.cjs').undoFunctionalMotion(f,s))),refs(parse(f,before)),f);assert.deepEqual([...s.matchAll(structural)].map(x=>x[0]),[...before.matchAll(structural)].map(x=>x[0]),f);assert.doesNotMatch(s,/\b(?:MainTheme|MainColors|getLegacyConsumerPalette|settingsTheme|legacyConsumerPalette)\b/,f);}
  catch(error){
   let liveHash;try{liveHash=hash(read(f));}catch{liveHash='unavailable';}
   failures.push({path:f,liveSha256:liveHash,message:error.message});
  }
 }
 assert.equal(failures.length,0,JSON.stringify(failures,null,2));
});
test('exact registered inline transitions reject arbitrary future drift',()=>{
 for(const [f,entry] of Object.entries({...priorTransitions,...inlineTransitions})){
  if(!Object.hasOwn(contracts,f))continue;
  const live=read(f);
  assert.equal(exactHistorical(f,live),entry.historicalSource);
  assert.equal(exactHistorical(f,entry.historicalSource),entry.historicalSource);
  assert.throws(()=>exactHistorical(f,live+'\n// unregistered change'),/unregistered GN transition/);
 }
});
test('inline presentation mutation guards reject data, operational predicates, event and geometry changes',()=>{
 const mutations=[['/customerProfile/style.js','width: 400','width: 401'],['/generateFidoRequestStatusColor.ts','case 2:','case 7:'],['/FDSearch/searchHere.tsx','elmSelected === index','elmSelected !== index'],['/BlockView_Card.js','advicedPrice.result ?','!advicedPrice.result ?'],['/PerformanceComparison.tsx','dataKey="current"','dataKey="previous"'],['/requestFido/index.js','SendFidoRequest()','setActiveKey(0)'],['/ordini/sendEmail/index.js','SendEmailToAgent(1)','SendEmailToAgent(0)'],['/spinner.tsx','getFunctionalMotionSpec("spin", reducedMotion).duration','getFunctionalMotionSpec("spin", false).duration']];
 for(const [suffix,from,to] of mutations){const f=file(suffix),s=Object.hasOwn(fbHistory,f)?fbHistory[f]:read(f);assert.ok(s.includes(from),`${f}: ${from}`);assert.throws(()=>undoInline(f,s.replace(from,to)),f);}
});
test('chart series, rating taxonomy, status predicates and caller-supplied colors remain explicit',()=>{
 const perf=read(file('/PerformanceComparison.tsx'));assert.match(perf,/dataKey="current"[^>]+stroke="var\(--nex-color-info\)"/);assert.match(perf,/dataKey="previous"[^>]+stroke="var\(--nex-color-text-secondary\)"/);assert.match(perf,/labelFormatter=\{/);assert.match(perf,/contentStyle=\{\{backgroundColor:"var\(--nex-color-surface-overlay\)"/);
 const nav=read(file('/requestFido/index.js'));assert.match(nav,/activeKey == index \?\s*\{[^}]+backgroundColor: 'var\(--nex-color-accent-soft\)'/);assert.match(nav,/checkTabComplete\(data.key, data.keyRegrupInObj\)/);
 const flagFile=file('/buyerAssistant/components/TablePanel.tsx'),flags=read(flagFile);
 // Preserve both the historical taxonomy and the live centralized ERP category palette.
 assert.match(exactHistorical(flagFile,flags),/case "7": return "#ffffff"/);
 assert.match(exactHistorical(flagFile,flags),/color === "#ffffff" \? "1px solid var\(--nex-color-border-strong\)"/);
 assert.match(flags,/className="nex-op-buyer-flag"\s+data-flag=\{flag\}/);
 assert.match(flags,/const flag = s\.toUpperCase\(\)/);
 assert.match(flags,/if \(!\["1", "2", "3", "4", "5", "E", "7"\]\.includes\(flag\)\) return <span \/>/);
 assert.doesNotMatch(flags,/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i);
 const palette=load('packages/theme-system/src/operationalSharedPresentation.ts').operationalSharedStyles['@layer components'];
 const expected={"1":"#ff0000","2":"#ff00ff","3":"#0066ff","4":"#30d5c8","5":"#ffd700","E":"#00b050","7":"#ffffff"};
 for(const [flag,color] of Object.entries(expected)){
  const rule=palette[`.nex-op-buyer-flag[data-flag='${flag}']`];
  assert.equal(rule.backgroundColor,color,flag);
  assert.equal(rule.border,flag==="7"?"1px solid var(--nex-color-border-strong)":undefined,flag);
 }
 assert.equal(Object.keys(palette).filter(k=>k.startsWith(".nex-op-buyer-flag[")).length,7);
 const logo=['/FoceldaLogo/index.js','/FoceldaLogo/index.tsx'];for(const f of logo){assert.match(read(file(f)),/background \|\| 'var\(--nex-color-surface-subtle\)'/);}
 assert.match(read(file('/spinner.tsx')), /color = "var\(--nex-color-accent\)"/);assert.match(read(file('/spinner.tsx')), /stroke=\{color\}/);
 assert.match(read(file('/minLoader.js')), /color \? color : "var\(--nex-color-text-muted\)"/);
 for(const f of ['/BlockView_Card.js','/TableView_Card.js']){const s=read(file(f));assert.match(s,/advicedPrice.result \? \{ color: 'var\(--nex-color-success-contrast\)', backgroundColor: 'var\(--nex-color-success\)' \} : \{ color: 'var\(--nex-color-danger-contrast\)', backgroundColor: 'var\(--nex-color-danger\)' \}/);}
});
function lum(hex){assert.match(hex,/^#[0-9a-f]{6}$/i);const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];}
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald'])test(`inline closure ${mode}/${accent}: resolved variables, five distinct rating bands and status contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),v=k=>{const a=t['--nex-color-'+k];assert.ok(a,k);return a;};
 for(const c of Object.values(contracts))for(const e of c.edits)for(const m of e.after.matchAll(/var\((--nex-[\w-]+)\)/g))assert.ok(t[m[1]],m[1]);
 const resolve=s=>s.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const tones=['success','rating-b','warning','rating-d','danger'];assert.equal(new Set(tones.map(v)).size,5);assert.equal(new Set(tones.map(k=>v(k+'-soft'))).size,5);
 for(const [i,r] of ['A','B','C','D','E'].entries()){
  const data={Generale:{RatingInternazionale:r}},k=tones[i];
  for(const fn of [style_main,style_rounded]){const style=fn(64,data),gradient=resolve(style['&::before'].background);assert.ok(gradient.includes(v(k)),r);assert.ok(gradient.includes(v(k+'-soft')),r);assert.ok(ratio(v(k),v(k+'-soft'))>=3,r);}
 }
 for(const [i,k] of ['text-muted','warning','success','danger','text-muted'].entries()){
  const style=generateFidoRequestStatusColor(i,mode==='dark');assert.equal(resolve(style.color),v(k));assert.equal(resolve(style.backgroundColor),v(k==='text-muted'?'surface-subtle':k+'-soft'));assert.ok(ratio(resolve(style.color),resolve(style.backgroundColor))>=4.5,k);
 }
 for(const [fg,bg] of [['accent-ink','accent-soft'],['core-contrast','core-action'],['accent-contrast','accent'],['success-contrast','success'],['danger-contrast','danger'],['text-secondary','surface-subtle'],['text-primary','surface-overlay'],['text-secondary','info-soft'],['danger','danger-soft'],['text-primary','info-soft'],['text-primary','surface'],['chart-economic','surface']])assert.ok(ratio(v(fg),v(bg))>=4.5,`${fg}/${bg}`);
 for(const k of ['info','text-secondary','warning','success'])assert.ok(ratio(v(k),v('surface'))>=3,k);
});
