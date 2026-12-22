import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";

const contributionCaps = [
    CAPS.CONTRIBUZIONE_VIEW,
    CAPS.CONTRIBUZIONE_BUYER_MODE,
    CAPS.CONTRIBUZIONE_ADMIN_FILTERS_VIEW,
    CAPS.CONTRIBUZIONE_BUYER_IMPERSONATE,
    CAPS.CONTRIBUZIONE_MANAGE,
];

export function resolveContributionPolicy(hasCap: (cap: string) => boolean) {
    const view = hasCap(CAPS.CONTRIBUZIONE_VIEW);
    const ownBudgetScope = view && hasCap(CAPS.CONTRIBUZIONE_BUYER_MODE);
    const generalBudgetScope = view && !ownBudgetScope && hasCap(CAPS.CONTRIBUZIONE_ADMIN_FILTERS_VIEW);
    const canRead = ownBudgetScope || generalBudgetScope;
    return {
        canRead,
        ownBudgetScope,
        generalBudgetScope,
        canSelectBudgetBuyer: generalBudgetScope && hasCap(CAPS.CONTRIBUZIONE_BUYER_IMPERSONATE),
        canExport: canRead && hasCap(CAPS.CONTRIBUZIONE_MANAGE),
    };
}

/** Identity of the UI/request lifetime; server remains the authorization authority. */
export function contributionScopeKey(user: UserState | null | undefined, hasCap: (cap: string) => boolean): string | null {
    const details = user?.details;
    const authz = details?.authz;
    const actor = details?._id ?? details?.id;
    if (!user?.token || !actor || !authz?.tenant || !authz.activeGroupId || !resolveContributionPolicy(hasCap).canRead) return null;
    return JSON.stringify([authz.tenant, actor, authz.activeGroupId, authz.version,
        details?.buyerCode ?? details?.codici?.buyer, contributionCaps.map(cap => hasCap(cap))]);
}

export type ContributionRequestContext = { token: string; scope: string };
