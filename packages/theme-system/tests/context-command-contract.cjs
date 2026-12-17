const {undoQuotationResidual}=require("./quotation-residual-group-native-contract.cjs");
const {undoQuotationKpiChanges}=require("./quotation-kpi-group-native-contract.cjs");
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const contracts={
  "apps/nex-legacy/src/layouts/mepaTools/index.tsx": {
    "beforeSha256": "c24c37931cfd685dae40bcc7fddd586f724f0b4ba9720ecb936d61026077e3a9",
    "afterSha256": "3ea4e70f204d5dfa43055643ed3268321dfcbbd8817a823bcc034866c323effe",
    "edits": [
      {
        "offset": 0,
        "before": "import { useCallback, useContext, useEffect, useRef, useState } from \"react\";\n",
        "after": "import { useCallback, useContext, useEffect, useMemo, useRef, useState } from \"react\";\n"
      },
      {
        "offset": 135,
        "before": "",
        "after": "import { useUserContext } from \"context/UserContext\";\nimport { useContextCommands } from \"runtime/navigation/useContextCommands\";\nimport type { ContextCommand } from \"@nex/shared-platform\";\n"
      },
      {
        "offset": 1320,
        "before": "",
        "after": "    const [commandUser] = useUserContext();\n"
      },
      {
        "offset": 2121,
        "before": "",
        "after": "    const canCreateTender = mode === \"LEGACY\" || (mode === \"M3\" && hasCap(CAPS.MEPA_TENDERS_CREATE));\n    const canUseAi = isReady && hasCap(CAPS.BUYER_ASSISTANT_USE);\n    const commandItems = useMemo<ContextCommand[]>(() => {\n        if (!isReady || mode !== \"M3\" || !availableViews.includes(view) || loading || error || newTenderOpen || delegationsOpen) return [];\n        return [\n            { id: \"context:mepa:search\", label: \"Cerca gare MEPA\", context: \"MEPA · Ricerca nella vista corrente\", kind: \"action\", queryPrefix: \"gara\", run: setQuery },\n            { id: \"context:mepa:refresh\", label: \"Aggiorna gare\", context: \"MEPA · Portfolio\", kind: \"action\", run: () => { void loadTenders(); } },\n            ...(canCreateTender ? [{ id: \"context:mepa:create\", label: \"Nuova gara\", context: \"MEPA · Apri wizard\", kind: \"action\" as const, run: () => setNewTenderOpen(true) }] : []),\n            ...(canManageDelegations ? [{ id: \"context:mepa:delegations\", label: \"Sostituzioni gare\", context: \"MEPA · Gestione\", kind: \"action\" as const, run: () => setDelegationsOpen(true) }] : []),\n            ...(canUseAi ? [{ id: \"context:mepa:ai\", label: \"Apri NEX AI\", context: \"MEPA · Assistente esistente\", kind: \"action\" as const, run: () => setGlobalAiOpen(true) }] : []),\n        ];\n    }, [isReady, mode, availableViews, view, loading, error, newTenderOpen, delegationsOpen, canCreateTender, canManageDelegations, canUseAi, setQuery, loadTenders, setNewTenderOpen, setGlobalAiOpen]);\n    useContextCommands(\"mepa\", \"/legacy/commerciale/gare_mepa_ai\", commandUser?.token, commandUser?.details, commandItems);\n"
      },
      {
        "offset": 6300,
        "before": "                        canCreateTender={mode === \"LEGACY\" || (mode === \"M3\" && hasCap(CAPS.MEPA_TENDERS_CREATE))}\n",
        "after": "                        canCreateTender={canCreateTender}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/pages/index.tsx": {
    "beforeSha256": "5705d160aeb850b850a7bceedeece74927141cf7f54d80bc100db91dadf5eb0b",
    "afterSha256": "2b5075e06372c6bb82fe92c266ef598d76f07bdc22e7a324f8af0408146a7926",
    "edits": [
      {
        "offset": 3146,
        "before": "",
        "after": "import { useContextCommands } from \"runtime/navigation/useContextCommands\";\nimport type { ContextCommand } from \"@nex/shared-platform\";\n"
      },
      {
        "offset": 49266,
        "before": "",
        "after": "    const commandItems = useMemo<ContextCommand[]>(() => {\n        if (!isAuthzReady || view !== \"main\" || tour.isOpen || openFilters || openSearch || createOpen || delegationsOpen || quickExtendTarget || quickReopenTarget || openOkLinksPanel || openTableRowSettings || loading.general_data || deletingId || creating) return [];\n        return [\n            { id: \"context:quotations:search\", label: \"Cerca quotazioni\", context: \"Quotazioni · Ricerca mirata\", kind: \"action\", queryPrefix: \"quotazione\", run: (query: string) => { setOpenSearch(true); runAdvancedSearch(query, buildApiFilters()); } },\n            { id: \"context:quotations:open-search\", label: \"Apri ricerca quotazioni\", context: \"Quotazioni · Ricerca mirata\", kind: \"action\", run: () => setOpenSearch(true) },\n            { id: \"context:quotations:refresh\", label: \"Aggiorna quotazioni\", context: \"Quotazioni · Lista\", kind: \"action\", run: () => { void handleRefreshList(); } },\n            ...(isAgent && visibilityMode === \"OPERATIONAL\" ? [{ id: \"context:quotations:create\", label: \"Nuova quotazione\", context: \"Quotazioni · Apri modulo\", kind: \"action\" as const, run: () => setCreateOpen(true) }] : []),\n            ...(canManageDelegations ? [{ id: \"context:quotations:delegations\", label: \"Sostituzioni quotazioni\", context: \"Quotazioni · Gestione\", kind: \"action\" as const, run: () => setDelegationsOpen(true) }] : []),\n        ];\n    }, [isAuthzReady, view, tour.isOpen, openFilters, openSearch, createOpen, delegationsOpen, quickExtendTarget, quickReopenTarget, openOkLinksPanel, openTableRowSettings, loading.general_data, deletingId, creating, setOpenSearch, runAdvancedSearch, buildApiFilters, handleRefreshList, isAgent, visibilityMode, canManageDelegations]);\n    useContextCommands(\"quotations\", \"/legacy/commerciale/quotazioni\", userState?.token, userState?.details, commandItems);\n\n"
      }
    ]
  },
  "apps/shell/src/commands/CommandCenter.tsx": {
    "beforeSha256": "c9030e68781b5e22a70e2e0ae8ac0d1051ba82c429caf63a4079c79b3b28058f",
    "afterSha256": "388a3256da2008ed389f944991a494b6b059e42275385ef0408f2a77aaed5570",
    "edits": [
      {
        "offset": 384,
        "before": "    searchCommandItems, subscribeCommandSource, subscribeSessionSnapshot, SESSION_EVENTS,\n",
        "after": "    searchWorkspaceCommands, createCommandHistory, readContextCommands, executeContextCommand, subscribeCommandSource, subscribeSessionSnapshot, SESSION_EVENTS,\n"
      },
      {
        "offset": 805,
        "before": "type Item = CommandItem & { path?: string };\n",
        "after": "type Item = CommandItem & { path?: string; queryPrefix?: string };\n"
      },
      {
        "offset": 1506,
        "before": "",
        "after": "        ...readContextCommands(path),\n"
      },
      {
        "offset": 2781,
        "before": "",
        "after": "    const openedSession = useRef<ReturnType<typeof readCommandSession>>(null);\n"
      },
      {
        "offset": 3050,
        "before": "    const results = searchCommandItems(items, query);\n",
        "after": "    const history = useRef(createCommandHistory());\n    const [recent, setRecent] = useState<string[]>([]);\n    const results = searchWorkspaceCommands(items, query, recent);\n"
      },
      {
        "offset": 3335,
        "before": "",
        "after": "        openedSession.current = null;\n"
      },
      {
        "offset": 3479,
        "before": "",
        "after": "        setRecent([]);\n"
      },
      {
        "offset": 3664,
        "before": "",
        "after": "        const session = readCommandSession();\n"
      },
      {
        "offset": 3776,
        "before": "        if (!current) return false;\n",
        "after": "        if (!session || !current) return false;\n        openedSession.current = session;\n"
      },
      {
        "offset": 3892,
        "before": "",
        "after": "        setRecent(history.current.read());\n"
      },
      {
        "offset": 4724,
        "before": "",
        "after": "        const clearHistory = () => history.current.clear();\n        const unsubscribeHistory = subscribeSessionSnapshot(clearHistory);\n"
      },
      {
        "offset": 4977,
        "before": "            if (event.key === null || [STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.logoutSignal, STORAGE_KEYS.sessionInvalidation].some(key => key === event.key)) close();\n",
        "after": "            if (event.key === null || [STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.logoutSignal, STORAGE_KEYS.sessionInvalidation].some(key => key === event.key)) { clearHistory(); close(); }\n"
      },
      {
        "offset": 5837,
        "before": "",
        "after": "        window.addEventListener(SESSION_EVENTS.invalidated, clearHistory);\n"
      },
      {
        "offset": 6043,
        "before": "            unsubscribe(); unsubscribeSource();\n",
        "after": "            unsubscribe(); unsubscribeSource(); unsubscribeHistory();\n            window.removeEventListener(SESSION_EVENTS.invalidated, clearHistory);\n"
      },
      {
        "offset": 6832,
        "before": "",
        "after": "        const session = readCommandSession();\n        if (!session || !openedSession.current || session.token !== openedSession.current.token || session.details !== openedSession.current.details) { close(); return; }\n"
      },
      {
        "offset": 7192,
        "before": "",
        "after": "        if (current.id.startsWith(\"context:\")) {\n            if (executeContextCommand(window.location.pathname, current.id, query) && !current.queryPrefix && readCommandSession() === session) history.current.remember(current.id);\n            return;\n        }\n        history.current.remember(current.id);\n"
      },
      {
        "offset": 8958,
        "before": "                    <div><h2 id=\"nex-command-title\">Command Center</h2><p>Moduli e azioni del workspace</p></div>\n",
        "after": "                    <div><h2 id=\"nex-command-title\">Command Center</h2><p>Moduli e azioni del workspace{items.some(item => item.queryPrefix) ? \" · \" + items.filter(item => item.queryPrefix).map(item => item.queryPrefix + \": …\").join(\" / \") : \"\"}</p></div>\n"
      },
      {
        "offset": 10568,
        "before": "                        <span className=\"nex-command-label\"><strong>{item.label}</strong><small>{item.context}</small></span>\n",
        "after": "                        <span className=\"nex-command-label\"><strong>{item.label}</strong><small>{!query.trim() && recent.includes(item.id) ? \"Recente · \" : \"\"}{item.context}</small></span>\n"
      }
    ]
  },
  "packages/shared-platform/src/commandCenter.ts": {
    "beforeSha256": "6f17a5d18a27be813ac5f0978a5d91a8d84fbb5b1e32fb56ae086cdfdf242610",
    "afterSha256": "a4dd78c57fa6a5f87be5712bf34cd748578bc102a56647c42ce7aa3e5eccd111",
    "edits": [
      {
        "offset": 6393,
        "before": "",
        "after": "\n// Contextual commands are registered by the mounted, authorized page itself.\n// Only metadata leaves that page; callbacks and query input are never persisted.\nexport type ContextCommand = CommandItem & { kind: \"action\"; queryPrefix?: string; run: (query: string) => void };\nexport type ContextCommandItem = Omit<ContextCommand, \"run\">;\ntype ContextSource = { path: string; token: string; details: SharedSessionDetails; scope: string; commands: readonly ContextCommand[] };\ntype ContextRegistry = { sources: Map<string, ContextSource> };\ndeclare global { interface Window { __NEX_CONTEXT_COMMANDS__?: ContextRegistry; } }\nconst contextRegistry = (): ContextRegistry => window.__NEX_CONTEXT_COMMANDS__ ?? (window.__NEX_CONTEXT_COMMANDS__ = { sources: new Map() });\nconst exactPath = (path: string) => path.replace(/\\/$/, \"\") || \"/\";\nexport function registerContextCommands(owner: string, path: string, token: string, details: SharedSessionDetails, commands: readonly ContextCommand[]): () => void {\n    if (typeof window === \"undefined\") return () => {};\n    const scope = sessionScope(details);\n    if (!scope || !isLegacyCommandPath(path) || exactPath(path) !== exactPath(window.location.pathname)) return () => {};\n    const reg = contextRegistry();\n    const source: ContextSource = { path: exactPath(path), token, details, scope, commands: commands.filter(c => c.id.startsWith(`context:${owner}:`)).map(c => ({ ...c })) };\n    reg.sources.set(owner, source);\n    window.dispatchEvent(new Event(CHANGED));\n    return () => {\n        if (reg.sources.get(owner) !== source) return;\n        reg.sources.delete(owner);\n        window.dispatchEvent(new Event(CHANGED));\n    };\n}\nfunction currentContextCommands(path: string): ContextCommand[] {\n    if (typeof window === \"undefined\" || exactPath(path) !== exactPath(window.location.pathname)) return [];\n    const session = readCommandSession(), routes = readLegacyCommandRoutes(path);\n    // Dynamic/hidden/unregistered routes remain excluded. Source lifetime alone is not a grant.\n    if (!session || !routes?.some(route => exactPath(route.path) === exactPath(path))) return [];\n    return [...contextRegistry().sources.values()].filter(source => source.path === exactPath(path) && source.token === session.token && source.details === session.details && source.scope === sessionScope(session.details)).flatMap(source => source.commands);\n}\nexport function readContextCommands(path: string): ContextCommandItem[] {\n    return currentContextCommands(path).map(({ run: _run, ...item }) => ({ ...item }));\n}\nexport function commandQuery(prefix: string, input: string): string | null {\n    const value = input.trim();\n    if (!value.toLocaleLowerCase(\"it\").startsWith(prefix + \":\")) return null;\n    const query = value.slice(prefix.length + 1).trim();\n    return query.length >= 2 && query.length <= 80 && !/[\\u0000-\\u001f\\u007f]/.test(query) ? query : null;\n}\nexport function executeContextCommand(path: string, id: string, input: string): boolean {\n    const command = currentContextCommands(path).find(item => item.id === id);\n    if (!command) return false;\n    const query = command.queryPrefix ? commandQuery(command.queryPrefix, input) : \"\";\n    if (query === null) return false;\n    command.run(query);\n    return true;\n}\n// Recent IDs only, scoped to the exact session snapshot, never persisted. No query or entity data.\nexport function createCommandHistory() {\n    let previous: SharedSessionSnapshot | null = null;\n    let scope: string | null = null;\n    let ids: string[] = [];\n    const clear = () => { previous = null; scope = null; ids = []; };\n    const reconcile = () => {\n        const session = readCommandSession();\n        const nextScope = sessionScope(session?.details);\n        if (!session || !nextScope || previous?.token !== session.token || previous?.details !== session.details || scope !== nextScope) clear();\n        previous = session;\n        scope = nextScope;\n        return !!session && !!nextScope;\n    };\n    return {\n        clear,\n        read: () => reconcile() ? [...ids] : [],\n        remember: (id: string) => { if (reconcile()) ids = [id, ...ids.filter(value => value !== id)].slice(0, 8); },\n    };\n}\nexport function searchWorkspaceCommands<T extends CommandItem & { queryPrefix?: string }>(items: readonly T[], query: string, recent: readonly string[]): T[] {\n    const parameterized = items.filter(item => item.queryPrefix && commandQuery(item.queryPrefix, query) !== null);\n    if (parameterized.length) return parameterized.map(item => ({ ...item, label: `${item.label}: ${commandQuery(item.queryPrefix!, query)}` }));\n    const regular = items.filter(item => !item.queryPrefix);\n    if (query.trim()) return searchCommandItems(regular, query);\n    const ordered = [...recent.flatMap(id => regular.filter(item => item.id === id)), ...regular.filter(item => !recent.includes(item.id))];\n    return searchCommandItems(ordered, query);\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/quotazioni/hook/useQuotation.ts": {
    "beforeSha256": "d187492b9923af0c9b5c18c3902b605089b5896adfbaf306b0e1f7cbfb852e7e",
    "afterSha256": "a3429a99546d561c5b291d00d3918ef427d69fe02dcde335b85444017c382e1e",
    "edits": [
      {
        "offset": 3720,
        "before": "    const cacheScopeKey = [\n",
        "after": "    const cacheScopeKey = JSON.stringify([\n"
      },
      {
        "offset": 3810,
        "before": "",
        "after": "        String(userState?.details?.authz?.tenant ?? \"\"),\n        String(userState?.details?.authz?.activeGroupId ?? \"\"),\n        [...(userState?.details?.authz?.caps ?? [])].sort(),\n"
      },
      {
        "offset": 4214,
        "before": "    ].join(\"|\");\n",
        "after": "    ]);\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/hooks/useMepaTenderListController.ts": {
    "beforeSha256": "8745adb757f9adeef85b06ea46dcc7e305c743be5a3c487ae021b8bc508c8166",
    "afterSha256": "2e57fd8dd7db09fa417a1f88f299d890a0a9a83112ee7bdbdde5c32b25ccc9b8",
    "edits": [
      {
        "offset": 4937,
        "before": "    }, [user?.details?._id, user?.details?.ruolo, version]);\n",
        "after": "    }, [user?.details?._id, user?.details?.ruolo, user?.details?.authz?.tenant, user?.details?.authz?.activeGroupId, version]);\n"
      }
    ]
  }
};
function undoContextCommands(f,source){
 const body=undoQuotationKpiChanges(f,undoQuotationResidual(f,source)),c=contracts[f];if(!c)return body;
 assert.equal(hash(body),c.afterSha256,`${f}: P06.3 candidate drift`);
 let result=body;
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(result.slice(e.offset,e.offset+e.after.length),e.after,`${f}: P06.3 edit mismatch`);
  result=result.slice(0,e.offset)+e.before+result.slice(e.offset+e.after.length);
 }
 assert.equal(hash(result),c.beforeSha256,`${f}: P06.3 preimage drift`);return result;
}
module.exports={contracts,undoContextCommands};
