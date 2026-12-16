import type { AccessBuilderSnapshot, AccessGroup, PermissionGrant } from "../model/types";

export const reservedGroupKeys = new Set(["admin", "dev", "buyers_all", "commerciale", "gare_mepa"]);
export function isSystemProtectedGroup(group: AccessGroup, grants: PermissionGrant[]): boolean {
    return Boolean(group.systemProtected) || reservedGroupKeys.has(group.key.trim().toLowerCase()) || Boolean(group.meta?.system) ||
        grants.some(g => g.principalType === "GROUP" && g.principalId === group._id && protectedPermissions.has(g.permission));
}
export type GroupPropertiesPatch = { name?: string; key?: string; description?: string; protected?: boolean };
export function validateGroupProperties(group: AccessGroup, patch: GroupPropertiesPatch, groups: AccessGroup[], grants: PermissionGrant[]): string | null {
    if (patch.name !== undefined && (!patch.name.trim() || patch.name.trim().length > 120)) return "Nome obbligatorio (max 120 caratteri).";
    if (patch.description !== undefined && patch.description.length > 2000) return "Descrizione: massimo 2000 caratteri.";
    if (patch.protected === false && isSystemProtectedGroup(group, grants)) return "La protezione di sistema non può essere rimossa.";
    if (patch.key !== undefined && patch.key !== group.key) {
        if (group.meta?.protected || isSystemProtectedGroup(group, grants)) return "Chiave protetta: sblocca il gruppo (se consentito) e pubblica prima.";
        if (!/^[a-z0-9][a-z0-9_]{0,79}$/.test(patch.key) || reservedGroupKeys.has(patch.key)) return "Chiave: 1–80 caratteri minuscoli, numeri e underscore; non riservata.";
        if (groups.some(g => g._id !== group._id && g.key.toLowerCase() === patch.key)) return "La chiave è già utilizzata.";
        if (grants.some(g => g.scope?.kind === "ORG_UNIT" && (g.scope.value === group.key || g.scope.value === patch.key))) return "Chiave referenziata da un grant ORG_UNIT: riconcilia prima gli ambiti.";
    }
    return null;
}
const protectedPermissions = new Set(["ui.panel.access_builder.view", "ui.action.access_builder.manage"]);

/** Delete only persisted groups. Protect administration and explicitly protected groups. */
export function groupDeleteBlockReason(group: AccessGroup, grants: PermissionGrant[]): string | null {
    if (!/^[0-9a-f]{24}$/i.test(group._id)) return "Pubblica o scarta il gruppo appena creato prima di eliminarlo.";
    if (isSystemProtectedGroup(group, grants) || group.meta?.protected) {
        return "Gruppo amministrativo o protetto.";
    }
    return null;
}

export function groupDeletionPlan(snapshot: Pick<AccessBuilderSnapshot, "groups" | "edges" | "memberships" | "grants">, groupIds: string[]) {
    const ids = new Set(groupIds);
    const groups = snapshot.groups.filter(g => ids.has(g._id));
    const keys = new Set(groups.map(g => g.key));
    const edges = snapshot.edges.filter(e => ids.has(e.parentGroupId) || ids.has(e.childGroupId));
    const memberships = snapshot.memberships.filter(m => ids.has(m.groupId));
    const grants = snapshot.grants.filter(g => g.principalType === "GROUP" && ids.has(g.principalId));
    const externalScopes = snapshot.grants.filter(g => !(g.principalType === "GROUP" && ids.has(g.principalId)) && g.scope?.kind === "ORG_UNIT" && !!g.scope.value && (ids.has(g.scope.value) || keys.has(g.scope.value)));
    const blocked = groups.map(group => ({ group, reason: groupDeleteBlockReason(group, snapshot.grants) })).filter(item => item.reason);
    const reason = ids.size > 250 ? "Seleziona al massimo 250 gruppi." : !ids.size || groups.length !== ids.size ? "Selezione non più valida." : blocked.length ? blocked.map(item => `${item.group.name}: ${item.reason}`).join(" ") : externalScopes.length ? "Esistono grant di altri principal con ambito riferito al gruppo: riconciliali prima di eliminare." : null;
    return { groups, edges, memberships, grants, reason };
}

/** Optimistic projection; no user or unselected child group is deleted. */
export function removeGroupsFromSnapshot(snapshot: AccessBuilderSnapshot, groupIds: string[]): AccessBuilderSnapshot {
    const ids = new Set(groupIds);
    return {
        ...snapshot,
        groups: snapshot.groups.filter(g => !ids.has(g._id)).map(g => ({ ...g, parentGroupIds: (g.parentGroupIds ?? []).filter(id => !ids.has(id)) })),
        edges: snapshot.edges.filter(e => !ids.has(e.parentGroupId) && !ids.has(e.childGroupId)),
        memberships: snapshot.memberships.filter(m => !ids.has(m.groupId)),
        grants: snapshot.grants.filter(g => !(g.principalType === "GROUP" && ids.has(g.principalId))),
    };
}
