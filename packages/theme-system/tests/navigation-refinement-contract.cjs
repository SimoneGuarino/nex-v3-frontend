const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
// Exact, approved P08.0 source deltas. Historical contracts are replayed on verified preimages.
const contracts = {
  "apps/nex-legacy/src/examples/Sidenav/Sidebar.tsx": {
    "before": "2725dd8d889d02231f2597bdffd880d516c6958d078ee87d2bf716c8a4c59ae6",
    "after": "ab3f50494471992cb4795d3acd2eeef26bcbe29c3306a30e4e6be89f8dee0235",
    "edits": [
      {
        "at": 0,
        "old": "import React, { memo, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';\n",
        "new": "import React, { memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';\n"
      },
      {
        "at": 16,
        "old": "",
        "new": "import { FDInput } from \"@nex/fd-ui\";\nimport { requestCommandCenter } from \"@nex/shared-platform\";\nimport { ModuleFilterIcon, NavigationAIEntry, NavigationCommandButton } from \"./NavigationActions\";\n"
      },
      {
        "at": 22,
        "old": "function NavigationContent({ routes, compact, scope, loading, error, onNavigate }: { routes: RouteElement[]; compact: boolean; scope: string | null; loading: boolean; error: string | null; onNavigate: () => void }) {\n",
        "new": "function NavigationContent({ routes, compact, scope, loading, error, onNavigate, onCommand }: { routes: RouteElement[]; compact: boolean; scope: string | null; loading: boolean; error: string | null; onNavigate: () => void; onCommand: () => void }) {\n"
      },
      {
        "at": 50,
        "old": "        {!compact && <div className=\"nex-adaptive-filter\"><label htmlFor=\"nex-nav-filter\">Moduli</label><input id=\"nex-nav-filter\" type=\"search\" placeholder=\"Filtra moduli…\" value={query} onChange={event => setQuery(event.target.value)} disabled={loading || !!error}/></div>}\n",
        "new": "        <div className={`nex-navigation-tools${compact ? ' is-compact' : ''}`}>\n            {compact ? <NavigationCommandButton onRequest={onCommand}/> : <>\n                <label htmlFor=\"nex-nav-filter\">Moduli</label>\n                <div className=\"nex-navigation-search-row\">\n                    <FDInput id=\"nex-nav-filter\" type=\"search\" variant=\"filled\" fullWidth leftIcon={<ModuleFilterIcon/>} containerClassName=\"nex-navigation-filter-field\" className=\"nex-navigation-filter-input\" placeholder=\"Filtra moduli…\" value={query} onChange={event => setQuery(event.target.value)} disabled={loading || !!error}/>\n                    <NavigationCommandButton onRequest={onCommand}/>\n                </div>\n            </>}\n            <NavigationAIEntry compact={compact} onBeforeOpen={onNavigate}/>\n        </div>\n"
      },
      {
        "at": 76,
        "old": "",
        "new": "    const pendingCommand = useRef(false);\n    const commandFrame = useRef<number | null>(null);\n    const cancelCommand = () => {\n        pendingCommand.current = false;\n        if (commandFrame.current !== null) cancelAnimationFrame(commandFrame.current);\n        commandFrame.current = null;\n    };\n    useLayoutEffect(() => () => {\n        pendingCommand.current = false;\n        if (commandFrame.current !== null) cancelAnimationFrame(commandFrame.current);\n        commandFrame.current = null;\n    }, [location.pathname, isMobile, userContext?.details, userContext?.token]);\n"
      },
      {
        "at": 89,
        "old": "",
        "new": "    const openCommand = () => {\n        if (!isMobile) { requestCommandCenter(); return; }\n        if (!sidebarOpen) return;\n        pendingCommand.current = true;\n        close();\n    };\n    const onDrawerExited = () => {\n        if (!pendingCommand.current) return;\n        pendingCommand.current = false;\n        commandFrame.current = requestAnimationFrame(() => {\n            commandFrame.current = null;\n            requestCommandCenter();\n        });\n    };\n"
      },
      {
        "at": 129,
        "old": "        <SidebarContainer isMobile={isMobile} open={sidebarOpen} compact={compact} onClose={close}>\n",
        "new": "        <SidebarContainer isMobile={isMobile} open={sidebarOpen} compact={compact} onClose={() => { cancelCommand(); close(); }} onExited={onDrawerExited}>\n"
      },
      {
        "at": 132,
        "old": "            <NavigationContent key={scope ?? 'unscoped'} routes={filteredRoutes} compact={compact} scope={scope} loading={navigationLoading} error={navigationError} onNavigate={() => { if (isMobile) close(); }}/>\n",
        "new": "            <NavigationContent key={scope ?? 'unscoped'} routes={filteredRoutes} compact={compact} scope={scope} loading={navigationLoading} error={navigationError} onNavigate={() => { cancelCommand(); if (isMobile) close(); }} onCommand={openCommand}/>\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/SidebarContainer.tsx": {
    "before": "0dcda8d03c3c2b356d0e8b405e00d140b7044a74e6300bf23be3fc7e342152dc",
    "after": "5c9002dbb8add0c05648178a10679d4de812a0ba6dfa8d12632bfed4e5666d6f",
    "edits": [
      {
        "at": 4,
        "old": "type Props = { isMobile: boolean; open: boolean; compact: boolean; onClose: () => void; children: React.ReactNode; };\nexport default function SidebarContainer({ isMobile, open, compact, onClose, children }: Props) {\n",
        "new": "type Props = { isMobile: boolean; open: boolean; compact: boolean; onClose: () => void; onExited?: () => void; children: React.ReactNode; };\nexport default function SidebarContainer({ isMobile, open, compact, onClose, onExited, children }: Props) {\n"
      },
      {
        "at": 8,
        "old": "    return isMobile ? <Drawer transitionDuration={reduceMotion ? 0 : undefined} open={open} onClose={onClose} anchor=\"left\" PaperProps={{ className: 'nex-adaptive-drawer', role: 'dialog', 'aria-label': 'Navigazione NEX', 'aria-modal': true }}>{body}</Drawer> : body;\n",
        "new": "    return isMobile ? <Drawer transitionDuration={reduceMotion ? 0 : undefined} open={open} onClose={onClose} anchor=\"left\" SlideProps={{ onExited }} PaperProps={{ className: 'nex-adaptive-drawer', role: 'dialog', 'aria-label': 'Navigazione NEX', 'aria-modal': true }}>{body}</Drawer> : body;\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/NavigationActions.tsx": {
    "before": null,
    "after": "3d85134bba6b5fa79e507b55d44423703f1d73e98f1004486cc4a48f910c24b6",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import React, { useContext } from \"react\";\nimport Badge from \"@mui/material/Badge\";\nimport { FDButton, FDIconButton } from \"@nex/fd-ui\";\nimport { AIContext } from \"context/AIContext\";\nimport { useAuthz } from \"authz/useAuthz\";\nimport { CAPS } from \"authz/caps\";\nimport { requestCommandCenter } from \"@nex/shared-platform\";\nimport \"./navigationActions.css\";\n\nexport function ModuleFilterIcon() {\n    return <svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"1.7\" strokeLinecap=\"round\" strokeLinejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 5h16l-6 7v5l-4 2v-7z\"/></svg>;\n}\nfunction CommandGlyph() {\n    return <svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"1.7\" strokeLinecap=\"round\" strokeLinejoin=\"round\" aria-hidden=\"true\"><path d=\"M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z\"/></svg>;\n}\nfunction SignatureGlyph() {\n    return <svg className=\"nex-navigation-ai-glyph\" width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M12 2.5c1.25 5.7 3.8 8.25 9.5 9.5-5.7 1.25-8.25 3.8-9.5 9.5C10.75 15.8 8.2 13.25 2.5 12 8.2 10.75 10.75 8.2 12 2.5Z\" fill=\"currentColor\" fillOpacity=\".12\" stroke=\"currentColor\" strokeWidth=\"1.4\" strokeLinejoin=\"round\"/></svg>;\n}\nexport function NavigationCommandButton({ onRequest = requestCommandCenter }: { onRequest?: () => void }) {\n    return <FDIconButton asMotion={false} type=\"button\" variant=\"text\" icon={<CommandGlyph/>} className=\"nex-navigation-command\" ariaLabel=\"Apri Command Center (Ctrl+K)\" aria-keyshortcuts=\"Control+K Meta+K\" title=\"Command Center · Ctrl+K\" onClick={onRequest}/>;\n}\nexport function NavigationAIEntry({ compact = false, onBeforeOpen }: { compact?: boolean; onBeforeOpen?: () => void }) {\n    const { hasCap } = useAuthz();\n    const { open, setOpen, aiUnreadCount } = useContext(AIContext);\n    if (!hasCap(CAPS.BUYER_ASSISTANT_USE)) return null;\n    return <FDButton asMotion={false} type=\"button\" variant=\"ghost\" color=\"neutral\" className={`nex-navigation-ai-entry${compact ? ' is-icon-only' : ''}`} aria-label={aiUnreadCount ? `NEX AI · ${aiUnreadCount} non letti` : 'NEX AI'} aria-expanded={open} title=\"NEX AI\" onClick={() => { onBeforeOpen?.(); setOpen(!open); }}>\n        <Badge badgeContent={compact ? aiUnreadCount : 0} color=\"error\" max={999} overlap=\"rectangular\"><SignatureGlyph/></Badge>\n        {!compact && <><span className=\"nex-navigation-ai-label\">NEX AI</span><Badge badgeContent={aiUnreadCount} color=\"error\" max={999} overlap=\"rectangular\" className=\"nex-navigation-ai-unread\"/><svg className=\"nex-navigation-ai-arrow\" width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"1.7\" strokeLinecap=\"round\" strokeLinejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17 17 7M7 7h10v10\"/></svg></>}\n    </FDButton>;\n}\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/navigationActions.css": {
    "before": null,
    "after": "f3293e821e57623b64fe9d9914f4a1b9c3c6fc06924c3d760072c1507624dfcb",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "/* Navigation tools are compositional, not another theme. */\n.nex-navigation-tools, .nex-adaptive-actions { --nex-navigation-tool-height: max(38px, var(--nex-fd-control-height)); }\n.nex-navigation-tools { flex: none; display: grid; gap: 8px; padding: 0 5px 10px; min-width: 0; }\n.nex-navigation-tools > label { color: var(--nex-color-text-secondary); font-size: 11px; text-transform: uppercase; font-weight: 600; letter-spacing: .07em; }\n.nex-navigation-search-row { display: grid; grid-template-columns: minmax(0, 1fr) var(--nex-navigation-tool-height); gap: 6px; align-items: center; min-width: 0; }\n.nex-navigation-filter-field { min-width: 0; }\n.nex-navigation-tools .nex-navigation-filter-field input.nex-navigation-filter-input { width: 100%; min-width: 0; box-sizing: border-box; height: var(--nex-navigation-tool-height); border: 1px solid transparent; border-radius: var(--nex-fd-control-radius); padding: 0 8px 0 32px; font-size: 13px; background: var(--nex-color-surface-subtle); color: var(--nex-color-text-primary); box-shadow: none; transition: background-color var(--nex-fd-motion-hover) ease-out, border-color var(--nex-fd-motion-hover) ease-out; }\n.nex-navigation-tools .nex-navigation-filter-field input.nex-navigation-filter-input::placeholder { color: var(--nex-color-text-secondary); }\n.nex-navigation-tools .nex-navigation-filter-field input.nex-navigation-filter-input:focus { outline: 2px solid var(--nex-color-focus-ring); outline-offset: -2px; border-color: transparent; }\n.nex-navigation-filter-field .nex-fd-field-muted { color: var(--nex-color-text-secondary); }\n.nex-navigation-tools button.nex-navigation-command, .nex-adaptive-actions button.nex-navigation-command { box-sizing: border-box; width: var(--nex-navigation-tool-height); min-width: var(--nex-navigation-tool-height); height: var(--nex-navigation-tool-height); padding: 0; border: 1px solid transparent; border-radius: var(--nex-fd-control-radius); box-shadow: none; background: var(--nex-color-surface-subtle); color: var(--nex-color-text-secondary); display: inline-flex; align-items: center; justify-content: center; }\n.nex-navigation-tools button.nex-navigation-command:enabled:hover, .nex-adaptive-actions button.nex-navigation-command:enabled:hover { background: var(--nex-color-accent-soft); color: var(--nex-color-accent-ink); }\n.nex-navigation-tools button.nex-navigation-ai-entry, .nex-adaptive-actions button.nex-navigation-ai-entry { position: relative; display: flex; align-items: center; justify-content: flex-start; gap: 9px; box-sizing: border-box; width: 100%; min-width: 0; height: max(40px, var(--nex-navigation-tool-height)); padding: 0 10px; border: 1px solid transparent; border-radius: 10px; background: linear-gradient(var(--nex-color-surface), var(--nex-color-surface)) padding-box, var(--nex-gradient-signature) border-box; color: var(--nex-color-text-primary); font-size: 13px; font-weight: 600; box-shadow: none; transition: color var(--nex-fd-motion-hover) ease-out, box-shadow var(--nex-fd-motion-hover) ease-out; }\n.nex-navigation-tools button.nex-navigation-ai-entry:enabled:hover, .nex-adaptive-actions button.nex-navigation-ai-entry:enabled:hover, .nex-navigation-tools button.nex-navigation-ai-entry[aria-expanded=true], .nex-adaptive-actions button.nex-navigation-ai-entry[aria-expanded=true] { background: linear-gradient(var(--nex-color-surface-subtle), var(--nex-color-surface-subtle)) padding-box, var(--nex-gradient-signature) border-box; color: var(--nex-color-evolution-ink); }\n.nex-navigation-ai-glyph { flex: none; color: var(--nex-color-evolution-ink); transition: transform var(--nex-fd-motion-hover) var(--nex-fd-motion-ease-navigation); }\n.nex-navigation-ai-entry:hover .nex-navigation-ai-glyph { transform: scale(1.08); }\n.nex-navigation-ai-label { flex: 1; text-align: left; min-width: 0; white-space: nowrap; }\n.nex-navigation-ai-arrow { flex: none; color: var(--nex-color-text-secondary); margin-left: 5px; }\n.nex-navigation-ai-unread { margin-inline: 5px; }\n.nex-navigation-tools button.nex-navigation-command:focus-visible, .nex-navigation-tools button.nex-navigation-ai-entry:focus-visible, .nex-adaptive-actions button.nex-navigation-command:focus-visible, .nex-adaptive-actions button.nex-navigation-ai-entry:focus-visible { outline: 2px solid var(--nex-color-focus-ring); outline-offset: -2px; }\n.nex-navigation-tools.is-compact { padding-inline: 0; justify-items: center; }\n.nex-navigation-tools button.nex-navigation-ai-entry.is-icon-only, .nex-adaptive-actions button.nex-navigation-ai-entry.is-icon-only { width: max(40px, var(--nex-navigation-tool-height)); min-width: max(40px, var(--nex-navigation-tool-height)); padding: 0; justify-content: center; }\n@media (prefers-reduced-motion: reduce) { .nex-navigation-tools *, .nex-adaptive-actions .nex-navigation-ai-entry, .nex-adaptive-actions .nex-navigation-command, .nex-navigation-ai-glyph { transition: none !important; animation: none !important; } .nex-navigation-ai-entry:hover .nex-navigation-ai-glyph { transform: none; } }\n/* FDButton wraps its children in one inline-flex span. Keep alignment within that public renderer. */\n.nex-navigation-tools button.nex-navigation-ai-entry > span, .nex-adaptive-actions button.nex-navigation-ai-entry > span { display: flex; align-items: center; gap: 9px; width: 100%; min-width: 0; }\n.nex-navigation-tools button.nex-navigation-ai-entry.is-icon-only > span, .nex-adaptive-actions button.nex-navigation-ai-entry.is-icon-only > span { justify-content: center; }\n\n.nex-navigation-tools .nex-navigation-filter-field input.nex-navigation-filter-input:disabled { background: var(--nex-color-disabled-bg); color: var(--nex-color-disabled-text); cursor: not-allowed; }\n.nex-navigation-tools .nex-navigation-filter-field input.nex-navigation-filter-input:disabled::placeholder { color: var(--nex-color-disabled-text); }\n@media (pointer: coarse) { .nex-navigation-tools { --nex-navigation-tool-height: max(44px, var(--nex-fd-control-height)); } }\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Navbars/index.tsx": {
    "before": "c75cf8c46da198f641e3df1b8dcd67844b819bce0a24e8b746dc627f1808d5d7",
    "after": "abaaae9096183c056a34881188b49e2d6797ee3710d415c9084afcba4b92b666",
    "edits": [
      {
        "at": 23,
        "old": "import { AiOutlineMessage, AiOutlineUser, AiOutlineSearch } from \"react-icons/ai\";\n",
        "new": "import { AiOutlineMessage, AiOutlineUser } from \"react-icons/ai\";\n"
      },
      {
        "at": 25,
        "old": "import { BsLayoutSidebar, BsStars } from \"react-icons/bs\";\n",
        "new": "import { BsLayoutSidebar } from \"react-icons/bs\";\n"
      },
      {
        "at": 43,
        "old": "import { AIContext } from \"context/AIContext\";\n",
        "new": "import { NavigationAIEntry, NavigationCommandButton } from \"../Sidenav/NavigationActions\";\n"
      },
      {
        "at": 53,
        "old": "import { clearSession, getAnchorRectFromElement, navigateToApp, toggleGlobalPanel, requestCommandCenter } from \"@nex/shared-platform\";\n",
        "new": "import { clearSession, getAnchorRectFromElement, navigateToApp, toggleGlobalPanel } from \"@nex/shared-platform\";\n"
      },
      {
        "at": 64,
        "old": "const CommandSearchIcon = AiOutlineSearch as React.FC<{ size?: number }>;\n",
        "new": ""
      },
      {
        "at": 67,
        "old": "const StarIcon = BsStars as React.FC<{ size?: number; className?: string }>;\n",
        "new": ""
      },
      {
        "at": 190,
        "old": "    const canUseBuyerAssistant = hasCap(CAPS.BUYER_ASSISTANT_USE);\n",
        "new": ""
      },
      {
        "at": 194,
        "old": "    const { open, setOpen, aiUnreadCount } = useContext(AIContext);\n",
        "new": ""
      },
      {
        "at": 485,
        "old": "                    <FDIconButton asMotion={false} variant=\"text\" icon={<CommandSearchIcon size={20} />} ariaLabel=\"Apri Command Center (Ctrl+K)\" aria-keyshortcuts=\"Control+K Meta+K\" title=\"Command Center · Ctrl+K\" onClick={requestCommandCenter} />\n                    {/*---------------AI*/}\n                    {canUseBuyerAssistant && (\n                        <div className=\"nex-adaptive-ai\">\n                            <FDButton\n                                variant=\"ghost\"\n                                className=\"nex-legacy-ai-button nex-adaptive-ai-button\"\n                                onClick={() => setOpen(!open)}\n                            >\n                                <StarIcon size={20} className=\"nex-adaptive-ai-icon\" />\n                                <span>NEX AI</span>\n                                <Badge\n                                    badgeContent={aiUnreadCount}\n                                    color=\"error\"\n                                    max={999}\n                                    overlap=\"rectangular\"\n                                    className=\"nex-adaptive-ai-badge\"\n                                >\n                                </Badge>\n                            </FDButton>\n                        </div>\n                    )}\n                    \n",
        "new": "                    {!hasSidebar && <><NavigationCommandButton/><NavigationAIEntry compact/></>}\n"
      }
    ]
  }
};
function undoNavigationRefinement(f, source, strict = true) {
    const s = require("./app-launcher-contract.cjs").undoAppLauncher(f, source, false);
    const c = contracts[f]; if (!c) return s;
    // Some historical chains have already reversed P08.0; accept only its exact preimage there.
    if (!strict && c.before !== null && hash(s) === c.before) return s;
    assert.equal(hash(s), c.after, f+' P08.0 postimage drift');
    const lines = s.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (const edit of [...c.edits].reverse()) {
        const n = edit.new.match(/[^\n]*\n|[^\n]+$/g) || [];
        const o = edit.old.match(/[^\n]*\n|[^\n]+$/g) || [];
        assert.equal(lines.slice(edit.at, edit.at+n.length).join(''), edit.new, f+' P08.0 hunk drift');
        lines.splice(edit.at, n.length, ...o);
    }
    const previous = lines.join('');
    if (c.before === null) assert.equal(previous, '', f); else assert.equal(hash(previous), c.before, f+' P08.0 preimage drift');
    return previous;
}
module.exports = { contracts, undoNavigationRefinement };
