/**
 * Stato di navigazione delle quattro aree Analytics Quotazioni.
 *
 * Le funzioni sono pure: la pagina React delega qui le transizioni per rendere
 * verificabili apertura, chiusura e disponibilita delle sezioni senza testare
 * il testo del file sorgente.
 */

export type AnalyticsSectionKey = "summary" | "agents" | "buyers" | "brands";

export type AnalyticsSectionCapabilities = {
    canAgent: boolean;
    canBuyer: boolean;
    canViewBrands: boolean;
};

export type AnalyticsExpandedSections = Record<AnalyticsSectionKey, boolean>;

export const INITIAL_ANALYTICS_EXPANDED_SECTIONS: AnalyticsExpandedSections = {
    summary: true,
    agents: false,
    buyers: false,
    brands: false,
};

/** Restituisce soltanto le sezioni accessibili al profilo corrente. */
export function getAvailableAnalyticsSections(
    capability: AnalyticsSectionCapabilities,
): AnalyticsSectionKey[] {
    const sections: AnalyticsSectionKey[] = ["summary"];
    if (capability.canAgent) sections.push("agents");
    if (capability.canBuyer) sections.push("buyers");
    if (capability.canViewBrands) sections.push("brands");
    return sections;
}

/** Inverte una singola sezione preservando tutte le altre. */
export function toggleAnalyticsSection(
    current: AnalyticsExpandedSections,
    section: AnalyticsSectionKey,
): AnalyticsExpandedSections {
    return {
        ...current,
        [section]: !current[section],
    };
}
