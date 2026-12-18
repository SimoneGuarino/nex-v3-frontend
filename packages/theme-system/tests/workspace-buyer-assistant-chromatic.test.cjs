"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../..");
const read = f => fs.readFileSync(path.join(root,f), "utf8").replace(/\r\n/g,"\n");
const dir = "apps/nex-legacy/src/layouts/buyerAssistant/";
const theme = "packages/theme-system/src/";
function load(file, name) {
    const source = read(theme+file).replace(/^import .*;$/gm,"").replace(/^export /gm,"");
    return new Function(stripTypeScriptTypes(source,{mode:"transform"})+"\nreturn "+name+";")();
}
const styles = load("operationalSharedPresentation.ts","operationalSharedStyles")["@layer components"];
const flagStyle = flag => styles[`.nex-op-buyer-flag[data-flag='${flag}']`];
const palette = {"1":"#ff0000","2":"#ff00ff","3":"#0066ff","4":"#30d5c8","5":"#ffd700","E":"#00b050","7":"#ffffff"};
test("ERP flag colors remain exact, discrete and centrally owned", () => {
    assert.equal(new Set(Object.values(palette)).size,7);
    for (const [flag,color] of Object.entries(palette)) assert.equal(flagStyle(flag).backgroundColor,color);
    assert.equal(Object.keys(styles).filter(k=>k.startsWith(".nex-op-buyer-flag[")).length,7);
    assert.match(read(theme+"provider.tsx"),/<GlobalStyles styles=\{operationalSharedStyles\} \/>/);
});
test("flag normalization keeps lowercase e, unknown and empty behavior and visible original label", () => {
    const source=read(dir+"components/TablePanel.tsx");
    const fragment=source.match(/const val = elm\?\.flag_gest \?\? null;[\s\S]*?const flag = s\.toUpperCase\(\);\n    if \(!\[[^\n]+\]\.includes\(flag\)\) return <span \/>;/)?.[0];
    assert.ok(fragment);
    const evaluate=new Function("elm",fragment.replace("return <span />;","return null;")+"\nreturn {flag,s};");
    for (const flag of Object.keys(palette)) assert.deepEqual(evaluate({flag_gest:flag}),{flag,s:flag});
    assert.deepEqual(evaluate({flag_gest:" e "}),{flag:"E",s:"e"});
    assert.deepEqual(evaluate({flag_gest:3}),{flag:"3",s:"3"});
    for (const value of [null,undefined,""," ","0","6","X","EE"]) assert.equal(evaluate({flag_gest:value}),null);
    assert.match(source,/className="nex-op-buyer-flag"\s+data-flag=\{flag\}/);
    assert.match(source,/<span className="nex-op-text">\{s\}<\/span>/);
});
test("white ERP indicator retains an adaptive contrast border", () => {
    assert.equal(flagStyle("7").border,"1px solid var(--nex-color-border-strong)");
    for (const flag of Object.keys(palette).filter(k=>k!=="7")) assert.equal(flagStyle(flag).border,undefined);
    const get=load("tokens.ts","getSemanticThemeTokens");
    for (const mode of ["light","dark"]) for (const accent of ["core","blue","violet","emerald"]) assert.ok(get({mode,accent})["--nex-color-border-strong"]);
});
test("queue cards use adaptive FD surface, shared border and unchanged queue indicators", () => {
    const source=read(dir+"components/QueueListDialog.tsx");
    assert.doesNotMatch(source,/useMaterialUIController|\bdarkMode\b/);
    assert.match(source,/className="flex flex-col gap-2 border-b nex-op-border"\s+color="light"/);
    assert.match(source,/index === 0 \? "nex-op-pill-ok" : "nex-op-pill-warn"/);
    const tones=load("fdPresentation.ts","fdTones");
    assert.equal(tones.light.fill,"var(--nex-color-surface)");
    assert.equal(styles[".nex-op-border"].borderColor,"var(--nex-color-border)");
});
test("active Buyer Assistant components contain no independent color literals or Tailwind palette utilities", () => {
    for (const file of ["index.tsx",...fs.readdirSync(path.join(root,dir,"components")).filter(f=>f.endsWith(".tsx")).map(f=>"components/"+f)]) {
        const source=read(dir+file);
        assert.doesNotMatch(source,/#[0-9a-f]{3,8}\b|\brgba?\(|\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide)-(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d+)?\b/i,file);
        assert.doesNotMatch(source,/\b(?:MainTheme|MainColors|useMaterialUIController|darkMode)\b/,file);
    }
});
