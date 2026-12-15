import React, { memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { UserContext } from '../../context/UserContext';
import { useMaterialUIController, setSidebarOpen, setMiniSidenav } from 'context/index';
import PermissionMoudle from '../../classes/permission';
import type { UserState } from 'types/UserContext';
import { Tooltip } from 'react-tooltip';
import SidebarContainer from './SidebarContainer';
import SidebarItem from './SidebarItem';
import SidebarGroup from './SidebarGroup';
import { SideNavHeader } from './header/header';
import { SideNavFooter } from './footer/footer';
import { UserMultiRoles } from './footer/multiRole';
import { useResponsiveSidebar } from './useResponsiveSidebar';
import { activeTrail, authorizedFavorites, childrenOf, decodeFavorites, favoriteOptions, favoriteScope, filterNavigation, kindOf, routeId, navigationModeScope, decodeNavigationMode, encodeNavigationMode } from './navigationModel';
import { useNavigationPassage } from './useNavigationPassage';
import { FDInput } from "@nex/fd-ui";
import { requestCommandCenter } from "@nex/shared-platform";
import { ModuleFilterIcon, NavigationAIEntry, NavigationCommandButton } from "./NavigationActions";
import './adaptiveNavigation.css';
const Permission = new PermissionMoudle();
type SidenavProps = { brandName: string; routes: RouteElement[]; runtimeManaged?: boolean; navigationLoading?: boolean; navigationError?: string | null; [key: string]: any };
function NavigationContent({ routes, compact, scope, loading, error, onNavigate, onCommand }: { routes: RouteElement[]; compact: boolean; scope: string | null; loading: boolean; error: string | null; onNavigate: () => void; onCommand: () => void }) {
    const location = useLocation();
    const [query, setQuery] = useState('');
    const [favorites, setFavorites] = useState<string[]>(() => { try { return scope ? decodeFavorites(localStorage.getItem(scope)) : []; } catch { return []; } });
    const current = activeTrail(routes, location.pathname);
    const selectedId = current.length ? routeId(current[current.length - 1]) : null;
    const passage = useNavigationPassage(selectedId);
    const filtered = filterNavigation(routes, compact ? '' : query);
    const options = favoriteOptions(routes);
    const toggle = (node: RouteElement) => {
        const id = routeId(node);
        if (!options.some(option => routeId(option) === id)) return;
        const next = favorites.includes(id) ? favorites.filter(v => v !== id) : [...favorites, id].slice(-100);
        setFavorites(next);
        try { if (scope) localStorage.setItem(scope, JSON.stringify(next)); } catch { /* storage unavailable: keep current session */ }
    };
    const renderRoutes = (nodes: RouteElement[], rail: boolean, pinned = false): React.ReactNode => nodes.map(node => {
        const key = routeId(node);
        switch (kindOf(node)) {
            case 'title': return rail ? null : <div key={key} className="nex-adaptive-section-label">{node.title}</div>;
            case 'divider': return <hr key={key} className="nex-adaptive-divider"/>;
            case 'nested': return <SidebarGroup key={key} locationKey={location.pathname} label={node.name} icon={node.icon} compact={rail} active={current.some(v => routeId(v) === key)} forceOpen={!!query.trim() && !compact} passageKey={!pinned && rail && current.length > 1 && routeId(current[0]) === key ? passage : undefined}>{renderRoutes(filterNavigation(childrenOf(node), ''), false, pinned || rail)}</SidebarGroup>;
            case 'visible': return <SidebarItem key={key} node={node} compact={rail} active={current.length > 0 && routeId(current[current.length-1]) === key} passageKey={!pinned && selectedId === key ? passage : undefined} favorite={favorites.includes(key)} onFavorite={scope && options.some(v => routeId(v) === key) ? () => toggle(node) : undefined} onNavigate={onNavigate}/>;
            default: return null;
        }
    });
    const pinned = authorizedFavorites(routes, favorites);
    return <>
        <div className={`nex-navigation-tools${compact ? ' is-compact' : ''}`}>
            {compact ? <NavigationCommandButton onRequest={onCommand}/> : <>
                <label htmlFor="nex-nav-filter">Moduli</label>
                <div className="nex-navigation-search-row">
                    <FDInput id="nex-nav-filter" type="search" variant="filled" fullWidth leftIcon={<ModuleFilterIcon/>} containerClassName="nex-navigation-filter-field" className="nex-navigation-filter-input" placeholder="Filtra moduli…" value={query} onChange={event => setQuery(event.target.value)} disabled={loading || !!error}/>
                    <NavigationCommandButton onRequest={onCommand}/>
                </div>
            </>}
            <NavigationAIEntry compact={compact} onBeforeOpen={onNavigate}/>
        </div>
        <div className="nex-adaptive-scroll">
            {loading ? <div role="status" className="nex-adaptive-message">Caricamento navigazione…</div> : error ? <div role="alert" className="nex-adaptive-message">Navigazione non disponibile{!compact && <small>{error}</small>}</div> : <>
                {scope && (compact || (pinned.length > 0 && !query.trim())) && (compact ? <SidebarGroup label="Preferiti" icon="star_outline" compact active={false} locationKey={location.pathname}>{pinned.length ? renderRoutes(pinned, false, true) : <div className="nex-adaptive-message">Nessun preferito</div>}</SidebarGroup> : <><div className="nex-adaptive-section-label">Preferiti</div>{pinned.length ? renderRoutes(pinned, false, true) : <div className="nex-adaptive-message">Nessun preferito</div>}<hr className="nex-adaptive-divider"/></>)}
                {renderRoutes(filtered, compact)}
                {!compact && query.trim() && !filtered.length && <div className="nex-adaptive-message">Nessun modulo corrispondente</div>}
            </>}
        </div>
    </>;
}
function Sidenav({ routes, runtimeManaged = true, navigationLoading = false, navigationError = null }: SidenavProps) {
    const [userContext] = useContext(UserContext) as [UserState | null, React.Dispatch<React.SetStateAction<UserState | null>>];
    const [controller, dispatch] = useMaterialUIController();
    const { miniSidenav, sidebarOpen } = controller;
    const { isMobile } = useResponsiveSidebar();
    const location = useLocation();
    const compact = !isMobile && miniSidenav;
    const pendingCommand = useRef(false);
    const commandFrame = useRef<number | null>(null);
    const cancelCommand = () => {
        pendingCommand.current = false;
        if (commandFrame.current !== null) cancelAnimationFrame(commandFrame.current);
        commandFrame.current = null;
    };
    useLayoutEffect(() => () => {
        pendingCommand.current = false;
        if (commandFrame.current !== null) cancelAnimationFrame(commandFrame.current);
        commandFrame.current = null;
    }, [location.pathname, isMobile, userContext?.details, userContext?.token]);
    const close = () => setSidebarOpen(dispatch, false);
    const openCommand = () => {
        if (!isMobile) { requestCommandCenter(); return; }
        if (!sidebarOpen) return;
        pendingCommand.current = true;
        close();
    };
    const onDrawerExited = () => {
        if (!pendingCommand.current) return;
        pendingCommand.current = false;
        commandFrame.current = requestAnimationFrame(() => {
            commandFrame.current = null;
            requestCommandCenter();
        });
    };
    useEffect(() => { setSidebarOpen(dispatch, false); }, [location.pathname, isMobile, dispatch]);
    // Fail closed; do not make favorites, filtering or breadcrumb an authorization authority.
    const filteredRoutes = useMemo(() => {
        const details = userContext?.details;
        if (!details || navigationLoading || navigationError) return [];
        if (runtimeManaged) return routes;
        const result = Permission.RouteToShow(details.ruolo, routes, details.username, details.permissions);
        return Array.isArray(result?.Data) ? result.Data as RouteElement[] : [];
    }, [userContext?.details, routes, runtimeManaged, navigationLoading, navigationError]);
    const details = userContext?.details;
    const scope = runtimeManaged ? favoriteScope(details?.authz?.tenant, details?._id ?? details?.id, details?.authz?.activeGroupId) : null;
    const modeScope = navigationModeScope(scope);
    // Restore before paint for the authenticated identity; resize never writes this preference.
    useLayoutEffect(() => {
        if (!modeScope) return;
        let saved = false;
        try { saved = decodeNavigationMode(localStorage.getItem(modeScope)); } catch { /* blocked storage: expanded default */ }
        setMiniSidenav(dispatch, saved);
    }, [modeScope, dispatch]);
    const toggleNavigation = () => {
        if (isMobile) { close(); return; }
        const next = !miniSidenav;
        setMiniSidenav(dispatch, next);
        try { if (modeScope) localStorage.setItem(modeScope, encodeNavigationMode(next)); } catch { /* in-memory preference survives resize */ }
    };
    return <>
        <SidebarContainer isMobile={isMobile} open={sidebarOpen} compact={compact} onClose={() => { cancelCommand(); close(); }} onExited={onDrawerExited}>
            <SideNavHeader compact={compact} isMobile={isMobile} onToggle={toggleNavigation}/>
            <UserMultiRoles compact={compact}/>
            <NavigationContent key={scope ?? 'unscoped'} routes={filteredRoutes} compact={compact} scope={scope} loading={navigationLoading} error={navigationError} onNavigate={() => { cancelCommand(); if (isMobile) close(); }} onCommand={openCommand}/>
            <SideNavFooter compact={compact}/>
        </SidebarContainer>
        <Tooltip id="general-sidenav-tooltip" place="bottom" style={{ maxWidth: '15vw', minWidth: 150, fontSize: '0.87rem', textAlign: 'center', zIndex: 9999 }}/>
    </>;
}
export default memo(Sidenav);
