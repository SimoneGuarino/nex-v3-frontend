// Exact inverse of P08.1A.2e App changes; retain the historical Graph Chrome contract.
const assert=require('node:assert/strict');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const contract={
  "before": "bc323040e49ee217e44ff31c15a994f7252e83c90586052e8a0b09e33bbdb7f4",
  "after": "311b60449a3526f621c08def0df74dd95783a1a2658bc15abc95b9ba0ec6390d",
  "edits": [
    {
      "at": 46,
      "old": "        title: \"Struttura gruppi\",\n",
      "new": "        title: \"Esplora risorse\",\n"
    },
    {
      "at": 194,
      "old": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"navigation\" && explorerOpen && \"ab-explorer-open\")}>\n",
      "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && activePanel === \"groups\")) && \"ab-explorer-open\")}>\n"
    },
    {
      "at": 254,
      "old": "                {workspaceMode === \"navigation\" && !explorerOpen ? (\n",
      "new": "                {((workspaceMode === \"navigation\" && !explorerOpen) || (workspaceMode === \"access\" && activePanel !== \"groups\")) ? (\n"
    },
    {
      "at": 257,
      "old": "                            onClick={() => { setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n",
      "new": "                            onClick={() => { if (workspaceMode === \"access\") { setActivePanel(\"groups\"); return; } setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n"
    },
    {
      "at": 269,
      "old": "                    <ToolbarButton\n                        active={activePanel === \"groups\"}\n                        icon={panelMeta.groups.icon}\n                        label=\"Gruppi\"\n                        onClick={() => togglePanel(\"groups\")}\n                    />\n",
      "new": ""
    },
    {
      "at": 353,
      "old": "            {activePanel && activeMeta ? (\n",
      "new": "            {workspaceMode === \"access\" && activePanel === \"groups\" ? (\n                <GraphOverlay title=\"Esplora risorse\" side=\"left\" onClose={() => setActivePanel(null)}>\n                    <GroupTreePanel\n                        groups={state.snapshot.groups}\n                        edges={state.snapshot.edges}\n                        selectedGroupId={state.selectedGroupId}\n                        onSelectGroup={state.setSelectedGroupId}\n                        onCreateGroup={state.createGroup}\n                    />\n                </GraphOverlay>\n            ) : null}\n            {activePanel && activePanel !== \"groups\" && activeMeta ? (\n"
    },
    {
      "at": 376,
      "old": "                    {activePanel === \"groups\" ? (\n                        <GroupTreePanel\n                            groups={state.snapshot.groups}\n                            edges={state.snapshot.edges}\n                            selectedGroupId={state.selectedGroupId}\n                            onSelectGroup={state.setSelectedGroupId}\n                            onCreateGroup={state.createGroup}\n                        />\n                    ) : null}\n\n",
      "new": ""
    },
    {
      "at": 492,
      "old": "            className=\"ab-chrome-surface !absolute bottom-4 right-3 z-30 flex max-h-[calc(100%-7rem)] flex-col items-center gap-1 overflow-y-auto lg:bottom-auto lg:right-5 lg:top-1/2 lg:-translate-y-1/2 lg:overflow-visible\"\n",
      "new": "            className=\"ab-chrome-surface ab-access-tools\"\n"
    },
    {
      "at": 495,
      "old": "            <div className=\"px-2 pb-1 pt-1 text-center text-[0.56rem] font-black uppercase tracking-[0.2em] nex-workspace-muted\">\n                Canvas\n            </div>\n",
      "new": ""
    },
    {
      "at": 506,
      "old": "            <div className=\"mx-0 h-px w-8 shrink-0 nex-workspace-divider\" />\n",
      "new": "            <span className=\"ab-toolbar-divider\" aria-hidden=\"true\" />\n"
    }
  ]
};
// P08.1A.2f exact inverse, chained before the historical 2e contract.
const inspectorDockContract={
  "before": "311b60449a3526f621c08def0df74dd95783a1a2658bc15abc95b9ba0ec6390d",
  "after": "7e02ff14af4b6d4bf93742229e5d466ec8a1ad179504d02ace0cb6efb340f5f6",
  "edits": [
    {
      "at": 56,
      "old": "        title: \"Inspector gruppo\",\n",
      "new": "        title: \"Proprietà risorsa\",\n"
    },
    {
      "at": 194,
      "old": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && activePanel === \"groups\")) && \"ab-explorer-open\")}>\n",
      "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && activePanel === \"groups\")) && \"ab-explorer-open\", workspaceMode === \"access\" && activePanel === \"inspector\" && \"ab-group-inspector-open\")}>\n"
    },
    {
      "at": 278,
      "old": "                        label=\"Inspector\"\n",
      "new": "                        label=\"Proprietà risorsa\"\n"
    },
    {
      "at": 364,
      "old": "            {activePanel && activePanel !== \"groups\" && activeMeta ? (\n",
      "new": "            {workspaceMode === \"access\" && activePanel === \"inspector\" ? (\n                <GraphOverlay title=\"Proprietà risorsa\" side=\"left\" onClose={() => setActivePanel(null)}>\n                    <GroupInspectorPanel\n                        group={state.selectedGroup}\n                        memberships={state.selectedGroupMemberships}\n                        grants={state.selectedGroupGrants}\n                        users={state.snapshot.users}\n                        selectedUserId={state.selectedUserId}\n                        onSelectUser={state.setSelectedUserId}\n                        onAddSelectedUser={state.addSelectedUserToSelectedGroup}\n                        onRemoveMembership={state.removeMembership}\n                        onRemoveGrant={state.removeGrant}\n                    />\n                </GraphOverlay>\n            ) : null}\n            {activePanel && activePanel !== \"groups\" && activePanel !== \"inspector\" && activeMeta ? (\n"
    },
    {
      "at": 409,
      "old": "                        />\n                    ) : null}\n\n                    {activePanel === \"inspector\" ? (\n                        <GroupInspectorPanel\n                            group={state.selectedGroup}\n                            memberships={state.selectedGroupMemberships}\n                            grants={state.selectedGroupGrants}\n                            users={state.snapshot.users}\n                            selectedUserId={state.selectedUserId}\n                            onSelectUser={state.setSelectedUserId}\n                            onAddSelectedUser={state.addSelectedUserToSelectedGroup}\n                            onRemoveMembership={state.removeMembership}\n                            onRemoveGrant={state.removeGrant}\n",
      "new": ""
    }
  ]
};
function undoInspectorDock(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),inspectorDockContract.after,'Group inspector dock App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...inspectorDockContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Group inspector dock App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),inspectorDockContract.before);return result;
}
// P08.1A.2g exact inverse, chained before 2f.
const unifiedPropertiesContract={
  "before": "7e02ff14af4b6d4bf93742229e5d466ec8a1ad179504d02ace0cb6efb340f5f6",
  "after": "fa4e5019fd55fa81b814867c9dc7f2b3baebbc967ae86ac4a8a9602a0181ecd6",
  "edits": [
    {
      "at": 9,
      "old": "    MdLibraryBooks,\n",
      "new": ""
    },
    {
      "at": 27,
      "old": "import { ResourceLibraryPanel } from \"./components/ResourceLibraryPanel\";\n",
      "new": ""
    },
    {
      "at": 34,
      "old": "type PanelKey = \"groups\" | \"inspector\" | \"resources\" | \"preview\" | \"navigation\" | \"draft\";\n",
      "new": "type PanelKey = \"preview\" | \"draft\";\n"
    },
    {
      "at": 43,
      "old": "    groups: {\n        title: \"Esplora risorse\",\n        subtitle: \"Gerarchia, reparti e sotto-gruppi\",\n        icon: <MdAccountTree />,\n    },\n",
      "new": ""
    },
    {
      "at": 47,
      "old": "    },\n    inspector: {\n        title: \"Proprietà risorsa\",\n        subtitle: \"Dettagli, membri e grants diretti\",\n        icon: <MdTune />,\n    },\n    resources: {\n        title: \"Pannelli & azioni\",\n        subtitle: \"Gruppi, route e capability\",\n        icon: <MdLibraryBooks />,\n    },\n    navigation: {\n        title: \"Esplora risorse\",\n        subtitle: \"Gerarchia della navigazione\",\n        icon: <MdAltRoute />,\n",
      "new": ""
    },
    {
      "at": 67,
      "old": "",
      "new": "    const [accessExplorerOpen, setAccessExplorerOpen] = useState(false);\n    const [groupPropertiesOpen, setGroupPropertiesOpen] = useState(false);\n    const openGroupProperties = (id: string) => {\n        state.setSelectedGroupId(id);\n        setActivePanel(null);\n        setGroupPropertiesOpen(true);\n        if (window.matchMedia(\"(max-width: 900px)\").matches) setAccessExplorerOpen(false);\n    };\n    const resetAccessDocks = () => { setAccessExplorerOpen(false); setGroupPropertiesOpen(false); };\n"
    },
    {
      "at": 121,
      "old": "",
      "new": "        if (workspaceMode === \"access\") resetAccessDocks();\n"
    },
    {
      "at": 182,
      "old": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && activePanel === \"groups\")) && \"ab-explorer-open\", workspaceMode === \"access\" && activePanel === \"inspector\" && \"ab-group-inspector-open\")}>\n",
      "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && accessExplorerOpen)) && \"ab-explorer-open\", workspaceMode === \"access\" && groupPropertiesOpen && !!state.selectedGroup && \"ab-group-inspector-open\")}>\n"
    },
    {
      "at": 205,
      "old": "",
      "new": "                    onOpenGroupProperties={openGroupProperties}\n"
    },
    {
      "at": 243,
      "old": "                {((workspaceMode === \"navigation\" && !explorerOpen) || (workspaceMode === \"access\" && activePanel !== \"groups\")) ? (\n",
      "new": "                {((workspaceMode === \"navigation\" && !explorerOpen) || (workspaceMode === \"access\" && !accessExplorerOpen)) ? (\n"
    },
    {
      "at": 245,
      "old": "                        <FDButton asMotion={false} color=\"neutral\" variant=\"ghost\" icon={panelMeta.navigation.icon} aria-expanded={false}\n                            onClick={() => { if (workspaceMode === \"access\") { setActivePanel(\"groups\"); return; } setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n",
      "new": "                        <FDButton asMotion={false} color=\"neutral\" variant=\"ghost\" icon={<MdAltRoute />} aria-expanded={false}\n                            onClick={() => { if (workspaceMode === \"access\") { setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setGroupPropertiesOpen(false); setAccessExplorerOpen(true); return; } setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n"
    },
    {
      "at": 253,
      "old": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Navigazione\" onClick={() => { if (workspaceMode === \"navigation\") return; setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { setWorkspaceMode(\"settings\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n",
      "new": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; resetAccessDocks(); setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Navigazione\" onClick={() => { if (workspaceMode === \"navigation\") return; resetAccessDocks(); setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { resetAccessDocks(); setWorkspaceMode(\"settings\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n"
    },
    {
      "at": 263,
      "old": "                    />\n                    <ToolbarButton\n                        active={activePanel === \"inspector\"}\n                        icon={panelMeta.inspector.icon}\n                        label=\"Proprietà risorsa\"\n                        onClick={() => togglePanel(\"inspector\")}\n                    />\n                    <ToolbarButton\n                        active={activePanel === \"resources\"}\n                        icon={panelMeta.resources.icon}\n                        label=\"Risorse\"\n                        onClick={() => togglePanel(\"resources\")}\n",
      "new": ""
    },
    {
      "at": 330,
      "old": "            {workspaceMode === \"access\" && activePanel === \"groups\" ? (\n                <GraphOverlay title=\"Esplora risorse\" side=\"left\" onClose={() => setActivePanel(null)}>\n",
      "new": "            {workspaceMode === \"access\" && accessExplorerOpen ? (\n                <GraphOverlay title=\"Esplora risorse\" side=\"left\" onClose={() => setAccessExplorerOpen(false)}>\n"
    },
    {
      "at": 336,
      "old": "                        onSelectGroup={state.setSelectedGroupId}\n",
      "new": "                        onSelectGroup={openGroupProperties}\n"
    },
    {
      "at": 341,
      "old": "            {workspaceMode === \"access\" && activePanel === \"inspector\" ? (\n                <GraphOverlay title=\"Proprietà risorsa\" side=\"left\" onClose={() => setActivePanel(null)}>\n",
      "new": "            {workspaceMode === \"access\" && groupPropertiesOpen && !!state.selectedGroup ? (\n                <GraphOverlay title=\"Proprietà risorsa\" side=\"right\" onClose={() => setGroupPropertiesOpen(false)}>\n"
    },
    {
      "at": 344,
      "old": "",
      "new": "                        key={state.selectedGroup?._id}\n"
    },
    {
      "at": 346,
      "old": "",
      "new": "                        resources={state.snapshot.resources}\n                        pendingChanges={state.pendingChanges}\n                        busy={state.isPublishing}\n                        onGrantChange={state.setResourceGrantForSelectedGroup}\n"
    },
    {
      "at": 361,
      "old": "            {activePanel && activePanel !== \"groups\" && activePanel !== \"inspector\" && activeMeta ? (\n",
      "new": "            {activePanel && activeMeta ? (\n"
    },
    {
      "at": 371,
      "old": "                    size={workspaceMode === \"navigation\" && activePanel === \"navigation\" ? \"wide\" : \"default\"}\n",
      "new": "                    size=\"default\"\n"
    },
    {
      "at": 391,
      "old": "                        />\n                    ) : null}\n\n                    {activePanel === \"resources\" ? (\n                        <ResourceLibraryPanel\n                            resources={state.snapshot.resources}\n                            directGrants={state.selectedGroupGrants}\n                            selectedGroupName={state.selectedGroup?.name}\n                            onGrantChange={state.setResourceGrantForSelectedGroup}\n",
      "new": ""
    }
  ]
};
function undoUnifiedProperties(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),unifiedPropertiesContract.after,'Unified properties App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...unifiedPropertiesContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Unified properties App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),unifiedPropertiesContract.before);return result;
}
const userDockContract={
  "before": "fa4e5019fd55fa81b814867c9dc7f2b3baebbc967ae86ac4a8a9602a0181ecd6",
  "after": "1fe9ae926bd1fb6277fe132c6c7966bf839fb1be530a3752859a1ec87f0bdff1",
  "edits": [
    {
      "at": 69,
      "old": "    const openGroupProperties = (id: string) => {\n",
      "new": "    const [groupInitialSection, setGroupInitialSection] = useState<\"members\" | \"permissions\">(\"permissions\");\n    const [userInitialSection, setUserInitialSection] = useState<\"profile\" | \"effective\">(\"profile\");\n    const [userProfileRequest, setUserProfileRequest] = useState(0);\n    const [returnToGroupId, setReturnToGroupId] = useState<string | null>(null);\n    const openUserProfile = (id: string, groupId: string | null = null) => {\n        state.setSelectedUserId(id);\n        if (groupId) state.setSelectedGroupId(groupId);\n        setReturnToGroupId(groupId);\n        setUserInitialSection(\"profile\");\n        setUserProfileRequest(value => value + 1);\n        setGroupPropertiesOpen(false);\n        setActivePanel(\"preview\");\n        if (window.matchMedia(\"(max-width: 900px)\").matches) setAccessExplorerOpen(false);\n    };\n    const openGroupProperties = (id: string, section: \"members\" | \"permissions\" = \"permissions\") => {\n"
    },
    {
      "at": 85,
      "old": "",
      "new": "        setGroupInitialSection(section);\n        setReturnToGroupId(null);\n"
    },
    {
      "at": 137,
      "old": "        if (workspaceMode === \"access\") resetAccessDocks();\n",
      "new": "        if (workspaceMode === \"access\" && key === \"preview\") {\n            setGroupPropertiesOpen(false);\n            setReturnToGroupId(null);\n            setUserInitialSection(\"effective\");\n            if (window.matchMedia(\"(max-width: 900px)\").matches) setAccessExplorerOpen(false);\n        } else if (workspaceMode === \"access\") resetAccessDocks();\n"
    },
    {
      "at": 203,
      "old": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && accessExplorerOpen)) && \"ab-explorer-open\", workspaceMode === \"access\" && groupPropertiesOpen && !!state.selectedGroup && \"ab-group-inspector-open\")}>\n",
      "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && accessExplorerOpen)) && \"ab-explorer-open\", workspaceMode === \"access\" && ((groupPropertiesOpen && !!state.selectedGroup) || activePanel === \"preview\") && \"ab-group-inspector-open\")}>\n"
    },
    {
      "at": 228,
      "old": "",
      "new": "                    onOpenUserProfile={openUserProfile}\n"
    },
    {
      "at": 264,
      "old": "            <div className=\"ab-topbar-region\">\n                {((workspaceMode === \"navigation\" && !explorerOpen) || (workspaceMode === \"access\" && !accessExplorerOpen)) ? (\n",
      "new": "            {((workspaceMode === \"navigation\" && !explorerOpen) || (workspaceMode === \"access\" && !accessExplorerOpen)) ? (\n"
    },
    {
      "at": 267,
      "old": "                            onClick={() => { if (workspaceMode === \"access\") { setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setGroupPropertiesOpen(false); setAccessExplorerOpen(true); return; } setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n",
      "new": "                            onClick={() => { if (workspaceMode === \"access\") { if (activePanel === \"draft\" || window.matchMedia(\"(max-width: 900px)\").matches) setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setGroupPropertiesOpen(false); setAccessExplorerOpen(true); return; } setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n"
    },
    {
      "at": 271,
      "old": "                ) : null}\n",
      "new": "            ) : null}\n            <div className=\"ab-topbar-region\">\n"
    },
    {
      "at": 366,
      "old": "                        key={state.selectedGroup?._id}\n",
      "new": "                        key={`${state.selectedGroup?._id}:${groupInitialSection}`}\n                        initialSection={groupInitialSection}\n"
    },
    {
      "at": 378,
      "old": "",
      "new": "                        onOpenUserProfile={id => openUserProfile(id, state.selectedGroupId)}\n"
    },
    {
      "at": 385,
      "old": "            {activePanel && activeMeta ? (\n                <WorkspacePanel\n                    title={activeMeta.title}\n                    subtitle={\n                        activePanel === \"draft\"\n                            ? `${state.pendingChanges.length} modifiche non pubblicate`\n                            : activeMeta.subtitle\n                    }\n                    icon={activeMeta.icon}\n                    onClose={() => setActivePanel(null)}\n                    size=\"default\"\n                >\n                    {activePanel === \"preview\" ? (\n",
      "new": "            {workspaceMode === \"access\" && activePanel === \"preview\" ? (\n                <GraphOverlay title=\"Proprietà risorsa\" side=\"right\" onClose={() => setActivePanel(null)}>\n"
    },
    {
      "at": 388,
      "old": "",
      "new": "                            key={`${state.selectedUserId ?? \"none\"}:${userInitialSection}:${userProfileRequest}`}\n                            initialSection={userInitialSection}\n                            onBackToGroup={returnToGroupId ? () => openGroupProperties(returnToGroupId, \"members\") : undefined}\n                            hasDraft={state.pendingChanges.length > 0}\n"
    },
    {
      "at": 396,
      "old": "                            selectedUserProfile={state.selectedUserProfile}\n                            preview={state.preview}\n",
      "new": "                            selectedUserProfile={state.selectedUserProfile?._id === state.selectedUserId ? state.selectedUserProfile : null}\n                            preview={state.preview && state.preview.userId === state.selectedUserId && state.preview.actorRole === state.selectedActorRole ? state.preview : null}\n"
    },
    {
      "at": 409,
      "old": "                    ) : null}\n\n",
      "new": "                </GraphOverlay>\n            ) : null}\n            {activePanel === \"draft\" && activeMeta ? (\n                <WorkspacePanel\n                    title={activeMeta.title}\n                    subtitle={`${state.pendingChanges.length} modifiche non pubblicate`}\n                    icon={activeMeta.icon}\n                    onClose={() => setActivePanel(null)}\n                    size=\"default\"\n                >\n"
    }
  ]
};
function undoUserDock(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),userDockContract.after,'User dock App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...userDockContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'User dock App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),userDockContract.before);return result;
}
const createUserContract={
  "before": "1fe9ae926bd1fb6277fe132c6c7966bf839fb1be530a3752859a1ec87f0bdff1",
  "after": "1cb266fae4697db3e36714cc812a4c155e0b8bdafcc930d97e15fb7018c5a4b2",
  "edits": [
    {
      "at": 13,
      "old": "    MdPersonSearch,\n",
      "new": "    MdPersonAdd,\n"
    },
    {
      "at": 19,
      "old": "",
      "new": "import { CreateUserDialog } from \"./components/CreateUserDialog\";\n"
    },
    {
      "at": 43,
      "old": "const panelMeta: Record<PanelKey, PanelMeta> = {\n    preview: {\n        title: \"Preview accessi\",\n        subtitle: \"Entitlements effettivi per utente e actorRole\",\n        icon: <MdPersonSearch />,\n    },\n",
      "new": "const panelMeta: Record<\"draft\", PanelMeta> = {\n"
    },
    {
      "at": 66,
      "old": "    const [userInitialSection, setUserInitialSection] = useState<\"profile\" | \"effective\">(\"profile\");\n",
      "new": ""
    },
    {
      "at": 67,
      "old": "    const [returnToGroupId, setReturnToGroupId] = useState<string | null>(null);\n",
      "new": "    const [createUserOpen, setCreateUserOpen] = useState(false);\n"
    },
    {
      "at": 71,
      "old": "        setReturnToGroupId(groupId);\n        setUserInitialSection(\"profile\");\n",
      "new": ""
    },
    {
      "at": 79,
      "old": "        setReturnToGroupId(null);\n",
      "new": ""
    },
    {
      "at": 127,
      "old": "    const togglePanel = (key: PanelKey) => {\n        if (key === \"draft\" && workspaceMode === \"navigation\") { setExplorerOpen(false); setPropertiesOpen(false); }\n        if (workspaceMode === \"access\" && key === \"preview\") {\n            setGroupPropertiesOpen(false);\n            setReturnToGroupId(null);\n            setUserInitialSection(\"effective\");\n            if (window.matchMedia(\"(max-width: 900px)\").matches) setAccessExplorerOpen(false);\n        } else if (workspaceMode === \"access\") resetAccessDocks();\n        setActivePanel((current) => (current === key ? null : key));\n",
      "new": "    const togglePanel = (key: \"draft\") => {\n        if (workspaceMode === \"navigation\") { setExplorerOpen(false); setPropertiesOpen(false); }\n        if (workspaceMode === \"access\") resetAccessDocks();\n        setActivePanel(current => current === key ? null : key);\n    };\n    const openCreateUser = () => {\n        setGroupPropertiesOpen(false);\n        setActivePanel(null);\n        setCreateUserOpen(true);\n"
    },
    {
      "at": 192,
      "old": "    const activeMeta = activePanel ? panelMeta[activePanel] : null;\n",
      "new": "    const activeMeta = activePanel === \"draft\" ? panelMeta.draft : null;\n"
    },
    {
      "at": 271,
      "old": "                    {workspaceMode === \"access\" ? (<>\n                    <ToolbarButton\n                        active={activePanel === \"preview\"}\n                        icon={panelMeta.preview.icon}\n                        label=\"Preview\"\n                        onClick={() => togglePanel(\"preview\")}\n                    />\n                    </>) : null}\n",
      "new": ""
    },
    {
      "at": 303,
      "old": "",
      "new": "                    onCreateUser={openCreateUser}\n"
    },
    {
      "at": 345,
      "old": "",
      "new": "                        users={state.snapshot.users}\n                        selectedUserId={state.selectedUserId}\n                        onOpenUserProfile={id => openUserProfile(id)}\n                        onCreateUser={openCreateUser}\n"
    },
    {
      "at": 377,
      "old": "                            key={`${state.selectedUserId ?? \"none\"}:${userInitialSection}:${userProfileRequest}`}\n                            initialSection={userInitialSection}\n                            onBackToGroup={returnToGroupId ? () => openGroupProperties(returnToGroupId, \"members\") : undefined}\n",
      "new": "                            key={`${state.selectedUserId ?? \"none\"}:${userProfileRequest}`}\n"
    },
    {
      "at": 391,
      "old": "                            onCreateUser={state.createUser}\n",
      "new": ""
    },
    {
      "at": 396,
      "old": "",
      "new": "            ) : null}\n            {workspaceMode === \"access\" && createUserOpen ? (\n                <CreateUserDialog\n                    roles={state.snapshot.roles}\n                    defaultRole={state.selectedActorRole}\n                    onCreate={state.createUser}\n                    onClose={() => setCreateUserOpen(false)}\n                    onCreated={profile => { setCreateUserOpen(false); openUserProfile(profile._id); }}\n                />\n"
    },
    {
      "at": 442,
      "old": "",
      "new": "    onCreateUser,\n"
    },
    {
      "at": 448,
      "old": "",
      "new": "    onCreateUser: () => void;\n"
    },
    {
      "at": 511,
      "old": "",
      "new": "            <IconButton icon={<MdPersonAdd />} label=\"Nuovo utente\" title=\"Crea un nuovo utente\" onClick={onCreateUser} />\n"
    }
  ]
};
function undoCreateUser(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),createUserContract.after,'Create user App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...createUserContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Create user App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),createUserContract.before);return result;
}
// P08.1A.3a exact inverse, chained before user creation.
const groupLifecycleContract={
  "before": "1cb266fae4697db3e36714cc812a4c155e0b8bdafcc930d97e15fb7018c5a4b2",
  "after": "be49e7dcdd58ac490e6dde35841b9e923946a83c1ec3a038baf55494084f47df",
  "edits": [
    {
      "at": 219,
      "old": "",
      "new": "                    grants={state.snapshot.grants}\n                    busy={state.isPublishing}\n                    onGroupSelection={ids => {\n                        state.setSelectedGroupId(ids.length === 1 ? ids[0] : null);\n                        state.setSelectedUserId(null);\n                        setGroupPropertiesOpen(false);\n                        setActivePanel(current => current === \"preview\" ? null : current);\n                    }}\n                    onDeleteGroups={state.deleteGroups}\n"
    }
  ]
};
function undoGroupLifecycle(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),groupLifecycleContract.after,'Group lifecycle App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...groupLifecycleContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Group lifecycle App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),groupLifecycleContract.before);return result;
}
// P08.1A.3b exact inverse; preserve the earlier contract chain.
const groupPropertiesContract={
  "before": "be49e7dcdd58ac490e6dde35841b9e923946a83c1ec3a038baf55494084f47df",
  "after": "60bfc1e562257ab66f5555821b30b3b2e2211b8eac1193b4f1e06e54c28386c8",
  "edits": [
    {
      "at": 219,
      "old": "",
      "new": "                    onUpdateGroup={state.updateGroupProperties}\n"
    },
    {
      "at": 368,
      "old": "",
      "new": "                        allGroups={state.snapshot.groups}\n                        allGrants={state.snapshot.grants}\n                        onUpdateGroup={state.updateGroupProperties}\n"
    }
  ]
};
function undoGroupProperties(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),groupPropertiesContract.after,'Group properties App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...groupPropertiesContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Group properties App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),groupPropertiesContract.before);return result;
}
const semanticWorkspaceContract = {
  "before": "60bfc1e562257ab66f5555821b30b3b2e2211b8eac1193b4f1e06e54c28386c8",
  "after": "0eecb7f33e21d70a022596a01fc2520222a700c56728139312183951038812b2",
  "edits": [
    {
      "at": 31,
      "old": "",
      "new": "import type { GraphCommand } from \"./engine/canvas/semanticGraph\";\n"
    },
    {
      "at": 57,
      "old": "    return Math.min(2.25, Math.max(0.35, Number(value.toFixed(3))));\n",
      "new": "    return Math.min(2.25, Math.max(0.25, Number(value.toFixed(3))));\n"
    },
    {
      "at": 89,
      "old": "",
      "new": "    const [graphCommand, setGraphCommand] = useState<(GraphCommand & { workspace: WorkspaceMode }) | null>(null);\n    const sendGraphCommand = (kind: GraphCommand[\"kind\"], id?: string) => {\n        setCanvasMode(\"move\");\n        setGraphCommand(old => ({ kind, id, sequence: (old?.sequence ?? 0) + 1, workspace: workspaceMode }));\n    };\n"
    },
    {
      "at": 222,
      "old": "",
      "new": "                    command={graphCommand?.workspace === workspaceMode ? graphCommand : null}\n"
    },
    {
      "at": 252,
      "old": "",
      "new": "                    command={graphCommand?.workspace === workspaceMode ? graphCommand : null}\n"
    },
    {
      "at": 285,
      "old": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; resetAccessDocks(); setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Navigazione\" onClick={() => { if (workspaceMode === \"navigation\") return; resetAccessDocks(); setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { resetAccessDocks(); setWorkspaceMode(\"settings\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n",
      "new": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Navigazione\" onClick={() => { if (workspaceMode === \"navigation\") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { resetAccessDocks(); setGraphCommand(null); setWorkspaceMode(\"settings\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n"
    },
    {
      "at": 315,
      "old": "            {workspaceMode === \"access\" ? (\n",
      "new": "            {workspaceMode !== \"settings\" ? (\n"
    },
    {
      "at": 318,
      "old": "",
      "new": "                    access={workspaceMode === \"access\"}\n                    busy={state.isPublishing}\n                    onLayout={() => sendGraphCommand(\"layout\")}\n                    onFit={() => sendGraphCommand(\"fit\")}\n                    onFocus={() => sendGraphCommand(\"focus\")}\n                    onCollapse={() => sendGraphCommand(\"collapse\")}\n"
    },
    {
      "at": 337,
      "old": "                    connectActive={canvasMode === \"connect\"}\n                    onToggleConnect={workspaceMode === \"navigation\" ? () => setCanvasMode(mode => mode === \"connect\" ? \"move\" : \"connect\") : undefined}\n",
      "new": ""
    },
    {
      "at": 350,
      "old": "",
      "new": "                        onSelectRelated={selectFromExplorer}\n"
    },
    {
      "at": 366,
      "old": "                        onSelectGroup={openGroupProperties}\n",
      "new": "                        onSelectGroup={id => { openGroupProperties(id); sendGraphCommand(\"focus\", id); }}\n"
    },
    {
      "at": 469,
      "old": "",
      "new": "    access, busy, onLayout, onFit, onFocus, onCollapse,\n"
    },
    {
      "at": 472,
      "old": "",
      "new": "    access: boolean;\n    busy: boolean;\n    onLayout: () => void;\n    onFit: () => void;\n    onFocus: () => void;\n    onCollapse: () => void;\n"
    },
    {
      "at": 492,
      "old": "                description: \"Sposta blocchi, utenti, gruppi selezionati e camera\",\n",
      "new": "                description: access ? \"Sposta blocchi, utenti, gruppi selezionati e camera\" : \"Sposta risorse selezionate e camera\",\n"
    },
    {
      "at": 498,
      "old": "                description: \"Crea collegamenti o ricollega utenti\",\n",
      "new": "                description: access ? \"Crea collegamenti o ricollega utenti\" : \"Collega parent e risorsa\",\n"
    },
    {
      "at": 504,
      "old": "                description: \"Rimuovi collegamenti o utenti dal gruppo\",\n",
      "new": "                description: access ? \"Rimuovi collegamenti o utenti dal gruppo\" : \"Scollega risorse\",\n"
    },
    {
      "at": 536,
      "old": "\n",
      "new": "            <FDIconButton asMotion={false} size=\"small\" variant=\"text\" ariaLabel=\"Auto-layout\" title=\"Organizza il grafo (modifica il draft)\" icon={<MdAccountTree/>} disabled={busy} onClick={onLayout}/>\n            <FDIconButton asMotion={false} size=\"small\" variant=\"text\" ariaLabel=\"Focus ramo\" title=\"Inquadra il ramo selezionato\" icon={<MdCenterFocusStrong/>} onClick={onFocus}/>\n            <FDIconButton asMotion={false} size=\"small\" variant=\"text\" ariaLabel=\"Comprimi o espandi ramo\" title=\"Comprimi o espandi la selezione singola\" icon={<MdAltRoute/>} onClick={onCollapse}/>\n            <FDIconButton asMotion={false} size=\"small\" variant=\"text\" ariaLabel=\"Inquadra tutto\" title=\"Inquadra tutto\" icon={<MdZoomOut/>} onClick={onFit}/>\n            {access && <>\n            <span className=\"ab-toolbar-divider\" aria-hidden=\"true\" />\n"
    },
    {
      "at": 550,
      "old": "",
      "new": "            </>}\n"
    },
    {
      "at": 560,
      "old": "    connectActive,\n    onToggleConnect,\n",
      "new": ""
    },
    {
      "at": 562,
      "old": "    connectActive: boolean;\n    onToggleConnect?: () => void;\n",
      "new": ""
    },
    {
      "at": 598,
      "old": "            {onToggleConnect ? (\n                <>\n                    <span className=\"ab-toolbar-divider\" aria-hidden=\"true\" />\n                    <IconButton active={connectActive} icon={connectActive ? <MdClose /> : <MdAddLink />}\n                        label={connectActive ? \"Esci dalla modalit\u00e0 collega\" : \"Collega risorse\"}\n                        title={connectActive ? \"Torna a Sposta e seleziona\" : \"Collega: seleziona un parent e poi la risorsa\"}\n                        onClick={onToggleConnect} />\n                </>\n            ) : null}\n",
      "new": ""
    }
  ]
};
function undoSemanticWorkspace(source){
    const s=source.replace(/\r\n/g,'\n');
    assert.equal(hash(s),semanticWorkspaceContract.after,'Semantic workspace App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...semanticWorkspaceContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Semantic workspace App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),semanticWorkspaceContract.before);return result;
}
const contextualErrorContract = {"before": "0eecb7f33e21d70a022596a01fc2520222a700c56728139312183951038812b2", "after": "4e2df5535f9aeb0625911fcb116928aa905b444664888db7512b01fd7f3bc9f0", "edits": [{"at": 2, "old": "import { FDBox, FDButton, FDIconButton } from \"@nex/fd-ui\";\n", "new": "import { FDBox, FDButton, FDIconButton, FDSnackbar } from \"@nex/fd-ui\";\n"}, {"at": 202, "old": "", "new": "            <div className=\"fixed bottom-4 right-4 z-[100] flex max-w-[calc(100vw-32px)] flex-col gap-2 pointer-events-none\">\n                {state.feedback.map(item => <ContextualSnackbar key={item.id} item={item} onDismiss={state.dismissFeedback} />)}\n            </div>\n"}, {"at": 454, "old": "", "new": "}\n\nfunction ContextualSnackbar({ item, onDismiss }: { item: { id: number; tone: \"warning\" | \"error\"; message: string }; onDismiss: (id: number) => void }) {\n    useEffect(() => {\n        const timer = window.setTimeout(() => onDismiss(item.id), 7000);\n        return () => window.clearTimeout(timer);\n    }, [item.id, onDismiss]);\n    return <FDSnackbar className=\"pointer-events-auto\" tone={item.tone} message={item.message} onDismiss={() => onDismiss(item.id)} />;\n"}]};
function undoContextualError(source){
    const s=source.replace(/\r\n/g,"\n");
    assert.equal(hash(s),contextualErrorContract.after);
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...contextualErrorContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),contextualErrorContract.before);return result;
}
const organizationContract = {"before": "4e2df5535f9aeb0625911fcb116928aa905b444664888db7512b01fd7f3bc9f0", "after": "6776208a44b73b2782e73cce87ca025871dd652f500711e2f0e7badd3477fa3f", "edits": [{"at": 288, "old": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n", "new": "                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Organizzazione\" onClick={() => { if (workspaceMode === \"access\") return; resetAccessDocks(); setGraphCommand(null); setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n"}, {"at": 556, "old": "                label=\"Utenti\"\n                title=\"Mostra utenti come nodi collegati\"\n", "new": "                label=\"Mostra utenti\"\n                title=\"Mostra membri nei gruppi\"\n"}]};
function undoMembershipTransfer(source){
    const s=source.replace(/\r\n/g,"\n");assert.equal(hash(s),"0cb37c78a96bf11559e746c151435ffdcd53a2b9db39b0d89b829f09769e8bb5");
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    assert.equal(lines[399],"                        onMoveMembership={state.moveMembershipToGroup}\n");lines.splice(399,1);
    const result=lines.join("");assert.equal(hash(result),"6776208a44b73b2782e73cce87ca025871dd652f500711e2f0e7badd3477fa3f");return result;
}
function undoOrganization(source){
    const s=source.replace(/\r\n/g,"\n");assert.equal(hash(s),organizationContract.after);
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...organizationContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),organizationContract.before);return result;
}
const MembershipExperienceContract = {"before": "0cb37c78a96bf11559e746c151435ffdcd53a2b9db39b0d89b829f09769e8bb5", "after": "6e06bba29a045d482135a1b09af70dec8345803c42c4fa7c68f912f66ec3c59c", "edits": [{"at": 379, "old": "                <GraphOverlay title=\"Propriet\u00e0 risorsa\" side=\"right\" onClose={() => setGroupPropertiesOpen(false)}>\n", "new": "                <GraphOverlay title={groupInitialSection === \"members\" ? \"Membri del gruppo\" : \"Propriet\u00e0 risorsa\"} side=\"right\" onClose={() => setGroupPropertiesOpen(false)}>\n"}, {"at": 383, "old": "", "new": "                        membersOnly={groupInitialSection === \"members\"}\n"}, {"at": 393, "old": "", "new": "                        membershipsForUser={state.snapshot.memberships}\n"}]};
function undoMembershipExperience(source){
    const s=source.replace(/\r\n/g,"\n"); assert.equal(hash(s),MembershipExperienceContract.after);
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...MembershipExperienceContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),MembershipExperienceContract.before);return result;
}
const IdentityDirectoryContract = {"before": "6e06bba29a045d482135a1b09af70dec8345803c42c4fa7c68f912f66ec3c59c", "after": "6ec63bae538dc495f86faf044672c2e991a15793c537ee1d3b6822a2d0134da0", "edits": [{"at": 21, "old": "", "new": "import { IdentityDirectory } from \"./components/IdentityDirectory\";\n"}, {"at": 36, "old": "type WorkspaceMode = \"access\" | \"navigation\" | \"settings\";\n", "new": "type WorkspaceMode = \"access\" | \"navigation\" | \"users\" | \"settings\";\n"}, {"at": 70, "old": "", "new": "    const [directoryVersion, setDirectoryVersion] = useState(0);\n"}, {"at": 73, "old": "        if (groupId) state.setSelectedGroupId(groupId);\n", "new": "        if (workspaceMode === \"users\") state.setSelectedGroupId(null);\n        else if (groupId) state.setSelectedGroupId(groupId);\n"}, {"at": 204, "old": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && accessExplorerOpen)) && \"ab-explorer-open\", workspaceMode === \"access\" && ((groupPropertiesOpen && !!state.selectedGroup) || activePanel === \"preview\") && \"ab-group-inspector-open\")}>\n", "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"access\" && \"ab-access-workspace\", workspaceMode === \"users\" && \"ab-directory-workspace\", ((workspaceMode === \"navigation\" && explorerOpen) || (workspaceMode === \"access\" && accessExplorerOpen)) && \"ab-explorer-open\", (workspaceMode === \"access\" || workspaceMode === \"users\") && ((groupPropertiesOpen && !!state.selectedGroup) || activePanel === \"preview\") && \"ab-group-inspector-open\")}>\n"}, {"at": 270, "old": "", "new": "            ) : workspaceMode === \"users\" ? (\n                <IdentityDirectory\n                    snapshot={state.snapshot}\n                    selectedUserId={activePanel === \"preview\" ? state.selectedUserId : null}\n                    busy={state.isUserProfileSaving || state.isPublishing}\n                    refreshVersion={directoryVersion}\n                    onError={state.enqueueSnackbar}\n                    onCreateUser={openCreateUser}\n                    onOpenUser={user => { state.registerDirectoryUser(user); openUserProfile(user._id); }}\n                />\n"}, {"at": 303, "old": "", "new": "                    <WorkspaceButton active={workspaceMode === \"users\"} icon={<MdPeople />} label=\"Utenti\" onClick={() => { if (workspaceMode === \"users\") return; resetAccessDocks(); setGraphCommand(null); setActivePanel(null); state.setSelectedGroupId(null); state.setSelectedUserId(null); setWorkspaceMode(\"users\"); }} />\n"}, {"at": 332, "old": "            {workspaceMode !== \"settings\" ? (\n", "new": "            {(workspaceMode === \"access\" || workspaceMode === \"navigation\") ? (\n"}, {"at": 348, "old": "            {workspaceMode !== \"settings\" ? (\n", "new": "            {(workspaceMode === \"access\" || workspaceMode === \"navigation\") ? (\n"}, {"at": 420, "old": "            {workspaceMode === \"access\" && activePanel === \"preview\" ? (\n                <GraphOverlay title=\"Propriet\u00e0 risorsa\" side=\"right\" onClose={() => setActivePanel(null)}>\n", "new": "            {(workspaceMode === \"access\" || workspaceMode === \"users\") && activePanel === \"preview\" ? (\n                <GraphOverlay title={workspaceMode === \"users\" ? \"Profilo utente\" : \"Propriet\u00e0 risorsa\"} side=\"right\" onClose={() => setActivePanel(null)}>\n                        {workspaceMode === \"users\" && <FDBox variant=\"solid\" radius=\"xl\" border pad=\"md\" className=\"mb-3\">\n                            <h3 className=\"text-sm font-semibold\">Gruppi diretti (draft corrente)</h3>\n                            <div className=\"ab-directory-groups mt-2\">{state.snapshot.groups.filter(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)).map(group => <span className=\"ab-directory-group\" key={group._id}>{group.name}</span>)}</div>\n                            {!state.snapshot.groups.some(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)) && <p className=\"text-xs nex-access-muted mt-2\">Nessun gruppo diretto.</p>}\n                        </FDBox>\n"}, {"at": 429, "old": "", "new": "                            identityLocked={workspaceMode === \"users\"}\n"}, {"at": 442, "old": "                            onSaveUserProfile={state.saveSelectedUserProfile}\n", "new": "                            onSaveUserProfile={async patch => { const profile = await state.saveSelectedUserProfile(patch); if (profile) setDirectoryVersion(value => value + 1); return profile; }}\n"}, {"at": 444, "old": "                            selectedGroupName={state.selectedGroup?.name}\n", "new": "                            selectedGroupName={workspaceMode === \"users\" ? null : state.selectedGroup?.name}\n"}, {"at": 449, "old": "            {workspaceMode === \"access\" && createUserOpen ? (\n", "new": "            {(workspaceMode === \"access\" || workspaceMode === \"users\") && createUserOpen ? (\n"}, {"at": 455, "old": "                    onCreated={profile => { setCreateUserOpen(false); openUserProfile(profile._id); }}\n", "new": "                    onCreated={profile => { setCreateUserOpen(false); setDirectoryVersion(value => value + 1); openUserProfile(profile._id); }}\n"}]};
function undoIdentityDirectory(source){
    const s=source.replace(/\r\n/g,"\n"); assert.equal(hash(s),IdentityDirectoryContract.after);
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...IdentityDirectoryContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),IdentityDirectoryContract.before);return result;
}
const IdentityDirectorySyntaxContract = {"before": "6ec63bae538dc495f86faf044672c2e991a15793c537ee1d3b6822a2d0134da0", "after": "fe0defc76299965a84a8efa64f0013f67575e3e769e9b42c2ff16507466bc1ea", "edits": [{"at": 426, "old": "                        </FDBox>\n", "new": "                        </FDBox>}\n"}]};
function undoIdentityDirectorySyntax(source){
    const s=source.replace(/\r\n/g,"\n"); assert.equal(hash(s),IdentityDirectorySyntaxContract.after);
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...IdentityDirectorySyntaxContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),IdentityDirectorySyntaxContract.before);return result;
}
const IdentityGraphContract = {"before": "fe0defc76299965a84a8efa64f0013f67575e3e769e9b42c2ff16507466bc1ea", "after": "a64ac698e4882cf2847af30b616a3b370501d7b1b55e00c01f0e2c8b0d144011", "edits": [{"at": 138, "old": "        if (workspaceMode === \"access\") resetAccessDocks();\n", "new": "        if (workspaceMode === \"access\" || workspaceMode === \"users\") resetAccessDocks();\n"}, {"at": 279, "old": "", "new": "                    selectedGroupId={groupPropertiesOpen ? state.selectedGroupId : null}\n                    onOpenGroup={(id, user) => { state.registerDirectoryUser(user); state.setSelectedUserId(user._id); openGroupProperties(id); }}\n                    onGraphModeChange={() => { resetAccessDocks(); setActivePanel(null); state.setSelectedGroupId(null); state.setSelectedUserId(null); }}\n"}, {"at": 395, "old": "            {workspaceMode === \"access\" && groupPropertiesOpen && !!state.selectedGroup ? (\n", "new": "            {(workspaceMode === \"access\" || workspaceMode === \"users\") && groupPropertiesOpen && !!state.selectedGroup ? (\n"}]};
function undoIdentityGraph(source){
    const s=source.replace(/\r\n/g,"\n"); assert.equal(hash(s),IdentityGraphContract.after,'Identity Graph App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...IdentityGraphContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),IdentityGraphContract.before);return result;
}
const IdentityDirectGroupsContract = {"before": "a64ac698e4882cf2847af30b616a3b370501d7b1b55e00c01f0e2c8b0d144011", "after": "6fce3468748dfcc1d7db096ef80468e87e828452232de918757187aa4d49227e", "edits": [{"at": 22, "old": "", "new": "import { identityDirectGroups } from \"./engine/identityGraph\";\n"}, {"at": 426, "old": "                        {workspaceMode === \"users\" && <FDBox variant=\"solid\" radius=\"xl\" border pad=\"md\" className=\"mb-3\">\n                            <h3 className=\"text-sm font-semibold\">Gruppi diretti (draft corrente)</h3>\n                            <div className=\"ab-directory-groups mt-2\">{state.snapshot.groups.filter(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)).map(group => <span className=\"ab-directory-group\" key={group._id}>{group.name}</span>)}</div>\n                            {!state.snapshot.groups.some(group => state.snapshot.memberships.some(m => m.userId === state.selectedUserId && m.groupId === group._id)) && <p className=\"text-xs nex-access-muted mt-2\">Nessun gruppo diretto.</p>}\n                        </FDBox>}\n", "new": ""}, {"at": 429, "old": "", "new": "                            directGroups={identityDirectGroups(state.snapshot, state.selectedUserId)}\n"}]};
function undoIdentityDirectGroups(source){
    const s=source.replace(/\r\n/g,"\n"); assert.equal(hash(s),IdentityDirectGroupsContract.after,'Identity direct groups App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...IdentityDirectGroupsContract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(""),edit.new);
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join("");assert.equal(hash(result),IdentityDirectGroupsContract.before);return result;
}
function undoAccessGraphChrome(f,source){
    const s=f==='apps/access-builder/src/App.tsx'?undoInspectorDock(undoUnifiedProperties(undoUserDock(undoCreateUser(undoGroupLifecycle(undoGroupProperties(undoSemanticWorkspace(undoContextualError(undoOrganization(undoMembershipTransfer(undoMembershipExperience(undoIdentityDirectory(undoIdentityDirectorySyntax(undoIdentityGraph(undoIdentityDirectGroups(source))))))))))))))):source.replace(/\r\n/g,'\n');
    if(f!=='apps/access-builder/src/App.tsx')return s;
    assert.equal(hash(s),contract.after,'Access graph chrome App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...contract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Access graph chrome App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),contract.before,'Access graph chrome App preimage drift');return result;
}
module.exports={undoAccessGraphChrome,contract};
