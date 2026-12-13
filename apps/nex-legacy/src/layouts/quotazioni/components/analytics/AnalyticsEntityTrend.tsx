/**
 * Miglioramento della Fase 2 dedicato all'andamento di agenti, buyer e clienti.
 *
 * Il modulo carica la Panoramica limitata alla sola entità selezionata e mostra
 * il relativo grafico nel SidePanelShell della sezione o della Panoramica. La dashboard principale non cambia
 * filtri e non viene ricaricata durante questo approfondimento locale.
 */
import { FDButton } from "@nex/fd-ui";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { getQuotationsAnalyticsSummary, toAnalyticsRequestError } from "../../fetchdata/analytics";
import type {
    AnalyticsSectionError,
    AppliedAnalyticsFilters,
    SummaryResponse,
} from "../../types/analytics";
import { fillSparseSummarySeries, formatAnalyticsPeriodLabel } from "../../utils/analytics";
import {
    buildAnalyticsEntityFilters,
    type AnalyticsTrendEntityKind,
} from "../../utils/analyticsEntityDetail";
import { hasSummarySeriesActivity } from "../../utils/analyticsPerformance";
import {
    type AnalyticsCacheEntry,
    writeAnalyticsCache,
} from "../../utils/analyticsLruCache";
import {
    beginAnalyticsCachedRequest,
    type AnalyticsNetworkRequest,
} from "../../utils/analyticsCachedRequest";
import { AnalyticsErrorMessage, AnalyticsNotice, AnalyticsTrendChart } from "./shared";

// Il limite evita che una lunga sessione conservi in memoria un numero crescente di serie temporali.
const ANALYTICS_ENTITY_TREND_CACHE_LIMIT = 20;

/** Stato minimo richiesto dalla presentazione del grafico nel pannello. */
export type AnalyticsEntityTrendState = {
    data: SummaryResponse | null;
    error: AnalyticsSectionError | null;
    loading: boolean;
    retry: () => void;
};

type UseAnalyticsEntityTrendOptions = {
    entityKind: AnalyticsTrendEntityKind;
    entityKey: string | null;
    appliedFilters: AppliedAnalyticsFilters;
    includeMinRequestedRows: boolean;
};

/**
 * Recupera la serie dell'entità soltanto quando viene aperto il pannello.
 * Cache, annullamento e controllo di sequenza evitano richieste duplicate e risposte obsolete.
 */
export function useAnalyticsEntityTrend({
    entityKind,
    entityKey,
    appliedFilters,
    includeMinRequestedRows,
}: UseAnalyticsEntityTrendOptions): AnalyticsEntityTrendState {
    // La cache vive insieme alla sezione e sopravvive alla chiusura del pannello laterale.
    const cacheRef = useRef<Map<string, AnalyticsCacheEntry<SummaryResponse>>>(new Map());
    // La chiave stabile identifica il dataset locale condiviso dalle selezioni successive del pannello.
    const datasetKeyRef = useRef<object>({});
    // Il riferimento permette alla chiusura del pannello di interrompere il solo caricamento locale attivo.
    const activeRequestRef = useRef<AnalyticsNetworkRequest | null>(null);
    // I dati restano separati dallo stato principale della dashboard.
    const [data, setData] = useState<SummaryResponse | null>(null);
    // Il caricamento comunica che il grafico locale e in preparazione.
    const [loading, setLoading] = useState(false);
    // L'errore locale non nasconde o invalida le metriche gia disponibili dell'entità.
    const [error, setError] = useState<AnalyticsSectionError | null>(null);

    // Una chiave stabile identifica esattamente entità, periodo e filtri usati dalla richiesta.
    const requestKey = useMemo(() => JSON.stringify({
        entityKind,
        entityKey,
        appliedFilters,
        includeMinRequestedRows,
    }), [appliedFilters, entityKey, entityKind, includeMinRequestedRows]);

    // La funzione condivisa gestisce sia il primo caricamento sia il tentativo manuale dopo un errore.
    const load = useCallback(async (force = false) => {
        // Senza una selezione il pannello non deve avviare richieste.
        if (!entityKey) return;

        // La coordinazione condivisa invalida il trend precedente prima di controllare la cache.
        const source = beginAnalyticsCachedRequest({
            datasetKey: datasetKeyRef.current,
            cache: cacheRef.current,
            cacheKey: requestKey,
            force,
        });
        if (source.source === "cache") {
            activeRequestRef.current = null;
            setData(source.data);
            setError(null);
            setLoading(false);
            return;
        }

        const { request } = source;
        activeRequestRef.current = request;
        const { controller } = request;
        const scopedFilters = buildAnalyticsEntityFilters(appliedFilters, entityKind, entityKey);

        setData(null);
        setError(null);
        setLoading(true);

        try {
            // L'endpoint Summary esistente fornisce la serie coerente con la panoramica storica.
            const response = await getQuotationsAnalyticsSummary(scopedFilters, controller, {
                includeMinRequestedRows,
            });
            // I bucket mancanti vengono ricostruiti per conservare una sequenza temporale corretta.
            const normalizedResponse = fillSparseSummarySeries(response);
            // Una risposta superata o annullata non deve aggiornare il pannello corrente.
            if (!request.isCurrent()) return;

            // Rimuove il risultato meno recente prima di superare il limite concordato.
            writeAnalyticsCache(cacheRef.current, requestKey, normalizedResponse, ANALYTICS_ENTITY_TREND_CACHE_LIMIT);
            setData(normalizedResponse);
            setError(null);
            setLoading(false);
        } catch (requestError) {
            // L'annullamento e un normale cambio di contesto e non viene mostrato come errore.
            if (!request.isCurrent()) return;
            setData(null);
            setError(toAnalyticsRequestError(requestError));
            setLoading(false);
        } finally {
            request.dispose();
            if (activeRequestRef.current === request) {
                activeRequestRef.current = null;
            }
        }
    }, [appliedFilters, entityKey, entityKind, includeMinRequestedRows, requestKey]);

    useEffect(() => {
        // L'apertura o il cambio dell'entita avvia il caricamento isolato del relativo andamento.
        void load(false);
        return () => {
            // La chiusura del pannello libera subito la richiesta non piu necessaria.
            activeRequestRef.current?.controller.abort();
            activeRequestRef.current?.dispose();
            activeRequestRef.current = null;
        };
    }, [load]);

    // Il retry forza una nuova richiesta senza eliminare gli altri risultati dalla cache.
    const retry = useCallback(() => {
        void load(true);
    }, [load]);

    return { data, error, loading, retry };
}

type AnalyticsEntityTrendProps = {
    entityLabel: string;
    state: AnalyticsEntityTrendState;
};

/** Mostra l'andamento locale con gli stessi controlli Volumi/Valori della Panoramica. */
export function AnalyticsEntityTrend({ entityLabel, state }: AnalyticsEntityTrendProps) {
    // Ogni apertura parte dai volumi, la lettura piu immediata per un dettaglio operativo.
    const [chartMode, setChartMode] = useState<"volume" | "value">("volume");
    // L'identificatore collega il titolo alla regione del grafico per l'accessibilita.
    const titleId = useId();

    if (state.loading) {
        return <AnalyticsNotice kind="loading" title="Caricamento andamento" message={`Sto preparando il grafico di ${entityLabel}.`} compact />;
    }

    if (state.error) {
        return <AnalyticsErrorMessage error={state.error} onRetry={state.retry} />;
    }

    if (!state.data) return null;

    // Il periodo conferma che il grafico usa lo stesso intervallo della dashboard.
    const periodLabel = formatAnalyticsPeriodLabel(state.data.period.from, state.data.period.to);
    // Un grafico interamente piatto non aggiunge informazioni e viene sostituito da un messaggio esplicito.
    const hasActivity = state.data.series.some(hasSummarySeriesActivity);

    if (!hasActivity) {
        return <AnalyticsNotice kind="empty" title="Nessun andamento disponibile" message={`Nel periodo selezionato non risultano attivita per ${entityLabel}.`} compact />;
    }

    return (
        <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60" aria-labelledby={titleId}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h3 id={titleId} className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">Andamento nel tempo</h3>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{periodLabel} · dati limitati a {entityLabel}</p>
                </div>
                <div className="flex shrink-0 rounded-lg border border-neutral-200 bg-neutral-50 p-1 dark:border-neutral-800 dark:bg-neutral-950" role="group" aria-label="Metrica del grafico">
                    <FDButton size="small" radius="md" color={chartMode === "volume" ? "primary" : "neutral"} variant={chartMode === "volume" ? "soft" : "text"} aria-pressed={chartMode === "volume"} onClick={() => setChartMode("volume")}>Volumi</FDButton>
                    <FDButton size="small" radius="md" color={chartMode === "value" ? "primary" : "neutral"} variant={chartMode === "value" ? "soft" : "text"} aria-pressed={chartMode === "value"} onClick={() => setChartMode("value")}>Valori</FDButton>
                </div>
            </div>
            <div className="mt-4 min-w-0">
                <AnalyticsTrendChart
                    granularity={state.data.period.granularity}
                    mode={chartMode}
                    series={state.data.series}
                    height={220}
                />
            </div>
        </section>
    );
}
