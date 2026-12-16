const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const app='apps/access-builder/src/App.tsx';
const contract={
  "before": "546a3c2ba89493c245ade2ade9db96a09aaa04c4b4aa34ec563bf8f11ff9ea4c",
  "after": "650ae77e8fefbd40c6ac0ed3da6329a1358a6829a3744437555ef364746bb74b",
  "edits": [
    {
      "at": 30,
      "old": "",
      "new": "import { NavigationResourceExplorer } from \"./components/NavigationResourceExplorer\";\n"
    },
    {
      "at": 33,
      "old": "",
      "new": "import \"./graphFirst.css\";\n"
    },
    {
      "at": 66,
      "old": "        title: \"Navigation Engine\",\n        subtitle: \"Gestione route, pannelli, gruppi e sottogruppi menu\",\n",
      "new": "        title: \"Esplora risorse\",\n        subtitle: \"Gerarchia della navigazione\",\n"
    },
    {
      "at": 93,
      "old": "",
      "new": "    const [explorerOpen, setExplorerOpen] = useState(false);\n    const [propertiesOpen, setPropertiesOpen] = useState(false);\n    const [creationMode, setCreationMode] = useState(false);\n    const [routeSelection, setRouteSelection] = useState<string[]>([]);\n    const [explorerRequest, setExplorerRequest] = useState<{ id: string; sequence: number } | null>(null);\n\n    const selectNavigationResources = (ids: string[], openProperties = true) => {\n        setRouteSelection(ids);\n        state.setSelectedResourceId(ids.length === 1 ? ids[0] : null);\n        if (ids.length !== 1) setPropertiesOpen(false);\n        else if (openProperties) { setCreationMode(false); setPropertiesOpen(true); }\n        if (ids.length === 1 && openProperties && window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false);\n    };\n    const selectFromExplorer = (id: string) => {\n        selectNavigationResources([id]);\n        setExplorerRequest(old => ({ id, sequence: (old?.sequence ?? 0) + 1 }));\n        if (window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false);\n    };\n\n    useEffect(() => {\n        if (workspaceMode === \"navigation\" && state.selectedResourceId) setRouteSelection([state.selectedResourceId]);\n    }, [workspaceMode, state.selectedResourceId]);\n"
    },
    {
      "at": 139,
      "old": "",
      "new": "        if (key === \"draft\" && workspaceMode === \"navigation\") { setExplorerOpen(false); setPropertiesOpen(false); }\n"
    },
    {
      "at": 200,
      "old": "        <div className=\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas\">\n",
      "new": "        <div className=\"relative h-dvh w-screen overflow-hidden nex-workspace-canvas ab-workspace\">\n            {state.publishError && !state.publishConflict ? (\n                <div role=\"alert\" className=\"ab-publish-error\">Pubblicazione non confermata. {state.publishError} Il draft non viene scartato automaticamente.</div>\n            ) : null}\n"
    },
    {
      "at": 239,
      "old": "                    onSelectResource={state.setSelectedResourceId}\n",
      "new": "                    onSelectResources={selectNavigationResources}\n                    explorerRequest={explorerRequest}\n                    onOpenProperties={() => { setCreationMode(false); setPropertiesOpen(true); }}\n                    onDisableResource={state.disableNavigationResource}\n                    busy={state.isPublishing}\n"
    },
    {
      "at": 265,
      "old": "",
      "new": "                data-graph-topbar=\"true\"\n"
    },
    {
      "at": 269,
      "old": "                    <div className=\"text-[0.65rem] font-black uppercase tracking-[0.22em] nex-workspace-muted\">\n                        NEX v3 · Access Control\n",
      "new": "                    <div className=\"text-xs font-medium nex-workspace-muted\">\n                        Access Builder\n"
    },
    {
      "at": 272,
      "old": "                    <div className=\"truncate text-lg font-black tracking-tight\">\n",
      "new": "                    <div className=\"truncate text-base font-semibold tracking-tight\">\n"
    },
    {
      "at": 279,
      "old": "                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Route\" onClick={() => { setWorkspaceMode(\"navigation\"); setActivePanel(\"navigation\"); }} />\n",
      "new": "                    <WorkspaceButton active={workspaceMode === \"navigation\"} icon={<MdAltRoute />} label=\"Route\" onClick={() => { if (workspaceMode === \"navigation\") return; setWorkspaceMode(\"navigation\"); setActivePanel(null); setPropertiesOpen(false); setCreationMode(false); setExplorerOpen(false); setRouteSelection([]); setExplorerRequest(null); state.setSelectedResourceId(null); setCanvasMode(\"move\"); }} />\n"
    },
    {
      "at": 309,
      "old": "                        active={activePanel === \"navigation\"}\n",
      "new": "                        active={explorerOpen}\n"
    },
    {
      "at": 311,
      "old": "                        label=\"Route\"\n                        onClick={() => togglePanel(\"navigation\")}\n",
      "new": "                        label=\"Esplora risorse\"\n                        onClick={() => { setActivePanel(null); if (!explorerOpen && window.matchMedia(\"(max-width: 760px)\").matches) setPropertiesOpen(false); setExplorerOpen(value => !value); }}\n"
    },
    {
      "at": 329,
      "old": "                            const result = await state.publish();\n                            return result;\n",
      "new": "                            try { return await state.publish(); } catch { return undefined; }\n"
    },
    {
      "at": 355,
      "old": "",
      "new": "            {workspaceMode === \"navigation\" && explorerOpen ? (\n                <GraphOverlay title=\"Esplora risorse\" side=\"left\" onClose={() => setExplorerOpen(false)}>\n                    <NavigationResourceExplorer resources={state.snapshot.resources} selectedIds={routeSelection} onSelect={selectFromExplorer} onCreate={() => { setCreationMode(true); setPropertiesOpen(true); if (window.matchMedia(\"(max-width: 760px)\").matches) setExplorerOpen(false); }} />\n                </GraphOverlay>\n            ) : null}\n            {workspaceMode === \"navigation\" && propertiesOpen ? (\n                <GraphOverlay title={creationMode ? \"Nuova risorsa\" : \"Proprietà risorsa\"} side=\"right\" onClose={() => setPropertiesOpen(false)}>\n                    <NavigationResourceInspectorPanel\n                        resources={state.snapshot.resources}\n                        selectedResource={state.selectedResource}\n                        createOnly={creationMode}\n                        busy={state.isPublishing}\n                        onCreateResource={payload => { state.createNavigationResource(payload); setCreationMode(false); }}\n                        onUpdateResource={state.updateNavigationResource}\n                        onClearParent={state.clearNavigationParent}\n                        onDisableResource={state.disableNavigationResource}\n                    />\n                </GraphOverlay>\n            ) : null}\n"
    },
    {
      "at": 440,
      "old": "                    {activePanel === \"navigation\" ? (\n                        <NavigationResourceInspectorPanel\n                            resources={state.snapshot.resources}\n                            selectedResource={state.selectedResource}\n                            onSelectResource={state.setSelectedResourceId}\n                            onCreateResource={state.createNavigationResource}\n                            onUpdateResource={state.updateNavigationResource}\n                            onClearParent={state.clearNavigationParent}\n                            onDisableResource={state.disableNavigationResource}\n                        />\n                    ) : null}\n\n",
      "new": ""
    },
    {
      "at": 451,
      "old": "",
      "new": "}\n\nfunction GraphOverlay({ title, side, onClose, children }: { title: string; side: \"left\" | \"right\"; onClose: () => void; children: ReactNode }) {\n    return <aside className={`ab-graph-overlay ab-graph-overlay-${side}`} aria-label={title} data-graph-overlay={side}>\n        <header className=\"ab-graph-overlay-header\">\n            <h2>{title}</h2>\n            <FDIconButton asMotion={false} variant=\"text\" ariaLabel={`Chiudi ${title}`} icon={<MdClose />} onClick={onClose}/>\n        </header>\n        <div className=\"ab-graph-overlay-body\">{children}</div>\n    </aside>;\n"
    },
    {
      "at": 485,
      "old": "                description: \"Sposta blocchi, utenti, gruppi selezionati e camera\",\n",
      "new": "                description: workspaceMode === \"navigation\" ? \"Seleziona e sposta nodi; Spazio + trascina per spostare la camera\" : \"Sposta blocchi, utenti, gruppi selezionati e camera\",\n"
    },
    {
      "at": 496,
      "old": "                label: \"Rimuovi\",\n                description: \"Rimuovi collegamenti o utenti dal gruppo\",\n",
      "new": "                label: workspaceMode === \"navigation\" ? \"Scollega\" : \"Rimuovi\",\n                description: workspaceMode === \"navigation\" ? \"Scollega la relazione gerarchica, non elimina la risorsa\" : \"Rimuovi collegamenti o utenti dal gruppo\",\n"
    },
    {
      "at": 503,
      "old": "                description: \"Seleziona più blocchi, poi passa a Sposta\",\n",
      "new": "                description: workspaceMode === \"navigation\" ? \"Trascina sul vuoto per selezionare più nodi\" : \"Seleziona più blocchi, poi passa a Sposta\",\n"
    }
  ]
};
function undoGraphFirst(f,source){
    const s=require('./graph-chrome-contract.cjs').undoGraphChrome(f,source);
    if(f!==app)return s;
    assert.equal(hash(s),contract.after,'Graph First App postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...contract.edits].reverse()){
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,'Graph First App hunk drift');
        lines.splice(edit.at,n.length,...o);
    }
    const result=lines.join('');assert.equal(hash(result),contract.before,'Graph First App preimage drift');return result;
}
module.exports={undoGraphFirst,contract};
