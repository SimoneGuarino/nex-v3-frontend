// Presentation only: input must already have been authorized by the existing navigation builder.
export type NavigationNode = {
    key: string; name: string; route?: string; redirect?: string; hide?: boolean;
    type?: string; ref_type?: string; title?: string; nested?: NavigationNode[] | { elements: NavigationNode[] };
};
export const childrenOf = <T extends NavigationNode>(node: T): T[] =>
    (Array.isArray(node.nested) ? node.nested : node.nested?.elements ?? []) as T[];
export const kindOf = (node: NavigationNode) => node.ref_type || node.type;
export const visible = (node: NavigationNode) => !node.hide && ['visible', 'nested', 'title', 'divider'].includes(kindOf(node) || '');
export const routeId = (node: NavigationNode) => JSON.stringify([node.key, node.route]);
export const routeMatches = (path: string, route?: string) => {
    if (!route || !route.startsWith('/')) return false;
    const parts = route.replace(/\/$/, '').split('/');
    const actual = path.replace(/\/$/, '').split('/');
    if (route === '/') return path === '/';
    return parts.every((part, i) => part === '*' && i === parts.length - 1 ? actual.length >= i : part.startsWith(':') ? !!actual[i] : part.toLowerCase() === actual[i]?.toLowerCase());
};
export function activeTrail<T extends NavigationNode>(routes: T[], path: string): T[] {
    let best: T[] = [];
    let score = -1;
    const visit = (nodes: T[], parents: T[]) => {
        for (const node of nodes.filter(visible)) {
            const trail = [...parents, node];
            if (kindOf(node) === 'visible' && routeMatches(path, node.route)) {
                const rank = (node.route || '').split('/').filter(Boolean).reduce((n, part) => n + (part === '*' ? 0 : part.startsWith(':') ? 2 : 4), 0);
                if (rank > score) { best = trail; score = rank; }
            }
            if (kindOf(node) === 'nested') visit(childrenOf(node), trail);
        }
    };
    visit(routes, []); return best;
}
export function favoriteOptions<T extends NavigationNode>(routes: T[]): T[] {
    return routes.filter(visible).flatMap(node => kindOf(node) === 'nested' ? favoriteOptions(childrenOf(node)) : kindOf(node) === 'visible' && node.route && !node.redirect ? [node] : []);
}
export function filterNavigation<T extends NavigationNode>(routes: T[], query: string): T[] {
    const term = query.trim().toLocaleLowerCase('it');
    return routes.filter(visible).flatMap(node => {
        const kind = kindOf(node);
        if (kind === 'title' || kind === 'divider') return term ? [] : [node];
        const matches = !term || String(node.name ?? '').toLocaleLowerCase('it').includes(term);
        if (kind === 'nested') {
            const children = filterNavigation(childrenOf(node), matches ? '' : term);
            return matches || children.length ? [{ ...node, nested: { elements: children } }] : [];
        }
        return matches ? [node] : [];
    });
}
export function favoriteScope(tenant: unknown, user: unknown, group: unknown): string | null {
    return [tenant, user, group].every(v => typeof v === 'string' && v.trim()) ? 'nex.adaptive.favorites.v1:' + JSON.stringify([tenant,user,group]) : null;
}
export function decodeFavorites(raw: string | null): string[] {
    try { const values = JSON.parse(raw || '[]'); return Array.isArray(values) ? Array.from(new Set<string>(values.filter((v: unknown): v is string => typeof v === 'string' && v.length <= 2048))).slice(0,100) : []; }
    catch { return []; }
}
export const authorizedFavorites = <T extends NavigationNode>(routes: T[], ids: string[]) => favoriteOptions(routes).filter(node => ids.includes(routeId(node)));

// Presentation preference only. Never read or write authorization or theme storage.
export const navigationModeScope = (scope: string | null): string | null =>
    scope?.startsWith('nex.adaptive.favorites.v1:') ? 'nex.adaptive.mode.v1:' + scope.slice('nex.adaptive.favorites.v1:'.length) : null;
export const decodeNavigationMode = (raw: string | null): boolean => raw === 'compact';
export const encodeNavigationMode = (compact: boolean): 'compact' | 'expanded' => compact ? 'compact' : 'expanded';
