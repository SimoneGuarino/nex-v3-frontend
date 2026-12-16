import { useEffect, useState, type ReactNode } from "react";
import { notifyShellLoadingReady } from "@nex/shared-platform";
import { FDBox, FDButton, FDIconButton, FDSnackbar } from "@nex/fd-ui";
import {
    MdAccountTree,
    MdAddLink,
    MdAltRoute,
    MdCenterFocusStrong,
    MdClose,
    MdLinkOff,
    MdOpenWith,
    MdPendingActions,
    MdPeople,
    MdPersonAdd,
    MdSelectAll,
    MdTune,
    MdZoomIn,
    MdZoomOut,
} from "react-icons/md";
import { CreateUserDialog } from "./components/CreateUserDialog";
import { EffectiveAccessPreviewPanel } from "./components/EffectiveAccessPreviewPanel";
import { IdentityDirectory } from "./components/IdentityDirectory";
import { GroupInspectorPanel } from "./components/GroupInspectorPanel";
import { GroupTreePanel } from "./components/GroupTreePanel";
import {
    OrganizationCanvas,
    type CanvasMode,
} from "./components/OrganizationCanvas";
import { PendingChangesBar } from "./components/PendingChangesBar";
import { NavigationResourcesCanvas } from "./components/NavigationResourcesCanvas";
import { NavigationResourceExplorer } from "./components/NavigationResourceExplorer";
import { NavigationResourceInspectorPanel } from "./components/NavigationResourceInspectorPanel";
import type { GraphCommand } from "./engine/canvas/semanticGraph";
import { useAccessBuilderState } from "./hooks/useAccessBuilderState";
import "./graphFirst.css";

type WorkspaceMode = "access" | "navigation" | "users" | "settings";
type PanelKey = "preview" | "draft";

type PanelMeta = {
    title: string;
    subtitle: string;
    icon: ReactNode;
};

const panelMeta: Record<"draft", PanelMeta> = {
    draft: {
        title: "Modifiche draft",
        subtitle: "Modifiche non pubblicate",
        icon: <MdPendingActions />,
    },
};

function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

function clampZoom(value: number) {
    return Math.min(2.25, Math.max(0.25, Number(value.toFixed(3))));
}

function App() {
    const state = useAccessBuilderState();
    const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("access");
    const [activePanel, setActivePanel] = useState<PanelKey | null>(null);
    const [accessExplorerOpen, setAccessExplorerOpen] = useState(false);
    const [groupPropertiesOpen, setGroupPropertiesOpen] = useState(false);
    const [groupInitialSection, setGroupInitialSection] = useState<"members" | "permissions">("permissions");
    const [userProfileRequest, setUserProfileRequest] = useState(0);
    const [createUserOpen, setCreateUserOpen] = useState(false);
    const [directoryVersion, setDirectoryVersion] = useState(0);
    const openUserProfile = (id: string, groupId: string | null = null) => {
        state.setSelectedUserId(id);
        if (workspaceMode === "users") state.setSelectedGroupId(null);
        else if (groupId) state.setSelectedGroupId(groupId);
        setUserProfileRequest(value => value + 1);
        setGroupPropertiesOpen(false);
        setActivePanel("preview");
        if (window.matchMedia("(max-width: 900px)").matches) setAccessExplorerOpen(false);
    };
    const openGroupProperties = (id: string, section: "members" | "permissions" = "permissions") => {
        state.setSelectedGroupId(id);
        setGroupInitialSection(section);
        setActivePanel(null);
        setGroupPropertiesOpen(true);
        if (window.matchMedia("(max-width: 900px)").matches) setAccessExplorerOpen(false);
    };
    const resetAccessDocks = () => { setAccessExplorerOpen(false); setGroupPropertiesOpen(false); };
    const [canvasMode, setCanvasMode] = useState<CanvasMode>("move");
    const [showUsersOnCanvas, setShowUsersOnCanvas] = useState(false);
    const [canvasZoom, setCanvasZoom] = useState(1);
    const [viewportResetSignal, setViewportResetSignal] = useState(0);
    const [graphCommand, setGraphCommand] = useState<(GraphCommand & { workspace: WorkspaceMode }) | null>(null);
    const sendGraphCommand = (kind: GraphCommand["kind"], id?: string) => {
        setCanvasMode("move");
        setGraphCommand(old => ({ kind, id, sequence: (old?.sequence ?? 0) + 1, workspace: workspaceMode }));
    };
    const [explorerOpen, setExplorerOpen] = useState(false);
    const [propertiesOpen, setPropertiesOpen] = useState(false);
    const [creationMode, setCreationMode] = useState(false);
    const [routeSelection, setRouteSelection] = useState<string[]>([]);
    const [explorerRequest, setExplorerRequest] = useState<{ id: string; sequence: number } | null>(null);

    const selectNavigationResources = (ids: string[], openProperties = true) => {
        setRouteSelection(ids);
        state.setSelectedResourceId(ids.length === 1 ? ids[0] : null);
        if (ids.length !== 1) setPropertiesOpen(false);
        else if (openProperties) { setCreationMode(false); setPropertiesOpen(true); }
        if (ids.length === 1 && openProperties && window.matchMedia("(max-width: 900px)").matches) setExplorerOpen(false);
    };
    const selectFromExplorer = (id: string) => {
        selectNavigationResources([id]);
        setExplorerRequest(old => ({ id, sequence: (old?.sequence ?? 0) + 1 }));
        if (window.matchMedia("(max-width: 900px)").matches) setExplorerOpen(false);
    };

    useEffect(() => {
        if (workspaceMode === "navigation" && state.selectedResourceId) setRouteSelection([state.selectedResourceId]);
    }, [workspaceMode, state.selectedResourceId]);

    useEffect(() => {
        window.dispatchEvent(
            new CustomEvent("nex:mfe-ready", { detail: { app: "access-builder" } }),
        );
        if (window.parent && window.parent !== window) {
            window.parent.postMessage(
                { type: "nex:mfe-ready", app: "access-builder" },
                "*",
            );
        }
        notifyShellLoadingReady({
            app: "access-builder",
            source: "access-builder-root-mounted",
        });
    }, []);

    const togglePanel = (key: "draft") => {
        if (workspaceMode === "navigation") { setExplorerOpen(false); setPropertiesOpen(false); }
        if (workspaceMode === "access") resetAccessDocks();
        setActivePanel(current => current === key ? null : key);
    };
    const openCreateUser = () => {
        setGroupPropertiesOpen(false);
        setActivePanel(null);
        setCreateUserOpen(true);
    };

    const resetCanvasViewport = () => {
        setCanvasZoom(1);
        setViewportResetSignal((value) => value + 1);
    };

    if (state.isLoading) {
        return (
            <div className="grid min-h-screen place-items-center nex-workspace-canvas p-6">
                <FDBox
                    radius="2xl"
                    shadow="xl"
                    pad="lg"
                    border
                    className="w-full max-w-md text-center"
                >
                    <div className="text-xs font-black uppercase tracking-[0.24em] nex-workspace-muted">
                        NEX v3
                    </div>
                    <div className="mt-2 text-2xl font-black tracking-tight">
                        Caricamento Access Builder…
                    </div>
                    <div className="mt-5 h-2 overflow-hidden rounded-full nex-workspace-divider">
                        <div className="h-full w-1/2 animate-pulse rounded-full nex-workspace-accent-fill" />
                    </div>
                </FDBox>
            </div>
        );
    }

    if (state.error || !state.snapshot) {
        return (
            <div className="grid min-h-screen place-items-center nex-workspace-canvas p-6">
                <FDBox
                    variant="solid"
                    radius="2xl"
                    shadow="xl"
                    pad="lg"
                    border
                    className="w-full max-w-xl"
                >
                    <div className="text-xs font-black uppercase tracking-[0.24em] nex-workspace-danger-text">
                        Errore
                    </div>
                    <h1 className="mt-2 text-2xl font-black tracking-tight nex-workspace-secondary">
                        Access Builder non disponibile
                    </h1>
                    <p className="mt-3 text-sm nex-workspace-secondary">
                        {state.error ?? "Snapshot non disponibile"}
                    </p>
                </FDBox>
            </div>
        );
    }

    const activeMeta = activePanel === "draft" ? panelMeta.draft : null;

    return (
        <div className={cx("relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace", workspaceMode === "navigation" && "ab-route-workspace", workspaceMode === "access" && "ab-access-workspace", workspaceMode === "users" && "ab-directory-workspace", ((workspaceMode === "navigation" && explorerOpen) || (workspaceMode === "access" && accessExplorerOpen)) && "ab-explorer-open", (workspaceMode === "access" || workspaceMode === "users") && ((groupPropertiesOpen && !!state.selectedGroup) || activePanel === "preview") && "ab-group-inspector-open")}>
            <div className="fixed bottom-4 right-4 z-[100] flex max-w-[calc(100vw-32px)] flex-col gap-2 pointer-events-none">
                {state.feedback.map(item => <ContextualSnackbar key={item.id} item={item} onDismiss={state.dismissFeedback} />)}
            </div>
            {state.publishError && !state.publishConflict ? (
                <div role="alert" className="ab-publish-error">Pubblicazione non confermata. {state.publishError} Il draft non viene scartato automaticamente.</div>
            ) : null}
            {state.publishConflict ? (
                <div className="fixed left-1/2 top-4 z-[80] w-[min(560px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border nex-workspace-warning nex-workspace-warning-border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur">
                    Snapshot Access Builder non aggiornato: un altro utente ha pubblicato modifiche. Aggiorna o scarta il draft prima di ripubblicare.
                </div>
            ) : null}
            {workspaceMode === "access" ? (
                <OrganizationCanvas
                    groups={state.snapshot.groups}
                    edges={state.snapshot.edges}
                    memberships={state.snapshot.memberships}
                    users={state.snapshot.users}
                    selectedGroupId={state.selectedGroupId}
                    selectedUserId={state.selectedUserId}
                    mode={canvasMode}
                    zoom={canvasZoom}
                    showUsers={showUsersOnCanvas}
                    viewportResetSignal={viewportResetSignal}
                    command={graphCommand?.workspace === workspaceMode ? graphCommand : null}
                    onZoomChange={(nextZoom) => setCanvasZoom(clampZoom(nextZoom))}
                    onSelectGroup={state.setSelectedGroupId}
                    onOpenGroupProperties={openGroupProperties}
                    onUpdateGroup={state.updateGroupProperties}
                    grants={state.snapshot.grants}
                    busy={state.isPublishing}
                    onGroupSelection={ids => {
                        state.setSelectedGroupId(ids.length === 1 ? ids[0] : null);
                        state.setSelectedUserId(null);
                        setGroupPropertiesOpen(false);
                        setActivePanel(current => current === "preview" ? null : current);
                    }}
                    onDeleteGroups={state.deleteGroups}
                    onSelectUser={state.setSelectedUserId}
                    onOpenUserProfile={openUserProfile}
                    onCreateEdge={state.createEdge}
                    onDeleteEdge={state.removeEdge}
                    onRemoveMembership={state.removeMembership}
                    onMoveMembership={state.moveMembershipToGroup}
                    layoutPositions={state.accessCanvasPositions}
                    onLayoutPositionsChange={state.recordCanvasLayoutPositions}
                />
            ) : workspaceMode === "navigation" ? (
                <NavigationResourcesCanvas
                    resources={state.snapshot.resources}
                    selectedResourceId={state.selectedResourceId}
                    mode={canvasMode}
                    zoom={canvasZoom}
                    viewportResetSignal={viewportResetSignal}
                    command={graphCommand?.workspace === workspaceMode ? graphCommand : null}
                    onZoomChange={(nextZoom) => setCanvasZoom(clampZoom(nextZoom))}
                    onSelectResources={selectNavigationResources}
                    explorerRequest={explorerRequest}
                    onOpenProperties={() => { setCreationMode(false); setPropertiesOpen(true); }}
                    onDisableResource={state.disableNavigationResource}
                    busy={state.isPublishing}
                    onSetParent={state.setNavigationParent}
                    onClearParent={state.clearNavigationParent}
                    layoutPositions={state.routeCanvasPositions}
                    onLayoutPositionsChange={state.recordNavigationLayoutPositions}
                />
            ) : workspaceMode === "users" ? (
                <IdentityDirectory
                    snapshot={state.snapshot}
                    selectedUserId={activePanel === "preview" ? state.selectedUserId : null}
                    busy={state.isUserProfileSaving || state.isPublishing}
                    refreshVersion={directoryVersion}
                    onError={state.enqueueSnackbar}
                    onCreateUser={openCreateUser}
                    onOpenUser={user => { state.registerDirectoryUser(user); openUserProfile(user._id); }}
                />
            ) : (
                <div className="absolute inset-0 grid place-items-center nex-workspace-canvas">
                    <FDBox radius="2xl" border shadow="xl" pad="lg" className="w-[min(560px,calc(100vw-2rem))] text-center">
                        <div className="text-xs font-black uppercase tracking-[0.22em] nex-workspace-muted">NEX v3</div>
                        <div className="mt-2 text-2xl font-black">Impostazioni applicative</div>
                        <p className="mt-3 text-sm font-semibold nex-workspace-muted">Sezione predisposta per blocchi configurativi generali. Verrà collegata a generals_configs nella fase dedicata.</p>
                    </FDBox>
                </div>
            )}

            {((workspaceMode === "navigation" && !explorerOpen) || (workspaceMode === "access" && !accessExplorerOpen)) ? (
                    <FDBox radius="xl" variant="solid" className="ab-explorer-trigger ab-chrome-surface">
                        <FDButton asMotion={false} color="neutral" variant="ghost" icon={<MdAltRoute />} aria-expanded={false}
                            onClick={() => { if (workspaceMode === "access") { if (activePanel === "draft" || window.matchMedia("(max-width: 900px)").matches) setActivePanel(null); if (window.matchMedia("(max-width: 900px)").matches) setGroupPropertiesOpen(false); setAccessExplorerOpen(true); return; } setActivePanel(null); if (window.matchMedia("(max-width: 900px)").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>
                            Esplora risorse
                        </FDButton>
                    </FDBox>
            ) : null}
            <div className="ab-topbar-region">
                <FDBox radius="xl" variant="solid" pad="xs" role="toolbar" aria-label="Sezioni Access Builder" data-graph-topbar="true" className="ab-workspace-topbar ab-chrome-surface">
                    <div className="flex min-w-0 flex-wrap items-center justify-center gap-1">
                    <WorkspaceButton active={workspaceMode === "access"} icon={<MdAccountTree />} label="Organizzazione" onClick={() => { if (workspaceMode === "access") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode("access"); setCanvasMode("move"); setActivePanel(null); }} />
                    <WorkspaceButton active={workspaceMode === "navigation"} icon={<MdAltRoute />} label="Navigazione" onClick={() => { if (workspaceMode === "navigation") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode("navigation"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode("move"); }} />
                    <WorkspaceButton active={workspaceMode === "users"} icon={<MdPeople />} label="Utenti" onClick={() => { if (workspaceMode === "users") return; resetAccessDocks(); setGraphCommand(null); setActivePanel(null); state.setSelectedGroupId(null); state.setSelectedUserId(null); setWorkspaceMode("users"); }} />
                    <WorkspaceButton active={workspaceMode === "settings"} icon={<MdTune />} label="Config" onClick={() => { resetAccessDocks(); setGraphCommand(null); setWorkspaceMode("settings"); setCanvasMode("move"); setActivePanel(null); }} />
                    <span className="ab-toolbar-divider" aria-hidden="true" />
                    <ToolbarButton
                        active={activePanel === "draft"}
                        icon={panelMeta.draft.icon}
                        label={`Draft ${state.pendingChanges.length || ""}`}
                        onClick={() => togglePanel("draft")}
                    />
                    <FDButton
                        size="small"
                        radius="xl"
                        color="primary"
                        variant="solid"
                        disabled={state.pendingChanges.length === 0 || state.isPublishing}
                        loading={state.isPublishing}
                        onClick={async () => {
                            try { return await state.publish(); } catch { return undefined; }
                        }}
                    >
                        Pubblica{" "}
                        {state.pendingChanges.length > 0
                            ? `(${state.pendingChanges.length})`
                            : ""}
                    </FDButton>
                    </div>
                </FDBox>
            </div>

            {(workspaceMode === "access" || workspaceMode === "navigation") ? (
                <CanvasActionToolbar
                    mode={canvasMode}
                    access={workspaceMode === "access"}
                    busy={state.isPublishing}
                    onLayout={() => sendGraphCommand("layout")}
                    onFit={() => sendGraphCommand("fit")}
                    onFocus={() => sendGraphCommand("focus")}
                    onCollapse={() => sendGraphCommand("collapse")}
                    showUsers={showUsersOnCanvas}
                    onChangeMode={setCanvasMode}
                    onToggleUsers={() => setShowUsersOnCanvas((value) => !value)}
                    onCreateUser={openCreateUser}
                />
            ) : null}

            {(workspaceMode === "access" || workspaceMode === "navigation") ? (
                <CanvasZoomToolbar
                    zoom={canvasZoom}
                    onZoomIn={() => setCanvasZoom((value) => clampZoom(value * 1.12))}
                    onZoomOut={() => setCanvasZoom((value) => clampZoom(value / 1.12))}
                    onZoomReset={resetCanvasViewport}
                />
            ) : null}

            {workspaceMode === "navigation" && explorerOpen ? (
                <GraphOverlay title="Esplora risorse" side="left" onClose={() => setExplorerOpen(false)}>
                    <NavigationResourceExplorer resources={state.snapshot.resources} selectedIds={routeSelection} onSelect={selectFromExplorer} onCreate={() => { setCreationMode(true); setPropertiesOpen(true); if (window.matchMedia("(max-width: 900px)").matches) setExplorerOpen(false); }} />
                </GraphOverlay>
            ) : null}
            {workspaceMode === "navigation" && propertiesOpen ? (
                <GraphOverlay title={creationMode ? "Nuova risorsa" : "Proprietà risorsa"} side="right" onClose={() => setPropertiesOpen(false)}>
                    <NavigationResourceInspectorPanel
                        resources={state.snapshot.resources}
                        selectedResource={state.selectedResource}
                        onSelectRelated={selectFromExplorer}
                        createOnly={creationMode}
                        busy={state.isPublishing}
                        onCreateResource={payload => { state.createNavigationResource(payload); setCreationMode(false); }}
                        onUpdateResource={state.updateNavigationResource}
                        onClearParent={state.clearNavigationParent}
                        onDisableResource={state.disableNavigationResource}
                    />
                </GraphOverlay>
            ) : null}
            {workspaceMode === "access" && accessExplorerOpen ? (
                <GraphOverlay title="Esplora risorse" side="left" onClose={() => setAccessExplorerOpen(false)}>
                    <GroupTreePanel
                        groups={state.snapshot.groups}
                        edges={state.snapshot.edges}
                        selectedGroupId={state.selectedGroupId}
                        onSelectGroup={id => { openGroupProperties(id); sendGraphCommand("focus", id); }}
                        onCreateGroup={state.createGroup}
                        users={state.snapshot.users}
                        selectedUserId={state.selectedUserId}
                        onOpenUserProfile={id => openUserProfile(id)}
                        onCreateUser={openCreateUser}
                    />
                </GraphOverlay>
            ) : null}
            {workspaceMode === "access" && groupPropertiesOpen && !!state.selectedGroup ? (
                <GraphOverlay title={groupInitialSection === "members" ? "Membri del gruppo" : "Proprietà risorsa"} side="right" onClose={() => setGroupPropertiesOpen(false)}>
                    <GroupInspectorPanel
                        key={`${state.selectedGroup?._id}:${groupInitialSection}`}
                        initialSection={groupInitialSection}
                        membersOnly={groupInitialSection === "members"}
                        group={state.selectedGroup}
                        allGroups={state.snapshot.groups}
                        allGrants={state.snapshot.grants}
                        onUpdateGroup={state.updateGroupProperties}
                        resources={state.snapshot.resources}
                        pendingChanges={state.pendingChanges}
                        busy={state.isPublishing}
                        onGrantChange={state.setResourceGrantForSelectedGroup}
                        memberships={state.selectedGroupMemberships}
                        membershipsForUser={state.snapshot.memberships}
                        grants={state.selectedGroupGrants}
                        users={state.snapshot.users}
                        selectedUserId={state.selectedUserId}
                        onSelectUser={state.setSelectedUserId}
                        onOpenUserProfile={id => openUserProfile(id, state.selectedGroupId)}
                        onAddSelectedUser={state.addSelectedUserToSelectedGroup}
                        onRemoveMembership={state.removeMembership}
                        onMoveMembership={state.moveMembershipToGroup}
                        onRemoveGrant={state.removeGrant}
                    />
                </GraphOverlay>
            ) : null}
            {(workspaceMode === "access" || workspaceMode === "users") && activePanel === "preview" ? (
                <GraphOverlay title={workspaceMode === "users" ? "Profilo utente" : "Proprietà risorsa"} side="right" onClose={() => setActivePanel(null)}>
                        {workspaceMode === "users" && <FDBox variant="solid" radius="xl" border pad="md" className="mb-3">
                            <h3 className="text-sm font-semibold">Gruppi diretti (draft corrente)</h3>
                            <div className="ab-directory-groups mt-2">{state.snapshot.groups.filter(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)).map(group => <span className="ab-directory-group" key={group._id}>{group.name}</span>)}</div>
                            {!state.snapshot.groups.some(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)) && <p className="text-xs nex-access-muted mt-2">Nessun gruppo diretto.</p>}
                        </FDBox>}
                        <EffectiveAccessPreviewPanel
                            key={`${state.selectedUserId ?? "none"}:${userProfileRequest}`}
                            identityLocked={workspaceMode === "users"}
                            hasDraft={state.pendingChanges.length > 0}
                            users={state.snapshot.users}
                            roles={state.snapshot.roles}
                            selectedUserId={state.selectedUserId}
                            selectedActorRole={state.selectedActorRole}
                            selectedUserProfile={state.selectedUserProfile?._id === state.selectedUserId ? state.selectedUserProfile : null}
                            preview={state.preview && state.preview.userId === state.selectedUserId && state.preview.actorRole === state.selectedActorRole ? state.preview : null}
                            isLoading={state.isPreviewLoading}
                            isUserProfileLoading={state.isUserProfileLoading}
                            isUserProfileSaving={state.isUserProfileSaving}
                            onSelectUser={state.setSelectedUserId}
                            onSelectActorRole={state.setSelectedActorRole}
                            onSaveUserProfile={async patch => { const profile = await state.saveSelectedUserProfile(patch); if (profile) setDirectoryVersion(value => value + 1); return profile; }}
                            onRefreshUserProfile={state.refreshSelectedUserProfile}
                            selectedGroupName={workspaceMode === "users" ? null : state.selectedGroup?.name}
                            onAddSelectedUserToSelectedGroup={state.addSelectedUserToSelectedGroup}
                        />
                </GraphOverlay>
            ) : null}
            {(workspaceMode === "access" || workspaceMode === "users") && createUserOpen ? (
                <CreateUserDialog
                    roles={state.snapshot.roles}
                    defaultRole={state.selectedActorRole}
                    onCreate={state.createUser}
                    onClose={() => setCreateUserOpen(false)}
                    onCreated={profile => { setCreateUserOpen(false); setDirectoryVersion(value => value + 1); openUserProfile(profile._id); }}
                />
            ) : null}
            {activePanel === "draft" && activeMeta ? (
                <WorkspacePanel
                    title={activeMeta.title}
                    subtitle={`${state.pendingChanges.length} modifiche non pubblicate`}
                    icon={activeMeta.icon}
                    onClose={() => setActivePanel(null)}
                    size="default"
                >
                    {activePanel === "draft" ? (
                        <PendingChangesBar
                            changes={state.pendingChanges}
                            isPublishing={state.isPublishing}
                            onDiscard={state.discardDraft}
                        />
                    ) : null}
                </WorkspacePanel>
            ) : null}
        </div>
    );
}

function ContextualSnackbar({ item, onDismiss }: { item: { id: number; tone: "warning" | "error"; message: string }; onDismiss: (id: number) => void }) {
    useEffect(() => {
        const timer = window.setTimeout(() => onDismiss(item.id), 7000);
        return () => window.clearTimeout(timer);
    }, [item.id, onDismiss]);
    return <FDSnackbar className="pointer-events-auto" tone={item.tone} message={item.message} onDismiss={() => onDismiss(item.id)} />;
}

function GraphOverlay({ title, side, onClose, children }: { title: string; side: "left" | "right"; onClose: () => void; children: ReactNode }) {
    return <FDBox asMotion={false} radius="xl" variant="solid" role="complementary" className={`ab-graph-overlay ab-graph-overlay-${side}`} aria-label={title} data-graph-overlay={side}>
        <header className="ab-graph-overlay-header">
            <h2>{title}</h2>
            <FDIconButton asMotion={false} variant="text" ariaLabel={`Chiudi ${title}`} icon={<MdClose />} onClick={onClose}/>
        </header>
        <div className="ab-graph-overlay-body">{children}</div>
    </FDBox>;
}

function CanvasActionToolbar({
    mode,
    showUsers,
    onChangeMode,
    onToggleUsers,
    onCreateUser,
    access, busy, onLayout, onFit, onFocus, onCollapse,
}: {
    mode: CanvasMode;
    access: boolean;
    busy: boolean;
    onLayout: () => void;
    onFit: () => void;
    onFocus: () => void;
    onCollapse: () => void;
    showUsers: boolean;
    onChangeMode: (mode: CanvasMode) => void;
    onToggleUsers: () => void;
    onCreateUser: () => void;
}) {
    const items: Array<{
        key: CanvasMode;
        label: string;
        description: string;
        icon: ReactNode;
    }> = [
            {
                key: "move",
                label: "Sposta",
                description: access ? "Sposta blocchi, utenti, gruppi selezionati e camera" : "Sposta risorse selezionate e camera",
                icon: <MdOpenWith />,
            },
            {
                key: "connect",
                label: "Collega",
                description: access ? "Crea collegamenti o ricollega utenti" : "Collega parent e risorsa",
                icon: <MdAddLink />,
            },
            {
                key: "delete-link",
                label: "Rimuovi",
                description: access ? "Rimuovi collegamenti o utenti dal gruppo" : "Scollega risorse",
                icon: <MdLinkOff />,
            },
            {
                key: "multi-select",
                label: "Seleziona",
                description: "Seleziona più blocchi, poi passa a Sposta",
                icon: <MdSelectAll />,
            },
        ];

    return (
        <FDBox
            radius="2xl"
            shadow="xl"
            pad="xs"
            variant="solid"
            className="ab-chrome-surface ab-access-tools"
            aria-label="Azioni canvas"
        >
            {items.map((item) => (
                <IconButton
                    key={item.key}
                    active={mode === item.key}
                    icon={item.icon}
                    label={item.label}
                    title={item.description}
                    onClick={() => onChangeMode(item.key)}
                />
            ))}

            <span className="ab-toolbar-divider" aria-hidden="true" />
            <FDIconButton asMotion={false} size="small" variant="text" ariaLabel="Auto-layout" title="Organizza il grafo (modifica il draft)" icon={<MdAccountTree/>} disabled={busy} onClick={onLayout}/>
            <FDIconButton asMotion={false} size="small" variant="text" ariaLabel="Focus ramo" title="Inquadra il ramo selezionato" icon={<MdCenterFocusStrong/>} onClick={onFocus}/>
            <FDIconButton asMotion={false} size="small" variant="text" ariaLabel="Comprimi o espandi ramo" title="Comprimi o espandi la selezione singola" icon={<MdAltRoute/>} onClick={onCollapse}/>
            <FDIconButton asMotion={false} size="small" variant="text" ariaLabel="Inquadra tutto" title="Inquadra tutto" icon={<MdZoomOut/>} onClick={onFit}/>
            {access && <>
            <span className="ab-toolbar-divider" aria-hidden="true" />
            <IconButton
                active={showUsers}
                icon={<MdPeople />}
                label="Mostra utenti"
                title="Mostra membri nei gruppi"
                onClick={onToggleUsers}
            />
            <IconButton icon={<MdPersonAdd />} label="Nuovo utente" title="Crea un nuovo utente" onClick={onCreateUser} />
            </>}
        </FDBox>
    );
}

function CanvasZoomToolbar({
    zoom,
    onZoomIn,
    onZoomOut,
    onZoomReset,
}: {
    zoom: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onZoomReset: () => void;
}) {
    return (
        <FDBox
            radius="2xl"
            shadow="xl"
            pad="xs"
            variant="solid"
            className="ab-zoom-toolbar ab-chrome-surface"
            aria-label="Controlli zoom canvas"
        >
            <IconButton
                icon={<MdZoomOut />}
                label="Zoom -"
                title="Zoom out"
                onClick={onZoomOut}
            />
            <FDButton asMotion={false} color="neutral" variant="ghost" size="small"
                onClick={onZoomReset} title="Reset zoom e camera" aria-label="Reset zoom e camera"
                className="ab-zoom-value">
                {Math.round(zoom * 100)}%
            </FDButton>
            <IconButton
                icon={<MdZoomIn />}
                label="Zoom +"
                title="Zoom in"
                onClick={onZoomIn}
            />
            <IconButton
                icon={<MdCenterFocusStrong />}
                label="Reset"
                title="Reset zoom e camera"
                onClick={onZoomReset}
            />
        </FDBox>
    );
}

function WorkspaceButton({ active, icon, label, onClick }: { active: boolean; icon: ReactNode; label: string; onClick: () => void }) {
    return (
        <FDButton
            asMotion={false}
            type="button"
            onClick={onClick}
            color={active ? "primary" : "neutral"}
            variant={active ? "soft" : "ghost"}
            size="small"
            aria-pressed={active}
            icon={<span className="text-base">{icon}</span>}
        >
            {label}
        </FDButton>
    );
}

function ToolbarButton({
    active,
    icon,
    label,
    onClick,
}: {
    active: boolean;
    icon: ReactNode;
    label: string;
    onClick: () => void;
}) {
    return (
        <FDButton
            asMotion={false}
            size="small"
            color={active ? "primary" : "neutral"}
            variant={active ? "soft" : "ghost"}
            icon={icon}
            aria-pressed={active}
            onClick={onClick}
            className="whitespace-nowrap"
        >
            {label}
        </FDButton>
    );
}

function IconButton({
    active,
    icon,
    label,
    title,
    onClick,
}: {
    active?: boolean;
    icon: ReactNode;
    label: string;
    title: string;
    onClick: () => void;
}) {
    return (
        <FDIconButton
            asMotion={false}
            type="button"
            onClick={onClick}
            title={title}
            variant={active ? "primary" : "text"}
            className="shrink-0"
            ariaLabel={label}
            aria-pressed={active}
            icon={icon}
        />
    );
}

function WorkspacePanel({
    title,
    subtitle,
    icon,
    onClose,
    children,
    size = "default",
}: {
    title: string;
    subtitle: string;
    icon: ReactNode;
    onClose: () => void;
    children: ReactNode;
    size?: "default" | "wide";
}) {
    return (
        <FDBox
            radius="2xl"
            shadow="2xl"
            border
            variant="solid"
            className={cx(
                "!fixed inset-x-3 bottom-20 top-auto z-10 flex max-h-[70dvh] min-w-0 flex-col overflow-hidden lg:inset-x-auto lg:bottom-5 lg:left-5 lg:top-24 lg:h-auto lg:max-h-none",
                size === "wide"
                    ? "lg:w-[min(760px,calc(100vw-7.5rem))] xl:w-[min(880px,calc(100vw-8rem))]"
                    : "lg:w-[min(440px,calc(100vw-2rem))]",
            )}
            role="complementary"
        >
            <div className="flex items-start justify-between gap-3 border-b nex-workspace-border p-4">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl nex-workspace-accent-soft text-xl">
                        {icon}
                    </span>
                    <div className="min-w-0">
                        <div className="text-[0.65rem] font-black uppercase tracking-[0.22em] nex-workspace-muted">
                            {subtitle}
                        </div>
                        <h2 className="mt-1 truncate text-lg font-black tracking-tight">
                            {title}
                        </h2>
                    </div>
                </div>
                <FDIconButton
                    asMotion={false}
                    type="button"
                    onClick={onClose}
                    variant="text"
                    className="shrink-0"
                    ariaLabel={`Chiudi ${title}`}
                    icon={<MdClose />}
                />
            </div>
            <div className="min-h-0 min-w-0 flex-1 overflow-auto overflow-x-hidden p-4">{children}</div>
        </FDBox>
    );
}

export default App;
