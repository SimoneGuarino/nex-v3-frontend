"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname,"../../../apps/nex-legacy/src");
const read = file => fs.readFileSync(path.join(root,file),"utf8").replace(/\r\n/g,"\n");
const src = read("layouts/dashboard/fetchData/CompareData.ts")
    .replace(/^import .*;$/gm,"").replace(/^export /gm,"")
    .replace(/import\.meta\.env\.VITE_API_USERS/g,'"https://test.invalid/"');
const code = stripTypeScriptTypes(src,{mode:"transform"});
const stats={highter:3,lower:2,exclution:1,totale:5};
function fixture() {
    let token="A", active=true, resolve, reject, jsonResolve;
    const ac=new AbortController(), calls=[], results=[], errors=[];
    const request=new Function("authenticatedFetch","getAuthToken",code+"\nreturn ProductsToEditAPI;")(
        (...args)=>{calls.push(args);return new Promise((ok,fail)=>{resolve=ok;reject=fail;});},()=>token);
    return {ac,calls,results,errors,rotate:()=>token="B",revoke:()=>active=false,
        start:()=>request({signal:ac.signal,isCurrent:()=>active,HandleComplete:r=>results.push(r),HandleError:e=>errors.push(e)}),
        respond:()=>resolve({json:async()=>stats}),reject:e=>reject(e),
        pendingJson:()=>resolve({json:()=>new Promise(ok=>jsonResolve=ok)}),
        finishJson:()=>jsonResolve(stats),badJson:()=>resolve({json:async()=>({totale:"5"})})};
}
test("authenticated GET keeps the current bearer and disables request cache",async()=>{
    const f=fixture(),p=f.start();f.respond();await p;
    const [url,init,options]=f.calls[0];
    assert.match(url,/dashboard\/JHbokWNPjS2Sr56fJDaI\?skip=0&disp=1&dfval=-0.1&dfcat=0$/);
    assert.equal(init.method,"GET");assert.equal(init.headers.Authorization,"Bearer A");
    assert.equal(init.cache,"no-store");assert.equal(init.signal,f.ac.signal);
    assert.equal(options.invalidateOnAuthFailure,false);
    assert.deepEqual(f.results,[stats]);assert.deepEqual(f.errors,[]);
});
for(const [name,retire] of [["token change",f=>f.rotate()],["revocation",f=>f.revoke()],["abort",f=>f.ac.abort()]]) {
    test("late response and late error suppressed after "+name,async()=>{
        for(const reject of [false,true]) {
            const f=fixture(),p=f.start();retire(f);
            if(reject)f.reject(new Error("401"));else f.respond();
            await p;assert.deepEqual(f.results,[]);assert.deepEqual(f.errors,[]);
        }
    });
    test("late JSON suppressed after "+name,async()=>{
        const f=fixture(),p=f.start();f.pendingJson();await Promise.resolve();
        retire(f);f.finishJson();await p;
        assert.deepEqual(f.results,[]);assert.deepEqual(f.errors,[]);
    });
}
test("invalid response or current denial cannot populate KPI",async()=>{
    for(const settle of [f=>f.badJson(),f=>f.reject(new Error("403"))]) {
        const f=fixture(),p=f.start();settle(f);await p;
        assert.deepEqual(f.results,[]);assert.equal(f.errors.length,1);
    }
});
test("dashboard gates Compare alone, and does not erase its saved placement",()=>{
    const s=read("layouts/dashboard/index.tsx");
    assert.match(s,/compareAllowed = compareScopeKey\(userContext, hasCap\) !== null/);
    assert.match(s,/def.id === "compare" \? compareAllowed : canUseWidget\(def, currentRole\)/);
    assert.doesNotMatch(s,/id: "compare"[^\n]*roles:/);
    assert.match(s,/id: "fidi-status"[^\n]*roles: \[0, 1\]/);
    assert.match(s,/id: "order-fb"[^\n]*roles: \[0, 1, 3\]/);
    assert.match(s,/if \(wid === "compare"\) continue/);
    assert.match(s,/savedWidgetId === "compare" && !compareAllowed \? null/);
    assert.match(s,/WIDGETS.filter\(canUseDashboardWidget\)/);
    assert.match(s,/selectedToPlace === "compare" && !compareAllowed/);
    assert.match(s,/selectedToMove.wid === "compare" && !compareAllowed/);
});
test("widget itself gates access, keys transient state and clears failed refresh",()=>{
    const s=read("layouts/dashboard/widgets/CompareStatsWidget.tsx");
    assert.match(s,/if \(!scope\) return null/);
    assert.match(s,/key: JSON.stringify\(\[scope, sessionLifetime.epoch\]\)/);
    assert.match(s,/if \(acRef.current\) return/);
    assert.match(s,/acRef.current\?\.abort\(\)/);
    assert.match(s,/HandleError: msg => \{[\s\S]*?setData\(null\)/);
    assert.match(s,/url.searchParams.delete\("widget"\)/);
    assert.match(s,/url.searchParams.delete\("byid"\)/);
});
