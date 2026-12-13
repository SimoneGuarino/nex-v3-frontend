import {
    normalizeCompetenceMonth,
    normalizeMonth,
    normalizeText,
    normalizeUpperText,
    normalizeYear,
} from "./queryNormalization";

type NullableText = string | number | null | undefined;
const SORT_DIRECTION_ASC = "asc";
const SORT_DIRECTION_DESC = "desc";

export type ShippingCostsSortDirection = typeof SORT_DIRECTION_ASC | typeof SORT_DIRECTION_DESC;

/**
 * interfaccia comune per i filtri applicati alle varie chiamate "list"
 */
export interface ShippingCostsListQueryBase {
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
    supplier?: NullableText;
    corriere?: NullableText;
    agentCode?: NullableText;
    codiceAgente?: NullableText;
    sortField?: NullableText;
    sortDirection?: NullableText;
}

/**
 * normalizza la sort direction
 */
function normalizeSortDirection(value: NullableText): ShippingCostsSortDirection | null {
    const normalized = normalizeText(value).toLowerCase();

    if (!normalized) return null;
    if (["asc", "ascending", "1"].includes(normalized)) return SORT_DIRECTION_ASC;
    if (["desc", "descending", "-1"].includes(normalized)) return SORT_DIRECTION_DESC;

    return null;
}

/**
 * costruisce i params da inviare a ciascuna delle chiamate fetch delle list
 * @param query 
 * @param options 
 * @returns 
 */
export function buildShippingCostsListParams(
    query: ShippingCostsListQueryBase = {},
    options: {
        allowAgentCode?: boolean;
    } = {}
): URLSearchParams {
    const params = new URLSearchParams();
    const allowAgentCode = options.allowAgentCode ?? true;

    const competenceMonth = normalizeCompetenceMonth(query?.competenceMonth);
    const normalizedYear =
        normalizeYear(query?.year ?? query?.anno) ??
        (competenceMonth ? competenceMonth.slice(0, 4) : null);
    const normalizedMonth =
        normalizeMonth(query?.month ?? query?.mese) ??
        (competenceMonth ? competenceMonth.slice(5, 7) : null);

    if (normalizedYear) {
        params.set("year", normalizedYear);
    }

    if (normalizedYear && normalizedMonth) {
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

    const supplier = normalizeUpperText(query?.supplier ?? query?.corriere);
    if (supplier) {
        params.set("supplier", supplier);
    }

    if (allowAgentCode) {
        const agentCode = normalizeUpperText(query?.agentCode ?? query?.codiceAgente);
        if (agentCode) {
            params.set("agentCode", agentCode);
        }
    }

    const sortField = normalizeText(query?.sortField);
    if (sortField) {
        params.set("sortField", sortField);
    }

    const sortDirection = normalizeSortDirection(query?.sortDirection);
    if (sortDirection) {
        params.set("sortDirection", sortDirection);
    }

    return params;
}
