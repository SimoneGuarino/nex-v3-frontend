'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../..','apps/nex-legacy/src/layouts/clienti');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const src=read('fetchData/useCustomerAgentOptions.ts');
const strip=require('node:module').stripTypeScriptTypes || (s=>require('typescript').transpileModule(s,{compilerOptions:{target:7}}).outputText);
const parser=vm.runInThisContext(strip(src.slice(src.indexOf('export type'),src.indexOf('export function useCustomerAgentOptions')).replace(/export /g,''))+'\n(parseCustomerAgentOptions)');
test('directory parser preserves all codes and rejects duplicate or malformed data',()=>{
 const item={value:'id',label:'A1 - Ada',codes:['A1','B2','A1']};
 assert.deepEqual(parser({ok:true,data:[item]}),[{...item,codes:['A1','B2']}]);
 for(const x of [{ok:false,data:[]},{ok:true,data:[item,item]},{ok:true,data:[{...item,codes:[]}]},{ok:true,data:[{...item,codes:['bad?']}]}])assert.throws(()=>parser(x));
 assert.deepEqual(parser({ok:true,data:[]}),[]);
});
test('commercial select uses dedicated authenticated endpoint and view/session-bound abort guards',()=>{
 const top=read('components/TopBar.tsx'),menu=read('components/FiltersMenu.tsx');
 assert.doesNotMatch(top,/globalData|useGeneralDataContext/);
 assert.match(top,/useCustomerAgentOptions\(view, isAdmin && filtersOpen, agentSessionKey, auth\?\.token\)/);
 assert.match(src,/customers\/filter-agents\?view=/);assert.match(src,/authenticatedFetch/);assert.match(src,/controller\.signal\.aborted/);assert.match(src,/return \(\) => controller\.abort\(\)/);assert.match(src,/active && state\.key === key/);
 assert.match(menu,/loading=\{agentsLoading\}/);assert.match(menu,/disabled=\{agentsLoading \|\| agentsError\}/);assert.match(menu,/role="alert"/);
});
test('select retains user ids but propagates every selected agent code to common request filters',()=>{
 const s=read('components/TopBar.tsx');assert.match(s,/selectedIds\.some\(id => !agentOptions\.some/);assert.match(s,/\.flatMap\(\(option\) => option\.codes\)/);assert.match(s,/patchCommon\(\{ agentIds: selectedIds, agentCodes \}\)/);
 assert.match(read('index.tsx'),/if \(c\.agentCodes\?\.length\) body\.agentCodes = c\.agentCodes/);
});
