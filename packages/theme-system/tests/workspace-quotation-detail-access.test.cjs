"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {stripTypeScriptTypes}=require("node:module");
const root=path.resolve(__dirname,"../../..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const base="apps/nex-legacy/src/";
const capsSource=stripTypeScriptTypes(read(base+"authz/caps.ts"),{mode:"transform"});
const CAPS=new Function(capsSource.replace(/\bexport\s+(?=(?:const|function)\b)/g,"")+"\nreturn CAPS;")();
const policy=stripTypeScriptTypes(read(base+"authz/policies/quotationDetailAccess.ts"),{mode:"transform"})
    .replace(/import\s+\{\s*CAPS\s*\}\s+from\s+["'][^"']+["'];?/,"")
    .replace(/\bexport\s+function\s+/g,"function ");
const {resolveQuotationDetailMode:mode,canBuyerOperateDetailRow:rowAccess,resolveQuotationProductActions:actions}=
    new Function("CAPS",policy+"\nreturn {resolveQuotationDetailMode,canBuyerOperateDetailRow,resolveQuotationProductActions};")(CAPS);
const state=(caps,role="Commerciale",group="group")=>({details:{ruolo:role,multiRuolo:["Admin"],authz:{activeGroupId:group,caps}}});
const A=CAPS.QUOTAZIONI_ADMIN_MODE,B=CAPS.QUOTAZIONI_BUYER_MODE,C=CAPS.QUOTAZIONI_AGENT_MODE;
const own={codice_buyer:"ATO",buyerWorkContext:{mode:"OWN",canOperate:true,assignedBuyerCode:"ATO"}};
const delegated={codice_buyer:"RAF",buyerWorkContext:{mode:"DELEGATED",canOperate:true,assignedBuyerCode:"RAF"}};
const denied={...own,buyerWorkContext:{mode:"READ_ONLY",canOperate:false,assignedBuyerCode:"ATO"}};
const view=(m,row,buyerCode="ATO",overrides={})=>actions({isBuyer:m==="BUYER",isAgent:m==="AGENT",isAdmin:m==="ADMIN",buyerCanOperate:rowAccess(m,row,buyerCode),locked:false,quotationState:"APERTA",productState:"ATTESA_VALUTAZIONE",...overrides});
test("active Buyer PEX overrides old Commerciale role; own row shows pricing actions",()=>{
    const m=mode(state([B])); assert.equal(m,"BUYER"); const r=view(m,own);
    assert.deepEqual(r,{showBuyerActions:true,showAgentActions:false,canWriteNote:true,modeLabel:"Buyer"});
});
test("active Agent PEX overrides old Buyer role; commercial response becomes available",()=>{
    const m=mode(state([C],"Buyer")); assert.equal(m,"AGENT");
    assert.deepEqual(view(m,own,"ATO",{productState:"ATTESA_APPROVAZIONE"}),{showBuyerActions:false,showAgentActions:true,canWriteNote:true,modeLabel:"Commerciale"});
});
test("mode precedence matches Orders; Admin retains both flows",()=>{
    assert.equal(mode(state([A,B,C])),"ADMIN"); assert.equal(mode(state([B,C])),"AGENT");
    const r=view(mode(state([A])),own); assert.equal(r.showBuyerActions,true);assert.equal(r.showAgentActions,true);assert.equal(r.modeLabel,"Admin / Dev");
});
test("missing context, manager only, panel only and legacy role never confer actions",()=>{
    for(const user of [null,state([],"Admin"),state([CAPS.QUOTAZIONI_MANAGER_BUYER]),state([CAPS.QUOTAZIONI_VIEW]),state([B],"Buyer",null)]){
        const m=mode(user);assert.equal(m,"NONE");
        assert.deepEqual(view(m,own),{showBuyerActions:false,showAgentActions:false,canWriteNote:false,modeLabel:"Sola lettura"});
    }
});
test("own and delegated row permitted; different buyer, explicit deny and stale assignment rejected",()=>{
    assert.equal(rowAccess("BUYER",own," ato "),true);
    assert.equal(rowAccess("BUYER",delegated,"ATO"),true);
    assert.equal(rowAccess("BUYER",denied,"ATO"),false);
    assert.equal(rowAccess("BUYER",{codice_buyer:"RAF"},"ATO"),false);
    assert.equal(rowAccess("BUYER",{...delegated,codice_buyer:"XYZ"},"ATO"),false);
    assert.equal(rowAccess("BUYER",{codice_buyer:null},"ATO"),false);
    assert.equal(rowAccess("BUYER",{codice_buyer:"ATO"},"ATO"),true);
    assert.equal(rowAccess("AGENT",delegated,"ATO"),false);
    assert.equal(view("BUYER",denied).canWriteNote,false);
});
test("existing state and lock boundaries still apply",()=>{
    for(const quotationState of ["BOZZA","OK","KO","VALIDAZIONE"]){
        assert.equal(view("BUYER",own,"ATO",{quotationState}).showBuyerActions,false);
        assert.equal(view("AGENT",own,"ATO",{quotationState}).showAgentActions,false);
    }
    for(const m of ["BUYER","AGENT","ADMIN"]){const r=view(m,own,"ATO",{locked:true});assert.equal(r.showBuyerActions,false);assert.equal(r.showAgentActions,false);assert.equal(r.canWriteNote,false);}
    assert.equal(view("BUYER",own,"ATO",{productState:"VALUTAZIONE_COMPLETATA"}).showBuyerActions,false);
    assert.equal(view("BUYER",own,"ATO",{productState:"CONTROPROPOSTA_RICHIESTA"}).showBuyerActions,true);
});
test("group rotation uses current PEX and cannot retain old role authorization",()=>{
    assert.equal(view(mode(state([B],"Admin","buyers")),own).showBuyerActions,true);
    assert.equal(view(mode(state([C],"Buyer","agents")),own).showBuyerActions,false);
    assert.equal(view(mode(state([],"Buyer","other")),own).showAgentActions,false);
});
const page=base+"layouts/quotazioni/pages/quotationDetails.tsx",panel=base+"layouts/quotazioni/sidePanel/productsDetails.tsx";
test("real detail page and panel wire mode, row scope, tutorial persona and state actions",()=>{
    const p=read(page),s=read(panel);
    assert.doesNotMatch(p,/details\?*\.ruolo|CheckRole\(|multiRuolo|productPanelUserState/);
    assert.match(p,/const actorMode = resolveQuotationDetailMode\(isAuthzReady \? userState : null\)/);
    assert.match(p,/const isBuyer = actorMode === "BUYER"/);
    assert.match(p,/const isAgent = actorMode === "AGENT"/);
    assert.match(p,/<ProductsDetails[\s\S]*?isBuyer=\{isBuyer\}[\s\S]*?isAgent=\{isAgent\}[\s\S]*?buyerCanOperate=\{buyerCanOperate\}/);
    assert.match(p,/isBuyerActor=\{isBuyer\}/);assert.match(p,/return <QuotationDetailsContext key=\{contextKey\}/);assert.match(p,/details\?\.authz\?\.activeGroupId, details\?\.authz\?\.caps/);assert.match(p,/role: tourPersona/);
    assert.match(s,/resolveQuotationProductActions\(\{/);
    assert.match(s,/\{modeLabel\}/);
    assert.match(s,/showBuyerActions && !hasActiveProposal/);
    assert.match(s,/showAgentActions &&\s*!\[[\s\S]*?"ATTESA_VALUTAZIONE"[\s\S]*?\]\.includes\(stato\)/);
});
test("historical presentation inverses preserve exact baseline and reject unrelated drift",()=>{
 const {undoQuotationDetailAccess}=require("./quotation-detail-access-contract.cjs");
 const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
 {const f='apps/nex-legacy/src/layouts/quotazioni/pages/quotationDetails.tsx',s=read(f);assert.equal(hash(undoQuotationDetailAccess(f,s)),"2067974526d50ff420478f8d95e92e1295edb2815c761d2362d8a4bdacdc217c");assert.notEqual(hash(undoQuotationDetailAccess(f,s+"\n// drift")),"2067974526d50ff420478f8d95e92e1295edb2815c761d2362d8a4bdacdc217c");}
 {const f='apps/nex-legacy/src/layouts/quotazioni/sidePanel/productsDetails.tsx',s=read(f);assert.equal(hash(undoQuotationDetailAccess(f,s)),"8091d4dfa2cce610ece2c3ea2b0c73aa0f93eba680edeab1b3db6e368e2cccfc");assert.notEqual(hash(undoQuotationDetailAccess(f,s+"\n// drift")),"8091d4dfa2cce610ece2c3ea2b0c73aa0f93eba680edeab1b3db6e368e2cccfc");}
});
