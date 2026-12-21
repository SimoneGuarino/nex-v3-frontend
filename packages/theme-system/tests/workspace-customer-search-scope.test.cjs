"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../../..","apps/nex-legacy/src/layouts/clienti");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("group identity keys the full Clienti state boundary, not just the select",()=>{
 const s=read("index.tsx");
 assert.match(s,/scopeKey = JSON.stringify\(\[authz\?\.tenant, details\?\._id \?\? details\?\.id, authz\?\.activeGroupId, authz\?\.version\]\)/);
 assert.match(s,/<ScopedCustomersSituation key=\{scopeKey\}/);
 assert.ok(s.indexOf("const ScopedCustomersSituation:")<s.indexOf("const [customerOptions, setCustomerOptions]"));
 assert.match(s,/clientFilterCodes: \[\]/);assert.match(s,/const \[searchParams, setSearchParams\]/);
});
test("only Anagrafica opts into the external-aware lookup; company is explicit",()=>{
 const s=read("components/TopBar.tsx"),m=read("components/FiltersMenu.tsx");
 assert.match(s,/view === "anagrafica" \? "customers_panel_anagrafica" : "customers_panel"/);
 assert.match(m,/if \(searchContext === "customers_panel_anagrafica"\) params.set\("cmp", String\(companySelected\)\)/);
 assert.match(s,/patchCommon\(\{ companySelected: nextCompany, clientFilterCodes: \[\] \}\)/);
});
test("debounced searches close over their request, abort on unmount and ignore late results and errors",()=>{
 const m=read("components/FiltersMenu.tsx"),f=read("fetchData/V2/serchCustomers.ts");
 assert.match(m,/if \(!open \|\| q.length < 2\) return/);
 assert.match(m,/if \(controller.signal.aborted \|\| !items\) return/);
 assert.match(m,/clearTimeout\(timer\);\s*controller.abort\(\)/);
 assert.match(m,/if \(!controller.signal.aborted\) setCustomerLoading\(false\)/);
 assert.match(m,/setCustomerOptions\(\[\.\.\.clientFilterCodes\]\)/);
 assert.match(f,/!abortController.signal.aborted && e\?\.name !== "AbortError"/);
});
