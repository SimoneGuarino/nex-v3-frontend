"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const customer="apps/nex-legacy/src/components/UI/panels/";
const marker="nex-workspace-customer-chromatic";
const selector="."+marker+" :is(.shadow, .shadow-xs, .shadow-sm, .shadow-md, .shadow-lg, .shadow-xl, .shadow-2xl)";
function load(name) {
    const source=read("packages/theme-system/src/"+name);
    let code;
    let ts;
    try { ts=require("typescript"); } catch (e) { if(e.code!=="MODULE_NOT_FOUND") throw e; }
    if(ts) {
        const out=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
        assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
        code=out.outputText;
    } else {
        const strip=require("node:module").stripTypeScriptTypes;
        assert.equal(typeof strip,"function","TypeScript dependency required");
        code=strip(source.replace(/^import type .*;$/gm,"").replace(/^export /gm,""),{mode:"transform"});
        code+="\nexports."+ (name==="tokens.ts"?"getSemanticThemeTokens=getSemanticThemeTokens":"workspacePresentationStyles=workspacePresentationStyles")+";";
    }
    const exports={};
    vm.runInNewContext(code,{exports});
    return exports;
}
const {workspacePresentationStyles:styles}=load("workspacePresentation.ts");
const {getSemanticThemeTokens}=load("tokens.ts");
test("customer shadow scope changes only Tailwind v4 color, not geometry",()=>{
    assert.ok(styles[selector]);
    assert.deepEqual(Object.keys(styles[selector]),["--tw-shadow-color"]);
    assert.equal(styles[selector]["--tw-shadow-color"],styles[".nex-workspace-shadow-color"]["--tw-shadow-color"]);
    assert.equal(styles[selector]["--tw-shadow-color"],"color-mix(in srgb, var(--nex-overlay-backdrop) 45%, transparent)");
    assert.match(read("packages/theme-system/src/provider.tsx"),/<GlobalStyles styles=\{workspacePresentationStyles\}/);
});
for (const mode of ["light","dark"]) for (const accent of ["core","blue","violet","emerald"]) {
    test("customer semantic shadow "+mode+"/"+accent,()=>{
        const tokens=getSemanticThemeTokens({mode,accent});
        assert.ok(tokens["--nex-overlay-backdrop"]);
        assert.match(tokens["--nex-overlay-backdrop"],/^rgba\(/);
        assert.equal(styles[selector]["--tw-shadow-color"].includes("var(--nex-overlay-backdrop)"),true);
    });
}
test("full and restricted customer views opt in individually; access checks remain present",()=>{
    const s=read(customer+"customersPanel/index.tsx");
    assert.equal(s.split(marker).length-1,2);
    assert.ok(s.includes("relative h-full w-full ml-auto pointer-events-none "+marker));
    assert.ok(s.includes("fixed inset-y-0 right-0 w-full max-w-6xl "+marker));
    assert.match(s,/scope === "PROFILE_EXTERNAL"/);
    assert.match(s,/scope === "OWN"/);
});
test("notes manager includes standalone notes and its discussion without duplicating markup",()=>{
    const s=read(customer+"customerNotes/CustomerNotesManager.tsx");
    assert.equal(s.split(marker).length-1,1);
    assert.ok(s.includes("relative flex h-full min-h-0 flex-col "+marker));
    assert.match(s,/<CustomerNotesHeader/);
    assert.match(s,/<CustomerNotesDiscussionDialog/);
});
test("active customer summary and detail routes are sections, not superseded component copies",()=>{
    for(const f of ["CustomersPanelSummaryContent.tsx","CustomersPanelDetailsContent.tsx"]) {
        const s=read(customer+"customersPanel/components/"+f);
        assert.match(s,/from "\.\.\/sections\/Anagrafica"/);
        assert.doesNotMatch(s,/from "\.\.\/components\/(?:Anagrafica|Payments|Backorders)"/);
    }
});
