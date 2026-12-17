const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const src = path.resolve(__dirname, "../../../apps/access-builder/src");
const read = file => fs.readFileSync(path.join(src, file), "utf8").replace(/\r\n/g, "\n");
const org = read("components/OrganizationCanvas.tsx");
const css = read("graphFirst.css");
const strip = require("node:module").stripTypeScriptTypes ||
    (source => require("typescript").transpileModule(source, {compilerOptions: {target: 7}}).outputText);

test("stored parent-to-child path direction survives all four relative node positions", () => {
    const source = org.slice(org.indexOf("function getCenter("), org.indexOf("export function OrganizationCanvas("));
    const build = vm.runInNewContext(strip(source) + "\nbuildConnection;", {
        connectorGap: 3, fallbackNodeWidth: 100, fallbackNodeHeight: 100
    });
    const edge = {parentGroupId: "p", childGroupId: "c"};
    for (const [x, y] of [[400, 0], [-400, 0], [0, 400], [0, -400]]) {
        const positions = {p: {x: 500, y: 500}, c: {x: 500+x, y: 500+y}};
        const {ports, path: svgPath} = build(edge, positions, {});
        const {start, end} = ports;
        assert.ok(Math.hypot(start.x-550,start.y-550) < Math.hypot(end.x-550,end.y-550));
        assert.ok(Math.hypot(end.x-550-x,end.y-550-y) < Math.hypot(start.x-550-x,start.y-550-y));
        assert.ok(svgPath.startsWith(`M ${start.x} ${start.y} C `));
        assert.ok(svgPath.endsWith(`${end.x} ${end.y}`));
    }
});
test("selection exclusively drives the highlighted marker; removal keeps its original hit target", () => {
    assert.match(org, /const focused = focus\.edges\.has\(edge\._id\)/);
    assert.match(org, /data-focused=\{focused\}/);
    assert.match(org, /markerEnd=\{focused && !removable \? "url\(#ab-organization-arrow-focused\)" : "url\(#ab-organization-arrow\)"\}/);
    assert.match(org, /id="ab-organization-arrow-focused"[^>]*markerWidth="18"[^>]*orient="auto"/);
    assert.match(org, /onDeleteEdge\(edge\._id\)/);
});
test("focused graph flow loops linearly over one complete dash period, forward only", () => {
    const rule = css.match(/g\[data-relation="hierarchy"\]\[data-focused="true"\] > path\.ab-hierarchy-flow:not\(\.nex-access-edge-danger\),\s*\.ab-workspace g\[data-relation="capability"\]\[data-focused="true"\] > path\.ab-hierarchy-flow:not\(\.nex-access-edge-danger\) \{([^}]+)\}/);
    assert.ok(rule);
    assert.match(rule[1], /stroke: var\(--nex-color-accent\)/);
    assert.match(rule[1], /stroke-dasharray: 8 8/);
    assert.match(rule[1], /animation: ab-hierarchy-direction .* linear infinite/);
    assert.match(css, /@keyframes ab-hierarchy-direction \{ from \{ stroke-dashoffset: 0; \} to \{ stroke-dashoffset: -16; \} \}/);
    assert.match(css, /\.ab-hierarchy-arrow-focused \{ fill: var\(--nex-color-accent\); \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*path\.ab-hierarchy-flow:not\(\.nex-access-edge-danger\) \{ animation: none;/);
    assert.match(css, /animation: ab-selection-passage .* ease-out 1/);
});
test("connection hints match the existing parent-first creation order; moving users remains distinct", () => {
    assert.match(org, /1\. Seleziona il gruppo genitore/);
    assert.match(org, /2\. Seleziona il sottogruppo \(figlio\)/);
    assert.match(org, /Direzione delle frecce: genitore → sottogruppo/);
    assert.match(org, /setLinkSourceId\(groupId\)/);
    assert.match(org, /onCreateEdge\(linkSourceId, groupId\)/);
    assert.match(org, /Seleziona il gruppo di destinazione per spostare l’utente/);
});
