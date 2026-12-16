import type { CanvasPoint } from "../../model/types";

export type GraphCommand = { kind: "layout" | "fit" | "focus" | "collapse"; sequence: number; id?: string };
export type SemanticZoom = "overview" | "structure" | "detail";
export interface GraphLink { id: string; from: string; to: string }
export interface GraphNodeRect extends CanvasPoint { id: string; width: number; height: number; tone?: string }
export function semanticZoom(zoom: number): SemanticZoom {
    return zoom < 0.4 ? "overview" : zoom < 0.9 ? "structure" : "detail";
}
export function semanticTone(type: string): string {
    return type === "GROUP" ? "group" : type === "ACTION" ? "action" : type === "DATA_SCOPE" ? "scope" : "panel";
}

/** Follow actual ancestors and direct outgoing relationships; not an entitlement computation. */
export function graphFocus(ids: readonly string[], links: readonly GraphLink[]) {
    const selected = new Set(ids);
    const nodes = new Set(ids), edges = new Set<string>();
    const queue = [...ids];
    for (let i = 0; i < queue.length; i++) {
        for (const link of links) if (link.to === queue[i]) {
            edges.add(link.id);
            if (!nodes.has(link.from)) { nodes.add(link.from); queue.push(link.from); }
        }
    }
    for (const link of links) if (selected.has(link.from)) { nodes.add(link.to); edges.add(link.id); }
    return { nodes, edges };
}

/** A child is hidden only when every incoming branch is cut. Preserve shared DAG children. */
export function visibleGraphIds(ids: readonly string[], links: readonly GraphLink[], collapsed: ReadonlySet<string>) {
    const all = new Set(ids), incoming = new Map<string, string[]>();
    for (const link of links) if (all.has(link.from) && all.has(link.to)) incoming.set(link.to, [...(incoming.get(link.to) ?? []), link.from]);
    const hidden = new Set<string>();
    let changed = true;
    while (changed) {
        changed = false;
        for (const id of ids) {
            const parents = incoming.get(id);
            if (!hidden.has(id) && parents?.length && parents.every(parent => hidden.has(parent) || collapsed.has(parent))) {
                hidden.add(id); changed = true;
            }
        }
    }
    return new Set(ids.filter(id => !hidden.has(id)));
}

/** Stable layered layout for trees and DAGs; malformed cycles remain distinct on the last layer. */
export function hierarchicalLayout(ids: readonly string[], links: readonly GraphLink[], column = 390, row = 170) {
    const all = new Set(ids), incoming = new Map(ids.map(id => [id, 0])), depth = new Map(ids.map(id => [id, 0]));
    const out = new Map<string, string[]>();
    for (const link of links) if (all.has(link.from) && all.has(link.to)) {
        incoming.set(link.to, (incoming.get(link.to) ?? 0) + 1);
        out.set(link.from, [...(out.get(link.from) ?? []), link.to]);
    }
    const queue = ids.filter(id => incoming.get(id) === 0);
    for (let i = 0; i < queue.length; i++) for (const child of out.get(queue[i]) ?? []) {
        depth.set(child, Math.max(depth.get(child) ?? 0, (depth.get(queue[i]) ?? 0) + 1));
        const count = (incoming.get(child) ?? 1) - 1;
        incoming.set(child, count);
        if (!count) queue.push(child);
    }
    const max = Math.max(0, ...depth.values()), rows = new Map<number, number>();
    const result: Record<string, CanvasPoint> = {};
    for (const id of ids) {
        const d = incoming.get(id) ? max + 1 : depth.get(id) ?? 0;
        const index = rows.get(d) ?? 0;
        rows.set(d, index + 1);
        result[id] = { x: 80 + d * column, y: 120 + index * row };
    }
    return result;
}

export function graphBounds(nodes: readonly GraphNodeRect[]) {
    if (!nodes.length) return { x: 0, y: 0, width: 1, height: 1 };
    const x = Math.min(...nodes.map(n => n.x)), y = Math.min(...nodes.map(n => n.y));
    return { x, y, width: Math.max(1, ...nodes.map(n => n.x + n.width - x)), height: Math.max(1, ...nodes.map(n => n.y + n.height - y)) };
}
export function fitGraph(nodes: readonly GraphNodeRect[], viewport: { x?: number; y?: number; width: number; height: number }, min = 0.25, max = 2.25) {
    if (!nodes.length || viewport.width <= 0 || viewport.height <= 0) return null;
    const b = graphBounds(nodes);
    const zoom = Math.min(max, Math.max(min, Math.min(Math.max(1, viewport.width - 80) / b.width, Math.max(1, viewport.height - 80) / b.height)));
    return { zoom, pan: { x: (viewport.x ?? 0) + viewport.width / 2 - (b.x + b.width / 2) * zoom, y: (viewport.y ?? 0) + viewport.height / 2 - (b.y + b.height / 2) * zoom } };
}
export function usableGraphViewport(viewport: HTMLElement) {
    const rect = viewport.getBoundingClientRect();
    const parent = viewport.parentElement;
    const left = parent?.querySelector<HTMLElement>('[data-graph-overlay="left"]');
    const right = parent?.querySelector<HTMLElement>('[data-graph-overlay="right"]');
    const x = left?.getBoundingClientRect().width || 0;
    const r = right?.getBoundingClientRect().width || 0;
    return { x, y: 0, width: Math.max(1, rect.width - x - r), height: rect.height };
}
