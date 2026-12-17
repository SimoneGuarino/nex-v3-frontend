"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const base=path.resolve(__dirname,"../../../apps/nex-legacy/src");
const read=f=>fs.readFileSync(path.join(base,f),"utf8");
const capsSrc=stripTypeScriptTypes(read("authz/caps.ts"),{mode:"transform"});
const capMod={exports:{}};
// Load the actual catalog without adding a TypeScript dependency to the workspace test.
new Function("module","exports",capsSrc.replace(/\bexport\s+(?=(?:const|function)\b)/g,"")+"\nmodule.exports=CAPS;")(capMod,capMod.exports);
const CAPS=capMod.exports;
let policy=stripTypeScriptTypes(read("authz/policies/quotationMutation.ts"),{mode:"transform"})
    .replace(/import\s+\{\s*CAPS\s*\}\s+from\s+["'][^"']+["'];?/,"")
    .replace(/\bexport\s+function\s+/,"function ");
const can=new Function("CAPS",policy+"\nreturn canSubmitQuotationCommercialMutation;")(CAPS);
const state=(caps,other={})=>({details:{authz:{activeGroupId:"group",caps},...other}});
test("Admin and Agent active PEX authorize client preflight",()=>{
    assert.equal(can(state([CAPS.QUOTAZIONI_ADMIN_MODE])),true);
    assert.equal(can(state([CAPS.QUOTAZIONI_AGENT_MODE])),true);
});
test("Buyer, manager-only, view-only or legacy roles cannot authorize mutations",()=>{
    for(const c of [CAPS.QUOTAZIONI_BUYER_MODE,CAPS.QUOTAZIONI_MANAGER_AGENT,CAPS.QUOTAZIONI_VIEW])assert.equal(can(state([c])),false);
    assert.equal(can(state([],{ruolo:"Commerciale",multiRuolo:["Admin","Agente"]})),false);
    assert.equal(can({details:{authz:{caps:[CAPS.QUOTAZIONI_ADMIN_MODE]}}}),false);
    assert.equal(can(null),false);
});
test("group rotation uses only the new caps; no previous role fallback",()=>{
    assert.equal(can(state([CAPS.QUOTAZIONI_ADMIN_MODE])),true);
    assert.equal(can({details:{authz:{activeGroupId:"buyer",caps:[CAPS.QUOTAZIONI_BUYER_MODE]},ruolo:"Admin"}}),false);
});
for(const f of ["create/createQuotationData.ts","destroy/deleteQuotationData.ts","cart/products.ts"]){
    test(f+" uses the same policy before transport",()=>{
        const s=read("layouts/quotazioni/fetchdata/"+f);
        assert.doesNotMatch(s,/\b(?:AGENT_ROLE_NAMES|isAgent|multiRuolo|ruolo)\b/);
        const count=[...s.matchAll(/if\s*\(!canSubmitQuotationCommercialMutation\(user\)\)/g)].length;
        assert.equal(count,f.startsWith("cart")?2:1);
        assert.ok(s.indexOf("if (!canSubmitQuotationCommercialMutation(user))")<s.indexOf("await FetchData"));
    });
}
test("create adapter: Admin sends request, Buyer and missing entitlements do not",async()=>{
    let src=stripTypeScriptTypes(read("layouts/quotazioni/fetchdata/create/createQuotationData.ts"),{mode:"transform"});
    src=src.replace(/^import\s+.*?;\s*$/gm,"").replace(/\bexport\s+async\s+function\s+/,"async function ")
        .replace(/import\.meta\.env\.VITE_API_ORDER/g,'"https://example.invalid/"');
    const requests=[];
    const create=new Function("FetchData","filterTypeOptions","canSubmitQuotationCommercialMutation",src+"\nreturn createQuotationData;")
        (async(...args)=>{requests.push(args);return {_id:"q",msg:"ok"};},["STANDARD"],can);
    const errors=[],done=[];
    const args={abortController:new AbortController(),payload:{titolo:"Test",type:"STANDARD",extraForm:{},customer:"123"},HandleError:e=>errors.push(e),HandleComplete:r=>done.push(r)};
    await create({...args,user:state([CAPS.QUOTAZIONI_ADMIN_MODE])});
    assert.equal(requests.length,1);assert.equal(done.length,1);
    assert.equal(requests[0][1],"POST");assert.equal(requests[0][2].cliente,"123");
    assert.equal(Object.hasOwn(requests[0][2],"agenteId"),false);
    await create({...args,user:state([CAPS.QUOTAZIONI_BUYER_MODE])});
    await create({...args,user:undefined});
    assert.equal(requests.length,1);assert.equal(errors.length,2);
});
