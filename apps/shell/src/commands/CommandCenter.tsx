import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { FDInput, FDIconButton } from "@nex/fd-ui";
import { useNexTheme } from "@nex/theme-system";
import {
    COMMAND_CENTER_REQUEST, isLegacyCommandPath, readCommandSession, readLegacyCommandRoutes,
    searchWorkspaceCommands, createCommandHistory, readContextCommands, executeContextCommand, subscribeCommandSource, subscribeSessionSnapshot, SESSION_EVENTS,
    STORAGE_KEYS, getGlobalPanelState, navigateToPath, openGlobalPanel, type CommandItem,
} from "@nex/shared-platform";
import "./commandCenter.css";

type ActionId = "action:light" | "action:dark" | "action:notifications" | "action:chat" | "action:profile";
type Item = CommandItem & { path?: string; queryPrefix?: string };
const action = (id: ActionId, label: string, context: string): Item => ({ id, label, context, kind: "action" });
function availableItems(path: string): Item[] | null {
    if (!readCommandSession()) return null;
    const legacy = isLegacyCommandPath(path);
    // Survey is not registered. No invented cross-app destinations or actions.
    if (!legacy && path !== "/" && path !== "/access-builder" && !path.startsWith("/access-builder/")) return null;
    const routes = legacy ? readLegacyCommandRoutes(path) : [];
    if (!routes) return null;
    return [
        ...routes.map(route => ({ ...route, kind: "module" as const })),
        ...readContextCommands(path),
        action("action:light", "Tema chiaro", "Preferenze · Aspetto"),
        action("action:dark", "Tema scuro", "Preferenze · Aspetto"),
        action("action:notifications", "Apri notifiche", "Workspace"),
        // The global Chat/Profile entrypoints already exist in Shell chrome.
        // Legacy's separate handlers are deliberately not bypassed.
        ...(!legacy ? [action("action:chat", "Apri chat", "Workspace"), action("action:profile", "Apri profilo", "Workspace")] : []),
    ];
}

function hasOtherOverlay(): boolean {
    if (getGlobalPanelState().openPanel) return true;
    return Array.from(document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"], .nex-fd-overlay-surface.nex-fd-evo-overlay-shadow'))
        .some(node => node.getClientRects().length > 0);
}
function editable(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]');
}

export default function CommandCenter() {
    const location = useLocation();
    const { setMode } = useNexTheme();
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const openedSession = useRef<ReturnType<typeof readCommandSession>>(null);
    const [opened, setOpened] = useState(false);
    const [items, setItems] = useState<Item[]>([]);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const history = useRef(createCommandHistory());
    const [recent, setRecent] = useState<string[]>([]);
    const results = searchWorkspaceCommands(items, query, recent);
    const selected = Math.min(active, Math.max(0, results.length - 1));
    const close = useCallback(() => {
        openedSession.current = null;
        if (dialog.current?.open) dialog.current.close();
        setOpened(false);
        setItems([]);
        setRecent([]);
        setQuery("");
        setActive(0);
    }, []);
    const open = useCallback(() => {
        if (dialog.current?.open || hasOtherOverlay()) return false;
        const session = readCommandSession();
        const current = availableItems(window.location.pathname);
        if (!session || !current) return false;
        openedSession.current = session;
        setItems(current);
        setRecent(history.current.read());
        setQuery("");
        setActive(0);
        setOpened(true);
        return true;
    }, []);
    useLayoutEffect(() => {
        const node = dialog.current;
        if (!opened || !node) return;
        // Native modal top-layer, browser focus containment and inert background.
        if (!availableItems(window.location.pathname) || hasOtherOverlay()) { close(); return; }
        try { node.showModal(); input.current?.focus(); }
        catch { close(); }
        return () => { if (node.open) node.close(); };
    }, [opened, close]);
    useLayoutEffect(() => { close(); }, [location.pathname, close]);
    useEffect(() => {
        // Close on source replacement, logout, session/group refresh or invalidation.
        const unsubscribe = subscribeSessionSnapshot(close);
        const clearHistory = () => history.current.clear();
        const unsubscribeHistory = subscribeSessionSnapshot(clearHistory);
        const unsubscribeSource = subscribeCommandSource(close);
        const onStorage = (event: StorageEvent) => {
            if (event.key === null || [STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.logoutSignal, STORAGE_KEYS.sessionInvalidation].some(key => key === event.key)) { clearHistory(); close(); }
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey || event.ctrlKey === event.metaKey || event.key.toLowerCase() !== "k") return;
            if (dialog.current?.open) { event.preventDefault(); close(); return; }
            if (editable(event.target)) return; // Do not steal link/editor shortcuts.
            if (open()) event.preventDefault();
        };
        const onRequest = () => { open(); };
        window.addEventListener(COMMAND_CENTER_REQUEST, onRequest);
        window.addEventListener(SESSION_EVENTS.invalidated, close);
        window.addEventListener(SESSION_EVENTS.invalidated, clearHistory);
        window.addEventListener("storage", onStorage);
        document.addEventListener("keydown", onKey);
        return () => {
            unsubscribe(); unsubscribeSource(); unsubscribeHistory();
            window.removeEventListener(SESSION_EVENTS.invalidated, clearHistory);
            window.removeEventListener(COMMAND_CENTER_REQUEST, onRequest);
            window.removeEventListener(SESSION_EVENTS.invalidated, close);
            window.removeEventListener("storage", onStorage);
            document.removeEventListener("keydown", onKey);
        };
    }, [close, open]);
    useEffect(() => {
        if (opened && results.length) document.getElementById(`nex-command-option-${selected}`)?.scrollIntoView({ block: "nearest" });
    }, [opened, selected, query, results.length]);
    const execute = (id: string) => {
        // Re-resolve by id at execution. Never use a stale result or arbitrary URL.
        const session = readCommandSession();
        if (!session || !openedSession.current || session.token !== openedSession.current.token || session.details !== openedSession.current.details) { close(); return; }
        const current = availableItems(window.location.pathname)?.find(item => item.id === id);
        close();
        if (!current) return;
        if (current.id.startsWith("context:")) {
            if (executeContextCommand(window.location.pathname, current.id, query) && !current.queryPrefix && readCommandSession() === session) history.current.remember(current.id);
            return;
        }
        history.current.remember(current.id);
        if (current.kind === "module" && current.path) { navigateToPath(current.path); return; }
        switch (current.id) {
            case "action:light": setMode("light"); break;
            case "action:dark": setMode("dark"); break;
            case "action:notifications": openGlobalPanel("notifications", { source: "command-center" }); break;
            case "action:chat": openGlobalPanel("chat", { source: "command-center" }); break;
            case "action:profile": openGlobalPanel("profile", { source: "command-center" }); break;
        }
    };
    const onSearchKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (results.length) setActive((selected + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (results[selected]) execute(results[selected].id);
        }
    };
    return createPortal(
        <dialog ref={dialog} className="nex-command-dialog" aria-labelledby="nex-command-title" aria-modal="true"
            onCancel={event => { event.preventDefault(); close(); }} onClose={() => { if (!dialog.current?.open) close(); }}>
            {opened && <>
                <header className="nex-command-header nex-fd-evo-material-satin">
                    <div><h2 id="nex-command-title">Command Center</h2><p>Moduli e azioni del workspace{items.some(item => item.queryPrefix) ? " · " + items.filter(item => item.queryPrefix).map(item => item.queryPrefix + ": …").join(" / ") : ""}</p></div>
                    <FDIconButton asMotion={false} variant="text" icon={<span aria-hidden="true">×</span>} ariaLabel="Chiudi Command Center" onClick={close} />
                </header>
                <div className="nex-command-search">
                    <FDInput ref={input} fullWidth variant="outline" value={query} onChange={event => { setQuery(event.target.value); setActive(0); }}
                        onKeyDown={onSearchKey} placeholder="Cerca moduli o azioni…" aria-label="Cerca comandi" role="combobox" aria-autocomplete="list"
                        aria-expanded={true} aria-controls="nex-command-results" aria-activedescendant={results.length ? `nex-command-option-${selected}` : undefined}
                        autoComplete="off" />
                </div>
                <div className="nex-command-results" role="listbox" id="nex-command-results" aria-label="Comandi disponibili">
                    {results.map((item, index) => <div key={item.id} id={`nex-command-option-${index}`} role="option" aria-selected={index === selected}
                        className="nex-command-option" onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => execute(item.id)}>
                        <span className="nex-command-kind" aria-hidden="true">{item.kind === "module" ? "↗" : "›"}</span>
                        <span className="nex-command-label"><strong>{item.label}</strong><small>{!query.trim() && recent.includes(item.id) ? "Recente · " : ""}{item.context}</small></span>
                        {index === selected && <span aria-hidden="true">↵</span>}
                    </div>)}
                </div>
                {!results.length && <p className="nex-command-empty" role="status">Nessun comando corrispondente.</p>}
                <footer className="nex-command-footer"><span>↑ ↓ Naviga · Invio seleziona · Esc chiudi</span><span>{results.length} risultati</span></footer>
            </>}
        </dialog>, document.body,
    );
}
