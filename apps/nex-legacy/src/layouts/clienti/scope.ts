import { CAPS } from "authz/caps";
import type { CommonFilters, ViewId } from "./types/view";

export function canSelectCustomerAgents(view: ViewId, hasCap: (cap: string) => boolean, ready: boolean): boolean {
    const cap = view === "anagrafica" ? CAPS.LEGACY_CUSTOMERS_READ_ALL :
        view === "fido" ? CAPS.LEGACY_CUSTOMERS_FIDO_READ_ALL :
        view === "backorders" ? CAPS.LEGACY_CUSTOMERS_ORDERS_READ_ALL : undefined;
    return Boolean(ready && cap && hasCap(cap));
}

/** Do not carry a previously selected agent into a view that cannot select agents. */
export function scopeCustomerFilters(common: CommonFilters, canSelectAgents: boolean): CommonFilters {
    if (canSelectAgents || (!common.agentIds?.length && !common.agentCodes?.length)) return common;
    return { ...common, agentIds: [], agentCodes: [] };
}

/** Match the actual authorized route tree, not legacy role names or invented grants. */
export function hasCustomerShortcutRoute(routes: readonly RouteElement[], destination: string): boolean {
    return routes.some(route => {
        if (route.route === destination && Boolean(route.component)) return true;
        const children = Array.isArray(route.nested) ? route.nested : route.nested?.elements;
        return Array.isArray(children) && hasCustomerShortcutRoute(children, destination);
    });
}
