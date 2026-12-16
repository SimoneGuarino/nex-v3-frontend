const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"../../..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const authFile="packages/shared-platform/src/auth.ts";
const legacyFile="apps/nex-legacy/src/classes/log-out.tsx";
function compile(source){
    try {
        const ts=require("typescript");
        return ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
    } catch(e) {
        if(e.code!=="MODULE_NOT_FOUND")throw e;
        const strip=require("node:module").stripTypeScriptTypes;
        if(!strip)throw e;
        let js=strip(source,{mode:"transform"});
        js=js.replace(/import Cookies from "js-cookie";/g,'const Cookies=require("js-cookie").default;')
            .replace(/import\s*\{([\s\S]*?)\}\s*from "\.\/session";/g,'const {$1}=require("./session");');
        const names=[];
        js=js.replace(/^export (async function|function) (\w+)/gm,(_,kind,name)=>{names.push(name);return kind+" "+name;});
        return js+"\n"+names.map(n=>"exports."+n+"="+n+";").join("\n");
    }
}
const makeAuthz=(id,key,caps,resources=[])=>({
    tenant:"Focelda",appId:"legacy",activeGroupId:id,activeGroupKey:key,actorTeamKey:key,
    version:"canonical:"+id,groupContexts:[{_id:id,key,isActive:true}],groups:[{_id:id,key}],
    groupIds:[id],directGroupIds:[id],grants:caps.map(permission=>({permission})),denied:[],caps,resources
});
const oldAuthz=makeAuthz("a","admin",["admin.cap"],[{key:"old"}]);
const freshAuthz=makeAuthz("b","buyer",["buyer.cap"],[{key:"new"}]);
const makeDetails=authz=>({_id:"user",nome:"Example",authz});
function fixture(options={}){
    let snapshot={token:"old",details:makeDetails(oldAuthz),issuedAt:1},storedToken="old";
    const calls=[],writes=[],invalidations=[];
    const session={
        readToken:()=>storedToken,readSharedSessionSnapshot:()=>snapshot,readRememberMePreference:()=>true,
        persistSessionSnapshot:(next,opts)=>{writes.push({next,opts});snapshot=next;storedToken=next.token;},
        invalidateSharedSession:detail=>{invalidations.push(detail);snapshot=null;storedToken=null;},
    };
    const encode=new TextEncoder(),decode=new TextDecoder();
    const [aes,vi]=["aes","vi"].map(JSON.stringify);
    const cookies={get:key=>options.noCookies?undefined:key==="aes"?aes:vi};
    const window={crypto:{subtle:{importKey:async()=>({}),decrypt:async(_,__,data)=>data}}};
    const hex=v=>Array.from(encode.encode(JSON.stringify(v)),n=>n.toString(16).padStart(2,"0")).join("");
    const fetch=async(url,init)=>{
        calls.push({url,token:init.headers.Authorization});
        if(url.includes("812has")){
            const details=options.details??makeDetails({...freshAuthz,caps:undefined,resources:undefined,grants:undefined,denied:undefined});
            return {ok:true,json:async()=>({dt:hex(details)})};
        }
        if(options.wait)await options.wait;
        if(options.fail)throw Error("network");
        return {ok:true,json:async()=>options.response??freshAuthz};
    };
    const exports={};
    const requireMock=n=>n==="js-cookie"?{__esModule:true,default:cookies}:n==="./session"?session:(()=>{throw Error(n)})();
    new Function("exports","require","window","fetch","TextEncoder","TextDecoder",compile(read(authFile)))(exports,requireMock,window,fetch,TextEncoder,TextDecoder);
    return {api:exports,calls,writes,invalidations,get snapshot(){return snapshot;},
        replace(next){snapshot=next;storedToken=next?.token??null;}};
}
const request={apiEndpoint:"https://local.invalid/auth/",previousToken:"old",newToken:"new",expectedGroupId:"b"};
test("group rotation atomically publishes canonical new-token details and navigation (including actions)",async()=>{
    let release;const wait=new Promise(r=>release=r);
    const f=fixture({wait});const pending=f.api.completeSharedGroupSwitch(request);
    await new Promise(r=>setImmediate(r));
    assert.equal(f.writes.length,0);assert.equal(f.snapshot.token,"old");
    release();const next=await pending;
    assert.equal(f.writes.length,1);assert.equal(next.token,"new");
    assert.deepEqual(next.details.authz.caps,["buyer.cap"]);
    assert.deepEqual(next.details.authz.resources,[{key:"new"}]);
    assert.deepEqual(next.details.authz.grants,[{permission:"buyer.cap"}]);
    assert.equal(next.details.authz.version,"canonical:b");assert.equal(next.details.authz.activeGroupId,"b");
    assert.ok(f.calls.every(c=>c.token==="Bearer new"));assert.match(f.calls[1].url,/includeActions=true/);
    assert.equal(f.writes[0].opts.rememberMe,true);
});
test("empty but valid entitlements replaces old navigation without fallback",async()=>{
    const f=fixture({response:makeAuthz("b","buyer",[],[])});
    const next=await f.api.completeSharedGroupSwitch(request);
    assert.deepEqual(next.details.authz.resources,[]);assert.deepEqual(next.details.authz.caps,[]);
});
for(const [label,opts] of [
    ["network failure",{fail:true}],["missing crypto",{noCookies:true}],
    ["wrong identity",{details:{...makeDetails(freshAuthz),_id:"other"}}],
    ["wrong details group",{details:makeDetails(oldAuthz)}],
    ["wrong entitlements group",{response:oldAuthz}],
    ["wrong tenant",{response:{...freshAuthz,tenant:"Other"}}],
    ["wrong group key",{response:{...freshAuthz,actorTeamKey:"admin"}}],
    ["missing resources",{response:{...freshAuthz,resources:undefined}}],
    ["missing grants",{response:{...freshAuthz,grants:undefined}}],
])test("fails closed after rotation: "+label,async()=>{
    const f=fixture(opts);await assert.rejects(f.api.completeSharedGroupSwitch(request));
    assert.equal(f.writes.length,0);assert.equal(f.invalidations.length,1);assert.equal(f.snapshot,null);
});
for(const [label,next] of [["logout",null],["new login",{token:"third",details:makeDetails(oldAuthz),issuedAt:3}]]){
    test("late completion does not overwrite "+label,async()=>{
        let release;const f=fixture({wait:new Promise(r=>release=r)});const pending=f.api.completeSharedGroupSwitch(request);
        await new Promise(r=>setImmediate(r));f.replace(next);release();
        await assert.rejects(pending);assert.equal(f.writes.length,0);assert.equal(f.invalidations.length,0);assert.equal(f.snapshot,next);
    });
}
test("stale startup hydration cannot overwrite or invalidate a completed switch",async()=>{
    let release;const f=fixture({wait:new Promise(r=>release=r)});
    const pending=f.api.ensureHydratedSharedSession({apiEndpoint:request.apiEndpoint,force:true});
    await new Promise(r=>setImmediate(r));const current={token:"third",details:makeDetails(freshAuthz),issuedAt:3};
    f.replace(current);release();assert.equal(await pending,current);assert.equal(f.writes.length,0);assert.equal(f.invalidations.length,0);
});
test("old startup hydration error cannot invalidate a newer session",async()=>{
    let release;const f=fixture({fail:true,wait:new Promise(r=>release=r)});
    const pending=f.api.ensureHydratedSharedSession({apiEndpoint:request.apiEndpoint,force:true});
    await new Promise(r=>setImmediate(r));const current={token:"third",details:makeDetails(freshAuthz),issuedAt:3};
    f.replace(current);release();assert.equal(await pending,current);assert.equal(f.invalidations.length,0);
});
test("Legacy group switch awaits shared hydration, serializes switches and never copies old authority or reloads",()=>{
    const s=read(legacyFile);
    assert.match(s,/async function HandleComplete/);assert.match(s,/await completeSharedGroupSwitch\(/);
    assert.match(s,/expectedGroupId: groupId/);assert.match(s,/groupSwitchInFlight = true/);
    assert.match(s,/\.finally\(\(\) =>/);assert.match(s,/groupSwitchInFlight = false/);
    assert.doesNotMatch(s,/persistSessionSnapshot|window\.location\.reload|version:.*group:/);
    assert.ok(s.indexOf("await completeSharedGroupSwitch")<s.indexOf("Team aggiornato"));
});
