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
                "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-200",
            icon: "external" as const,
        };
    }
    if (unmatchedType === "AS400_CARRIER_NOT_CONFIGURED") {
        return {
            label: "Corriere non configurato",
            tooltip: "Il corriere AS400 non dispone ancora di un'integrazione con file corriere.",
            className:
                "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200",
            icon: "unconfigured" as const,
        };
    }
    if (unmatchedType === "MISSING_SUPPLIER_MATCH") {
        return {
            label: "Nessun match nel file corriere",
            tooltip: "Il corriere è configurato, ma non è stata trovata una riga corriere compatibile.",
            className:
                "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200",
            icon: "missing" as const,
        };
    }
    return {
        label: "Classificazione non disponibile",
        tooltip: "Il backend non ha restituito una classificazione valida per questo ordine.",
        className:
            "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300",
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
