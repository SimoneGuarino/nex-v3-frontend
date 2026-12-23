import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";

const PANEL = "ui.panel.pagamenti.view";
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === "string" && x.length > 0 && x.trim() === x);

export function paymentsIdentity(user: UserState | null | undefined) {
    const details = user?.details, authz = details?.authz;
    const userId = details?._id, groupId = authz?.activeGroupId, groupKey = authz?.activeGroupKey;
    if (!user?.token || !userId || !groupId || !groupKey || authz?.tenant !== "Focelda" || !strings(authz.caps)) return null;
    return { userId, groupId, groupKey, key: JSON.stringify([userId, authz.tenant, groupId, groupKey,
        authz.version, [...authz.caps].sort(), authz.denied ?? []]) };
}
export type PaymentsIdentity = NonNullable<ReturnType<typeof paymentsIdentity>>;

export function resolvePaymentsAccess(value: unknown, identity: PaymentsIdentity, hasCap: (cap: string) => boolean) {
    const data = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const valid = data.tenant === "Focelda" && data.userId === identity.userId &&
        data.activeGroupId === identity.groupId && data.activeGroupKey === identity.groupKey &&
        strings(data.caps) && strings(data.globalCaps) && Array.isArray(data.denied) &&
        data.denied.every(d => d && typeof d.permission === "string");
    const caps = valid ? data.caps as string[] : [];
    const global = valid ? data.globalCaps as string[] : [];
    const denied = new Set(valid ? (data.denied as { permission: string }[]).map(d => d.permission) : []);
    const allowed = (cap: string) => valid && hasCap(cap) && caps.includes(cap) && global.includes(cap) && !denied.has(cap);
    const canView = allowed(PANEL);
    return { canView, canFilterByAgent: canView && allowed(CAPS.PAGAMENTI_ADMIN_FILTERS_VIEW) };
}
export type PaymentsAccess = ReturnType<typeof resolvePaymentsAccess>;
