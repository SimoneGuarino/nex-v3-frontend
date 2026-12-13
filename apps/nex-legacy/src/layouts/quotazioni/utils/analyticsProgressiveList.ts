/** Numero complessivo di entità mostrate alla prima apertura di una sezione. */
export const ANALYTICS_INITIAL_VISIBLE_ITEMS = 5;

/** Numero di entità aggiunte ogni volta che l'utente chiede altri risultati. */
export const ANALYTICS_LIST_PAGE_SIZE = 5;

/** Restituisce il prossimo limite senza superare il numero di risultati disponibili. */
export function getNextProgressiveListCount(current: number, total: number): number {
    return Math.min(total, current + ANALYTICS_LIST_PAGE_SIZE);
}

/**
 * Rimuove dalla lista il record già presentato come top.
 * La funzione evita che la stessa informazione venga mostrata due volte.
 */
export function excludeFeaturedAnalyticsItem<T extends { key: string }>(
    items: T[],
    featuredKey?: string,
): T[] {
    if (!featuredKey) return items;
    return items.filter((item) => item.key !== featuredKey);
}
