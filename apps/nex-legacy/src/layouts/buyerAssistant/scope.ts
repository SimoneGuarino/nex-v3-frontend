import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";

const buyerAssistantCaps = [
    CAPS.BUYER_ASSISTANT_VIEW,
    CAPS.BUYER_ASSISTANT_BUYER_MODE,
    CAPS.BUYER_ASSISTANT_GENERAL_MODE,
    CAPS.BUYER_ASSISTANT_USE,
];

export function resolveBuyerAssistantPolicy(hasCap: (cap: string) => boolean) {
    const view = hasCap(CAPS.BUYER_ASSISTANT_VIEW);
    const own = view && hasCap(CAPS.BUYER_ASSISTANT_BUYER_MODE);
    const general = view && !own && hasCap(CAPS.BUYER_ASSISTANT_GENERAL_MODE);
    const canRead = own || general;
    return { canRead, own, general, canOpenAI: canRead && hasCap(CAPS.BUYER_ASSISTANT_USE) };
}

/** UI lifetime only; Products still enforces the authenticated scope. */
export function buyerAssistantScopeKey(user: UserState | null | undefined, hasCap: (cap: string) => boolean): string | null {
    const details = user?.details;
    const authz = details?.authz;
    const actor = details?._id ?? details?.id;
    if (!user?.token || !actor || !authz?.activeGroupId || !resolveBuyerAssistantPolicy(hasCap).canRead) return null;
    return JSON.stringify([authz.tenant, actor, authz.activeGroupId, authz.version,
        details?.buyerCode ?? details?.codici?.buyer, buyerAssistantCaps.map(cap => hasCap(cap))]);
}

export type BuyerAssistantRequestContext = { token: string; scope: string; lifetime: { active: boolean } };
