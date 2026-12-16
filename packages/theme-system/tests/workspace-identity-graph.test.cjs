const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const {stripTypeScriptTypes} = require("node:module");
const src = path.resolve(__dirname, "../../../apps/access-builder/src");
const {buildIdentityGraph, identityUserNodeId, identityGraphRoutes, identityDirectGroups} = require(path.join(src,"engine/identityGraph.ts"));
const {fitGraph} = require(path.join(src,"engine/canvas/semanticGraph.ts"));
const read = name => fs.readFileSync(path.join(src,name),"utf8").replace(/\r\n/g,"\n");
const group = (id, opts={}) => ({_id:id, tenant:"Focelda", name:id, status:"ACTIVE", ...opts});
const edge = (parent, child, opts={}) => ({tenant:"Focelda", childType:"GROUP", parentGroupId:parent, childGroupId:child,...opts});
const member = (id, opts={}) => ({tenant:"Focelda", userId:"u", groupId:id, ...opts});
const input = (groups, edges, memberships) => ({tenant:"Focelda", groups, edges, memberships});
const userNode = graph => graph.nodes.find(n=>!n.group);
const byGroup = graph => new Map(graph.nodes.filter(n=>n.group).map(n=>[n.group._id,n]));
const noOverlap = (a,b) => a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y;

test("diamond hierarchy retains every real parent once and the user is centered above all groups",()=>{
    const snapshot=input(["root","left","right","leaf","unrelated"].map(id=>group(id)),
        [edge("root","left"),edge("root","right"),edge("left","leaf"),edge("right","leaf"),edge("left","leaf"),edge("leaf","unrelated")],
        [member("leaf"),member("leaf"),member("right")]);
    const original=JSON.stringify(snapshot);
    const graph=buildIdentityGraph(snapshot,"u",100);
    const groups=byGroup(graph),user=userNode(graph);
    assert.deepEqual([...groups.keys()].sort(),["leaf","left","right","root"]);
    assert.equal(graph.directCount,2); assert.equal(graph.ancestorCount,2);
    assert.equal(graph.links.filter(e=>e.kind==="membership").length,2);
    assert.equal(graph.links.filter(e=>e.kind==="hierarchy").length,4);
    assert.equal(user.x+user.width/2,0);
    for(const n of groups.values()) assert.ok(user.y+user.height<n.y);
    for(const link of graph.links){
        const a=graph.nodes.find(n=>n.id===link.from),b=graph.nodes.find(n=>n.id===link.to);
        if(link.kind==="membership"){
            assert.equal(a.id,user.id);assert.equal(b.level,1);
        } else {
            assert.equal(a.group!==undefined,true);
            assert.equal(b.group!==undefined,true);
            if(!b.direct) assert.ok(a.level<b.level);
        }
        assert.equal(link.invalid,false);
    }
    assert.equal(groups.get("right").direct,true);
    assert.equal(groups.get("root").direct,false);
    assert.equal(JSON.stringify(snapshot),original);
    assert.deepEqual(buildIdentityGraph(snapshot,"u",100),graph);
    assert.deepEqual(buildIdentityGraph({...snapshot,groups:[...snapshot.groups].reverse(),edges:[...snapshot.edges].reverse()},"u",100),graph);
});

test("draft edits reproject from edges and memberships without falling back to parent metadata",()=>{
    const snapshot=input([group("a"),group("b",{parentGroupIds:["a"]}),group("c")],[edge("a","b")],[member("b")]);
    assert.deepEqual([...byGroup(buildIdentityGraph(snapshot,"u")).keys()].sort(),["a","b"]);
    const changed={...snapshot,edges:[edge("c","b")],memberships:[member("b"),member("c")]};
    const graph=buildIdentityGraph(changed,"u");
    assert.deepEqual([...byGroup(graph).keys()].sort(),["b","c"]);
    assert.equal(graph.directCount,2);
    assert.equal(buildIdentityGraph({...changed,memberships:[]},"u").nodes.length,1);
});

test("current memberships honor tenant, expiration, status, validTo and missing groups",()=>{
    const snapshot=input([group("a"),group("b"),group("c"),group("d"),group("foreign",{tenant:"IOT"}),group("disabled",{status:"DISABLED"})],
        [edge("b","a",{tenant:"IOT"}),edge("foreign","a"),edge("missing","a"),edge("c","a",{childType:"USER"})],
        [member("a"),member("disabled"),member("b",{expiresAt:"2000-01-01"}),member("c",{validTo:"2000-01-01"}),member("d",{status:"DISABLED"}),member("foreign"),member("not-found"),member("b",{userId:"different"}),member("c",{tenant:"IOT"})]);
    const graph=buildIdentityGraph(snapshot,"u",Date.parse("2026-12-16"));
    assert.deepEqual([...byGroup(graph).keys()].sort(),["a","disabled"]);
    assert.equal(graph.missingCount,3);
    assert.equal(byGroup(graph).get("disabled").group.status,"DISABLED");
    assert.equal(graph.links.length,2);
});

test("legacy group edge types recognized by canonical resolver remain visible; user-type edge excluded",()=>{
    const snapshot=input(["a","b","c","d","e","f"].map(id=>group(id)),[
        edge("b","a",{childType:null}),edge("c","a",{childType:undefined}),edge("d","a",{childType:"group"}),edge("e","a"),edge("f","a",{childType:"USER"})
    ],[member("a")]);
    const graph=buildIdentityGraph(snapshot,"u");
    assert.deepEqual([...byGroup(graph).keys()].sort(),["a","b","c","d","e"]);
});

test("cycles and self edges do not recurse indefinitely, invent parents or overlap cards",()=>{
    const graph=buildIdentityGraph(input(["a","b","c","d"].map(id=>group(id)),[edge("a","b"),edge("b","a"),edge("b","b"),edge("c","a"),edge("a","d")],[member("d")]),"u");
    assert.equal(graph.hasCycle,true);
    assert.equal(graph.nodes.length,5);
    assert.ok(graph.links.some(e=>e.invalid));
    assert.equal(graph.links.length,6);
    for(const a of graph.nodes) for(const b of graph.nodes) if(a!==b) assert.ok(noOverlap(a,b));
    for(const route of graph.routes) assert.ok(!route.d.includes("NaN"));
});

test("UID and group ID namespaces are distinct, empty and large graphs fit without collisions",()=>{
    const empty=buildIdentityGraph(input([group("u")],[],[]),"u");
    assert.equal(empty.nodes.length,1); assert.equal(empty.nodes[0].id,identityUserNodeId("u"));
    const groupIds = ["u",...Array.from({length:149},(_,i)=>String(i))];
    const graph=buildIdentityGraph(input(groupIds.map(id=>group(id)),[],groupIds.map(id=>member(id))),"u");
    assert.equal(new Set(graph.nodes.map(n=>n.id)).size,151);
    for(const a of graph.nodes) for(const b of graph.nodes) if(a!==b) assert.ok(noOverlap(a,b));
    const camera=fitGraph(graph.nodes,{width:1800,height:900},0.025,1.4);
    assert.ok(camera);
    for(const node of graph.nodes){
        assert.ok(camera.pan.x+node.x*camera.zoom >= 0);
        assert.ok(camera.pan.x+(node.x+node.width)*camera.zoom <= 1800);
    }
});

test("single pointer click opens existing profile, double click cancels it, keyboard opens immediately",()=>{
    const source=read("components/IdentityDirectory.tsx");
    const code=["cancelClick","enterGraph","selectIdentity","leaveGraph"].map(name=>{
        const match=source.match(new RegExp("    const "+name+" = [\\s\\S]*?\\n    };"));
        if(name==="cancelClick") return source.match(/    const cancelClick = [^\n]+/)[0];
        assert.ok(match,name);return match[0];
    }).join("\n")+"\nthis.handlers={selectIdentity,enterGraph,leaveGraph};";
    const calls=[],timers=new Map();let sequence=0;
    const context={busy:false,clickTimer:{current:null},gesture:{current:null},enteringGraph:{current:false},
        setTimeout:fn=>{timers.set(++sequence,fn);return sequence;},clearTimeout:id=>timers.delete(id),
        setOverviewSelection:id=>calls.push(["selection",id]),setGraphUserId:id=>calls.push(["graph",id]),
        setFrozenPresence:()=>{},onGraphModeChange:()=>calls.push(["dock"]),onOpenUser:u=>calls.push(["profile",u._id])};
    vm.runInNewContext(stripTypeScriptTypes(code),context);
    const h=context.handlers,u={_id:"u"};
    h.selectIdentity(u,1);assert.equal(timers.size,1);assert.ok(!calls.some(c=>c[0]==="profile"));
    h.selectIdentity(u,2);h.enterGraph(u);assert.equal(timers.size,0);assert.ok(!calls.some(c=>c[0]==="profile"));
    assert.deepEqual(calls.at(-2),["graph","u"]);
    h.leaveGraph();assert.deepEqual(calls.at(-2),["graph",null]);
    h.selectIdentity(u,0);assert.deepEqual(calls.at(-1),["profile","u"]);
    h.selectIdentity(u,1);[...timers.values()][0]();assert.deepEqual(calls.at(-1),["profile","u"]);
});

test("graph stays within existing world, drafts, shared presence and profile/inspector callbacks",()=>{
    const view=read("components/IdentityDirectory.tsx"),world=read("components/IdentityGraphWorld.tsx"),app=read("App.tsx"),css=read("graphFirst.css");
    assert.match(view,/onDoubleClick=\{\(\) => enterGraph\(user\)\}/);
    assert.match(view,/event.altKey && event.key === "Enter"/);
    assert.match(view,/graphMode \? graphCamera : overviewCamera/);
    assert.match(view,/graphMode \? setGraphCamera : setOverviewCamera/);
    assert.match(view,/if \(!graphMode && !loading && !failed\) fit\(\)/);
    assert.match(view,/buildIdentityGraph\(\{\s*tenant: snapshot.tenant, groups: snapshot.groups, edges: snapshot.edges, memberships: snapshot.memberships/);
    assert.match(view,/GraphMinimap nodes=\{graphMinimapNodes\}/);
    assert.match(view,/presence=\{presenceOf\(graphUser\)\}/);
    assert.match(world,/onClick=\{\(\) => group \? onOpenGroup\(group._id, user\) : onOpenUser\(user\)\}/);
    assert.match(app,/onOpenGroup=\{\(id, user\) => \{ state.registerDirectoryUser\(user\); state.setSelectedUserId\(user._id\); openGroupProperties\(id\); \}\}/);
    assert.match(app,/\(workspaceMode === "access" \|\| workspaceMode === "users"\) && groupPropertiesOpen/);
    assert.doesNotMatch(world,/getIdentityDirectory|fetch\(|publish|onGrantChange/);
    assert.match(css,/ab-identity-graph-links path\[data-relation="hierarchy"\][^\n]*stroke-dasharray/);
    assert.match(css,/ab-identity-graph-links path\[data-invalid="true"\][^\n]*var\(--nex-color-danger\)/);
});

test("ten direct memberships form a first-row fan with independent ports and no return bus",()=>{
    const direct=Array.from({length:10},(_,i)=>"direct-"+i);
    const ancestors=["parent-a","parent-b","root-a","root-b"];
    const snapshot=input([...direct,...ancestors].map(id=>group(id)),[
        edge("parent-a",direct[0]),edge("parent-a",direct[1]),edge("parent-b",direct[2]),
        edge("root-a","parent-a"),edge("root-a",direct[3]),edge("root-b","parent-b"),
        edge(direct[4],direct[5]),edge("parent-b",direct[6]),
    ],direct.map(id=>member(id)));
    const graph=buildIdentityGraph(snapshot,"u"),u=userNode(graph),nodes=byGroup(graph);
    const memberships=graph.links.filter(link=>link.kind==="membership");
    assert.equal(graph.directCount,10); assert.equal(graph.ancestorCount,4);
    assert.equal(graph.nodes.length,15);
    assert.equal(u.level,0);
    assert.ok([...nodes.values()].filter(n=>n.direct).every(n=>n.level===1));
    const routes=memberships.map(link=>graph.routes.find(route=>route.id===link.id));
    assert.equal(new Set(routes.map(route=>route.points[0].x)).size,10);
    for(const route of routes) {
        assert.match(route.d,/^M [^]+ C /);
        assert.equal(route.points[0].y,u.y+u.height);
        assert.equal(route.points.at(-1).y,nodes.get(direct[0]).y);
        assert.ok(route.points.every(p=>p.y>=u.y+u.height&&p.y<=nodes.get(direct[0]).y));
    }
    const same=graph.links.find(link=>link.from==="group:"+direct[5]&&link.to==="group:"+direct[4]);
    assert.ok(same); assert.equal(same.invalid,false);
    assert.equal(graph.hasCycle,false);
    for(const a of graph.nodes) for(const b of graph.nodes) if(a!==b) assert.ok(noOverlap(a,b));
});

test("non-adjacent routes use local gaps and never traverse unrelated card interiors",()=>{
    const graph=buildIdentityGraph(input(["d","near","mid","far","other","a","b"].map(id=>group(id)),[
        edge("near","d"),edge("mid","near"),edge("far","mid"),edge("far","d"),
        edge("other","near"),edge("a","b"),edge("a","near"),edge("mid","a"),
        edge("d","b"),
    ],[member("d"),member("b")]),"u");
    const near=byGroup(graph).get("near"), far=byGroup(graph).get("far");
    assert.ok(far.level>near.level);
    const byId=new Map(graph.nodes.map(n=>[n.id,n]));
    for(const link of graph.links){
        const route=graph.routes.find(r=>r.id===link.id);
        assert.ok(route && !/NaN|Infinity/.test(route.d));
        const first=route.points[0],last=route.points.at(-1),a=byId.get(link.from),b=byId.get(link.to);
        assert.ok(first.x>=a.x&&first.x<=a.x+a.width);
        assert.ok(last.x>=b.x&&last.x<=b.x+b.width);
        assert.ok([a.y,a.y+a.height].includes(first.y));
        assert.ok([b.y,b.y+b.height].includes(last.y));
        for(const node of graph.nodes.filter(n=>n!==a&&n!==b)){
            for(let i=1;i<route.points.length;i++){
                const p=route.points[i-1],q=route.points[i];
                if(p.x===q.x) assert.ok(!(p.x>node.x&&p.x<node.x+node.width&&Math.min(p.y,q.y)<node.y+node.height&&Math.max(p.y,q.y)>node.y),"vertical route crosses "+node.id);
                if(p.y===q.y) assert.ok(!(p.y>node.y&&p.y<node.y+node.height&&Math.min(p.x,q.x)<node.x+node.width&&Math.max(p.x,q.x)>node.x),"horizontal route crosses "+node.id);
            }
        }
        for(const p of route.points){
            const r=graph.routeBounds;
            assert.ok(p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height);
        }
    }
    assert.deepEqual(identityGraphRoutes(graph.nodes,graph.links),graph.routes);
    const world=read("components/IdentityGraphWorld.tsx");
    assert.match(world,/graph.routes.map/);
    assert.doesNotMatch(world,/const side =/);
    assert.match(read("components/IdentityDirectory.tsx"),/\[graph.routeBounds\]/);
});

let ts;
try { ts = require("typescript"); } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
test("changed TS and TSX parse with the workspace TypeScript compiler", {skip: !ts && "TypeScript dependencies absent in source-only archive"},()=>{
    for (const file of ["App.tsx","components/IdentityDirectory.tsx","components/IdentityGraphWorld.tsx","components/IdentityAvatar.tsx","engine/identityDirectory.ts","components/EffectiveAccessPreviewPanel.tsx","engine/identityGraph.ts"]) {
        const kind=file.endsWith(".tsx")?ts.ScriptKind.TSX:ts.ScriptKind.TS;
        const parsed=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest,true,kind);
        assert.equal(parsed.parseDiagnostics.length,0, file+": "+parsed.parseDiagnostics.map(d=>d.messageText).join("; "));
    }
});

test("profile direct groups share the graph membership boundary, update with draft and exclude ancestors",()=>{
    const snapshot=input([group("root"),group("z",{name:"Zeta"}),group("a",{name:"Alfa",status:"DISABLED"}),group("expired"),group("inactive"),group("foreign",{tenant:"other"})],
        [edge("root","z")],[member("z"),member("z"),member("a"),member("foreign"),member("expired",{expiresAt:"1970-01-01T00:00:00.001Z"}),member("inactive",{status:"DISABLED"}),member("missing"),member("root",{userId:"other"}),member("root",{tenant:"other"})]);
    const original=JSON.stringify(snapshot);
    const groups=identityDirectGroups(snapshot,"u",100);
    assert.deepEqual(groups.map(g=>g._id),["a","z"]);
    assert.equal(groups[0].status,"DISABLED");
    assert.deepEqual(new Set(groups.map(g=>g._id)),new Set(buildIdentityGraph(snapshot,"u",100).nodes.filter(n=>n.direct).map(n=>n.group._id)));
    assert.deepEqual(identityDirectGroups(snapshot,null,100),[]);
    assert.deepEqual(identityDirectGroups({...snapshot,memberships:[member("root")]},"u",100).map(g=>g._id),["root"]);
    assert.equal(JSON.stringify(snapshot),original);
});

test("profile renders direct groups only in a third FD section, after effective access",()=>{
    const profile=read("components/EffectiveAccessPreviewPanel.tsx"), app=read("App.tsx"), css=read("graphFirst.css");
    const hero=profile.indexOf("<UserHero"), identity=profile.indexOf(">Profilo</FDButton>"), effective=profile.indexOf(">Accessi effettivi</FDButton>"), groups=profile.indexOf(">Gruppi diretti</FDButton>");
    assert.ok(hero>=0 && hero<identity && identity<effective && effective<groups);
    assert.match(profile,/section === "groups" \? <DirectGroupsPanel groups=\{directGroups\} \/>/);
    assert.match(profile,/groups.map\(group =>/);
    assert.match(profile,/Nessun gruppo diretto/);
    assert.match(profile,/group.status === "DISABLED"/);
    assert.doesNotMatch(app,/Gruppi diretti \(draft corrente\)|ab-directory-groups/);
    assert.match(css,/\.ab-user-properties \.ab-properties-sections \{ grid-template-columns: repeat\(3,/);
});

test("directory and individual graph share a passive photo with presence and initials fallback",()=>{
    const view=read("components/IdentityDirectory.tsx"), world=read("components/IdentityGraphWorld.tsx"), avatar=read("components/IdentityAvatar.tsx"), css=read("graphFirst.css");
    assert.match(view,/<IdentityAvatar user=\{user\} presenceLabel=/);
    assert.match(world,/<IdentityAvatar user=\{user\} presenceLabel=/);
    assert.match(world,/ab-identity-group-icon"><MdAccountTree/);
    assert.match(avatar,/identityAvatarSource\(import.meta.env.VITE_API_USERS, user.immagini\?\.avatar\)/);
    assert.match(avatar,/src && !failed/);
    assert.match(avatar,/onError=\{\(\) => setFailed\(true\)\}/);
    assert.match(avatar,/key=\{JSON.stringify\(\[user._id, src\]\)\}/);
    assert.match(avatar,/loading="lazy" decoding="async" draggable=\{false\}/);
    assert.match(avatar,/ab-identity-presence-dot/);
    assert.doesNotMatch(avatar,/fetch\(|getIdentityDirectory|onClick|<button/);
    assert.match(css,/ab-identity-avatar-image \{[^}]*border-radius: 50%; object-fit: cover/);
});

test("stored avatar paths resolve against the existing users API without remote URL overrides",()=>{
    const {identityAvatarSource}=require(path.join(src,"engine/identityDirectory.ts"));
    assert.equal(identityAvatarSource("/api/users","/profiles/a.png"),"/api/users/profiles/a.png");
    assert.equal(identityAvatarSource("https://nex.test/users/","profiles/a.png"),"https://nex.test/users/profiles/a.png");
    for (const value of [null,undefined,"","  ","https://elsewhere.test/avatar.png","//elsewhere.test/photo.jpg","data:image/png,abc","\\evil.test","\u0000x"]) assert.equal(identityAvatarSource("/api/users",value),null);
    assert.equal(identityAvatarSource(undefined,"/photo.png"),null);
});
