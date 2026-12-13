/**
 * Cache LRU condivisa dalle Analytics Quotazioni.
 * Centralizza scadenza, promozione degli elementi letti e limite di memoria senza dipendere da React.
 */

/** Rappresenta un valore memorizzato insieme all'ultimo momento in cui e stato scritto o letto. */
export type AnalyticsCacheEntry<T> = {
    data: T;
    touchedAt: number;
};

/** Restituisce un valore non scaduto e lo promuove come elemento usato piu di recente. */
export function readAnalyticsCache<T>(
    cache: Map<string, AnalyticsCacheEntry<T>>,
    key: string,
    ttlMs = Number.POSITIVE_INFINITY,
    now = Date.now(),
): T | null {
    const entry = cache.get(key);
    if (!entry) return null;

    if (now - entry.touchedAt > ttlMs) {
        cache.delete(key);
        return null;
    }

    cache.delete(key);
    cache.set(key, { ...entry, touchedAt: now });
    return entry.data;
}

/** Inserisce un valore ed elimina gli elementi meno recenti prima di superare il limite. */
export function writeAnalyticsCache<T>(
    cache: Map<string, AnalyticsCacheEntry<T>>,
    key: string,
    data: T,
    maxEntries: number,
    now = Date.now(),
): void {
    cache.delete(key);
    cache.set(key, { data, touchedAt: now });

    while (cache.size > Math.max(1, maxEntries)) {
        const oldestKey = cache.keys().next().value;
        if (!oldestKey) return;
        cache.delete(oldestKey);
    }
}
