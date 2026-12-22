'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const base='apps/nex-legacy/src/layouts/fido/customerProfile/';
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const moduleData=import('data:text/javascript;base64,'+Buffer.from(read(base+'companySelection.js')).toString('base64'));
const foc={FidoResiduo:0,FidoTotale:120,Tipi:{Cliente:{Valore:120}}};
const iot={FidoResiduo:75,FidoTotale:100,Tipi:{Cliente:{Valore:100}}};
test('Focelda-only group receives the sole company without ordinal indexing; stale IOT selection falls back to Focelda',async()=>{
 const m=await moduleData,d={Fidi:{Focelda:foc},Fatturato:{IOT:{2026:0},Focelda:{2026:12}},Anagrafica:{CodiceClienteIOT:null}};
 assert.equal(m.hasIotFido(d),false);
 for(const selected of [0,1]){assert.equal(m.fidoCompanyKey(d,selected),'Focelda');assert.equal(m.selectCompanyData(d,'Fidi',selected),foc);assert.deepEqual(m.selectCompanyData(d,'Fatturato',selected),{2026:12});}
});
test('both authorised businesses use named keys even if key order changes',async()=>{
 const m=await moduleData;
 for(const Fidi of [{IOT:iot,Focelda:foc},{Focelda:foc,IOT:iot}]){
  const d={Fidi,Anagrafica:{CodiceClienteIOT:'00999'},Fatturato:{Focelda:{2026:12},IOT:{2026:1}}};
  assert.equal(m.hasIotFido(d),true);assert.equal(m.selectCompanyData(d,'Fidi',1),foc);assert.equal(m.selectCompanyData(d,'Fidi',0),iot);
  assert.deepEqual(m.selectCompanyData(d,'Fatturato',0),{2026:1});assert.deepEqual(m.selectCompanyData(d,'Fidi',0).Tipi,iot.Tipi);
 }
});
test('no linked customer or missing scoped Fidi blocks IOT even if turnover has a synthetic branch',async()=>{
 const m=await moduleData;
 for(const d of [{Fidi:{Focelda:foc,IOT:iot},Anagrafica:{CodiceClienteIOT:null}},{Fidi:{Focelda:foc},Anagrafica:{CodiceClienteIOT:'00999'}}]){
  d.Fatturato={IOT:{2026:0},Focelda:{2026:32}};
  assert.equal(m.hasIotFido(d),false);assert.equal(m.activeFidoIndex(d,0),1);assert.deepEqual(m.selectCompanyData(d,'Fatturato',0),{2026:32});
 }
});
test('missing matching section stays unavailable; no cross-company fallback',async()=>{
 const m=await moduleData;const d={Anagrafica:{CodiceClienteIOT:'033'},Fidi:{Focelda:foc,IOT:iot},Fatturato:{Focelda:{2026:35}}};
 assert.equal(m.selectCompanyData(d,'Fatturato',0),null);
 assert.equal(m.selectCompanyData(null,'Fidi',1),null);
 assert.equal(m.selectCompanyData({Fidi:{IOT:iot}},'Fidi',1),null);
});
test('valid zero is retained, no fictitious zero or NaN percentage for missing or zero denominator',async()=>{
 const m=await moduleData;
 for(const v of [null,undefined,'',false,{},Infinity,'x'])assert.equal(m.fidoAmount(v),null);
 assert.equal(m.fidoAmount(0),0);assert.equal(m.fidoAmount('0'),0);assert.equal(m.fidoProgress(0,100),0);assert.equal(m.fidoProgress(75,100),75);
 assert.equal(m.fidoProgress(5,0),null);assert.equal(m.fidoProgress(null,100),null);assert.equal(m.fidoProgress(-25,100),-25);
});
test('actual renderer uses named company for credit, insurance and turnover; IOT control guarded and pending flag honoured',()=>{
 const s=read(base+'index.js');
 assert.doesNotMatch(s,/Object\.keys\(data\[(?:selectFrom|BoxElement\.from)\]\)\[(?:FidoActived|e\.varSwitch)\]/);
 assert.match(s,/selectCompanyData\(data, BoxElement\.from, FidoActived\)/);
 assert.match(s,/selectCompanyData\(data, selectFrom, e\.varSwitch\)/);
 assert.match(s,/selectCompanyData\(data, selectFrom, FidoActived\)/);
 assert.match(s,/hasIotFido\(data\) && <MDTypography onClick=\{\(\) => setFidoActived\(0\)/);
 assert.match(s,/setLoadStatus\(true\);\s*setFidoActived\(1\)/);
 assert.match(s,/percent !== null && <ProgressCharts/);
 assert.match(s,/data\.richiestaFidoInCorso === true/);
 assert.match(s,/openReqFido && data && canOpenRequest/);
});
test('exact DS-01 live transition registered; historical source fingerprint remains exact',()=>{
 const ledger=JSON.parse(read('packages/theme-system/tests/financial-gn-transition-history.json'))[base+'index.js'];
 const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
 assert.equal(hash(read(base+'index.js')),ledger.approvedLiveSha256);
 assert.equal(hash(ledger.historicalSource),ledger.historicalSha256);
 assert.equal(ledger.priorCheckpoint,'GN-06.1B-R01');
 assert.equal(ledger.history[0].priorCheckpoint,'GN-04.6R');
 assert.equal(ledger.history[0].priorApprovedLiveSha256,'d155eb878d174bd0597fab2e086bc9dd18cbfa2f16f409e2747868e57bd890f0');
});
