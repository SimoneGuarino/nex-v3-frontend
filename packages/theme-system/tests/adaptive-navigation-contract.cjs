// P03 approved adaptive chrome delta. Existing contracts can be reconstructed exactly.
const assert=require('node:assert/strict'), crypto=require('node:crypto');
const {undoLightPassage}=require('./light-passage-contract.cjs');
const {undoCommandCenter}=require('./command-center-contract.cjs');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const contracts = {
  "apps/nex-legacy/src/shell/AppShell.tsx": {
    "beforeSha256": "c804a6a221fc33052a47a18a95a529b194a8574abbc2204642d3f2f4e563111b",
    "afterSha256": "48abb3da871caf9b9ed07d7a598340a3abf8a5505abb26ce3b2f0bc30b3c8cd2",
    "edits": [
      {
        "offset": 1913,
        "before": "            <DashboardNavbar />\n",
        "after": "            <DashboardNavbar\n                hasSidebar={layout === \"dashboard\"}\n                navigationRoutes={navigationRuntimeManaged && !navigationLoading && !navigationError ? routes : []}\n            />\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/index.tsx": {
    "beforeSha256": "f3e34b53b829984be8df1840d3f5b6437c9541ca0f2ff6f4aaade4e0a456ec79",
    "afterSha256": "9d4a75b915c2991c67e82b7ce1aacfe163670900b8526cd1c9f6308a58a5d267",
    "edits": [
      {
        "offset": 934,
        "before": "    setMiniSidenav,\n",
        "after": "    setSidebarOpen,\n"
      },
      {
        "offset": 2097,
        "before": "",
        "after": "import { useResponsiveSidebar } from \"../Sidenav/useResponsiveSidebar\";\nimport { activeTrail } from \"../Sidenav/navigationModel\";\nimport \"../Sidenav/adaptiveNavigation.css\";\n"
      },
      {
        "offset": 3859,
        "before": "",
        "after": "    navigationRoutes?: RouteElement[];\n    hasSidebar?: boolean;\n"
      },
      {
        "offset": 5910,
        "before": "",
        "after": "    navigationRoutes = [],\n    hasSidebar = false,\n"
      },
      {
        "offset": 7525,
        "before": "    const { miniSidenav, fixedNavbar } = controller;\n",
        "after": "    const { miniSidenav, fixedNavbar, sidebarOpen } = controller;\n    const { isMobile } = useResponsiveSidebar();\n    const breadcrumb = activeTrail(navigationRoutes, location.pathname);\n"
      },
      {
        "offset": 10417,
        "before": "    const handleMiniSidenav = useCallback(\n        () => setMiniSidenav(dispatch, !miniSidenav),\n        [dispatch, miniSidenav]\n",
        "after": "    const handleMobileSidebar = useCallback(\n        () => setSidebarOpen(dispatch, !sidebarOpen),\n        [dispatch, sidebarOpen]\n"
      },
      {
        "offset": 18951,
        "before": "                className={`sticky w-full top-0 py-2 z-1 flex justify-between items-center pl-4\n                    border-b nex-workspace-border min-h-[4rem]\n                    nex-workspace-surface overflow-hidden\n                    ${miniSidenav ? \"xl:pl-[7rem]\" : \"xl:pl-[19rem]\"} transition-padding duration-200`}\n",
        "after": "                className={`nex-adaptive-topbar${hasSidebar ? ' nex-adaptive-offset' : ''}${miniSidenav ? ' is-compact' : ''}`}\n"
      },
      {
        "offset": 19124,
        "before": "                <div className=\"flex items-center gap-2\">\n",
        "after": "                <div className=\"nex-adaptive-topbar-leading\">\n                    {hasSidebar && isMobile && <FDIconButton asMotion={false} icon={<SidebarIcon size={20}/>} variant=\"text\" aria-label={sidebarOpen ? 'Chiudi navigazione' : 'Apri navigazione'} dataTooltipId=\"btn-sidenav-icon-tooltip\" dataTooltipContent=\"Navigazione\" onClick={handleMobileSidebar} />}\n                    <div className=\"nex-adaptive-breadcrumb\" aria-label=\"Percorso corrente\" title={breadcrumb.map(node => node.name).join(' / ')}>\n                        <span>Workspace</span>{breadcrumb.map((node, index) => <React.Fragment key={node.key}><span aria-hidden=\"true\">/</span>{index === breadcrumb.length - 1 ? <strong>{node.name}</strong> : <span>{node.name}</span>}</React.Fragment>)}\n                    </div>\n                </div>\n                <div className=\"nex-adaptive-actions\">\n"
      },
      {
        "offset": 20085,
        "before": "                        <div className=\"inline-flex gradient-border-animated rounded-full overflow-hidden p-[3px]\">\n",
        "after": "                        <div className=\"nex-adaptive-ai\">\n"
      },
      {
        "offset": 20229,
        "before": "                                className=\"nex-legacy-ai-button !rounded-full relative z-10 px-4 py-2\"\n",
        "after": "                                className=\"nex-legacy-ai-button nex-adaptive-ai-button\"\n"
      },
      {
        "offset": 20410,
        "before": "                                <StarIcon size={20} className=\"mr-1\" />\n                                <span className=\"text-lg font-semibold\">AI</span>\n",
        "after": "                                <StarIcon size={20} className=\"nex-adaptive-ai-icon\" />\n                                <span>NEX AI</span>\n"
      },
      {
        "offset": 20808,
        "before": "                                    className=\"left-2\"\n",
        "after": "                                    className=\"nex-adaptive-ai-badge\"\n"
      },
      {
        "offset": 21068,
        "before": "                    {window.innerWidth > 1280 && <OnlineUsers miniSidenav={miniSidenav} canViewOnlineUsers={canViewOnlineUsers} />}\n                </div>\n\n                {!isMini && (\n                    <div className=\"flex justify-end items-center\" translate=\"no\">\n                        {window.innerWidth < 1280 && <FDIconButton\n                            icon={<SidebarIcon size={20} />}\n                            variant=\"text\"\n                            dataTooltipId=\"btn-sidenav-icon-tooltip\"\n                            dataTooltipContent={`${miniSidenav ? \"apri\" : \"chiudi\"} barra di navigazione`}\n                            onClick={handleMiniSidenav}\n                            className=\"h-fit\"\n                        />}\n",
        "after": "                    {!isMobile && <div className=\"nex-adaptive-presence\"><OnlineUsers miniSidenav={miniSidenav} canViewOnlineUsers={canViewOnlineUsers} /></div>}\n                    {!isMini && (\n                        <>\n"
      },
      {
        "offset": 21678,
        "before": "",
        "after": "                                aria-label=\"Release notes\"\n"
      },
      {
        "offset": 22335,
        "before": "",
        "after": "                                aria-label=\"Messaggi Privati\"\n"
      },
      {
        "offset": 22987,
        "before": "",
        "after": "                            aria-label=\"Notifiche\"\n"
      },
      {
        "offset": 23605,
        "before": "                        <span className=\"h-8 mx-4 nex-workspace-divider block w-[1px] rounded-md\" />\n",
        "after": "                        <span className=\"nex-adaptive-action-divider\" aria-hidden=\"true\" />\n"
      },
      {
        "offset": 23806,
        "before": "                    </div>\n                )}\n",
        "after": "                        </>\n                    )}\n                </div>\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/Sidebar.tsx": {
    "beforeSha256": "0f5d8a912773f9f7857ab3f8625a9271ded97979a197940411677684dd3a8c76",
    "afterSha256": "5c629c1d2681e7b22ad9e2763c0a486fde0b265e3bfed76399ffb807496c2a62",
    "edits": [
      {
        "offset": 0,
        "before": "import React, {\n    useEffect,\n    useContext,\n    useRef,\n    useMemo,\n    memo,\n    useCallback,\n    useState,\n    MutableRefObject,\n} from \"react\";\nimport { UserContext } from \"../../context/UserContext\";\nimport { useLocation, NavLink } from \"react-router-dom\";\nimport List from \"@mui/material/List\";\n\nimport {\n    useMaterialUIController,\n    setSidebarOpen\n} from \"context/index\";\n\nimport PermissionMoudle from \"../../classes/permission\";\nimport { SideNavFooter } from \"./footer/footer\";\nimport { SideNavHeader } from \"./header/header\";\nimport { Tooltip } from \"react-tooltip\";\nimport type { UserState } from \"types/UserContext\";\n\nimport SidebarContainer from \"./SidebarContainer\";\nimport { useResponsiveSidebar } from \"./useResponsiveSidebar\";\nimport SidebarItem from \"./SidebarItem\";\nimport SidebarGroup from \"./SidebarGroup\";\n\n",
        "after": "import React, { memo, useContext, useEffect, useMemo, useState } from 'react';\nimport { useLocation } from 'react-router-dom';\nimport { UserContext } from '../../context/UserContext';\nimport { useMaterialUIController, setSidebarOpen, setMiniSidenav } from 'context/index';\nimport PermissionMoudle from '../../classes/permission';\nimport type { UserState } from 'types/UserContext';\nimport { Tooltip } from 'react-tooltip';\nimport SidebarContainer from './SidebarContainer';\nimport SidebarItem from './SidebarItem';\nimport SidebarGroup from './SidebarGroup';\nimport { SideNavHeader } from './header/header';\nimport { SideNavFooter } from './footer/footer';\nimport { UserMultiRoles } from './footer/multiRole';\nimport { useResponsiveSidebar } from './useResponsiveSidebar';\nimport { activeTrail, authorizedFavorites, childrenOf, decodeFavorites, favoriteOptions, favoriteScope, filterNavigation, kindOf, routeId } from './navigationModel';\nimport './adaptiveNavigation.css';\n"
      },
      {
        "offset": 1016,
        "before": "\ntype SidenavProps = {\n    color?: \"primary\" | \"secondary\" | \"info\" | \"success\" | \"warning\" | \"error\" | \"dark\" | \"purple\";\n    brand?: string;\n    brandName: string;\n    routes: RouteElement[];\n    runtimeManaged?: boolean;\n    navigationLoading?: boolean;\n    navigationError?: string | null;\n    [key: string]: any;\n};\n\nconst RenderedRoutes = memo(function RenderedRoutes({\n    collapseName,\n    miniSidenav,\n    filteredRoutes,\n}: {\n    collapseName: string;\n    miniSidenav: boolean;\n    filteredRoutes: RouteElement[];\n}) {\n    return (\n        <>\n            {filteredRoutes.map(({ type, name, icon, title, noCollapse, key, route, nested, ref_type, isNew, redirect }) => {\n                const type_ = ref_type || type;\n\n                switch (type_) {\n                    case \"visible\":\n                        return (\n                            <NavLink key={key} to={route ?? \"\"}>\n                                <SidebarItem\n                                    label={name}\n                                    icon={icon}\n                                    active={collapseName !== \"\" ? key === collapseName : key === \"dashboard\"}\n                                    isNew={isNew}\n                                    redirect={redirect}\n                                />\n                            </NavLink>\n                        );\n\n                    case \"nested\": {\n                        const normalizedNested: RouteElement[] = Array.isArray(nested) ? nested : nested?.elements ?? [];\n                        return (\n                            <SidebarGroup\n                                key={key}\n                                icon={icon}\n                                label={name}\n                                collapseKey={key}\n                                collapseName={collapseName}\n                                items={normalizedNested}\n                            />\n                        );\n                    }\n\n                    case \"title\":\n                        return (\n                            <p\n                                key={key}\n                                className=\"px-7 mt-2 mb-1 ml-1 uppercase text-xs font-semibold nex-workspace-secondary\"\n                            >\n                                {!miniSidenav && title}\n                            </p>\n                        );\n\n                    case \"divider\":\n                        return <span key={key} className=\"nex-workspace-divider m-6 block h-px rounded-md\" />;\n\n                    default:\n                        return null;\n                }\n            })}\n        </>\n    );\n});\n\nfunction Sidenav({ color = \"info\", brand = \"\", brandName, routes, runtimeManaged = true, navigationLoading = false, navigationError = null, ...rest }: SidenavProps) {\n    const [userContext, setUserContext] = useContext(UserContext) as [\n        UserState | null,\n        React.Dispatch<React.SetStateAction<UserState | null>>\n    ];\n",
        "after": "type SidenavProps = { brandName: string; routes: RouteElement[]; runtimeManaged?: boolean; navigationLoading?: boolean; navigationError?: string | null; [key: string]: any };\nfunction NavigationContent({ routes, compact, scope, loading, error, onNavigate }: { routes: RouteElement[]; compact: boolean; scope: string | null; loading: boolean; error: string | null; onNavigate: () => void }) {\n    const location = useLocation();\n    const [query, setQuery] = useState('');\n    const [favorites, setFavorites] = useState<string[]>(() => { try { return scope ? decodeFavorites(localStorage.getItem(scope)) : []; } catch { return []; } });\n    const current = activeTrail(routes, location.pathname);\n    const filtered = filterNavigation(routes, compact ? '' : query);\n    const options = favoriteOptions(routes);\n    const toggle = (node: RouteElement) => {\n        const id = routeId(node);\n        if (!options.some(option => routeId(option) === id)) return;\n        const next = favorites.includes(id) ? favorites.filter(v => v !== id) : [...favorites, id].slice(-100);\n        setFavorites(next);\n        try { if (scope) localStorage.setItem(scope, JSON.stringify(next)); } catch { /* storage unavailable: keep current session */ }\n    };\n    const renderRoutes = (nodes: RouteElement[], rail: boolean): React.ReactNode => nodes.map(node => {\n        const key = routeId(node);\n        switch (kindOf(node)) {\n            case 'title': return rail ? null : <div key={key} className=\"nex-adaptive-section-label\">{node.title}</div>;\n            case 'divider': return <hr key={key} className=\"nex-adaptive-divider\"/>;\n            case 'nested': return <SidebarGroup key={key} locationKey={location.pathname} label={node.name} icon={node.icon} compact={rail} active={current.some(v => routeId(v) === key)} forceOpen={!!query.trim() && !compact}>{renderRoutes(filterNavigation(childrenOf(node), ''), false)}</SidebarGroup>;\n            case 'visible': return <SidebarItem key={key} node={node} compact={rail} active={current.length > 0 && routeId(current[current.length-1]) === key} favorite={favorites.includes(key)} onFavorite={scope && options.some(v => routeId(v) === key) ? () => toggle(node) : undefined} onNavigate={onNavigate}/>;\n            default: return null;\n        }\n    });\n    const pinned = authorizedFavorites(routes, favorites);\n    return <>\n        {!compact && <div className=\"nex-adaptive-filter\"><label htmlFor=\"nex-nav-filter\">Moduli</label><input id=\"nex-nav-filter\" type=\"search\" placeholder=\"Filtra moduli…\" value={query} onChange={event => setQuery(event.target.value)} disabled={loading || !!error}/></div>}\n        <div className=\"nex-adaptive-scroll\">\n            {loading ? <div role=\"status\" className=\"nex-adaptive-message\">Caricamento navigazione…</div> : error ? <div role=\"alert\" className=\"nex-adaptive-message\">Navigazione non disponibile{!compact && <small>{error}</small>}</div> : <>\n                {scope && (compact || !query.trim()) && (compact ? <SidebarGroup label=\"Preferiti\" icon=\"star_outline\" compact active={false} locationKey={location.pathname}>{pinned.length ? renderRoutes(pinned, false) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}</SidebarGroup> : <><div className=\"nex-adaptive-section-label\">Preferiti</div>{pinned.length ? renderRoutes(pinned, false) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}<hr className=\"nex-adaptive-divider\"/></>)}\n                {renderRoutes(filtered, compact)}\n                {!compact && query.trim() && !filtered.length && <div className=\"nex-adaptive-message\">Nessun modulo corrispondente</div>}\n            </>}\n        </div>\n    </>;\n}\nfunction Sidenav({ routes, runtimeManaged = true, navigationLoading = false, navigationError = null }: SidenavProps) {\n    const [userContext] = useContext(UserContext) as [UserState | null, React.Dispatch<React.SetStateAction<UserState | null>>];\n"
      },
      {
        "offset": 4996,
        "before": "    const { miniSidenav, transparentSidenav } = controller;\n    const { isMobile } = useResponsiveSidebar(); // ora abbiamo isMobile\n\n",
        "after": "    const { miniSidenav, sidebarOpen } = controller;\n    const { isMobile } = useResponsiveSidebar();\n"
      },
      {
        "offset": 5134,
        "before": "    const collapseName = location.pathname.replace(\"/\", \"\");\n\n    // Stati di caricamento generali\n    const [loadStatus, setLoadStatus] = React.useState<{ [key: string]: any }>({\n        new_role: false, // Stato di caricamento per i messaggi\n    });\n\n    const [menuRole, setMenuRole] = useState<boolean>(false);\n    const menuRef = useRef<HTMLDivElement>(null) as MutableRefObject<HTMLDivElement | null>; // Riferimento per il menu contestuale dei messaggi fissati\n\n    // chiudi su cambio route, se mobile\n    useEffect(() => {\n        if (isMobile) setSidebarOpen(dispatch, false);\n    }, [location.pathname, isMobile, dispatch]);\n\n    // chiudi su ESC\n    useEffect(() => {\n        if (!isMobile) return;\n        const onKey = (e: KeyboardEvent) => {\n            if (e.key === \"Escape\") setSidebarOpen(dispatch, false);\n        };\n        window.addEventListener(\"keydown\", onKey);\n        return () => window.removeEventListener(\"keydown\", onKey);\n    }, [isMobile, dispatch]);\n\n\n    // Navigation is now owned by navigation_resources.\n    // Fail closed: never render the legacy static routes while the runtime navigation is loading/failing.\n",
        "after": "    const compact = !isMobile && miniSidenav;\n    const close = () => setSidebarOpen(dispatch, false);\n    useEffect(() => { setSidebarOpen(dispatch, false); }, [location.pathname, isMobile, dispatch]);\n    // Fail closed; do not make favorites, filtering or breadcrumb an authorization authority.\n"
      },
      {
        "offset": 5594,
        "before": "\n        if (runtimeManaged) {\n            return routes;\n        }\n\n        // Development-only legacy fallback path. Production should always use runtimeManaged=true.\n        const result = Permission.RouteToShow(\n            details.ruolo,\n            routes,\n            details.username,\n            details.permissions\n        );\n\n        return (result?.Data as RouteElement[] | undefined) ?? [];\n",
        "after": "        if (runtimeManaged) return routes;\n        const result = Permission.RouteToShow(details.ruolo, routes, details.username, details.permissions);\n        return Array.isArray(result?.Data) ? result.Data as RouteElement[] : [];\n"
      },
      {
        "offset": 5919,
        "before": "\n\n\n    // hover/scrollbar show-hide\n    const [navIsFocused, setNavIsFocused] = useState(false);\n    const activedBar = useRef(false);\n    const timeoutId = useRef<number | null>(null);\n\n    const handleFocus = useCallback(() => {\n        activedBar.current = true;\n        if (timeoutId.current) {\n            window.clearTimeout(timeoutId.current);\n            timeoutId.current = null;\n        }\n        setNavIsFocused(true);\n    }, []);\n\n    const handleMouseLeave = useCallback(() => {\n        activedBar.current = false;\n        timeoutId.current = window.setTimeout(() => setNavIsFocused(false), 800);\n    }, []);\n\n    useEffect(() => {\n        return () => {\n            if (timeoutId.current && !activedBar.current) {\n                window.clearTimeout(timeoutId.current);\n            }\n        };\n    }, []);\n\n\n    return (\n        <>\n            {/* Backdrop mobile */}\n            {isMobile && !miniSidenav && (\n                <div\n                    onClick={() => setSidebarOpen(dispatch, false)}\n                    className=\"fixed inset-0 z-10 nex-legacy-sidebar-backdrop backdrop-blur-[1px]\"\n                    aria-hidden\n                />\n            )}\n\n            <SidebarContainer\n                onMouseEnter={handleFocus}\n                onMouseLeave={handleMouseLeave}\n                transparent={transparentSidenav}\n                isMobile={isMobile}\n                open={miniSidenav}\n            >\n                <SideNavHeader NavLink={NavLink} isMobile={isMobile} navIsFocused={navIsFocused} />\n\n                <List\n                    className={`transition-all-css ${navIsFocused ? \"overflow-y-auto overflow-x-hidden\" : \"overflow-hidden\"}`}\n                    style={{ flexBasis: \"100%\" }}\n                    translate=\"no\"\n                >\n                    {navigationLoading ? (\n                        <div className=\"space-y-3 px-4 py-3\" aria-label=\"Caricamento navigazione\">\n                            {Array.from({ length: 6 }).map((_, index) => (\n                                <div\n                                    key={index}\n                                    className=\"h-10 animate-pulse rounded-xl nex-legacy-skeleton\"\n                                />\n                            ))}\n                        </div>\n                    ) : navigationError ? (\n                        <div className=\"mx-3 my-4 rounded-xl border nex-workspace-warning-border nex-workspace-warning p-3 text-xs\">\n                            <div className=\"font-semibold\">Navigazione non disponibile</div>\n                            {!miniSidenav && <div className=\"mt-1 opacity-80\">{navigationError}</div>}\n                        </div>\n                    ) : (\n                        <RenderedRoutes\n                            collapseName={collapseName}\n                            miniSidenav={miniSidenav}\n                            filteredRoutes={filteredRoutes}\n                        />\n                    )}\n                </List>\n\n                <SideNavFooter menuRef={menuRef} setMenuRole={setMenuRole} />\n            </SidebarContainer>\n\n\n            <Tooltip\n                id=\"general-sidenav-tooltip\"\n                place=\"bottom\"\n                style={{\n                    maxWidth: \"15vw\",\n                    minWidth: 150,\n                    fontSize: \"0.87rem\",\n                    textAlign: \"center\",\n                    zIndex: 9999,\n                }}\n            />\n        </>\n    );\n",
        "after": "    const details = userContext?.details;\n    const scope = runtimeManaged ? favoriteScope(details?.authz?.tenant, details?._id ?? details?.id, details?.authz?.activeGroupId) : null;\n    return <>\n        <SidebarContainer isMobile={isMobile} open={sidebarOpen} compact={compact} onClose={close}>\n            <SideNavHeader compact={compact} isMobile={isMobile} onToggle={() => isMobile ? close() : setMiniSidenav(dispatch, !miniSidenav)}/>\n            <UserMultiRoles compact={compact}/>\n            <NavigationContent key={scope ?? 'unscoped'} routes={filteredRoutes} compact={compact} scope={scope} loading={navigationLoading} error={navigationError} onNavigate={() => { if (isMobile) close(); }}/>\n            <SideNavFooter compact={compact}/>\n        </SidebarContainer>\n        <Tooltip id=\"general-sidenav-tooltip\" place=\"bottom\" style={{ maxWidth: '15vw', minWidth: 150, fontSize: '0.87rem', textAlign: 'center', zIndex: 9999 }}/>\n    </>;\n"
      },
      {
        "offset": 6870,
        "before": "\nexport default memo(Sidenav);",
        "after": "export default memo(Sidenav);\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/useResponsiveSidebar.tsx": {
    "beforeSha256": "07e81f896628793e3ca748002475a055f9caaf3cdcdc652deb53e5afc971d85f",
    "afterSha256": "0dcd07ad6ab76f5fe984f64e3748917c4dda917f102bcdd2e80722ee91b09b4d",
    "edits": [
      {
        "offset": 0,
        "before": "import { useEffect, useRef, useCallback, useState } from \"react\";\nimport { useMaterialUIController, setMiniSidenav, setSidebarOpen } from \"context/index\";\n\nexport function useResponsiveSidebar(breakpoint = 1280) {\n    const [, dispatch] = useMaterialUIController();\n\n    const frame = useRef<number | null>(null);\n    const [isMobile, setIsMobile] = useState<boolean>(() => window.innerWidth < breakpoint);\n\n    const update = useCallback(() => {\n        const mobile = window.innerWidth < breakpoint;\n        setIsMobile(mobile);\n        setMiniSidenav(dispatch, mobile);\n\n        // opzionale: chiudi se stai passando a desktop e lasci aperto solo su mobile quando esplicitamente richiesto\n        if (!mobile) {\n            setSidebarOpen(dispatch, false);\n        } else {\n            setMiniSidenav(dispatch, false); // forza sempre full-width su mobile\n        }\n    }, [dispatch, breakpoint]);\n\n    const onResize = useCallback(() => {\n        if (frame.current != null) return;\n        frame.current = requestAnimationFrame(() => {\n            frame.current = null;\n            update();\n        });\n    }, [update]);\n\n",
        "after": "import { useEffect, useState } from \"react\";\nexport const SIDEBAR_BREAKPOINT = 1280;\n// Viewport changes never overwrite the desktop miniSidenav preference.\nexport function useResponsiveSidebar(breakpoint = SIDEBAR_BREAKPOINT) {\n    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < breakpoint);\n"
      },
      {
        "offset": 368,
        "before": "",
        "after": "        const media = window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`);\n        const update = () => setIsMobile(media.matches);\n"
      },
      {
        "offset": 523,
        "before": "        window.addEventListener(\"resize\", onResize, { passive: true });\n        return () => {\n            window.removeEventListener(\"resize\", onResize);\n            if (frame.current != null) cancelAnimationFrame(frame.current);\n        };\n    }, [onResize, update]);\n\n",
        "after": "        media.addEventListener('change', update);\n        return () => media.removeEventListener('change', update);\n    }, [breakpoint]);\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarItem.tsx": {
    "beforeSha256": "c9665d2ae2e9e0a1109db4e5e17ecd770832d58b3887d861dcba6b21724413b4",
    "afterSha256": "3244896cb4bdbda7f25607fb6c6562241fe5812db5fab9af0eceff245e25c727",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { createElement, useMemo } from \"react\";\nimport ListItemIcon from \"@mui/material/ListItemIcon\";\n",
        "after": "import React, { createElement } from \"react\";\n"
      },
      {
        "offset": 85,
        "before": "import clsx from \"clsx\";\nimport { useMaterialUIController } from \"../../context/index\";\n\n",
        "after": "import { Link } from \"react-router-dom\";\n"
      },
      {
        "offset": 178,
        "before": "\nconst MdOutlineFiberNewIcon = MdOutlineFiberNew as React.FC<{ size?: number; className?: string }>;\n\ntype SidebarItemProps = {\n    icon?: React.ReactNode | string;\n    label: string;\n    active?: boolean;\n    depth?: number;\n    onClick?: () => void;\n    redirect?: string; // Aggiunto per indicare se l'elemento è un redirect\n    endAdornment?: React.ReactNode;\n    highlight?: boolean; // Aggiunto per evidenziare l'elemento\n    isNew?: boolean; // Aggiunto per indicare se l'elemento è nuovo\n};\n\nconst SidebarItem: React.FC<SidebarItemProps> = ({\n    icon,\n    label,\n    active = false,\n    depth = 0,\n    onClick,\n    endAdornment,\n    highlight = false, // Aggiunto per evidenziare l'elemento\n    isNew = false, // Aggiunto per indicare se l'elemento è nuovo\n    redirect, // Aggiunto per indicare se l'elemento è un redirect\n}) => {\n    const [controller] = useMaterialUIController();\n    const { miniSidenav } = controller;\n\n    const iconNode = useMemo(() => (\n        <ListItemIcon\n            className={clsx(\n                \"!min-w-[28px] !min-h-[28px] grid place-items-center rounded-md justify-center\",\n                \"nex-legacy-nav-icon\"\n            )}\n        >\n            {typeof icon === \"string\" ? (\n                <Icon className={clsx(active ? \"opacity-100\" : \"opacity-90\")}>{icon}</Icon>\n            ) : (<>\n                {isNew ? <MdOutlineFiberNewIcon size={25} className=\"mr-2 rounded-md nex-legacy-danger-soft\" /> : null}\n                {icon ? (\n                    <span\n                        className=\"inline-flex items-center h-[25px]\"\n                    >\n                        {createElement(icon as React.ElementType)}\n                    </span>\n                ) : null}\n            </>\n            )}\n        </ListItemIcon>\n    ), [icon, active, isNew]);\n    return (\n        <div\n            role={onClick ? \"button\" : undefined}\n            tabIndex={onClick ? 0 : undefined}\n            onKeyDown={(e) => {\n                if (!onClick) return;\n                if (e.key === \"Enter\" || e.key === \" \") { e.preventDefault(); onClick(); }\n            }}\n            onClick={redirect ? () => window.location.href = redirect : onClick}\n            data-tooltip-id=\"general-sidenav-tooltip\"\n            data-tooltip-content={miniSidenav ? label : undefined} // tooltip solo se miniSidenav\n            className={clsx(\n                \"flex items-center mx-4 my-[1px] py-[7px] px-2 rounded-md cursor-pointer transition-colors\",\n                // bordino/indent se child\n                depth > 0 && \"border-l nex-workspace-border !rounded-l-[0px]\",\n                depth === 0 && !active && highlight && \"border-l-4 nex-legacy-accent-border pl-1.5\",\n                depth > 0 && (miniSidenav ? \"ml-[15px]\" : \"ml-10\"),\n                // hover states\n                !active && \"font-light\",\n                // evidenziazione soft quando il gruppo è aperto o ha un figlio attivo\n                (!active && highlight) && \"nex-legacy-nav-highlight\",\n                \"nex-workspace-nav nex-legacy-nav-item\",\n                active && \"nex-workspace-nav-active font-normal\",\n            )}\n        >\n            {iconNode}\n\n            <p\n                className={clsx(\n                    \"transition-all text-sm mr-auto text-current\",\n                    miniSidenav\n                        ? \"xl:opacity-0 xl:max-w-0 xl:ml-0 xl:h-0\"\n                        : \"xl:opacity-100 xl:max-w-full xl:ml-2\"\n                )}\n            >{label}</p>\n\n            {!miniSidenav && endAdornment}\n        </div>\n    );\n};\n\nexport default React.memo(SidebarItem, (a, b) => {\n    const keysA = Object.keys(a) as (keyof typeof a)[];\n    const keysB = Object.keys(b) as (keyof typeof b)[];\n    if (keysA.length !== keysB.length) return false;\n    return keysA.every((k) => a[k] === b[k]);\n});",
        "after": "const NewIcon = MdOutlineFiberNew as React.FC<{ size?: number }>;\nexport const NavigationIcon = ({ icon }: {icon?: React.ReactNode | string}) => <span className=\"nex-adaptive-icon\" aria-hidden=\"true\">{typeof icon === 'string' ? <Icon>{icon}</Icon> : React.isValidElement(icon) ? icon : icon ? createElement(icon as React.ElementType) : <Icon>chevron_right</Icon>}</span>;\nexport default function SidebarItem({ node, active, compact, favorite, onFavorite, onNavigate }: {node: RouteElement; active: boolean; compact: boolean; favorite?: boolean; onFavorite?: () => void; onNavigate: () => void}) {\n    const content = <><NavigationIcon icon={node.icon}/><span className=\"nex-adaptive-label\">{node.name}</span>{node.isNew && <span className=\"nex-adaptive-new\" title=\"Novità\"><NewIcon size={20}/></span>}</>;\n    const cls = `nex-adaptive-link${active ? ' is-active' : ''}`;\n    return <div className={`nex-adaptive-row${compact ? ' is-compact' : ''}`}>\n        {node.redirect ? <a href={node.redirect} className={cls} title={node.name} aria-label={node.name} aria-current={active ? 'page' : undefined} onClick={onNavigate}>{content}</a> : node.route ? <Link to={node.route} className={cls} title={node.name} aria-label={node.name} aria-current={active ? 'page' : undefined} onClick={onNavigate}>{content}</Link> : <span className={cls}>{content}</span>}\n        {onFavorite && !compact && <button type=\"button\" className=\"nex-adaptive-star\" aria-label={`${favorite ? 'Rimuovi dai' : 'Aggiungi ai'} preferiti: ${node.name}`} aria-pressed={!!favorite} onClick={onFavorite}>{favorite ? '★' : '☆'}</button>}\n    </div>;\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarGroup.tsx": {
    "beforeSha256": "fd7f49a9fbd2a8a30da0807de31da912d7b0a2fd833a004c57202ac8f119a6f3",
    "afterSha256": "1d3db792326cf2ab98117c713157a7854cd64296b6cfd4bc600ab4cef1d5b350",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { useMemo, useState, useCallback } from \"react\";\nimport Collapse from \"@mui/material/Collapse\";\nimport List from \"@mui/material/List\";\nimport { NavLink } from \"react-router-dom\";\nimport SidebarItem from \"./SidebarItem\";\nimport { IoIosArrowUp } from \"react-icons/io\";\nimport { IoChevronForwardOutline } from \"react-icons/io5\";\n\n\nconst IconsArrowUp = IoIosArrowUp as React.FC<{ size?: number; className?: string, style?: React.CSSProperties }>;\nconst ChevronRightIcon = IoChevronForwardOutline as React.FC<{ size?: number, className?: string, style?: React.CSSProperties }>;\n\ntype SidebarGroupProps = {\n    icon?: React.ReactNode | string;\n    label: string;\n    collapseKey: string;      // es. \"settings\"\n    collapseName: string;     // route corrente senza \"/\"\n    items: RouteElement[];    // figli del gruppo\n};\n\nexport default function SidebarGroup({\n    icon,\n    label,\n    collapseKey,\n    collapseName,\n    items,\n}: SidebarGroupProps) {\n    const children = useMemo<RouteElement[]>(\n        () => (Array.isArray(items) ? items.filter((e) => e.hide !== true) : []),\n        [items]\n    );\n\n    const isChildActive = useMemo(\n        () => children.some((e) => `${collapseKey}/${e.key}` === collapseName),\n        [children, collapseKey, collapseName]\n    );\n\n    const [open, setOpen] = useState<boolean>(isChildActive);\n    const toggle = useCallback(() => setOpen((v) => !v), []);\n\n    return (\n        <>\n            <SidebarItem\n                label={label}\n                icon={icon}\n                active={collapseKey === collapseName}\n                highlight={open || isChildActive}\n                onClick={toggle}\n                endAdornment={\n                    <ChevronRightIcon \n                    size={15}\n                    className=\"nex-legacy-nav-icon\"\n                    style={{transition: \"transform 150ms ease-in\", transform: open ? \"rotate(90deg)\" : \"rotate(0)\" }} />\n                }\n            />\n\n            <Collapse in={open} timeout=\"auto\" unmountOnExit>\n                <List component=\"div\" disablePadding>\n                    {children.map((data) => {\n                        const active =\n                            collapseName !== \"\"\n                                ? `${collapseKey}/${data.key}` === collapseName\n                                : data.key === \"dashboard\";\n\n                        const childNode = (\n                            <SidebarItem\n                                key={data.key}\n                                label={data.name}\n                                icon={data.icon}\n                                active={active}\n                                depth={1}\n                                isNew={data.isNew}\n                                redirect={data.redirect}\n                            />\n                        );\n\n                        return data.route ? (\n                            <NavLink key={data.key} to={data.route}>\n                                {childNode}\n                            </NavLink>\n                        ) : (\n                            childNode\n                        );\n                    })}\n                </List>\n            </Collapse>\n        </>\n    );\n}",
        "after": "import React, { useEffect, useState } from 'react';\nimport Popover from '@mui/material/Popover';\nimport useMediaQuery from '@mui/material/useMediaQuery';\nimport { NavigationIcon } from './SidebarItem';\nexport default function SidebarGroup({ label, icon, compact, active, forceOpen, locationKey, children }: { label: string; icon?: React.ReactNode | string; compact: boolean; active: boolean; forceOpen?: boolean; locationKey?: string; children: React.ReactNode }) {\n    const reduceMotion = useMediaQuery(\"(prefers-reduced-motion: reduce)\");\n    const [expanded, setExpanded] = useState(active);\n    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);\n    useEffect(() => { if (active) setExpanded(true); }, [active]);\n    useEffect(() => { setAnchor(null); }, [compact, locationKey]);\n    const open = compact ? !!anchor : expanded || !!forceOpen;\n    return <div className=\"nex-adaptive-group\">\n        <button type=\"button\" className={`nex-adaptive-link nex-adaptive-group-trigger${active ? ' is-active' : ''}`} title={label} aria-label={label} aria-expanded={open} aria-haspopup={compact ? 'dialog' : undefined} onClick={event => compact ? setAnchor(anchor ? null : event.currentTarget) : setExpanded(v => !v)}>\n            <NavigationIcon icon={icon}/><span className=\"nex-adaptive-label\">{label}</span><span className=\"nex-adaptive-caret\" aria-hidden=\"true\">{open && !compact ? '⌄' : '›'}</span>\n        </button>\n        {compact ? <Popover transitionDuration={reduceMotion ? 0 : \"auto\"} open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }} PaperProps={{ className: 'nex-adaptive-flyout', role: 'dialog', 'aria-label': label }}>\n            <div className=\"nex-adaptive-flyout-heading\">{label}</div><div onClick={event => { if (event.target instanceof Element && event.target.closest('a')) setAnchor(null); }}>{children}</div>\n        </Popover> : open && <div className=\"nex-adaptive-children\">{children}</div>}\n    </div>;\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/navigationModel.ts": {
    "beforeSha256": null,
    "afterSha256": "a462dabc4ad9faa7b3918d6db430a6742dc08f436b2b1f199557ce1cde07ebc6",
    "edits": []
  },
  "apps/nex-legacy/src/examples/Sidenav/adaptiveNavigation.css": {
    "beforeSha256": null,
    "afterSha256": "f7f7d88a9603825fb751fb37ec15925ba1696efb5995ae73451564b557963878",
    "edits": []
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarContainer.tsx": {
    "beforeSha256": "1cd0eb8bf9ff01f39fbb3612d05d87f936ac41decb51d2ce830d90a3b98216a4",
    "afterSha256": "0dcda8d03c3c2b356d0e8b405e00d140b7044a74e6300bf23be3fc7e342152dc",
    "edits": [
      {
        "offset": 0,
        "before": "import clsx from \"clsx\";\n",
        "after": ""
      },
      {
        "offset": 27,
        "before": "",
        "after": "import Drawer from \"@mui/material/Drawer\";\nimport useMediaQuery from \"@mui/material/useMediaQuery\";\n"
      },
      {
        "offset": 128,
        "before": "type Props = {\n    transparent: boolean;\n    isMobile: boolean;\n    open: boolean;\n    className?: string;\n    children: React.ReactNode;\n} & React.HTMLAttributes<HTMLElement>;\n\nexport default function SidebarContainer({\n    transparent, isMobile, open, className, children, ...rest\n}: Props) {\n    return (\n        <aside\n            {...rest}\n            className={clsx(\n                \"fixed z-10 flex flex-col h-full shrink-0 left-0 top-0\",   // z più alto per stare sopra\n                (open && !isMobile) ? \"w-[88px]\" : \"w-[280px]\",\n                transparent ? \"nex-workspace-text\" : \"nex-workspace-surface border-r nex-workspace-border\",\n                // 👇 animazione: su mobile usiamo translateX\n                isMobile\n                    ? clsx(\n                        \"transition-transform duration-200 ease-in-out\",\n                        !open ? \"translate-x-0\" : \"-translate-x-full\"\n                    )\n                    : \"transition-[width,background-color] duration-200 ease-in-out\",\n                className\n            )}\n        >\n            {children}\n        </aside>\n    );\n}",
        "after": "type Props = { isMobile: boolean; open: boolean; compact: boolean; onClose: () => void; children: React.ReactNode; };\nexport default function SidebarContainer({ isMobile, open, compact, onClose, children }: Props) {\n    const reduceMotion = useMediaQuery(\"(prefers-reduced-motion: reduce)\");\n    const body = <nav aria-label=\"Navigazione NEX\" className={`nex-adaptive-sidebar${compact ? ' is-compact' : ''}`}>{children}</nav>;\n    return isMobile ? <Drawer transitionDuration={reduceMotion ? 0 : undefined} open={open} onClose={onClose} anchor=\"left\" PaperProps={{ className: 'nex-adaptive-drawer', role: 'dialog', 'aria-label': 'Navigazione NEX', 'aria-modal': true }}>{body}</Drawer> : body;\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/header/header.tsx": {
    "beforeSha256": "f268693b8c465893f33eeb3cf70d3a7d99634d411a72086f3859521d86fd1c28",
    "afterSha256": "f7c9a7e19494b9bddb8564501dd3af1287f0717411bf517379568bb19c4619fa",
    "edits": [
      {
        "offset": 0,
        "before": "import React from \"react\"\nimport { NavLink } from \"react-router-dom\";\nimport { setMiniSidenav, useMaterialUIController } from \"context/index\";\n\n",
        "after": "import React from \"react\";\n"
      },
      {
        "offset": 77,
        "before": "\n",
        "after": ""
      },
      {
        "offset": 308,
        "before": "\n",
        "after": ""
      },
      {
        "offset": 376,
        "before": "\ninterface SideNavHeaderProps {\n    NavLink: typeof NavLink;\n    isMobile: boolean;\n    navIsFocused: boolean;\n",
        "after": "export const SideNavHeader = ({ compact, isMobile, onToggle }: {compact: boolean; isMobile: boolean; onToggle: () => void}) => {\n    const { preferences } = useNexTheme();\n    const label = isMobile ? 'Chiudi navigazione' : compact ? 'Espandi navigazione' : 'Comprimi navigazione';\n    return <div className=\"nex-adaptive-brand\">\n        <img src={preferences.mode === 'dark' ? nexLogoWhite : nexLogo} alt=\"NEX\" />\n        <FDIconButton asMotion={false} icon={<SidebarIcon size={20}/>} variant=\"text\" dataTooltipId=\"general-sidenav-tooltip\" dataTooltipContent={label} aria-label={label} onClick={onToggle} />\n    </div>;\n"
      },
      {
        "offset": 1000,
        "before": "\nexport const SideNavHeader: React.FC<SideNavHeaderProps> = ({ isMobile, navIsFocused }) => {\n    const [controller, dispatch] = useMaterialUIController();\n    const { miniSidenav } = controller;\n\n    const { preferences } = useNexTheme();\n    const darkMode = preferences.mode === \"dark\";\n\n    // per essere chiusa il sideNav deve essere settato su True\n    const handleMiniSidenav = () => setMiniSidenav(dispatch, !miniSidenav);\n\n    const btn = (className?: string) => (\n        <FDIconButton\n            icon={<SidebarIcon size={20} />}\n            variant=\"text\"\n            dataTooltipId=\"general-sidenav-tooltip\"\n            dataTooltipContent={`${!miniSidenav ? \"chiudi\" : \"apri\"} barra di navigazione`}\n            onClick={handleMiniSidenav}\n            className={`${className} h-fit`}\n        />\n    );\n\n    return <div className={`flex justify-between items-center mb-2 p-2 border-b nex-workspace-border`}>\n        {(navIsFocused && miniSidenav) ? btn(\"ml-auto mr-auto\") :\n            <>\n                <img src={darkMode ? nexLogoWhite : nexLogo} alt=\"Nex Logo\" className={` ${miniSidenav ? \"ml-0\" : \"ml-4\"} w-full max-w-[150px] select-none`} />\n                {!miniSidenav && btn()}\n            </>}\n    </div>\n}",
        "after": ""
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/footer/footer.tsx": {
    "beforeSha256": "805b57ce0058dbd8032e5faea7008ac1452ddc4c79ba50507b8e8afcf0dba5ff",
    "afterSha256": "91261ffb19a1b17f0714a41e5ebbdcd9dc72b234c5ea119f2a31ed2cf4287773",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { MutableRefObject } from \"react\"\nimport { UserMultiRoles } from \"./multiRole\";\n",
        "after": "import React from \"react\";\n"
      },
      {
        "offset": 62,
        "before": "\ninterface SideNavFooterProps {\n    menuRef: MutableRefObject<HTMLDivElement | null>;\n    setMenuRole: React.Dispatch<React.SetStateAction<boolean>>;\n};\n\nexport const SideNavFooter: React.FC<SideNavFooterProps> = ({ menuRef, setMenuRole }) => {\n    return <React.Fragment>\n        <div className=\"flex flex-col\">\n            <UserMultiRoles menuRef={menuRef} setMenuRole={setMenuRole} />\n            <div className=\"flex flex-col items-center justify-center mt-2 border-t nex-workspace-border\">\n                <p className=\"text-xs p-4 text-center nex-workspace-muted mt-2 mb-1\">\n                    @ 2025 NEX v{VERSION}, Focelda S.p.A\n                </p>\n            </div>\n        </div>\n    </React.Fragment>\n}",
        "after": "export const SideNavFooter = ({ compact }: {compact: boolean}) => <footer className=\"nex-adaptive-footer\" title={`NEX v${VERSION} · Focelda S.p.A`}>{compact ? `v${VERSION}` : `NEX v${VERSION} · Focelda S.p.A`}</footer>;\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/footer/multiRole/index.tsx": {
    "beforeSha256": "70e777a473abf80952f2dd188f872c031d1dde48d81b4731d4a7cb382c53aace",
    "afterSha256": "232dde2fbea0d02b9411c09bc3c92deb718284673c9064aa681a848b43b27123",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { MutableRefObject } from 'react';\n\n",
        "after": "import React from 'react';\n"
      },
      {
        "offset": 128,
        "before": "import { useMaterialUIController } from 'context/index';\n\nconst DiamondIcon = IoDiamondSharp as React.FC<{ size?: number; className?: string }>;\n\ninterface UserTeamContextProps {\n    menuRef: MutableRefObject<HTMLDivElement | null>;\n    setMenuRole: React.Dispatch<React.SetStateAction<boolean>>;\n}\n\nexport const UserMultiRoles: React.FC<UserTeamContextProps> = ({ menuRef }) => {\n",
        "after": "const DiamondIcon = IoDiamondSharp as React.FC<{ size?: number }>;\nexport const UserMultiRoles = ({ compact }: {compact: boolean}) => {\n"
      },
      {
        "offset": 326,
        "before": "    const [controller] = useMaterialUIController();\n    const { miniSidenav } = controller;\n\n    const groupContexts = Array.isArray(userContext?.details?.authz?.groupContexts)\n        ? userContext.details.authz.groupContexts\n        : [];\n",
        "after": "    const groupContexts = Array.isArray(userContext?.details?.authz?.groupContexts) ? userContext.details.authz.groupContexts : [];\n"
      },
      {
        "offset": 536,
        "before": "    const activeGroup = groupContexts.find((group: any) => group?._id === activeGroupId) ?? groupContexts[0] ?? null;\n",
        "after": "    const projected = userContext?.details?.authz?.activeGroup;\n    const activeGroup = activeGroupId ? (groupContexts.find((group: any) => group?._id === activeGroupId) ?? (projected?._id === activeGroupId ? projected : null)) : null;\n"
      },
      {
        "offset": 846,
        "before": "\n    return (\n        <div\n            ref={menuRef}\n            translate=\"no\"\n            className=\"mx-4 flex items-center gap-2 overflow-hidden rounded-md nex-workspace-neutral p-2\"\n            data-tooltip-id=\"general-sidenav-tooltip\"\n            data-tooltip-content=\"Team operativo attivo\"\n        >\n            <div className=\"rounded-md nex-workspace-accent-fill p-2\">\n                <DiamondIcon size={20} />\n            </div>\n            {!miniSidenav && (\n                <div className=\"min-w-0\">\n                    <p className=\"text-xs uppercase nex-workspace-muted\">Team</p>\n                    <p className=\"truncate text-sm\">{label}</p>\n                </div>\n            )}\n        </div>\n    );\n",
        "after": "    return <div className=\"nex-adaptive-team\" translate=\"no\" title={`Team operativo attivo: ${label}`}>\n        <span className=\"nex-adaptive-team-icon\"><DiamondIcon size={18}/></span>\n        {!compact && <span className=\"nex-adaptive-team-text\"><small>Team operativo</small><strong>{label}</strong></span>}\n    </div>;\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/LayoutContainers/DashboardLayout/index.tsx": {
    "beforeSha256": "b43caf6068333fc40a009103d2d70e8beb22751d545f4e5ade5ef4ad8553db39",
    "afterSha256": "9124199d981e6afff0142ca616bcb454f5d7e7b1955e46a62b683b4e69974240",
    "edits": [
      {
        "offset": 195,
        "before": "",
        "after": "import \"../../Sidenav/adaptiveNavigation.css\";\n"
      },
      {
        "offset": 680,
        "before": "    // replicate breakpoints.up(\"xl\") margin-left dinamico + transizione\n    const xlMargin = miniSidenav ? \"xl:ml-[105px]\" : \"xl:ml-[300px]\";\n",
        "after": "    const offsetClass = `nex-adaptive-content nex-adaptive-offset${miniSidenav ? \" is-compact\" : \"\"}`;\n"
      },
      {
        "offset": 812,
        "before": "            className={`p-3 relative h-full flex flex-col ${xlMargin} ${overflowY === undefined ? \"\" : overflowY ? \"overflow-y-auto\" : \"overflow-y-hidden\"}`}\n",
        "after": "            className={`p-3 relative h-full flex flex-col ${offsetClass} ${overflowY === undefined ? \"\" : overflowY ? \"overflow-y-auto\" : \"overflow-y-hidden\"}`}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/components/userInfo.tsx": {
    "beforeSha256": "69d72397bbb866a520b83ff23c88195bb970577a6b97c53858701647382904c0",
    "afterSha256": "112f8a93c8a308e236f7020b2dbe3219c02add4b341a324b8597b54679240037",
    "edits": [
      {
        "offset": 5985,
        "before": "    return (<div className='flex mr-2 items-center nex-op-hover px-2\n         transition-colors duration-200 cursor-pointer rounded-md'\n",
        "after": "    return (<div className='nex-adaptive-profile nex-op-hover'\n        role=\"button\" tabIndex={0} aria-label=\"Menu profilo\" aria-expanded={status}\n        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } }}\n"
      },
      {
        "offset": 6476,
        "before": "        <StarIcon className='nex-op-accent animate-bounce' />\n",
        "after": "        <StarIcon className='nex-op-accent' />\n"
      }
    ]
  },
  "apps/shell/src/shell/adaptiveShell.css": {
    "beforeSha256": null,
    "afterSha256": "5bdfaab941ab9e43d8c84b27ce443738cdb900c7b1a4940b56117c7853ce5777",
    "edits": []
  },
  "apps/shell/src/shell/ShellLayout.tsx": {
    "beforeSha256": "da9d75007600c5ccfa811a1fa1c6b5e1f952a63c0f0a6fda0e56ba59f7b0f58f",
    "afterSha256": "b361e0b1f9f7aaf6bf0df78c8dad16452774cee75801b19733e75554d8e601b3",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { MutableRefObject, useRef, useState } from \"react\";\n",
        "after": "import React, { MutableRefObject, useRef } from \"react\";\n"
      },
      {
        "offset": 886,
        "before": "",
        "after": "import \"./adaptiveShell.css\";\n"
      },
      {
        "offset": 2567,
        "before": "            dataTooltipContent=\"Notifiche\"\n",
        "after": "            dataTooltipContent={label}\n            aria-label={label}\n"
      },
      {
        "offset": 2748,
        "before": "function ShellHeader({ chromeMode }: { chromeMode: ShellChromeMode }) {\n",
        "after": "function ShellHeader({ chromeMode, label }: { chromeMode: ShellChromeMode; label: string }) {\n"
      },
      {
        "offset": 3152,
        "before": "    const [userMenu, setUserMenu] = useState<boolean>(false);\n",
        "after": ""
      },
      {
        "offset": 3423,
        "before": "        <header className=\"sticky w-full top-0 py-2 z-1 flex justify-between items-center pl-4\n            border-b overflow-hidden min-h-[4rem] \n            nex-workspace-surface nex-workspace-border\"\n        >\n            <div style={{ display: \"flex\", alignItems: \"center\", gap: 12 }}>\n                <img src={darkMode ? nexLogoWhite : nexLogo} alt=\"Nex Logo\" className={` w-full max-w-[100px] select-none`} />\n",
        "after": "        <header className=\"nex-shell-adaptive-header nex-workspace-surface nex-workspace-border\">\n            <div className=\"nex-shell-adaptive-leading\">\n                <img src={darkMode ? nexLogoWhite : nexLogo} alt=\"Nex Logo\" className=\"nex-shell-adaptive-logo\" />\n"
      },
      {
        "offset": 3694,
        "before": "                <StatusPill online={connection.user} label=\"User socket\" />\n                <StatusPill online={connection.chat} label=\"Chat socket\" />\n                <StatusPill online={connection.admin} label=\"Admin socket\" />\n",
        "after": "                <span className=\"nex-shell-adaptive-label\">{label}</span>\n                <div className=\"nex-shell-adaptive-status\" aria-label=\"Stato connessioni\">\n                    <StatusPill online={connection.user} label=\"User\" />\n                    <StatusPill online={connection.chat} label=\"Chat\" />\n                    <StatusPill online={connection.admin} label=\"Admin\" />\n                </div>\n"
      },
      {
        "offset": 4398,
        "before": "            <div style={{ display: \"flex\", gap: 4, alignItems: \"center\" }}>\n",
        "after": "            <div className=\"nex-shell-adaptive-actions\">\n"
      },
      {
        "offset": 5214,
        "before": "                    <span className=\"h-8 mx-4 nex-workspace-divider block w-[1px] rounded-md\" />\n                <UserInfo menuRef={userMenuRef} open={() => setUserMenu(true)} status={userMenu} />\n                {/*<HeaderAction label={`Utente${session?.details?.nome ? ` · ${session.details.nome}` : \"\"}`} onClick={() => toggleGlobalPanel(\"profile\", { source: \"shell-header\" })} />*/}\n",
        "after": "                    <span className=\"nex-shell-adaptive-divider nex-workspace-divider\" aria-hidden=\"true\" />\n                <UserInfo menuRef={userMenuRef} open={() => toggleGlobalPanel(\"profile\", { source: \"shell-header\" })} status={false} />\n"
      },
      {
        "offset": 5798,
        "before": "    // const showHeader = chromeMode !== \"hidden\";\n",
        "after": ""
      },
      {
        "offset": 5799,
        "before": "    if (chromeMode === \"hidden\") {\n        return (\n            <main className=\"nex-workspace-canvas\" style={{ position: \"relative\", width: \"100%\", height: \"100%\" }}>\n                {children}\n            </main>\n        );\n    }\n\n",
        "after": "    // Keep the content host in the same React position while chrome ownership changes.\n"
      },
      {
        "offset": 5900,
        "before": "        <div style={{ width: \"100%\", height: \"100%\" }}>\n",
        "after": "        <div className={`nex-shell-adaptive-frame${showSidebar ? \" is-full\" : \"\"}${chromeMode === \"hidden\" ? \" is-hidden\" : \"\"}`}>\n"
      },
      {
        "offset": 6060,
        "before": "                <aside className=\"nex-workspace-surface nex-workspace-border border-r\" style={{ padding: 16, display: \"flex\", flexDirection: \"column\", gap: 12 }}>\n                    <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>NEX Shell</div>\n",
        "after": "                <aside className=\"nex-shell-adaptive-sidebar nex-workspace-surface nex-workspace-border\">\n                    <div className=\"nex-shell-adaptive-sidebar-title\">NEX Shell</div>\n"
      },
      {
        "offset": 6473,
        "before": "\n            <ShellHeader chromeMode={chromeMode} />\n            <main className=\"nex-workspace-canvas\" style={{ minWidth: 0, minHeight: 0 }}>\n",
        "after": "            {chromeMode !== \"hidden\" ? <ShellHeader chromeMode={chromeMode} label={activeMicrofrontend?.label ?? \"Workspace\"} /> : null}\n            <main className=\"nex-shell-adaptive-content nex-workspace-canvas\">\n"
      },
      {
        "offset": 6736,
        "before": "\n",
        "after": ""
      }
    ]
  },
  "apps/shell/src/panels/components/userInfo.tsx": {
    "beforeSha256": "58b0ecf6ef3163047c3fd57b2b0583b75a5ede85995ac4d2e25fc4670f7ccd89",
    "afterSha256": "673d4ac83a340218333668b4e1d8579f77f7d52d475377c65f7a8b76596179fb",
    "edits": [
      {
        "offset": 4501,
        "before": "    return (<div className='flex mr-2 items-center nex-workspace-nav px-2\n        transition-colors duration-200 cursor-pointer rounded-md'\n",
        "after": "    return (<div className='nex-shell-adaptive-profile nex-workspace-nav'\n        role=\"button\" tabIndex={0} aria-label=\"Profilo utente\"\n        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } }}\n"
      },
      {
        "offset": 4973,
        "before": "        <StarIcon className='nex-workspace-notification-evolution-text animate-bounce' />\n",
        "after": "        <StarIcon className='nex-workspace-notification-evolution-text' />\n"
      }
    ]
  }
};
function undoAdaptive(f,source) {
 source=require("./fido-gn061c-historical.cjs").undoFidoGN061C(f,source);
 const c=contracts[f];
 const input=c?require('./functional-motion-contract.cjs').undoFunctionalMotion(f,require('./navigation-refinement-contract.cjs').undoNavigationRefinement(f,source,false),false):source;
 const body=undoLightPassage(f,undoCommandCenter(f,input));
 if(!c) return body;
 assert.equal(hash(body),c.afterSha256,`${f}: P03 candidate drift`);
 if(c.beforeSha256===null) return null;
 let result=body;
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(result.slice(e.offset,e.offset+e.after.length),e.after,`${f}: P03 edit mismatch`);
  result=result.slice(0,e.offset)+e.before+result.slice(e.offset+e.after.length);
 }
 assert.equal(hash(result),c.beforeSha256,`${f}: P03 preimage drift`);return result;
}
module.exports={contracts,undoAdaptive};
