import {
    normalizeCompetenceMonth,
    normalizeMonth,
    normalizeText,
    normalizeUpperText,
    normalizeYear,
} from "./queryNormalization";

type NullableText = string | number | null | undefined;

export type AbortRef = { current: AbortController | null };
export type AbortLike = AbortController | AbortRef;

/**
 * interfaccia comune per i filtri applicati ai pannelli kpi
 */
export interface ShippingCostsKpiQueryBase {
    year?: NullableText;
    anno?: NullableText;
    month?: NullableText;
    mese?: NullableText;
    competenceMonth?: NullableText;
    orderNumber?: NullableText;
    fbNumber?: NullableText;
    numeroFb?: NullableText;
    numeroFB?: NullableText;
    nfb?: NullableText;
    customerCode?: NullableText;
    codiceCliente?: NullableText;
    agentCode?: NullableText;
    codiceAgente?: NullableText;
    supplier?: NullableText;
}


/**
 * converte un valore a numero con fallback su 0
 * @param value 
 * @returns 
 */
export function toFiniteNumber(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * costruisce i params da inviare a ciascuna delle chiamate fetch dei kpi
 * @param query 
 * @param options 
 * @returns 
 */
export function buildShippingCostsKpiParams(
    query: ShippingCostsKpiQueryBase,
    options: { allowSupplier: boolean }
): URLSearchParams {
    const params = new URLSearchParams();

    const competenceMonth = normalizeCompetenceMonth(query?.competenceMonth);
    const normalizedYear =
        normalizeYear(query?.year ?? query?.anno) ??
        (competenceMonth ? competenceMonth.slice(0, 4) : null);
    const normalizedMonth =
        normalizeMonth(query?.month ?? query?.mese) ??
        (competenceMonth ? competenceMonth.slice(5, 7) : null);

    if (!normalizedYear) {
        throw new Error("Parametro obbligatorio mancante o non valido: year (YYYY) o competenceMonth (YYYY-MM)");
    }

    params.set("year", normalizedYear);

    if (normalizedMonth) {
        params.set("month", normalizedMonth);
    }

    const orderNumber = normalizeText(
        query?.orderNumber ??
        query?.fbNumber ??
        query?.numeroFb ??
        query?.numeroFB ??
        query?.nfb
    );
    if (orderNumber) {
        params.set("orderNumber", orderNumber);
    }

    const customerCode = normalizeText(query?.customerCode ?? query?.codiceCliente);
    if (customerCode) {
        params.set("customerCode", customerCode);
    }

    const agentCode = normalizeUpperText(query?.agentCode ?? query?.codiceAgente);
    if (agentCode) {
        params.set("agentCode", agentCode);
    }

    if (options.allowSupplier) {
        const supplier = normalizeUpperText(query?.supplier);
        if (supplier) {
            params.set("supplier", supplier);
        }
    }

    return params;
}
