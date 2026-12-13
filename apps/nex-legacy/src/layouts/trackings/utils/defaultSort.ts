import type { HeaderSortPayload } from "../types";

/** Di default mostra gli ordini FB piu recenti, indipendentemente dall'anno fattura. */
export const TRACKINGS_DEFAULT_SORT: Readonly<HeaderSortPayload> = {
    columnKey: "DATA_ORDINE_FB",
    sortDirection: 2,
};

/**
 * Header: 0=reset, 1=ASC, 2=DESC.
 * Quando e' gia' selezionato l'ordinamento di default DESC, il click successivo
 * deve passare a ASC e non rieseguire lo stesso sort nascosto.
 */
export function resolveTrackingSortChange(
    requested: HeaderSortPayload,
    current: HeaderSortPayload
): HeaderSortPayload {
    if (requested.sortDirection !== 0) return requested;

    const isDefaultColumn = String(requested.columnKey).trim().toUpperCase() === TRACKINGS_DEFAULT_SORT.columnKey &&
        String(current.columnKey).trim().toUpperCase() === TRACKINGS_DEFAULT_SORT.columnKey &&
        current.sortDirection === 2;

    return isDefaultColumn
        ? { ...TRACKINGS_DEFAULT_SORT, sortDirection: 1 }
        : { ...TRACKINGS_DEFAULT_SORT };
}
