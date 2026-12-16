const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../..");
const src = path.join(root, "apps/access-builder/src");
const { identityPresenceLayout } = require(path.join(src, "engine/identityPresence.ts"));
const { fitGraph, graphBounds } = require(path.join(src, "engine/canvas/semanticGraph.ts"));
const user = (id, disabled = false) => ({ _id: id, disabilitato: disabled });
const overlap = (a,b) => a.x < b.x+b.width && b.x < a.x+a.width && a.y < b.y+b.height && b.y < a.y+a.height;
const within = (a,b) => a.x >= b.x && a.y >= b.y && a.x+a.width <= b.x+b.width && a.y+a.height <= b.y+b.height;

test("150 users partition once into non-overlapping world clusters and cards", () => {
    const users = Array.from({length:150}, (_,i) => user(String(i), i % 11 === 0));
    const online = new Set(users.filter((_,i)=>i % 3 === 0).map(u=>u._id));
    const layout = identityPresenceLayout(users,true,online);
    assert.deepEqual(layout.regions.map(r=>r.tone), ["online","offline","disabled"]);
    assert.equal(layout.nodes.length,150);
    assert.deepEqual(layout.nodes.map(n=>n.id),users.map(u=>u._id));
    for (const n of layout.nodes) {
        const owners=layout.regions.filter(r=>within(n,r));
        assert.equal(owners.length,1);
        assert.equal(owners[0].tone,n.tone);
        assert.ok(n.y >= owners[0].y+48);
    }
    for (const r of layout.regions) {
        assert.equal(r.count,layout.nodes.filter(n=>n.tone===r.tone).length);
        for (const other of layout.regions) if(r!==other) assert.ok(!overlap(r,other));
    }
    for (const n of layout.nodes) for (const other of layout.nodes) if(n!==other) assert.ok(!overlap(n,other));
    assert.deepEqual(identityPresenceLayout(users,true,online), layout);
});

test("unknown replaces online and offline during a disconnect; disabled always wins",()=>{
    const users=[user("a"),user("b",true),user("c")], online=new Set(["a","b"]);
    const offline=identityPresenceLayout(users,false,online);
    assert.deepEqual(offline.regions.map(r=>[r.tone,r.count]),[["unknown",2],["disabled",1]]);
    assert.deepEqual(offline.nodes.map(n=>n.tone),["unknown","disabled","unknown"]);
    const restored=identityPresenceLayout(users,true,online);
    assert.deepEqual(restored.regions.map(r=>[r.tone,r.count]),[["online",1],["offline",1],["disabled",1]]);
    assert.deepEqual(restored.nodes.map(n=>n.tone),["online","disabled","offline"]);
    assert.deepEqual(identityPresenceLayout(users,true,new Set()).regions.map(r=>r.count),[0,2,1]);
});

test("zero counts remain meaningful; explicit empty directory and fit are safe",()=>{
    const empty=identityPresenceLayout([],true,new Set());
    assert.equal(empty.nodes.length,0);
    assert.deepEqual(empty.regions.map(r=>r.count),[0,0,0]);
    const one=identityPresenceLayout([user("a")],true,new Set(["a"]));
    const bounds=graphBounds(one.regions);
    const camera=fitGraph(one.regions,{width:1200,height:800},0.1,2.25);
    assert.ok(camera);
    assert.ok(bounds.height > one.nodes[0].height);
    for(const r of one.regions) {
        assert.ok(camera.pan.x+r.x*camera.zoom >= 0);
        assert.ok(camera.pan.y+r.y*camera.zoom >= 0);
        assert.ok(camera.pan.y+(r.y+r.height)*camera.zoom <= 800);
    }
});

test("presence transitions update membership, and filtering only selects existing rects",()=>{
    const users=[user("a"),user("b"),user("c")];
    const before=identityPresenceLayout(users,true,new Set(["a"]));
    const after=identityPresenceLayout(users,true,new Set(["b"]));
    assert.equal(before.nodes[0].tone,"online");
    assert.equal(after.nodes[0].tone,"offline");
    assert.equal(after.nodes[1].tone,"online");
    const matches=new Set(["c"]);
    assert.deepEqual(after.nodes.filter(n=>matches.has(n.id)),[after.nodes[2]]);
});

test("canvas renders world regions, uses bounds in fit/minimap, and preserves profile/filter wiring",()=>{
    const view=fs.readFileSync(path.join(src,"components/IdentityDirectory.tsx"),"utf8");
    const minimap=fs.readFileSync(path.join(src,"components/GraphMinimap.tsx"),"utf8");
    assert.match(view,/identityPresenceLayout\(allRows\.map/);
    assert.match(view,/ab-identity-world[^]*?regions\.map[^]*?allRows\.map/);
    assert.match(view,/GraphMinimap nodes=\{nodes\} regions=\{regions\}/);
    assert.match(view,/fitGraph\(onlyMatches \? nodes\.filter[^]*?: regions/);
    assert.match(view,/onClick=\{event => selectIdentity\(user, event.detail\)\}/);
    assert.match(view,/presenceFilter === "all" \|\| identityPresence/);
    assert.match(view,/setFrozenPresence\(null\)/);
    assert.match(minimap,/graphBounds\(\[\.\.\.regions, \.\.\.nodes\]\)/);
    assert.match(minimap,/regions\.map/);
    assert.match(minimap,/Minimappa · \{nodes\.length\}/);
});
