const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../../../apps/nex-legacy/src");
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const actions = "layouts/compare/virtualziedTable/fetchData/actions/";
const A="111111111111111111111111", B="222222222222222222222222";
function fixture(result, initial=[{_id:A},{_id:B}]) {
    let token="sessionA", data={dati:initial}, scope=true;
    const calls=[], messages=[];
    const source=read(actions+"mutateExclusion.js").replace(/^import[^\n]*\n/gm,"").replace(/import\.meta\.env\.VITE_API_PRODUCTS/g,'"https://example.invalid/"').replace("export async function","async function");
    const mutate=new Function("FetchData","getAuthToken","enqueueSnackbar",source+"\nreturn mutateExclusion;")(async(...args)=>{calls.push(args);return await result();},()=>token,(...args)=>messages.push(args));
    return {calls,messages, data:()=>data, setToken:t=>token=t, setScope:s=>scope=s, invoke:(kind,row,target=null)=>mutate(kind,row,fn=>data=fn(data),{details:{}},null,target,()=>scope)};
}
test("create and delete send only authenticated resource ID and buyer selector",async()=>{
    for(const kind of ["create","delete"]){
        const f=fixture(()=>({status:true}));
        await f.invoke(kind,{_id:B},A);
        assert.deepEqual(f.calls,[["https://example.invalid/exclude/"+kind+"/items","POST",{IdCompare:B,byid:A},null]]);
        assert.deepEqual(f.data().dati,[{_id:A}]);
    }
});
test("failed, denied or malformed result does not remove any row",async()=>{
    for(const result of [()=>({status:false}),()=>({}),()=>Promise.reject({status:403,message:{msg:"Prodotto non autorizzato"}})]){
        const f=fixture(result);await f.invoke("create",{_id:A});
        assert.equal(f.data().dati.length,2);assert.equal(f.messages.length,1);
    }
});
test("late response after token rotation or scope change cannot remove a row",async()=>{
    for(const change of [f=>f.setToken("sessionB"),f=>f.setScope(false)]){
        let resolve;const f=fixture(()=>new Promise(r=>resolve=r));
        const pending=f.invoke("delete",{_id:A});change(f);resolve({status:true});await pending;
        assert.equal(f.data().dati.length,2);
    }
});
test("row ID is stable regardless of sort position and invalid IDs cannot reach transport",async()=>{
    const f=fixture(()=>({status:true}),[{_id:B},{_id:A}]);
    await f.invoke("create",{_id:A});assert.deepEqual(f.data().dati,[{_id:B}]);
    await f.invoke("delete",{_id:"bad"});assert.equal(f.calls.length,1);
});
test("excluded list uses active bearer and canonical buyer selector; mode changes only on valid success",()=>{
    const source=read("layouts/compare/virtualziedTable/fetchData/excludeElements.ts");
    assert.match(source,/const token = getAuthToken\(\)/);
    assert.match(source,/\{\s*byid: buyerTarget,\s*\}/);
    assert.doesNotMatch(source,/username: userContext|tk: userContext/);
    assert.match(source,/if \(!current\(\)\) return;[\s\S]*?Array\.isArray\(res\?\.dati\)[\s\S]*?setPanelMode\(1\)/);
    const filter=read("layouts/compare/filter/index.tsx");
    assert.doesNotMatch(filter,/setPanelMode\(1\)/);
});
test("table uses live capability and selected Buyer, preserves tour lock and avoids module-global mode",()=>{
    const table=read("layouts/compare/virtualziedTable/index.tsx");
    assert.match(table,/hasCap\(CAPS\.COMPARATORE_VIEW\)/);
    assert.match(table,/if \(!canExclude \|\| lockExclude\) return/);
    assert.match(table,/funcAction: ChooseItemStatus, loadState: lockExclude \|\| !canExclude/);
    assert.match(table,/itemId, selectedBuyer, isCurrent/);
    assert.doesNotMatch(table,/localPanelMode/);
    assert.match(read("layouts/compare/index.tsx"),/buyerTargetId=\{buyerTarget\?\._id \?\? null\}/);
});
