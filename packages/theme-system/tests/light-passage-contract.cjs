// P03.5 refinement: preserve exact P03 postimages before historical reversals.
const assert=require('node:assert/strict'), crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const contracts = {
  "apps/nex-legacy/src/examples/Sidenav/Sidebar.tsx": {
    "beforeSha256": "5c629c1d2681e7b22ad9e2763c0a486fde0b265e3bfed76399ffb807496c2a62",
    "afterSha256": "2725dd8d889d02231f2597bdffd880d516c6958d078ee87d2bf716c8a4c59ae6",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { memo, useContext, useEffect, useMemo, useState } from 'react';\n",
        "after": "import React, { memo, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';\n"
      },
      {
        "offset": 789,
        "before": "import { activeTrail, authorizedFavorites, childrenOf, decodeFavorites, favoriteOptions, favoriteScope, filterNavigation, kindOf, routeId } from './navigationModel';\n",
        "after": "import { activeTrail, authorizedFavorites, childrenOf, decodeFavorites, favoriteOptions, favoriteScope, filterNavigation, kindOf, routeId, navigationModeScope, decodeNavigationMode, encodeNavigationMode } from './navigationModel';\nimport { useNavigationPassage } from './useNavigationPassage';\n"
      },
      {
        "offset": 1857,
        "before": "",
        "after": "    const selectedId = current.length ? routeId(current[current.length - 1]) : null;\n    const passage = useNavigationPassage(selectedId);\n"
      },
      {
        "offset": 2541,
        "before": "    const renderRoutes = (nodes: RouteElement[], rail: boolean): React.ReactNode => nodes.map(node => {\n",
        "after": "    const renderRoutes = (nodes: RouteElement[], rail: boolean, pinned = false): React.ReactNode => nodes.map(node => {\n"
      },
      {
        "offset": 2934,
        "before": "            case 'nested': return <SidebarGroup key={key} locationKey={location.pathname} label={node.name} icon={node.icon} compact={rail} active={current.some(v => routeId(v) === key)} forceOpen={!!query.trim() && !compact}>{renderRoutes(filterNavigation(childrenOf(node), ''), false)}</SidebarGroup>;\n            case 'visible': return <SidebarItem key={key} node={node} compact={rail} active={current.length > 0 && routeId(current[current.length-1]) === key} favorite={favorites.includes(key)} onFavorite={scope && options.some(v => routeId(v) === key) ? () => toggle(node) : undefined} onNavigate={onNavigate}/>;\n",
        "after": "            case 'nested': return <SidebarGroup key={key} locationKey={location.pathname} label={node.name} icon={node.icon} compact={rail} active={current.some(v => routeId(v) === key)} forceOpen={!!query.trim() && !compact} passageKey={!pinned && rail && current.length > 1 && routeId(current[0]) === key ? passage : undefined}>{renderRoutes(filterNavigation(childrenOf(node), ''), false, pinned || rail)}</SidebarGroup>;\n            case 'visible': return <SidebarItem key={key} node={node} compact={rail} active={current.length > 0 && routeId(current[current.length-1]) === key} passageKey={!pinned && selectedId === key ? passage : undefined} favorite={favorites.includes(key)} onFavorite={scope && options.some(v => routeId(v) === key) ? () => toggle(node) : undefined} onNavigate={onNavigate}/>;\n"
      },
      {
        "offset": 4426,
        "before": "                {scope && (compact || !query.trim()) && (compact ? <SidebarGroup label=\"Preferiti\" icon=\"star_outline\" compact active={false} locationKey={location.pathname}>{pinned.length ? renderRoutes(pinned, false) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}</SidebarGroup> : <><div className=\"nex-adaptive-section-label\">Preferiti</div>{pinned.length ? renderRoutes(pinned, false) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}<hr className=\"nex-adaptive-divider\"/></>)}\n",
        "after": "                {scope && (compact || (pinned.length > 0 && !query.trim())) && (compact ? <SidebarGroup label=\"Preferiti\" icon=\"star_outline\" compact active={false} locationKey={location.pathname}>{pinned.length ? renderRoutes(pinned, false, true) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}</SidebarGroup> : <><div className=\"nex-adaptive-section-label\">Preferiti</div>{pinned.length ? renderRoutes(pinned, false, true) : <div className=\"nex-adaptive-message\">Nessun preferito</div>}<hr className=\"nex-adaptive-divider\"/></>)}\n"
      },
      {
        "offset": 6622,
        "before": "",
        "after": "    const modeScope = navigationModeScope(scope);\n    // Restore before paint for the authenticated identity; resize never writes this preference.\n    useLayoutEffect(() => {\n        if (!modeScope) return;\n        let saved = false;\n        try { saved = decodeNavigationMode(localStorage.getItem(modeScope)); } catch { /* blocked storage: expanded default */ }\n        setMiniSidenav(dispatch, saved);\n    }, [modeScope, dispatch]);\n    const toggleNavigation = () => {\n        if (isMobile) { close(); return; }\n        const next = !miniSidenav;\n        setMiniSidenav(dispatch, next);\n        try { if (modeScope) localStorage.setItem(modeScope, encodeNavigationMode(next)); } catch { /* in-memory preference survives resize */ }\n    };\n"
      },
      {
        "offset": 7478,
        "before": "            <SideNavHeader compact={compact} isMobile={isMobile} onToggle={() => isMobile ? close() : setMiniSidenav(dispatch, !miniSidenav)}/>\n",
        "after": "            <SideNavHeader compact={compact} isMobile={isMobile} onToggle={toggleNavigation}/>\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarItem.tsx": {
    "beforeSha256": "3244896cb4bdbda7f25607fb6c6562241fe5812db5fab9af0eceff245e25c727",
    "afterSha256": "94954f9b55549baa6f2682f70f9e1d50d06683000ddca4c39fca398c1fb3043b",
    "edits": [
      {
        "offset": 550,
        "before": "export default function SidebarItem({ node, active, compact, favorite, onFavorite, onNavigate }: {node: RouteElement; active: boolean; compact: boolean; favorite?: boolean; onFavorite?: () => void; onNavigate: () => void}) {\n    const content = <><NavigationIcon icon={node.icon}/><span className=\"nex-adaptive-label\">{node.name}</span>{node.isNew && <span className=\"nex-adaptive-new\" title=\"Novità\"><NewIcon size={20}/></span>}</>;\n",
        "after": "export default function SidebarItem({ node, active, compact, favorite, passageKey, onFavorite, onNavigate }: {node: RouteElement; active: boolean; compact: boolean; favorite?: boolean; passageKey?: string; onFavorite?: () => void; onNavigate: () => void}) {\n    const content = <><NavigationIcon icon={node.icon}/><span className=\"nex-adaptive-label\">{node.name}</span>{node.isNew && <span className=\"nex-adaptive-new\" title=\"Novità\"><NewIcon size={20}/></span>}{active && passageKey && <span key={passageKey} className=\"nex-adaptive-passage\" aria-hidden=\"true\"/>}</>;\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarGroup.tsx": {
    "beforeSha256": "1d3db792326cf2ab98117c713157a7854cd64296b6cfd4bc600ab4cef1d5b350",
    "afterSha256": "ddd0404297f5a19a675d7da56471379921bfb168f693245b8be49f4cee023943",
    "edits": [
      {
        "offset": 0,
        "before": "import React, { useEffect, useState } from 'react';\n",
        "after": "import React, { useEffect, useId, useState } from 'react';\nimport Collapse from '@mui/material/Collapse';\n"
      },
      {
        "offset": 256,
        "before": "export default function SidebarGroup({ label, icon, compact, active, forceOpen, locationKey, children }: { label: string; icon?: React.ReactNode | string; compact: boolean; active: boolean; forceOpen?: boolean; locationKey?: string; children: React.ReactNode }) {\n",
        "after": "export default function SidebarGroup({ label, icon, compact, active, forceOpen, locationKey, passageKey, children }: { label: string; icon?: React.ReactNode | string; compact: boolean; active: boolean; forceOpen?: boolean; locationKey?: string; passageKey?: string; children: React.ReactNode }) {\n"
      },
      {
        "offset": 629,
        "before": "",
        "after": "    const childrenId = useId();\n"
      },
      {
        "offset": 789,
        "before": "    useEffect(() => { if (active) setExpanded(true); }, [active]);\n",
        "after": "    useEffect(() => { if (active) setExpanded(true); }, [active, locationKey]);\n"
      },
      {
        "offset": 1047,
        "before": "        <button type=\"button\" className={`nex-adaptive-link nex-adaptive-group-trigger${active ? ' is-active' : ''}`} title={label} aria-label={label} aria-expanded={open} aria-haspopup={compact ? 'dialog' : undefined} onClick={event => compact ? setAnchor(anchor ? null : event.currentTarget) : setExpanded(v => !v)}>\n            <NavigationIcon icon={icon}/><span className=\"nex-adaptive-label\">{label}</span><span className=\"nex-adaptive-caret\" aria-hidden=\"true\">{open && !compact ? '⌄' : '›'}</span>\n",
        "after": "        <button type=\"button\" className={`nex-adaptive-link nex-adaptive-group-trigger${active ? ' is-active' : ''}`} title={label} aria-label={label} aria-expanded={open} aria-controls={!compact && open ? childrenId : undefined} aria-haspopup={compact ? 'dialog' : undefined} onClick={event => compact ? setAnchor(anchor ? null : event.currentTarget) : setExpanded(v => !v)}>\n            <NavigationIcon icon={icon}/><span className=\"nex-adaptive-label\">{label}</span><span className={`nex-adaptive-caret${open && !compact ? ' is-expanded' : ''}`} aria-hidden=\"true\">›</span>{active && compact && passageKey && <span key={passageKey} className=\"nex-adaptive-passage\" aria-hidden=\"true\"/>}\n"
      },
      {
        "offset": 2296,
        "before": "        </Popover> : open && <div className=\"nex-adaptive-children\">{children}</div>}\n",
        "after": "        </Popover> : <Collapse in={open} timeout={reduceMotion ? 0 : { enter: 240, exit: 200 }} easing={{ enter: \"cubic-bezier(.2,.8,.2,1)\", exit: \"ease-in-out\" }} mountOnEnter unmountOnExit>\n            <div id={childrenId} className=\"nex-adaptive-children\" aria-hidden={!open || undefined} {...(!open ? { inert: \"\" } : {})}>{children}</div>\n        </Collapse>}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/useNavigationPassage.ts": {
    "beforeSha256": null,
    "afterSha256": "a9473db2d18f6ca2ea6daeaf655bb3a692e946fb13cde7dca1363ea735f22173",
    "edits": []
  },
  "apps/nex-legacy/src/examples/Sidenav/navigationModel.ts": {
    "beforeSha256": "a462dabc4ad9faa7b3918d6db430a6742dc08f436b2b1f199557ce1cde07ebc6",
    "afterSha256": "0b989528a88026a6d5e294f624340fb7b54939ff7705ca4b75bffe9f4cd96dd6",
    "edits": [
      {
        "offset": 3650,
        "before": "",
        "after": "\n// Presentation preference only. Never read or write authorization or theme storage.\nexport const navigationModeScope = (scope: string | null): string | null =>\n    scope?.startsWith('nex.adaptive.favorites.v1:') ? 'nex.adaptive.mode.v1:' + scope.slice('nex.adaptive.favorites.v1:'.length) : null;\nexport const decodeNavigationMode = (raw: string | null): boolean => raw === 'compact';\nexport const encodeNavigationMode = (compact: boolean): 'compact' | 'expanded' => compact ? 'compact' : 'expanded';\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/adaptiveNavigation.css": {
    "beforeSha256": "f7f7d88a9603825fb751fb37ec15925ba1696efb5995ae73451564b557963878",
    "afterSha256": "8c3ec313c8a0b067a5f7865ae19d1a0189c290e452cf84b1857c820faa43f9a7",
    "edits": [
      {
        "offset": 152,
        "before": ".nex-adaptive-sidebar { --nex-navigation-width: var(--nex-navigation-expanded); position: fixed; inset: 0 auto 0 0; width: var(--nex-navigation-width); display: flex; flex-direction: column; min-height: 0; box-sizing: border-box; z-index: 10; padding: 10px 8px; background: var(--nex-color-surface); color: var(--nex-color-text-primary); border-right: 1px solid var(--nex-color-border); }\n",
        "after": ".nex-adaptive-sidebar { --nex-navigation-width: var(--nex-navigation-expanded); position: fixed; inset: 0 auto 0 0; width: var(--nex-navigation-width); display: flex; flex-direction: column; min-height: 0; box-sizing: border-box; z-index: 10; padding: 10px 8px; overflow: hidden; background: var(--nex-color-surface); color: var(--nex-color-text-primary); border-right: 1px solid var(--nex-color-border); }\n"
      },
      {
        "offset": 3073,
        "before": ".nex-adaptive-link { display: flex; align-items: center; gap: 9px; width: 100%; min-width: 0; min-height: 38px; text-align: left; padding: 7px 8px; margin-block: 1px; border: 0; border-radius: 8px; text-decoration: none; font: inherit; font-size: 13px; background: transparent; color: var(--nex-color-text-secondary); cursor: pointer; }\n.nex-adaptive-link:hover, .nex-adaptive-star:hover { background: var(--nex-color-surface-subtle); color: var(--nex-color-text-primary); }\n",
        "after": ".nex-adaptive-link { position: relative; overflow: hidden; display: flex; align-items: center; gap: 9px; width: 100%; min-width: 0; min-height: 38px; text-align: left; padding: 7px 8px; margin-block: 1px; border: 0; border-radius: 8px; text-decoration: none; font: inherit; font-size: 13px; background: transparent; color: var(--nex-color-text-secondary); cursor: pointer; }\n.nex-adaptive-link:hover, .nex-adaptive-star:hover { background: var(--nex-color-hover); color: var(--nex-color-text-primary); }\n"
      },
      {
        "offset": 4339,
        "before": ".nex-adaptive-caret { flex: none; font-size: 16px; }\n",
        "after": ".nex-adaptive-caret { flex: none; font-size: 16px; display: inline-block; transform: rotate(0deg); }\n.nex-adaptive-caret.is-expanded { transform: rotate(90deg); }\n"
      },
      {
        "offset": 8834,
        "before": "",
        "after": "\n/* P03 Light Passage: only interactive states move, using the existing canonical theme. */\n.nex-adaptive-sidebar, .nex-adaptive-offset, .nex-adaptive-flyout {\n    --nex-navigation-motion-fast: 160ms;\n    --nex-navigation-motion-spatial: 260ms;\n    --nex-navigation-motion-ease: cubic-bezier(.2,.8,.2,1);\n}\n.nex-adaptive-link, .nex-adaptive-star {\n    transition: background-color var(--nex-navigation-motion-fast) ease-out, color var(--nex-navigation-motion-fast) ease-out, opacity var(--nex-navigation-motion-fast) ease-out;\n}\n.nex-adaptive-caret { transition: transform var(--nex-navigation-motion-fast) var(--nex-navigation-motion-ease); }\n.nex-adaptive-children { padding-bottom: 2px; }\n/* Ancestor remains identifiable; only the selected destination owns the strong marker. */\n.nex-adaptive-sidebar:not(.is-compact) .nex-adaptive-group-trigger.is-active[aria-expanded=true],\n.nex-adaptive-flyout .nex-adaptive-group-trigger.is-active[aria-expanded=true] {\n    background: transparent; box-shadow: none; color: var(--nex-color-accent-ink);\n}\n.nex-adaptive-sidebar:not(.is-compact) .nex-adaptive-group-trigger.is-active[aria-expanded=true]:hover,\n.nex-adaptive-flyout .nex-adaptive-group-trigger.is-active[aria-expanded=true]:hover { background: var(--nex-color-accent-soft); }\n/* Decorative, clipped under the label: no text overlay, no pointer interception. */\n.nex-adaptive-passage {\n    position: absolute; pointer-events: none; inset: auto auto 1px 3px;\n    height: 2px; width: 65%; border-radius: 2px; opacity: 0;\n    background: var(--nex-gradient-signature);\n    animation: nex-navigation-light-passage 600ms var(--nex-navigation-motion-ease) both;\n}\n@keyframes nex-navigation-light-passage {\n    0% { transform: translateX(-110%); opacity: 0; }\n    24% { opacity: 1; }\n    76% { opacity: .85; }\n    100% { transform: translateX(160%); opacity: 0; }\n}\n.nex-adaptive-team-text.is-changing { animation: nex-navigation-team-arrival 220ms var(--nex-navigation-motion-ease) both; }\n@keyframes nex-navigation-team-arrival { from { opacity: .35; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }\n/* Hide visual clutter only on fine-pointer devices; controls remain keyboard/touch accessible. */\n@media (hover: hover) and (pointer: fine) {\n    .nex-adaptive-row .nex-adaptive-star[aria-pressed=false] { opacity: 0; }\n    .nex-adaptive-row:hover .nex-adaptive-star, .nex-adaptive-row:focus-within .nex-adaptive-star, .nex-adaptive-link.is-active + .nex-adaptive-star { opacity: 1; }\n}\n/* Identical interpolation of width, offset and topbar padding. No animation on the mobile drawer geometry. */\n@media (min-width: 1280px) {\n    .nex-adaptive-sidebar { transition: width var(--nex-navigation-motion-spatial) var(--nex-navigation-motion-ease), padding var(--nex-navigation-motion-spatial) var(--nex-navigation-motion-ease); }\n    .nex-adaptive-content.nex-adaptive-offset { transition: margin-left var(--nex-navigation-motion-spatial) var(--nex-navigation-motion-ease); }\n    .nex-adaptive-topbar.nex-adaptive-offset { transition: padding-left var(--nex-navigation-motion-spatial) var(--nex-navigation-motion-ease); }\n}\n@media (prefers-reduced-motion: reduce) {\n    .nex-adaptive-sidebar, .nex-adaptive-sidebar *, .nex-adaptive-flyout *, .nex-adaptive-content.nex-adaptive-offset, .nex-adaptive-topbar.nex-adaptive-offset { animation: none !important; transition: none !important; }\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/footer/multiRole/index.tsx": {
    "beforeSha256": "232dde2fbea0d02b9411c09bc3c92deb718284673c9064aa681a848b43b27123",
    "afterSha256": "37653247b8b2624996f097e6d9905fd636559fcaf3e1c58cb312e839bab4f696",
    "edits": [
      {
        "offset": 27,
        "before": "",
        "after": "import { useNavigationPassage } from '../../useNavigationPassage';\n"
      },
      {
        "offset": 913,
        "before": "",
        "after": "    const passage = useNavigationPassage(typeof activeGroupId === 'string' && activeGroup ? activeGroupId : null);\n"
      },
      {
        "offset": 1213,
        "before": "        {!compact && <span className=\"nex-adaptive-team-text\"><small>Team operativo</small><strong>{label}</strong></span>}\n",
        "after": "        {!compact && <span key={passage ?? 'team'} className={`nex-adaptive-team-text${passage ? ' is-changing' : ''}`}><small>Team operativo</small><strong>{label}</strong></span>}\n"
      }
    ]
  }
};
function undoLightPassage(f,source) {
 const c=contracts[f];
 if(!c) return source.replace(/\r\n/g,'\n');
 const body=require('./functional-motion-contract.cjs').undoFunctionalMotion(f,require('./navigation-refinement-contract.cjs').undoNavigationRefinement(f,source,false),false);
 assert.equal(hash(body),c.afterSha256,`${f}: Light Passage candidate drift`);
 if(c.beforeSha256===null) return null;
 let result=body;
 for(const e of [...c.edits].sort((a,b)=>b.offset-a.offset)){
  assert.equal(result.slice(e.offset,e.offset+e.after.length),e.after,`${f}: Light Passage edit mismatch`);
  result=result.slice(0,e.offset)+e.before+result.slice(e.offset+e.after.length);
 }
 assert.equal(hash(result),c.beforeSha256,`${f}: P03 postimage drift`);return result;
}
module.exports={contracts,undoLightPassage};
