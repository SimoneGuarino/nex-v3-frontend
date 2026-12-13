import { fetchRegistryJson as FetchData } from "./registryRequest";
import { ensureTrailingSlash } from "../helpers/panelUtils";

export type CustomerProfileVocabularyKind = "NON_FOCELDA_BRAND" | "BRAND_CERTIFICATION";
export type CustomerProfileVocabularyEntry = {
    kind: CustomerProfileVocabularyKind;
    key: string;
    label: string;
    source?: "AS400_FOCELDA" | "SHARED";
};

function baseUrl(customerCode: string): string {
    const base = ensureTrailingSlash(import.meta.env.VITE_API_REGISTRY, "");
    if (!base) throw new Error("VITE_API_REGISTRY non configurato");
    return `${base}customers/${encodeURIComponent(customerCode)}/profile/vocabulary`;
}

export async function searchProfileVocabulary(
    customerCode: string,
    kind: CustomerProfileVocabularyKind,
    query: string,
    abortController?: AbortController
): Promise<{ items: CustomerProfileVocabularyEntry[]; as400Available: boolean }> {
    const qs = new URLSearchParams({ kind, q: query, limit: "20" });
    const response = await FetchData(`${baseUrl(customerCode)}?${qs}`, "GET", undefined, abortController);
    if (response?.success !== true || !Array.isArray(response?.data?.items)) throw new Error("Risposta catalogo non valida");
    return {
        items: response.data.items as CustomerProfileVocabularyEntry[],
        as400Available: response.data?.dataSources?.as400 !== "UNAVAILABLE",
    };
}

export async function createProfileVocabularyEntry(
    customerCode: string,
    kind: CustomerProfileVocabularyKind,
    label: string
): Promise<{ entry: CustomerProfileVocabularyEntry; created: boolean }> {
    const response = await FetchData(baseUrl(customerCode), "POST", { kind, label });
    if (response?.success !== true || !response.data?.entry?.label) throw new Error("Registrazione voce non riuscita");
    return response.data;
}
