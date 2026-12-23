const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const history=require('./credit-gn062d-retirement-history.json');
const {historicalCredit,retiredPath,readWithCreditRetirement}=require('./credit-gn062d-retirement-contract.cjs');
const {historicalAccounting}=require('./accounting-gn072a-contract.cjs');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const panel='apps/nex-legacy/src/components/UI/panels/customersPanel/';
test('retired Credit physical source absent and DS01 060044 exact evidence remains',()=>{
 assert.equal(hash(historicalCredit(retiredPath)),'060044e97549debd31b7a8c7e5e1e3cfdcdfa5c0663523881056f3104996e0c1');
 assert.equal(readWithCreditRetirement(retiredPath,()=>{throw Error('must not read live')}),history.source);
});
test('retired extractActm removal is a single exact reversible transition',()=>{
 const h=history.extractActm,s=historicalAccounting(h.path,read(h.path)),marker='function createAbortError()';
 assert.equal(hash(s),'30369ebeedf6ae7213a27a91ecee9ea0c7d660011bf2fcbcb2cdae7993754459');
 assert.equal(hash(s.replace(marker,h.source+marker)),'3efdd582857cc43ed896ad5904bce8be3a3de9b9f6d43cb59997a9f916b479dd');
 assert.equal(h.before,'3efdd582857cc43ed896ad5904bce8be3a3de9b9f6d43cb59997a9f916b479dd');assert.equal(h.after,'30369ebeedf6ae7213a27a91ecee9ea0c7d660011bf2fcbcb2cdae7993754459');
 assert.doesNotMatch(s,/\bextractActm\b/);
});
test('active credit reader, section and both entry points remain exact GN062C postimages',()=>{
 const expected={"apps/nex-legacy/src/components/UI/panels/customersPanel/fetchdata/index.ts": "35c3a11b7947f3eb19f731ba41ec29a966d7d2fc5b176a38d9467ce046407f80", "apps/nex-legacy/src/components/UI/panels/customersPanel/helpers/creditAccess.ts": "0fb13f9657089b77e8cd0519c415e6c9c4ece1fc2e7c2d07e6bc408332ef9d36", "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/Credit.tsx": "6b5d9094e7245324be96429de65817effabae955d45a1510d98506a31e7845c8", "apps/nex-legacy/src/components/UI/panels/customersPanel/sections/CreditSafe.tsx": "77267377aab6e20372beddb61ac24807a4ccd52c299f5e63177a1643508949cc", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelSummaryContent.tsx": "a56d55ea46d21ba248f961d4204be35903826c179e3c51951db15192c34ea51b", "apps/nex-legacy/src/components/UI/panels/customersPanel/components/CustomersPanelDetailsContent.tsx": "dccb0e99ba8047806b433c213fd6e4fe2f02672d0625905dc3955779446682f8"};
 for(const [f,h] of Object.entries(expected))assert.equal(hash(historicalAccounting(f,read(f))),h,f);
 for(const mode of ['Summary','Details'])
  assert.match(read(panel+'components/CustomersPanel'+mode+'Content.tsx'),/import \{ Credit \} from "\.\.\/sections\/Credit"/);
});
test('live production sources have no remaining retired module or helper reference',()=>{
 const refs=[];
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{
  if(e.isDirectory())return ['node_modules','dist','build','.build','coverage','tests','__tests__','.git','nex-legacy-v2'].includes(e.name)?[]:walk(path.join(d,e.name));
  return /\.[cm]?[jt]sx?$/.test(e.name)?[path.join(d,e.name)]:[];
 });
 for(const group of ['apps','packages']){
  for(const file of walk(path.join(root,group))){
   const rel=path.relative(root,file).split(path.sep).join('/');
   const source=read(rel);
   assert.doesNotMatch(source,/\bextractActm\b/,rel);
   // All literal module/deep-link references ending in Credit (case insensitive).
   // Ignore the sole historical comment in the tour; not a runtime reference.
   const code=source.replace(/^[ \t]*\/\/.*$/gm,'');
   const imports=code.matchAll(/["']([^"'\r\n]*(?:\/|\\)Credit(?:\.[cm]?[jt]sx?)?)["']/gi);
   for(const hit of imports)refs.push(rel+' -> '+hit[1]);
  }
 }
 const expected=['Details','Summary'].map(m=>panel+'components/CustomersPanel'+m+'Content.tsx -> ../sections/Credit');
 assert.deepEqual(refs.sort(),expected.sort());
});
test('three historical DS01 readers still use exact original assertions and the absence-aware history',()=>{
 for(const f of ['workspace-customer-fido-credit-residual.test.cjs','workspace-maintheme-definitive-removal.test.cjs','workspace-shared-operational-panels.test.cjs']){
  const s=read('packages/theme-system/tests/'+f);
  assert.match(s,/readWithCreditRetirement/);
  assert.ok(s.includes(retiredPath));
  assert.ok(s.includes(f.includes('residual')?'d9d01f1080b655562b9be2e48a960aedcb17413e4df41298525f8e5467bc25c0':history.sha256));
 }
});
