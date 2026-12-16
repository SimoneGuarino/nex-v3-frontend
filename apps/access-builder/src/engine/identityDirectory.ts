import type { AccessGroup, GroupMembership, RoleOption, UserSummary } from "../model/types";

export type IdentityDirectoryFilters = { search: string; status: string; group: string; role: string; sort: string };

export function normalizeIdentitySearch(value: string) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it").trim();
}

export function identityDirectoryRows(users: readonly UserSummary[], groups: readonly AccessGroup[], memberships: readonly GroupMembership[], roles: readonly RoleOption[], filters: IdentityDirectoryFilters) {
    const groupById = new Map(groups.map(g => [g._id, g]));
    const membershipsByUser = new Map<string, Set<string>>();
    for (const membership of memberships) {
        if (!groupById.has(membership.groupId)) continue;
        const ids = membershipsByUser.get(membership.userId) ?? new Set<string>();
        ids.add(membership.groupId);
        membershipsByUser.set(membership.userId, ids);
    }
    const roleById = new Map(roles.map(role => [String(role.id), role.name]));
    const terms = normalizeIdentitySearch(filters.search).split(/\s+/).filter(Boolean);
    const collator = new Intl.Collator("it", { sensitivity: "base", numeric: true });
    const rows = users.map(user => {
        const ids = Array.from(membershipsByUser.get(user._id) ?? []);
        const userGroups = ids.map(id => groupById.get(id)!).sort((a,b) => collator.compare(a.name,b.name));
        const roleIds = [...new Set([user.ruolo, ...(user.multiRuolo ?? [])].flat().filter(v => v !== undefined && v !== null).map(String))];
        const roleLabels = roleIds.map(id => roleById.get(id) ?? id);
        return { user, groups: userGroups, roleIds, roleLabels };
    }).filter(row => {
        const { user, groups: userGroups, roleIds } = row;
        const searchable = normalizeIdentitySearch([user.nome,user.cognome,user.username].filter(Boolean).join(" "));
        return terms.every(term => searchable.includes(term))
            && (filters.status === "all" || (filters.status === "disabled") === Boolean(user.disabilitato))
            && (filters.group === "all" || (filters.group === "none" ? !userGroups.length : userGroups.some(g => g._id === filters.group)))
            && (filters.role === "all" || roleIds.includes(filters.role));
    });
    return rows.sort((a,b) => {
        const x = a.user, y = b.user;
        const key = (u: UserSummary) => filters.sort === "username" ? u.username : [u.cognome,u.nome,u.username].filter(Boolean).join(" ");
        return (filters.sort === "desc" ? -1 : 1) * collator.compare(key(x),key(y)) || x._id.localeCompare(y._id);
    });
}

/** Stable, collision-free world coordinates; filtering never relocates identities. */
export function identityGraphLayout(users: readonly UserSummary[]) {
    const columns = Math.max(1, Math.ceil(Math.sqrt(users.length * 0.65)));
    return users.map((user, i) => ({ id: user._id, x: (i % columns) * 292, y: Math.floor(i / columns) * 144, width: 264, height: 116, tone: "panel" }));
}

/** The directory carries only a stored avatar path, never an arbitrary external image URL. */
export function identityAvatarSource(base: string | undefined, avatar: string | null | undefined): string | null {
    const root = typeof base === "string" ? base.trim() : "";
    const path = typeof avatar === "string" ? avatar.trim() : "";
    if (!root || !path || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(path) || /[\\\u0000-\u001f\u007f]/.test(path)) return null;
    return root.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");
}
