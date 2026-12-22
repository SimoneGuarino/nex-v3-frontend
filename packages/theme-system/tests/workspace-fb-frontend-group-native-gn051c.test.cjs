'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../apps/nex-legacy/src/layouts/ordini');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function loadContract(){
 const source=read('fbReadContract.ts');let code;
 try { const ts=require('typescript');code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText; }
 catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;code=require('node:module').stripTypeScriptTypes(source,{mode:'transform'});const names=[];code=code.replace(/^export (function|const) (\w+)/gm,(_,kind,name)=>{names.push(name);return kind+' '+name;})+'\n'+names.map(x=>'exports.'+x+'='+x+';').join('\n');}
 const exports={};new Function('exports',code)(exports);return exports;
}
const {fbDays,fbReadRequest,parseFbTable,emptyFbTable,createFbRequestSlot}=loadContract();
test('days are bounded and clear safely returns default',()=>{
 for(const v of [null,undefined,'',0,32,'bad',3.2,true])assert.equal(fbDays(v),3);
 for(const v of [1,'2',31])assert.equal(fbDays(v),Number(v));
});
test('payload never contains token and only explicit program manage may select agent',()=>{
 assert.deepEqual(fbReadRequest('expiring',false,'007',5),{path:'orders/fb-pistb',body:{ut:null,days:5}});
 assert.deepEqual(fbReadRequest('expiring',true,'007',31),{path:'orders/fb-pistb',body:{ut:'007',days:31}});
 assert.deepEqual(fbReadRequest('cnr',false,'007','03'),{path:'orders/fb-dnrtb',body:{ag:null,cnl:'03'}});
 assert.deepEqual(fbReadRequest('cnr',true,'007',null),{path:'orders/fb-dnrtb',body:{ag:'007',cnl:null}});
});
test('table response normalization preserves rows counts and numeric totals',()=>{
 const rows=[{'Num Ord':1}]; assert.deepEqual(parseFbTable('expiring',{data:rows,warehouseToT:2.5}),{dati:rows,dataLength:1,warehouseToT:2.5});
 assert.deepEqual(parseFbTable('cnr',{Success:true,Data:{data:[],warehouseToT:0}}),emptyFbTable());
 for(const value of [null,{}, {data:[],warehouseToT:NaN},{data:[],warehouseToT:'2'}])assert.throws(()=>parseFbTable('expiring',value));
 assert.throws(()=>parseFbTable('cnr',{Success:false,Data:{data:[],warehouseToT:0}}));
});
test('request slot blocks double submit, cancels and ignores late completion after replacement',()=>{
 const slot=createFbRequestSlot(),a=slot.begin();assert.ok(a);assert.equal(slot.begin(),null);
 slot.cancel();assert.equal(a.signal.aborted,true);const b=slot.begin();assert.ok(b);
 assert.equal(slot.isCurrent(a),false);slot.finish(a);assert.equal(slot.isCurrent(b),true);
 slot.finish(b);assert.equal(slot.isCurrent(b),false);assert.ok(slot.begin());
});
test('shared authenticated client and current request guard own the actual reads',()=>{
 const table=read('useFbTable.ts'),filters=read('useFbFilterOptions.ts');
 for(const s of [table,filters]){assert.match(s,/authenticatedFetch/);assert.doesNotMatch(s,/examples\/Fetch|\btk:/);}
 assert.match(table,/if \(!canView\) return/);assert.match(table,/slot.cancel\(\)/);
 assert.match(table,/slot.isCurrent\(controller\)/);assert.match(filters,/activeGroupId/);assert.match(filters,/ready && hasCap\(panel\)/);
});
test('authorized session boundary precedes table mount and table contracts are consistent',()=>{
 for(const p of ['ordiniFB/index.tsx','ordiniFBCNR/index.js']){
  const s=read(p);assert.match(s,/if \(!canView\) return/);assert.match(s,/key=\{key\}/);
  assert.match(s,/whereToFindData="dati"/);assert.match(s,/footerSettings=/);
  assert.doesNotMatch(s,/cookieName=|onTimeCallRef=|abortController=|details\.ruolo/);
 }
 assert.match(read('ordiniFB/filter/FBFiltersVI.tsx'),/value=\{String\(fbDays\(value\)\)\}/);
});
test('retired local read clients and duplicated CNR filter cannot be imported',()=>{
 for(const f of ['ordiniFB/fetchData/data.tsx','ordiniFB/fetchData/fb_userData.tsx','ordiniFBCNR/fetchData/data.js','ordiniFBCNR/fetchData/channels.ts','ordiniFBCNR/filter/FBFiltersVI.js'])assert.equal(fs.existsSync(path.join(root,f)),false,f);
});
