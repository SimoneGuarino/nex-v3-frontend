/**
 * Coordina cache e concorrenza delle richieste Analytics.
 * Invalida sempre il dataset precedente prima di restituire un valore in cache o avviare la rete.
 */
import { beginDatasetRequest } from "utils/http/datasetRequest";
import type { AbortLike } from "utils/http/request";
import {
    type AnalyticsCacheEntry,
    readAnalyticsCache,
} from "./analyticsLruCache";

export type AnalyticsNetworkRequest = ReturnType<typeof beginDatasetRequest>;

type BeginAnalyticsCachedRequestOptions<T> = {
    datasetKey: object;
    owner?: AbortLike;
    cache: Map<string, AnalyticsCacheEntry<T>>;
    cacheKey: string;
    force?: boolean;
    ttlMs?: number;
};

type AnalyticsCachedRequestResult<T> =
    | { source: "cache"; data: T }
    | { source: "network"; request: AnalyticsNetworkRequest };

/** Invalida il lavoro precedente e decide in modo atomico se usare cache o rete. */
export function beginAnalyticsCachedRequest<T>({
    datasetKey,
    owner,
    cache,
    cacheKey,
    force = false,
    ttlMs,
}: BeginAnalyticsCachedRequestOptions<T>): AnalyticsCachedRequestResult<T> {
    // La sostituzione avviene prima della cache: una risposta precedente non puo piu aggiornare il chiamante.
    const request = beginDatasetRequest(datasetKey, owner, true);
    const cached = force ? null : readAnalyticsCache(cache, cacheKey, ttlMs);

    if (cached !== null) {
        // La lettura in cache non usa il controller appena creato, che viene quindi rilasciato immediatamente.
        request.dispose();
        return { source: "cache", data: cached };
    }

    return { source: "network", request };
}
