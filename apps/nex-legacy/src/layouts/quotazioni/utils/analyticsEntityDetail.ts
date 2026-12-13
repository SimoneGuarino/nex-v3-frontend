/**
 * Miglioramento della Fase 2 per costruire filtri locali di agente, buyer e cliente.
 *
 * Le funzioni non modificano mai i filtri della dashboard: producono una copia
 * limitata all'entita selezionata, usata soltanto dal relativo SidePanelShell.
 */
import type { AppliedAnalyticsFilters } from "../types/analytics";

/** Entita supportate dall'approfondimento temporale locale. */
export type AnalyticsTrendEntityKind = "agent" | "buyer" | "customer";

/** Applica l'entita scelta senza alterare l'oggetto dei filtri globali. */
export function buildAnalyticsEntityFilters(
    appliedFilters: AppliedAnalyticsFilters,
    entityKind: AnalyticsTrendEntityKind,
    entityKey: string,
): AppliedAnalyticsFilters {
    return {
        ...appliedFilters,
        agentIds: entityKind === "agent" ? [entityKey] : [...appliedFilters.agentIds],
        buyerCodes: entityKind === "buyer" ? [entityKey] : [...appliedFilters.buyerCodes],
        customerCodes: entityKind === "customer"
            ? [{ code: entityKey, label: entityKey }]
            : appliedFilters.customerCodes.map((customer) => ({ ...customer })),
    };
}
