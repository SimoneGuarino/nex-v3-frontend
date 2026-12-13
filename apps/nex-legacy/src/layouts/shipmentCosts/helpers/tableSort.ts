import type { ShippingCostsSortDirection } from "../fetchdata/listShared";

export type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

export type ShippingCostsTableSort = {
    sortField?: string;
    sortDirection?: ShippingCostsSortDirection;
};

export const DEFAULT_SHIPMENT_TABLE_SORT_STATE: HeaderSortPayload = {
    columnKey: "",
    sortDirection: 0,
};

function normalizeSortToken(value: unknown): string {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

/**
 * gestisce il sort delle colonne in modo che la sort direction e la colonna siano
 * inviate sempre correttamente.
 * @param sort 
 * @param sortFieldByColumnKey 
 * @returns 
 */
export function normalizeShipmentTableSort(
    sort: HeaderSortPayload,
    sortFieldByColumnKey: Record<string, string>
): ShippingCostsTableSort {
    const rawColumnKey = String(sort.columnKey ?? "").trim();
    const normalizedColumnKey = normalizeSortToken(rawColumnKey);

    const field =
        sortFieldByColumnKey[rawColumnKey] ??
        sortFieldByColumnKey[normalizedColumnKey];

    if (!field) {
        return {};
    }

    if (sort.sortDirection === 1) {
        return { sortField: field, sortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { sortField: field, sortDirection: "desc" };
    }

    return {};
}
