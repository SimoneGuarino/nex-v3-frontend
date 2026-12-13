/**
 * P1 performance: i soggetti coinvolti nel cliente non fanno piu parte della Summary.
 * Vengono recuperati soltanto quando il pannello cliente e aperto, mantenendo cache e abort locali.
 */
import { FDButton } from "@nex/fd-ui";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
    getQuotationsAnalyticsCustomerParticipants,
    toAnalyticsRequestError,
} from "../../fetchdata/analytics";
import type {
    AnalyticsSectionError,
    AppliedAnalyticsFilters,
    CustomerParticipantsResponse,
} from "../../types/analytics";
import { buildAnalyticsEntityFilters } from "../../utils/analyticsEntityDetail";
import {
    type AnalyticsCacheEntry,
    writeAnalyticsCache,
} from "../../utils/analyticsLruCache";
import {
    beginAnalyticsCachedRequest,
    type AnalyticsNetworkRequest,
} from "../../utils/analyticsCachedRequest";
import { AnalyticsErrorMessage, AnalyticsNotice, analyticsFormatters } from "./shared";

const CUSTOMER_PARTICIPANTS_LIMIT = 5;
const CUSTOMER_PARTICIPANTS_CACHE_LIMIT = 20;

type CustomerParticipantItem = {
    key: string;
    label: string;
    value: string;
    helper: string;
};

type CustomerParticipantGroup = {
    key: "agents" | "buyers" | "brands";
    title: string;
    description: string;
    emptyMessage: string;
    items: CustomerParticipantItem[];
};

type AnalyticsCustomerParticipantsProps = {
    customerCode: string | null;
    appliedFilters: AppliedAnalyticsFilters;
    includeMinRequestedRows: boolean;
};

type CustomerParticipantsState = {
    data: CustomerParticipantsResponse | null;
    error: AnalyticsSectionError | null;
    loading: boolean;
    retry: () => void;
};

/** Costruisce soltanto i gruppi che il backend dichiara disponibili per le capability correnti. */
function buildParticipantGroups(data: CustomerParticipantsResponse): CustomerParticipantGroup[] {
    const groups: CustomerParticipantGroup[] = [];

    if (data.availability.agents) {
        groups.push({
            key: "agents",
            title: "Agenti coinvolti",
            description: "Valore collegato e risultati delle quotazioni gestite.",
            emptyMessage: "Nessun agente disponibile per questo cliente.",
            items: data.agents.map((agent) => ({
                key: agent.agentId,
                label: agent.label,
                value: analyticsFormatters.currency(agent.linkedQuotedValue),
                helper: `${analyticsFormatters.integer(agent.createdQuotes)} quotazioni · ${analyticsFormatters.percent(agent.winRate)} win rate`,
            })),
        });
    }

    if (data.availability.buyers) {
        groups.push({
            key: "buyers",
            title: "Buyer coinvolti",
            description: "Valore collegato e conversione delle righe assegnate.",
            emptyMessage: "Nessun buyer disponibile per questo cliente.",
            items: data.buyers.map((buyer) => ({
                key: buyer.buyerCode,
                label: buyer.label,
                value: analyticsFormatters.currency(buyer.linkedQuotedValue),
                helper: `${analyticsFormatters.integer(buyer.completedRows)}/${analyticsFormatters.integer(buyer.assignedRows)} righe · ${analyticsFormatters.percent(buyer.linkedConversionRate)} conversione`,
            })),
        });
    }

    if (data.availability.brands) {
        groups.push({
            key: "brands",
            title: "Brand coinvolti",
            description: "Valore collegato e conversione delle righe richieste.",
            emptyMessage: "Nessun brand disponibile per questo cliente.",
            items: data.brands.map((brand) => ({
                key: brand.brand,
                label: brand.brand,
                value: analyticsFormatters.currency(brand.linkedQuotedValue),
                helper: `${analyticsFormatters.integer(brand.completedRows)}/${analyticsFormatters.integer(brand.requestedRows)} righe · ${analyticsFormatters.percent(brand.linkedConversionRate)} conversione`,
            })),
        });
    }

    return groups;
}

/**
 * Recupera i partecipanti soltanto per il cliente aperto nel side panel.
 * La cache e locale al pannello e non invalida la Summary o le sezioni Agenti/Buyer/Brand globali.
 */
function useAnalyticsCustomerParticipants({
    customerCode,
    appliedFilters,
    includeMinRequestedRows,
}: AnalyticsCustomerParticipantsProps): CustomerParticipantsState {
    const cacheRef = useRef<Map<string, AnalyticsCacheEntry<CustomerParticipantsResponse>>>(new Map());
    const datasetKeyRef = useRef<object>({});
    const activeRequestRef = useRef<AnalyticsNetworkRequest | null>(null);
    const [data, setData] = useState<CustomerParticipantsResponse | null>(null);
    const [error, setError] = useState<AnalyticsSectionError | null>(null);
    const [loading, setLoading] = useState(false);

    const requestKey = useMemo(() => JSON.stringify({
        customerCode,
        appliedFilters,
        includeMinRequestedRows,
    }), [appliedFilters, customerCode, includeMinRequestedRows]);

    const load = useCallback(async (force = false) => {
        if (!customerCode) return;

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
        const scopedFilters = buildAnalyticsEntityFilters(appliedFilters, "customer", customerCode);

        setData(null);
        setError(null);
        setLoading(true);

        try {
            const response = await getQuotationsAnalyticsCustomerParticipants(
                scopedFilters,
                request.controller,
                { includeMinRequestedRows },
            );
            if (!request.isCurrent()) return;

            writeAnalyticsCache(cacheRef.current, requestKey, response, CUSTOMER_PARTICIPANTS_CACHE_LIMIT);
            setData(response);
            setError(null);
            setLoading(false);
        } catch (requestError) {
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
    }, [appliedFilters, customerCode, includeMinRequestedRows, requestKey]);

    useEffect(() => {
        if (!customerCode) {
            setData(null);
            setError(null);
            setLoading(false);
            return undefined;
        }

        void load(false);
        return () => {
            activeRequestRef.current?.controller.abort();
            activeRequestRef.current?.dispose();
            activeRequestRef.current = null;
        };
    }, [customerCode, load]);

    const retry = useCallback(() => {
        void load(true);
    }, [load]);

    return { data, error, loading, retry };
}

/** Mostra i principali soggetti collegati al cliente senza appesantire la Summary globale. */
export function AnalyticsCustomerParticipants(props: AnalyticsCustomerParticipantsProps) {
    const titleId = useId();
    const listsId = useId();
    const state = useAnalyticsCustomerParticipants(props);
    const [expandedGroups, setExpandedGroups] = useState<Record<CustomerParticipantGroup["key"], boolean>>({ agents: false, buyers: false, brands: false });
    const groups = useMemo(() => state.data ? buildParticipantGroups(state.data) : [], [state.data]);

    useEffect(() => {
        setExpandedGroups({ agents: false, buyers: false, brands: false });
    }, [props.customerCode]);

    if (!props.customerCode) return null;
    if (state.loading && !state.data) {
        return <AnalyticsNotice kind="loading" title="Caricamento soggetti coinvolti" message="Sto preparando agenti, buyer e brand del cliente." compact />;
    }
    if (state.error) {
        return <AnalyticsErrorMessage error={state.error} onRetry={state.retry} />;
    }
    if (!state.data) return null;

    return (
        <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60" aria-labelledby={titleId}>
            <h3 id={titleId} className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">Soggetti coinvolti</h3>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                Principali soggetti collegati alle quotazioni del cliente nel periodo selezionato. I dati vengono caricati solo all'apertura del dettaglio.
            </p>

            <div className="mt-4 flex min-w-0 flex-col gap-3">
                {groups.map((group) => {
                    const visibleItems = expandedGroups[group.key] ? group.items : group.items.slice(0, CUSTOMER_PARTICIPANTS_LIMIT);
                    const canToggle = group.items.length > CUSTOMER_PARTICIPANTS_LIMIT;
                    const listId = `${listsId}-${group.key}`;

                    return (
                        <article key={group.key} className="min-w-0 rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-950/55">
                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <h4 className="text-xs font-bold text-neutral-950 dark:text-neutral-50">{group.title}</h4>
                                    <p className="mt-1 text-[11px] leading-4 text-neutral-500 dark:text-neutral-400">{group.description}</p>
                                </div>
                                {canToggle && (
                                    <FDButton size="small" radius="md" color="primary" variant="outline" asMotion={false} aria-expanded={expandedGroups[group.key]} aria-controls={listId} onClick={() => setExpandedGroups((current) => ({ ...current, [group.key]: !current[group.key] }))}>
                                        {expandedGroups[group.key] ? "Riduci" : `Espandi (${group.items.length})`}
                                    </FDButton>
                                )}
                            </div>

                            {group.items.length > 0 ? (
                                <ol id={listId} className="mt-3 space-y-2" aria-label={group.title}>
                                    {visibleItems.map((item, index) => (
                                        <li key={item.key} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-2 border-t border-neutral-200/70 pt-2 first:border-t-0 first:pt-0 dark:border-neutral-800">
                                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-[10px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200" aria-hidden="true">{index + 1}</span>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-neutral-950 dark:text-neutral-50" title={item.label}>{item.label}</p>
                                                <p className="mt-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">{item.value}</p>
                                                <p className="mt-0.5 text-[10px] leading-4 text-neutral-500 dark:text-neutral-400">{item.helper}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <p className="mt-3 rounded-lg border border-dashed border-neutral-300 px-2 py-3 text-[11px] text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">{group.emptyMessage}</p>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
