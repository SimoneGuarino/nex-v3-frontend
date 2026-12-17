"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../../apps/nex-legacy/src");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const compare = "layouts/compare/";
const fetchDir = compare + "virtualziedTable/fetchData/";
function load(file, name, deps) {
    const source = read(file).replace(/^import .*;$/gm, "")
        .replace(/^export /gm, "")
        .replace(/import\.meta\.env\.VITE_API_PRODUCTS/g, '"https://test.invalid/"');
    return new Function(...Object.keys(deps), stripTypeScriptTypes(source, {mode:"transform"}) + "\nreturn " + name)(...Object.values(deps));
}
const CAPS = Object.fromEntries([...read("authz/caps.ts").matchAll(/(COMPARATORE_\w+):\s*"([^"]+)"/g)].map(m => [m[1], m[2]]));
const has = (...caps) => cap => caps.includes(cap);
const buyer = has(CAPS.COMPARATORE_VIEW, CAPS.COMPARATORE_BUYER_MODE);
const admin = has(CAPS.COMPARATORE_VIEW, CAPS.COMPARATORE_ADMIN_FILTERS_VIEW);
const scope = load(compare+"scope.ts", "compareScopeKey", {CAPS});
const persona = load(compare+"scope.ts", "resolveCompareTourPersona", {CAPS});
function user(group = "g1", overrides = {}) {
    return {token:"secret", details:{_id:"u1", ruolo:0, codici:{buyer:"B01"}, authz:{tenant:"T",activeGroupId:group,activeGroup:{name:"Dev"},version:"1"}, ...overrides}};
}
test("UI scope fails closed without bearer, active group, panel or operating mode", () => {
    assert.equal(scope(null, buyer), null);
    assert.equal(scope({...user(),token:undefined}, buyer), null);
    assert.equal(scope(user(null), buyer), null);
    assert.equal(scope(user(), has(CAPS.COMPARATORE_VIEW)), null);
    assert.equal(scope(user(), has(CAPS.COMPARATORE_BUYER_MODE)), null);
    assert.ok(scope(user(), buyer));
    assert.ok(scope(user(), admin));
});
test("group, identity, buyer code, capability and authz version segregate data", () => {
    const u=user(), key=scope(u,buyer);
    assert.notEqual(scope(user("g2"),buyer),key);
    assert.notEqual(scope(user("g1",{_id:"u2"}),buyer),key);
    assert.notEqual(scope(user("g1",{codici:{buyer:"B02"}}),buyer),key);
    assert.notEqual(scope(user(),admin),key);
    assert.notEqual(scope(user(),has(CAPS.COMPARATORE_VIEW,CAPS.COMPARATORE_BUYER_MODE,CAPS.COMPARATORE_COMMENTS_MODERATE)),key);
    assert.notEqual(scope(user("g1",{authz:{...u.details.authz,version:"2"}}),buyer),key);
    assert.equal(scope(user("g1",{ruolo:7,authz:{...u.details.authz,activeGroup:{name:"Another name"}}}),buyer),key);
    assert.ok(!key.includes("secret"));
});
test("tour labels derive from existing capabilities; own-buyer mode has precedence", () => {
    assert.equal(persona(buyer),"Buyer");
    assert.equal(persona(admin),"Admin");
    assert.equal(persona(has(CAPS.COMPARATORE_VIEW,CAPS.COMPARATORE_BUYER_MODE,CAPS.COMPARATORE_ADMIN_FILTERS_VIEW)),"Buyer");
    assert.equal(persona(has(CAPS.COMPARATORE_ADMIN_FILTERS_VIEW)),"Tester");
});
function requestFixture() {
    let token="A", resolve, reject;
    const calls=[], updates=[], followups=[];
    const controller=new AbortController(), ref={current:controller};
    const captureCompareRead=load(fetchDir+"readLifetime.ts","captureCompareRead",{getAuthToken:()=>token});
    const deps={
        captureCompareRead,
        FetchData:(...args)=>{calls.push(args);return new Promise((ok,fail)=>{resolve=ok;reject=fail;});},
        RetriveSupplierFromCookies:()=>[{Name:"A"}],
        enqueueSnackbar:(...args)=>updates.push(["snackbar",...args]),
        console:{error:(...args)=>updates.push(["error",...args])},
    };
    const props={userContext:{details:{}},buyerTarget:"buyer-id",query:"disp=1",offset:{current:0},abortController:ref,
        setSearchDataContext:fn=>updates.push(["data",fn({dati:[]})]),
        setPanelMode:()=>updates.push(["panel"]),setImpTableStatus:()=>updates.push(["import"]),
        setErr:()=>updates.push(["err"]),ChangeLoadStatus:()=>updates.push(["loading"]),
        WarehouseRetriveData:arg=>followups.push(arg),CategoriesRetriveData:(...args)=>followups.push(args),
        setLastDateDist:()=>updates.push(["freshness"]),
    };
    return {deps,props,calls,updates,followups,ref,controller,token:t=>token=t,resolve:v=>resolve(v),reject:e=>reject(e)};
}
test("read lifetime rejects aborted, rotated bearer and replaced controller", () => {
    const f=requestFixture(), c=f.deps.captureCompareRead(f.ref);
    assert.equal(c.controller,f.controller);
    assert.equal(c.isCurrent(),true);
    f.ref.current=new AbortController();assert.equal(c.isCurrent(),false);
    const d=f.deps.captureCompareRead(f.ref);f.token("B");assert.equal(d.isCurrent(),false);
    const e=f.deps.captureCompareRead(f.ref);f.ref.current.abort();assert.equal(e.isCurrent(),false);
});
for (const [file,name,result] of [
    ["data.ts","DataRetrive",{data:[{id:1}]}],
    ["sendFilters.ts","SendFilters",{data:[{id:1}],dataLength:1}],
    ["warehouse.ts","WarehouseData",{warehouseToT:4,totalfound:1}],
    ["categories.ts","CategoriesData",[]],
]) {
    test(name+" ignores late response after group retirement or token rotation", async () => {
        for (const retire of [f=>f.ref.current.abort(),f=>f.token("B"),f=>{f.ref.current=new AbortController();}]) {
            const f=requestFixture(), invoke=load(fetchDir+file,name,f.deps);
            const pending=invoke(f.props);
            assert.equal(f.calls.length,1);
            retire(f);f.resolve(result);await pending;
            assert.deepEqual(f.updates,[]);assert.deepEqual(f.followups,[]);assert.equal(f.props.offset.current,0);
        }
    });
}
test("table keeps buyer in totals and a live request still completes", async () => {
    const f=requestFixture(), invoke=load(fetchDir+"data.ts","DataRetrive",f.deps);
    const pending=invoke(f.props);f.resolve({data:[{id:1}]});await pending;
    assert.equal(f.calls[0][2].byid,"buyer-id");
    assert.equal(f.followups[0].opt.buyerFilterValue,"buyer-id");
    assert.equal(f.props.offset.current,1);
    assert.ok(f.updates.some(r=>r[0]==="data"));
});
test("pagination forwards a canonical buyer ID and does not append stale rows", async () => {
    const f=requestFixture(), invoke=load(fetchDir+"InfiniteScrollAPI.ts","InfiniteScrollAPI",f.deps);
    const pending=invoke({...f.props,offset:2,params:"disp=1",setData:f.props.setSearchDataContext});
    assert.equal(f.calls[0][2].byid,"buyer-id");
    f.token("B");f.resolve({data:[{id:1}]});
    assert.equal(await pending,false);assert.deepEqual(f.updates,[]);
});
test("isolated provider, guarded tour and Compare-only pagination ownership wired", () => {
    const src=read(compare+"index.tsx");
    assert.match(src,/if \(!scope\) return null;/);
    assert.match(src,/<SearchDataProvider key=\{JSON\.stringify\(\[scope, sessionLifetime\.epoch\]\)\}>/);
    assert.match(src,/role: resolveCompareTourPersona\(hasCap\)/);
    assert.doesNotMatch(src,/details\?\.ruolo/);
    assert.match(src,/buyerTarget: buyerTarget\?\._id \?\? null/);
    assert.match(src,/if \(loaded && controller && abortController\.current === controller && !controller\.signal\.aborted\)/);
    assert.doesNotMatch(read(compare+"virtualziedTable/index.tsx"),/offset: offset/);
});
