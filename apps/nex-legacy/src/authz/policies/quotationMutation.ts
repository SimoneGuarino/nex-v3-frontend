import { CAPS } from "../caps";
import type { UserState } from "../../types/UserContext";

/** UI preflight only. Orders enforces the active group, ownership and state independently. */
export function canSubmitQuotationCommercialMutation(user?: UserState | null): boolean {
    const authz = user?.details?.authz;
    if (!authz?.activeGroupId || !Array.isArray(authz.caps)) return false;
    return authz.caps.includes(CAPS.QUOTAZIONI_ADMIN_MODE) ||
        authz.caps.includes(CAPS.QUOTAZIONI_AGENT_MODE);
}
