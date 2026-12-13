import { CAPS } from "authz/caps";
import type { Role } from "tour/types";

/** A tutorial scenario label, never a permission or a persisted user role. */
export function resolveQuotationTourPersona(hasCap: (cap: string) => boolean): Role {
    if (hasCap(CAPS.QUOTAZIONI_ADMIN_MODE)) return "Admin";
    if (hasCap(CAPS.QUOTAZIONI_AGENT_MODE)) return "Commerciale";
    if (hasCap(CAPS.QUOTAZIONI_BUYER_MODE)) return "Buyer";
    return "Tester";
}
