'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/ordini');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const hook=read('useFbFilterOptions.ts');
test('filter fetches are explicit, panel-specific and session-scoped',()=>{
 assert.match(hook,/hasCap\(panel\)/);assert.match(hook,/canView && hasCap\(manage\)/);
 assert.match(hook,/orders\/fb-agents\?program=/);assert.match(hook,/canView && program === "cnr"/);
 assert.match(hook,/response\.data/);assert.doesNotMatch(hook,/response\.response/);
 assert.match(hook,/controller\.abort\(\)/);assert.match(hook,/state\.key === key/);
});
test('both commercial selects use local options and equality by code',()=>{
 for(const panel of ['ordiniFB/filter/index.tsx','ordiniFBCNR/filter/index.js']){
  const s=read(panel);assert.match(s,/useFbFilterOptions/);assert.match(s,/isOptionEqualToValue/);
  assert.doesNotMatch(s,/options=\{globalData\.agents\}|CheckAdminPermissions|details\.ruolo/);
 }
});
test('CNR channel uses controlled code, direct data and null on clearing',()=>{
 const s=read('ordiniFBCNR/filter/index.js');assert.match(s,/options=\{channels\.options\}/);
 assert.match(s,/String\(option\.CodiceCanale\) === String\(channelsCode\)/);
 assert.match(s,/setChannelsCode\(option\?\.CodiceCanale \?\? null\)/);
});
test('both tables delegate own scope and reset by active session',()=>{
 for(const panel of ['ordiniFB/index.tsx','ordiniFBCNR/index.js']){
  const s=read(panel);assert.match(s,/useFbTable/);assert.match(s,/load\(codiceCommerciale\?\.codici\?\.agente \?\? null/);
  assert.doesNotMatch(s,/details\.ruolo|CheckAdminPermissions/);assert.match(s,/key=\{key\}/);
 }
 assert.match(read('ordiniFB/index.tsx'),/useState<string>\("3"\)/);
 assert.match(read('fbReadContract.ts'),/canManage \? agent : null/);
 assert.match(read('useFbTable.ts'),/setMainLoad\(false\)/);
});
