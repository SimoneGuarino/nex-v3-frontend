"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..","apps/nex-legacy/src");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const strip=require("node:module").stripTypeScriptTypes || (s=>require("typescript").transpileModule(s,{compilerOptions:{target:7}}).outputText);
const caps=vm.runInNewContext(strip(read("authz/caps.ts").replace(/export /g,""))+"\nCAPS");
const {resolveCustomerNotesPermissions:resolve,canCreateCustomerNoteType:create,canMutateCustomerNoteType:mutate,resolveCreateNoteType:pick}=vm.runInNewContext(strip(read("authz/policies/customerNotes.ts").replace(/^import .*;$/m,"").replace(/export /g,""))+"\n({resolveCustomerNotesPermissions,canCreateCustomerNoteType,canMutateCustomerNoteType,resolveCreateNoteType})",{CAPS:caps});
const panel="ui.panel.clienti.view", commercial="customers.notes.commercial.write", admin="customers.notes.administrative.write", moderator="notes.moderate";
const permissions=(list,ready=true)=>resolve(c=>list.includes(c),ready);
test("no write without capability or ready context",()=>{
 for(const p of [permissions([panel]),permissions([commercial]),permissions([panel,moderator],false)]){
 assert.equal(p.canCreate,false);assert.equal(mutate(p,"GENE"),false);assert.equal(pick(p,""),null);
 }
});
test("commercial and administrative types match backend; unknown denied",()=>{
 const c=permissions([panel,commercial]),a=permissions([panel,admin]);
 for(const type of ["AUTO","GENE","CASH","SILE","TELE","PROM","PROF","VISI"]){assert.equal(create(c,type),true);assert.equal(mutate(a,type),false);}
 assert.equal(create(c,"AMMI"),false);assert.equal(create(a,"AMMI"),true);assert.equal(pick(a,""),null);assert.equal(pick(c,""),"GENE");
 assert.equal(mutate(c,"UNKNOWN"),false);assert.equal(mutate(a,"UNKNOWN"),false);
});
test("moderator and dual writer have distinct legacy moderation authority",()=>{
 const dual=permissions([panel,commercial,admin]),m=permissions([panel,moderator]);
 assert.equal(create(dual,"AMMI"),true); assert.equal(mutate(dual,"UNKNOWN"),false);
 assert.equal(create(m,"GENE"),true);assert.equal(create(m,"AMMI"),true);assert.equal(create(m,"UNKNOWN"),false);assert.equal(mutate(m,"UNKNOWN"),true);
});
const folder="components/UI/panels/customerNotes/";
test("ownership uses canonical account ID, not name or username",()=>{
 const util=read(folder+"utils.ts");
 const {buildRequesterIdentityKeys:keys,isEntryOwnedByRequester:owns}=vm.runInNewContext(strip(util.replace(/^import type .*;$/m,"").replace(/export /g,""))+"\n({buildRequesterIdentityKeys,isEntryOwnedByRequester})");
 const id="a".repeat(24);const owner=keys({details:{_id:id,username:"shared",nome:"shared"}});
 assert.equal(owns({UserId:id},owner),true);assert.equal(owns({UserId:"shared"},owner),false);
 assert.equal(keys({details:{username:"shared"}}).size,0);
});
test("UI and mutations consume capability policy; group changes remount notes state",()=>{
 const hook=read(folder+"hooks/useCustomerNotesManager.ts"),manager=read(folder+"CustomerNotesManager.tsx");
 assert.doesNotMatch(hook,/isDevRole|isAdminRole|isAdministrativeRole|details\?\.ruolo/);
 assert.match(hook,/resolveCustomerNotesPermissions\(hasCap, isReady\)/);
 assert.match(hook,/!canDeleteNoteRow\(row\)/);assert.match(hook,/!canDeleteHistoryEntry\(discussion.history/);
 assert.match(hook,/!canEditDiscussion/);assert.match(hook,/context: "customers_panel"/);
 assert.match(manager,/authz\?\.activeGroupId, authz\?\.version/);
 assert.match(manager,/<ScopedCustomerNotesManager key=\{scopeKey\}/);
 assert.match(read(folder+"components/CustomerNotesHeader.tsx"),/canCreateNote &&/);
 assert.match(read(folder+"components/dialogs/CustomerNotesCreateDialog.tsx"),/disabled=\{!canSaveNoteType/);
 assert.match(hook,/return \(\) => abortController.abort\(\)/);
});
