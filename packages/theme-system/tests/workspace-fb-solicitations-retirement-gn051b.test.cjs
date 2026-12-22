'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/ordini');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('unreachable FB sollecito dialog, styles and API consumers are removed',()=>{
 for(const f of ['ordiniFB/fetchData/actions/fbSendEmail.tsx','ordiniFBCNR/fetchData/actions/fbSendEmail.js','sendEmail/index.tsx','sendEmail/index.js','sendEmail/reactQuill.css'])assert.equal(fs.existsSync(path.join(root,f)),false,f);
});
test('active FB sources have no solicitation hooks or copies of the original dataset',()=>{
 for(const panel of ['ordiniFB','ordiniFBCNR']){
  const ext=panel==='ordiniFB'?'tsx':'js';
  for(const f of ['index.'+ext,'filter/index.'+ext]){
   const s=read(panel+'/'+f);assert.doesNotMatch(s,/FBSendEmail|SendEmailToAgent|panelSendEmail|copyDataContext|copyDataArray|fb-pissms|fb-dnrsms/);
  }
  assert.match(read(panel+'/filter/index.'+ext),/useFbFilterOptions/);
  assert.match(read(panel+'/index.'+ext),/useFbTable/);
 }
});
test('read payloads remain unchanged and update table totals',()=>{
 const contract=read('fbReadContract.ts'),hook=read('useFbTable.ts');
 assert.match(contract,/orders\/fb-pistb[\s\S]*ut: code,[\s\S]*days: fbDays/);
 assert.match(contract,/orders\/fb-dnrtb[\s\S]*ag: code,[\s\S]*cnl: filter/);
 assert.match(contract,/warehouseToT/);assert.match(hook,/slot.isCurrent\(controller\)/);
});
test('historical presentation sources remain test-only and immutable by previous contract',()=>{
 const historical=require('./fb-solicitations-retirement-history.json');
 const {undoInline}=require('./inline-presentation-contract.cjs');
 const crypto=require('node:crypto');
 const financial=fs.readFileSync(path.join(__dirname,'workspace-financial-operational-workflows.test.cjs'),'utf8').replace(/\r\n/g,'\n');
 const marker='const contracts = ', start=financial.indexOf(marker)+marker.length, end=financial.indexOf('\n};',start)+2;
 const contracts=JSON.parse(financial.slice(start,end));
 for(const [f,source] of Object.entries(historical)){
  let body=undoInline(f,source);
  if(!contracts[f])continue;
  const c=contracts[f];
  for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
   assert.equal(body.slice(e.offset,e.offset+e.after.length),e.after,f);
   body=body.slice(0,e.offset)+e.before+body.slice(e.offset+e.after.length);
  }
  assert.equal(crypto.createHash('sha256').update(body).digest('hex'),c.beforeSha256,f);
 }
 assert.equal(Object.keys(historical).length,6);
 assert.match(historical['apps/nex-legacy/src/layouts/ordini/sendEmail/index.js'],/SendEmailToAgent\(1\)/);
 assert.ok(Object.keys(historical).every(f=>f.startsWith('apps/nex-legacy/src/layouts/ordini/')));
});
