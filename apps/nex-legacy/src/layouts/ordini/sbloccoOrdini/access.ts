import { CAPS } from "authz/caps";
import type { UserState } from "types/UserContext";

const PANEL = "ui.panel.sblocco_ordini.view";
export function resolveSbloccoAccess(user: UserState | null | undefined) {
    const details = user?.details;
    const authority = details?.authz;
    const id = details?._id || details?.id;
    const ready = Boolean(user?.token && details && authority);
    const caps = Array.isArray(authority?.caps) ? authority.caps : [];
    const canView = ready && Boolean(id && authority?.activeGroupId) && Array.isArray(caps) && authority?.tenant === "Focelda" && caps.includes(PANEL);
    const canManage = canView && caps.includes(CAPS.ORDINI_SBLOCCO_MANAGE);
    const key = JSON.stringify([id, authority?.tenant, authority?.activeGroupId, authority?.version,
        [...caps].sort(), details?.codici?.agente, details?.codici?.ulterioriAgente]);
    return { ready, canView, canManage, key, userId: id ?? "" };
}

// Compatibility with the existing Tour registry, not an account role or authorization rule.
export function sbloccoTourProfile(canManage: boolean): "Amministrativo" | "Commerciale" {
    return canManage ? "Amministrativo" : "Commerciale";
}
