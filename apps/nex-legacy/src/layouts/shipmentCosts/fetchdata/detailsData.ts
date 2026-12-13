import { FetchData } from "examples/Fetch";
import type { MatchedShippingCostItem } from "./matchedData";

type AbortRef = { current: AbortController | null };
type AbortLike = AbortController | AbortRef;

export type ShippingCostUnmatchedType = "MISSING_SUPPLIER_MATCH" | "ORPHAN_SUPPLIER_ROW" | "TRANSPORT_NOT_PAID_BY_FOCELDA";
export type ShippingCostPresentIn = "internal_orders" | "normalized_rows";

export interface ShippingCostInternalOrder {
    _id?: string;
    internalOrderId?: string;
    supplier?: string | null;
    carrierCode?: string | null;
    competenceMonth?: string | null;
    orderNumber?: string | null;
    nolo?: number | null;
    valoreTrasporto?: number | null;
    commerciale?: string | null;
    codiceCliente?: string | null;
    tipoDocumento?: string | null;
    canaleVenditaScorte?: string | null;
    ragioneSocialeCliente?: string | null;
    codiceAgente?: string | null;
    descrizioneAgente?: string | null;
    dataOrdine?: string | null;
    codiceMagazzino?: string | null;
    codiceModalitaPagamento?: string | null;
    numeroBolla?: string | null;
    dataBolla?: string | null;
    numeroFattura?: string | null;
    dataFattura?: string | null;
    valoreContrassegno?: number | null;
    valtotTotale?: number | null;
    codiceModalitaSpedizione?: string | null;
    codiceModalitaConsegna?: string | null;
    pesoKg?: number | null;
    volumeM3?: number | null;
    colli?: number | null;
    contrassegno?: string | null;
    utenteUltimaManutenzione?: string | null;
    areaGeografica?: string | null;
    localitaCliente?: string | null;
    provinciaCliente?: string | null;
    percentualeScontoTrasporto?: number | null;
    valoreTrasportoIntero?: number | null;
    valoreTrasportoPercentuale?: number | null;
    sourceRows?: number | null;
    source?: string | null;
    generatedAt?: string | Date | null;
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
    [key: string]: unknown;
}

export interface ShippingCostNormalizedRow {
    _id?: string;
    normalizedRowId?: string;
    supplier?: string | null;
    competenceMonth?: string | null;
    slot?: string | null;
    ingestionId?: string | null;
    executionId?: string | null;
    orderNumber?: string | null;
    realCost?: number | null;
    normalizedPayload?: Record<string, unknown>;
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
    [key: string]: unknown;
}

export interface ShippingCostDetailsResponse {
    orderNumber: string;
    supplier: string;
    competenceMonth: string;
    matchStatus: "MATCHED" | "UNMATCHED" | "PARTIAL" | string;
    unmatchedType: ShippingCostUnmatchedType | null;
    presentIn: ShippingCostPresentIn[];
    reconciliation: MatchedShippingCostItem;
    internalOrder: ShippingCostInternalOrder | null;
    normalizedRows: ShippingCostNormalizedRow[];
}

export interface GetShippingCostDetailsDataArgs {
    orderNumber: string;
    supplier?: string | null;
    competenceMonth?: string | null;
    abortController?: AbortLike;
}

function normalizeText(value?: string | null): string {
    return String(value ?? "").trim();
}

export function getShippingCostDetailsData({
    orderNumber,
    supplier,
    competenceMonth,
    abortController,
}: GetShippingCostDetailsDataArgs): Promise<ShippingCostDetailsResponse> {
    const safeOrderNumber = normalizeText(orderNumber);

    if (!safeOrderNumber) {
        return Promise.reject(new Error("Parametro obbligatorio mancante: orderNumber"));
    }

    const params = new URLSearchParams();
    params.set("orderNumber", safeOrderNumber);

    const safeSupplier = normalizeText(supplier);
    if (safeSupplier) params.set("supplier", safeSupplier);

    const safeCompetenceMonth = normalizeText(competenceMonth);
    if (safeCompetenceMonth) params.set("competenceMonth", safeCompetenceMonth);

    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/details?${params.toString()}`;

    return FetchData<ShippingCostDetailsResponse>(url, "GET", null, abortController);
}

export const getDetailsData = getShippingCostDetailsData;
