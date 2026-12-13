import { FetchData } from "examples/Fetch";
import { AbortLike, buildShippingCostsKpiParams, ShippingCostsKpiQueryBase } from "./kpiShared";

export interface CostiPerClienteItem {
    codice_cliente: string;
    ragione_sociale: string;
    totale_real: number;
    totale_nolo: number;
    totale_ttras: number;
    totale_diff: number;
    numero_ordini: number;
}

export interface CostiPerClienteResponse {
    items: CostiPerClienteItem[];
}

export interface GetCostiPerClienteDataArgs {
    query: ShippingCostsKpiQueryBase;
    abortController?: AbortLike;
}

export function getCostiPerClienteData({
    query,
    abortController,
}: GetCostiPerClienteDataArgs): Promise<CostiPerClienteResponse> {
    const params = buildShippingCostsKpiParams(query, { allowSupplier: true });
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/kpis/costi-cliente?${params.toString()}`;

    return FetchData<CostiPerClienteResponse>(url, "GET", null, abortController);
}

export const getKpiCostiPerClienteData = getCostiPerClienteData;
