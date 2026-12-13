import { FetchData } from "examples/Fetch";
import type { MatchedShippingCostItem } from "./matchedData";
import { buildShippingCostsListParams, ShippingCostsListQueryBase } from "./listShared";
import { normalizeOffset } from "./paginationShared";

type AbortRef = { current: AbortController | null };
type AbortLike = AbortController | AbortRef;

export type OrphanUnmatchedType = "ORPHAN_SUPPLIER_ROW";

// SupplierFileData espone soltanto le colonne naturali lette dal file del corriere.
export interface SupplierFileData {
    // originalFields mantiene nome, ordine e valore testuale di ogni colonna sorgente disponibile.
    originalFields: Record<string, string>;
    // commonFields identifica le chiavi condivise anche quando è filtrato un solo corriere.
    commonFields: string[];
}

// SupplierColumnCatalogItem descrive una colonna disponibile senza trasportare i valori delle fatture.
export interface SupplierColumnCatalogItem {
    // supplier identifica il corriere mostrato nel menu compatto dell'intestazione.
    supplier: string;
    // key individua il valore corrispondente dentro supplierFile.originalFields.
    key: string;
    // label contiene il testo visualizzato nell'intestazione della colonna.
    label: string;
    // order conserva la posizione originale del campo nel file del corriere.
    order: number;
}

export interface OrphanUnmatchedShippingCostItem extends MatchedShippingCostItem {
    // unmatchedType conserva la classificazione funzionale già usata dalla vista.
    unmatchedType?: OrphanUnmatchedType | string | null;
    // supplierFile contiene le colonne originali recuperate dalla riga normalizzata del corriere.
    supplierFile?: SupplierFileData | null;
}

export interface OrphanUnmatchedShippingCostsResponse {
    offset: number;
    limit: number;
    total: number;
    hasMore: boolean;
    items: OrphanUnmatchedShippingCostItem[];
}

// SupplierColumnCatalogResponse contiene il solo catalogo leggero restituito dal backend.
export interface SupplierColumnCatalogResponse {
    // items elenca supplier e intestazioni disponibili nel periodo selezionato.
    items: SupplierColumnCatalogItem[];
}

interface GetOrphanUnmatchedDataArgs {
    offset?: number;
    query?: ShippingCostsListQueryBase;
    abortController?: AbortLike;
}

export function getOrphanUnmatchedData({
    offset = 0,
    query,
    abortController,
}: GetOrphanUnmatchedDataArgs = {}): Promise<OrphanUnmatchedShippingCostsResponse> {
    const safeOffset = normalizeOffset(offset);
    const params = buildShippingCostsListParams(query, { allowAgentCode: false });
    params.set("offset", String(safeOffset));
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/orphan-unmatched?${params.toString()}`;

    return FetchData<OrphanUnmatchedShippingCostsResponse>(url, "GET", null, abortController);
}

// getOrphanSupplierColumnCatalog recupera i metadati necessari al menu senza caricare altre righe fattura.
export function getOrphanSupplierColumnCatalog(query?: ShippingCostsListQueryBase, abortController?: AbortLike): Promise<SupplierColumnCatalogResponse> {
    // I parametri riutilizzano periodo e fornitore già applicati alla tabella orphan.
    const params = buildShippingCostsListParams(query, { allowAgentCode: false });
    // La rotta columns restituisce soltanto corriere, intestazione e ordine.
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/orphan-unmatched/columns?${params.toString()}`;
    // FetchData mantiene autenticazione e cancellazione condivise con la lista paginata.
    return FetchData<SupplierColumnCatalogResponse>(url, "GET", null, abortController);
}
