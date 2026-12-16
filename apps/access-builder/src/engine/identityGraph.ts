import type { AccessBuilderSnapshot, AccessGroup, GroupMembership } from "../model/types";
import type { GraphNodeRect } from "./canvas/semanticGraph";

export interface IdentityGraphNode extends GraphNodeRect {
    group?: AccessGroup;
    direct: boolean;
    level: number;
}
export interface IdentityGraphLink {
    id: string;
    from: string;
    to: string;
    kind: "membership" | "hierarchy";
    invalid: boolean;
}

const groupNodeId = (id: string) => `group:${id}`;
export const identityUserNodeId = (id: string) => `user:${id}`;

function isCurrentMembership(membership: GroupMembership, now: number) {
    const record = membership as GroupMembership & { status?: string; validTo?: string | null };
    return (record.status === undefined || record.status === "ACTIVE")
        && [record.expiresAt, record.validTo].every(value => value == null || Date.parse(value) > now);
}

function currentIdentityMemberships(snapshot: Pick<AccessBuilderSnapshot, "tenant" | "memberships">, userId: string | null, now: number) {
    return userId === null ? [] : snapshot.memberships.filter(m => m.tenant === snapshot.tenant && m.userId === userId && isCurrentMembership(m, now));
}

/** Direct assignments only, using the same membership boundary as the identity graph. */
export function identityDirectGroups(
    snapshot: Pick<AccessBuilderSnapshot, "tenant" | "groups" | "memberships">,
    userId: string | null,
    now = Date.now(),
): AccessGroup[] {
    const ids = new Set(currentIdentityMemberships(snapshot, userId, now).map(m => m.groupId));
    const groups = new Map(snapshot.groups.filter(group => group.tenant === snapshot.tenant && ids.has(group._id)).map(group => [group._id, group]));
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "it") || a._id.localeCompare(b._id));
}

/** Structural projection of the current draft. Never computes or asserts effective grants. */
export function buildIdentityGraph(
    snapshot: Pick<AccessBuilderSnapshot, "tenant" | "groups" | "memberships" | "edges">,
    userId: string,
    now = Date.now(),
) {
    const groups = new Map(snapshot.groups.filter(group => group.tenant === snapshot.tenant).map(group => [group._id, group]));
    const memberships = currentIdentityMemberships(snapshot, userId, now);
    const direct = new Set(memberships.filter(m => groups.has(m.groupId)).map(m => m.groupId));
    const missing = new Set(memberships.filter(m => !groups.has(m.groupId)).map(m => m.groupId));
    const parents = new Map<string, Set<string>>();
    for (const edge of snapshot.edges) {
        if (edge.tenant !== snapshot.tenant || !(["GROUP", "group", null, undefined] as (string | null | undefined)[]).includes(edge.childType) || !groups.has(edge.childGroupId)) continue;
        if (!parents.has(edge.childGroupId)) parents.set(edge.childGroupId, new Set());
        parents.get(edge.childGroupId)!.add(edge.parentGroupId);
    }
    const reachable = new Set(direct), queue = [...direct];
    const hierarchy: { parent: string; child: string }[] = [];
    for (let i = 0; i < queue.length; i++) {
        const child = queue[i];
        for (const parent of parents.get(child) ?? []) {
            if (!groups.has(parent)) { missing.add(parent); continue; }
            hierarchy.push({ parent, child });
            if (!reachable.has(parent)) { reachable.add(parent); queue.push(parent); }
        }
    }

    // The identity is the visual root. Hierarchy is traversed from a direct
    // membership towards its real parent(s), never in the grant direction.
    const compare = (a: string, b: string) => groups.get(a)!.name.localeCompare(groups.get(b)!.name, "it") || a.localeCompare(b);
    const ids = [...reachable].sort(compare);
    const actualParents = new Map<string, string[]>();
    for (const { parent, child } of hierarchy) actualParents.set(child, [...(actualParents.get(child) ?? []), parent]);
    const cyclic = (child: string, parent: string) => {
        const seen = new Set([parent]), pending = [parent];
        for (let i = 0; i < pending.length; i++) {
            if (pending[i] === child) return true;
            for (const next of actualParents.get(pending[i]) ?? []) {
                if (!seen.has(next)) { seen.add(next); pending.push(next); }
            }
        }
        return false;
    };
    const relationships = hierarchy.map(edge => ({ ...edge, invalid: cyclic(edge.child, edge.parent) }))
        .sort((a, b) => compare(a.child, b.child) || compare(a.parent, b.parent));
    const hasCycle = relationships.some(edge => edge.invalid);

    // Every direct group gets its own visible first-row membership edge.
    // Rank other groups using real ancestry, ignoring cycles for ordering only.
    const levels = new Map(ids.map(id => [id, direct.has(id) ? 1 : 2]));
    const incoming = new Map(ids.map(id => [id, 0]));
    const outgoing = new Map<string, string[]>();
    for (const { parent, child, invalid } of relationships) {
        if (invalid || direct.has(parent)) continue;
        incoming.set(parent, incoming.get(parent)! + 1);
        outgoing.set(child, [...(outgoing.get(child) ?? []), parent]);
    }
    const roots = ids.filter(id => incoming.get(id) === 0);
    for (let i = 0; i < roots.length; i++) {
        const child = roots[i];
        for (const parent of outgoing.get(child) ?? []) {
            levels.set(parent, Math.max(levels.get(parent)!, levels.get(child)! + 1));
            const remaining = incoming.get(parent)! - 1;
            incoming.set(parent, remaining);
            if (!remaining) roots.push(parent);
        }
    }

    const rows = new Map<number, string[]>();
    for (const id of ids) {
        const level = levels.get(id)!;
        rows.set(level, [...(rows.get(level) ?? []), id]);
    }
    const userNodeId = identityUserNodeId(userId);
    const width = 264, height = 116, gap = 48, pitch = 226;
    const nodes: IdentityGraphNode[] = [
        { id: userNodeId, direct: false, level: 0, x: -width / 2, y: 0, width, height, tone: "panel" },
    ];
    const placed = new Map<string, IdentityGraphNode>();
    // Keep siblings near one another and center ancestor cards under the
    // already-placed branches that reference them, with a collision-free sweep.
    const branchKey = (id: string) => [...(actualParents.get(id) ?? [])].sort(compare)[0] ?? id;
    for (const [level, row] of [...rows].sort(([a], [b]) => a - b)) {
        const desired = new Map(row.map(id => {
            const references = relationships.filter(edge => edge.parent === id).map(edge => placed.get(edge.child)).filter((node): node is IdentityGraphNode => !!node);
            return [id, references.length ? references.reduce((sum, node) => sum + node.x + node.width / 2, 0) / references.length : 0];
        }));
        row.sort((a, b) => level === 1 ? compare(branchKey(a), branchKey(b)) || compare(a, b) : desired.get(a)! - desired.get(b)! || compare(a, b));
        const centers: number[] = [];
        for (const id of row) centers.push(Math.max(desired.get(id)!, (centers[centers.length - 1] ?? -Infinity) + width + gap));
        const shift = centers.reduce((sum, x, i) => sum + x - desired.get(row[i])!, 0) / centers.length;
        row.forEach((id, i) => {
            const node: IdentityGraphNode = { id: groupNodeId(id), group: groups.get(id)!, direct: direct.has(id), level,
                tone: "group", x: centers[i] - shift - width / 2, y: level * pitch, width, height };
            nodes.push(node); placed.set(id, node);
        });
    }
    const links: IdentityGraphLink[] = [
        ...[...direct].sort(compare).map(id => ({
            id: JSON.stringify(["membership", id, userId]), from: userNodeId, to: groupNodeId(id),
            kind: "membership" as const, invalid: false,
        })),
        ...relationships.map(({ parent, child, invalid }) => ({
            id: JSON.stringify(["hierarchy", parent, child]), from: groupNodeId(child), to: groupNodeId(parent),
            kind: "hierarchy" as const, invalid,
        })),
    ];
    const routes = identityGraphRoutes(nodes, links, pitch);
    const routePoints = routes.flatMap(route => route.points);
    const xs = [...nodes.flatMap(node => [node.x, node.x + node.width]), ...routePoints.map(point => point.x)];
    const ys = [...nodes.flatMap(node => [node.y, node.y + node.height]), ...routePoints.map(point => point.y)];
    const x = Math.min(...xs), y = Math.min(...ys);
    const routeBounds: GraphNodeRect = { id: "identity-route-bounds", x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
    return { nodes, links, routes, routeBounds, directCount: direct.size, ancestorCount: ids.length - direct.size, missingCount: missing.size, hasCycle };
}

type Point = { x: number; y: number };
type Port = { key: string; node: IdentityGraphNode; other: IdentityGraphNode; side: "top" | "bottom" };
export type IdentityGraphRoute = { id: string; d: string; points: Point[] };

function roundedPath(points: Point[]) {
    const clean = points.filter((point, i) => i === 0 || point.x !== points[i - 1].x || point.y !== points[i - 1].y);
    const at = (p: Point) => `${p.x} ${p.y}`;
    let d = `M ${at(clean[0])}`;
    for (let i = 1; i < clean.length - 1; i++) {
        const a = clean[i - 1], b = clean[i], c = clean[i + 1];
        const ab = Math.hypot(b.x-a.x,b.y-a.y), bc = Math.hypot(c.x-b.x,c.y-b.y);
        const r = Math.min(10, ab / 2, bc / 2);
        const before = { x:b.x+(a.x-b.x)*r/ab, y:b.y+(a.y-b.y)*r/ab };
        const after = { x:b.x+(c.x-b.x)*r/bc, y:b.y+(c.y-b.y)*r/bc };
        d += ` L ${at(before)} Q ${at(b)} ${at(after)}`;
    }
    return `${d} L ${at(clean[clean.length-1])}`;
}

/** Separate ports, local bend lanes and inter-card corridors; no canvas-wide shared bus. */
export function identityGraphRoutes(nodes: readonly IdentityGraphNode[], links: readonly IdentityGraphLink[], pitch = 226): IdentityGraphRoute[] {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const rows = new Map<number, IdentityGraphNode[]>();
    for (const n of nodes) rows.set(n.level, [...(rows.get(n.level) ?? []), n]);
    for (const row of rows.values()) row.sort((a,b) => a.x-b.x);
    const ports = new Map<string, Port[]>(), positions = new Map<string, Point>();
    const center = (node: IdentityGraphNode) => node.x+node.width/2;
    const add = (port: Port) => {
        const key = JSON.stringify([port.node.id,port.side]);
        ports.set(key,[...(ports.get(key) ?? []),port]);
    };
    for (const link of links) {
        const a=byId.get(link.from)!, b=byId.get(link.to)!;
        add({key:link.id+":from",node:a,other:b,side:a.level<=b.level?"bottom":"top"});
        add({key:link.id+":to",node:b,other:a,side:b.level<=a.level?"bottom":"top"});
    }
    for (const bucket of ports.values()) {
        bucket.sort((a,b)=>center(a.other)-center(b.other)||a.key.localeCompare(b.key));
        bucket.forEach((port,i)=>{
            const n=port.node;
            positions.set(port.key,{ x: n.x+20+(n.width-40)*(i+1)/(bucket.length+1), y: n.y+(port.side==="bottom"?n.height:0) });
        });
    }
    // Allocate separate horizontal tracks per empty band for non-adjacent links.
    const bands=new Map<number,string[]>();
    for(const link of links){
        const a=byId.get(link.from)!,b=byId.get(link.to)!;
        const low=Math.min(a.level,b.level), high=Math.max(a.level,b.level);
        if(high-low===1) continue;
        for(let band=low;band<Math.max(low+1,high);band++) bands.set(band,[...(bands.get(band)??[]),link.id]);
    }
    const height=nodes[0]?.height??116;
    const lane=(level:number,id:string)=>{
        const ids=bands.get(level)??[id];
        return level*pitch+height+20+(pitch-height-40)*(ids.indexOf(id)+1)/(ids.length+1);
    };
    const usage=new Map<string,number>();
    function corridor(level:number,desired:number) {
        const row=rows.get(level)??[];
        if(!row.length) return desired;
        const choices=[row[0].x-18,row[row.length-1].x+row[row.length-1].width+18];
        for(let i=1;i<row.length;i++){
            const l=row[i-1].x+row[i-1].width,r=row[i].x;
            for(const fraction of [.3,.5,.7]) choices.push(l+(r-l)*fraction);
        }
        const cost=(x:number)=>Math.abs(x-desired)+(usage.get(JSON.stringify([level,x]))??0)*28;
        choices.sort((a,b)=>cost(a)-cost(b)||a-b);
        const x=choices[0],key=JSON.stringify([level,x]);
        usage.set(key,(usage.get(key)??0)+1);return x;
    }
    return links.map(link=>{
        const a=byId.get(link.from)!, b=byId.get(link.to)!;
        const from=positions.get(link.id+":from")!,to=positions.get(link.id+":to")!;
        if(a.level===b.level){
            const y=lane(a.level,link.id);
            const points=[from,{x:from.x,y},{x:to.x,y},to];
            return {id:link.id,points,d:roundedPath(points)};
        }
        const ascending=a.level>b.level;
        const start=ascending?to:from,end=ascending?from:to;
        const low=Math.min(a.level,b.level),high=Math.max(a.level,b.level);
        if(high-low===1){
            const mid=(start.y+end.y)/2;
            const points=[from,{x:from.x,y:mid},{x:to.x,y:mid},to];
            return {id:link.id,points,d:`M ${from.x} ${from.y} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}`};
        }
        const points:Point[]=[start];
        let x=start.x;
        for(let level=low;level<high;level++){
            const y=lane(level,link.id);
            points.push({x,y});
            x=level+1===high?end.x:corridor(level+1,start.x+(end.x-start.x)*(level+1-low)/(high-low));
            points.push({x,y});
        }
        points.push(end);
        if(ascending) points.reverse();
        return {id:link.id,points,d:roundedPath(points)};
    });
}
