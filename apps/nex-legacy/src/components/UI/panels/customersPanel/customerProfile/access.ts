import type { CustomerAccessContext, AnyRecord } from "../types";

export type CustomersPanelLoadMode = "FULL" | "PROFILE_EXTERNAL_LIMITED";

export function normalizeCustomerAccessContext(value: unknown): CustomerAccessContext {
    // Only an explicit OWN scope selects the full loader. A missing or unknown
    // scope is not a grant; callers must resolve it from the authorized context.
    return String(value ?? "").trim().toUpperCase() === "OWN"
        ? "OWN"
        : "PROFILE_EXTERNAL";
}

export function resolveCustomersPanelLoadMode(
    accessContext: CustomerAccessContext | null | undefined
): CustomersPanelLoadMode {
    return normalizeCustomerAccessContext(accessContext) === "PROFILE_EXTERNAL"
        ? "PROFILE_EXTERNAL_LIMITED"
        : "FULL";
}

export function isExternalOnlyCustomerAccess(
    accessContext: CustomerAccessContext | null | undefined
): boolean {
    return resolveCustomersPanelLoadMode(accessContext) === "PROFILE_EXTERNAL_LIMITED";
}

/**
 * Minimal client snapshot allowed in PROFILE_EXTERNAL mode.
 *
 * Deliberately excludes credit/payment/turnover/order/discount data even when the
 * source Anagrafica row happens to contain it. This prevents accidental data
 * propagation into the reduced customer sheet.
 */
export function projectExternalCustomerSnapshot(
    source: AnyRecord | null | undefined,
    fallbackCode?: string | number | null
): AnyRecord | null {
    const code = String(source?.CODICE_CLIENTE ?? source?.customerCode ?? fallbackCode ?? "").trim();
    const ragioneSociale = String(source?.RAGIONE_SOCIALE ?? source?.ragioneSociale ?? "").trim();
    const partitaIva = String(source?.PARTITA_IVA ?? source?.partitaIVA ?? "").trim();
    const codiceFiscale = String(source?.CODICE_FISCALE ?? source?.codiceFiscale ?? "").trim();
    const canaleVendita = String(source?.CANALE_VENDITA ?? source?.canaleVendita ?? "").trim();
    const statoAmministrativo = String(source?.STATO_AMMINISTRATIVO ?? "").trim();
    const statoCommerciale = String(source?.STATO_COMMERCIALE ?? "").trim();

    if (!code && !ragioneSociale) return null;

    return {
        CODICE_CLIENTE: code || null,
        RAGIONE_SOCIALE: ragioneSociale || null,
        PARTITA_IVA: partitaIva || null,
        CODICE_FISCALE: codiceFiscale || null,
        CANALE_VENDITA: canaleVendita || null,
        STATO_AMMINISTRATIVO: statoAmministrativo || null,
        STATO_COMMERCIALE: statoCommerciale || null,
        accessContext: "PROFILE_EXTERNAL",
    };
}

export function canUseFullCustomerMenu(accessContext: unknown): boolean {
    return normalizeCustomerAccessContext(accessContext) !== "PROFILE_EXTERNAL";
}
