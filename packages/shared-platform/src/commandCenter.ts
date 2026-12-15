import { readSharedSessionSnapshot, readStoredUserDetails, readToken, type SharedSessionDetails, type SharedSessionSnapshot } from "./session";

// A projection of the already authorized, registered Legacy tree. Never a grant source.
export type CommandRouteNode = {
    key: string;
    name: string;
    type?: string;
    ref_type?: string;
    hide?: boolean;
    route?: string;
    redirect?: string;
    component?: unknown;
    nested?: CommandRouteNode[] | { elements: CommandRouteNode[] };
};
export type CommandRoute = { id: string; label: string; context: string; path: string };
export type CommandItem = { id: string; label: string; context: string; kind: "module" | "action" };

export function isLegacyCommandPath(path: string): boolean {
    return path === "/legacy" || path.startsWith("/legacy/");
}

// Only concrete same-app paths. Redirects, parameters, splats, URL escapes and
// dot segments are not executable without a separate reviewed action contract.
export function concreteLegacyPath(route: unknown): string | null {
    if (typeof route !== "string" || !route.startsWith("/")) return null;
    if (route === "/") return "/legacy";
    const segments = route.slice(1).replace(/\/$/, "").split("/");
    if (segments.some(s => !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(s))) return null;
    return "/legacy/" + segments.join("/");
}

export function collectCommandRoutes(nodes: readonly CommandRouteNode[]): CommandRoute[] {
    const routes: CommandRoute[] = [];
    const seen = new Set<string>();
    const visit = (items: readonly CommandRouteNode[], parents: string[]) => {
        for (const node of items) {
            if (!node || node.hide || typeof node.name !== "string" || !node.name.trim()) continue;
            const kind = node.ref_type || node.type;
            if (kind === "nested") {
                if (node.redirect) continue;
                const children = Array.isArray(node.nested) ? node.nested : node.nested?.elements;
                if (Array.isArray(children)) visit(children, [...parents, node.name]);
                continue;
            }
            if (kind !== "visible" || !node.component || node.redirect || !node.key) continue;
            const path = concreteLegacyPath(node.route);
            if (!path || seen.has(path.toLowerCase())) continue;
            seen.add(path.toLowerCase());
            routes.push({ id: "route:" + JSON.stringify([node.key, path]), label: node.name, context: parents.join(" / ") || "Moduli NEX", path });
        }
    };
    visit(nodes, []);
    return routes;
}

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it").trim();
export function searchCommandItems<T extends CommandItem>(items: readonly T[], query: string, limit = 60): T[] {
    const term = fold(query);
    const words = term.split(/\s+/).filter(Boolean);
    return items.map((item, index) => {
        const label = fold(item.label), context = fold(item.context);
        const haystack = label + " " + context;
        const score = !words.every(word => haystack.includes(word)) ? -1 : !term ? 0 : label === term ? 4 : label.startsWith(term) ? 3 : label.includes(term) ? 2 : 1;
        return { item, index, score };
    }).filter(row => row.score >= 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map(row => row.item);
}

function sessionScope(details?: SharedSessionDetails): string | null {
    if (!details?.stato?.ultimoAccesso || !details.authz?.activeGroupId || !details.authz?.tenant || !(details._id || details.id)) return null;
    return JSON.stringify([details._id ?? details.id, details.authz]);
}

export function readCommandSession(): SharedSessionSnapshot | null {
    try {
        const session = readSharedSessionSnapshot();
        const details = session?.details;
        if (!session?.token || session.token !== readToken()) return null;
        const scope = sessionScope(details);
        // Stored state is only a negative guard: it cannot supply any commands or grants.
        if (!scope || scope !== sessionScope(readStoredUserDetails())) return null;
        return session;
    } catch { return null; }
}

// One document-scoped bridge across separately bundled microfrontends.
// A source is valid only for the exact current session details object and token.
// No persistence, network calls, hidden routes, permissions or credentials in results.
type Source = (session: SharedSessionSnapshot) => readonly CommandRoute[] | null;
type Registry = { source: Source | null };
declare global { interface Window { __NEX_COMMAND_CENTER__?: Registry; } }
const CHANGED = "nex:command-source-changed";
export const COMMAND_CENTER_REQUEST = "nex:command-center-request";
function registry(): Registry {
    return window.__NEX_COMMAND_CENTER__ ?? (window.__NEX_COMMAND_CENTER__ = { source: null });
}
export function registerLegacyCommandSource(token: string, details: SharedSessionDetails, nodes: readonly CommandRouteNode[]): () => void {
    if (typeof window === "undefined") return () => {};
    const reg = registry();
    const routes = collectCommandRoutes(nodes);
    const scope = sessionScope(details);
    const source: Source = current => scope && current.token === token && current.details === details && sessionScope(current.details) === scope ? routes : null;
    reg.source = source;
    window.dispatchEvent(new Event(CHANGED));
    return () => {
        if (reg.source !== source) return; // Old cleanup must not remove a newer source.
        reg.source = null;
        window.dispatchEvent(new Event(CHANGED));
    };
}
export function readLegacyCommandRoutes(pathname: string): readonly CommandRoute[] | null {
    if (typeof window === "undefined" || !isLegacyCommandPath(pathname) || !isLegacyCommandPath(window.location.pathname)) return null;
    const session = readCommandSession();
    if (!session) return null;
    return registry().source?.(session)?.map(route => ({ ...route })) ?? null;
}
export function subscribeCommandSource(listener: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    window.addEventListener(CHANGED, listener);
    return () => window.removeEventListener(CHANGED, listener);
}
export function requestCommandCenter(): void {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(COMMAND_CENTER_REQUEST));
}

// Contextual commands are registered by the mounted, authorized page itself.
// Only metadata leaves that page; callbacks and query input are never persisted.
export type ContextCommand = CommandItem & { kind: "action"; queryPrefix?: string; run: (query: string) => void };
export type ContextCommandItem = Omit<ContextCommand, "run">;
type ContextSource = { path: string; token: string; details: SharedSessionDetails; scope: string; commands: readonly ContextCommand[] };
type ContextRegistry = { sources: Map<string, ContextSource> };
declare global { interface Window { __NEX_CONTEXT_COMMANDS__?: ContextRegistry; } }
const contextRegistry = (): ContextRegistry => window.__NEX_CONTEXT_COMMANDS__ ?? (window.__NEX_CONTEXT_COMMANDS__ = { sources: new Map() });
const exactPath = (path: string) => path.replace(/\/$/, "") || "/";
export function registerContextCommands(owner: string, path: string, token: string, details: SharedSessionDetails, commands: readonly ContextCommand[]): () => void {
    if (typeof window === "undefined") return () => {};
    const scope = sessionScope(details);
    if (!scope || !isLegacyCommandPath(path) || exactPath(path) !== exactPath(window.location.pathname)) return () => {};
    const reg = contextRegistry();
    const source: ContextSource = { path: exactPath(path), token, details, scope, commands: commands.filter(c => c.id.startsWith(`context:${owner}:`)).map(c => ({ ...c })) };
    reg.sources.set(owner, source);
    window.dispatchEvent(new Event(CHANGED));
    return () => {
        if (reg.sources.get(owner) !== source) return;
        reg.sources.delete(owner);
        window.dispatchEvent(new Event(CHANGED));
    };
}
function currentContextCommands(path: string): ContextCommand[] {
    if (typeof window === "undefined" || exactPath(path) !== exactPath(window.location.pathname)) return [];
    const session = readCommandSession(), routes = readLegacyCommandRoutes(path);
    // Dynamic/hidden/unregistered routes remain excluded. Source lifetime alone is not a grant.
    if (!session || !routes?.some(route => exactPath(route.path) === exactPath(path))) return [];
    return [...contextRegistry().sources.values()].filter(source => source.path === exactPath(path) && source.token === session.token && source.details === session.details && source.scope === sessionScope(session.details)).flatMap(source => source.commands);
}
export function readContextCommands(path: string): ContextCommandItem[] {
    return currentContextCommands(path).map(({ run: _run, ...item }) => ({ ...item }));
}
export function commandQuery(prefix: string, input: string): string | null {
    const value = input.trim();
    if (!value.toLocaleLowerCase("it").startsWith(prefix + ":")) return null;
    const query = value.slice(prefix.length + 1).trim();
    return query.length >= 2 && query.length <= 80 && !/[\u0000-\u001f\u007f]/.test(query) ? query : null;
}
export function executeContextCommand(path: string, id: string, input: string): boolean {
    const command = currentContextCommands(path).find(item => item.id === id);
    if (!command) return false;
    const query = command.queryPrefix ? commandQuery(command.queryPrefix, input) : "";
    if (query === null) return false;
    command.run(query);
    return true;
}
// Recent IDs only, scoped to the exact session snapshot, never persisted. No query or entity data.
export function createCommandHistory() {
    let previous: SharedSessionSnapshot | null = null;
    let scope: string | null = null;
    let ids: string[] = [];
    const clear = () => { previous = null; scope = null; ids = []; };
    const reconcile = () => {
        const session = readCommandSession();
        const nextScope = sessionScope(session?.details);
        if (!session || !nextScope || previous?.token !== session.token || previous?.details !== session.details || scope !== nextScope) clear();
        previous = session;
        scope = nextScope;
        return !!session && !!nextScope;
    };
    return {
        clear,
        read: () => reconcile() ? [...ids] : [],
        remember: (id: string) => { if (reconcile()) ids = [id, ...ids.filter(value => value !== id)].slice(0, 8); },
    };
}
export function searchWorkspaceCommands<T extends CommandItem & { queryPrefix?: string }>(items: readonly T[], query: string, recent: readonly string[]): T[] {
    const parameterized = items.filter(item => item.queryPrefix && commandQuery(item.queryPrefix, query) !== null);
    if (parameterized.length) return parameterized.map(item => ({ ...item, label: `${item.label}: ${commandQuery(item.queryPrefix!, query)}` }));
    const regular = items.filter(item => !item.queryPrefix);
    if (query.trim()) return searchCommandItems(regular, query);
    const ordered = [...recent.flatMap(id => regular.filter(item => item.id === id)), ...regular.filter(item => !recent.includes(item.id))];
    return searchCommandItems(ordered, query);
}
