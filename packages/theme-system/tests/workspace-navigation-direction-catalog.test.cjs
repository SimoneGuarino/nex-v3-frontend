const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const src = path.resolve(__dirname, "../../../apps/access-builder/src");
const read = file => fs.readFileSync(path.join(src, file), "utf8").replace(/\r\n/g, "\n");
const nav = read("components/NavigationResourcesCanvas.tsx");
const catalog = read("components/ResourceLibraryPanel.tsx");
const css = read("graphFirst.css");
const strip = require("node:module").stripTypeScriptTypes ||
    (source => require("typescript").transpileModule(source, {compilerOptions: {target: 7}}).outputText);
const plain = value => JSON.parse(JSON.stringify(value));
const rowSource = catalog.slice(catalog.indexOf("export function permissionRows("), catalog.indexOf("function resourceLabel("));
const permissionRows = vm.runInNewContext(strip(rowSource.replace("export function", "function")) + "\npermissionRows;");
const p = "ui.panel.quotazioni.view";
const panel = (id, name, extra = {}) => ({_id:id, name, permission:p, type:"PANEL", status:"ACTIVE", ...extra});

test("shared Quotazioni permission prefers the visible panel regardless of source order", () => {
    const detail = panel("detail","Dettagli Quotazione",{context:{hidden:true,route:"/legacy/quotazioni/:id"},order:-800});
    const menu = panel("menu","Quotazioni",{context:{route:"/legacy/commerciale/quotazioni"},order:100});
    const grant = {permission:p,effect:"ALLOW",context:{actorRoles:[2]},scope:{kind:"GLOBAL"}};
    for (const resources of [[detail,menu],[menu,detail]]) {
        const before = JSON.stringify(resources);
        const rows = permissionRows(resources,[grant]);
        assert.equal(rows.length,1);
        assert.equal(rows[0].permission,p);
        assert.deepEqual(plain(rows[0].resources.map(r=>r.name)),["Quotazioni","Dettagli Quotazione"]);
        assert.equal(rows[0].grants[0],grant);
        assert.equal(JSON.stringify(resources),before);
        assert.deepEqual(grant.context.actorRoles,[2]);
    }
});
test("active aliases outrank disabled ones and current visibility overrides obsolete metadata", () => {
    const disabled = panel("d","A Disabled",{status:"DISABLED"});
    const hidden = panel("h","A Hidden",{meta:{hidden:true}});
    const visible = panel("v","Visible",{meta:{hidden:true},context:{hidden:false}});
    const rows = permissionRows([hidden,disabled,visible],[]);
    assert.deepEqual(plain(rows[0].resources.map(r=>r._id)),["v","h","d"]);
    assert.equal(permissionRows([hidden,disabled],[])[0].resources[0]._id,"h");
    const missing = permissionRows([{...visible,permission:""}],[{permission:"unlisted"}]);
    assert.deepEqual(plain(missing.map(r=>r.id)),["resource:v","permission:unlisted"]);
});
test("aliases are displayed without expanding details, search covers all aliases, conditional grants remain locked", () => {
    assert.match(catalog,/row\.resources\.slice\(1\)\.map\(resource/);
    assert.match(catalog,/Condiviso da \{row\.resources\.length\} risorse/);
    assert.match(catalog,/row\.resources\.map\(resource => `\$\{resource\.name\}/);
    assert.match(catalog,/onGrantChange\(row\.permission, option\.effect\)/);
    assert.match(catalog,/disabled=\{busy \|\| conditional \|\| pending \|\| state === option\.target\}/);
    assert.match(catalog,/Boolean\(grant\.context\?\.actorRoles\?\.length\)/);
});
test("navigation path still follows the actual parent and child when cards swap sides", () => {
    const body = nav.slice(nav.indexOf("function buildPath("),nav.indexOf("function canBeParent("));
    const build = vm.runInNewContext(strip(body)+"\nbuildPath;",{nodeWidth:302,nodeHeight:124});
    assert.match(build({x:0,y:0},{x:500,y:100}),/^M 308 62 C .*492 162$/);
    assert.match(build({x:500,y:100},{x:0,y:0}),/^M 494 162 C .*310 62$/);
    assert.match(nav,/buildPath\(parentPoint, childPoint\)/);
});
test("navigation uses the same flow and marker sizes; invalid and deletion states stay static and red", () => {
    assert.match(nav,/id="nav-resource-arrow"[^>]*markerWidth="14"[^>]*orient="auto"/);
    assert.match(nav,/id="nav-resource-arrow-focused"[^>]*markerWidth="18"[^>]*orient="auto"/);
    assert.match(nav,/data-focused=\{focused && !danger\}/);
    assert.match(nav,/const danger = invalid \|\| mode === "delete-link"/);
    assert.match(nav,/markerEnd=\{danger \? "url\(#nav-resource-arrow-danger\)" : focused \? "url\(#nav-resource-arrow-focused\)" : "url\(#nav-resource-arrow\)"\}/);
    assert.match(nav,/fill-none stroke-\[2\.2\] ab-hierarchy-flow/);
    assert.match(nav,/requestAction\("detach", \[connection.child._id\]\)/);
    assert.match(css,/g\[data-relation="capability"\]\[data-focused="true"\] > path\.ab-hierarchy-flow:not\(\.nex-access-edge-danger\) \{[^}]*linear infinite/);
    assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{[^}]*g\[data-relation="capability"\]\[data-focused="true"\] > path\.ab-hierarchy-flow:not\(\.nex-access-edge-danger\) \{ animation: none;/);
    assert.match(css,/g\[data-relation="capability"\]\[data-edge-tone\] > path\.nex-access-edge-danger/);
});
