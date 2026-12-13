/**
 * Prepara le opzioni anagrafiche usate dai filtri delle Analytics Quotazioni.
 * Le funzioni sono pure per mantenere normalizzazione e ordinamento indipendenti dall'hook React.
 */

import type { AnalyticsCustomerSelection } from "../types/analytics";

type AgentDirectoryItem = {
    _id?: unknown;
    id?: unknown;
    nome?: unknown;
    cognome?: unknown;
    codici?: { agente?: unknown } | null;
};

type BuyerDirectoryItem = {
    nome?: unknown;
    cognome?: unknown;
    codici?: { buyer?: unknown } | null;
};

type AnalyticsTextOption = {
    value: string;
    label: string;
};

/** Ripulisce i campi di un cliente prima di conservarlo tra le opzioni. */
function normalizeCustomerSelection(customer: AnalyticsCustomerSelection): AnalyticsCustomerSelection {
    return {
        id: customer.id,
        codiceCliente: String(customer.codiceCliente ?? "").trim(),
        ragioneSociale: String(customer.ragioneSociale ?? "").trim(),
    };
}

/** Unisce risultati remoti e selezioni correnti senza perdere i clienti già scelti. */
export function mergeAnalyticsCustomerSelections(
    currentOptions: AnalyticsCustomerSelection[],
    nextOptions: AnalyticsCustomerSelection[],
    selected: AnalyticsCustomerSelection[],
): AnalyticsCustomerSelection[] {
    const byCode = new Map<string, AnalyticsCustomerSelection>();

    for (const option of [...selected, ...currentOptions, ...nextOptions]) {
        const normalized = normalizeCustomerSelection(option);
        if (!normalized.codiceCliente) continue;
        byCode.set(normalized.codiceCliente, normalized);
    }

    const selectedCodes = new Set(selected.map((item) => item.codiceCliente));
    return Array.from(byCode.values()).sort((left, right) => {
        const leftSelected = selectedCodes.has(left.codiceCliente);
        const rightSelected = selectedCodes.has(right.codiceCliente);
        if (leftSelected !== rightSelected) return leftSelected ? -1 : 1;

        return `${left.ragioneSociale} ${left.codiceCliente}`.localeCompare(
            `${right.ragioneSociale} ${right.codiceCliente}`,
            "it",
        );
    });
}

/** Normalizza valori testuali in maiuscolo eliminando vuoti e duplicati. */
export function dedupeUppercaseAnalyticsValues(values: string[]): string[] {
    return Array.from(new Set(
        values
            .map((value) => String(value ?? "").trim().toUpperCase())
            .filter(Boolean),
    ));
}

/** Indicizza gli agenti per identificativo mostrando codice e nome quando disponibili. */
export function buildAnalyticsAgentLabels(agents: AgentDirectoryItem[]): Map<string, string> {
    const labels = new Map<string, string>();

    for (const agent of agents) {
        const id = String(agent?._id ?? agent?.id ?? "").trim();
        if (!id) continue;

        const fullName = [agent?.nome, agent?.cognome].filter(Boolean).join(" ").trim();
        const code = String(agent?.codici?.agente ?? "").trim();
        labels.set(id, [code, fullName].filter(Boolean).join(" - ") || id);
    }

    return labels;
}

/** Indicizza i buyer per codice canonico mostrando anche il nome quando disponibile. */
export function buildAnalyticsBuyerLabels(buyers: BuyerDirectoryItem[]): Map<string, string> {
    const labels = new Map<string, string>();

    for (const buyer of buyers) {
        const code = String(buyer?.codici?.buyer ?? "").trim().toUpperCase();
        if (!code) continue;

        const fullName = [buyer?.nome, buyer?.cognome].filter(Boolean).join(" ").trim();
        labels.set(code, fullName ? `${code} - ${fullName}` : code);
    }

    return labels;
}

/** Converte una mappa di etichette in opzioni ordinate alfabeticamente per la UI. */
export function buildSortedAnalyticsOptions(labels: ReadonlyMap<string, string>): AnalyticsTextOption[] {
    return Array.from(labels.entries())
        .sort((left, right) => left[1].localeCompare(right[1], "it"))
        .map(([value, label]) => ({ value, label }));
}
