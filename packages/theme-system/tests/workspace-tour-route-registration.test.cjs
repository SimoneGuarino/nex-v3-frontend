"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../..");
const read = p => fs.readFileSync(path.join(root,p),"utf8").replace(/\r\n/g,"\n");
const hook = read("apps/nex-legacy/src/tour/useSectionTour.tsx");
function load(source, fn, globals) {
    const body = source.replace(/^import .*;\s*$/gm, "").replace(/^export function /gm,"function ");
    return vm.runInNewContext(stripTypeScriptTypes(body,{mode:"transform"})+"\n"+fn,globals);
}
function harness({pathname="/commerciale/quotazioni",role="Buyer",steps=[{title:"Test"}], caps=[]}={}) {
    const calls=[], cleanups=[];
    const window={location:{pathname:"/legacy"+pathname}};
    const useSectionTour=load(hook,"useSectionTour",{
        window,
        useLocation:()=>({pathname}),
        useMemo:callback=>callback(),
        useEffect:callback=>callback(),
        useLayoutEffect:callback=>cleanups.push(callback()),
        useTour:()=>({reset:(...args)=>calls.push(["reset",...args]),open:cfg=>calls.push(["open",cfg]),isOpen:false,index:0}),
        useAuthz:()=>({hasCap:cap=>caps.includes(cap)}),
        getStepsFor:()=>steps
    });
    useSectionTour({id:"q",version:"2",user:{id:"u",role},keys:"quotazioni"});
    return {window,calls,cleanup:()=>cleanups.forEach(fn=>fn?.())};
}
test("registered route uses same router-relative path as navbar under /legacy",()=>{
    const h=harness();
    assert.equal(h.window.__fdCurrentTourPath,"/commerciale/quotazioni");
    assert.notEqual(h.window.__fdCurrentTourPath,h.window.location.pathname);
    h.window.__fdCurrentTourRestart();
    assert.equal(h.calls[1][1].user.role,"Buyer");
    assert.equal(h.calls[1][1].steps.length,1);
});
test("commercial workflow is registered with its current persona",()=>{
    const h=harness({role:"Commerciale"});
    h.window.__fdCurrentTourRestart();
    assert.equal(h.calls[1][1].user.role,"Commerciale");
});
test("an unmounted section clears its registration, but cannot clear a newer owner",()=>{
    const a=harness();
    a.cleanup();
    assert.equal(a.window.__fdCurrentTourRestart,undefined);
    assert.equal(a.window.__fdCurrentTourPath,undefined);
    const b=harness();
    const newer=()=>{};
    b.window.__fdCurrentTourRestart=newer;
    b.window.__fdCurrentTourPath="/new";
    b.cleanup();
    assert.equal(b.window.__fdCurrentTourRestart,newer);
    assert.equal(b.window.__fdCurrentTourPath,"/new");
});
test("no eligible steps means no restart registration",()=>{
    const a=harness({steps:[{title:"Restricted",requiredCap:"missing"}]});
    assert.equal(a.window.__fdCurrentTourRestart,undefined);
    assert.equal(a.window.__fdCurrentTourPath,undefined);
    const b=harness({steps:[{title:"Allowed",requiredCap:"present"}],caps:["present"]});
    assert.equal(typeof b.window.__fdCurrentTourRestart,"function");
});
test("navbar and shell mount agree with the hook's path coordinate system",()=>{
    assert.match(read("apps/nex-legacy/src/spa.tsx"), /<LegacyRoot basename="\/legacy"/);
    const navbar=read("apps/nex-legacy/src/examples/Navbars/index.tsx");
    assert.match(navbar,/const location = useLocation\(\)/);
    assert.match(navbar,/__fdCurrentTourPath === location\.pathname/);
    assert.match(hook,/const \{ pathname \} = useLocation\(\)/);
    assert.doesNotMatch(hook,/__fdCurrentTourPath = window\.location\.pathname/);
});
test("quotation tutorial personas are resolved solely from existing mode PEX",()=>{
    const capsSource=read("apps/nex-legacy/src/authz/caps.ts");
    const CAPS=Object.fromEntries([...capsSource.matchAll(/(QUOTAZIONI_(?:ADMIN|AGENT|BUYER)_MODE):\s*"([^"]+)"/g)].map(m=>[m[1],m[2]]));
    assert.equal(Object.keys(CAPS).length,3);
    const resolve=load(read("apps/nex-legacy/src/layouts/quotazioni/tour/viewerPersona.ts"),"resolveQuotationTourPersona",{CAPS});
    for (const [mode,persona] of [["BUYER","Buyer"],["AGENT","Commerciale"],["ADMIN","Admin"]]) {
        assert.equal(resolve(cap=>cap===CAPS["QUOTAZIONI_"+mode+"_MODE"]),persona);
    }
    assert.equal(resolve(()=>false),"Tester");
    assert.equal(resolve(()=>true),"Admin");
});
