"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..","apps/nex-legacy/src");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const strip=require("node:module").stripTypeScriptTypes || (s=>require("typescript").transpileModule(s,{compilerOptions:{target:7}}).outputText);
const load=(file,names,ctx={})=>vm.runInNewContext(strip(read(file).replace(/^import .*;$/gm,"").replace(/export /g,""))+"\n("+names+")",ctx);
const CAPS=load("authz/caps.ts","CAPS");
const {canSelectCustomerAgents:can,scopeCustomerFilters:scope,hasCustomerShortcutRoute:route}=load("layouts/clienti/scope.ts","{canSelectCustomerAgents,scopeCustomerFilters,hasCustomerShortcutRoute}",{CAPS});
const {buildCustomerTourSteps:steps,buildCustomerTourActions:actions,isCustomerFilterTourStep:filter}=load("layouts/clienti/tour.ts","{buildCustomerTourSteps,buildCustomerTourActions,isCustomerFilterTourStep}");
test("agent filters follow the destination view capability",()=>{
 const caps=new Set([CAPS.LEGACY_CUSTOMERS_READ_ALL]); const has=c=>caps.has(c);
 assert.equal(can("anagrafica",has,true),true); assert.equal(can("backorders",has,true),false);
 assert.equal(can("fido",has,true),false); assert.equal(can("reportNoteClienti",has,true),false);
 assert.equal(can("anagrafica",has,false),false);
 const common={agentIds:["1"],agentCodes:["A"],piva:"123",companySelected:1};
 assert.equal(scope(common,true),common);
 const clean=scope(common,false);assert.equal(clean.agentIds.length,0); assert.equal(clean.agentCodes.length,0); assert.equal(clean.piva,"123");assert.equal(clean.companySelected,1);assert.equal(common.agentCodes.length,1);
});
test("shortcut uses only authorized reachable panel routes",()=>{
 const routes=[{nested:{elements:[{route:"/contabilita/fatturati",component:()=>null},{route:"/contabilita/preventivi"}]}}];
 assert.equal(route(routes,"/contabilita/fatturati"),true);assert.equal(route(routes,"/contabilita/preventivi"),false);assert.equal(route(routes,"/logistica/trackings"),false);assert.equal(route([],"/contabilita/fatturati"),false);
});
test("tour includes current tabs and optional agent filter; empty rows cannot lock advancement",()=>{
 for(const permitted of [false,true]){
 const list=steps(permitted);
 assert.equal(list.some(s=>s.selector.includes("clienti-topbar-filter-admin")),permitted);
 assert.ok(list.some(s=>s.selector.includes("clienti-topbar-reportNoteClienti")));
 assert.ok(list.every(s=>!s.roles && !s.perRoleText && !s.blockNextUntilAdvance));
 assert.ok(list.every(s=>!s.selector.includes("fatturati-topbar")&&!s.selector.includes("clienti-topbar-report-2")));
 const menu=list.find(s=>s.selector.includes("backorders-short-cut"));assert.ok(menu);assert.equal(menu.advanceOn,undefined);
 }
});
test("tour action mapping is selector driven for either scope",()=>{
 for(const allowed of [false,true]){
 const list=steps(allowed);let open=null,view=null,closed=0;
 const plan=actions(list,{showAnagrafica:()=>view="anagrafica",showBackorders:()=>view="backorders",setFiltersOpen:x=>open=x,closeCustomerMenu:()=>closed++});
 list.forEach((s,i)=>{plan[i]();assert.equal(open,filter(s.selector));if(filter(s.selector))assert.equal(view,"anagrafica");});
 assert.equal(closed,list.length);
 }
});
test("runtime connects scope cleanup, active tour selector and route guards",()=>{
 const index=read("layouts/clienti/index.tsx"),top=read("layouts/clienti/components/TopBar.tsx"),filters=read("layouts/clienti/components/FiltersMenu.tsx"),menu=read("layouts/clienti/components/useCustomerOptionsMenu.tsx");
 assert.doesNotMatch(index,/details\?\.ruolo|resetFiltersStep|closeFiltersStep/);
 assert.match(index,/previousScope.current !== scopeKey && activeCustomerTour.current/);
 assert.match(index,/scopeCustomerFilters\(common, canSelectAgentsForView\(nextView\)\)/);
 assert.match(index,/scopeCustomerFilters\(prevCommon, canSelectAgentsForView\(targetView\)\)/);
 assert.match(index,/steps,\s*actions,/);
 assert.match(filters,/isCustomerFilterTourStep\(activeStepSelector\)/);
 assert.match(top,/return \(\) => controller.abort\(\)/);
 assert.match(menu,/hasCustomerShortcutRoute\(navigation.routes, path\)/);
 for(const p of ["/logistica/trackings","/contabilita/fatturati","/contabilita/preventivi","/contabilita/acquisti_clienti"])assert.ok(menu.includes('if (canOpenRoute("'+p+'"))'));
 assert.match(menu,/if \(!canUseFullCustomerMenu\(customerPayload.accessContext\)\)/);
});
