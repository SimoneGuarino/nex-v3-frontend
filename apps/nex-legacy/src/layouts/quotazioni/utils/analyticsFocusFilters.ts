/**
 * Trasformazioni pure dei filtri rapidi delle Analytics Quotazioni.
 * Il modulo centralizza normalizzazione, toggle e costruzione dei chip senza dipendere da React o dalla rete.
 */

import type {
    AnalyticsFiltersDraft,
    AnalyticsFocusChip,
    AnalyticsFocusFilterInput,
    AppliedAnalyticsFilters,
} from "../types/analytics";
import { toAnalyticsDraftFilters } from "./analytics";

type FocusFilterMutation = "toggle" | "remove";
type AnalyticsFocusFilterLike = AnalyticsFocusFilterInput | AnalyticsFocusChip;

/** Converte codici buyer e brand nella forma canonica usata dal backend. */
function toUppercaseValue(value: string): string {
    return String(value ?? "").trim().toUpperCase();
}

/** Aggiorna una selezione testuale senza mutare l'array ricevuto. */
function mutateStringSelection(
    values: string[],
    rawValue: string,
    mutation: FocusFilterMutation,
    transform: (value: string) => string = (value) => value.trim(),
): string[] | null {
    const normalized = transform(String(rawValue ?? ""));
    if (!normalized) return null;

    if (mutation === "remove") {
        return values.filter((value) => value !== normalized);
    }

    return values.includes(normalized)
        ? values.filter((value) => value !== normalized)
        : [...values, normalized];
}

/** Applica toggle o rimozione a un filtro rapido e restituisce una nuova bozza valida. */
export function mutateAnalyticsFocusFilter(
    appliedFilters: AppliedAnalyticsFilters,
    filter: AnalyticsFocusFilterLike,
    mutation: FocusFilterMutation,
): AnalyticsFiltersDraft | null {
    const nextDraft = toAnalyticsDraftFilters(appliedFilters);

    if (filter.kind === "customer") {
        const code = String(filter.value ?? "").trim();
        if (!code) return null;

        const exists = nextDraft.customerSelections.some((item) => item.codiceCliente === code);
        nextDraft.customerSelections = mutation === "remove" || exists
            ? nextDraft.customerSelections.filter((item) => item.codiceCliente !== code)
            : [
                ...nextDraft.customerSelections,
                {
                    id: code,
                    codiceCliente: code,
                    ragioneSociale: String(
                        ("ragioneSociale" in filter ? filter.ragioneSociale : undefined) ?? filter.label ?? "",
                    ).trim(),
                },
            ];
        return nextDraft;
    }

    const transform = filter.kind === "buyer" || filter.kind === "brand"
        ? toUppercaseValue
        : undefined;
    let currentValues: string[];

    if (filter.kind === "tipologia") currentValues = nextDraft.tipologie;
    else if (filter.kind === "agent") currentValues = nextDraft.agentIds;
    else if (filter.kind === "buyer") currentValues = nextDraft.buyerCodes;
    else currentValues = nextDraft.brands;

    const nextValues = mutateStringSelection(currentValues, filter.value, mutation, transform);
    if (!nextValues) return null;

    if (filter.kind === "tipologia") nextDraft.tipologie = nextValues as AnalyticsFiltersDraft["tipologie"];
    else if (filter.kind === "agent") nextDraft.agentIds = nextValues;
    else if (filter.kind === "buyer") nextDraft.buyerCodes = nextValues;
    else nextDraft.brands = nextValues;

    return nextDraft;
}

/** Rimuove tutte le dimensioni di focus conservando periodo, granularità e soglia. */
export function clearAnalyticsFocusFilterValues(appliedFilters: AppliedAnalyticsFilters): AnalyticsFiltersDraft {
    const nextDraft = toAnalyticsDraftFilters(appliedFilters);
    nextDraft.tipologie = [];
    nextDraft.agentIds = [];
    nextDraft.customerSelections = [];
    nextDraft.buyerCodes = [];
    nextDraft.brands = [];
    return nextDraft;
}

/** Verifica se un filtro rapido e già presente nei filtri applicati. */
export function isAnalyticsFocusFilterActive(
    appliedFilters: AppliedAnalyticsFilters,
    filter: AnalyticsFocusFilterInput,
): boolean {
    if (filter.kind === "tipologia") return appliedFilters.tipologie.includes(filter.value);
    if (filter.kind === "agent") return appliedFilters.agentIds.includes(String(filter.value ?? "").trim());
    if (filter.kind === "customer") {
        return appliedFilters.customerCodes.some((customer) => customer.code === String(filter.value ?? "").trim());
    }
    if (filter.kind === "buyer") return appliedFilters.buyerCodes.includes(toUppercaseValue(filter.value));
    return appliedFilters.brands.includes(toUppercaseValue(filter.value));
}

/** Costruisce i chip visibili usando le etichette anagrafiche già disponibili. */
export function buildAnalyticsFocusChips(
    appliedFilters: AppliedAnalyticsFilters,
    agentLabelById: ReadonlyMap<string, string>,
    buyerLabelByCode: ReadonlyMap<string, string>,
): AnalyticsFocusChip[] {
    return [
        ...appliedFilters.tipologie.map((value) => ({
            key: `tipologia:${value}`,
            kind: "tipologia" as const,
            value,
            label: value.replaceAll("_", " "),
        })),
        ...appliedFilters.agentIds.map((value) => ({
            key: `agent:${value}`,
            kind: "agent" as const,
            value,
            label: agentLabelById.get(value) ?? value,
        })),
        ...appliedFilters.customerCodes.map((customer) => ({
            key: `customer:${customer.code}`,
            kind: "customer" as const,
            value: customer.code,
            label: customer.label || customer.code,
        })),
        ...appliedFilters.buyerCodes.map((value) => ({
            key: `buyer:${value}`,
            kind: "buyer" as const,
            value,
            label: buyerLabelByCode.get(value) ?? value,
        })),
        ...appliedFilters.brands.map((value) => ({
            key: `brand:${value}`,
            kind: "brand" as const,
            value,
            label: value,
        })),
    ];
}
