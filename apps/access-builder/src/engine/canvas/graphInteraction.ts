import type { CanvasPoint, NavigationResource } from "../../model/types";

/** The same mouse contract is shared by the Access and Navigation graphs. */
export function isGraphSelectionModifier(event: { ctrlKey: boolean; metaKey: boolean }) {
    return event.ctrlKey || event.metaKey;
}
export function isGraphMarqueeGesture(event: { button: number; pointerType: string }) {
    return event.pointerType === "mouse" && event.button === 2;
}
export interface GraphRect { left: number; top: number; right: number; bottom: number; }
export function selectionRect(start: CanvasPoint, end: CanvasPoint): GraphRect {
    return { left: Math.min(start.x, end.x), top: Math.min(start.y, end.y), right: Math.max(start.x, end.x), bottom: Math.max(start.y, end.y) };
}
export function selectIntersecting(rect: GraphRect, nodes: { id: string; rect: GraphRect }[], base: string[] = []): string[] {
    return [...new Set([...base, ...nodes.filter(({ rect: n }) => rect.left <= n.right && rect.right >= n.left && rect.top <= n.bottom && rect.bottom >= n.top).map(n => n.id)])];
}
export function moveSelection(start: Record<string, CanvasPoint>, dx: number, dy: number, zoom: number): Record<string, CanvasPoint> {
    if (!Number.isFinite(zoom) || zoom <= 0) return {};
    return Object.fromEntries(Object.entries(start).map(([id, p]) => [id, { x: Math.round(p.x + dx / zoom), y: Math.round(p.y + dy / zoom) }]));
}
export function isProtectedResource(resource: NavigationResource): boolean {
    return Boolean(resource.context?.system || resource.meta?.system || resource.context?.public || resource.meta?.public || resource.context?.alwaysVisible || resource.meta?.alwaysVisible);
}
export function detachableResources(resources: NavigationResource[], ids: string[]): NavigationResource[] {
    const selected = new Set(ids);
    return resources.filter(r => selected.has(r._id) && r.status === "ACTIVE" && !!r.parentKey && !isProtectedResource(r));
}
export interface ResourceTreeRow { resource: NavigationResource; depth: number; hasChildren: boolean; }
/** Stable hierarchy by app/key; preserve orphan and cyclic resources in the explorer. */
export function resourceTree(resources: NavigationResource[], collapsed: ReadonlySet<string>, query: string): ResourceTreeRow[] {
    const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = normalize(query.trim());
    const ordered = [...resources].sort((a,b) => a.appId.localeCompare(b.appId) || (a.order ?? 0)-(b.order ?? 0) || a.name.localeCompare(b.name) || a._id.localeCompare(b._id));
    const byKey = new Map(ordered.map(r => [`${r.appId}:${r.key}`, r]));
    const children = new Map<string, NavigationResource[]>();
    const roots: NavigationResource[] = [];
    for (const r of ordered) {
        const parent = r.parentKey ? byKey.get(`${r.appId}:${r.parentKey}`) : undefined;
        if (!parent || parent._id === r._id) roots.push(r);
        else children.set(parent._id, [...(children.get(parent._id) ?? []), r]);
    }
    const visible = new Set<string>();
    if (q) for (const r of ordered) {
        if (!normalize(`${r.name} ${r.appId} ${r.key} ${r.type} ${r.permission} ${r.context?.route ?? r.route ?? ""}`).includes(q)) continue;
        let current: NavigationResource | undefined = r;
        while (current && !visible.has(current._id)) {
            visible.add(current._id);
            current = current.parentKey ? byKey.get(`${current.appId}:${current.parentKey}`) : undefined;
        }
    }
    const visited = new Set<string>(), rows: ResourceTreeRow[] = [];
    const visit = (r: NavigationResource, depth: number, hidden = false) => {
        if (visited.has(r._id)) return;
        visited.add(r._id);
        const descendants = children.get(r._id) ?? [];
        if (!hidden && (!q || visible.has(r._id))) rows.push({ resource: r, depth, hasChildren: descendants.length > 0 });
        for (const child of descendants) visit(child, depth + 1, hidden || (!q && collapsed.has(r._id)));
    };
    roots.forEach(r => visit(r, 0));
    ordered.forEach(r => visit(r, 0));
    return rows;
}
