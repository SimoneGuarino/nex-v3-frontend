import { CAPS } from "../caps";
import type { UserState } from "../../types/UserContext";

export function fidoIdentity(user: UserState | null | undefined) {
    const authz = user?.details?.authz;
    const userId = user?.details?._id;
    const groupId = authz?.activeGroupId;
    const groupKey = authz?.activeGroupKey;
    if (!user?.token || !userId || !groupId || !groupKey || authz?.tenant !== "Focelda") return null;
    return { userId, groupId, groupKey, tenant: authz.tenant, version: authz.version ?? null,
        key: JSON.stringify([userId, authz.tenant, groupId, groupKey, authz.version ?? null]) };
}
export type FidoIdentity = NonNullable<ReturnType<typeof fidoIdentity>>;
export type FidoAuthority = ReturnType<typeof resolveFidoAuthority>;
export function resolveFidoAuthority(value: unknown, identity: FidoIdentity, hasCap: (cap: string) => boolean) {
    const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const scope = data.customerScope;
    const valid = data.userId === identity.userId && data.tenant === identity.tenant &&
        data.activeGroupId === identity.groupId && data.activeGroupKey === identity.groupKey &&
        ["ALL", "OWNED", "OWNED_AND_MEPA_CHANNELS"].includes(String(scope)) &&
        Array.isArray(data.caps) && Array.isArray(data.globalCaps);
    const caps = valid ? data.caps as string[] : [];
    const global = valid ? data.globalCaps as string[] : [];
    const has = (cap: string) => hasCap(cap) && caps.includes(cap) && global.includes(cap);
    const detail = has(CAPS.CUSTOMERS_FIDO_READ) || has(CAPS.CLIENTI_SITUAZIONE_FIDI_MANAGE);
    const read = valid && (detail || (scope !== "OWNED_AND_MEPA_CHANNELS" && has(CAPS.LEGACY_CUSTOMERS_FIDO_READ_ALL)));
    const create = read && has(CAPS.CUSTOMERS_FIDO_REQUEST_CREATE);
    const queue = valid && scope !== "OWNED_AND_MEPA_CHANNELS" && has(CAPS.CUSTOMERS_FIDO_REQUEST_READ_ALL);
    return { read, create, history: read, queue,
        manage: queue && has(CAPS.CUSTOMERS_FIDO_REQUEST_MANAGE),
        indicators: queue && has(CAPS.CUSTOMERS_FIDO_INDICATORS_EXPORT) };
}
