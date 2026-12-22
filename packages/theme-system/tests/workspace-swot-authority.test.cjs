"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {stripTypeScriptTypes}=require("node:module");
const root=path.resolve(__dirname,"../../../apps/nex-legacy/src");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const load=(file,names,deps)=>new Function(...Object.keys(deps),stripTypeScriptTypes(read(file).replace(/^import .*;$/gm,"").replace(/^export /gm,""),{mode:"transform"})+"\nreturn {"+names+"}")(...Object.values(deps));
const CAPS=Object.fromEntries([...read("authz/caps.ts").matchAll(/(SWOT_\w+):\s*"([^"]+)"/g)].map(m=>[m[1],m[2]]));
const {resolveSwotPolicy,swotScopeKey}=load("layouts/swot/scope.ts","resolveSwotPolicy,swotScopeKey",{CAPS});
const has=(...caps)=>cap=>caps.includes(cap), view=CAPS.SWOT_PURCHASES_VIEW, manage=CAPS.SWOT_MANAGE;
function user(group="g1",caps=[view],token="t1"){return {token,details:{_id:"u1",ruolo:0,authz:{tenant:"Focelda",activeGroupId:group,version:"1",caps}}}}
test("canonical panel only; management needs panel",()=>{
    assert.deepEqual(resolveSwotPolicy(has(manage)),{canRead:false,canManage:false});
    assert.deepEqual(resolveSwotPolicy(has("ui.panel.swot.view",manage)),{canRead:false,canManage:false});
    assert.deepEqual(resolveSwotPolicy(has(CAPS.SWOT_PURCHASES_VIEW)),{canRead:true,canManage:false});
    assert.deepEqual(resolveSwotPolicy(has(view,manage)),{canRead:true,canManage:true});
});
test("scope resets for group, permission and version changes, not legacy role",()=>{
    const u=user(), key=swotScopeKey(u,has(view));
    assert.ok(key);assert.notEqual(swotScopeKey(user("g2"),has(view)),key);
    assert.notEqual(swotScopeKey(u,has(view,manage)),key);
    u.details.ruolo=100;assert.equal(swotScopeKey(u,has(view)),key);
    assert.equal(swotScopeKey(user(null),has(view)),null);
});
function fixture(fetcher){
    let current=user(), downloads=[];
    const scope=swotScopeKey(current,has(view));
    const {downloadSwotFile}=load("layouts/swot/fetchData/download.ts","downloadSwotFile",{
        authenticatedFetch:fetcher,readSharedSessionSnapshot:()=>current,getAuthToken:()=>current.token,swotScopeKey,
        downloadFile:async (...args)=>downloads.push(args)
    });
    return {scope,downloads,downloadSwotFile,switch:()=>current=user("g2")};
}
test("binary transport pins bearer, no-store, correct format and saves blob",async()=>{
    let sent;
    const f=fixture(async (...args)=>{sent=args;return new Response("a;b",{headers:{"content-type":"text/csv"}})});
    await f.downloadSwotFile("https://example.invalid/export?format=csv","report.csv","t1",f.scope,new AbortController(),"POST","text/csv");
    assert.equal(sent[1].headers.Authorization,"Bearer t1");assert.equal(sent[1].cache,"no-store");
    assert.equal(sent[2].invalidateOnAuthFailure,false);
    assert.equal(await f.downloads[0][0].text(),"a;b");
});
test("response after group switch never downloaded",async()=>{
    let f=fixture(async ()=>{f.switch();return new Response("a;b")});
    await assert.rejects(f.downloadSwotFile("x","a","t1",f.scope,new AbortController()),{name:"AbortError"});
    assert.equal(f.downloads.length,0);
});
test("UI switches management by capability and protected download",()=>{
    const index=read("layouts/swot/index.tsx"), overview=read("layouts/swot/components/overview.tsx"), top=read("layouts/swot/components/topBar.tsx");
    assert.doesNotMatch(index+overview+top,/CheckAdminPermissions|CheckAdminDev|roleRef/);
    assert.match(index,/if \(canManage\) GetUsersAPI/);
    assert.match(index,/key=\{JSON.stringify\(\[scope, lifetime.epoch\]\)\}/);
    assert.match(overview,/\{canManage && <FDIconButton/);
    assert.match(overview,/disabledDrag=\{!canManage/);
    assert.match(overview,/downloadSwotFile\(/);
});
