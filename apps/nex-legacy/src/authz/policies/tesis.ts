import { CAPS } from "../caps";
import type { UserState } from "../../types/UserContext";

export function resolveTesisAccess(user: UserState | null | undefined, hasCap: (cap: string) => boolean) {
    const authz = user?.details?.authz;
    const userId = user?.details?._id;
    const groupId = authz?.activeGroupId;
    const groupKey = authz?.activeGroupKey;
    const ready = Boolean(user?.token && userId && groupId && groupKey && authz?.tenant === "Focelda");
    const canView = ready && hasCap(CAPS.TESIS_ORDER_VIEW);
    const canInsert = canView && hasCap(CAPS.TESIS_ORDER_INSERT);
    return {
        canView, canInsert,
        userId: userId ?? "", groupId: groupId ?? "", groupKey: groupKey ?? "",
        key: JSON.stringify([userId, authz?.tenant, groupId, groupKey, authz?.version, canView, canInsert]),
    };
}

/** Navigation caps are not necessarily unconditional. The Auth endpoint supplies globalCaps. */
export function hasTesisGlobalAccess(value: unknown, scope: { userId: string; groupId: string; groupKey: string }): boolean {
    if (!value || typeof value !== "object") return false;
    const data = value as Record<string, unknown>;
    if (data.tenant !== "Focelda" || data.userId !== scope.userId ||
        data.activeGroupId !== scope.groupId || data.activeGroupKey !== scope.groupKey ||
        !Array.isArray(data.caps) || !Array.isArray(data.globalCaps)) return false;
    const caps = data.caps, globalCaps = data.globalCaps;
    return [CAPS.TESIS_ORDER_VIEW, CAPS.TESIS_ORDER_INSERT].every(cap => caps.includes(cap) && globalCaps.includes(cap));
}
