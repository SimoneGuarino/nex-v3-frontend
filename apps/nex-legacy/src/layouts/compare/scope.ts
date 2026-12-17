import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";
import type { Role } from "tour/types";

const compareCaps = [
    CAPS.COMPARATORE_VIEW,
    CAPS.COMPARATORE_BUYER_MODE,
    CAPS.COMPARATORE_ADMIN_FILTERS_VIEW,
    CAPS.COMPARATORE_BUYER_IMPERSONATE,
    CAPS.COMPARATORE_COMMENTS_MODERATE,
];

/** UI/data lifetime only; server-side scope remains authoritative. */
export function compareScopeKey(user: UserState | null | undefined, hasCap: (cap: string) => boolean): string | null {
    const details = user?.details;
    const authz = details?.authz;
    const actor = details?._id ?? details?.id;
    if (!user?.token || !actor || !authz?.activeGroupId || !hasCap(CAPS.COMPARATORE_VIEW) ||
        !(hasCap(CAPS.COMPARATORE_BUYER_MODE) || hasCap(CAPS.COMPARATORE_ADMIN_FILTERS_VIEW))) return null;

    // No bearer token, role or group display name in the React key.
    return JSON.stringify([authz.tenant, actor, authz.activeGroupId, authz.version,
        details?.buyerCode ?? details?.codici?.buyer, compareCaps.map(cap => hasCap(cap))]);
}

/** Tutorial scenario label only, following the backend own-buyer precedence. */
export function resolveCompareTourPersona(hasCap: (cap: string) => boolean): Role {
    if (!hasCap(CAPS.COMPARATORE_VIEW)) return "Tester";
    if (hasCap(CAPS.COMPARATORE_BUYER_MODE)) return "Buyer";
    if (hasCap(CAPS.COMPARATORE_ADMIN_FILTERS_VIEW)) return "Admin";
    return "Tester";
}
