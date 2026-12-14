export const TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING = "TRANSPORT_NOT_PAID_BY_FOCELDA";

function hasWarning(warnings: unknown, expected: string): boolean {
    return Array.isArray(warnings) && warnings.some((warning) => String(warning ?? "").trim().toUpperCase() === expected);
}

/** Classifica il badge degli ordini interni senza dipendere da euristiche sul numero ordine. */
export function getInternalWarningPresentation(unmatchedType: unknown, warnings?: unknown) {
    if (unmatchedType === TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING || hasWarning(warnings, TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING)) {
        return {
            label: "Trasporto non a carico Focelda",
            tooltip: "TCDCO = 02: il trasporto non è a carico di Focelda. L'ordine resta visibile, non viene riconciliato con il file corriere e il costo REAL rimane vuoto.",
            className:
                "nex-op-status-info",
            icon: "external" as const,
        };
    }
    if (unmatchedType === "AS400_CARRIER_NOT_CONFIGURED") {
        return {
            label: "Corriere non configurato",
            tooltip: "Il corriere AS400 non dispone ancora di un'integrazione con file corriere.",
            className:
                "nex-op-status-warning",
            icon: "unconfigured" as const,
        };
    }
    if (unmatchedType === "MISSING_SUPPLIER_MATCH") {
        return {
            label: "Nessun match nel file corriere",
            tooltip: "Il corriere è configurato, ma non è stata trovata una riga corriere compatibile.",
            className:
                "nex-op-status-warning",
            icon: "missing" as const,
        };
    }
    return {
        label: "Classificazione non disponibile",
        tooltip: "Il backend non ha restituito una classificazione valida per questo ordine.",
        className:
            "nex-op-status-neutral",
        icon: "missing" as const,
    };
}

/** Blocca l'associazione con il file corriere quando la policy business rende l'ordine non riconciliabile. */
export function isInternalAssociationBlocked(unmatchedType: unknown, warnings?: unknown): boolean {
    return unmatchedType === "AS400_CARRIER_NOT_CONFIGURED"
        || unmatchedType === TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING
        || hasWarning(warnings, TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING);
}

/** TCDCO=02 non deve consentire neppure la compilazione manuale del REAL. */
export function isInternalMonetaryCompletionBlocked(unmatchedType: unknown, warnings?: unknown): boolean {
    return unmatchedType === TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING
        || hasWarning(warnings, TRANSPORT_NOT_PAID_BY_FOCELDA_WARNING);
}
