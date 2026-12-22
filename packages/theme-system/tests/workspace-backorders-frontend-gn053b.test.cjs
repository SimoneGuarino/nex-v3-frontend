'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..','apps/nex-legacy/src');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const strip=require('node:module').stripTypeScriptTypes || (s=>require('typescript').transpileModule(s,{compilerOptions:{target:7}}).outputText);
const base='layouts/clienti/fetchData/backorders/';
const api=read(base+'api.ts');
const hook=read(base+'useBackordersPages.ts');
function load(src,names,dependencies={}){
 const code=src.replace(/^import .*;$/gm,'').replace(/export /g,'').replace(/import\.meta\.env\.VITE_API_CUSTOMERSFIDO/g,'"https://fixture/fido/"');
 return new Function(...Object.keys(dependencies),strip(code)+'\nreturn ('+names+');')(...Object.values(dependencies));
}
const {buildBackordersBody,parseBackordersPage}=load(api,'{buildBackordersBody,parseBackordersPage}');
const {createBackordersPager}=load(hook,'{createBackordersPager}');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const page=(offset,items,total)=>({offset,items,total,limit:50});
test('list and export share applied filters, company, exact leading-zero customer selection, agent codes and sort',()=>{
 const body=buildBackordersBody({companySelected:1,customerSelected:{codice:'000123'},agentCodes:['A','B'],brand:['X']},{backordersSortField:'totale',backordersSortDirection:'desc'});
 assert.deepEqual({cmp:body.cmp,ccli:body.ccli,agentCodes:body.agentCodes,brand:body.brand,sort:body.backordersSortField,dir:body.backordersSortDirection},{cmp:1,ccli:'000123',agentCodes:['A','B'],brand:['X'],sort:'totale',dir:'desc'});
 assert.deepEqual(buildBackordersBody({companySelected:0,clientFilterCodes:[{codiceCliente:'000124'},{codiceCliente:'000125'}]}).ccli,[{codice:'000124'},{codice:'000125'}]);
 const index=read('layouts/clienti/index.tsx'),view=read('layouts/clienti/views/BackordersView.tsx');
 assert.match(index,/buildBackordersBody\(scopeCustomerFilters\(searchParams.common, canSelectAgents\), backordersExportSort.current\)/);
 assert.match(view,/buildBackordersBody\(params.common, sort\)/);
});
test('malformed or mismatched page responses are never represented as empty success',()=>{
 assert.deepEqual(parseBackordersPage(page(0,[],0),0,50),page(0,[],0));
 for(const x of [undefined,{items:[],total:0},{...page(10,[],0)},{...page(0,[null],1)},{...page(0,[],0),total:-1},{...page(0,[],0),limit:1}])assert.throws(()=>parseBackordersPage(x,0,50));
});
test('transport preserves company, secondary codes, endpoint, page offset and abort after JSON',async()=>{
 const calls=[],d=deferred();
 const {fetchBackordersPage}=load(api,'{fetchBackordersPage}',{authenticatedFetch:async(url,init)=>{calls.push({url,init});return {json:()=>d.promise};}});
 const c=new AbortController(),pending=fetchBackordersPage('details',{cmp:1,ccli:'000123',agentCodes:['A','B']},50,c.signal);
 await Promise.resolve();c.abort();d.resolve(page(50,[],50));await assert.rejects(pending,e=>e.name==='AbortError');
 assert.equal(calls[0].url,'https://fixture/fido/customers/backorders/details?ofs=50');
 assert.deepEqual(JSON.parse(calls[0].init.body),{cmp:1,ccli:'000123',agentCodes:['A','B'],limit:50});assert.equal(calls[0].init.signal,c.signal);
});
test('CSV validates mime, rejects a cancelled blob before download and preserves filename',async()=>{
 const d=deferred(),c=new AbortController();
 const {fetchBackordersCsv}=load(api,'{fetchBackordersCsv}',{authenticatedFetch:async()=>({headers:new Headers({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="test.csv"'}),blob:()=>d.promise})});
 const p=fetchBackordersCsv({cmp:1},c.signal);await Promise.resolve();c.abort();d.resolve(new Blob(['x']));await assert.rejects(p,e=>e.name==='AbortError');
 const ok=await fetchBackordersCsv({cmp:1},new AbortController().signal);assert.equal(ok.filename,'test.csv');
 const invalid=load(api,'fetchBackordersCsv',{authenticatedFetch:async()=>({headers:new Headers({'Content-Type':'application/json'}),blob:()=>{throw Error('must not consume')}})});
 await assert.rejects(invalid({},new AbortController().signal),/non valida/);
});
test('pager locks concurrent requests and stops on empty or terminal page',async()=>{
 const d=deferred(),offsets=[],commits=[];
 const p=createBackordersPager((_,o)=>{offsets.push(o);return o===0?d.promise:Promise.resolve(page(o,[{id:2}],2));},{cmp:1},(v,o)=>commits.push([v,o]),()=>{},()=>{throw Error('unexpected');});
 const first=p.next();assert.equal(await p.next(),false);d.resolve(page(0,[{id:1}],2));assert.equal(await first,true);assert.equal(await p.next(),true);assert.equal(await p.next(),false);assert.deepEqual(offsets,[0,1]);assert.equal(commits.length,2);
 const empty=createBackordersPager(async()=>page(0,[],20),{},()=>{},()=>{},()=>{});assert.equal(await empty.next(),true);assert.equal(await empty.next(),false);
});
test('disposed or superseded page cannot change rows, errors or loading',async()=>{
 const d=deferred(),events=[];let signal;
 const p=createBackordersPager((_,o,s)=>{signal=s;return d.promise;},{},()=>events.push('commit'),v=>events.push(v),()=>events.push('error'));
 const first=p.next();p.dispose();assert.equal(signal.aborted,true);d.resolve(page(0,[{}],1));assert.equal(await first,false);assert.deepEqual(events,[true]);
});
test('a failed page clears loading, triggers failure and cannot continue with stale offset',async()=>{
 const events=[];const p=createBackordersPager(async()=>{throw Error('403');},{},()=>events.push('commit'),v=>events.push(v),()=>events.push('error'));
 assert.equal(await p.next(),false);assert.equal(await p.next(),false);assert.deepEqual(events,[true,'error',false]);
});
test('customer card retains initial company and agent scope for every continuation; mock payload does not initiate request',()=>{
 const init=read('components/UI/panels/customersPanel/fetchdata/index.ts'),section=read('components/UI/panels/customersPanel/sections/Backorders.tsx');
 assert.match(init,/const requestBody = \{ \.\.\.\(body \|\| \{\}\), cmp: body\?\.cmp \?\? 0, ccli: \{ codice: ctm \} \}/);
 assert.match(init,/fetchBackordersPage\("details", requestBody, 0, abortController.signal, BO_PAGE_SIZE\)/);
 assert.match(init,/requestBody,\s*total: normalizedDetailsTotal/);
 assert.match(section,/if \(!details\?\.requestBody \|\| isSummary \|\| active.current\) return/);
 assert.match(section,/fetchBackordersPage\("details", details.requestBody, nextOfs, controller.signal/);
 assert.match(section,/return \(\) => \{ active.current\?\.abort\(\)/);
});
test('list and modal use request-owned pager; CSV checks owner before triggering browser download',()=>{
 for(const p of ['layouts/clienti/views/BackordersView.tsx','layouts/clienti/components/BackordersDetailsPanel.tsx'])assert.match(read(p),/useBackordersPages\(/);
 assert.match(hook,/instance\.dispose\(\)/);
 assert.match(read(base+'exportCSV.ts'),/controller\.signal\.aborted \|\| abortController\.current !== controller\) return false/);
 assert.match(read('layouts/clienti/index.tsx'),/if \(view !== "backorders"\) return;\s*return \(\) => \{ exportAbortRef.current\?\.abort\(\); \}/);
});
