"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..");
const folder="apps/nex-legacy/src/components/UI/panels/customersPanel/";
const read=file=>fs.readFileSync(path.join(root,folder,file),"utf8");
const strip=require("node:module").stripTypeScriptTypes || (source=>require("typescript").transpileModule(source,{compilerOptions:{target:7}}).outputText);
const model=read("customerProfile/summaryOverview.ts");
const {summaryPercentage,readProfileOverview}=vm.runInNewContext(strip(model.replace(/^import type .*;$/m,"").replace(/export /g,""))+"\n({summaryPercentage,readProfileOverview});",{DOMException});
const valid={overall:{percentage:0,status:"DA_PROFILARE"},internal:{applicable:true}};
test("Registry-authorized zero completion is distinct from missing or invalid values",async()=>{
    assert.equal(summaryPercentage(null),null);
    assert.equal(summaryPercentage(undefined),null);
    assert.equal(summaryPercentage("0"),null);
    assert.equal(summaryPercentage(NaN),null);
    assert.equal(summaryPercentage(0),0);
    assert.equal(summaryPercentage(45.6),46);
    assert.equal(summaryPercentage(120),100);
    const r=await readProfileOverview("057380",new AbortController(),async code=>{assert.equal(code,"057380");return valid;});
    assert.equal(r.status,"ready");assert.equal(r.summary,valid);
});
test("denied reads do not display profile data; transient failures retain a retry state",async()=>{
    for(const [status,expected] of [[401,"denied"],[403,"denied"],[503,"error"],[404,"error"]]){
        const r=await readProfileOverview("123",new AbortController(),async()=>{throw {status};});
        assert.equal(r.status,expected);assert.equal(r.summary,undefined);
    }
    assert.equal((await readProfileOverview("123",new AbortController(),async()=>({}))).status,"error");
});
test("aborted requests cannot publish stale customer completion",async()=>{
    const controller=new AbortController();
    const pending=readProfileOverview("123",controller,async()=>{controller.abort();return valid;});
    await assert.rejects(pending,{name:"AbortError"});
});
test("main panel uses modern Registry summary independently and retains tour-only legacy card",()=>{
    const main=read("index.tsx"),summary=read("components/CustomersPanelSummaryContent.tsx"),card=read("customerProfile/CustomerProfileSummaryCard.tsx");
    assert.match(main,/showLegacyProfile=\{Boolean\(tourMockPayload\)\}/);
    assert.match(main,/profileSummaryCard=\{!tourMockPayload/);
    assert.match(main,/detailsOpen=\{secondaryOpen && activeSection === "profilazione"\}/);
    assert.match(main,/<ScopedCustomersPanel key=\{identity\}/);
    assert.match(summary,/: profileSummaryCard,/);
    assert.doesNotMatch(main,/<SectionActionButton onClick=\{\(\) => openDetails\("profilazione"\)\}>Profilazione clienti/);
    assert.match(card,/readProfileOverview\(customerCode, controller, getCustomerProfileSummary\)/);
    assert.match(card,/return \(\) => controller.abort\(\)/);
    assert.match(card,/\[customerCode, detailsOpen, revision\]/);
    assert.match(card,/overview.status === "denied"\) return null/);
    assert.match(card,/<ProfilazioneNex mode="summary"/);
    assert.match(card,/summary=\{overview.summary\}/);
    assert.match(card,/onClick=\{onOpen\}>Apri profilazione/);
});
