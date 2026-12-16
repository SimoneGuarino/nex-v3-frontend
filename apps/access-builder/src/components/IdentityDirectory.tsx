import { useEffect, useMemo, useRef, useState } from "react";
import { FDButton, FDIconButton, FDInput, FDSelect } from "@nex/fd-ui";
import { MdCenterFocusStrong, MdZoomIn, MdZoomOut, MdPersonAdd, MdRefresh, MdSearch, MdFilterList, MdClose, MdArrowBack, MdAccountTree } from "react-icons/md";
import { useRealtimeStore } from "@nex/realtime-store";
import { identityPresenceLayout, identityPresence, onlineIdentityIds } from "../engine/identityPresence";
import { getIdentityDirectory } from "../api/accessBuilderApi";
import { identityDirectoryRows, type IdentityDirectoryFilters } from "../engine/identityDirectory";
import type { AccessBuilderSnapshot, UserSummary } from "../model/types";

import { buildIdentityGraph, identityUserNodeId } from "../engine/identityGraph";
import { IdentityGraphWorld, identityName } from "./IdentityGraphWorld";
import { IdentityAvatar } from "./IdentityAvatar";
import { GraphMinimap } from "./GraphMinimap";
import { fitGraph, semanticZoom } from "../engine/canvas/semanticGraph";

interface Props {
    snapshot: AccessBuilderSnapshot;
    selectedUserId: string | null;
    selectedGroupId: string | null;
    onOpenGroup: (id: string, user: UserSummary) => void;
    onGraphModeChange: () => void;
    busy: boolean;
    refreshVersion: number;
    onOpenUser: (user: UserSummary) => void;
    onCreateUser: () => void;
    onError: (error: unknown) => void;
}
const initialFilters: IdentityDirectoryFilters = { search: "", status: "all", group: "all", role: "all", sort: "asc" };
export function IdentityDirectory({ snapshot, selectedUserId, selectedGroupId, busy, refreshVersion, onOpenUser, onOpenGroup, onGraphModeChange, onCreateUser, onError }: Props) {
    const { usersOnline, presenceAvailable, connection } = useRealtimeStore();
    const available = presenceAvailable && connection.admin;
    const onlineIds = useMemo(() => onlineIdentityIds(usersOnline), [usersOnline]);
    const [presenceFilter, setPresenceFilter] = useState("all");
    // Keep world geometry stable while the user is actively panning.
    const [frozenPresence, setFrozenPresence] = useState<{ available: boolean; ids: ReadonlySet<string> } | null>(null);
    const layoutAvailable = frozenPresence?.available ?? available;
    const layoutIds = frozenPresence?.ids ?? onlineIds;
    const presenceOf = (user: UserSummary) => identityPresence(user, available, onlineIds);
    const [users, setUsers] = useState<UserSummary[]>([]);
    const [filters, setFilters] = useState(initialFilters);
    const [searchOpen, setSearchOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const searchRegion = useRef<HTMLDivElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const [overviewCamera, setOverviewCamera] = useState({ zoom: 1, pan: { x: 40, y: 40 } });
    const [graphCamera, setGraphCamera] = useState({ zoom: 1, pan: { x: 40, y: 40 } });
    const [graphUserId, setGraphUserId] = useState<string | null>(null);
    const [overviewSelection, setOverviewSelection] = useState<string | null>(null);
    const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const enteringGraph = useRef(false);
    const graphMode = graphUserId !== null;
    useEffect(() => { if (!graphMode && searchOpen) searchRegion.current?.querySelector("input")?.focus(); }, [graphMode, searchOpen]);
    useEffect(() => { if (!graphMode && selectedUserId) setOverviewSelection(selectedUserId); }, [selectedUserId, graphMode]);
    const camera = graphMode ? graphCamera : overviewCamera;
    const setCamera = graphMode ? setGraphCamera : setOverviewCamera;
    const cancelClick = () => { if (clickTimer.current !== null) clearTimeout(clickTimer.current); clickTimer.current = null; };
    useEffect(() => () => { if (clickTimer.current !== null) clearTimeout(clickTimer.current); }, []);
    const gesture = useRef<{ id: number; x: number; y: number; px: number; py: number } | null>(null);
    const [reload, setReload] = useState(0);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        cancelClick();
        setLoading(true); setFailed(false);
        getIdentityDirectory(snapshot.tenant, controller.signal).then(result => {
            if (!controller.signal.aborted) setUsers(result);
        }).catch(error => {
            if (!controller.signal.aborted) { setFailed(true); onError(error); }
        }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [snapshot.tenant, refreshVersion, reload, onError]);

    const rows = useMemo(() => identityDirectoryRows(users, snapshot.groups, snapshot.memberships, snapshot.roles, filters), [users, snapshot.groups, snapshot.memberships, snapshot.roles, filters]);
    const allRows = useMemo(() => identityDirectoryRows(users, snapshot.groups, snapshot.memberships, snapshot.roles, { ...initialFilters, sort: filters.sort }), [users, snapshot.groups, snapshot.memberships, snapshot.roles, filters.sort]);
    const { nodes, regions } = useMemo(() => identityPresenceLayout(allRows.map(r => r.user), layoutAvailable, layoutIds), [allRows, layoutAvailable, layoutIds]);
    const matches = useMemo(() => new Set(rows.filter(r => presenceFilter === "all" || identityPresence(r.user, available, onlineIds) === presenceFilter).map(r => r.user._id)), [rows, presenceFilter, available, onlineIds]);
    const overviewId = overviewSelection || selectedUserId;
    const selected = useMemo(() => new Set(overviewId ? [overviewId] : []), [overviewId]);
    const graphUser = graphMode ? users.find(user => user._id === graphUserId) : undefined;
    const graph = useMemo(() => graphUserId === null ? null : buildIdentityGraph({
        tenant: snapshot.tenant, groups: snapshot.groups, edges: snapshot.edges, memberships: snapshot.memberships,
    }, graphUserId), [graphUserId, snapshot.tenant, snapshot.groups, snapshot.edges, snapshot.memberships]);
    const graphSelected = new Set(graphUserId === null ? [] : [selectedGroupId && graph?.nodes.some(n => n.group?._id === selectedGroupId) ? `group:${selectedGroupId}` : identityUserNodeId(graphUserId)]);
    const graphMinimapNodes = graph?.nodes.map(node => node.group || !graphUser ? node : { ...node, tone: presenceOf(graphUser) }) ?? [];
    const selectedDirectoryUser = users.find(user => user._id === overviewId);
    const enterGraph = (user: UserSummary) => {
        if (busy) return;
        cancelClick();
        gesture.current = null;
        setFrozenPresence(null);
        enteringGraph.current = true;
        setOverviewSelection(user._id);
        setGraphUserId(user._id);
        onGraphModeChange();
    };
    const leaveGraph = () => {
        cancelClick();
        gesture.current = null;
        setFrozenPresence(null);
        setGraphUserId(null);
        onGraphModeChange();
    };
    const selectIdentity = (user: UserSummary, detail: number) => {
        cancelClick();
        if (detail > 1) return;
        setOverviewSelection(user._id);
        if (detail === 0) { onOpenUser(user); return; }
        // Avoid opening a dock on the first pointer click of a double click.
        clickTimer.current = setTimeout(() => { clickTimer.current = null; onOpenUser(user); }, 350);
    };
    const fit = (onlyMatches = false) => {
        const el = viewport.current;
        if (!el) return;
        const next = fitGraph(onlyMatches ? nodes.filter(n => matches.has(n.id)) : regions, { width: el.clientWidth, height: el.clientHeight }, 0.1, 2.25);
        if (next) setOverviewCamera(next);
    };
    useEffect(() => {
        if (!graphMode && !loading && !failed) fit();
    }, [loading, failed, users, filters.sort]);
    const fitIdentity = (onlyUser = false) => {
        const el = viewport.current;
        if (!el || !graph) return;
        const next = fitGraph(onlyUser ? graph.nodes.filter(n => !n.group) : [graph.routeBounds],
            { x: 0, y: 85, width: el.clientWidth, height: Math.max(1, el.clientHeight - 155) }, 0.025, 1.4);
        if (next) setGraphCamera(next);
    };
    useEffect(() => {
        if (graphUser && graph && !loading && !failed && enteringGraph.current) {
            fitIdentity(); enteringGraph.current = false;
        }
    }, [graphUserId, graphUser, loading, failed]);
    const zoomAt = (factor: number, x: number, y: number) => setCamera(c => {
        const zoom = Math.max(graphMode ? 0.025 : 0.1, Math.min(2.25, c.zoom * factor));
        return { zoom, pan: { x: x - (x - c.pan.x) * zoom / c.zoom, y: y - (y - c.pan.y) * zoom / c.zoom } };
    });
    useEffect(() => {
        const el = viewport.current;
        if (!el) return;
        const wheel = (event: WheelEvent) => {
            if ((event.target as Element).closest('[data-canvas-interactive]')) return;
            event.preventDefault();
            const rect = el.getBoundingClientRect();
            zoomAt(Math.exp(-event.deltaY * 0.0018), event.clientX - rect.left, event.clientY - rect.top);
        };
        el.addEventListener("wheel", wheel, { passive: false });
        return () => el.removeEventListener("wheel", wheel);
    }, [graphMode]);
    const changeFilter = (key: keyof IdentityDirectoryFilters, value: string) => setFilters(previous => ({ ...previous, [key]: value }));
    const resetFilters = () => { setFilters(initialFilters); setPresenceFilter("all"); };
    const endPan = (event: { pointerId: number }) => { if (gesture.current?.id !== event.pointerId) return; gesture.current = null; setFrozenPresence(null); };
    const enabled = users.filter(u => !u.disabilitato).length;
    const onlineCount = users.filter(u => presenceOf(u) === "online").length;
    const presenceLabels = { online: "Online", offline: "Offline", unknown: "Presenza non disponibile", disabled: "Disabilitato" };
    const clusterLabels = { online: "Online", offline: "Offline", unknown: "Presenza non disponibile", disabled: "Disabilitati" };
    return (
        <main className="ab-identity-directory" aria-label={graphMode ? "Grafo individuale utente" : "Directory utenti"}>
            <div className="ab-identity-viewport nex-access-canvas" ref={viewport}
                    onPointerDown={event => {
                        if (gesture.current || (event.button !== 0 && event.button !== 1)) return;
                        if ((event.target as Element).closest('button,[data-canvas-interactive]')) return;
                        event.preventDefault();
                        if (!graphMode) setFrozenPresence({ available, ids: onlineIds });
                        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, px: camera.pan.x, py: camera.pan.y };
                        event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={event => { const g = gesture.current; if (g?.id === event.pointerId) setCamera(c => ({ ...c, pan: { x: g.px + event.clientX - g.x, y: g.py + event.clientY - g.y } })); }}
                    onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={endPan}>
                    {loading ? <p role="status" className="ab-identity-message">Caricamento degli account…</p> : failed ? <div className="ab-identity-message"><p role="alert">Non è stato possibile caricare gli utenti.</p><FDButton size="small" variant="soft" onClick={() => setReload(v => v + 1)}>Riprova</FDButton></div> : <>
                        <div className="ab-identity-world" style={{ transform: `translate(${camera.pan.x}px, ${camera.pan.y}px) scale(${camera.zoom})` }}>
                            {graphMode ? graphUser && graph && <IdentityGraphWorld graph={graph} user={graphUser} presence={presenceOf(graphUser)} tier={semanticZoom(camera.zoom)} selected={graphSelected} busy={busy} onOpenUser={onOpenUser} onOpenGroup={onOpenGroup}/> : <>
                            {regions.map(region => <section key={region.id} className="ab-identity-region" data-tone={region.tone} aria-label={`${clusterLabels[region.tone]}: ${region.count} utenti`} style={{ left: region.x, top: region.y, width: region.width, height: region.height }}>
                                <header className="ab-identity-region-header" style={{ fontSize: Math.min(42, Math.max(17, 12 / camera.zoom)) }}>
                                    <strong>{clusterLabels[region.tone]}</strong>
                                    <span>{region.count} utenti{(filters.search || presenceFilter !== "all" || filters.status !== "all" || filters.group !== "all" || filters.role !== "all") && ` · ${nodes.filter(n => n.tone === region.tone && matches.has(n.id)).length} risultati`}</span>
                                </header>
                            </section>)}
                            {allRows.map(({user,groups,roleLabels}, i) => <button key={user._id} type="button" className="ab-identity-node nex-access-focus" data-tone={nodes[i].tone} data-presence={presenceOf(user)} data-tier={semanticZoom(camera.zoom)} data-match={matches.has(user._id)} data-selected={selected.has(user._id)} style={{ left: nodes[i].x, top: nodes[i].y, width: nodes[i].width, height: nodes[i].height }} disabled={busy} onClick={event => selectIdentity(user, event.detail)} onDoubleClick={() => enterGraph(user)} onKeyDown={event => { if (event.altKey && event.key === "Enter") { event.preventDefault(); enterGraph(user); } }} title="Doppio click per aprire il grafo" aria-label={`Apri profilo ${user.username}: ${presenceLabels[presenceOf(user)]}`}>
                                <IdentityAvatar user={user} presenceLabel={presenceLabels[presenceOf(user)]}/>
                                <span className="ab-identity-copy"><strong>{[user.nome,user.cognome].filter(Boolean).join(" ") || user.username}</strong><small className="ab-identity-detail">{user.username}</small><small className="ab-identity-detail">{roleLabels.join(", ") || "—"}</small><small>{groups.length} gruppi · {presenceLabels[presenceOf(user)]}</small></span>
                            </button>)}
                            </>}
                        </div>
                        {graphMode && !graphUser && <p className="ab-identity-message" role="status">L'utente non è più presente nella directory.</p>}
                        <div className="ab-identity-controls ab-chrome-surface" data-canvas-interactive="true">
                            <FDIconButton asMotion={false} variant="text" icon={<MdZoomOut/>} ariaLabel="Riduci zoom" onClick={() => zoomAt(0.8, (viewport.current?.clientWidth ?? 0)/2, (viewport.current?.clientHeight ?? 0)/2)}/>
                            <span>{Math.round(camera.zoom*100)}%</span>
                            <FDIconButton asMotion={false} variant="text" icon={<MdZoomIn/>} ariaLabel="Aumenta zoom" onClick={() => zoomAt(1.25, (viewport.current?.clientWidth ?? 0)/2, (viewport.current?.clientHeight ?? 0)/2)}/>
                            <FDIconButton asMotion={false} variant="text" icon={<MdCenterFocusStrong/>} ariaLabel={graphMode ? "Inquadra il grafo" : "Inquadra tutti i cluster"} onClick={() => graphMode ? fitIdentity() : fit()}/>
                            {graphMode ? <FDButton size="small" variant="ghost" disabled={!graphUser} onClick={() => fitIdentity(true)}>Centra utente</FDButton> : <>
                                <FDButton size="small" variant="ghost" disabled={!matches.size} onClick={() => fit(true)}>Centra risultati</FDButton>
                                <span aria-live="polite">{matches.size}/{allRows.length} utenti</span>
                            </>}
                        </div>
                        {graphMode ? graphUser && graph && <GraphMinimap nodes={graphMinimapNodes} selected={graphSelected} viewport={viewport} pan={camera.pan} zoom={camera.zoom} onFit={() => fitIdentity()} onCenter={point => setCamera(c => ({ ...c, pan: { x: (viewport.current?.clientWidth ?? 0)/2-point.x*c.zoom, y: (viewport.current?.clientHeight ?? 0)/2-point.y*c.zoom } }))}/> :
                        <GraphMinimap nodes={nodes} regions={regions} selected={selected} viewport={viewport} pan={camera.pan} zoom={camera.zoom} onFit={() => fit()} onCenter={point => setCamera(c => ({ ...c, pan: { x: (viewport.current?.clientWidth ?? 0)/2-point.x*c.zoom, y: (viewport.current?.clientHeight ?? 0)/2-point.y*c.zoom } }))}/>}
                    </>}
                </div>
            {graphMode ? <div className="ab-identity-floating-tools" data-canvas-interactive="true">
                <div className="ab-identity-tool-row ab-chrome-surface ab-identity-graph-heading">
                    <FDIconButton asMotion={false} variant="text" icon={<MdArrowBack/>} ariaLabel="Torna agli utenti" title="Torna agli utenti" onClick={leaveGraph}/>
                    <strong>{graphUser ? identityName(graphUser) : "Identity Graph"}</strong>
                    <FDIconButton asMotion={false} variant="text" icon={<MdAccountTree/>} ariaLabel="Inquadra gerarchia" title="Inquadra gerarchia" disabled={!graphUser} onClick={() => fitIdentity()}/>
                </div>
                {graphUser && graph && <div className="ab-identity-graph-summary ab-chrome-surface">
                    <span>{graph.directCount} diretti · {graph.ancestorCount} antenati</span>
                    <span className="ab-identity-graph-key"><i/> Appartenenza diretta</span>
                    <span className="ab-identity-graph-key"><i data-hierarchy="true"/> Gerarchia</span>
                    {graph.directCount === 0 && <span>Nessun gruppo diretto.</span>}
                    {graph.missingCount > 0 && <span role="status">{graph.missingCount} riferimenti a gruppi non disponibili.</span>}
                    {graph.hasCycle && <span role="status">Gerarchia ciclica o non ordinabile.</span>}
                    <small>Relazioni del draft, non permessi effettivi.</small>
                </div>}
            </div> : <div className="ab-identity-floating-tools" data-canvas-interactive="true" onKeyDown={event => { if (event.key === "Escape") { setSearchOpen(false); setFiltersOpen(false); } }}>
                <div className="ab-identity-tool-row ab-chrome-surface">
                    <FDIconButton asMotion={false} variant={searchOpen || filters.search ? "primary" : "text"} icon={<MdSearch />} ariaLabel="Cerca utenti" title="Cerca utenti" onClick={() => { setSearchOpen(v => !v); setFiltersOpen(false); }} />
                    <FDIconButton asMotion={false} variant={filtersOpen || presenceFilter !== "all" || filters.status !== "all" || filters.group !== "all" || filters.role !== "all" || filters.sort !== "asc" ? "primary" : "text"} icon={<MdFilterList />} ariaLabel="Filtri utenti" title="Filtri utenti" onClick={() => { setFiltersOpen(v => !v); setSearchOpen(false); }} />
                    {searchOpen && <div className="ab-identity-search" ref={searchRegion}>
                        <FDInput label="Cerca utenti" variant="filled" size="sm" animatedLabel={false} placeholder="Nome, cognome o username" value={filters.search} onChange={event => changeFilter("search",event.target.value)} fullWidth />
                        <FDIconButton asMotion={false} variant="text" icon={<MdClose />} ariaLabel="Chiudi ricerca" onClick={() => setSearchOpen(false)} />
                    </div>}
                </div>
                {filtersOpen && <div className="ab-identity-filter-panel ab-chrome-surface">
                    <FDSelect label="Presenza" animatedLabel={false} size="sm" variant="filled" value={presenceFilter} clearable={false} options={[{value:"all",label:"Tutti"},{value:"online",label:"Online"},{value:"offline",label:"Offline"},{value:"unknown",label:"Non disponibile"}]} onChange={v => typeof v === "string" && setPresenceFilter(v)} fullWidth />
                    <FDSelect label="Stato" animatedLabel={false} size="sm" variant="filled" value={filters.status} clearable={false} options={[{value:"all",label:"Tutti"},{value:"active",label:"Attivi"},{value:"disabled",label:"Disabilitati"}]} onChange={v => typeof v === "string" && changeFilter("status",v)} fullWidth />
                    <FDSelect label="Gruppo diretto" searchable animatedLabel={false} size="sm" variant="filled" value={filters.group} clearable={false} options={[{value:"all",label:"Tutti"},{value:"none",label:"Senza gruppo"},...snapshot.groups.map(g=>({value:g._id,label:g.name}))]} onChange={v => typeof v === "string" && changeFilter("group",v)} fullWidth />
                    <FDSelect label="Qualifica" animatedLabel={false} size="sm" variant="filled" value={filters.role} clearable={false} options={[{value:"all",label:"Tutte"},...snapshot.roles.map(r=>({value:String(r.id),label:r.name}))]} onChange={v => typeof v === "string" && changeFilter("role",v)} fullWidth />
                    <FDSelect label="Ordina" animatedLabel={false} size="sm" variant="filled" value={filters.sort} clearable={false} options={[{value:"asc",label:"Cognome A–Z"},{value:"desc",label:"Cognome Z–A"},{value:"username",label:"Username"}]} onChange={v => typeof v === "string" && changeFilter("sort",v)} fullWidth />
                    <FDButton size="small" variant="ghost" color="neutral" onClick={resetFilters}>Azzera filtri</FDButton>
                </div>}
            </div>}
            {!graphMode && <div className="ab-identity-account-tools ab-chrome-surface" data-canvas-interactive="true">
                <span className="ab-identity-account-count">{loading ? "Caricamento…" : failed ? "Directory non disponibile" : `${users.length} account · ${available ? `${onlineCount} online · ${enabled - onlineCount} offline` : "Presenza non disponibile"} · ${users.length - enabled} disabilitati`}</span>
                <FDIconButton asMotion={false} variant="text" icon={<MdAccountTree/>} ariaLabel="Apri grafo utente selezionato" title="Apri grafo utente selezionato" disabled={!selectedDirectoryUser || loading || failed || busy} onClick={() => selectedDirectoryUser && enterGraph(selectedDirectoryUser)}/>
                <FDIconButton asMotion={false} variant="text" icon={<MdRefresh />} ariaLabel="Aggiorna directory" title="Aggiorna directory" disabled={loading || busy} onClick={() => setReload(value => value + 1)} />
                <FDIconButton asMotion={false} variant="text" icon={<MdPersonAdd />} ariaLabel="Nuovo utente" title="Nuovo utente" disabled={busy} onClick={onCreateUser} />
            </div>}
        </main>
    );
}
