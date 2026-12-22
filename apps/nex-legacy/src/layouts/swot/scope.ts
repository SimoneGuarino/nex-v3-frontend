import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";

export function resolveSwotPolicy(hasCap: (cap: string) => boolean) {
    const canRead = hasCap(CAPS.SWOT_PURCHASES_VIEW);
    return { canRead, canManage: canRead && hasCap(CAPS.SWOT_MANAGE) };
}

export function swotScopeKey(user: UserState | null | undefined, hasCap: (cap: string) => boolean) {
    const details = user?.details;
    const authz = details?.authz;
    const actor = details?._id ?? details?.id;
    const policy = resolveSwotPolicy(hasCap);
    if (!user?.token || !actor || !authz?.activeGroupId || !policy.canRead) return null;
    return JSON.stringify([authz.tenant, actor, authz.activeGroupId, authz.version, policy.canManage]);
}
