import { FetchData } from "examples/Fetch";
import { AbortLike, buildShippingCostsKpiParams, ShippingCostsKpiQueryBase } from "./kpiShared";

export interface CostiPerCorriereItem {
    supplier: string;
    costo_totale: number;
    numero_ordini_totali: number;
    costo_medio_per_ordine: number;
}

export interface CostiPerCorriereTotals {
    costo_totale: number;
    numero_ordini_totali: number;
    costo_medio_per_ordine: number;
}

export interface CostiPerCorriereResponse {
    items: CostiPerCorriereItem[];
    totals: CostiPerCorriereTotals;
}

export interface GetCostiPerCorriereDataArgs {
    query: Omit<ShippingCostsKpiQueryBase, "supplier">;
    abortController?: AbortLike;
}

export function getCostiPerCorriereData({
    query,
    abortController,
}: GetCostiPerCorriereDataArgs): Promise<CostiPerCorriereResponse> {
    const params = buildShippingCostsKpiParams(query, { allowSupplier: false });
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/kpis/costi-corriere?${params.toString()}`;

    return FetchData<CostiPerCorriereResponse>(url, "GET", null, abortController);
}

export const getKpiCostiPerCorriereData = getCostiPerCorriereData;
