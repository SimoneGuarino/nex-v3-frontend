import {
    memo,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
} from "react";
import { MdClose, MdDragIndicator, MdLinkOff, MdSwapHoriz, MdAccountTree, MdDeleteOutline, MdTune, MdLock, MdLockOpen } from "react-icons/md";
import { FDBox, FDConfirmationDialog, FDIconButton, FDInput, FDButton } from "@nex/fd-ui";
import type { AccessGroup, CanvasPoint, GroupEdge, GroupMembership, ObjectIdString, PermissionGrant, UserSummary } from "../model/types";
import { GraphMinimap } from "./GraphMinimap";
import { semanticZoom, graphFocus, visibleGraphIds, hierarchicalLayout, fitGraph, usableGraphViewport, type GraphCommand } from "../engine/canvas/semanticGraph";
import { normalizeCanvasPoint } from "../engine/canvas/layout";
import { isGraphMarqueeGesture, isGraphSelectionModifier, selectIntersecting, selectionRect, type GraphRect } from "../engine/canvas/graphInteraction";
import { groupDeletionPlan, isSystemProtectedGroup, type GroupPropertiesPatch } from "../engine/groupLifecycle";

export type CanvasMode = "move" | "connect" | "delete-link" | "multi-select";

interface Props {
    groups: AccessGroup[];
    edges: GroupEdge[];
    memberships: GroupMembership[];
    users: UserSummary[];
    grants: PermissionGrant[];
    busy: boolean;
    onGroupSelection: (ids: string[]) => void;
    onDeleteGroups: (ids: string[]) => boolean;
    onUpdateGroup: (id: string, patch: GroupPropertiesPatch) => string | null;
    selectedGroupId: ObjectIdString | null;
    selectedUserId?: ObjectIdString | null;
    mode: CanvasMode;
    zoom: number;
    showUsers: boolean;
    viewportResetSignal?: number;
    command?: GraphCommand | null;
    onZoomChange: (zoom: number) => void;
    onSelectGroup: (id: ObjectIdString) => void;
    onOpenGroupProperties?: (id: ObjectIdString) => void;
    onSelectUser?: (id: ObjectIdString) => void;
    onOpenUserProfile?: (id: ObjectIdString, groupId: ObjectIdString) => void;
    onCreateEdge: (parentGroupId: ObjectIdString, childGroupId: ObjectIdString) => void;
    onDeleteEdge: (edgeId: ObjectIdString) => void;
    onRemoveMembership: (membershipId: ObjectIdString) => void;
    onMoveMembership: (membershipId: ObjectIdString, targetGroupId: ObjectIdString) => void;
    layoutPositions?: Record<ObjectIdString, CanvasPoint>;
    onLayoutPositionsChange?: (positions: Record<ObjectIdString, CanvasPoint>) => void;
}

interface Point {
    x: number;
    y: number;
}

interface NodeRect extends Point {
    width: number;
    height: number;
}

interface DragState {
    id: string;
    selectedIds: ObjectIdString[];
    startClientX: number;
    startClientY: number;
    startPositions: Record<ObjectIdString, Point>;
    hasMoved: boolean;
}

interface CanvasMember {
    membership: GroupMembership;
    user: UserSummary;
}

interface SecondaryGesture {
    pointerId: number;
    kind: "marquee" | "move" | "toggle";
    start: Point;
    previous: string[];
    base: string[];
    ids: string[];
    nodes: { id: string; rect: GraphRect }[];
    positions: Record<string, Point>;
    moved: boolean;
}

interface UserDragState {
    membershipId: ObjectIdString;
    userId: ObjectIdString;
    sourceGroupId: ObjectIdString;
    startClientX: number;
    startClientY: number;
    element: HTMLElement;
    hasMoved: boolean;
}

interface UserLinkSource {
    membershipId: ObjectIdString;
    userId: ObjectIdString;
    sourceGroupId: ObjectIdString;
}

interface PendingPosition extends Point {
    id: string;
}

interface CanvasClickState {
    pointerId: number;
    startClientX: number;
    startClientY: number;
    hasMoved: boolean;
}

interface PanState {
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    hasMoved: boolean;
}

interface TouchPoint {
    clientX: number;
    clientY: number;
}

interface PinchState {
    startDistance: number;
    startZoom: number;
    worldAnchor: Point;
}

interface ConnectionPorts {
    start: Point;
    end: Point;
    controlA: Point;
    controlB: Point;
}

const fallbackNodeWidth = 270;
const fallbackNodeHeight = 118;
const maxUserNodesPerGroup = 8;
const userNodeWidth = 224;
const userNodeHeight = 68;
const userNodeGap = 12;
const userBranchGap = 72;
const userBranchTop = 12;
const connectorGap = 3;
const minZoom = 0.25;
const maxZoom = 2.25;

const kindLabel: Record<string, string> = {
    ORG_UNIT: "Org Unit",
    TEAM: "Team",
    ROLE_GROUP: "Role",
    CAPABILITY_GROUP: "Capability",
};

const kindTone: Record<string, string> = {
    ORG_UNIT: "nex-access-info-fill",
    TEAM: "nex-access-success-fill",
    ROLE_GROUP: "nex-access-evolution-fill",
    CAPABILITY_GROUP: "nex-access-warning-fill",
};

function getUserDisplayName(user: UserSummary) {
    return [user.nome, user.cognome].filter(Boolean).join(" ") || user.username;
}

function getUserRoleLabel(user: UserSummary) {
    if (Array.isArray(user.desc_role)) return user.desc_role.filter(Boolean).join(", ");
    if (user.desc_role) return user.desc_role;
    if (Array.isArray(user.ruolo)) return user.ruolo.filter(Boolean).join(", ");
    return user.ruolo || "Utente";
}

function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

function clampZoom(value: number) {
    if (!Number.isFinite(value)) return 1;
    return Math.min(maxZoom, Math.max(minZoom, Number(value.toFixed(3))));
}

function getDistance(a: TouchPoint, b: TouchPoint) {
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

function getMidpoint(a: TouchPoint, b: TouchPoint): TouchPoint {
    return {
        clientX: (a.clientX + b.clientX) / 2,
        clientY: (a.clientY + b.clientY) / 2,
    };
}

function getDepth(groupId: string, edges: GroupEdge[], seen = new Set<string>()): number {
    if (seen.has(groupId)) return 0;
    seen.add(groupId);
    const parent = edges.find((edge) => edge.childGroupId === groupId);
    if (!parent) return 0;
    return 1 + getDepth(parent.parentGroupId, edges, seen);
}

function computeInitialPosition(group: AccessGroup, index: number, edges: GroupEdge[]): Point {
    const depth = getDepth(group._id, edges);
    const siblingsBefore = index % 5;
    return {
        x: 90 + depth * 380,
        y: 170 + siblingsBefore * 170 + Math.floor(index / 5) * 90,
    };
}

function getCenter(rect: NodeRect): Point {
    return {
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
    };
}

function getConnectionPorts(from: NodeRect, to: NodeRect): ConnectionPorts {
    const fromCenter = getCenter(from);
    const toCenter = getCenter(to);
    const dx = toCenter.x - fromCenter.x;
    const dy = toCenter.y - fromCenter.y;
    const useHorizontalPorts = Math.abs(dx) >= Math.abs(dy);

    if (useHorizontalPorts) {
        const targetIsRight = dx >= 0;
        const start: Point = targetIsRight
            ? { x: from.x + from.width + connectorGap, y: fromCenter.y }
            : { x: from.x - connectorGap, y: fromCenter.y };
        const end: Point = targetIsRight
            ? { x: to.x - connectorGap, y: toCenter.y }
            : { x: to.x + to.width + connectorGap, y: toCenter.y };
        const controlDistance = Math.max(72, Math.abs(end.x - start.x) * 0.45);

        return {
            start,
            end,
            controlA: { x: start.x + (targetIsRight ? controlDistance : -controlDistance), y: start.y },
            controlB: { x: end.x - (targetIsRight ? controlDistance : -controlDistance), y: end.y },
        };
    }

    const targetIsBelow = dy >= 0;
    const start: Point = targetIsBelow
        ? { x: fromCenter.x, y: from.y + from.height + connectorGap }
        : { x: fromCenter.x, y: from.y - connectorGap };
    const end: Point = targetIsBelow
        ? { x: toCenter.x, y: to.y - connectorGap }
        : { x: toCenter.x, y: to.y + to.height + connectorGap };
    const controlDistance = Math.max(72, Math.abs(end.y - start.y) * 0.45);

    return {
        start,
        end,
        controlA: { x: start.x, y: start.y + (targetIsBelow ? controlDistance : -controlDistance) },
        controlB: { x: end.x, y: end.y - (targetIsBelow ? controlDistance : -controlDistance) },
    };
}

function buildConnectionPath(ports: ConnectionPorts): string {
    const { start, controlA, controlB, end } = ports;
    return `M ${start.x} ${start.y} C ${controlA.x} ${controlA.y}, ${controlB.x} ${controlB.y}, ${end.x} ${end.y}`;
}

function buildConnection(edge: GroupEdge, positions: Record<string, Point>, sizes: Record<string, { width: number; height: number }>) {
    const fromPosition = positions[edge.parentGroupId];
    const toPosition = positions[edge.childGroupId];
    if (!fromPosition || !toPosition) return null;

    const fromSize = sizes[edge.parentGroupId] ?? { width: fallbackNodeWidth, height: fallbackNodeHeight };
    const toSize = sizes[edge.childGroupId] ?? { width: fallbackNodeWidth, height: fallbackNodeHeight };
    const ports = getConnectionPorts(
        { ...fromPosition, ...fromSize },
        { ...toPosition, ...toSize },
    );

    return {
        path: buildConnectionPath(ports),
        ports,
    };
}

export function OrganizationCanvas({
    groups,
    edges,
    memberships,
    users,
    grants,
    busy,
    onGroupSelection,
    onDeleteGroups,
    onUpdateGroup,
    selectedGroupId,
    selectedUserId = null,
    mode,
    zoom,
    showUsers,
    viewportResetSignal = 0,
    command,
    onZoomChange,
    onSelectGroup,
    onOpenGroupProperties,
    onSelectUser,
    onOpenUserProfile,
    onCreateEdge,
    onDeleteEdge,
    onRemoveMembership,
    onMoveMembership,
    layoutPositions,
    onLayoutPositionsChange,
}: Props) {
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const commandRef = useRef<number | null>(null);
    const [positions, setPositions] = useState<Record<string, Point>>({});
    const [nodeSizes, setNodeSizes] = useState<Record<string, { width: number; height: number }>>({});
    const [linkSourceId, setLinkSourceId] = useState<ObjectIdString | null>(null);
    const [userLinkSource, setUserLinkSource] = useState<UserLinkSource | null>(null);
    const [userDropTargetGroupId, setUserDropTargetGroupId] = useState<ObjectIdString | null>(null);
    const [multiSelectedIds, setMultiSelectedIds] = useState<Set<ObjectIdString>>(() => new Set());
    const secondaryRef = useRef<SecondaryGesture | null>(null);
    const [marquee, setMarquee] = useState<GraphRect | null>(null);
    const [actionAnchor, setActionAnchor] = useState<Point | null>(null);
    const [actionPosition, setActionPosition] = useState<Point>({ x: 8, y: 8 });
    const actionBarRef = useRef<HTMLDivElement | null>(null);
    const [actionRequest, setActionRequest] = useState<{ kind: "delete" | "detach"; ids: string[]; edgeIds: string[] } | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [pan, setPan] = useState<Point>({ x: 0, y: 0 });

    const viewportRef = useRef<HTMLElement | null>(null);
    const panRef = useRef<Point>({ x: 0, y: 0 });
    const panGestureRef = useRef<PanState | null>(null);
    const activePointersRef = useRef<Map<number, TouchPoint>>(new Map());
    const pinchRef = useRef<PinchState | null>(null);
    const positionsRef = useRef<Record<string, Point>>({});
    const nodeSizesRef = useRef<Record<string, { width: number; height: number }>>({});
    const dragRef = useRef<DragState | null>(null);
    const userDragRef = useRef<UserDragState | null>(null);
    const suppressClickRef = useRef(false);
    const captureTargetRef = useRef<HTMLElement | null>(null);
    const pendingPositionRef = useRef<PendingPosition[] | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const pendingUserDragRef = useRef<{ element: HTMLElement; deltaX: number; deltaY: number } | null>(null);
    const userDragFrameRef = useRef<number | null>(null);
    const nodeElementRefs = useRef<Map<string, HTMLDivElement>>(new Map());
    const nodeResizeObserverRefs = useRef<Map<string, ResizeObserver>>(new Map());
    const pathElementRefs = useRef<Map<string, SVGPathElement>>(new Map());
    const canvasClickRef = useRef<CanvasClickState | null>(null);
    const links = useMemo(() => edges.map(e => ({ id: e._id, from: e.parentGroupId, to: e.childGroupId })), [edges]);
    const visibleIds = useMemo(() => visibleGraphIds(groups.map(g => g._id), links, collapsed), [groups, links, collapsed]);
    const focusedIds = useMemo(() => multiSelectedIds.size ? [...multiSelectedIds] : selectedGroupId ? [selectedGroupId] : [], [multiSelectedIds, selectedGroupId]);
    const focus = useMemo(() => graphFocus(focusedIds, links), [focusedIds, links]);
    const tier = semanticZoom(zoom);
    const mapNodes = useMemo(() => groups.map((g, index) => ({
        id: g._id, ...(positions[g._id] ?? computeInitialPosition(g,index,edges)), ...(nodeSizes[g._id] ?? { width: fallbackNodeWidth, height: fallbackNodeHeight }), tone: "group",
    })).filter(g => visibleIds.has(g.id)), [groups, visibleIds, edges, positions, nodeSizes]);
    const isGestureActive = () => !!(secondaryRef.current || dragRef.current || userDragRef.current || panGestureRef.current || pinchRef.current);
    const centerAt = (point: Point) => {
        if (!viewportRef.current || isGestureActive()) return;
        const v = usableGraphViewport(viewportRef.current);
        const next = { x: v.x + v.width/2 - point.x*zoom, y: v.height/2 - point.y*zoom };
        panRef.current = next; setPan(next); setActionAnchor(null);
    };
    const fit = (nodes = mapNodes) => {
        if (!viewportRef.current || isGestureActive()) return;
        const next = fitGraph(nodes, usableGraphViewport(viewportRef.current));
        if (next) { panRef.current = next.pan; setPan(next.pan); onZoomChange(next.zoom); setActionAnchor(null); }
    };
    useEffect(() => {
        if (!command || commandRef.current === command.sequence || busy || actionRequest || isGestureActive()) return;
        if (command.kind === "focus" && command.id && !visibleIds.has(command.id)) {
            if (collapsed.size) { setCollapsed(new Set()); return; }
        }
        commandRef.current = command.sequence;
        if (command.kind === "focus" && command.id) { setMultiSelectedIds(new Set()); setActionAnchor(null); }
        if (command.kind === "layout") {
            const maxHeight = Math.max(124, ...Object.values(nodeSizes).map(size => size.height));
            const next = hierarchicalLayout(groups.map(g => g._id), links, showUsers ? 690 : 390, maxHeight + 48);
            positionsRef.current = next; setPositions(next); onLayoutPositionsChange?.(next);
            fit(mapNodes.map(n => ({ ...n, ...next[n.id] })));
        } else if (command.kind === "fit") fit();
        else if (command.kind === "focus") fit(mapNodes.filter(n => command.id ? n.id === command.id : focus.nodes.has(n.id)));
        else if (command.kind === "collapse" && focusedIds.length === 1) {
            const id = focusedIds[0];
            if (!links.some(l => l.from === id)) return;
            setCollapsed(old => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next; });
        }
    }, [command, busy, actionRequest, groups, links, mapNodes, focus, focusedIds, visibleIds, collapsed, nodeSizes]);


    useEffect(() => {
        setPositions((current) => {
            let changed = false;
            const next = { ...current };
            const activeGroupIds = new Set(groups.map((group) => group._id));

            groups.forEach((group, index) => {
                const savedPoint = normalizeCanvasPoint(layoutPositions?.[group._id]);
                const desiredPoint =
                    savedPoint ??
                    next[group._id] ??
                    computeInitialPosition(group, index, edges);

                if (!next[group._id] || next[group._id].x !== desiredPoint.x || next[group._id].y !== desiredPoint.y) {
                    next[group._id] = desiredPoint;
                    changed = true;
                }
            });

            Object.keys(next).forEach((groupId) => {
                if (!activeGroupIds.has(groupId)) {
                    delete next[groupId];
                    changed = true;
                }
            });

            return changed ? next : current;
        });
    }, [edges, groups, layoutPositions]);

    useEffect(() => {
        positionsRef.current = positions;
    }, [positions]);

    useEffect(() => {
        nodeSizesRef.current = nodeSizes;
    }, [nodeSizes]);

    useEffect(() => {
        panRef.current = pan;
    }, [pan]);

    useEffect(() => {
        const nextPan = { x: 0, y: 0 };
        setPan(nextPan);
        panRef.current = nextPan;
        activePointersRef.current.clear();
        panGestureRef.current = null;
        pinchRef.current = null;
    }, [viewportResetSignal]);

    useEffect(() => {
        if (mode === "connect" || mode === "delete-link") setActionAnchor(null);
        if (mode !== "connect") {
            setLinkSourceId(null);
            setUserLinkSource(null);
        }
        if (mode !== "move") {
            panGestureRef.current = null;
            userDragRef.current = null;
            setUserDropTargetGroupId(null);
        }
    }, [mode]);

    useEffect(() => {
        return () => {
            if (animationFrameRef.current !== null) {
                window.cancelAnimationFrame(animationFrameRef.current);
            }
            if (userDragFrameRef.current !== null) {
                window.cancelAnimationFrame(userDragFrameRef.current);
            }
            pendingUserDragRef.current = null;
            for (const observer of nodeResizeObserverRefs.current.values()) {
                observer.disconnect();
            }
            nodeResizeObserverRefs.current.clear();
        };
    }, []);

    const canvasSize = useMemo(() => {
        const memberCountByGroup = new Map<ObjectIdString, number>();

        if (showUsers) {
            for (const membership of memberships) {
                memberCountByGroup.set(
                    membership.groupId,
                    (memberCountByGroup.get(membership.groupId) ?? 0) + 1,
                );
            }
        }

        const maxX = Math.max(
            1800,
            ...groups.map((group, index) => {
                const point = positions[group._id] ?? computeInitialPosition(group, index, edges);
                const memberCount = memberCountByGroup.get(group._id) ?? 0;
                const branchWidth = showUsers && memberCount > 0
                    ? userBranchGap + userNodeWidth + 360
                    : 520;
                return point.x + fallbackNodeWidth + branchWidth;
            }),
        );

        const maxY = Math.max(
            1200,
            ...groups.map((group, index) => {
                const point = positions[group._id] ?? computeInitialPosition(group, index, edges);
                const memberCount = memberCountByGroup.get(group._id) ?? 0;
                const renderedMemberNodes = memberCount > maxUserNodesPerGroup
                    ? maxUserNodesPerGroup + 1
                    : memberCount;
                const branchHeight = showUsers && renderedMemberNodes > 0
                    ? userBranchTop + renderedMemberNodes * userNodeHeight + Math.max(0, renderedMemberNodes - 1) * userNodeGap
                    : 0;
                return point.y + Math.max(fallbackNodeHeight, branchHeight) + 520;
            }),
        );

        return { width: maxX, height: maxY };
    }, [edges, groups, memberships, positions, showUsers]);

    const updateConnectedEdgePaths = useCallback((groupId: ObjectIdString) => {
        const currentPositions = positionsRef.current;
        const currentSizes = nodeSizesRef.current;
        for (const edge of edges) {
            if (edge.parentGroupId !== groupId && edge.childGroupId !== groupId) continue;
            const connection = buildConnection(edge, currentPositions, currentSizes);
            const pathElement = pathElementRefs.current.get(edge._id);
            if (connection && pathElement) {
                pathElement.setAttribute("d", connection.path);
            }
        }
    }, [edges]);

    const applyNodePositions = useCallback((nextPositions: PendingPosition[]) => {
        const touchedGroupIds = new Set<ObjectIdString>();

        for (const nextPosition of nextPositions) {
            positionsRef.current[nextPosition.id] = { x: nextPosition.x, y: nextPosition.y };
            touchedGroupIds.add(nextPosition.id);

            const nodeElement = nodeElementRefs.current.get(nextPosition.id);
            if (nodeElement) {
                nodeElement.style.transform = `translate3d(${nextPosition.x}px, ${nextPosition.y}px, 0)`;
            }
        }

        for (const groupId of touchedGroupIds) {
            updateConnectedEdgePaths(groupId);
        }
    }, [updateConnectedEdgePaths]);

    const scheduleDomPositionCommit = useCallback((nextPositions: PendingPosition[]) => {
        pendingPositionRef.current = nextPositions;

        if (animationFrameRef.current !== null) return;

        animationFrameRef.current = window.requestAnimationFrame(() => {
            const pending = pendingPositionRef.current;
            pendingPositionRef.current = null;
            animationFrameRef.current = null;

            if (!pending) return;
            applyNodePositions(pending);
        });
    }, [applyNodePositions]);

    const applyUserDragTransform = useCallback((element: HTMLElement, deltaX: number, deltaY: number) => {
        element.style.transition = "none";
        element.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0)`;
        element.style.zIndex = "80";
        element.style.boxShadow = "var(--nex-panel-shadow)";
        element.style.willChange = "transform";
    }, []);

    const scheduleUserDragDomCommit = useCallback((element: HTMLElement, deltaX: number, deltaY: number) => {
        pendingUserDragRef.current = { element, deltaX, deltaY };

        if (userDragFrameRef.current !== null) return;

        userDragFrameRef.current = window.requestAnimationFrame(() => {
            const pending = pendingUserDragRef.current;
            pendingUserDragRef.current = null;
            userDragFrameRef.current = null;

            if (!pending) return;
            applyUserDragTransform(pending.element, pending.deltaX, pending.deltaY);
        });
    }, [applyUserDragTransform]);

    const flushPendingUserDrag = useCallback(() => {
        const pending = pendingUserDragRef.current;
        pendingUserDragRef.current = null;

        if (userDragFrameRef.current !== null) {
            window.cancelAnimationFrame(userDragFrameRef.current);
            userDragFrameRef.current = null;
        }

        if (pending) {
            applyUserDragTransform(pending.element, pending.deltaX, pending.deltaY);
        }
    }, [applyUserDragTransform]);

    const getViewportRect = useCallback(() => viewportRef.current?.getBoundingClientRect() ?? null, []);

    const screenToWorld = useCallback((clientX: number, clientY: number, sourcePan = panRef.current, sourceZoom = zoom): Point => {
        const rect = getViewportRect();
        if (!rect) return { x: 0, y: 0 };
        return {
            x: (clientX - rect.left - sourcePan.x) / sourceZoom,
            y: (clientY - rect.top - sourcePan.y) / sourceZoom,
        };
    }, [getViewportRect, zoom]);

    const getGroupAtClientPoint = useCallback((clientX: number, clientY: number, excludeGroupId?: ObjectIdString | null): ObjectIdString | null => {
        const worldPoint = screenToWorld(clientX, clientY);
        let bestMatch: { groupId: ObjectIdString; distance: number } | null = null;

        for (const group of groups) {
            if (excludeGroupId && group._id === excludeGroupId) continue;
            const point = positionsRef.current[group._id]
                ?? positions[group._id]
                ?? computeInitialPosition(group, 0, edges);
            const size = nodeSizesRef.current[group._id] ?? { width: fallbackNodeWidth, height: fallbackNodeHeight };
            const width = fallbackNodeWidth;
            const height = Math.min(Math.max(fallbackNodeHeight, size.height), 172);

            const inside = worldPoint.x >= point.x
                && worldPoint.x <= point.x + width
                && worldPoint.y >= point.y
                && worldPoint.y <= point.y + height;

            if (!inside) continue;

            const center = { x: point.x + width / 2, y: point.y + height / 2 };
            const distance = Math.hypot(worldPoint.x - center.x, worldPoint.y - center.y);
            if (!bestMatch || distance < bestMatch.distance) {
                bestMatch = { groupId: group._id, distance };
            }
        }

        return bestMatch?.groupId ?? null;
    }, [edges, groups, positions, screenToWorld]);

    const applyZoomAtClientPoint = useCallback((rawNextZoom: number, clientX: number, clientY: number) => {
        const nextZoom = clampZoom(rawNextZoom);
        const rect = getViewportRect();
        if (!rect) {
            onZoomChange(nextZoom);
            return;
        }

        const worldPoint = screenToWorld(clientX, clientY, panRef.current, zoom);
        const nextPan = {
            x: clientX - rect.left - worldPoint.x * nextZoom,
            y: clientY - rect.top - worldPoint.y * nextZoom,
        };

        panRef.current = nextPan;
        setPan(nextPan);
        onZoomChange(nextZoom);
    }, [getViewportRect, onZoomChange, screenToWorld, zoom]);

    const applyZoomAroundWorldAnchor = useCallback((rawNextZoom: number, anchorClient: TouchPoint, worldAnchor: Point) => {
        const nextZoom = clampZoom(rawNextZoom);
        const rect = getViewportRect();
        if (!rect) {
            onZoomChange(nextZoom);
            return;
        }

        const nextPan = {
            x: anchorClient.clientX - rect.left - worldAnchor.x * nextZoom,
            y: anchorClient.clientY - rect.top - worldAnchor.y * nextZoom,
        };

        panRef.current = nextPan;
        setPan(nextPan);
        onZoomChange(nextZoom);
    }, [getViewportRect, onZoomChange]);

    const flushPendingPosition = useCallback(() => {
        const pending = pendingPositionRef.current;
        pendingPositionRef.current = null;

        if (animationFrameRef.current !== null) {
            window.cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }

        if (pending) applyNodePositions(pending);

        setPositions({ ...positionsRef.current });
    }, [applyNodePositions]);

    const clientPoint = (event: { clientX: number; clientY: number }): Point => {
        const rect = viewportRef.current?.getBoundingClientRect();
        return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
    };

    const finishSelection = (ids: string[], point: Point | null) => {
        const valid = [...new Set(ids)].filter(id => groups.some(group => group._id === id));
        setMultiSelectedIds(new Set(valid));
        setActionAnchor(valid.length ? point : null);
        setActionError(null);
        onGroupSelection(valid);
    };

    const beginSecondary = (event: ReactPointerEvent<HTMLElement>, groupId?: string) => {
        if (busy || actionRequest || secondaryRef.current || dragRef.current || userDragRef.current || panGestureRef.current || pinchRef.current || activePointersRef.current.size) return;
        event.preventDefault();
        event.stopPropagation();
        const viewport = viewportRef.current;
        if (!viewport) return;
        const start = clientPoint(event);
        const previous = [...multiSelectedIds];
        const current = previous.length ? previous : selectedGroupId ? [selectedGroupId] : [];
        const additive = isGraphSelectionModifier(event);
        const ids = groupId ? (additive ? (current.includes(groupId) ? current.filter(id => id !== groupId) : [...current, groupId]) : current.includes(groupId) ? current : [groupId]) : [];
        const kind = groupId ? additive ? "toggle" : "move" : "marquee";
        const viewportRect = viewport.getBoundingClientRect();
        const nodes = kind === "marquee" ? groups.flatMap(group => {
            // Measure the actual card, never its attached member branch.
            const element = nodeElementRefs.current.get(group._id)?.querySelector<HTMLElement>("[data-access-group-card]");
            if (!element) return [];
            const rect = element.getBoundingClientRect();
            return [{ id: group._id, rect: { left: rect.left - viewportRect.left, right: rect.right - viewportRect.left, top: rect.top - viewportRect.top, bottom: rect.bottom - viewportRect.top } }];
        }) : [];
        const startPositions: Record<string, Point> = {};
        if (kind === "move") for (const id of ids) {
            const group = groups.find(item => item._id === id);
            if (group) startPositions[id] = positionsRef.current[id] ?? positions[id] ?? computeInitialPosition(group, groups.indexOf(group), edges);
        }
        secondaryRef.current = { pointerId: event.pointerId, kind, start, previous, base: additive ? current : [], ids, nodes, positions: startPositions, moved: false };
        setActionAnchor(null);
        setActionError(null);
        if (kind === "marquee") {
            setMarquee(selectionRect(start, start));
            setMultiSelectedIds(new Set(additive ? current : []));
        } else setMultiSelectedIds(new Set(ids));
        viewport.focus({ preventScroll: true });
        viewport.setPointerCapture(event.pointerId);
    };

    const moveSecondary = (event: ReactPointerEvent<HTMLElement>) => {
        const gesture = secondaryRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;
        event.preventDefault();
        const point = clientPoint(event);
        const dx = point.x - gesture.start.x, dy = point.y - gesture.start.y;
        if (Math.hypot(dx, dy) >= 4) gesture.moved = true;
        if (gesture.kind === "marquee") {
            const rect = selectionRect(gesture.start, point);
            setMarquee(rect);
            if (gesture.moved) setMultiSelectedIds(new Set(selectIntersecting(rect, gesture.nodes, gesture.base)));
        } else if (gesture.kind === "move" && gesture.moved) {
            // Clamp the whole selection as a unit, preserving relative spacing.
            const positions = Object.entries(gesture.positions);
            const offsetX = Math.max(dx / zoom, 24 - Math.min(...positions.map(([, p]) => p.x)));
            const offsetY = Math.max(dy / zoom, 24 - Math.min(...positions.map(([, p]) => p.y)));
            scheduleDomPositionCommit(positions.map(([id, p]) => ({ id, x: p.x + offsetX, y: p.y + offsetY })));
        }
    };

    const endSecondary = (pointerId: number, cancelled: boolean, point?: Point) => {
        const gesture = secondaryRef.current;
        if (!gesture || gesture.pointerId !== pointerId) return;
        secondaryRef.current = null;
        setMarquee(null);
        if (cancelled) {
            if (gesture.kind === "move") {
                scheduleDomPositionCommit(Object.entries(gesture.positions).map(([id, p]) => ({ id, ...p })));
                flushPendingPosition();
            }
            setMultiSelectedIds(new Set(gesture.previous));
        } else {
            const end = point ?? gesture.start;
            const ids = gesture.kind === "marquee" ? (gesture.moved ? selectIntersecting(selectionRect(gesture.start, end), gesture.nodes, gesture.base) : gesture.base) : gesture.ids;
            if (gesture.kind === "move" && gesture.moved) {
                flushPendingPosition();
                onLayoutPositionsChange?.({ ...positionsRef.current });
            }
            finishSelection(ids, end);
        }
        const viewport = viewportRef.current;
        if (viewport?.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
    };

    // Close stale selections when the selected group changes from outside the canvas.
    useEffect(() => {
        if (selectedGroupId && !multiSelectedIds.has(selectedGroupId)) {
            setMultiSelectedIds(new Set());
            setActionAnchor(null);
        }
    }, [selectedGroupId]);
    useEffect(() => {
        const existing = new Set(groups.map(g => g._id));
        setMultiSelectedIds(current => {
            const valid = [...current].filter(id => existing.has(id));
            return valid.length === current.size ? current : new Set(valid);
        });
    }, [groups]);

    useLayoutEffect(() => {
        if (!actionAnchor || !actionBarRef.current || !viewportRef.current) return;
        const viewport = viewportRef.current, bar = actionBarRef.current;
        const place = () => {
            const bounds = viewport.getBoundingClientRect();
            let left = 8, right = bounds.width - 8;
            viewport.parentElement?.querySelectorAll<HTMLElement>("[data-graph-overlay]").forEach(panel => {
                const rect = panel.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                if (panel.dataset.graphOverlay === "left") left = Math.max(left, rect.right - bounds.left + 8);
                else right = Math.min(right, rect.left - bounds.left - 8);
            });
            const available = right - left;
            bar.style.maxWidth = `${Math.max(1, available > 0 ? available : bounds.width - 16)}px`;
            const width = bar.offsetWidth, height = bar.offsetHeight;
            const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, Math.max(low, high)));
            const x = available >= width ? clamp(actionAnchor.x - width / 2, left, right - width) : clamp(actionAnchor.x - width / 2, 8, bounds.width - width - 8);
            let y = clamp(actionAnchor.y - height - 12, 8, bounds.height - height - 8);
            const topbar = viewport.parentElement?.querySelector<HTMLElement>("[data-graph-topbar]")?.getBoundingClientRect();
            if (topbar && x + bounds.left < topbar.right && x + bounds.left + width > topbar.left && y + bounds.top < topbar.bottom && y + bounds.top + height > topbar.top) y = clamp(topbar.bottom - bounds.top + 8, 8, bounds.height - height - 8);
            setActionPosition(current => current.x === x && current.y === y ? current : { x, y });
        };
        place();
        const resize = new ResizeObserver(place);
        resize.observe(viewport); resize.observe(bar);
        const mutation = new MutationObserver(place);
        if (viewport.parentElement) mutation.observe(viewport.parentElement, { childList: true, attributes: true, attributeFilter: ["class"] });
        return () => { resize.disconnect(); mutation.disconnect(); };
    }, [actionAnchor, multiSelectedIds.size]);

    const selectionIds = [...multiSelectedIds].filter(id => groups.some(g => g._id === id));
    const deletionPlan = groupDeletionPlan({ groups, edges, memberships, grants }, selectionIds);
    const parentEdges = edges.filter(edge => selectionIds.includes(edge.childGroupId));
    const confirmedDeletionPlan = actionRequest?.kind === "delete" ? groupDeletionPlan({ groups, edges, memberships, grants }, actionRequest.ids) : null;
    const requestGroupAction = (kind: "delete" | "detach") => {
        if (busy || !selectionIds.length || (kind === "delete" && deletionPlan.reason) || (kind === "detach" && !parentEdges.length)) return;
        setActionError(null);
        setActionRequest({ kind, ids: selectionIds, edgeIds: parentEdges.map(e => e._id) });
    };
    const confirmGroupAction = () => {
        if (!actionRequest || busy) return;
        if (actionRequest.kind === "delete") {
            if (!onDeleteGroups(actionRequest.ids)) {
                setActionRequest(null);
                setActionError("Eliminazione non disponibile: verifica lo snapshot, i gruppi protetti o un conflitto di revisione.");
                return;
            }
            finishSelection([], null);
        } else {
            const current = edges.filter(edge => actionRequest.edgeIds.includes(edge._id) && actionRequest.ids.includes(edge.childGroupId));
            if (current.length !== actionRequest.edgeIds.length) {
                setActionRequest(null);
                setActionError("I collegamenti sono cambiati: selezionali di nuovo.");
                return;
            }
            for (const edge of current) onDeleteEdge(edge._id);
        }
        setActionRequest(null);
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
        if (secondaryRef.current) { moveSecondary(event); return; }
        if (activePointersRef.current.has(event.pointerId)) {
            activePointersRef.current.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });
        }

        const touchPoints = Array.from(activePointersRef.current.values());
        if (pinchRef.current && touchPoints.length >= 2) {
            event.preventDefault();
            const [first, second] = touchPoints;
            const distance = getDistance(first, second);
            const center = getMidpoint(first, second);
            const nextZoom = pinchRef.current.startZoom * (distance / Math.max(1, pinchRef.current.startDistance));
            applyZoomAroundWorldAnchor(nextZoom, center, pinchRef.current.worldAnchor);
            return;
        }

        const userDrag = userDragRef.current;
        if (userDrag) {
            const deltaX = (event.clientX - userDrag.startClientX) / zoom;
            const deltaY = (event.clientY - userDrag.startClientY) / zoom;

            if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                userDrag.hasMoved = true;
            }

            event.preventDefault();
            scheduleUserDragDomCommit(userDrag.element, deltaX, deltaY);

            const nextDropTarget = userDrag.hasMoved
                ? getGroupAtClientPoint(event.clientX, event.clientY, userDrag.sourceGroupId)
                : null;
            setUserDropTargetGroupId((current) => current === nextDropTarget ? current : nextDropTarget);
            return;
        }

        const drag = dragRef.current;
        if (drag) {
            const deltaX = (event.clientX - drag.startClientX) / zoom;
            const deltaY = (event.clientY - drag.startClientY) / zoom;

            if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                drag.hasMoved = true;
            }

            event.preventDefault();

            const nextPositions = drag.selectedIds.map((id) => {
                const startPosition = drag.startPositions[id] ?? positionsRef.current[id] ?? { x: 24, y: 24 };
                return {
                    id,
                    x: Math.max(24, startPosition.x + deltaX),
                    y: Math.max(24, startPosition.y + deltaY),
                };
            });

            scheduleDomPositionCommit(nextPositions);
            return;
        }

        const canvasClick = canvasClickRef.current;
        if (canvasClick?.pointerId === event.pointerId) {
            const deltaX = event.clientX - canvasClick.startClientX;
            const deltaY = event.clientY - canvasClick.startClientY;
            if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                canvasClick.hasMoved = true;
            }
        }

        const panGesture = panGestureRef.current;
        if (panGesture) {
            const deltaX = event.clientX - panGesture.startClientX;
            const deltaY = event.clientY - panGesture.startClientY;

            if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                panGesture.hasMoved = true;
            }

            event.preventDefault();
            const nextPan = {
                x: panGesture.startX + deltaX,
                y: panGesture.startY + deltaY,
            };
            panRef.current = nextPan;
            setPan(nextPan);
        }
    };

    const stopGesture = (event: ReactPointerEvent<HTMLElement>) => {
        if (secondaryRef.current) {
            if (secondaryRef.current.pointerId === event.pointerId) {
                if (event.type !== "pointercancel") moveSecondary(event);
                endSecondary(event.pointerId, event.type === "pointercancel", clientPoint(event));
            }
            return;
        }
        activePointersRef.current.delete(event.pointerId);

        if (pinchRef.current && activePointersRef.current.size < 2) {
            pinchRef.current = null;
            const remainingPointer = Array.from(activePointersRef.current.entries())[0];
            if (remainingPointer && mode === "move") {
                const [pointerId, point] = remainingPointer;
                panGestureRef.current = {
                    pointerId,
                    startClientX: point.clientX,
                    startClientY: point.clientY,
                    startX: panRef.current.x,
                    startY: panRef.current.y,
                    hasMoved: false,
                };
            }
        }

        const panGesture = panGestureRef.current;
        if (panGesture?.pointerId === event.pointerId) {
            if (!panGesture.hasMoved && multiSelectedIds.size > 0) {
                finishSelection([], null);
            }
            panGestureRef.current = null;
        }

        const canvasClick = canvasClickRef.current;
        if (canvasClick?.pointerId === event.pointerId) {
            if (!canvasClick.hasMoved && multiSelectedIds.size > 0) {
                finishSelection([], null);
            }
            canvasClickRef.current = null;
        }

        const userDrag = userDragRef.current;
        if (userDrag) {
            suppressClickRef.current = userDrag.hasMoved;
            window.setTimeout(() => {
                suppressClickRef.current = false;
            }, 0);

            flushPendingUserDrag();
            userDrag.element.style.transform = "";
            userDrag.element.style.transition = "";
            userDrag.element.style.zIndex = "";
            userDrag.element.style.boxShadow = "";
            userDrag.element.style.willChange = "";

            const dropTargetGroupId = userDropTargetGroupId
                ?? getGroupAtClientPoint(event.clientX, event.clientY, userDrag.sourceGroupId);
            if (userDrag.hasMoved && dropTargetGroupId && dropTargetGroupId !== userDrag.sourceGroupId) {
                onMoveMembership(userDrag.membershipId, dropTargetGroupId);
            }
            userDragRef.current = null;
            setUserDropTargetGroupId(null);
        }

        const drag = dragRef.current;
        if (drag) {
            suppressClickRef.current = drag.hasMoved;
            window.setTimeout(() => {
                suppressClickRef.current = false;
            }, 0);
        }

        try {
            captureTargetRef.current?.releasePointerCapture(event.pointerId);
        } catch {
            // Pointer capture can already be released by the browser.
        }

        const completedDrag = dragRef.current;
        flushPendingPosition();
        if (completedDrag?.hasMoved) {
            onLayoutPositionsChange?.({ ...positionsRef.current });
        }
        dragRef.current = null;
        if (!panGestureRef.current && !pinchRef.current) {
            captureTargetRef.current = null;
        }
    };

    const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, group: AccessGroup) => {
        if (busy || actionRequest || secondaryRef.current) return;
        if (isGraphMarqueeGesture(event) || (event.button === 0 && isGraphSelectionModifier(event))) { beginSecondary(event, group._id); return; }
        if (event.button !== 0 || mode !== "move") return;
        setActionAnchor(null);

        const selectedIds = multiSelectedIds.has(group._id) && multiSelectedIds.size > 1
            ? Array.from(multiSelectedIds)
            : [group._id];

        if (!multiSelectedIds.has(group._id) && multiSelectedIds.size > 0) {
            setMultiSelectedIds(new Set());
        }

        onSelectGroup(group._id);

        const startPositions = selectedIds.reduce<Record<ObjectIdString, Point>>((acc, groupId) => {
            const groupIndex = groups.findIndex((item) => item._id === groupId);
            const selectedGroup = groups[groupIndex];
            acc[groupId] = positionsRef.current[groupId]
                ?? positions[groupId]
                ?? (selectedGroup ? computeInitialPosition(selectedGroup, Math.max(0, groupIndex), edges) : { x: 24, y: 24 });
            return acc;
        }, {});

        dragRef.current = {
            id: group._id,
            selectedIds,
            startClientX: event.clientX,
            startClientY: event.clientY,
            startPositions,
            hasMoved: false,
        };
        captureTargetRef.current = event.currentTarget;
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const startUserDrag = (event: ReactPointerEvent<HTMLElement>, member: CanvasMember) => {
        if (busy || actionRequest || secondaryRef.current) return;
        if (event.button !== 0 || mode !== "move") return;

        event.preventDefault();
        event.stopPropagation();
        setActionAnchor(null);
        setMultiSelectedIds(new Set());
        event.currentTarget.style.transition = "none";
        event.currentTarget.style.willChange = "transform";
        onSelectUser?.(member.user._id);
        onSelectGroup(member.membership.groupId);

        userDragRef.current = {
            membershipId: member.membership._id,
            userId: member.user._id,
            sourceGroupId: member.membership.groupId,
            startClientX: event.clientX,
            startClientY: event.clientY,
            element: event.currentTarget,
            hasMoved: false,
        };
        captureTargetRef.current = event.currentTarget;
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const startCanvasGesture = (event: ReactPointerEvent<HTMLElement>) => {
        if (busy || actionRequest || secondaryRef.current) return;
        const target = event.target instanceof Element ? event.target : null;
        if (!target || !viewportRef.current?.contains(target)) return;
        const isInteractiveTarget = Boolean(target?.closest('[data-canvas-interactive="true"]'));
        if (isGraphMarqueeGesture(event)) {
            if (!isInteractiveTarget) beginSecondary(event);
            return;
        }
        const isPrimaryOrMiddle = event.button === 0 || event.button === 1;

        if (!isPrimaryOrMiddle || (isInteractiveTarget && event.button !== 1)) return;

        event.preventDefault();
        activePointersRef.current.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY });
        captureTargetRef.current = event.currentTarget;
        event.currentTarget.setPointerCapture(event.pointerId);

        const touchPoints = Array.from(activePointersRef.current.values());
        if (touchPoints.length >= 2) {
            const [first, second] = touchPoints;
            const center = getMidpoint(first, second);
            pinchRef.current = {
                startDistance: getDistance(first, second),
                startZoom: zoom,
                worldAnchor: screenToWorld(center.clientX, center.clientY),
            };
            panGestureRef.current = null;
            canvasClickRef.current = null;
            return;
        }

        if (!isInteractiveTarget && event.button === 0) {
            canvasClickRef.current = {
                pointerId: event.pointerId,
                startClientX: event.clientX,
                startClientY: event.clientY,
                hasMoved: false,
            };
        }

        if (mode !== "move" && event.button !== 1) return;

        panGestureRef.current = {
            pointerId: event.pointerId,
            startClientX: event.clientX,
            startClientY: event.clientY,
            startX: panRef.current.x,
            startY: panRef.current.y,
            hasMoved: false,
        };
    };

    const handleWheel = (event: WheelEvent) => {
        if (!event.cancelable || actionRequest || secondaryRef.current || dragRef.current || userDragRef.current || panGestureRef.current) return;
        event.preventDefault();
        const multiplier = event.ctrlKey || event.metaKey ? 0.008 : 0.0018;
        const zoomFactor = Math.exp(-event.deltaY * multiplier);
        applyZoomAtClientPoint(zoom * zoomFactor, event.clientX, event.clientY);
    };

    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;
        const listener = (event: WheelEvent) => {
            const target = event.target;
            if (!(target instanceof Element) || !viewport.contains(target) || target.closest(".ab-graph-actions")) return;
            handleWheel(event);
        };
        viewport.addEventListener("wheel", listener, { passive: false });
        return () => viewport.removeEventListener("wheel", listener);
    }, [zoom, onZoomChange, actionRequest, applyZoomAtClientPoint]);

    const handleNodeClick = (groupId: ObjectIdString) => {
        if (suppressClickRef.current || busy || actionRequest || secondaryRef.current) return;

        if (mode === "connect") {
            if (userLinkSource) {
                if (userLinkSource.sourceGroupId !== groupId) {
                    onMoveMembership(userLinkSource.membershipId, groupId);
                }
                setUserLinkSource(null);
                setLinkSourceId(null);
                onSelectGroup(groupId);
                return;
            }

            if (!linkSourceId) {
                setLinkSourceId(groupId);
                onSelectGroup(groupId);
                return;
            }

            if (linkSourceId !== groupId) {
                onCreateEdge(linkSourceId, groupId);
            }
            setLinkSourceId(null);
            onSelectGroup(groupId);
            return;
        }

        if (mode === "multi-select") {
            const next = new Set(multiSelectedIds);
            if (next.has(groupId)) next.delete(groupId);
            else next.add(groupId);
            const card = nodeElementRefs.current.get(groupId)?.querySelector<HTMLElement>("[data-access-group-card]")?.getBoundingClientRect();
            finishSelection([...next], card ? clientPoint({ clientX: card.left + card.width / 2, clientY: card.top }) : { x: 24, y: 100 });
            return;
        }

        setMultiSelectedIds(new Set());
        setActionAnchor(null);
        onSelectGroup(groupId);
        if (mode === "move") onOpenGroupProperties?.(groupId);
    };

    const handleUserClick = (member: CanvasMember) => {
        if (suppressClickRef.current) return;

        onSelectUser?.(member.user._id);
        onSelectGroup(member.membership.groupId);

        if (mode === "move") {
            onOpenUserProfile?.(member.user._id, member.membership.groupId);
            return;
        }

        if (mode === "delete-link") {
            onRemoveMembership(member.membership._id);
            return;
        }

        if (mode === "connect") {
            setLinkSourceId(null);
            setUserLinkSource({
                membershipId: member.membership._id,
                userId: member.user._id,
                sourceGroupId: member.membership.groupId,
            });
        }
    };

    const handleRemoveUserMembership = (event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>, membershipId: ObjectIdString) => {
        event.preventDefault();
        event.stopPropagation();
        onRemoveMembership(membershipId);
    };

    const setMeasuredNodeSize = useCallback((groupId: ObjectIdString, element: HTMLDivElement) => {
        const width = element.offsetWidth || fallbackNodeWidth;
        const height = element.offsetHeight || fallbackNodeHeight;
        const existingRefSize = nodeSizesRef.current[groupId];

        if (existingRefSize?.width === width && existingRefSize.height === height) {
            return;
        }

        const nextSize = { width, height };
        nodeSizesRef.current = { ...nodeSizesRef.current, [groupId]: nextSize };

        setNodeSizes((current) => {
            const existing = current[groupId];
            if (existing?.width === width && existing.height === height) return current;
            return { ...current, [groupId]: nextSize };
        });
    }, []);

    const registerNodeElement = useCallback((groupId: ObjectIdString, element: HTMLDivElement | null) => {
        nodeResizeObserverRefs.current.get(groupId)?.disconnect();
        nodeResizeObserverRefs.current.delete(groupId);

        if (!element) {
            nodeElementRefs.current.delete(groupId);
            return;
        }

        nodeElementRefs.current.set(groupId, element);
        setMeasuredNodeSize(groupId, element);

        if (typeof ResizeObserver !== "undefined") {
            const observer = new ResizeObserver(() => {
                setMeasuredNodeSize(groupId, element);
                updateConnectedEdgePaths(groupId);
            });
            observer.observe(element);
            nodeResizeObserverRefs.current.set(groupId, observer);
        }
    }, [setMeasuredNodeSize, updateConnectedEdgePaths]);

    const registerPathElement = useCallback((edgeId: ObjectIdString, element: SVGPathElement | null) => {
        if (!element) {
            pathElementRefs.current.delete(edgeId);
            return;
        }
        pathElementRefs.current.set(edgeId, element);
    }, []);

    const usersById = useMemo(() => {
        const map = new Map<ObjectIdString, UserSummary>();
        for (const user of users) map.set(user._id, user);
        return map;
    }, [users]);

    const membersByGroup = useMemo(() => {
        const map = new Map<ObjectIdString, CanvasMember[]>();
        for (const membership of memberships) {
            const user = membership.user ?? usersById.get(membership.userId);
            if (!user) continue;
            const current = map.get(membership.groupId) ?? [];
            current.push({ membership, user });
            map.set(membership.groupId, current);
        }
        return map;
    }, [memberships, usersById]);

    const modeCopy = useMemo(() => {
        if (mode === "connect") {
            if (userLinkSource) return "Seleziona il gruppo di destinazione per spostare l’utente.";
            return linkSourceId ? "Seleziona il gruppo di destinazione per creare il collegamento." : "Seleziona un gruppo sorgente oppure un utente da ricollegare.";
        }
        if (mode === "delete-link") return "Clicca direttamente su una linea per rimuovere il collegamento.";
        if (mode === "multi-select") return multiSelectedIds.size > 0
            ? `${multiSelectedIds.size} blocchi selezionati. Passa a Sposta e trascina un blocco selezionato per muoverli insieme.`
            : "Tasto destro: selezione · Ctrl + clic: aggiungi/rimuovi · Rotellina: sposta";
        return multiSelectedIds.size > 1
            ? `${multiSelectedIds.size} blocchi selezionati: trascinane uno selezionato per muovere il gruppo. Clicca lo sfondo per annullare.`
            : "Tasto destro: selezione · Ctrl + clic: aggiungi/rimuovi · Rotellina: sposta";
    }, [linkSourceId, mode, multiSelectedIds.size, userLinkSource]);

    return (
        <main
            ref={viewportRef}
            className={cx(
                "absolute inset-0 overflow-hidden touch-none [background-size:24px_24px]",
                "nex-access-canvas",
                mode === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-default",
            )}
            data-semantic-zoom={tier}
            onPointerDown={startCanvasGesture}
            onPointerMove={onPointerMove}
            onPointerUp={stopGesture}
            onPointerCancel={stopGesture}
            onLostPointerCapture={event => endSecondary(event.pointerId, true)}
            tabIndex={0}
            aria-label="Graph dei gruppi e utenti"
            onContextMenu={event => {
                const target = event.target;
                if (target instanceof Element && viewportRef.current?.contains(target) && (!target.closest('[data-canvas-interactive="true"]') || target.closest("[data-access-group-card]"))) event.preventDefault();
            }}
            onKeyDown={event => {
                if (event.key !== "Escape" || actionRequest || !(event.target instanceof Node) || !viewportRef.current?.contains(event.target)) return;
                if (secondaryRef.current) endSecondary(secondaryRef.current.pointerId, true);
                else if (multiSelectedIds.size) finishSelection([], null);
                event.preventDefault();
            }}
        >
            <div
                className="absolute left-0 top-0 origin-top-left"
                style={{
                    width: canvasSize.width,
                    height: canvasSize.height,
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
            >
                <svg className={cx("absolute inset-0 z-0", mode === "delete-link" ? "pointer-events-auto" : "pointer-events-none")} width={canvasSize.width} height={canvasSize.height} aria-hidden="true">
                    <defs>
                        <marker id="ab-arrow" viewBox="0 0 12 12" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                            <path d="M1,1 L1,11 L11,6 z" className={mode === "delete-link" ? "nex-access-arrow-danger" : "nex-access-arrow-neutral"} />
                        </marker>
                    </defs>
                    {edges.filter(e => visibleIds.has(e.parentGroupId) && visibleIds.has(e.childGroupId) && !collapsed.has(e.parentGroupId)).map((edge) => {
                        const connection = buildConnection(edge, positions, nodeSizes);
                        if (!connection) return null;
                        const removable = mode === "delete-link";
                        return (
                            <g key={edge._id} data-relation="hierarchy" data-focused={focus.edges.has(edge._id)} data-dimmed={focusedIds.length > 0 && !focus.edges.has(edge._id) && mode === "move"}>
                                {removable && (
                                    <path
                                        data-canvas-interactive="true"
                                        d={connection.path}
                                        className="pointer-events-auto cursor-pointer fill-none stroke-transparent stroke-[18]"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onDeleteEdge(edge._id);
                                        }}
                                    />
                                )}
                                <path
                                    ref={(element) => registerPathElement(edge._id, element)}
                                    d={connection.path}
                                    className={cx(
                                        "fill-none stroke-2",
                                        removable ? "nex-access-edge-danger" : "nex-access-edge-neutral",
                                    )}
                                    markerEnd="url(#ab-arrow)"
                                />
                                <circle
                                    cx={connection.ports.end.x}
                                    cy={connection.ports.end.y}
                                    r={4}
                                    className={cx(
                                        "stroke-2",
                                        removable ? "nex-access-arrow-danger nex-access-edge-danger" : "nex-access-arrow-neutral nex-access-edge-neutral",
                                    )}
                                />
                            </g>
                        );
                    })}
                </svg>

                {groups.filter(group => visibleIds.has(group._id)).map((group) => {
                    const point = positions[group._id] ?? computeInitialPosition(group, 0, edges);
                    return (
                        <GroupNode
                            key={group._id}
                            refCallback={registerNodeElement}
                            group={group}
                            tier={tier}
                            collapsed={collapsed.has(group._id)}
                            dimmed={focusedIds.length > 0 && !focus.nodes.has(group._id) && mode === "move"}
                            systemProtected={isSystemProtectedGroup(group, grants)}
                            busy={busy}
                            onUpdate={onUpdateGroup}
                            point={point}
                            members={membersByGroup.get(group._id) ?? []}
                            showUsers={showUsers}
                            selected={selectedGroupId === group._id}
                            connectSource={linkSourceId === group._id}
                            multiSelected={multiSelectedIds.has(group._id)}
                            userDropTarget={userDropTargetGroupId === group._id}
                            mode={mode}
                            onPointerDown={startDrag}
                            onUserPointerDown={startUserDrag}
                            onClick={handleNodeClick}
                            onUserClick={member => { setMultiSelectedIds(new Set()); setActionAnchor(null); handleUserClick(member); }}
                            onRemoveMembership={handleRemoveUserMembership}
                            selectedUserId={selectedUserId}
                            userLinkSource={userLinkSource}
                        />
                    );
                })}
            </div>
            <GraphMinimap nodes={mapNodes} selected={new Set(focusedIds)} viewport={viewportRef} pan={pan} zoom={zoom} onCenter={centerAt} onFit={() => fit()}/>
            {marquee && <div className="ab-graph-marquee" style={{ left: marquee.left, top: marquee.top, width: marquee.right - marquee.left, height: marquee.bottom - marquee.top }} />}
            {actionAnchor && selectionIds.length > 0 && <div ref={actionBarRef} className="ab-graph-actions" data-canvas-interactive="true" role="toolbar" aria-label="Azioni gruppi selezionati" style={{ left: actionPosition.x, top: actionPosition.y }} onPointerDown={event => event.stopPropagation()}>
                <span className="ab-graph-count">{selectionIds.length} {selectionIds.length === 1 ? "gruppo" : "gruppi"}</span>
                {selectionIds.length === 1 && <FDIconButton asMotion={false} variant="text" icon={<MdTune />} ariaLabel="Proprietà risorsa" title="Proprietà risorsa" disabled={busy} onClick={() => { setActionAnchor(null); setMultiSelectedIds(new Set()); onOpenGroupProperties?.(selectionIds[0]); }} />}
                <FDIconButton asMotion={false} variant="text" icon={<MdLinkOff />} ariaLabel="Scollega dai parent" title="Rimuovi i collegamenti ai parent nel draft" disabled={busy || !parentEdges.length} onClick={() => requestGroupAction("detach")} />
                <span title={deletionPlan.reason ?? "Elimina gruppi e relazioni alla pubblicazione"}><FDIconButton asMotion={false} variant="danger" icon={<MdDeleteOutline />} ariaLabel="Elimina gruppi" disabled={busy || !!deletionPlan.reason} onClick={() => requestGroupAction("delete")} /></span>
                <FDIconButton asMotion={false} variant="text" icon={<MdClose />} ariaLabel="Deseleziona" title="Deseleziona" onClick={() => finishSelection([], null)} />
            </div>}
            {actionError && <div className="ab-publish-error" role="alert" data-canvas-interactive="true">{actionError}</div>}
            <FDConfirmationDialog open={!!actionRequest} onClose={() => setActionRequest(null)} onConfirm={confirmGroupAction} confirmDisabled={busy || !!confirmedDeletionPlan?.reason} tone={actionRequest?.kind === "delete" ? "danger" : "warning"}
                title={actionRequest?.kind === "delete" ? "Elimina gruppi" : "Scollega dai parent"} confirmText="Aggiungi al draft"
                description={actionRequest?.kind === "delete" ? "Elimina i gruppi selezionati, tutte le loro membership, i grant diretti e i collegamenti gerarchici in entrata e in uscita. Utenti, risorse e gruppi non selezionati restano. Rimuovere anche un DENY può modificare o ampliare gli accessi effettivi." : "Rimuove soltanto i collegamenti in entrata ai gruppi selezionati. Può cambiare i permessi ereditati."}
                details="La cancellazione è definitiva solo dopo Pubblica. Prima puoi scartare il draft.">
                <ul className="max-h-48 overflow-auto text-sm">{groups.filter(g => actionRequest?.ids.includes(g._id)).map(g => <li key={g._id}>{g.name} · {g.key}</li>)}</ul>
                {confirmedDeletionPlan && <p className="text-xs nex-access-muted">Relazioni nel canvas: {confirmedDeletionPlan.edges.length} · Membership visibili: {confirmedDeletionPlan.memberships.length} · Grant diretti: {confirmedDeletionPlan.grants.length}. Il server rimuove anche i record non visibili o scaduti. {confirmedDeletionPlan.reason}</p>}
            </FDConfirmationDialog>
            {!actionAnchor ? <div role="status" className="ab-access-mode-hint">{modeCopy}</div> : null}
        </main>
    );
}

const GroupNode = memo(function GroupNode({ refCallback, group, point, members, showUsers, selected, connectSource, multiSelected, userDropTarget, mode, onPointerDown, onUserPointerDown, onClick, onUserClick, onRemoveMembership, selectedUserId, userLinkSource, systemProtected, busy, onUpdate, tier, collapsed, dimmed }: {
    refCallback: (groupId: ObjectIdString, element: HTMLDivElement | null) => void;
    group: AccessGroup;
    systemProtected: boolean;
    tier: ReturnType<typeof semanticZoom>;
    collapsed: boolean;
    dimmed: boolean;
    busy: boolean;
    onUpdate: (id: string, patch: GroupPropertiesPatch) => string | null;
    point: Point;
    members: CanvasMember[];
    showUsers: boolean;
    selected: boolean;
    connectSource: boolean;
    multiSelected: boolean;
    userDropTarget: boolean;
    mode: CanvasMode;
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>, group: AccessGroup) => void;
    onUserPointerDown: (event: ReactPointerEvent<HTMLElement>, member: CanvasMember) => void;
    onClick: (id: ObjectIdString) => void;
    onUserClick: (member: CanvasMember) => void;
    onRemoveMembership: (event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>, membershipId: ObjectIdString) => void;
    selectedUserId?: ObjectIdString | null;
    userLinkSource: UserLinkSource | null;
}) {
    const cursorClass = mode === "move" ? "cursor-grab active:cursor-grabbing" : mode === "connect" ? "cursor-crosshair" : mode === "multi-select" ? "cursor-cell" : "cursor-default";
    const nodeRef = useRef<HTMLDivElement | null>(null);
    const locked = systemProtected || Boolean(group.meta?.protected);
    const [edit, setEdit] = useState<{ field: "name" | "key"; value: string } | null>(null);
    const [editError, setEditError] = useState<string | null>(null);
    const startEdit = (field: "name" | "key", event: ReactMouseEvent) => {
        event.stopPropagation();
        if (busy || mode !== "move" || (field === "key" && locked)) return;
        setEditError(null);
        setEdit({ field, value: group[field] });
    };
    const saveEdit = () => {
        if (!edit || busy) return;
        const reason = onUpdate(group._id, { [edit.field]: edit.value });
        setEditError(reason);
        if (!reason) setEdit(null);
    };
    const labelPointerDown = (event: ReactPointerEvent) => {
        if (mode === "move" && event.button === 0 && !isGraphSelectionModifier(event)) event.stopPropagation();
    };


    useLayoutEffect(() => {
        const element = nodeRef.current;
        if (!element) return;

        refCallback(group._id, element);

        return () => {
            refCallback(group._id, null);
        };
    }, [group._id, refCallback]);

    return (
        <div
            ref={nodeRef}
            data-tone="group"
            data-tier={tier}
            data-dimmed={dimmed}
            data-canvas-interactive="true"
            className="absolute left-0 top-0 z-20 w-[270px] touch-none select-none will-change-transform"
            style={{ transform: `translate3d(${point.x}px, ${point.y}px, 0)` }}
        >
            <FDBox
                asMotion={false}
                radius="xl"
                variant="solid"
                className={cx(
                    "ab-access-node-surface relative z-20 nex-access-surface",
                    selected && "nex-access-selected",
                    connectSource && "nex-access-connect",
                    multiSelected && "nex-access-multi",
                    userDropTarget && "nex-access-drop",
                )}
            >
                <button
                    type="button"
                    data-access-group-card="true"
                    aria-label={group.name + " · " + group.key}
                    aria-pressed={selected || multiSelected}
                    onPointerDown={(event) => onPointerDown(event, group)}
                    onClick={event => { if (!isGraphSelectionModifier(event)) onClick(group._id); }}
                    className={cx("flex w-full items-start gap-3 p-4 text-left nex-access-focus", cursorClass)}
                >
                    <span className="ab-access-group-icon ab-semantic-icon"><MdAccountTree /><span className={`ab-access-kind-dot ${kindTone[group.kind] ?? "nex-access-neutral-fill"}`} /></span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate pr-6 text-base font-semibold tracking-tight nex-access-text" title="Doppio clic per modificare il nome" onPointerDown={labelPointerDown} onDoubleClick={event => startEdit("name", event)}>{group.name}</span>
                        <span className="ab-semantic-detail mt-0.5 block truncate pr-6 text-xs font-medium nex-access-muted" title={locked ? "Chiave protetta" : "Doppio clic per modificare la chiave"} onPointerDown={labelPointerDown} onDoubleClick={event => startEdit("key", event)}>{group.key}</span>
                        <span className="mt-1 flex items-center gap-1.5 text-xs font-medium nex-access-muted"><span className={`ab-graph-node-dot ${group.status === "ACTIVE" ? "nex-access-success-text" : "nex-access-danger-text"}`} />{kindLabel[group.kind] ?? group.kind} · {group.status === "ACTIVE" ? "Attivo" : "Disabilitato"}{collapsed ? " · Compresso" : ""}</span>
                        <span className="ab-semantic-detail mt-3 grid grid-cols-3 gap-1.5 text-center text-[0.68rem] font-medium nex-access-muted">
                            <span className="rounded-xl nex-access-subtle px-2 py-1"><b className="block text-sm nex-access-text">{group.membersCount ?? members.length}</b>Membri</span>
                            <span className="rounded-xl nex-access-subtle px-2 py-1"><b className="block text-sm nex-access-text">{group.grantsCount ?? 0}</b>Grant</span>
                            <span className="rounded-xl nex-access-subtle px-2 py-1"><b className="block text-sm nex-access-text">{group.inheritedGrantsCount ?? 0}</b>Ered.</span>
                        </span>
                    </span>
                </button>
                <div className="absolute right-2 top-2" onPointerDown={event => event.stopPropagation()} onContextMenu={event => event.preventDefault()}>
                    <FDIconButton asMotion={false} variant="text" icon={locked ? <MdLock /> : <MdLockOpen />} ariaLabel={locked ? "Sblocca gruppo" : "Proteggi gruppo"} title={systemProtected ? "Protezione di sistema" : locked ? "Sblocca gruppo" : "Proteggi gruppo"} disabled={busy || systemProtected} onClick={() => setEditError(onUpdate(group._id, { protected: !locked }))} />
                </div>
                {edit && <div className="absolute left-2 right-2 top-2 z-30" onPointerDown={event => event.stopPropagation()}><FDBox className="nex-access-surface" radius="xl" border pad="sm">
                    <FDInput autoFocus label={edit.field === "name" ? "Nome" : "Chiave"} value={edit.value} maxLength={edit.field === "name" ? 120 : 80} onChange={event => setEdit({ ...edit, value: event.target.value })} onKeyDown={event => { event.stopPropagation(); if (event.key === "Enter") { event.preventDefault(); saveEdit(); } else if (event.key === "Escape") { setEdit(null); setEditError(null); } }} fullWidth />
                    <div className="mt-2 flex gap-2">
                        <FDButton size="small" variant="soft" disabled={busy} onClick={saveEdit}>Applica</FDButton>
                        <FDButton size="small" variant="ghost" onClick={() => { setEdit(null); setEditError(null); }}>Annulla</FDButton>
                    </div>
                    {editError && <p role="alert" className="mt-1 text-xs nex-access-danger-text">{editError}</p>}
                </FDBox></div>}
                {!edit && editError && <p role="alert" className="px-3 pb-2 text-xs nex-access-danger-text">{editError}</p>}
            </FDBox>

            {showUsers ? (
                <MemberBranch
                    groupId={group._id}
                    members={members}
                    mode={mode}
                    selectedUserId={selectedUserId}
                    userLinkSource={userLinkSource}
                    onUserPointerDown={onUserPointerDown}
                    onUserClick={onUserClick}
                    onRemoveMembership={onRemoveMembership}
                />
            ) : null}
        </div>
    );
});

const MemberBranch = memo(function MemberBranch({ groupId, members, mode, selectedUserId, userLinkSource, onUserPointerDown, onUserClick, onRemoveMembership }: {
    groupId: ObjectIdString;
    members: CanvasMember[];
    mode: CanvasMode;
    selectedUserId?: ObjectIdString | null;
    userLinkSource: UserLinkSource | null;
    onUserPointerDown: (event: ReactPointerEvent<HTMLElement>, member: CanvasMember) => void;
    onUserClick: (member: CanvasMember) => void;
    onRemoveMembership: (event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>, membershipId: ObjectIdString) => void;
}) {
    if (members.length === 0) return null;

    const visibleMembers = members.slice(0, maxUserNodesPerGroup);
    const overflowCount = Math.max(0, members.length - visibleMembers.length);
    const renderedNodeCount = visibleMembers.length + (overflowCount > 0 ? 1 : 0);
    const branchHeight = userBranchTop + renderedNodeCount * userNodeHeight + Math.max(0, renderedNodeCount - 1) * userNodeGap;
    const startX = fallbackNodeWidth + 6;
    const startY = 74;
    const endX = fallbackNodeWidth + userBranchGap;
    const markerId = `ab-user-arrow-${groupId}`;

    return (
        <div
            className="pointer-events-none absolute left-0 top-0 z-10"
            style={{
                width: fallbackNodeWidth + userBranchGap + userNodeWidth,
                height: Math.max(branchHeight + userBranchTop, fallbackNodeHeight),
            }}
        >
            <svg
                className="absolute left-0 top-0 overflow-visible"
                width={fallbackNodeWidth + userBranchGap + userNodeWidth}
                height={Math.max(branchHeight + userBranchTop, fallbackNodeHeight)}
            >
                <defs>
                    <marker id={markerId} viewBox="0 0 12 12" markerWidth="10" markerHeight="10" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                        <path d="M1,1 L1,11 L11,6 z" className={mode === "delete-link" ? "nex-access-arrow-danger" : "nex-access-arrow-info"} />
                    </marker>
                </defs>
                {Array.from({ length: renderedNodeCount }).map((_, index) => {
                    const centerY = userBranchTop + index * (userNodeHeight + userNodeGap) + userNodeHeight / 2;
                    const controlA = startX + Math.max(36, (endX - startX) * 0.55);
                    const controlB = endX - 34;
                    return (
                        <g key={index}>
                            {mode === "delete-link" && members[index] ? (
                                <path
                                    data-canvas-interactive="true"
                                    d={`M ${startX} ${startY} C ${controlA} ${startY}, ${controlB} ${centerY}, ${endX - 4} ${centerY}`}
                                    className="pointer-events-auto cursor-pointer fill-none stroke-transparent stroke-[18]"
                                    onClick={(event: any) => onRemoveMembership(event, members[index].membership._id)}
                                />
                            ) : null}
                            <path
                                d={`M ${startX} ${startY} C ${controlA} ${startY}, ${controlB} ${centerY}, ${endX - 4} ${centerY}`}
                                className={cx(
                                    "fill-none stroke-[1.8] [stroke-dasharray:5_5]",
                                    mode === "delete-link" ? "nex-access-edge-danger" : "nex-access-edge-info",
                                )}
                                markerEnd={`url(#${markerId})`}
                            />
                        </g>
                    );
                })}
            </svg>

            <div
                className="absolute flex flex-col gap-3"
                style={{
                    left: fallbackNodeWidth + userBranchGap,
                    top: userBranchTop,
                    width: userNodeWidth,
                }}
            >
                {visibleMembers.map((member) => (
                    <UserMemberNode
                        key={member.membership._id}
                        member={member}
                        mode={mode}
                        selected={selectedUserId === member.user._id}
                        linkSource={userLinkSource?.membershipId === member.membership._id}
                        onPointerDown={onUserPointerDown}
                        onClick={onUserClick}
                        onRemoveMembership={onRemoveMembership}
                    />
                ))}
                {overflowCount > 0 ? <UserOverflowNode count={overflowCount} /> : null}
            </div>
        </div>
    );
});

const UserMemberNode = memo(function UserMemberNode({ member, mode, selected, linkSource, onPointerDown, onClick, onRemoveMembership }: {
    member: CanvasMember;
    mode: CanvasMode;
    selected: boolean;
    linkSource: boolean;
    onPointerDown: (event: ReactPointerEvent<HTMLElement>, member: CanvasMember) => void;
    onClick: (member: CanvasMember) => void;
    onRemoveMembership: (event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>, membershipId: ObjectIdString) => void;
}) {
    const { user } = member;
    const displayName = getUserDisplayName(user);
    const initials = displayName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("") || "U";

    const dragEnabled = mode === "move";

    return (
        <FDBox
            asMotion={false}
            radius="xl"
            variant="solid"
            data-canvas-interactive="true"
            role="button"
            tabIndex={0}
            onPointerDown={(event) => onPointerDown(event, member)}
            onClick={(event) => {
                event.stopPropagation();
                onClick(member);
            }}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClick(member);
                }
            }}
            className={cx(
                "pointer-events-auto group/user relative flex h-[68px] w-[224px] touch-none select-none items-center gap-3 ab-access-node-surface nex-access-surface px-3 pr-12 will-change-transform",
                dragEnabled ? "cursor-grab active:cursor-grabbing" : mode === "connect" ? "cursor-crosshair" : mode === "delete-link" ? "cursor-pointer" : "cursor-default",
                user.disabilitato && "ab-access-user-disabled",
                selected && "nex-access-selected",
                linkSource && "nex-access-connect",
            )}
            title={mode === "move" ? "Trascina su un altro gruppo per spostare l’utente" : mode === "connect" ? "Seleziona questo utente, poi il gruppo destinazione" : mode === "delete-link" ? "Rimuovi l’utente da questo gruppo" : displayName}
        >
            <span
                className={cx(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-xs font-black",
                    user.disabilitato
                        ? "nex-access-danger-soft nex-access-danger-text"
                        : "nex-access-info-soft nex-access-info-text",
                )}
            >
                {initials}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold nex-access-text">
                    {displayName}
                </span>
                <span className="mt-0.5 block truncate text-xs font-medium nex-access-muted">
                    {getUserRoleLabel(user)}
                </span>
                {linkSource ? (
                    <span className="mt-1 inline-flex rounded-full nex-access-success-soft px-2 py-0.5 text-[0.56rem] font-black uppercase tracking-[0.14em] nex-access-success-text">
                        Sorgente
                    </span>
                ) : user.disabilitato ? (
                    <span className="mt-1 inline-flex rounded-full nex-access-danger-soft px-2 py-0.5 text-[0.58rem] font-black uppercase tracking-[0.14em] nex-access-danger-text">
                        Disabilitato
                    </span>
                ) : null}
            </span>

            <span className="absolute right-2 top-2 flex flex-col gap-1 opacity-100 sm:opacity-0 sm:transition sm:group-hover/user:opacity-100 sm:group-focus-within/user:opacity-100">
                <span className="grid h-7 w-7 place-items-center rounded-xl nex-access-subtle nex-access-muted" aria-hidden="true">
                    {dragEnabled ? <MdDragIndicator /> : mode === "connect" ? <MdSwapHoriz /> : <MdLinkOff />}
                </span>
                <button
                    type="button"
                    data-canvas-interactive="true"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => onRemoveMembership(event, member.membership._id)}
                    className="grid h-7 w-7 place-items-center rounded-xl nex-access-danger-soft nex-access-danger-text transition nex-access-danger-hover nex-access-focus"
                    aria-label={`Rimuovi ${displayName} da questo gruppo`}
                    title="Rimuovi dal gruppo"
                >
                    <MdClose />
                </button>
            </span>
        </FDBox>
    );
});

const UserOverflowNode = memo(function UserOverflowNode({ count }: { count: number }) {
    return (
        <div className="grid h-[68px] w-[224px] place-items-center rounded-xl border border-dashed nex-access-border nex-access-surface px-3 text-center">
            <span>
                <span className="block text-sm font-semibold nex-access-text">+{count} utenti</span>
                <span className="mt-1 block text-xs font-medium nex-access-muted">altri membri diretti</span>
            </span>
        </div>
    );
});
