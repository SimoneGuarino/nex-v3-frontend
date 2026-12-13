import { enqueueSnackbar } from "components/MessageBox";
import type { FDSelectOption } from "@nex/fd-ui";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CAPS } from "authz/caps";
import { useAuthz } from "authz/useAuthz";
import { CategoryListAPI } from "../fetchdata/get/categoryList";
import { SearchCustomersAPI } from "../fetchdata/get/searchCustomers";
import {
    getQuotationsAnalyticsAgents,
    getQuotationsAnalyticsBrands,
    getQuotationsAnalyticsBuyers,
    getQuotationsAnalyticsSummary,
} from "../fetchdata/analytics";
import type {
    AgentsConversionResponse,
    AnalyticsCapabilityMap,
    AnalyticsCustomerSelection,
    AnalyticsFilterSupport,
    AnalyticsFiltersDraft,
    AnalyticsFocusChip,
    AnalyticsFocusFilterInput,
    AnalyticsSectionKey,
    AnalyticsSectionState,
    AppliedAnalyticsFilters,
    BrandsConversionResponse,
    BuyersConversionResponse,
    SummaryResponse,
} from "../types/analytics";
import {
    defaultAnalyticsDraftFilters,
    fillSparseSummarySeries,
    getRequestedAnalyticsSections,
    isDraftEquivalentToApplied,
    toAnalyticsDraftFilters,
    toAppliedAnalyticsFilters,
} from "../utils/analytics";
import type { AnalyticsCacheEntry } from "../utils/analyticsLruCache";
import {
    buildAnalyticsAgentLabels,
    buildAnalyticsBuyerLabels,
    buildSortedAnalyticsOptions,
    dedupeUppercaseAnalyticsValues,
    mergeAnalyticsCustomerSelections,
} from "../utils/analyticsFilterOptions";
import {
    buildAnalyticsFocusChips,
    clearAnalyticsFocusFilterValues,
    isAnalyticsFocusFilterActive,
    mutateAnalyticsFocusFilter,
} from "../utils/analyticsFocusFilters";
import { runAnalyticsSectionRequest } from "./analyticsSectionRequest";

type CategoryItem = {
    Marca?: string;
};

const CACHE_TTL_MS = 60_000;
const CACHE_MAX = 50;
const CUSTOMER_SEARCH_DEBOUNCE_MS = 300;

/** Crea lo stato iniziale condiviso da tutte le sezioni caricabili. */
function createEmptySectionState<T>(): AnalyticsSectionState<T> {
    return {
        data: null,
        error: null,
        loaded: false,
        loading: false,
        unauthorized: false,
    };
}

/** Identifica una risposta tramite sezione e filtri normalizzati. */
function buildCacheKey(section: AnalyticsSectionKey, filters: AppliedAnalyticsFilters): string {
    return `${section}::${JSON.stringify(filters)}`;
}

/** Orchestra permessi, filtri, richieste progressive e cache della dashboard Analytics. */
export function useQuotationAnalytics({
    active,
    filtersOpen,
}: {
    active: boolean;
    filtersOpen: boolean;
}) {
    const { globalData } = useGeneralDataContext();
    const { hasCap, isReady } = useAuthz();

    const capability = useMemo<AnalyticsCapabilityMap>(() => {
        const canAgent = isReady && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);
        const canBuyer = isReady && hasCap(CAPS.QUOTAZIONI_MANAGER_BUYER);
        const canExecutive = canAgent && canBuyer;

        return {
            canAgent,
            canBuyer,
            canExecutive,
            canViewBrands: canAgent || canBuyer,
            canConfigureMinRequestedRows: canExecutive,
        };
    }, [hasCap, isReady]);

    const initialDraftFilters = useMemo(() => defaultAnalyticsDraftFilters(), []);
    const initialAppliedFilters = useMemo(() => {
        const applied = toAppliedAnalyticsFilters(initialDraftFilters);
        if (!applied.ok) {
            return {
                from: "",
                to: "",
                granularity: "day" as const,
                tipologie: [],
                agentIds: [],
                customerCodes: [],
                buyerCodes: [],
                brands: [],
                minRequestedRows: 5,
            };
        }

        return applied.filters;
    }, [initialDraftFilters]);

    const [draftFilters, setDraftFilters] = useState<AnalyticsFiltersDraft>(initialDraftFilters);
    const [appliedFilters, setAppliedFilters] =
        useState<AppliedAnalyticsFilters>(initialAppliedFilters);
    const [validationMessage, setValidationMessage] = useState<string>("");

    const [customerSearch, setCustomerSearch] = useState<string>("");
    const [customerOptions, setCustomerOptions] = useState<AnalyticsCustomerSelection[]>([]);
    const [customerLoading, setCustomerLoading] = useState<boolean>(false);
    const [interactionPendingCount, setInteractionPendingCount] = useState(0);

    const [brandOptions, setBrandOptions] = useState<FDSelectOption<string>[]>([]);
    const [brandOptionsLoading, setBrandOptionsLoading] = useState<boolean>(false);

    const [summary, setSummary] =
        useState<AnalyticsSectionState<SummaryResponse>>(createEmptySectionState());
    const [agents, setAgents] =
        useState<AnalyticsSectionState<AgentsConversionResponse>>(createEmptySectionState());
    const [buyers, setBuyers] =
        useState<AnalyticsSectionState<BuyersConversionResponse>>(createEmptySectionState());
    const [brands, setBrands] =
        useState<AnalyticsSectionState<BrandsConversionResponse>>(createEmptySectionState());

    // Un owner comune permette alla primitiva HTTP condivisa di annullare tutte le sezioni allo smontaggio.
    const sectionRequestOwnerRef = useRef<AbortController | null>(null);
    if (!sectionRequestOwnerRef.current) sectionRequestOwnerRef.current = new AbortController();
    // Ogni chiave isola la concorrenza della propria sezione senza bloccare le altre richieste in parallelo.
    const sectionRequestKeysRef = useRef<Record<AnalyticsSectionKey, object>>({
        summary: {},
        agents: {},
        buyers: {},
        brands: {},
    });
    // La cache locale non puo sopravvivere al mount corrente o trasferire dati a un altro utente.
    const sectionCacheRef = useRef({
        summary: new Map<string, AnalyticsCacheEntry<SummaryResponse>>(),
        agents: new Map<string, AnalyticsCacheEntry<AgentsConversionResponse>>(),
        buyers: new Map<string, AnalyticsCacheEntry<BuyersConversionResponse>>(),
        brands: new Map<string, AnalyticsCacheEntry<BrandsConversionResponse>>(),
    });
    const didBootstrapRef = useRef(false);
    // Tiene memoria delle sezioni realmente aperte almeno una volta dall'utente.
    const requestedSectionsRef = useRef<Set<AnalyticsSectionKey>>(new Set());
    const customerSearchAbortRef = useRef<AbortController | null>(null);

    const agentLabelById = useMemo(
        () => buildAnalyticsAgentLabels(globalData?.agents ?? []),
        [globalData?.agents]
    );
    const buyerLabelByCode = useMemo(
        () => buildAnalyticsBuyerLabels(globalData?.buyers ?? []),
        [globalData?.buyers]
    );
    const agentOptions = useMemo(() => buildSortedAnalyticsOptions(agentLabelById), [agentLabelById]);
    const buyerOptions = useMemo(
        () => buildSortedAnalyticsOptions(buyerLabelByCode),
        [buyerLabelByCode]
    );

    const interactionLoading = interactionPendingCount > 0;
    // Le azioni globali restano bloccate anche quando un commit usa soltanto dati gia presenti in cache.
    const anyLoading =
        interactionLoading || summary.loading || agents.loading || buyers.loading || brands.loading;

    const canRenderAnalytics = capability.canAgent || capability.canBuyer;
    const visibleSections = useMemo<AnalyticsSectionKey[]>(() => {
        if (!canRenderAnalytics) return [];

        const items: AnalyticsSectionKey[] = ["summary"];
        if (capability.canAgent) items.push("agents");
        if (capability.canBuyer) items.push("buyers");
        if (capability.canViewBrands) items.push("brands");
        return items;
    }, [canRenderAnalytics, capability.canAgent, capability.canBuyer, capability.canViewBrands]);
    const filterSupport = useMemo<AnalyticsFilterSupport>(
        () => ({
            canFilterAgentIds: visibleSections.length > 0,
            canFilterCustomerCodes: visibleSections.length > 0,
            canFilterBuyerCodes: visibleSections.length > 0,
            canFilterBrands: visibleSections.length > 0,
            canFilterMinRequestedRows: capability.canConfigureMinRequestedRows,
        }),
        [capability.canConfigureMinRequestedRows, visibleSections.length]
    );

    const runSectionRequest = useCallback(
        async (section: AnalyticsSectionKey, filters: AppliedAnalyticsFilters, force = false) => {
            const cacheKey = buildCacheKey(section, filters);
            const requestOwner = sectionRequestOwnerRef.current;
            // La guardia protegge il caso limite in cui la callback venga invocata senza un owner inizializzato.
            if (!requestOwner) return;

            // Il dispatch esplicito mantiene allineati endpoint, cache e stato senza ricorrere a cast tra payload diversi.
            if (section === "summary") {
                return runAnalyticsSectionRequest({
                    cache: sectionCacheRef.current.summary,
                    cacheKey,
                    cacheLimit: CACHE_MAX,
                    cacheTtlMs: CACHE_TTL_MS,
                    datasetKey: sectionRequestKeysRef.current.summary,
                    force,
                    load: async (controller) =>
                        fillSparseSummarySeries(
                            await getQuotationsAnalyticsSummary(filters, controller, {
                                includeMinRequestedRows: capability.canConfigureMinRequestedRows,
                            })
                        ),
                    owner: requestOwner,
                    setState: setSummary,
                });
            }

            if (section === "agents") {
                return runAnalyticsSectionRequest({
                    cache: sectionCacheRef.current.agents,
                    cacheKey,
                    cacheLimit: CACHE_MAX,
                    cacheTtlMs: CACHE_TTL_MS,
                    datasetKey: sectionRequestKeysRef.current.agents,
                    force,
                    load: (controller) => getQuotationsAnalyticsAgents(filters, controller),
                    owner: requestOwner,
                    setState: setAgents,
                });
            }

            if (section === "buyers") {
                return runAnalyticsSectionRequest({
                    cache: sectionCacheRef.current.buyers,
                    cacheKey,
                    cacheLimit: CACHE_MAX,
                    cacheTtlMs: CACHE_TTL_MS,
                    datasetKey: sectionRequestKeysRef.current.buyers,
                    force,
                    load: (controller) => getQuotationsAnalyticsBuyers(filters, controller),
                    owner: requestOwner,
                    setState: setBuyers,
                });
            }

            return runAnalyticsSectionRequest({
                cache: sectionCacheRef.current.brands,
                cacheKey,
                cacheLimit: CACHE_MAX,
                cacheTtlMs: CACHE_TTL_MS,
                datasetKey: sectionRequestKeysRef.current.brands,
                force,
                load: (controller) =>
                    getQuotationsAnalyticsBrands(filters, controller, {
                        includeMinRequestedRows: capability.canConfigureMinRequestedRows,
                    }),
                owner: requestOwner,
                setState: setBrands,
            });
        },
        [capability.canConfigureMinRequestedRows]
    );

    const commitDraftFilters = useCallback(
        async (
            nextDraftFilters: AnalyticsFiltersDraft,
            options?: {
                showValidationToast?: boolean;
                force?: boolean;
            }
        ) => {
            setInteractionPendingCount((prev) => prev + 1);

            try {
                const next = toAppliedAnalyticsFilters(nextDraftFilters);
                if (!next.ok) {
                    setValidationMessage(next.error);
                    if (options?.showValidationToast !== false) {
                        enqueueSnackbar(next.error, {
                            title: "Filtri analytics",
                            type: "warning",
                        });
                    }
                    return false;
                }

                setValidationMessage("");
                setAppliedFilters(next.filters);
                setDraftFilters(toAnalyticsDraftFilters(next.filters));
                // Aggiorna soltanto la Panoramica e le sezioni gia consultate almeno una volta.
                const requestedSections = getRequestedAnalyticsSections(
                    visibleSections,
                    requestedSectionsRef.current
                );
                await Promise.all(
                    requestedSections.map((section) =>
                        runSectionRequest(section, next.filters, options?.force ?? false)
                    )
                );
                didBootstrapRef.current = true;
                return true;
            } finally {
                setInteractionPendingCount((prev) => Math.max(0, prev - 1));
            }
        },
        [runSectionRequest, visibleSections]
    );

    const discardDraftFilters = useCallback(() => {
        setValidationMessage("");
        setCustomerSearch("");
        setDraftFilters(toAnalyticsDraftFilters(appliedFilters));
    }, [appliedFilters]);

    const refresh = useCallback(
        async (force = true) => {
            if (!canRenderAnalytics) return;

            // Anche l'aggiornamento manuale evita chiamate per blocchi mai aperti.
            const requestedSections = getRequestedAnalyticsSections(
                visibleSections,
                requestedSectionsRef.current
            );
            await Promise.all(
                requestedSections.map((section) => runSectionRequest(section, appliedFilters, force))
            );
        },
        [appliedFilters, canRenderAnalytics, runSectionRequest, visibleSections]
    );

    const ensureSectionLoaded = useCallback(
        async (section: AnalyticsSectionKey) => {
            // Le autorizzazioni restano il primo controllo anche per il caricamento progressivo.
            if (!visibleSections.includes(section)) return;
            // Una sezione gia richiesta conserva dati e stato grazie alla cache esistente.
            if (requestedSectionsRef.current.has(section)) return;

            requestedSectionsRef.current.add(section);
            await runSectionRequest(section, appliedFilters, false);
        },
        [appliedFilters, runSectionRequest, visibleSections]
    );

    const retrySection = useCallback(
        async (section: AnalyticsSectionKey) => {
            if (!visibleSections.includes(section)) return;
            await runSectionRequest(section, appliedFilters, true);
        },
        [appliedFilters, runSectionRequest, visibleSections]
    );

    const applyFilters = useCallback(async () => {
        return commitDraftFilters(draftFilters, {
            showValidationToast: true,
        });
    }, [commitDraftFilters, draftFilters]);

    const resetFilters = useCallback(async () => {
        // Il miglioramento ripristina sia il modulo sia i filtri realmente usati dalle richieste analytics.
        setValidationMessage("");
        // La ricerca cliente viene pulita insieme agli altri criteri per non lasciare testo non piu attivo.
        setCustomerSearch("");
        // I valori predefiniti comprendono il periodo corrente e le impostazioni standard della dashboard.
        const defaultFilters = defaultAnalyticsDraftFilters();
        // Il reset usa lo stesso percorso dell'applicazione manuale, mantenendo cache e caricamento progressivo coerenti.
        return commitDraftFilters(defaultFilters, {
            // I valori predefiniti sono sempre validi, quindi non serve mostrare notifiche di validazione.
            showValidationToast: false,
        });
    }, [commitDraftFilters]);

    const toggleFocusFilter = useCallback(
        async (filter: AnalyticsFocusFilterInput) => {
            const baseDraft = mutateAnalyticsFocusFilter(appliedFilters, filter, "toggle");
            if (!baseDraft) return false;

            return commitDraftFilters(baseDraft, {
                showValidationToast: false,
            });
        },
        [appliedFilters, commitDraftFilters]
    );

    const removeFocusFilter = useCallback(
        async (filter: AnalyticsFocusChip | AnalyticsFocusFilterInput) => {
            const baseDraft = mutateAnalyticsFocusFilter(appliedFilters, filter, "remove");
            if (!baseDraft) return false;

            return commitDraftFilters(baseDraft, {
                showValidationToast: false,
            });
        },
        [appliedFilters, commitDraftFilters]
    );

    const clearFocusFilters = useCallback(async () => {
        const baseDraft = clearAnalyticsFocusFilterValues(appliedFilters);

        return commitDraftFilters(baseDraft, {
            showValidationToast: false,
        });
    }, [appliedFilters, commitDraftFilters]);

    const isFocusActive = useCallback(
        (filter: AnalyticsFocusFilterInput) => {
            return isAnalyticsFocusFilterActive(appliedFilters, filter);
        },
        [appliedFilters]
    );

    const focusChips = useMemo(
        () => buildAnalyticsFocusChips(appliedFilters, agentLabelById, buyerLabelByCode),
        [agentLabelById, appliedFilters, buyerLabelByCode]
    );

    useEffect(() => {
        if (!active || !canRenderAnalytics || didBootstrapRef.current) return;

        const nextDraftFilters = defaultAnalyticsDraftFilters();
        const nextAppliedFilters = toAppliedAnalyticsFilters(nextDraftFilters);

        if (nextAppliedFilters.ok) {
            setDraftFilters(nextDraftFilters);
            setAppliedFilters(nextAppliedFilters.filters);
            // La prima apertura carica solo la Panoramica; gli altri blocchi partono al primo click.
            if (!requestedSectionsRef.current.has("summary")) {
                requestedSectionsRef.current.add("summary");
                void runSectionRequest("summary", nextAppliedFilters.filters, false);
            }
        } else {
            void refresh(false);
        }

        didBootstrapRef.current = true;
    }, [active, canRenderAnalytics, refresh, runSectionRequest, visibleSections]);

    useEffect(() => {
        // Uscendo dalla vista interrompiamo la ricerca cliente del pannello filtri non piu visibile.
        if (active) return undefined;

        // Le richieste di sezione gia avviate terminano e alimentano la cache, evitando stati di loading sospesi al rientro.
        customerSearchAbortRef.current?.abort();
        setCustomerLoading(false);
        setBrandOptionsLoading(false);
        return undefined;
    }, [active]);

    useEffect(() => {
        return () => {
            sectionRequestOwnerRef.current?.abort();

            try {
                customerSearchAbortRef.current?.abort();
            } catch {
                // ignore
            }
        };
    }, []);

    useEffect(() => {
        if (!canRenderAnalytics) {
            setBrandOptions([]);
            setBrandOptionsLoading(false);
            return;
        }

        // Il catalogo brand serve soltanto al pannello filtri e non viene anticipato all'apertura della dashboard.
        if (!active || !filtersOpen) {
            setBrandOptionsLoading(false);
            return;
        }

        // Un catalogo gia disponibile viene riusato nelle aperture successive del pannello.
        if (brandOptions.length > 0) return;

        const controller = new AbortController();
        setBrandOptionsLoading(true);

        CategoryListAPI({
            abortController: controller,
            setCategoryData: (items: CategoryItem[]) => {
                const options = dedupeUppercaseAnalyticsValues(
                    Array.isArray(items) ? items.map((item) => String(item?.Marca ?? "")) : []
                )
                    .sort((left, right) => left.localeCompare(right, "it"))
                    .map((value) => ({ value, label: value }));

                setBrandOptions(options);
                setBrandOptionsLoading(false);
            },
            onError: () => {
                setBrandOptions([]);
                setBrandOptionsLoading(false);
            },
        });

        return () => {
            try {
                controller.abort();
            } catch {
                // ignore
            }
        };
    }, [active, brandOptions.length, canRenderAnalytics, filtersOpen]);

    useEffect(() => {
        const query = customerSearch.trim();
        if (!active || !filtersOpen || !query) {
            customerSearchAbortRef.current?.abort();
            setCustomerLoading(false);
            return;
        }

        customerSearchAbortRef.current?.abort();
        const controller = new AbortController();
        customerSearchAbortRef.current = controller;

        const timer = window.setTimeout(async () => {
            try {
                setCustomerLoading(true);
                const params = new URLSearchParams({
                    query,
                    context: "quotations",
                    limit: "20",
                });

                const items = await SearchCustomersAPI({
                    abortController: controller,
                    params: params.toString(),
                    ChangeLoadStatus: () => undefined,
                });

                if (!items) return;

                startTransition(() => {
                    setCustomerOptions((prev) =>
                        mergeAnalyticsCustomerSelections(
                            prev,
                            items.map((item) => ({
                                id: item.id,
                                codiceCliente: item.codiceCliente,
                                ragioneSociale: item.ragioneSociale,
                            })),
                            draftFilters.customerSelections
                        )
                    );
                });
            } catch (error) {
                if ((error as { name?: string })?.name !== "AbortError") {
                    console.error("[useQuotationAnalytics] customer search error", error);
                }
            } finally {
                if (customerSearchAbortRef.current === controller) {
                    setCustomerLoading(false);
                }
            }
        }, CUSTOMER_SEARCH_DEBOUNCE_MS);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [active, customerSearch, draftFilters.customerSelections, filtersOpen]);

    useEffect(() => {
        setCustomerOptions((prev) =>
            mergeAnalyticsCustomerSelections(prev, [], draftFilters.customerSelections)
        );
    }, [draftFilters.customerSelections]);

    const filtersDirty = useMemo(() => {
        return !isDraftEquivalentToApplied(draftFilters, appliedFilters);
    }, [appliedFilters, draftFilters]);

    return {
        capability,
        canRenderAnalytics,
        visibleSections,
        filterSupport,

        draftFilters,
        setDraftFilters,
        appliedFilters,
        validationMessage,
        filtersDirty,
        focusChips,

        discardDraftFilters,
        applyFilters,
        resetFilters,
        refresh,
        retrySection,
        ensureSectionLoaded,
        toggleFocusFilter,
        removeFocusFilter,
        clearFocusFilters,
        isFocusActive,

        summary,
        agents,
        buyers,
        brands,
        anyLoading,
        interactionLoading,

        agentOptions,
        buyerOptions,
        brandOptions,
        brandOptionsLoading,
        agentLabelById,
        buyerLabelByCode,

        customerSearch,
        setCustomerSearch,
        customerOptions,
        customerLoading,
    };
}

export type UseQuotationAnalyticsResult = ReturnType<typeof useQuotationAnalytics>;

export default useQuotationAnalytics;