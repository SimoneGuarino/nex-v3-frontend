"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../..");
const read = f => fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const legacy = "apps/nex-legacy/src/";
const compare = legacy+"layouts/compare/";
const dist = compare+"virtualziedTable/distVariations/";
const theme = "packages/theme-system/src/";
function load(file, names) {
    const source = read(theme+file).replace(/^import .*;$/gm,"").replace(/^export /gm,"");
    return new Function(stripTypeScriptTypes(source,{mode:"transform"})+"\nreturn {"+names.join(",")+"};")();
}
const { getSemanticThemeTokens } = load("tokens.ts",["getSemanticThemeTokens"]);
const { workspacePresentationStyles } = load("workspacePresentation.ts",["workspacePresentationStyles"]);
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb = [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
}
function contrast(a,b) {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
for(const mode of ["light","dark"]) for(const accent of ["core","blue","violet","emerald"]) {
    test("Compare chromatic "+mode+"/"+accent+": data states and KPI contrast",()=>{
        const t=getSemanticThemeTokens({mode,accent});
        for(const key of ["text-muted","success","danger","warning","chart-economic"]) {
            for(const surface of ["surface","surface-subtle"]) assert.ok(contrast(t["--nex-color-"+key],t["--nex-color-"+surface])>=3,key+" on "+surface);
        }
        for(const status of ["success","warning","danger","info"]) {
            assert.ok(contrast(t["--nex-color-"+status],t["--nex-color-"+status+"-soft"])>=4.5,status);
        }
        assert.equal(workspacePresentationStyles[".nex-workspace-shadow-color"]["--tw-shadow-color"],"color-mix(in srgb, var(--nex-overlay-backdrop) 45%, transparent)");
        assert.ok(t["--nex-overlay-backdrop"]);assert.ok(t["--nex-panel-shadow"]);
    });
}
test("active filters, distributor promo, shared popup and loading are already semantic",()=>{
    assert.match(read(compare+"filter/index.tsx"),/import FilterSelect[^\n]*from "\.\/FilterSelect"/);
    assert.match(read(compare+"filter/FilterSelect.tsx"),/<FDSkeleton className="h-9 w-full rounded-md"/);
    assert.match(read(compare+"virtualziedTable/index.tsx"),/DistsListAPI.*from '\.\/fetchData\/distList'/);
    assert.match(read(compare+"virtualziedTable/fetchData/distList.ts"),/key: 'Promo'[^\n]*color: 'var\(--nex-color-chart-economic\)'/);
    assert.match(read(legacy+"components/Virtualized/table/infoPoupUpMenu/index.tsx"),/boxShadow: 'var\(--nex-panel-shadow\)'/);
    assert.match(read(compare+"filter/Search/searchHere.tsx"),/nex-op-skeleton/);
});
test("no independent grey or local dialog elevation; business semantics stay on MUI adapter",()=>{
    for(const f of ["PriceVariation.tsx","StockVariation.tsx"]) {
        const s=read(dist+"components/"+f);
        assert.match(s,/sparkColor="var\(--nex-color-text-muted\)"/);
        assert.doesNotMatch(s,/theme\.palette\.grey/);
        assert.match(s,/sparkColor=\{positive \? theme\.palette\.success\.main : theme\.palette\.error\.main\}/);
    }
    for(const f of ["ExportConfrontatore/ExportConfrontatoreRoot.tsx","ExportFortnitori/ExportFornitoriRoot.tsx"]) {
        const s=read(compare+"components/"+f);
        assert.match(s,/boxShadow: "var\(--nex-panel-shadow\)"/);
        assert.doesNotMatch(s,/theme\.shadows\[/);
    }
    const adapter=read(theme+"muiPalette.ts");
    assert.match(adapter,/success: \{ main: t\["--nex-color-success"\]/);
    assert.match(adapter,/error: \{ main: t\["--nex-color-danger"\]/);
    assert.match(read(theme+"provider.tsx"),/palette: getNexMuiPalette\(preferences\)/);
});
test("shadow geometry and hover utilities retained; chromatic override is opt-in",()=>{
    for(const [f,re] of [
        [compare+"filter/Search/searchHere.tsx",/rounded-md shadow-lg nex-workspace-shadow-color/],
        [dist+"index.tsx",/rounded-xl shadow-md nex-workspace-shadow-color overflow-hidden/],
        [dist+"components/EnhancedStatCard.tsx",/rounded-xl shadow nex-workspace-shadow-color hover:shadow-md transition-shadow/],
        [legacy+"layouts/dashboard/widgets/CompareStatsWidget.tsx",/shadow-sm nex-workspace-shadow-color backdrop-blur/]
    ]) assert.match(read(f),re,f);
    assert.match(read(theme+"provider.tsx"),/<GlobalStyles styles=\{workspacePresentationStyles\}/);
});
