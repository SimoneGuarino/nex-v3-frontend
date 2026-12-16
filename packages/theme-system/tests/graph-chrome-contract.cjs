// Hash-pinned inverse: preserve the exact historical Graph First and FD rollout contracts.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const app='apps/access-builder/src/App.tsx';
const contract={
  "before": "650ae77e8fefbd40c6ac0ed3da6329a1358a6829a3744437555ef364746bb74b",
  "after": "bc323040e49ee217e44ff31c15a994f7252e83c90586052e8a0b09e33bbdb7f4",
  "edits": [
    {
      "at": 104,
      "old": "        if (ids.length === 1 && openProperties && window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false);\n",
      "new": "        if (ids.length === 1 && openProperties && window.matchMedia(\"(max-width: 900px)\").matches) setExplorerOpen(false);\n"
    },
    {
      "at": 109,
      "old": "        if (window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false);\n",
      "new": "        if (window.matchMedia(\"(max-width: 900px)\").matches) setExplorerOpen(false);\n"
    },
    {
      "at": 131,
      "old": "\n    const selectedWorkspaceTitle = workspaceMode === \"access\"\n        ? state.selectedGroup?.name ?? \"Nessun gruppo selezionato\"\n        : workspaceMode === \"navigation\"\n            ? state.selectedResource?.name ?? \"Nessuna route selezionata\"\n            : \"Impostazioni applicative\";\n",
      "new": ""
    },
    {
      "at": 194,
      "old": "        <div className=\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\">\n",
      "new": "        <div className={cx(\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\", workspaceMode === \"navigation\" && \"ab-route-workspace\", workspaceMode === \"navigation\" && explorerOpen && \"ab-explorer-open\")}>\n"
    },
    {
      "at": 253,
      "old": "            <FDBox\n                radius=\"2xl\"\n                shadow=\"xl\"\n                pad=\"sm\"\n                border\n                variant=\"solid\"\n                data-graph-topbar=\"true\"\n                className=\"pointer-events-auto !fixed left-3 right-3 top-20 z-5 flex flex-col gap-3 lg:left-1/2 lg:right-auto lg:w-[min(1040px,calc(100vw-2rem))] lg:-translate-x-1/2 lg:flex-row lg:items-center lg:justify-between\"\n            >\n                <div className=\"min-w-0\">\n                    <div className=\"text-xs font-medium nex-workspace-muted\">\n                        Access Builder\n                    </div>\n                    <div className=\"truncate text-base font-semibold tracking-tight\">\n                        {selectedWorkspaceTitle}\n                    </div>\n                </div>\n\n                <div className=\"flex min-w-0 flex-wrap items-center justify-start gap-2 lg:justify-end\">\n                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { setWorkspaceMode(\"access\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Route\" onClick={() => { if (workspaceMode === \"navigation\") return; setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { setWorkspaceMode(\"settings\"); setActivePanel(null); }} />\n                    <span className=\"mx-1 hidden h-8 w-px nex-workspace-divider lg:block\" />\n",
      "new": "            <div className=\"ab-topbar-region\">\n                {workspaceMode === \"navigation\" && !explorerOpen ? (\n                    <FDBox radius=\"xl\" variant=\"solid\" className=\"ab-explorer-trigger ab-chrome-surface\">\n                        <FDButton asMotion={false} color=\"neutral\" variant=\"ghost\" icon={panelMeta.navigation.icon} aria-expanded={false}\n                            onClick={() => { setActivePanel(null); if (window.matchMedia(\"(max-width: 900px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}>\n                            Esplora risorse\n                        </FDButton>\n                    </FDBox>\n                ) : null}\n                <FDBox radius=\"xl\" variant=\"solid\" pad=\"xs\" role=\"toolbar\" aria-label=\"Sezioni Access Builder\" data-graph-topbar=\"true\" className=\"ab-workspace-topbar ab-chrome-surface\">\n                    <div className=\"flex min-w-0 flex-wrap items-center justify-center gap-1\">\n                    <WorkspaceButton active={workspaceMode === \"access\"} icon={<MdAccountTree />} label=\"Accessi\" onClick={() => { if (workspaceMode === \"access\") return; setWorkspaceMode(\"access\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Navigazione\" onClick={() => { if (workspaceMode === \"navigation\") return; setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n                    <WorkspaceButton active={workspaceMode === \"settings\"} icon={<MdTune />} label=\"Config\" onClick={() => { setWorkspaceMode(\"settings\"); setCanvasMode(\"move\"); setActivePanel(null); }} />\n                    <span className=\"ab-toolbar-divider\" aria-hidden=\"true\" />\n"
    },
    {
      "at": 293,
      "old": "                    </>) : workspaceMode === \"navigation\" ? (\n                    <ToolbarButton\n                        active={explorerOpen}\n                        icon={panelMeta.navigation.icon}\n                        label=\"Esplora risorse\"\n                        onClick={() => { setActivePanel(null); if (!explorerOpen && window.matchMedia(\"(max-width: 760px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}\n                    />\n                    ) : null}\n",
      "new": "                    </>) : null}\n"
    },
    {
      "at": 316,
      "old": "                </div>\n            </FDBox>\n",
      "new": "                    </div>\n                </FDBox>\n            </div>\n"
    },
    {
      "at": 320,
      "old": "            <CanvasActionToolbar\n                mode={canvasMode}\n                workspaceMode={workspaceMode}\n                showUsers={showUsersOnCanvas}\n                onChangeMode={setCanvasMode}\n                onToggleUsers={() => setShowUsersOnCanvas((value) => !value)}\n            />\n",
      "new": "            {workspaceMode === \"access\" ? (\n                <CanvasActionToolbar\n                    mode={canvasMode}\n                    showUsers={showUsersOnCanvas}\n                    onChangeMode={setCanvasMode}\n                    onToggleUsers={() => setShowUsersOnCanvas((value) => !value)}\n                />\n            ) : null}\n"
    },
    {
      "at": 329,
      "old": "            <CanvasZoomToolbar\n                zoom={canvasZoom}\n                onZoomIn={() => setCanvasZoom((value) => clampZoom(value * 1.12))}\n                onZoomOut={() => setCanvasZoom((value) => clampZoom(value / 1.12))}\n                onZoomReset={resetCanvasViewport}\n            />\n",
      "new": "            {workspaceMode !== \"settings\" ? (\n                <CanvasZoomToolbar\n                    zoom={canvasZoom}\n                    onZoomIn={() => setCanvasZoom((value) => clampZoom(value * 1.12))}\n                    onZoomOut={() => setCanvasZoom((value) => clampZoom(value / 1.12))}\n                    onZoomReset={resetCanvasViewport}\n                    connectActive={canvasMode === \"connect\"}\n                    onToggleConnect={workspaceMode === \"navigation\" ? () => setCanvasMode(mode => mode === \"connect\" ? \"move\" : \"connect\") : undefined}\n                />\n            ) : null}\n"
    },
    {
      "at": 342,
      "old": "                    <NavigationResourceExplorer resources={state.snapshot.resources} selectedIds={routeSelection} onSelect={selectFromExplorer} onCreate={() => { setCreationMode(true); setPropertiesOpen(true); if (window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false); }} />\n",
      "new": "                    <NavigationResourceExplorer resources={state.snapshot.resources} selectedIds={routeSelection} onSelect={selectFromExplorer} onCreate={() => { setCreationMode(true); setPropertiesOpen(true); if (window.matchMedia(\"(max-width: 900px)\").matches) setExplorerOpen(false); }} />\n"
    },
    {
      "at": 439,
      "old": "    return <aside className={`ab-graph-overlay ab-graph-overlay-${side}`} aria-label={title} data-graph-overlay={side}>\n",
      "new": "    return <FDBox asMotion={false} radius=\"xl\" variant=\"solid\" role=\"complementary\" className={`ab-graph-overlay ab-graph-overlay-${side}`} aria-label={title} data-graph-overlay={side}>\n"
    },
    {
      "at": 445,
      "old": "    </aside>;\n",
      "new": "    </FDBox>;\n"
    },
    {
      "at": 450,
      "old": "    workspaceMode,\n",
      "new": ""
    },
    {
      "at": 455,
      "old": "    workspaceMode: WorkspaceMode;\n",
      "new": ""
    },
    {
      "at": 468,
      "old": "                description: workspaceMode === \"navigation\" ? \"Seleziona e sposta nodi; Spazio + trascina per spostare la camera\" : \"Sposta blocchi, utenti, gruppi selezionati e camera\",\n",
      "new": "                description: \"Sposta blocchi, utenti, gruppi selezionati e camera\",\n"
    },
    {
      "at": 479,
      "old": "                label: workspaceMode === \"navigation\" ? \"Scollega\" : \"Rimuovi\",\n                description: workspaceMode === \"navigation\" ? \"Scollega la relazione gerarchica, non elimina la risorsa\" : \"Rimuovi collegamenti o utenti dal gruppo\",\n",
      "new": "                label: \"Rimuovi\",\n                description: \"Rimuovi collegamenti o utenti dal gruppo\",\n"
    },
    {
      "at": 486,
      "old": "                description: workspaceMode === \"navigation\" ? \"Trascina sul vuoto per selezionare più nodi\" : \"Seleziona più blocchi, poi passa a Sposta\",\n",
      "new": "                description: \"Seleziona più blocchi, poi passa a Sposta\",\n"
    },
    {
      "at": 496,
      "old": "            border\n",
      "new": ""
    },
    {
      "at": 497,
      "old": "            className=\"!fixed bottom-4 right-3 z-5 flex max-h-[calc(100dvh-7rem)] flex-col items-center gap-2 overflow-y-auto lg:bottom-auto lg:right-5 lg:top-1/2 lg:-translate-y-1/2 lg:overflow-visible\"\n",
      "new": "            className=\"ab-chrome-surface !absolute bottom-4 right-3 z-30 flex max-h-[calc(100%-7rem)] flex-col items-center gap-1 overflow-y-auto lg:bottom-auto lg:right-5 lg:top-1/2 lg:-translate-y-1/2 lg:overflow-visible\"\n"
    },
    {
      "at": 516,
      "old": "            {workspaceMode === \"access\" ? (\n                <IconButton\n                    active={showUsers}\n                    icon={<MdPeople />}\n                    label=\"Utenti\"\n                    title=\"Mostra utenti come nodi collegati\"\n                    onClick={onToggleUsers}\n                />\n            ) : null}\n",
      "new": "            <IconButton\n                active={showUsers}\n                icon={<MdPeople />}\n                label=\"Utenti\"\n                title=\"Mostra utenti come nodi collegati\"\n                onClick={onToggleUsers}\n            />\n"
    },
    {
      "at": 532,
      "old": "",
      "new": "    connectActive,\n    onToggleConnect,\n"
    },
    {
      "at": 536,
      "old": "",
      "new": "    connectActive: boolean;\n    onToggleConnect?: () => void;\n"
    },
    {
      "at": 547,
      "old": "            border\n",
      "new": ""
    },
    {
      "at": 548,
      "old": "            className=\"pointer-events-auto !fixed bottom-4 left-4 z-5 flex max-w-[calc(100vw-6.5rem)] items-center gap-2 overflow-x-auto\"\n",
      "new": "            className=\"ab-zoom-toolbar ab-chrome-surface\"\n"
    },
    {
      "at": 551,
      "old": "            <div className=\"hidden px-2 text-[0.56rem] font-black uppercase tracking-[0.2em] nex-workspace-muted sm:block\">\n                Zoom\n            </div>\n",
      "new": ""
    },
    {
      "at": 557,
      "old": "            <button\n                type=\"button\"\n                onClick={onZoomReset}\n                title=\"Reset zoom e camera\"\n                className=\"grid h-11 min-w-16 shrink-0 place-items-center rounded-2xl border nex-workspace-action px-3 text-xs font-black transition\"\n                aria-label=\"Reset zoom e camera\"\n            >\n",
      "new": "            <FDButton asMotion={false} color=\"neutral\" variant=\"ghost\" size=\"small\"\n                onClick={onZoomReset} title=\"Reset zoom e camera\" aria-label=\"Reset zoom e camera\"\n                className=\"ab-zoom-value\">\n"
    },
    {
      "at": 561,
      "old": "            </button>\n",
      "new": "            </FDButton>\n"
    },
    {
      "at": 574,
      "old": "",
      "new": "            {onToggleConnect ? (\n                <>\n                    <span className=\"ab-toolbar-divider\" aria-hidden=\"true\" />\n                    <IconButton active={connectActive} icon={connectActive ? <MdClose /> : <MdAddLink />}\n                        label={connectActive ? \"Esci dalla modalità collega\" : \"Collega risorse\"}\n                        title={connectActive ? \"Torna a Sposta e seleziona\" : \"Collega: seleziona un parent e poi la risorsa\"}\n                        onClick={onToggleConnect} />\n                </>\n            ) : null}\n"
    },
    {
      "at": 594,
      "old": "            variant={active ? \"solid\" : \"outline\"}\n",
      "new": "            variant={active ? \"soft\" : \"ghost\"}\n            size=\"small\"\n"
    },
    {
      "at": 617,
      "old": "",
      "new": "            asMotion={false}\n"
    },
    {
      "at": 619,
      "old": "            radius=\"xl\"\n            color={active ? \"primary\" : \"light\"}\n            variant={active ? \"solid\" : \"outline\"}\n",
      "new": "            color={active ? \"primary\" : \"neutral\"}\n            variant={active ? \"soft\" : \"ghost\"}\n"
    },
    {
      "at": 622,
      "old": "",
      "new": "            aria-pressed={active}\n"
    },
    {
      "at": 624,
      "old": "            className={cx(\"whitespace-nowrap\", active && \"shadow-md\")}\n",
      "new": "            className=\"whitespace-nowrap\"\n"
    },
    {
      "at": 650,
      "old": "            variant={active ? \"primary\" : \"outline\"}\n",
      "new": "            variant={active ? \"primary\" : \"text\"}\n"
    },
    {
      "at": 652,
      "old": "            style={{ width: 44, height: 44 }}\n",
      "new": ""
    },
    {
      "at": 706,
      "old": "                    variant=\"outline\"\n",
      "new": "                    variant=\"text\"\n"
    },
    {
      "at": 708,
      "old": "                    style={{ width: 36, height: 36 }}\n",
      "new": ""
    }
  ]
};
function undoGraphChrome(f,source){
    const s=require('./access-graph-chrome-contract.cjs').undoAccessGraphChrome(f,source);
    if(f!==app)return s;
    assert.equal(hash(s),contract.after,'Graph chrome App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...contract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Graph chrome App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),contract.before,'Graph chrome App preimage drift');return result;
}
module.exports={undoGraphChrome,contract};
