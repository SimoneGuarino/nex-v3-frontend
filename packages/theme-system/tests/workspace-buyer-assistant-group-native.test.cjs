"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../../apps/nex-legacy/src");
const read = file => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const dir = "layouts/buyerAssistant/";
function load(file, names, deps) {
    const source = read(file).replace(/^import .*;$/gm, "").replace(/^export /gm, "")
        .replace(/import\.meta\.env\.VITE_API_PRODUCTS/g, '"https://test.invalid/"');
    return new Function(...Object.keys(deps), stripTypeScriptTypes(source, {mode:"transform"}) + "\nreturn {" + names.join(",") + "}")(...Object.values(deps));
}
const CAPS = Object.fromEntries([...read("authz/caps.ts").matchAll(/(BUYER_ASSISTANT_\w+):\s*"([^"]+)"/g)].map(m => [m[1], m[2]]));
const has = (...caps) => cap => caps.includes(cap);
const buyer = [CAPS.BUYER_ASSISTANT_VIEW,CAPS.BUYER_ASSISTANT_BUYER_MODE];
const general = [CAPS.BUYER_ASSISTANT_VIEW,CAPS.BUYER_ASSISTANT_GENERAL_MODE];
const {resolveBuyerAssistantPolicy: policy, buyerAssistantScopeKey: scope} = load(dir+"scope.ts",["resolveBuyerAssistantPolicy","buyerAssistantScopeKey"],{CAPS});
const user = (caps=buyer, group="g1", token="t1") => ({token, details:{_id:"u1",ruolo:0,codici:{buyer:"B01"},authz:{tenant:"T",activeGroupId:group,activeGroup:{name:"Admin"},version:"1",caps}}});
test("pane and explicit mode necessary; AI cap is not an operating mode",()=>{
    assert.equal(policy(has(CAPS.BUYER_ASSISTANT_VIEW)).canRead,false);
    assert.equal(policy(has(CAPS.BUYER_ASSISTANT_GENERAL_MODE)).canRead,false);
    assert.equal(policy(has(CAPS.BUYER_ASSISTANT_VIEW,CAPS.BUYER_ASSISTANT_USE)).canRead,false);
    assert.equal(policy(has(...buyer)).own,true);
    assert.equal(policy(has(...general)).general,true);
});
test("own precedence and AI auto-open follows separate existing capability",()=>{
    assert.equal(policy(has(...buyer,...general)).general,false);
    assert.equal(policy(has(...general)).canOpenAI,false);
    assert.equal(policy(has(...general,CAPS.BUYER_ASSISTANT_USE)).canOpenAI,true);
});
test("scope uses active group, actor, caps, buyer code, version but not token or role name",()=>{
    const u=user(), key=scope(u,has(...buyer));
    assert.ok(key);
    assert.equal(scope(user(buyer,null),has(...buyer)),null);
    assert.equal(scope(user(buyer,"g1",null),has(...buyer)),null);
    assert.notEqual(scope(user(buyer,"g2"),has(...buyer)),key);
    assert.notEqual(scope(user(general),has(...general)),key);
    assert.equal(scope(user(buyer,"g1","another-token"),has(...buyer)),key);
    u.details.ruolo=100; u.details.authz.activeGroup.name="anything";
    assert.equal(scope(u,has(...buyer)),key);
    u.details.authz.version="2"; assert.notEqual(scope(u,has(...buyer)),key);
});
function fixture(fetchImpl) {
    let current=user(), token=current.token;
    const context={token,scope:scope(current,has(...buyer)),lifetime:{active:true}};
    const actual=load(dir+"fetchData/transport.ts",["BuyerAssistantFetch","BuyerAssistantGlossary","isBuyerAssistantCurrent"],{
        buyerAssistantScopeKey:scope, authenticatedFetch:fetchImpl, getAuthToken:()=>token, readSharedSessionSnapshot:()=>current
    });
    return {context,...actual, switch(next){current=next;token=next?.token;}};
}
test("shared transport pins token, JSON body, no-store and disables stale auth invalidation",async()=>{
    let sent;
    const f=fixture(async (...args)=>{sent=args;return new Response(JSON.stringify({success:true}));});
    const ac=new AbortController();
    assert.deepEqual(await f.BuyerAssistantFetch(f.context,"https://test.invalid/lista","POST",{buyer:["B01"]},ac),{success:true});
    assert.equal(sent[1].headers.Authorization,"Bearer t1");
    assert.equal(sent[1].body,'{"buyer":["B01"]}');
    assert.equal(sent[1].signal,ac.signal);
    assert.equal(sent[1].cache,"no-store");
    assert.equal(sent[2].invalidateOnAuthFailure,false);
});
test("old mounted handler cannot send another request after group or token change",async()=>{
    let calls=0;
    const f=fixture(async()=>{calls++;return new Response("{}");});
    f.switch(user(general,"g2","t2"));
    await assert.rejects(f.BuyerAssistantFetch(f.context,"x","POST",{},new AbortController()),{name:"AbortError"});
    assert.equal(calls,0);
});
test("in-flight old-group data and errors are discarded",async()=>{
    let resolve;
    const f=fixture(()=>new Promise(r=>resolve=r));
    const pending=f.BuyerAssistantFetch(f.context,"x","GET",null,new AbortController());
    f.switch(user(general,"g2","t2")); resolve(new Response('{"old":true}'));
    await assert.rejects(pending,{name:"AbortError"});
    let reject;
    const g=fixture(()=>new Promise((_,r)=>reject=r));
    const failing=g.BuyerAssistantFetch(g.context,"x","GET",null,new AbortController());
    g.switch(user(general,"g2","t2")); reject(new Error("401"));
    await assert.rejects(failing,{name:"AbortError"});
});
test("discard late JSON body and glossary blob; unmount invalidates further calls",async()=>{
    let body;
    const f=fixture(async()=>({json:()=>new Promise(r=>body=r)}));
    const p=f.BuyerAssistantFetch(f.context,"x","GET",null,new AbortController());
    await Promise.resolve();
    f.context.lifetime.active=false; body({data:[]});
    await assert.rejects(p,{name:"AbortError"});
    let blob;
    const g=fixture(async()=>({headers:new Headers({"content-type":"text/csv"}),blob:()=>new Promise(r=>blob=r)}));
    const q=g.BuyerAssistantGlossary(g.context,"x","csv",new AbortController());
    await Promise.resolve();
    g.switch(user(general,"g2","t2")); blob(new Blob(["old"]));
    await assert.rejects(q,{name:"AbortError"});
});
test("aborted requests stop; glossary maintains header-provided filename",async()=>{
    const f=fixture(async()=>new Response("abc",{headers:{"content-type":"text/csv","content-disposition":'attachment; filename="glossary.csv"'}}));
    const ac=new AbortController();ac.abort();
    await assert.rejects(f.BuyerAssistantFetch(f.context,"x","GET",null,ac),{name:"AbortError"});
    const result=await f.BuyerAssistantGlossary(f.context,"x","csv",new AbortController());
    assert.equal(result.filename,"glossary.csv");assert.equal(await result.blob.text(),"abc");
});
test("list and count keep identical filters; superseded requests do not signal page error",async()=>{
    const calls=[],updates=[],errors=[];
    const context={token:"t",scope:"s",lifetime:{active:true}}, ac=new AbortController();
    const {NoPromoDataAPI}=load(dir+"fetchData/noPromoData.ts",["NoPromoDataAPI"],{
        BuyerAssistantFetch:async(ctx,url,method,body,request)=>{calls.push({ctx,url,method,body,request});return url.includes("countOnly")?{success:true,total:7}:{success:true,data:[{id:1}],columns:[]};},
        isBuyerAssistantCurrent:(_ctx,req)=>!req.signal.aborted,enqueueSnackbar:()=>{}
    });
    const filters={buyer:["B01"],brand:["ACME"]};
    await NoPromoDataAPI(context,{abortController:ac,offset:{current:0},setData:x=>updates.push(x),setErr:x=>errors.push(x),setTotalData:x=>updates.push(x),ChangeLoadStatus:()=>{},filters});
    assert.equal(calls.length,2);assert.equal(calls[0].body,filters);assert.equal(calls[1].body,filters);
    assert.ok(calls[0].url.endsWith("?ofs=0"));assert.ok(calls[1].url.endsWith("?countOnly=true"));
    assert.deepEqual(updates,[[{id:1}],7]);assert.deepEqual(errors,[]);
});
test("all active API callers bind workspace context and UI controls share capability policy",()=>{
    for(const file of ["FiltersMenu","ReservationMenu"]){
        const code=read(dir+"components/"+file+".tsx");
        assert.match(code,/resolveBuyerAssistantPolicy\(hasCap\)/);
        assert.doesNotMatch(code,/\.ruolo\b|normalizedUserRole|isAdminOrDev/);
    }
    const index=read(dir+"index.tsx");
    assert.match(index,/key=\{JSON\.stringify\(\[scope, sessionLifetime\.epoch\]\)\}/);
    assert.match(index,/setOpen\(canOpenAI\)/);
    const hook=read(dir+"hook/useBuyerAssistant.ts");
    assert.match(hook,/tableAbortRef\.current\.abort\(\);\s*const request = new AbortController\(\)/);
    for(const file of ["BsgList","filters","lastUpdate","noPromoData","queueList","InfiniteScrollAPI","makeReservation","exportGlossario"]){
        const code=read(dir+"fetchData/"+file+".ts");
        assert.doesNotMatch(code,/import .* from ["']examples\/Fetch["']/);
        assert.match(code,/context: BuyerAssistantRequestContext/);
    }
});
