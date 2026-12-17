import {
    memo,
    useCallback,
    useEffect,
    useMemo,
    useLayoutEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
    type MouseEvent as ReactMouseEvent,
} from "react";
import { FDBox, FDIconButton, FDConfirmationDialog } from "@nex/fd-ui";
import {
    MdAccountTree,
    MdArticle,
    MdBolt,
    MdDataObject,
    MdFolder,
    MdLink,
    MdLinkOff,
    MdOpenWith,
    MdTune,
    MdDeleteOutline,
    MdBlock,
} from "react-icons/md";
import type { CanvasPoint, NavigationResource, ObjectIdString } from "../model/types";
import { GraphMinimap } from "./GraphMinimap";
import { semanticZoom, semanticTone, graphFocus, visibleGraphIds, hierarchicalLayout, fitGraph, usableGraphViewport, type GraphCommand } from "../engine/canvas/semanticGraph";
import type { CanvasMode } from "./OrganizationCanvas";
import { useCanvasSelection } from "../engine/canvas/useCanvasSelection";
import { normalizeCanvasPoint, normalizeCanvasPositions } from "../engine/canvas/layout";
import { renderNavigationIcon } from "../engine/icons/navigationIconCatalog";
import { detachableResources, isProtectedResource, isGraphMarqueeGesture, isGraphSelectionModifier, moveSelection, selectIntersecting, selectionRect, type GraphRect } from "../engine/canvas/graphInteraction";

interface Props {
    resources: NavigationResource[];
    selectedResourceId: ObjectIdString | null;
    mode: CanvasMode;
    zoom: number;
    viewportResetSignal?: number;
    command?: GraphCommand | null;
    layoutPositions?: Record<ObjectIdString, CanvasPoint>;
    onZoomChange: (zoom: number) => void;
    onSelectResources: (ids: ObjectIdString[], openProperties?: boolean) => void;
    explorerRequest: { id: string; sequence: number } | null;
    onOpenProperties: () => void;
    onDisableResource: (id: string) => void;
    busy: boolean;
    onSetParent: (parentResourceId: ObjectIdString, childResourceId: ObjectIdString) => void;
    onClearParent: (resourceId: ObjectIdString) => void;
    onLayoutPositionsChange?: (positions: Record<ObjectIdString, CanvasPoint>) => void;
}

interface Point { x: number; y: number; }
interface DragState {
    pointerId: number;
    previousSelection: string[];
    toggle: boolean;
    toggleOnly: boolean;
    primaryId: ObjectIdString;
    draggedIds: ObjectIdString[];
    startClientX: number;
    startClientY: number;
    startPositions: Record<ObjectIdString, Point>;
    hasMoved: boolean;
}
interface PanState {
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    hasMoved: boolean;
    clearOnClick: boolean;
}
interface MarqueeState { pointerId: number; start: Point; base: string[]; previousSelection: string[]; nodes: { id: string; rect: GraphRect }[]; hasMoved: boolean; }
interface ActionRequest { kind: "detach" | "disable"; resources: { id: string; parentKey: string | null; appId: string; key: string }[]; }
interface ConnectionTopology {
    id: string;
    parentId: ObjectIdString;
    childId: ObjectIdString;
    parent: NavigationResource;
    child: NavigationResource;
}

const nodeWidth = 302;
const nodeHeight = 124;
const minZoom = 0.25;
const maxZoom = 2.25;

function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

function clampZoom(value: number) {
    if (!Number.isFinite(value)) return 1;
    return Math.min(maxZoom, Math.max(minZoom, Number(value.toFixed(3))));
}

function getDepth(resource: NavigationResource, byKey: Map<string, NavigationResource>, seen = new Set<string>()): number {
    const parentKey = resource.parentKey || null;
    if (!parentKey) return 0;
    const parentMapKey = `${resource.appId}:${parentKey}`;
    if (seen.has(parentMapKey)) return 0;
    seen.add(parentMapKey);
    const parent = byKey.get(parentMapKey);
    if (!parent) return 0;
    return 1 + getDepth(parent, byKey, seen);
}

function computeInitialPosition(resource: NavigationResource, index: number, byKey: Map<string, NavigationResource>): Point {
    const depth = getDepth(resource, byKey);
    const appOffset = resource.appId === "shell" ? 0 : resource.appId === "legacy" ? 120 : 220;
    return {
        x: 90 + depth * 410 + appOffset,
        y: 180 + (index % 7) * 154 + Math.floor(index / 7) * 160,
    };
}

function buildPath(parent: Point, child: Point) {
    const parentCenterY = parent.y + nodeHeight / 2;
    const childCenterY = child.y + nodeHeight / 2;
    const parentCenterX = parent.x + nodeWidth / 2;
    const childCenterX = child.x + nodeWidth / 2;
    const childIsRight = childCenterX >= parentCenterX;

    const start = childIsRight
        ? { x: parent.x + nodeWidth + 6, y: parentCenterY }
        : { x: parent.x - 6, y: parentCenterY };
    const end = childIsRight
        ? { x: child.x - 8, y: childCenterY }
        : { x: child.x + nodeWidth + 8, y: childCenterY };
    const direction = childIsRight ? 1 : -1;
    const control = Math.max(84, Math.abs(end.x - start.x) * 0.45);

    return `M ${start.x} ${start.y} C ${start.x + control * direction} ${start.y}, ${end.x - control * direction} ${end.y}, ${end.x} ${end.y}`;
}

function canBeParent(resource: NavigationResource) {
    return resource.type === "GROUP" || resource.type === "PANEL";
}

function reconcileOrphanLayoutPositions(
    resources: NavigationResource[],
    layoutPositions?: Record<ObjectIdString, CanvasPoint>,
): Record<ObjectIdString, CanvasPoint> | undefined {
    if (!layoutPositions || Object.keys(layoutPositions).length === 0) return layoutPositions;

    const resourceIds = new Set(resources.map((resource) => resource._id));
    const directMatches = resources.filter((resource) => layoutPositions[resource._id]).length;

    if (directMatches > 0) return layoutPositions;

    const orphanPositions = Object.entries(layoutPositions)
        .filter(([id]) => !resourceIds.has(id))
        .map(([, point]) => point)
        .filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y));

    // Defensive migration path: early fallback navigation resources used volatile ObjectIds.
    // When the DB/resource identity becomes stable, remap the old layout by the same
    // rendered order once; the next publish persists the layout using durable IDs.
    if (orphanPositions.length !== resources.length) return layoutPositions;

    return resources.reduce<Record<ObjectIdString, CanvasPoint>>((acc, resource, index) => {
        const point = orphanPositions[index];
        if (point) acc[resource._id] = { x: Math.round(point.x), y: Math.round(point.y) };
        return acc;
    }, {});
}

function resourceIcon(resource: NavigationResource) {
    const customIcon = renderNavigationIcon(resource.context?.presentation?.icon ?? resource.meta?.icon, "h-[20px] w-[20px]");
    if (customIcon) return customIcon;
    if (resource.type === "GROUP") return <MdFolder />;
    if (resource.type === "ACTION") return <MdBolt />;
    if (resource.type === "DATA_SCOPE") return <MdDataObject />;
    return <MdArticle />;
}

function resourceLabel(type: string) {
    if (type === "GROUP") return "Gruppo menu";
    if (type === "PANEL") return "Pannello";
    if (type === "ACTION") return "Azione";
    if (type === "DATA_SCOPE") return "Data scope";
    return type;
}

export function NavigationResourcesCanvas({
    resources,
    selectedResourceId,
    mode,
    zoom,
    viewportResetSignal = 0,
    command,
    layoutPositions,
    onZoomChange,
    onSelectResources,
    explorerRequest,
    onOpenProperties,
    onDisableResource,
    busy,
    onSetParent,
    onClearParent,
    onLayoutPositionsChange,
}: Props) {
    const activeResources = useMemo(() => {
        const map = new Map(resources.map(item => [`${item.appId}:${item.key}`, item]));
        return resources.filter(resource => resource.status !== "DISABLED").slice().sort((a,b) =>
            (a.appId || "").localeCompare(b.appId || "") || getDepth(a,map) - getDepth(b,map) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
    }, [resources]);
    const activeResourceIds = useMemo(() => new Set(activeResources.map((resource) => resource._id)), [activeResources]);
    const reconciledLayoutPositions = useMemo(
        () => reconcileOrphanLayoutPositions(activeResources, layoutPositions),
        [activeResources, layoutPositions],
    );
    const selection = useCanvasSelection();

    const byKey = useMemo(() => {
        const map = new Map<string, NavigationResource>();
        for (const resource of activeResources) map.set(`${resource.appId}:${resource.key}`, resource);
        return map;
    }, [activeResources]);

    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const commandRef = useRef<number | null>(null);
    const [positions, setPositions] = useState<Record<string, Point>>({});
    const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
    const [linkSourceId, setLinkSourceId] = useState<ObjectIdString | null>(null);
    const positionsRef = useRef<Record<string, Point>>({});
    const panRef = useRef<Point>({ x: 0, y: 0 });
    const viewportRef = useRef<HTMLElement | null>(null);
    const dragRef = useRef<DragState | null>(null);
    const panRefState = useRef<PanState | null>(null);
    const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
    const pathRefs = useRef<Map<string, SVGPathElement>>(new Map());
    const hitPathRefs = useRef<Map<string, SVGPathElement>>(new Map());
    const connectionsRef = useRef<ConnectionTopology[]>([]);
    const frameRef = useRef<number | null>(null);
    const pendingDragRef = useRef<Record<string, Point> | null>(null);
    const marqueeRef = useRef<MarqueeState | null>(null);
    const [marquee, setMarquee] = useState<GraphRect | null>(null);
    const [actionAnchor, setActionAnchor] = useState<Point | null>(null);
    const [actionPosition, setActionPosition] = useState<Point>({ x: 0, y: 0 });
    const actionBarRef = useRef<HTMLDivElement | null>(null);
    const [actionRequest, setActionRequest] = useState<ActionRequest | null>(null);
    const [spaceHeld, setSpaceHeld] = useState(false);
    const spaceRef = useRef(false);
    const explorerSequenceRef = useRef<number | null>(null);
    const selectionRef = useRef<string[]>([]);
    const selectRef = useRef(onSelectResources);
    selectRef.current = onSelectResources;
    const assignSelection = useCallback((ids: string[], notify = true, openProperties = true) => {
        selectionRef.current = ids;
        selection.setMany(ids);
        if (notify) selectRef.current(ids, openProperties);
    }, [selection.setMany]);

    useEffect(() => {
        setPositions((current) => {
            let changed = false;
            const next = { ...current };
            const validIds = new Set(activeResources.map((resource) => resource._id));
            activeResources.forEach((resource, index) => {
                const saved = normalizeCanvasPoint(reconciledLayoutPositions?.[resource._id]);

                const desired =
                    saved ??
                    next[resource._id] ??
                    computeInitialPosition(resource, index, byKey);
                    
                if (!next[resource._id] || next[resource._id].x !== desired.x || next[resource._id].y !== desired.y) {
                    next[resource._id] = desired;
                    changed = true;
                }
            });
            for (const id of Object.keys(next)) {
                if (!validIds.has(id)) {
                    delete next[id];
                    changed = true;
                }
            }
            return changed ? next : current;
        });
    }, [activeResources, byKey, reconciledLayoutPositions]);

    useEffect(() => {
        positionsRef.current = positions;
    }, [positions]);
    useEffect(() => { panRef.current = pan; }, [pan]);
    useEffect(() => {
        if (mode !== "connect") setLinkSourceId(null);
    }, [mode]);

    useEffect(() => {
        const ids = selectionRef.current;
        const next = ids.filter(id => activeResourceIds.has(id));
        if (next.length !== ids.length) {
            assignSelection(next);
            setActionAnchor(null);
        }
    }, [activeResourceIds, assignSelection]);

    // Explorer may select a disabled resource (properties only), and creation may select a new ID.
    useEffect(() => {
        const id = selectedResourceId;
        if (id && !selectionRef.current.includes(id)) {
            assignSelection(activeResourceIds.has(id) ? [id] : [], false);
            setActionAnchor(null);
        }
    }, [selectedResourceId, activeResourceIds, assignSelection]);

    useEffect(() => {
        if (!explorerRequest || explorerSequenceRef.current === explorerRequest.sequence) return;
        const viewport = viewportRef.current;
        const node = nodeRefs.current.get(explorerRequest.id);
        if (!viewport || !node) {
            if (viewport && !node && activeResourceIds.has(explorerRequest.id) && collapsed.size) setCollapsed(new Set());
            if (!activeResourceIds.has(explorerRequest.id)) {
                explorerSequenceRef.current = explorerRequest.sequence;
                assignSelection([], false);
                setActionAnchor(null);
            }
            return;
        }
        const point = positions[explorerRequest.id];
        if (!point) return;
        explorerSequenceRef.current = explorerRequest.sequence;
        assignSelection([explorerRequest.id], false);
        const rect = usableGraphViewport(viewport);
        // Focus the existing world coordinate without mutating persisted layout.
        const nextPan = { x: rect.x + rect.width / 2 - (point.x + nodeWidth / 2) * zoom, y: rect.height / 2 - (point.y + nodeHeight / 2) * zoom };
        panRef.current = nextPan;
        setPan(nextPan);
        setActionAnchor(null);
    }, [explorerRequest, positions, activeResourceIds, assignSelection, zoom, collapsed]);

    const canvasSize = useMemo(() => {
        const maxX = Math.max(1900, ...activeResources.map((resource, index) => {
            const point = positions[resource._id] ?? computeInitialPosition(resource, index, byKey);
            return point.x + nodeWidth + 680;
        }));
        const maxY = Math.max(1300, ...activeResources.map((resource, index) => {
            const point = positions[resource._id] ?? computeInitialPosition(resource, index, byKey);
            return point.y + nodeHeight + 520;
        }));
        return { width: maxX, height: maxY };
    }, [activeResources, byKey, positions]);

    const connectionTopology = useMemo<ConnectionTopology[]>(() => activeResources.flatMap((resource) => {
        if (!resource.parentKey) return [];
        const parent = byKey.get(`${resource.appId}:${resource.parentKey}`);
        if (!parent) return [];
        return [{
            id: `${parent._id}:${resource._id}`,
            parentId: parent._id,
            childId: resource._id,
            parent,
            child: resource,
        }];
    }), [activeResources, byKey]);

    const links = useMemo(() => connectionTopology.map(c => ({ id: c.id, from: c.parentId, to: c.childId })), [connectionTopology]);
    const visibleIds = useMemo(() => visibleGraphIds(activeResources.map(r => r._id), links, collapsed), [activeResources, links, collapsed]);
    const focus = useMemo(() => graphFocus(selection.selectedIds, links), [selection.selectedIds, links]);
    const tier = semanticZoom(zoom);
    const mapNodes = useMemo(() => activeResources.map((r, index) => ({
        id: r._id, ...(positions[r._id] ?? computeInitialPosition(r,index,byKey)), width: nodeWidth, height: nodeHeight, tone: semanticTone(r.type),
    })).filter(r => visibleIds.has(r.id)), [activeResources, visibleIds, positions, byKey]);
    const centerAt = (point: Point) => {
        if (!viewportRef.current || dragRef.current || panRefState.current || marqueeRef.current) return;
        const v = usableGraphViewport(viewportRef.current);
        const next = { x: v.x + v.width/2 - point.x*zoom, y: v.height/2 - point.y*zoom };
        panRef.current = next; setPan(next); setActionAnchor(null);
    };
    const fit = (nodes = mapNodes) => {
        if (!viewportRef.current || dragRef.current || panRefState.current || marqueeRef.current) return;
        const next = fitGraph(nodes, usableGraphViewport(viewportRef.current));
        if (next) { panRef.current = next.pan; setPan(next.pan); onZoomChange(next.zoom); setActionAnchor(null); }
    };
    useEffect(() => {
        if (!command || commandRef.current === command.sequence || busy || actionRequest || dragRef.current || panRefState.current || marqueeRef.current) return;
        commandRef.current = command.sequence;
        if (command.kind === "layout") {
            const next = hierarchicalLayout(activeResources.map(r => r._id), links);
            positionsRef.current = next; setPositions(next); onLayoutPositionsChange?.(next);
            fit(mapNodes.map(n => ({ ...n, ...next[n.id] })));
        } else if (command.kind === "fit") fit();
        else if (command.kind === "focus") fit(mapNodes.filter(n => command.id ? n.id === command.id : focus.nodes.has(n.id)));
        else if (command.kind === "collapse" && selection.selectedIds.length === 1) {
            const id = selection.selectedIds[0];
            if (!links.some(l => l.from === id)) return;
            setCollapsed(old => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next; });
        }
    }, [command, busy, actionRequest, activeResources, links, mapNodes, focus, selection.selectedIds]);
    useEffect(() => {
        connectionsRef.current = connectionTopology;
    }, [connectionTopology]);

    const updateConnectedPathsForNodes = useCallback((nodeIds: Iterable<string>) => {
        const affected = new Set(nodeIds);
        for (const connection of connectionsRef.current) {
            if (!affected.has(connection.parentId) && !affected.has(connection.childId)) continue;
            const parentPoint = positionsRef.current[connection.parentId];
            const childPoint = positionsRef.current[connection.childId];
            if (!parentPoint || !childPoint) continue;
            const nextPath = buildPath(parentPoint, childPoint);
            pathRefs.current.get(connection.id)?.setAttribute("d", nextPath);
            hitPathRefs.current.get(connection.id)?.setAttribute("d", nextPath);
        }
    }, []);

    const scheduleNodeTransforms = useCallback((nextPositions: Record<string, Point>) => {
        pendingDragRef.current = {
            ...(pendingDragRef.current ?? {}),
            ...nextPositions,
        };
        if (frameRef.current !== null) return;
        frameRef.current = window.requestAnimationFrame(() => {
            frameRef.current = null;
            const pending = pendingDragRef.current;
            pendingDragRef.current = null;
            if (!pending) return;
            const affectedIds = Object.keys(pending);
            for (const [id, point] of Object.entries(pending)) {
                positionsRef.current[id] = { x: point.x, y: point.y };
                const el = nodeRefs.current.get(id);
                if (el) el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
            }
            updateConnectedPathsForNodes(affectedIds);
        });
    }, [updateConnectedPathsForNodes]);

    const flushPendingNodeTransforms = useCallback(() => {
        if (frameRef.current !== null) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        }

        const pending = pendingDragRef.current;
        pendingDragRef.current = null;
        if (!pending) return;

        const affectedIds = Object.keys(pending);
        for (const [id, point] of Object.entries(pending)) {
            positionsRef.current[id] = { x: point.x, y: point.y };
            const el = nodeRefs.current.get(id);
            if (el) el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
        }
        updateConnectedPathsForNodes(affectedIds);
    }, [updateConnectedPathsForNodes]);

    useEffect(() => () => {
        if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
        pendingDragRef.current = null;
    }, []);

    const commitPositions = useCallback(() => {
        flushPendingNodeTransforms();
        const next = normalizeCanvasPositions(positionsRef.current);
        positionsRef.current = next;
        setPositions(next);
        onLayoutPositionsChange?.(next);
    }, [flushPendingNodeTransforms, onLayoutPositionsChange]);

    const handleWheel = useCallback((event: WheelEvent) => {
        if (actionRequest || dragRef.current || panRefState.current || marqueeRef.current) return;
        const target = event.target;
        if (!(target instanceof Element) || !viewportRef.current?.contains(target) || target.closest("[data-canvas-interactive]")) return;
        if (event.cancelable) event.preventDefault();
        setActionAnchor(null);
        const viewport = viewportRef.current;
        if (!viewport) return;
        const rect = viewport.getBoundingClientRect();
        const nextZoom = clampZoom(zoom * (event.deltaY > 0 ? 0.92 : 1.08));
        if (nextZoom === zoom) return;
        const cursor = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        const world = {
            x: (cursor.x - panRef.current.x) / zoom,
            y: (cursor.y - panRef.current.y) / zoom,
        };
        const nextPan = {
            x: cursor.x - world.x * nextZoom,
            y: cursor.y - world.y * nextZoom,
        };
        setPan(nextPan);
        panRef.current = nextPan;
        onZoomChange(nextZoom);
    }, [onZoomChange, zoom, actionRequest]);

    // React delegates wheel events through a passive listener. Bind only the graph
    // viewport natively so graph zoom can cancel scrolling without affecting overlays.
    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;
        viewport.addEventListener("wheel", handleWheel, { passive: false });
        return () => viewport.removeEventListener("wheel", handleWheel);
    }, [handleWheel]);

    const localPoint = (event: { clientX: number; clientY: number }): Point => {
        const rect = viewportRef.current?.getBoundingClientRect();
        return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
    };
    const boundedPoint = (event: { clientX: number; clientY: number }): Point => {
        const p = localPoint(event), viewport = viewportRef.current;
        return { x: Math.max(0, Math.min(viewport?.clientWidth ?? p.x, p.x)), y: Math.max(0, Math.min(viewport?.clientHeight ?? p.y, p.y)) };
    };
    const showActions = (point: Point, ids: string[]) => setActionAnchor(ids.length ? point : null);
    const selectionMode = mode === "move" || mode === "multi-select";
    const beginPan = (event: ReactPointerEvent<HTMLElement>) => {
        setActionAnchor(null);
        panRefState.current = { pointerId: event.pointerId, startClientX: event.clientX, startClientY: event.clientY,
            startX: panRef.current.x, startY: panRef.current.y, hasMoved: false, clearOnClick: event.button === 0 && !spaceRef.current };
        viewportRef.current?.focus({ preventScroll: true });
        viewportRef.current?.setPointerCapture(event.pointerId);
    };
    const handleBackgroundPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
        if ((event.button !== 0 && event.button !== 1 && !isGraphMarqueeGesture(event)) || !event.isPrimary && event.pointerType !== "mouse") return;
        if (busy || actionRequest) return;
        if ((event.target as Element).closest("[data-nav-node='true'],[data-canvas-interactive]")) return;
        if (dragRef.current || panRefState.current || marqueeRef.current) return;
        viewportRef.current?.focus({ preventScroll: true });
        setActionAnchor(null);
        if (spaceRef.current || event.button === 1 || (event.button === 0 && !(event.pointerType === "touch" && mode === "multi-select"))) {
            event.preventDefault();
            beginPan(event);
            return;
        }
        event.preventDefault();
        const start = boundedPoint(event);
        const previousSelection = [...selectionRef.current];
        // Layout is stable while a marquee is active; read each transformed DOM bound once.
        const viewport = viewportRef.current?.getBoundingClientRect();
        const nodes = viewport ? activeResources.flatMap(r => {
            const el = nodeRefs.current.get(r._id);
            if (!el) return [];
            const b = el.getBoundingClientRect();
            return [{ id: r._id, rect: { left: b.left - viewport.left, right: b.right - viewport.left, top: b.top - viewport.top, bottom: b.bottom - viewport.top } }];
        }) : [];
        marqueeRef.current = { pointerId: event.pointerId, start, previousSelection, nodes,
            base: event.shiftKey || isGraphSelectionModifier(event) ? previousSelection : [], hasMoved: false };
        viewportRef.current?.setPointerCapture(event.pointerId);
    };
    const handleNodePointerDown = (event: ReactPointerEvent<HTMLElement>, resource: NavigationResource) => {
        event.stopPropagation();
        if (event.button !== 0 && event.button !== 1 && !isGraphMarqueeGesture(event)) return;
        if (busy || actionRequest || (!event.isPrimary && event.pointerType !== "mouse")) return;
        if (dragRef.current || panRefState.current || marqueeRef.current) return;
        if (spaceRef.current || event.button === 1) { event.preventDefault(); beginPan(event); return; }
        if (!selectionMode || !positionsRef.current[resource._id]) return;
        event.preventDefault();
        viewportRef.current?.focus({ preventScroll: true });
        const previousSelection = [...selectionRef.current];
        const toggleOnly = isGraphSelectionModifier(event);
        const toggle = toggleOnly || event.shiftKey || (mode === "multi-select" && event.button === 0);
        const draggedIds = previousSelection.includes(resource._id) ? previousSelection : [resource._id];
        const startPositions: Record<string, Point> = {};
        for (const id of draggedIds) if (positionsRef.current[id]) startPositions[id] = { ...positionsRef.current[id] };
        setActionAnchor(null);
        dragRef.current = { pointerId: event.pointerId, primaryId: resource._id, previousSelection, toggle, toggleOnly,
            draggedIds: Object.keys(startPositions), startPositions, startClientX: event.clientX, startClientY: event.clientY, hasMoved: false };
        viewportRef.current?.setPointerCapture(event.pointerId);
    };
    const marqueeIds = (gesture: MarqueeState, end: Point) => selectIntersecting(selectionRect(gesture.start, end), gesture.nodes, gesture.base);
    const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
        const drag = dragRef.current;
        if (drag?.pointerId === event.pointerId) {
            if (drag.toggleOnly) return;
            const dx = event.clientX - drag.startClientX, dy = event.clientY - drag.startClientY;
            if (!drag.hasMoved && Math.hypot(dx, dy) < 4) return;
            if (!drag.hasMoved) { drag.hasMoved = true; assignSelection(drag.draggedIds, false); }
            scheduleNodeTransforms(moveSelection(drag.startPositions, dx, dy, zoom));
            return;
        }
        const gesture = marqueeRef.current;
        if (gesture?.pointerId === event.pointerId) {
            const end = boundedPoint(event);
            if (!gesture.hasMoved && Math.hypot(end.x - gesture.start.x, end.y - gesture.start.y) < 4) return;
            gesture.hasMoved = true;
            setMarquee(selectionRect(gesture.start, end));
            assignSelection(marqueeIds(gesture, end), false);
            return;
        }
        const panGesture = panRefState.current;
        if (panGesture?.pointerId === event.pointerId) {
            const dx = event.clientX - panGesture.startClientX, dy = event.clientY - panGesture.startClientY;
            if (!panGesture.hasMoved && Math.hypot(dx, dy) < 4) return;
            panGesture.hasMoved = true;
            const nextPan = { x: panGesture.startX + dx, y: panGesture.startY + dy };
            setPan(nextPan);
            panRef.current = nextPan;
        }
    };
    const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
        const drag = dragRef.current;
        if (drag?.pointerId === event.pointerId) {
            dragRef.current = null;
            let ids: string[];
            if (drag.hasMoved) {
                scheduleNodeTransforms(moveSelection(drag.startPositions, event.clientX - drag.startClientX, event.clientY - drag.startClientY, zoom));
                commitPositions();
                ids = drag.draggedIds;
            } else if (drag.toggle) {
                ids = drag.previousSelection.includes(drag.primaryId) ? drag.previousSelection.filter(id => id !== drag.primaryId) : [...drag.previousSelection, drag.primaryId];
            } else ids = drag.draggedIds;
            assignSelection(ids, true, !drag.hasMoved);
            showActions(localPoint(event), ids);
        }
        const gesture = marqueeRef.current;
        if (gesture?.pointerId === event.pointerId) {
            marqueeRef.current = null;
            const end = boundedPoint(event);
            const ids = gesture.hasMoved ? marqueeIds(gesture, end) : gesture.base;
            setMarquee(null);
            assignSelection(ids, true, false);
            showActions(end, ids);
        }
        if (panRefState.current?.pointerId === event.pointerId) {
            const panGesture = panRefState.current;
            panRefState.current = null;
            if (!panGesture.hasMoved && panGesture.clearOnClick) assignSelection([], true, false);
        }
    };
    const cancelGesture = useCallback((pointerId?: number) => {
        const drag = dragRef.current;
        if (drag && (pointerId === undefined || pointerId === drag.pointerId)) {
            dragRef.current = null;
            if (drag.hasMoved) { scheduleNodeTransforms(drag.startPositions); flushPendingNodeTransforms(); }
            assignSelection(drag.previousSelection, false);
        }
        const gesture = marqueeRef.current;
        if (gesture && (pointerId === undefined || pointerId === gesture.pointerId)) {
            marqueeRef.current = null;
            assignSelection(gesture.previousSelection, false);
            setMarquee(null);
        }
        const panGesture = panRefState.current;
        if (panGesture && (pointerId === undefined || pointerId === panGesture.pointerId)) {
            panRefState.current = null;
            panRef.current = { x: panGesture.startX, y: panGesture.startY };
            setPan(panRef.current);
        }
        setActionAnchor(null);
    }, [assignSelection, flushPendingNodeTransforms, scheduleNodeTransforms]);
    useEffect(() => {
        const isEditing = (target: EventTarget | null) => target instanceof Element && !!target.closest("input,textarea,select,button,[contenteditable=true],[role=dialog], [data-graph-overlay]");
        const keyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || actionRequest || (event.target instanceof Node && event.target !== document.body && !viewportRef.current?.contains(event.target))) return;
            if (event.key !== "Escape" && isEditing(event.target)) return;
            if (event.key === "Escape" && event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true],[role=dialog]")) return;
            if (event.code === "Space" && !event.ctrlKey && !event.altKey && !event.metaKey) {
                event.preventDefault(); spaceRef.current = true; setSpaceHeld(true);
            } else if (event.key === "Escape") {
                cancelGesture(); assignSelection([]); setLinkSourceId(null);
            }
        };
        const keyUp = (event: KeyboardEvent) => { if (event.code === "Space") { spaceRef.current = false; setSpaceHeld(false); } };
        const blur = () => { spaceRef.current = false; setSpaceHeld(false); cancelGesture(); };
        window.addEventListener("keydown", keyDown); window.addEventListener("keyup", keyUp); window.addEventListener("blur", blur);
        return () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); window.removeEventListener("blur", blur); };
    }, [assignSelection, cancelGesture, actionRequest]);
    // Mode switches and external viewport controls must not leave a gesture in flight.
    useEffect(() => { cancelGesture(); }, [mode, zoom, busy, cancelGesture]);
    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;
        let width = viewport.clientWidth, height = viewport.clientHeight;
        const observer = new ResizeObserver(() => {
            if (viewport.clientWidth === width && viewport.clientHeight === height) return;
            width = viewport.clientWidth; height = viewport.clientHeight;
            cancelGesture();
        });
        observer.observe(viewport);
        return () => observer.disconnect();
    }, [cancelGesture]);
    useEffect(() => {
        cancelGesture();
        panRef.current = { x: 0, y: 0 };
        setPan(panRef.current);
    }, [viewportResetSignal, cancelGesture]);

    const requestAction = (kind: ActionRequest["kind"], ids: string[]) => {
        if (busy) return;
        const candidates = kind === "detach" ? detachableResources(resources, ids) : resources.filter(r => ids.includes(r._id) && r.status === "ACTIVE" && !isProtectedResource(r));
        if (candidates.length !== ids.length || !candidates.length) return;
        setActionRequest({ kind, resources: candidates.map(r => ({ id: r._id, appId: r.appId, key: r.key, parentKey: r.parentKey ?? null })) });
    };
    const confirmAction = () => {
        if (!actionRequest || busy) return;
        const current = actionRequest.resources.map(target => resources.find(r => r._id === target.id && r.appId === target.appId && r.key === target.key && (r.parentKey ?? null) === target.parentKey && r.status === "ACTIVE" && !isProtectedResource(r)));
        if (current.some(r => !r)) { setActionRequest(null); return; }
        for (const r of actionRequest.resources) {
            if (actionRequest.kind === "detach") onClearParent(r.id);
            else onDisableResource(r.id);
        }
        setActionRequest(null);
        setActionAnchor(null);
        if (actionRequest.kind === "disable") assignSelection([]);
    };
    const handleResourceClick = (event: ReactMouseEvent<HTMLElement>, resource: NavigationResource) => {
        // Pointer selection is finalized on release, not on a synthetic click after capture.
        if (busy || actionRequest || (selectionMode && event.detail !== 0)) return;
        if (mode === "connect") {
            if (!linkSourceId) { if (canBeParent(resource)) setLinkSourceId(resource._id); }
            else { if (linkSourceId !== resource._id && !busy && !isProtectedResource(resource)) onSetParent(linkSourceId, resource._id); setLinkSourceId(null); }
            return;
        }
        if (mode === "delete-link") { requestAction("detach", [resource._id]); return; }
        const ids = [resource._id];
        assignSelection(ids);
        const rect = event.currentTarget.getBoundingClientRect();
        showActions(localPoint({ clientX: rect.left + rect.width / 2, clientY: rect.top }), ids);
    };
    const handleResourceContext = (event: ReactMouseEvent<HTMLElement>, _resource: NavigationResource) => {
        // The pointer release already finalized selection (including Ctrl-right).
        event.preventDefault(); event.stopPropagation();
    };
    const selectedResources = activeResources.filter(r => selection.selectedIdsSet.has(r._id));
    const canDetach = selectedResources.length > 0 && detachableResources(resources, selection.selectedIds).length === selection.selectedIds.length;
    const canDisable = selectedResources.length > 0 && selectedResources.every(r => !isProtectedResource(r));
    useLayoutEffect(() => {
        if (!actionAnchor || !actionBarRef.current || !viewportRef.current) return;
        const bar = actionBarRef.current, viewport = viewportRef.current;
        const place = () => {
            const b = viewport.getBoundingClientRect();
            const w = bar.offsetWidth, h = bar.offsetHeight;
            const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, Math.max(min, max)));
            let x = clamp(actionAnchor.x - w / 2, 8, b.width - w - 8);
            let y = clamp(actionAnchor.y - h - 16, 8, b.height - h - 8);
            // Avoid covering the node under the release point when possible.
            const node = selectedResources.length === 1 ? nodeRefs.current.get(selectedResources[0]._id) : null;
            if (node) {
                const n = node.getBoundingClientRect();
                y = clamp(n.top - b.top - h - 8, 8, b.height - h - 8);
                if (y + h > n.top - b.top) y = clamp(n.bottom - b.top + 8, 8, b.height - h - 8);
            }
            // Panels are overlays; keep the toolbar in the visible center strip when possible.
            let left = 8, right = b.width - 8;
            const host = viewport.parentElement;
            host?.querySelectorAll<HTMLElement>("[data-graph-overlay]").forEach(panel => {
                const p = panel.getBoundingClientRect();
                if (y + b.top + h <= p.top || y + b.top >= p.bottom) return;
                if (panel.dataset.graphOverlay === "left") left = Math.max(left, p.right - b.left + 8);
                else right = Math.min(right, p.left - b.left - 8);
            });
            if (right - left >= w) x = clamp(x, left, right - w);
            else {
                // On narrow layouts there may be no side-by-side space. Place above the overlay.
                const panels = Array.from(host?.querySelectorAll<HTMLElement>("[data-graph-overlay]") ?? []);
                const upper = Math.min(b.bottom, ...panels.map(panel => panel.getBoundingClientRect().top));
                if (upper - b.top >= h + 8) y = clamp(upper - b.top - h - 8, 8, b.height - h - 8);
            }
            const topbar = host?.querySelector<HTMLElement>("[data-graph-topbar]")?.getBoundingClientRect();
            if (topbar && x + b.left < topbar.right && x + b.left + w > topbar.left && y + b.top < topbar.bottom && y + b.top + h > topbar.top) {
                y = clamp(topbar.bottom - b.top + 8, 8, b.height - h - 8);
            }
            setActionPosition({ x, y });
        };
        place();
        const observer = new ResizeObserver(place);
        observer.observe(viewport); observer.observe(bar);
        const mutation = new MutationObserver(place);
        if (viewport.parentElement) mutation.observe(viewport.parentElement, { childList: true });
        return () => { observer.disconnect(); mutation.disconnect(); };
    }, [actionAnchor, selection.selectedIds]);

    return (
        <main
            ref={viewportRef}
            tabIndex={0}
            aria-label="Graph delle risorse di navigazione"
            className={cx("absolute inset-0 touch-none overflow-hidden nex-access-canvas [background-size:28px_28px]",
                spaceHeld ? "cursor-grab active:cursor-grabbing" : selectionMode ? "cursor-crosshair" : "cursor-default",
            )}
            data-semantic-zoom={tier}
            onContextMenu={event => event.preventDefault()}
            onPointerDown={handleBackgroundPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={event => cancelGesture(event.pointerId)}
            onLostPointerCapture={event => {
                if (dragRef.current?.pointerId === event.pointerId || marqueeRef.current?.pointerId === event.pointerId || panRefState.current?.pointerId === event.pointerId) cancelGesture(event.pointerId);
            }}
        >
            <div
                className="absolute left-0 top-0 origin-top-left"
                style={{ width: canvasSize.width, height: canvasSize.height, transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}
            >
                <svg className="pointer-events-none absolute inset-0 overflow-visible" width={canvasSize.width} height={canvasSize.height}>
                    <defs>
                        <marker id="nav-resource-arrow" viewBox="0 0 12 12" markerWidth="14" markerHeight="14" refX="11" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                            <path d="M1,1 L1,11 L11,6 z" className="nex-access-arrow-neutral" />
                        </marker>
                        <marker id="nav-resource-arrow-focused" viewBox="0 0 12 12" markerWidth="18" markerHeight="18" refX="11" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                            <path d="M1,1 L1,11 L11,6 z" className="ab-hierarchy-arrow-focused" />
                        </marker>
                        <marker id="nav-resource-arrow-danger" viewBox="0 0 12 12" markerWidth="14" markerHeight="14" refX="11" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                            <path d="M1,1 L1,11 L11,6 z" className="nex-access-arrow-danger" />
                        </marker>
                    </defs>
                    {connectionTopology.filter(c => visibleIds.has(c.parentId) && visibleIds.has(c.childId) && !collapsed.has(c.parentId)).map((connection) => {
                        const parentPoint = positions[connection.parentId];
                        const childPoint = positions[connection.childId];
                        const path = parentPoint && childPoint ? buildPath(parentPoint, childPoint) : "";
                        const invalid = connection.parentId === connection.childId || !canBeParent(connection.parent);
                        const danger = invalid || mode === "delete-link";
                        const focused = focus.edges.has(connection.id);
                        return (
                            <g key={connection.id} data-edge-tone={semanticTone(connection.child.type)} data-relation={invalid ? "invalid" : connection.child.type === "ACTION" || connection.child.type === "DATA_SCOPE" ? "capability" : "hierarchy"} data-focused={focused && !danger} data-dimmed={selection.hasSelection && !focused && selectionMode}>
                                {mode === "delete-link" ? (
                                    <path
                                        ref={(element) => {
                                            if (element) hitPathRefs.current.set(connection.id, element);
                                            else hitPathRefs.current.delete(connection.id);
                                        }}
                                        data-canvas-interactive="true"
                                        d={path}
                                        className="pointer-events-auto cursor-pointer fill-none stroke-transparent stroke-[18]"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            requestAction("detach", [connection.child._id]);
                                        }}
                                    />
                                ) : null}
                                <path
                                    ref={(element) => {
                                        if (element) pathRefs.current.set(connection.id, element);
                                        else pathRefs.current.delete(connection.id);
                                    }}
                                    d={path}
                                    className={cx(
                                        "fill-none stroke-[2.2] ab-hierarchy-flow",
                                        connection.child.type === "ACTION" || connection.child.type === "DATA_SCOPE" ? "nex-access-edge-info" : "nex-access-edge-neutral",
                                        danger && "nex-access-edge-danger",
                                    )}
                                    markerEnd={danger ? "url(#nav-resource-arrow-danger)" : focused ? "url(#nav-resource-arrow-focused)" : "url(#nav-resource-arrow)"}
                                />
                            </g>
                        );
                    })}
                </svg>

                {activeResources.map((resource, index) => {
                    if (!visibleIds.has(resource._id)) return null;
                    const point = positions[resource._id] ?? computeInitialPosition(resource, index, byKey);
                    return (
                        <ResourceNode
                            key={resource._id}
                            nodeRef={(element) => {
                                if (element) nodeRefs.current.set(resource._id, element);
                                else nodeRefs.current.delete(resource._id);
                            }}
                            resource={resource}
                            point={point}
                            tier={tier}
                            childCount={links.filter(l => l.from === resource._id).length}
                            collapsed={collapsed.has(resource._id)}
                            dimmed={selection.hasSelection && !focus.nodes.has(resource._id) && selectionMode}
                            selected={selection.selectedIds.length === 1 && selection.isSelected(resource._id)}
                            multiSelected={selection.isSelected(resource._id)}
                            linkSource={linkSourceId === resource._id}
                            mode={mode}
                            onPointerDown={handleNodePointerDown}
                            onClick={handleResourceClick}
                            onContextMenu={handleResourceContext}
                        />
                    );
                })}
            </div>
            <GraphMinimap nodes={mapNodes} selected={selection.selectedIdsSet} viewport={viewportRef} pan={pan} zoom={zoom} onCenter={centerAt} onFit={() => fit()}/>
            <div className="ab-graph-status" aria-live="polite">{visibleIds.size}/{activeResources.length} risorse{selection.hasSelection ? ` · ${selection.selectedIds.length} selezionate` : ""}<span>{mode === "connect" ? (linkSourceId ? "Seleziona la risorsa da collegare" : "Seleziona il parent da collegare") : "Tasto destro: selezione · Ctrl + clic: aggiungi/rimuovi · Rotellina: sposta"}</span></div>
            {marquee && <div className="ab-graph-marquee" style={{ left: marquee.left, top: marquee.top, width: marquee.right - marquee.left, height: marquee.bottom - marquee.top }} />}
            {actionAnchor && selection.hasSelection && selectionMode && <div ref={actionBarRef} className="ab-graph-actions" data-canvas-interactive="true" role="toolbar" aria-label="Azioni selezione" style={{ left: actionPosition.x, top: actionPosition.y }} onPointerDown={e => e.stopPropagation()}>
                <span className="ab-graph-count">{selection.selectedIds.length} {selection.selectedIds.length === 1 ? "risorsa" : "risorse"}</span>
                {selection.selectedIds.length === 1 && <FDIconButton asMotion={false} variant="text" ariaLabel="Proprietà" title="Proprietà" icon={<MdTune/>} onClick={onOpenProperties}/>}
                <FDIconButton asMotion={false} variant="text" ariaLabel="Scollega dal parent" title={canDetach ? "Scollega dal parent nel draft" : "Seleziona risorse attive con parent, non protette"} disabled={!canDetach || busy} icon={<MdLinkOff/>} onClick={() => requestAction("detach", selection.selectedIds)}/>
                <FDIconButton asMotion={false} variant="text" ariaLabel="Disabilita risorse" title="Disabilita nel draft" disabled={!canDisable || busy} icon={<MdBlock/>} onClick={() => requestAction("disable", selection.selectedIds)}/>
                <span title="Eliminazione definitiva: contratto backend non ancora disponibile"><FDIconButton asMotion={false} variant="danger" ariaLabel="Eliminazione definitiva non disponibile" disabled icon={<MdDeleteOutline/>}/></span>
            </div>}
            <FDConfirmationDialog open={!!actionRequest} onClose={() => setActionRequest(null)} onConfirm={confirmAction} confirmDisabled={busy} tone="warning"
                title={actionRequest?.kind === "detach" ? "Scollega risorse" : "Disabilita risorse"} confirmText="Aggiungi al draft"
                description={actionRequest?.kind === "detach" ? "Rimuove il parent delle risorse elencate. Non elimina risorse o grant; la modifica può influire sulla navigazione e sugli accessi." : "Disabilita le risorse elencate. Non elimina i dati o i grant."}
                details="Le modifiche saranno applicate soltanto alla pubblicazione del draft.">
                <ul className="max-h-48 overflow-auto text-sm">{actionRequest?.resources.map(r => <li key={r.id}>{r.appId} · {r.key}</li>)}</ul>
            </FDConfirmationDialog>
        </main>
    );
}

const ResourceNode = memo(function ResourceNode({ nodeRef, resource, point, tier, childCount, collapsed, dimmed, selected, multiSelected, linkSource, mode, onPointerDown, onClick, onContextMenu }: {
    nodeRef: (element: HTMLDivElement | null) => void;
    resource: NavigationResource;
    point: Point;
    tier: ReturnType<typeof semanticZoom>;
    childCount: number;
    collapsed: boolean;
    dimmed: boolean;
    selected: boolean;
    multiSelected: boolean;
    linkSource: boolean;
    mode: CanvasMode;
    onPointerDown: (event: ReactPointerEvent<HTMLElement>, resource: NavigationResource) => void;
    onClick: (event: ReactMouseEvent<HTMLElement>, resource: NavigationResource) => void;
    onContextMenu: (event: ReactMouseEvent<HTMLElement>, resource: NavigationResource) => void;
}) {
    const cursorClass = mode === "move" || mode === "multi-select" ? "cursor-grab active:cursor-grabbing" : mode === "connect" ? "cursor-crosshair" : "cursor-pointer";
    const isContainer = resource.type === "GROUP";
    return (
        <div
            ref={nodeRef}
            data-nav-node="true"
            data-tone={semanticTone(resource.type)}
            data-dimmed={dimmed}
            data-tier={tier}
            className="absolute left-0 top-0 z-20 w-[302px] touch-none select-none will-change-transform ab-graph-node"
            style={{ transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}
        >
            <FDBox
                radius="xl"
                shadow="none"
                className={cx(
                    "relative nex-access-surface ab-graph-node-surface",
                    selected && "nex-access-selected",
                    multiSelected && !selected && "nex-access-selected",
                    linkSource && "nex-access-connect",
                    resource.status === "DISABLED" && "opacity-60 grayscale",
                    isContainer && "nex-access-subtle",
                )}
            >
                <button
                    type="button"
                    onPointerDown={(event) => onPointerDown(event, resource)}
                    onClick={event => onClick(event, resource)}
                    onContextMenu={event => onContextMenu(event, resource)}
                    aria-pressed={selected || multiSelected}
                    aria-label={resource.name + " · " + resource.key}
                    title={`${resource.name} · ${resource.key}`}
                    className={cx("ab-graph-node-button nex-access-focus", cursorClass)}
                >
                    <span className="ab-graph-node-icon ab-semantic-icon">{resourceIcon(resource)}</span>
                    <span className="ab-graph-node-copy">
                        <span className="ab-graph-node-title nex-access-text">{resource.name}</span>
                        <span className="ab-graph-node-subtitle ab-semantic-text">{resourceLabel(resource.type)}{tier === "detail" ? " · " + resource.appId : ""}</span>
                        {childCount > 0 && <span className="ab-node-branch nex-access-muted">{childCount} risorse collegate{collapsed ? " · ramo compresso" : ""}</span>}
                        <span className="ab-graph-node-status nex-access-secondary"><span className={cx("ab-graph-node-dot", resource.status === "DISABLED" ? "nex-access-muted" : "nex-access-success-text")}/> {resource.status === "DISABLED" ? "Disabilitata" : "Attiva"}</span>
                        {!collapsed && (resource.context?.route ?? resource.route) && <span className="ab-graph-node-route nex-access-muted">{resource.context?.route ?? resource.route}</span>}
                    </span>
                    <span className="nex-access-muted" aria-hidden="true">{mode === "connect" ? <MdLink/> : mode === "delete-link" ? <MdLinkOff/> : <MdOpenWith/>}</span>
                </button>
                {tier === "detail" && <><span className="ab-node-port ab-node-port-left" aria-hidden="true"/><span className="ab-node-port ab-node-port-right" aria-hidden="true"/></>}
                {isContainer ? (
                    <div className="ab-container-marker pointer-events-none absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full" title="Nodo contenitore">
                        <MdAccountTree />
                    </div>
                ) : null}
            </FDBox>
        </div>
    );
});
