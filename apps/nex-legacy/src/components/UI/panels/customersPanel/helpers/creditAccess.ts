import { fidoIdentity, resolveFidoAuthority } from "authz/policies/fido";
import { fidoJson, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import type { UserState } from "types/UserContext";
import type { AnyRecord } from "../types";

// One fresh entitlement decision per panel load. The API still checks fresh
// authority and exact customer/business scope on every protected request.
export function createCustomerCreditReader(user: UserState | null, base: string, authBase: string, controller: AbortController) {
    const ref = { current: controller };
    const check = () => {
        if (controller.signal.aborted || !isFidoSessionCurrent(user))
            throw new DOMException("Sessione Credit non più attiva", "AbortError");
    };
    const authority = async () => {
        const identity = fidoIdentity(user);
        if (!identity || !authBase || !isFidoSessionCurrent(user) || controller.signal.aborted) return false;
        try {
            const value = await fidoJson(user, authBase.replace(/\/$/, "") + "/entitlements?tenant=Focelda", "GET", null, ref);
            check();
            const caps = user?.details?.authz?.caps;
            return resolveFidoAuthority(value, identity, cap => Array.isArray(caps) && caps.includes(cap)).read;
        } catch {
            // Entitlements unavailable or stale: no protected credit request.
            return false;
        }
    };
    const allowed = authority();
    return {
        async read(endpoint: "gt-cpd" | "ctm-cs" | "gt-cpdyrs", body: AnyRecord) {
            if (!(await allowed)) return { allowed: false as const };
            check();
            const value = await fidoJson(user, base + endpoint, "POST", body, ref);
            check();
            return { allowed: true as const, value };
        }
    };
}

// Only the explicit, server-authorized IOT association is evidence of linkage.
// Same numeric code in two businesses is valid; the server verifies the link.
export function creditYearsRequest(ctm: string, profile: AnyRecord | null): AnyRecord {
    const raw = profile?.Anagrafica?.CodiceClienteIOT;
    const actm = typeof raw === "string" ? raw.trim() :
        typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 0 ? String(raw) : "";
    return /^\d+$/.test(actm) ? { ctm, actm } : { ctm };
}

const record = (value: unknown): value is AnyRecord =>
    !!value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length > 0;

export function projectCreditYears(value: unknown, request: AnyRecord): AnyRecord | null {
    if (!record(value) || !record(value.Focelda)) return null;
    // Legacy endpoint returns a zero-filled IOT block even without actm.
    const { IOT, ...rest } = value;
    return request.actm && record(IOT) ? { ...rest, IOT } : rest;
}
