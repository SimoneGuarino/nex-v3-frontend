const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const app='apps/nex-legacy/src/', panel=app+'components/UI/panels/customersPanel/', payments=app+'layouts/stocks/payments/';
const contract=require('./payments-gn073-chromatic-contract.json');
const financial=require('./financial-gn-transition-history.json');
const accounting=require('./accounting-gn072a-history.json');
function load(f){
 const source=read('packages/theme-system/src/'+f);let js;
 try{
  const ts=require('typescript'),r=ts.transpileModule(source,{fileName:f,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
  assert.equal((r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);js=r.outputText;
 }catch(e){
  if(e.code!=='MODULE_NOT_FOUND'||process.env.NEX_GN073_OFFLINE!=='1')throw e;
  const names=[];js=require('node:module').stripTypeScriptTypes(source,{mode:'transform'})
   .replace(/^export (function|const) (\w+)/gm,(_,kind,n)=>{names.push(n);return kind+' '+n;})
   +'\n'+names.map(n=>'exports.'+n+'='+n+';').join('\n');
 }
 const exports={};vm.runInNewContext(js,{exports});return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
const op=load('operationalSharedPresentation.ts').operationalSharedStyles['@layer components'];
const {fdTones,fdPresentationStyles}=load('fdPresentation.ts');
const ws=load('workspacePresentation.ts').workspacePresentationStyles;
const selectors=Object.keys(op);
const sources=[payments+'index.tsx',payments+'filters/index.tsx',payments+'PaymentsSessionGate.tsx',
 panel+'sections/Statement.tsx',panel+'sections/Payments.tsx',panel+'components/CustomersPanelPaymentsFooter.tsx'];
function luminance(hex){
 assert.match(hex,/^#[0-9a-f]{6}$/i);
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){
 test(`GN-07.3 ${mode}/${accent}: payment filters, statement, focus and table contrast`,()=>{
  const t=getSemanticThemeTokens({mode,accent}),token=k=>{assert.ok(t['--nex-color-'+k],k);return t['--nex-color-'+k]};
  const resolve=v=>{assert.equal(typeof v,'string');return v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k]})};
  const pair=(a,b,min=4.5)=>assert.ok(contrast(resolve(a),resolve(b))>=min,`${mode}/${accent}: ${a} vs ${b}`);
  const surface=token('surface'),subtle=token('surface-subtle'),overlay=token('surface-overlay');
  pair(token('surface'),token('text-primary')); // inverse tooltip follows the shared MUI convention
  pair(op['.nex-op-secondary'].color,overlay);
  pair(op['.nex-op-text'].color,surface);
  pair(op['.nex-op-muted'].color,subtle);
  pair(op['.nex-op-accent'].color,op['.nex-op-shared-accent-bg'].backgroundColor);
  pair(op['.nex-op-danger'].color,op['.nex-op-panel-danger-bg'].backgroundColor);
  for(const name of ['ok','warn','info','neutral']){const r=op['.nex-op-pill-'+name];pair(r.color,r.backgroundColor)}
  pair(fdTones.primary.on,fdTones.primary.fill);
  pair(fdTones.dark.ink,surface);pair(fdTones.neutral.ink,surface);
  const fd=fdPresentationStyles;
  // Actual shared table/FD rule objects, not a local palette.
  pair(ws['.nex-table-row'].color,surface);
  pair(ws['.nex-table-row'].color,ws['.nex-table-row.nex-table-row-alternate'].backgroundColor);
  pair(ws['.nex-table-row.nex-table-row-selected'].color,ws['.nex-table-row.nex-table-row-selected'].backgroundColor);
  pair(ws['.nex-table-sort-active'].color,surface);
  for(const bg of [surface,subtle,overlay])pair(token('focus-ring'),bg,3);
  assert.match(op['.nex-op-focus:focus-visible'].outline,/var\(--nex-color-focus-ring\)/);
  assert.equal(op['.nex-op-skeleton'].backgroundColor,'var(--nex-color-disabled-bg)');
  assert.equal(fd['.nex-fd-checkbox-input'].accentColor,'var(--nex-color-accent)');
 });
}
function reverse(file,live){
 const e=contract[file];assert.equal(hash(live),e.after,file+': unregistered GN-07.3 postimage');
 for(const edit of [...e.edits].reverse()){
  assert.equal(live.split(edit.after).length-1,edit.count,file);
  live=live.split(edit.after).join(edit.before);
 }
 assert.equal(hash(live),e.before,file+': non-chromatic drift');
 return live;
}
test('exactly three UI sources change; reversing only explicit presentation edits restores GN-07.1C/R02',()=>{
 assert.deepEqual(Object.keys(contract).sort(),[payments+'index.tsx',payments+'filters/index.tsx',panel+'sections/Statement.tsx'].sort());
 for(const f of Object.keys(contract)){
  const s=read(f),before=reverse(f,s),entry=financial[f]??accounting[f];
  assert.equal(entry.approvedLiveSha256,hash(s));assert.equal(hash(entry.historicalSource),entry.historicalSha256);
  assert.equal(hash(before),contract[f].before);
  assert.throws(()=>reverse(f,s+'\n// functional drift'),/unregistered/);
 }
});
test('active payment and accounting views use registered roles and no fixed palette, pinned mode or MainTheme',()=>{
 for(const f of sources){
  const s=read(f);
  assert.doesNotMatch(s,/\b(?:bg|text|border|ring|accent|fill|stroke|from|via|to)-(?:blue|sky|violet|purple|neutral|gray|grey|slate|stone|zinc|red|green|emerald|teal|yellow|amber|rose|white|black|indigo|orange|cyan)(?:-\d+)?\b|\bdark:|#[0-9a-f]{3,8}\b|\brgba?\(|\bMainTheme\b|nex-op-pinned-(?:dark|light)|Presentation="legacy-dark"/i,f);
  for(const cls of new Set(s.match(/\bnex-op-[\w-]+/g)||[]))assert.ok(selectors.some(sel=>sel==='.'+cls||sel.startsWith('.'+cls+':')||sel.startsWith('.'+cls+'[')),f+': '+cls);
  for(const k of s.matchAll(/var\((--nex-color-[\w-]+)\)/g))assert.ok(getSemanticThemeTokens({mode:'light',accent:'core'})[k[1]],f+': '+k[1]);
 }
});
test('toolbar/filters and keyboard focus use shared tokens; payment detail remains the active section, legacy duplicate is not promoted',()=>{
 const list=read(payments+'index.tsx'),filters=read(payments+'filters/index.tsx'),statement=read(panel+'sections/Statement.tsx');
 assert.match(list,/id="payments-tooltip"[\s\S]*?backgroundColor: "var\(--nex-color-text-primary\)"[\s\S]*?color: "var\(--nex-color-surface\)"/);
 assert.match(filters,/Skeleton sx=\{\{ width: "100%", height: 100, backgroundColor: "var\(--nex-color-disabled-bg\)"/);
 assert.equal((statement.match(/\bnex-op-focus\b/g)||[]).length,3);
 assert.match(list,/panelPresentation="adaptive"/);assert.match(filters,/nex-fd-checkbox-input/);
 assert.match(read(app+'runtime/navigation/legacyRouteRegistry.ts'),/import\("layouts\/stocks\/payments"\)/);
 for(const f of ['CustomersPanelSummaryContent.tsx','CustomersPanelDetailsContent.tsx'])assert.match(read(panel+'components/'+f),/from "\.\.\/sections\/Payments"/);
 assert.match(read(panel+'sections/Payments.tsx'),/TableVirtualized/);
 assert.match(list,/TableVirtualized/);
});
