/**
 * Coordina una singola sezione Analytics tra cache, rete e stato React.
 * Mantiene lo stesso tipo dal payload API fino alla cache e alla sezione visualizzata.
 */
import type { Dispatch, SetStateAction } from "react";
import { isAbortError } from "utils/http/request";
import { toAnalyticsRequestError } from "../fetchdata/analytics";
import type { AnalyticsSectionState } from "../types/analytics";
import { beginAnalyticsCachedRequest } from "../utils/analyticsCachedRequest";
import { type AnalyticsCacheEntry, writeAnalyticsCache } from "../utils/analyticsLruCache";

type RunAnalyticsSectionRequestOptions<T> = {
    cache: Map<string, AnalyticsCacheEntry<T>>;
    cacheKey: string;
    cacheLimit: number;
    cacheTtlMs: number;
    datasetKey: object;
    force: boolean;
    load: (controller: AbortController) => Promise<T>;
    owner: AbortController;
    setState: Dispatch<SetStateAction<AnalyticsSectionState<T>>>;
};

/** Esegue cache, rete e aggiornamenti di stato conservando il tipo specifico della sezione. */
export async function runAnalyticsSectionRequest<T>({
    cache,
    cacheKey,
    cacheLimit,
    cacheTtlMs,
    datasetKey,
    force,
    load,
    owner,
    setState,
}: RunAnalyticsSectionRequestOptions<T>): Promise<void> {
    // L'invalidazione precede la cache, impedendo a una vecchia risposta di sovrascrivere il filtro corrente.
    const source = beginAnalyticsCachedRequest({
        datasetKey,
        owner,
        cache,
        cacheKey,
        force,
        ttlMs: cacheTtlMs,
    });

    if (source.source === "cache") {
        setState({ data: source.data, error: null, loaded: true, loading: false, unauthorized: false });
        return;
    }

    const { request } = source;
    setState((current) => ({ ...current, loading: true, error: null, unauthorized: false }));

    try {
        const response = await load(request.controller);
        if (!request.isCurrent()) return;

        writeAnalyticsCache(cache, cacheKey, response, cacheLimit);
        setState({ data: response, error: null, loaded: true, loading: false, unauthorized: false });
    } catch (error) {
        // Un annullamento rappresenta un cambio di contesto e non deve diventare un errore visibile.
        if (isAbortError(error) || !request.isCurrent()) return;

        const parsedError = toAnalyticsRequestError(error);
        setState({
            data: null,
            error: parsedError,
            loaded: true,
            loading: false,
            unauthorized: parsedError.status === 403,
        });
    } finally {
        request.dispose();
    }
}
