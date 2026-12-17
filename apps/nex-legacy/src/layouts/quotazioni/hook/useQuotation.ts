import {
    GetOwnQtsFilters,
    QuotationVisibilityMode,
    QuotazioneDTO,
    QuotazioniListResponse,
    Scope,
    SortableField,
} from "layouts/quotazioni/types/quotations";
import { useCallback, useEffect, useRef, useState } from "react";
import { getOwnQuotationsData } from "../fetchdata/get/getOwnQuotationsData";
import { useUserContext } from "context/UserContext";
import { enqueueSnackbar } from "components/MessageBox";
import { advancedQuotationSearchData } from "../fetchdata/get/advancedQuotationSearch";
import { GetQuotationOkLinksAPI } from "../fetchdata/get/getQuotationOkLinks";
import { GetMoreOwnQuotations } from "../fetchdata/get/getMoreOwnQuotations";
import type { QuotationFilterValues } from "../components/main/filters";
import {
    buildQuotationWorkspaceKey,
    getQuotationListSnapshot,
    setQuotationListSnapshot,
} from "../utils/quotationListState";

// Cache LRU (in-memory) per evitare richieste duplicate con stessi filtri.
// Manteniamo TTL breve per avere dati freschi senza perdere reattività lato UI.
const CACHE_TTL_MS = 60_000;
const CACHE_MAX = 50;
const ADVANCED_SEARCH_DEBOUNCE_MS = 300;
const PAGE_SIZE = 50;
type QtsCacheEntry = { ts: number; data: QuotazioniListResponse };
type AdvancedSearchCacheEntry = { ts: number; data: QuotazioneDTO[] };
const qtsLru = new Map<string, QtsCacheEntry>();
const advancedSearchLru = new Map<string, AdvancedSearchCacheEntry>();

type InfinitePaginationState = {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
    nextPage: number | null;
};

function setQtsLRU(key: string, value: QtsCacheEntry) {
    qtsLru.set(key, value);
    if (qtsLru.size > CACHE_MAX) {
        const oldest = [...qtsLru.entries()].reduce((a, b) => (a[1].ts < b[1].ts ? a : b))[0];
        qtsLru.delete(oldest);
    }
}

function getQtsLRU(key: string): QuotazioniListResponse | null {
    const hit = qtsLru.get(key);
    if (!hit) return null;
    if (Date.now() - hit.ts > CACHE_TTL_MS) {
        qtsLru.delete(key);
        return null;
    }
    // touch LRU
    qtsLru.delete(key);
    qtsLru.set(key, hit);
    return hit.data;
}

function setAdvancedSearchLRU(key: string, value: AdvancedSearchCacheEntry) {
    advancedSearchLru.set(key, value);
    if (advancedSearchLru.size > CACHE_MAX) {
        const oldest = [...advancedSearchLru.entries()].reduce((a, b) =>
            a[1].ts < b[1].ts ? a : b
        )[0];
        advancedSearchLru.delete(oldest);
    }
}

function getAdvancedSearchLRU(key: string): QuotazioneDTO[] | null {
    const hit = advancedSearchLru.get(key);
    if (!hit) return null;
    if (Date.now() - hit.ts > CACHE_TTL_MS) {
        advancedSearchLru.delete(key);
        return null;
    }
    advancedSearchLru.delete(key);
    advancedSearchLru.set(key, hit);
    return hit.data;
}

const mergeUniqueRows = (prev: QuotazioneDTO[], next: QuotazioneDTO[]) => {
    const map = new Map<string, QuotazioneDTO>();

    for (const row of prev) {
        if (row?._id) map.set(row._id, row);
    }

    for (const row of next) {
        if (row?._id) map.set(row._id, row);
    }

    return Array.from(map.values());
};

export function useQuotation() {
    const [userState] = useUserContext(); // per ottenere l'agenteId
    const workspaceKey = buildQuotationWorkspaceKey(userState);

    /**
     * Security-aware cache namespace.
     *
     * Le cache Quotazioni sono module-scoped e sopravvivono al group switch.
     * La chiave deve quindi includere almeno identità + gruppo attivo + versione AuthZ
     * + codici operativi, altrimenti una ricerca fatta come Admin potrebbe essere
     * riutilizzata dopo lo switch a Buyer senza interrogare nuovamente il backend.
     */
    const cacheScopeKey = JSON.stringify([
        String(userState?.details?._id ?? ""),
        String(userState?.details?.authz?.tenant ?? ""),
        String(userState?.details?.authz?.activeGroupId ?? ""),
        [...(userState?.details?.authz?.caps ?? [])].sort(),
        String(userState?.details?.authz?.version ?? ""),
        String(userState?.details?.codici?.buyer ?? ""),
        String(userState?.details?.codici?.agente ?? ""),
        [...(userState?.details?.codici?.ulterioriAgente ?? [])].sort(),
    ]);

    const [storedSnapshot] = useState(() => getQuotationListSnapshot());

    const restoredSnapshot = storedSnapshot?.ownerKey === workspaceKey ? storedSnapshot : null;

    const restoredFilters = restoredSnapshot?.filters;

    const [raw, setRaw] = useState<any[]>([]);
    const [inpagination, setInpagination] = useState<InfinitePaginationState>({
        total: 0,
        page: 0,
        limit: PAGE_SIZE,
        hasMore: true,
        nextPage: 1,
    });
    const [view, setView] = useState<"grid" | "list">("list"); // stato della visualizzazione: grid | list
    const [scope, setScope] = useState<Scope>("TUTTI");
    const [visibilityMode, setVisibilityMode] = useState<QuotationVisibilityMode>(
        restoredSnapshot?.visibilityMode ?? "OPERATIONAL"
    );

    const [openTableRowSettings, setOpenTableRowSettings] = useState<{
        indexRow: number;
        allData: any[];
    } | null>(null); // per mostrare/nascondere il pannello delle impostazioni delle righe della tabella
    const [openFilters, setOpenFilters] = useState<boolean>(false); // per mostrare/nascondere il pannello filtri
    const [openSearch, setOpenSearch] = useState<boolean>(false); // per mostrare/nascondere il pannello di ricerca
    const contextMenuRef = useRef<HTMLDivElement | null>(null); // per posizionare il context menu

    // Filtri realmente applicati alla lista.
    // Le modifiche non ancora applicate sono mantenute separatamente nello stato draftFilters e non vengono salvate nello snapshot.

    const [initialDateRange] = useState(() => {
        const today = new Date();

        const localToday = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0"),
        ].join("-");

        return {
            from: `${today.getFullYear()}-01-01`,
            to: localToday,
        };
    });

    const [dateFrom, setDateFrom] = useState<string>(
        restoredFilters?.dateFrom ?? initialDateRange.from
    );

    const [dateTo, setDateTo] = useState<string>(restoredFilters?.dateTo ?? initialDateRange.to);
    const [filterType, setFilterType] = useState<string>(restoredFilters?.filterType ?? "");
    const [filterState, setFilterState] = useState<string>(restoredFilters?.filterState ?? "");
    const [filterId, setFilterId] = useState<string>(restoredFilters?.filterId ?? "");
    const [priceFrom, setPriceFrom] = useState<string>(restoredFilters?.priceFrom ?? "");
    const [priceTo, setPriceTo] = useState<string>(restoredFilters?.priceTo ?? "");
    const [filterBuyerCode, setFilterBuyerCode] = useState<string>(
        restoredFilters?.filterBuyerCode ?? ""
    );
    const [filterAgenteId, setFilterAgenteId] = useState<string>(
        restoredFilters?.filterAgenteId ?? ""
    );

    const [loading, setLoading] = useState<{ [key: string]: boolean }>({
        general_data: false,
        get_quotation_ok_links: false,
        more_data: false,
    }); // stato di caricamento della ricerca

    const [advancedSearchQuery, setAdvancedSearchQuery] = useState<string>("");
    const [advancedSearchRows, setAdvancedSearchRows] = useState<QuotazioneDTO[]>([]);
    const [advancedSearchLoading, setAdvancedSearchLoading] = useState<boolean>(false);

    // per gestire l'apertura del pannello dei link "OK" (es. ordine, MEPA) associati alla quotazione
    const [openOkLinksPanel, setOpenOkLinksPanel] = useState(false);
    const [okLinks, setOkLinks] = useState<any[]>([]);
    // selezione della quotazione per cui mostrare i link "OK" nel pannello laterale (null = nessuna selezione, string = _id della quotazione selezionata)
    const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);

    const initialAbortRef = useRef<AbortController | null>(null);
    const moreAbortRef = useRef<AbortController | null>(null);
    const currentDatasetKeyRef = useRef<string>("");
    const loadMoreSeqRef = useRef(0);

    const lastSentKeyRef = useRef<string>("");
    const advancedSearchAbortRef = useRef<AbortController | null>(null);
    const advancedSearchDebounceRef = useRef<number | null>(null);
    const advancedSearchSeqRef = useRef<number>(0);

    const [selected, setSelected] = useState<string[]>([]); // stato della selezione (IDs) nella tabella
    const isSelected = useCallback((q: QuotazioneDTO) => selected.includes(q._id), [selected]);
    const toggleSelect = useCallback((q: QuotazioneDTO, multi = false) => {
        setSelected((prev) =>
            multi ? (prev.includes(q._id) ? prev.filter((x) => x !== q._id) : [...prev, q._id]) : [q._id]
        );
    }, []);

    const [draftFilters, setDraftFilters] = useState<QuotationFilterValues>(() => ({
        dateFrom: restoredFilters?.dateFrom ?? initialDateRange.from,
        dateTo: restoredFilters?.dateTo ?? initialDateRange.to,
        filterType: restoredFilters?.filterType ?? "",
        filterState: restoredFilters?.filterState ?? "",
        filterId: restoredFilters?.filterId ?? "",
        priceFrom: restoredFilters?.priceFrom ?? "",
        priceTo: restoredFilters?.priceTo ?? "",
        filterBuyerCode: restoredFilters?.filterBuyerCode ?? "",
        filterAgenteId: restoredFilters?.filterAgenteId ?? "",
    }));

    const filtersDirty =
        draftFilters.dateFrom !== dateFrom ||
        draftFilters.dateTo !== dateTo ||
        draftFilters.filterType !== filterType ||
        draftFilters.filterState !== filterState ||
        draftFilters.filterId !== filterId ||
        draftFilters.priceFrom !== priceFrom ||
        draftFilters.priceTo !== priceTo ||
        draftFilters.filterBuyerCode !== filterBuyerCode ||
        draftFilters.filterAgenteId !== filterAgenteId;

    const discardDraftFilters = useCallback(() => {
        setDraftFilters({
            dateFrom,
            dateTo,
            filterType,
            filterState,
            filterId,
            priceFrom,
            priceTo,
            filterBuyerCode,
            filterAgenteId,
        });
    }, [
        dateFrom,
        dateTo,
        filterType,
        filterState,
        filterId,
        priceFrom,
        priceTo,
        filterBuyerCode,
        filterAgenteId,
    ]);

    const areFiltersAtDefault =
        dateFrom === initialDateRange.from &&
        dateTo === initialDateRange.to &&
        filterType === "" &&
        filterState === "" &&
        filterId === "" &&
        priceFrom === "" &&
        priceTo === "" &&
        filterBuyerCode === "" &&
        filterAgenteId === "";

    useEffect(() => {
        setQuotationListSnapshot({
            ownerKey: workspaceKey,
            filters: {
                dateFrom,
                dateTo,
                filterType,
                filterState,
                filterId,
                priceFrom,
                priceTo,
                filterBuyerCode,
                filterAgenteId,
            },
            visibilityMode,
        });
    }, [
        workspaceKey,
        dateFrom,
        dateTo,
        filterType,
        filterState,
        filterId,
        priceFrom,
        priceTo,
        filterBuyerCode,
        filterAgenteId,
        visibilityMode,
    ]);

    const resetFilters = useCallback(() => {
        setDateFrom(initialDateRange.from);
        setDateTo(initialDateRange.to);
        setFilterType("");
        setFilterState("");
        setFilterId("");
        setPriceFrom("");
        setPriceTo("");
        setFilterBuyerCode("");
        setFilterAgenteId("");
        setDraftFilters({
            dateFrom: initialDateRange.from,
            dateTo: initialDateRange.to,
            filterType: "",
            filterState: "",
            filterId: "",
            priceFrom: "",
            priceTo: "",
            filterBuyerCode: "",
            filterAgenteId: "",
        });
    }, [initialDateRange]);

    const buildFetchKey = useCallback(
        (filters?: GetOwnQtsFilters) => {
            // La chiave include sia il security scope sia tutti i filtri server-driven.
            // Cambiare gruppo/capability/codice operativo produce quindi un namespace
            // differente anche se i filtri UI sono identici.
            return JSON.stringify({
                securityScope: cacheScopeKey,
                scopeMode: filters?.scopeMode ?? "OPERATIONAL",
                stato: filters?.stato ?? null,
                tipologia: filters?.tipologia ?? null,
                prog_num: filters?.prog_num ?? null,
                dateFrom: filters?.dateFrom ?? null,
                dateTo: filters?.dateTo ?? null,
                valoreMin: filters?.valoreMin ?? null,
                valoreMax: filters?.valoreMax ?? null,
                buyerCode: filters?.buyerCode ?? null,
                agenteId: filters?.agenteId ?? null,
                limit: filters?.limit ?? null,
                page: filters?.page ?? null,
                sortBy: filters?.sortBy ?? null,
                order: filters?.order ?? null,
            });
        },
        [cacheScopeKey]
    );

    const buildAdvancedSearchKey = useCallback(
        (query: string, filters?: GetOwnQtsFilters) => {
            return `${query.trim()}::${buildFetchKey(filters)}`;
        },
        [buildFetchKey]
    );

    const stopAdvancedSearch = useCallback(() => {
        if (advancedSearchDebounceRef.current) {
            window.clearTimeout(advancedSearchDebounceRef.current);
            advancedSearchDebounceRef.current = null;
        }
        if (advancedSearchAbortRef.current) {
            advancedSearchAbortRef.current.abort();
            advancedSearchAbortRef.current = null;
        }
        advancedSearchSeqRef.current += 1;
        setAdvancedSearchLoading(false);
    }, []);

    useEffect(() => {
        // Hard boundary tra due actor scope nello stesso SPA runtime.
        // Non cancelliamo le LRU globali perché sono già namespaced; azzeriamo però
        // lo stato visibile e le request in-flight per non mostrare nemmeno
        // temporaneamente risultati appartenenti al gruppo precedente.
        initialAbortRef.current?.abort();
        moreAbortRef.current?.abort();
        stopAdvancedSearch();

        currentDatasetKeyRef.current = "";
        lastSentKeyRef.current = "";
        loadMoreSeqRef.current += 1;

        setRaw([]);
        setAdvancedSearchQuery("");
        setAdvancedSearchRows([]);
        setSelected([]);
        setOkLinks([]);
        setSelectedQuotationId(null);
        setOpenOkLinksPanel(false);
        setInpagination({
            total: 0,
            page: 0,
            limit: PAGE_SIZE,
            hasMore: true,
            nextPage: 1,
        });
    }, [cacheScopeKey, visibilityMode, stopAdvancedSearch]);

    const runAdvancedSearch = useCallback(
        (query: string, filters?: GetOwnQtsFilters) => {
            setAdvancedSearchQuery(query);

            if (advancedSearchDebounceRef.current) {
                window.clearTimeout(advancedSearchDebounceRef.current);
                advancedSearchDebounceRef.current = null;
            }

            const trimmedQuery = String(query ?? "").trim();
            if (!trimmedQuery) {
                stopAdvancedSearch();
                setAdvancedSearchRows([]);
                return;
            }

            advancedSearchDebounceRef.current = window.setTimeout(async () => {
                advancedSearchDebounceRef.current = null;

                const key = buildAdvancedSearchKey(trimmedQuery, filters);
                const cached = getAdvancedSearchLRU(key);
                if (cached) {
                    setAdvancedSearchRows(cached);
                    setAdvancedSearchLoading(false);
                    return;
                }

                advancedSearchAbortRef.current?.abort();
                const controller = new AbortController();
                advancedSearchAbortRef.current = controller;

                const requestSeq = ++advancedSearchSeqRef.current;
                setAdvancedSearchLoading(true);

                try {
                    const res = await advancedQuotationSearchData({
                        abortController: controller,
                        query: trimmedQuery,
                        filters,
                    });

                    if (requestSeq !== advancedSearchSeqRef.current) return;
                    const rows = Array.isArray(res?.data) ? res.data : [];
                    setAdvancedSearchRows(rows);
                    setAdvancedSearchLRU(key, { ts: Date.now(), data: rows });
                } catch (err: any) {
                    if (err?.name !== "AbortError") {
                        const backendMsg =
                            typeof err?.message === "string"
                                ? err.message
                                : err?.message?.msg || "Errore durante la ricerca avanzata.";
                        enqueueSnackbar(backendMsg, {
                            title: "Ops..",
                            type: "error",
                        });
                    }
                } finally {
                    if (
                        requestSeq === advancedSearchSeqRef.current &&
                        advancedSearchAbortRef.current === controller
                    ) {
                        advancedSearchAbortRef.current = null;
                        setAdvancedSearchLoading(false);
                    }
                }
            }, ADVANCED_SEARCH_DEBOUNCE_MS) as unknown as number;
        },
        [buildAdvancedSearchKey, stopAdvancedSearch]
    );

    useEffect(() => {
        return () => {
            stopAdvancedSearch();
        };
    }, [stopAdvancedSearch]);

    // Costruiamo i filtri API a partire dai controlli UI.
    // filterId resta stringa in UI, ma qui lo convertiamo a numero perché prog_num su BE è numerico.
    const parseOptionalNumber = (raw: string): number | null => {
        const normalized = String(raw ?? "")
            .trim()
            .replace(",", ".");
        if (!normalized) return null;
        const n = Number(normalized);
        return Number.isFinite(n) ? n : null;
    };

    const buildApiFilters = useCallback(() => {
        const parsedProgNum = Number(filterId);
        const parsedValoreMin = parseOptionalNumber(priceFrom);
        const parsedValoreMax = parseOptionalNumber(priceTo);
        const normalizedBuyerCode = String(filterBuyerCode ?? "").trim();
        const normalizedAgenteId = String(filterAgenteId ?? "").trim();

        return {
            scopeMode: visibilityMode,
            ...(filterState ? { stato: filterState as any } : {}),
            ...(filterType ? { tipologia: filterType as any } : {}),
            ...(filterId && Number.isFinite(parsedProgNum) ? { prog_num: parsedProgNum } : {}),
            ...(dateFrom ? { dateFrom } : {}),
            ...(dateTo ? { dateTo } : {}),
            ...(parsedValoreMin !== null ? { valoreMin: parsedValoreMin } : {}),
            ...(parsedValoreMax !== null ? { valoreMax: parsedValoreMax } : {}),
            ...(normalizedBuyerCode ? { buyerCode: normalizedBuyerCode } : {}),
            ...(normalizedAgenteId ? { agenteId: normalizedAgenteId } : {}),
            // offset e limit per infinite scroll, non per fetch iniziale
            limit: PAGE_SIZE,
            sortBy: "created_at" as SortableField,
            order: "desc" as const,
        };
    }, [
        filterState,
        filterType,
        filterId,
        dateFrom,
        dateTo,
        priceFrom,
        priceTo,
        filterBuyerCode,
        filterAgenteId,
        visibilityMode,
    ]);

    const runFetch = useCallback(
        (
            overrideFilters?: GetOwnQtsFilters,
            options?: { force?: boolean; onComplete?: (res: QuotazioniListResponse) => void }
        ) => {
            const filters = overrideFilters ?? buildApiFilters();
            const datasetKey = buildFetchKey(filters);
            const force = Boolean(options?.force);

            if (!force) {
                const cached = getQtsLRU(datasetKey);
                if (cached) {
                    setRaw(cached.data);
                    setInpagination({
                        total: cached.pagination?.total ?? cached.data.length,
                        page: cached.pagination?.page ?? 0,
                        limit: cached.pagination?.limit ?? PAGE_SIZE,
                        hasMore: Boolean(cached.pagination?.hasMore),
                        nextPage: cached.pagination?.nextPage ?? null,
                    });
                    currentDatasetKeyRef.current = datasetKey;
                    lastSentKeyRef.current = datasetKey;
                    options?.onComplete?.(cached);
                    return;
                }

                if (lastSentKeyRef.current === datasetKey && raw.length > 0) {
                    return;
                }
            }

            initialAbortRef.current?.abort();
            initialAbortRef.current = new AbortController();
            lastSentKeyRef.current = datasetKey;
            currentDatasetKeyRef.current = datasetKey;

            setLoading((prev) => ({ ...prev, general_data: true }));
            setRaw([]);
            setInpagination({
                total: 0,
                page: 0,
                limit: PAGE_SIZE,
                hasMore: true,
                nextPage: 1,
            });

            getOwnQuotationsData({
                abortController: initialAbortRef.current,
                user: userState,
                filters: {
                    ...filters,
                    osf: 0,
                },
                HandleComplete: (res: QuotazioniListResponse) => {
                    setRaw(Array.isArray(res.data) ? res.data : []);
                    setInpagination({
                        total: res.pagination?.total ?? 0,
                        page: res.pagination?.page ?? 0,
                        limit: res.pagination?.limit ?? PAGE_SIZE,
                        hasMore: Boolean(res.pagination?.hasMore),
                        nextPage: res.pagination?.nextPage ?? null,
                    });
                    setQtsLRU(datasetKey, { ts: Date.now(), data: res });
                    options?.onComplete?.(res);
                },
                HandleError: (msg: any) =>
                    enqueueSnackbar(msg ?? "Errore imprevisto", {
                        title: "Ops..",
                        type: "error",
                    }),
                ChangeLoadStatus: ({ bool }) => {
                    setLoading((prev) => ({ ...prev, general_data: Boolean(bool) }));
                },
            }).catch((e) => {
                if (e?.name !== "AbortError") {
                    enqueueSnackbar("Errore nel recupero delle quotazioni.", {
                        title: "Ops..",
                        type: "error",
                    });
                    setLoading((prev) => ({ ...prev, general_data: false }));
                }
            });
        },
        [buildApiFilters, buildFetchKey, raw.length, userState]
    );

    const fetchQuotationOkLinks = useCallback(
        (quotationId: string) => {
            if (!quotationId) return;

            GetQuotationOkLinksAPI({
                abortController: new AbortController(),
                quotationId,
                scopeMode: visibilityMode,
                ChangeLoadStatus: ({ bool }) =>
                    setLoading((prev) => ({ ...prev, get_quotation_ok_links: Boolean(bool) })),
            }).then((res) => {
                if (res?.data) {
                    setOkLinks(res.data);
                }
            });
        },
        [visibilityMode]
    );

    const infiniteScroll = useCallback(async () => {
        if (loading.general_data || loading.more_data) return false;
        if (!inpagination.hasMore || inpagination.nextPage === null) return false;

        const filters = buildApiFilters();
        const datasetKey = buildFetchKey(filters);

        // se nel frattempo i filtri sono cambiati, non appendere su un dataset vecchio
        if (datasetKey !== currentDatasetKeyRef.current) {
            return false;
        }

        const requestSeq = ++loadMoreSeqRef.current;

        moreAbortRef.current?.abort();
        moreAbortRef.current = new AbortController();

        setLoading((prev) => ({ ...prev, more_data: true }));

        try {
            const res = await GetMoreOwnQuotations({
                abortController: moreAbortRef,
                page: inpagination.nextPage,
                filters,
            });

            if (requestSeq !== loadMoreSeqRef.current) {
                return false;
            }

            const nextRows = Array.isArray(res?.data) ? res.data : [];
            const nextPagination = res?.pagination ?? {};

            setRaw((prev) => mergeUniqueRows(prev, nextRows));
            setInpagination((prev) => ({
                total: nextPagination.total ?? prev.total,
                page: nextPagination.page ?? prev.page,
                limit: nextPagination.limit ?? prev.limit,
                hasMore: Boolean(nextPagination.hasMore),
                nextPage: nextPagination.nextPage ?? null,
            }));

            return nextRows.length > 0;
        } catch (e: any) {
            if (e?.name !== "AbortError") {
                enqueueSnackbar(e?.message ?? "Errore durante il caricamento di altre quotazioni.", {
                    title: "Ops..",
                    type: "error",
                });
            }
            return false;
        } finally {
            setLoading((prev) => ({ ...prev, more_data: false }));
        }
    }, [loading.general_data, loading.more_data, inpagination, buildApiFilters, buildFetchKey]);

    // Diagnostica allineata alla modalità server-driven (niente trasformazioni locali).
    const counts = {
        raw: raw.length,
        scoped: raw.length,
        filtered: raw.length,
        sorted: raw.length,
        flat: raw.length,
    };

    return {
        userState,
        // dati per la UI
        setRaw,
        // items: groups.flat,
        // groupCounts: groups.groupCounts,
        // groupLabels: groups.groupLabels,
        // Lista guidata dal backend: niente grouping/sorting locale.
        items: raw,
        groupCounts: [],
        groupLabels: [],

        view,
        setView,
        scope,
        setScope,
        visibilityMode,
        setVisibilityMode,

        openTableRowSettings,
        setOpenTableRowSettings,
        openFilters,
        setOpenFilters,
        openSearch,
        setOpenSearch,
        contextMenuRef,

        openOkLinksPanel,
        setOpenOkLinksPanel,
        okLinks,
        setOkLinks,
        fetchQuotationOkLinks,

        selectedQuotationId,
        setSelectedQuotationId,

        dateFrom,
        setDateFrom,
        dateTo,
        setDateTo,
        filterType,
        setFilterType,
        filterState,
        setFilterState,
        filterId,
        setFilterId,
        priceFrom,
        setPriceFrom,
        priceTo,
        setPriceTo,
        filterBuyerCode,
        setFilterBuyerCode,
        filterAgenteId,
        setFilterAgenteId,
        draftFilters,
        setDraftFilters,
        filtersDirty,
        discardDraftFilters,
        areFiltersAtDefault,
        resetFilters,

        runFetch,
        runAdvancedSearch,
        stopAdvancedSearch,

        isSelected,
        toggleSelect,
        selected,
        setSelected,

        // diagnostica
        counts,

        // paginazione
        inpagination,
        setInpagination,
        infiniteScroll,
        buildApiFilters,

        loading,
        setLoading,

        advancedSearchQuery,
        advancedSearchRows,
        advancedSearchLoading,
        setAdvancedSearchRows,
    };
}
