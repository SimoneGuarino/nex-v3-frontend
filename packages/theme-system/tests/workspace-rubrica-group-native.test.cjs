"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..","apps/nex-legacy/src");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const strip=require("node:module").stripTypeScriptTypes || (s=>require("typescript").transpileModule(s,{compilerOptions:{target:7}}).outputText);
const load=(file,names,ctx={})=>vm.runInNewContext(strip(read(file).replace(/^import .*;$/gm,"").replace(/export /g,"").replace(/import\.meta\.env\.VITE_API_REGISTRY/g,'""'))+"\n("+names+")",ctx);
const base="layouts/rubrica/";
const {rubricaHistoryScope:history,rubricaScopeKey:key}=load(base+"scope.ts","{rubricaHistoryScope,rubricaScopeKey}");
const {buildRubricaTourSteps:steps,buildRubricaTourActions:actions}=load(base+"tour.ts","{buildRubricaTourSteps,buildRubricaTourActions}");
test("history is stable, cookie-safe and isolated by tenant, account and group",()=>{
 const a=history("tenant.test","account","group");
 assert.match(a,/^[0-9a-f_]+$/);
 assert.notEqual(a,history("tenant.test","account","other"));
 assert.notEqual(a,history("tenant.test","another","group"));
 assert.notEqual(a,history("other","account","group"));
 assert.equal(history("tenant","account",null),undefined);
 assert.notEqual(history("a_b","c","d"),history("a","b_c","d"));
});
test("scope remounts on group, version and capabilities but not cap ordering",()=>{
 const k=key("t","u","g","1",["a","b"]);
 assert.equal(k,key("t","u","g","1",["b","a"]));
 assert.notEqual(k,key("t","u","other","1",["a","b"]));
 assert.notEqual(k,key("t","u","g","2",["a","b"]));
 assert.notEqual(k,key("t","u","g","1",["a"]));
});
test("tour respects edit capability and real search targets",()=>{
 for(const permitted of [false,true]){
  const list=steps(permitted);
  assert.equal(list.some(x=>x.title==="Modifica contatto"),permitted);
  assert.ok(list.every(x=>!x.roles&&!x.perRoleText));
  assert.ok(list.filter(x=>x.selector.includes("rubrica-")||x.selector.includes("search-panel")).every(x=>!x.blockNextUntilAdvance));
  let open,tab;const plan=actions(list,{changeTab:t=>tab=t,setSearchOpen:v=>open=v});
  list.forEach((s,i)=>{plan[i]();assert.equal(open,s.selector.includes("search-panel"));});
  assert.equal(tab,"microsettori");
 }
});
for(const name of ["Rubrica","PaymentMethods","Microsettori","CondGaranzia"]){
 test(name+" ignores late response after abort and settles current errors",async()=>{
  let resolve,reject;const callbacks=[];
  const fetch=()=>new Promise((res,rej)=>{resolve=res;reject=rej;});
  const api=load(base+"fetchdatas/get"+name+"Data.ts","Load"+name+"API",{FetchData:fetch,URLSearchParams,console:{error(){}}});
  const options=controller=>({abortLike:controller,onComplete:d=>callbacks.push(d)});
  const first=new AbortController();let pending=api(options(first)); first.abort();resolve({items:[1]});await pending;assert.equal(callbacks.length,0);
  const aborted=new AbortController();pending=api(options(aborted));aborted.abort();reject(new Error("failure"));await pending;assert.equal(callbacks.length,0);
  pending=api(options(new AbortController()));reject(new Error("failure"));await pending;assert.deepEqual(callbacks,[null]);
  pending=api(options(new AbortController()));const value={items:[2]};resolve(value);await pending;assert.equal(callbacks[1],value);
 });
}
test("runtime connects scoped UI, cancellation and capability guarded editor",()=>{
 const index=read(base+"index.tsx"),dialog=read(base+"components/RubricaEditDialog.tsx"),top=read(base+"components/TopBar.tsx");
 assert.match(index,/<ScopedRubrica key=\{scopeKey\}/);
 assert.match(index,/previousScope.current !== scopeKey && activeRubricaTour.current/);
 assert.doesNotMatch(index,/details\?\.ruolo|searchAbortRef/);
 assert.match(index,/clearTimeout\(timer\);\s*controller.abort\(\)/);
 assert.match(top,/data-tour="rubrica-welcome"/);
 assert.match(top,/dataTour="rubrica-tabella"/);
 assert.match(dialog,/saveAbortRef.current\?\.abort\(\)/);
 assert.match(dialog,/}, controller\);\s*if \(controller.signal.aborted\) return;/);
 assert.match(read(base+"views/RubricaView.tsx"),/hasCap\(CAPS.RUBRICA_EDIT\)/);
 for(const name of ["Rubrica","PaymentMethods","Microsettori","CondGaranzia"]){
 const view=read(base+"views/"+name+"View.tsx"),search=read(base+"components/advancedSearch/"+name+"Search.tsx");
 assert.doesNotMatch(view,/abortLike: abortRef/);
 assert.match(search,/enabled: Boolean\(cookieName\)/);
 }
});
