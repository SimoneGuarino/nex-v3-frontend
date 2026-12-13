import { FetchData } from "examples/Fetch";
import { AbortLike, buildShippingCostsKpiParams, ShippingCostsKpiQueryBase } from "./kpiShared";

export interface CostiPerAgenteItem {
    cod_agente: string;
    nome_agente: string;

    /**
     * Totale addebiti di trasporto al cliente usato dal KPI logistico esistente.
     * Nota: non coincide necessariamente con il fatturato commerciale dell'ordine.
     */
    totale_fatturato: number;
    totale_costo_effettivo: number;
    totale_costo_stimato: number;
    totale_differenza: number;

    /**
     * Campi opzionali introdotti per la vista commerciale aggregata.
     * Il BE logistics dovrebbe valorizzarli per ogni commerciale nel medesimo endpoint
     * /shipping-costs/kpis/costi-agente, mantenendoli additivi per retro-compatibilita.
     */
    fatturato?: number;
    totale_fatturato_business?: number;
    totale_fatturato_commerciale?: number;
    totale_venduto?: number;
    utile?: number;
    totale_utile?: number;
    utile_commerciale?: number;
    gross_profit?: number;
    margine?: number;
    margine_percentuale?: number;
    marginePercentuale?: number;
}

export interface CostiPerAgenteResponse {
    items: CostiPerAgenteItem[];
}

export interface GetCostiPerAgenteDataArgs {
    query: ShippingCostsKpiQueryBase;
    abortController?: AbortLike;
}

export function getCostiPerAgenteData({
    query,
    abortController,
}: GetCostiPerAgenteDataArgs): Promise<CostiPerAgenteResponse> {
    const params = buildShippingCostsKpiParams(query, { allowSupplier: true });
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/kpis/costi-agente?${params.toString()}`;

    return FetchData<CostiPerAgenteResponse>(url, "GET", null, abortController);
}

export const getKpiCostiPerAgenteData = getCostiPerAgenteData;
