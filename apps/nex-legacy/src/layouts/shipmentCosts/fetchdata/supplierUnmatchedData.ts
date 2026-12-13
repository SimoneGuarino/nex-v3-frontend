import { FetchData } from "examples/Fetch";
import type { MatchedShippingCostItem } from "./matchedData";
import { buildShippingCostsListParams, ShippingCostsListQueryBase } from "./listShared";
import { normalizeOffset } from "./paginationShared";

type AbortRef = { current: AbortController | null };
type AbortLike = AbortController | AbortRef;

// La UI riceve dal backend una classificazione esplicita per entrambe le anomalie interne.
export type SupplierUnmatchedType =
    | "MISSING_SUPPLIER_MATCH"
    | "AS400_CARRIER_NOT_CONFIGURED"
    | "TRANSPORT_NOT_PAID_BY_FOCELDA";

export interface SupplierUnmatchedShippingCostItem extends MatchedShippingCostItem {
    unmatchedType?: SupplierUnmatchedType | string | null;
}

export interface SupplierUnmatchedShippingCostsResponse {
    offset: number;
    limit: number;
    total: number;
    hasMore: boolean;
    items: SupplierUnmatchedShippingCostItem[];
}

interface GetSupplierUnmatchedDataArgs {
    offset?: number;
    query?: ShippingCostsListQueryBase;
    abortController?: AbortLike;
}

export function getSupplierUnmatchedData({
    offset = 0,
    query,
    abortController,
}: GetSupplierUnmatchedDataArgs = {}): Promise<SupplierUnmatchedShippingCostsResponse> {
    const safeOffset = normalizeOffset(offset);
    const params = buildShippingCostsListParams(query);
    params.set("offset", String(safeOffset));
    // La nuova rotta include gli ordini interni dei vettori configurati e non configurati.
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/internal-unmatched?${params.toString()}`;

    return FetchData<SupplierUnmatchedShippingCostsResponse>(url, "GET", null, abortController);
}
