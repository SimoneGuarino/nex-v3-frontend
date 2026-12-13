import { enqueueSnackbar } from "components/MessageBox";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

import { getData } from "layouts/trackings/fetchdata";
import { SearchCustomersAPI } from "layouts/trackings/fetchdata/serchCustomers";
import {
    buildTrackingsUserChoose,
    mergeCustomerOptions,
    normalizeTrackingsSort,
    prioritizeSelectedCustomerOptions,
    toTrackingHref,
    TRACKINGS_INITIAL_LOAD_STATUS,
} from "../utils/helpers";
import type {
    ChangeLoadArgs,
    CustomerOption,
    HeaderSortPayload,
    TrackingsDateRange,
    TrackingsLoadStatus,
    TrackingsTableColumn,
    TrackingsUserContext,
    TrackingRow,
    UseTrackingsStateResult,
    UserChoose,
} from "layouts/trackings/types";

import { CopyToClipboard } from "../../../utils/string/copy";
import { TRACKINGS_DEFAULT_SORT, resolveTrackingSortChange } from "../utils/defaultSort";

type UseTrackingsStateArgs = {
    userContext?: TrackingsUserContext | null;
    initialCustomerCode?: string | null;
};

type AppliedTrackingsFilters = {
    clientFilterCodes: CustomerOption[];
    fbNumber: string;
    dateRange: TrackingsDateRange;
};

function buildInitialCustomerFilters(customerCode: string): CustomerOption[] {
    if (!customerCode) {
        return [];
    }

    return [
        {
            id: customerCode,
            codiceCliente: customerCode,
            ragioneSociale: customerCode,
        },
    ];
}

/**
 * Coordina tutto lo stato del layout trackings:
 * filtri, tabella virtualizzata, sort server-side, menu tracking e richieste async.
 */
export function useTrackingsState({
    userContext,
    initialCustomerCode,
}: UseTrackingsStateArgs): UseTrackingsStateResult {
    const normalizedInitialCustomerCode = String(initialCustomerCode || "").trim();

    /** Colonne correnti della tabella, comprese le colonne fisse reiniettate dal pannello tabella. */
    const [columns, setColumns] = useState<TrackingsTableColumn[]>([]);

    /** Righe correnti caricate dal backend trackings. */
    const [rows, setRows] = useState<TrackingRow[]>([]);

    /** Totale risultati disponibili lato backend per infinite scroll e footer tabella. */
    const [total, setTotal] = useState(0);

    /** Elenco clienti selezionati nel multi-select dei filtri (bozza non ancora applicata). */
    const [clientFilterCodes, setClientFilterCodesState] = useState<CustomerOption[]>(
        () => buildInitialCustomerFilters(normalizedInitialCustomerCode)
    );

    /** Numero FB digitato nel pannello filtri (bozza non ancora applicata). */
    const [fbNumber, setFbNumber] = useState("");

    /** Range date selezionato nel pannello filtri (bozza non ancora applicata). */
    const [dateRange, setDateRange] = useState<TrackingsDateRange>({});

    /** Stato sort corrente sincronizzato con l'header della tabella virtualizzata. */
    const [serverSort, setServerSort] = useState<HeaderSortPayload>(
        () => ({ ...TRACKINGS_DEFAULT_SORT })
    );

    /** La ref evita di rendere la fetch di bootstrap dipendente dallo stato sort. */
    const serverSortRef = useRef<HeaderSortPayload>({ ...TRACKINGS_DEFAULT_SORT });
    const lastCommittedSortRef = useRef<HeaderSortPayload>({ ...TRACKINGS_DEFAULT_SORT });
    /** Solo l'ultima generazione di richieste puo aggiornare righe, offset e loader. */
    const requestGenerationRef = useRef(0);
    const firstPageLoadingRef = useRef(false);

    /** Loader centralizzati del layout. */
    const [loadStatus, setLoadStatus] = useState<TrackingsLoadStatus>(
        TRACKINGS_INITIAL_LOAD_STATUS
    );

    /** Flag di apertura del context menu tracking per la riga selezionata. */
    const [isTrackingMenuOpen, setIsTrackingMenuOpen] = useState(false);

    /** URL tracking grezzo selezionato dalla riga corrente. */
    const [selectedTrackingUrl, setSelectedTrackingUrl] = useState("");

    /** Flag di apertura del context menu filtri. */
    const [isFiltersMenuOpen, setIsFiltersMenuOpen] = useState(false);

    /** Opzioni clienti aggregate e deduplicate mostrate nel select filtri. */
    const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>(
        () => buildInitialCustomerFilters(normalizedInitialCustomerCode)
    );

    /** Testo corrente digitato nel motore di ricerca clienti del filtro. */
    const [customerSearch, setCustomerSearch] = useState("");

    /** Loader dedicato alla ricerca asincrona dei clienti nel filtro. */
    const [customerLoading, setCustomerLoading] = useState(false);

    /** Stato base del payload trackings, tenuto in ref per non ricrearlo a ogni render. */
    const baseUserChooseRef = useRef<UserChoose>(
        normalizedInitialCustomerCode
            ? {
                ccd: [normalizedInitialCustomerCode],
                ccli: [{ codice: normalizedInitialCustomerCode }],
            }
            : {}
    );

    /** Ref del bottone che ancora il menu opzioni tracking della riga corrente. */
    const trackingMenuAnchorRef = useRef<HTMLButtonElement | null>(null);

    /** Ref del bottone che ancora il menu filtri del topbar. */
    const filtersMenuAnchorRef = useRef<HTMLButtonElement | null>(null);

    /** Offset usato per caricare pagine successive con infinite scroll. */
    const offsetRef = useRef(0);

    /** Abort controller condiviso tra le richieste tabella per cancellare richieste obsolete. */
    const abortController = useRef<AbortController | null>(null);

    /** Snapshot dei filtri applicati con l'ultimo click su "Cerca". */
    const appliedFiltersRef = useRef<AppliedTrackingsFilters>({
        clientFilterCodes: buildInitialCustomerFilters(normalizedInitialCustomerCode),
        fbNumber: "",
        dateRange: {},
    });
    const lastCommittedFiltersRef = useRef<AppliedTrackingsFilters>(appliedFiltersRef.current);

    /** URL tracking normalizzato usato da copia e apertura in una nuova tab. */
    const selectedTrackingHref = useMemo(
        () => toTrackingHref(selectedTrackingUrl),
        [selectedTrackingUrl]
    );

    /**
     * Aggiorna in modo centralizzato il singolo loader richiesto.
     */
    const changeLoadStatus = useCallback(({ from, bool }: ChangeLoadArgs) => {
        setLoadStatus((prev) => ({
            ...prev,
            [from]: bool !== undefined ? bool : !prev[from],
        }));
    }, []);

    /**
     * Adapter piu permissivo usato dai fetch legacy che espongono `from` come stringa libera.
     */
    const changeLegacyLoadStatus = useCallback(
        ({ from, bool }: { from: string; bool: boolean }) => {
            changeLoadStatus({
                from: from as ChangeLoadArgs["from"],
                bool,
            });
        },
        [changeLoadStatus]
    );

    /**
     * Annulla l'eventuale richiesta tabella ancora in corso.
     */
    const cancelRequest = useCallback(() => {
        if (abortController.current) {
            abortController.current.abort();
        }
    }, []);

    /**
     * Garantisce l'esistenza di un AbortController valido prima di effettuare una fetch.
     */
    const ensureAbortController = useCallback(() => {
        if (!abortController.current || abortController.current.signal.aborted) {
            abortController.current = new AbortController();
        }

        return abortController.current;
    }, []);

    /**
     * Costruisce il payload trackings completo applicando i filtri attivi allo stato base.
     */
    const buildUserChooseWithFilters = useCallback(
        (base?: UserChoose) =>
            buildTrackingsUserChoose({
                base: base ?? baseUserChooseRef.current,
                clientFilterCodes: appliedFiltersRef.current.clientFilterCodes,
                fbNumber: appliedFiltersRef.current.fbNumber,
                dateRange: appliedFiltersRef.current.dateRange,
            }),
        []
    );

    /**
     * Aggiorna i clienti selezionati e porta in cima le relative opzioni nel select.
     */
    const setClientFilterCodes = useCallback((values: CustomerOption[]) => {
        setClientFilterCodesState(values);
        setCustomerOptions((prev) => prioritizeSelectedCustomerOptions(prev, values));
    }, []);

    /**
     * Apre il menu filtri ancorandolo al bottone del topbar.
     */
    const openFiltersMenu = useCallback(() => {
        setIsFiltersMenuOpen(true);
    }, []);

    /**
     * Chiude il menu filtri mantenendo intatto il contenuto dei filtri correnti.
     */
    const closeFiltersMenu = useCallback(() => {
        setIsFiltersMenuOpen(false);
    }, []);

    /**
     * Ripristina i filtri trackings allo stato iniziale del layout.
     */
    const resetFilters = useCallback(() => {
        setCustomerSearch("");
        setFbNumber("");
        setDateRange({});
        setClientFilterCodesState([]);
    }, []);

    /**
     * Aggiorna il testo della ricerca clienti usato dal select virtualizzato dei filtri.
     */
    const handleCustomerSearchChange = useCallback((value: string) => {
        setCustomerSearch(value);
    }, []);

    /**
     * Apre il menu tracking della riga selezionata e memorizza il relativo URL.
     */
    const openTrackingMenu = useCallback(
        (event: ReactMouseEvent<HTMLButtonElement>, row: TrackingRow) => {
            event.stopPropagation();

            const rowUrl = String(row?.URL_TRACKING || "").trim();
            if (!rowUrl) {
                return;
            }

            trackingMenuAnchorRef.current = event.currentTarget;
            setSelectedTrackingUrl(rowUrl);
            setIsTrackingMenuOpen(true);
        },
        []
    );

    /**
     * Chiude il menu tracking e pulisce l'URL della riga selezionata.
     */
    const closeTrackingMenu = useCallback(() => {
        setIsTrackingMenuOpen(false);
        setSelectedTrackingUrl("");
    }, []);

    /**
     * Copia l'URL tracking selezionato negli appunti usando la utility centralizzata.
     */
    const copyTrackingUrl = useCallback(async () => {
        if (!selectedTrackingHref) {
            return;
        }

        const copied = await CopyToClipboard(selectedTrackingHref, {
            preserveSelection: true,
        });

        enqueueSnackbar(
            copied
                ? "URL tracking copiato negli appunti."
                : "Impossibile copiare l'URL tracking.",
            {
                title: copied ? "Successo" : "Ops..",
                type: copied ? "success" : "error",
            }
        );

        closeTrackingMenu();
    }, [closeTrackingMenu, selectedTrackingHref]);

    /**
     * Apre l'URL tracking selezionato in una nuova scheda sicura.
     */
    const openTrackingUrl = useCallback(() => {
        if (!selectedTrackingHref) {
            return;
        }

        window.open(selectedTrackingHref, "_blank", "noopener,noreferrer");
        closeTrackingMenu();
    }, [closeTrackingMenu, selectedTrackingHref]);

    /**
     * Richiede una pagina tracking senza aggiornare il cursore globale finché
     * la prima pagina nuova non è stata effettivamente ricevuta.
     */
    const fetchTrackingsPage = useCallback(
        async (opts: {
            reset: boolean;
            uc?: UserChoose;
            sort?: HeaderSortPayload;
            includeTotals?: boolean;
        }) => {
            const nextUserChoose = buildUserChooseWithFilters(opts.uc);
            const normalizedSort = normalizeTrackingsSort(opts.sort ?? serverSortRef.current);
            const requestBody: UserChoose = { ...nextUserChoose };

            if (normalizedSort.sortField && normalizedSort.sortDirection) {
                requestBody.sortField = normalizedSort.sortField;
                requestBody.sortDirection = normalizedSort.sortDirection;
            } else {
                delete requestBody.sortField;
                delete requestBody.sortDirection;
            }

            if (opts.includeTotals) {
                requestBody.includeTotals = true;
            }

            // L'offset della prima pagina è locale: su errore i dati precedenti
            // restano navigabili e il cursore dell'infinite scroll rimane valido.
            const pageOffset = opts.reset ? { current: 0 } : offsetRef;
            const requestGeneration = requestGenerationRef.current;
            const controller = ensureAbortController();
            const result = await getData({
                userContext: (userContext || {}) as Record<string, unknown>,
                abortController: controller,
                body: requestBody,
                offset: pageOffset,
                setData: setRows,
                ChangeLoadStatus: changeLegacyLoadStatus,
                setTotal,
                shouldCommit: () =>
                    requestGeneration === requestGenerationRef.current && !controller.signal.aborted,
            });

            if (opts.reset && result && requestGeneration === requestGenerationRef.current) {
                offsetRef.current = pageOffset.current;
            }

            return result;
        },
        [buildUserChooseWithFilters, changeLegacyLoadStatus, ensureAbortController, userContext]
    );

    /**
     * Esegue un refresh senza cancellare righe o totale prima della risposta.
     * In caso di errore del sort conserva i dati e ripristina l'indicatore precedente.
     */
    const fetchFirstPage = useCallback(
        async (uc?: UserChoose, sort?: HeaderSortPayload) => {
            const generation = ++requestGenerationRef.current;
            const requestedSort = sort ?? serverSortRef.current;
            firstPageLoadingRef.current = true;

            cancelRequest();
            ensureAbortController();
            changeLoadStatus({ from: "table", bool: true });
            changeLoadStatus({ from: "search", bool: true });
            changeLoadStatus({ from: "infiniteScroll", bool: false });

            let success = false;
            try {
                success = await fetchTrackingsPage({
                    reset: true,
                    uc,
                    sort: requestedSort,
                    includeTotals: true,
                });
                if (success && generation === requestGenerationRef.current) {
                    lastCommittedSortRef.current = requestedSort;
                    lastCommittedFiltersRef.current = appliedFiltersRef.current;
                }
            } catch (error: any) {
                if (error?.name !== "AbortError") {
                    console.error(error);
                }
            } finally {
                if (generation === requestGenerationRef.current) {
                    firstPageLoadingRef.current = false;
                    if (!success) {
                        appliedFiltersRef.current = lastCommittedFiltersRef.current;
                        serverSortRef.current = lastCommittedSortRef.current;
                        setServerSort(lastCommittedSortRef.current);
                    }
                    changeLoadStatus({ from: "table", bool: false });
                    changeLoadStatus({ from: "search", bool: false });
                }
            }
            return success;
        },
        [cancelRequest, changeLoadStatus, ensureAbortController, fetchTrackingsPage]
    );

    /**
     * Carica il blocco successivo di righe quando la tabella arriva in fondo.
     */
    const infiniteScroll = useCallback(() => {
        if (firstPageLoadingRef.current || loadStatus.table || loadStatus.infiniteScroll) {
            return Promise.resolve(false);
        }

        if (total > 0 && rows.length >= total) {
            return Promise.resolve(false);
        }

        const generation = requestGenerationRef.current;
        changeLoadStatus({ from: "infiniteScroll", bool: true });

        return fetchTrackingsPage({ reset: false })
            .then((result) => {
                if (generation === requestGenerationRef.current) {
                    changeLoadStatus({ from: "infiniteScroll", bool: false });
                }
                return Boolean(result);
            })
            .catch((error: any) => {
                if (error?.name !== "AbortError") {
                    console.error(error);
                }

                if (generation === requestGenerationRef.current) {
                    changeLoadStatus({ from: "infiniteScroll", bool: false });
                }
                return false;
            });
    }, [
        changeLoadStatus,
        fetchTrackingsPage,
        loadStatus.infiniteScroll,
        loadStatus.table,
        rows.length,
        total,
    ]);

    /**
     * Esegue la ricerca esplicita dell'utente usando i filtri correnti.
     */
    const handleSearch = useCallback(() => {
        appliedFiltersRef.current = {
            clientFilterCodes: [...clientFilterCodes],
            fbNumber: String(fbNumber || ""),
            dateRange: { ...dateRange },
        };

        fetchFirstPage(buildUserChooseWithFilters());
    }, [
        buildUserChooseWithFilters,
        clientFilterCodes,
        dateRange,
        fbNumber,
        fetchFirstPage,
    ]);

    /**
     * Un solo evento sort produce un solo refresh. Il bootstrap non si riattiva
     * perché fetchTrackingsPage non dipende più da serverSort.
     */
    const handleServerSortChange = useCallback(
        ({ columnKey, sortDirection }: HeaderSortPayload) => {
            const previous = serverSortRef.current;
            const nextSort = resolveTrackingSortChange(
                { columnKey, sortDirection }, previous
            );
            if (previous.columnKey === nextSort.columnKey && previous.sortDirection === nextSort.sortDirection) {
                return;
            }
            serverSortRef.current = nextSort;
            setServerSort(nextSort);
            void fetchFirstPage(undefined, nextSort);
        },
        [fetchFirstPage]
    );

    /**
     * Ricerca clienti in modo debounced per alimentare il select del pannello filtri.
     */
    useEffect(() => {
        const query = customerSearch.trim();
        const customerAbortController = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                setCustomerLoading(true);

                // Il pannello Tracking deve ricercare gli stessi clienti autorizzati
                // nel pannello Clienti: OWNED oppure OWNED_AND_MEPA_CHANNELS.
                // Il servizio Fido applica lo scope lato server; non utilizzare
                // "quotations", che restringe la ricerca agli agenti delle quotazioni.
                const params = new URLSearchParams({
                    query,
                    context: "customers_panel",
                    limit: "20",
                });

                const items = await SearchCustomersAPI({
                    abortController: customerAbortController,
                    params: params.toString(),
                    ChangeLoadStatus: () => undefined,
                });

                if (!items) {
                    return;
                }

                setCustomerOptions((prev) => mergeCustomerOptions(prev, items));
            } catch (error: any) {
                if (error?.name !== "AbortError") {
                    console.error("Errore ricerca clienti:", error);
                }
            } finally {
                setCustomerLoading(false);
            }
        }, 300);

        return () => {
            window.clearTimeout(timer);
            customerAbortController.abort();
        };
    }, [customerSearch]);

    /**
     * Esegue il bootstrap iniziale del layout quando il contesto utente e disponibile.
     */
    useEffect(() => {
        if (userContext?.details === undefined || userContext?.details === null) {
            return undefined;
        }

        setLoadStatus(TRACKINGS_INITIAL_LOAD_STATUS);
        fetchFirstPage(baseUserChooseRef.current);

        return () => {
            cancelRequest();
        };
    }, [cancelRequest, fetchFirstPage, userContext?.details]);

    return {
        filters: {
            isOpen: isFiltersMenuOpen,
            anchorRef: filtersMenuAnchorRef,
            fbNumber,
            setFbNumber,
            dateRange,
            setDateRange,
            clientFilterCodes,
            setClientFilterCodes,
            customerOptions,
            customerLoading,
            onCustomerSearchChange: handleCustomerSearchChange,
            openMenu: openFiltersMenu,
            closeMenu: closeFiltersMenu,
            resetFilters,
        },
        table: {
            columns,
            setColumns,
            rows,
            setRows,
            total,
            loadStatus,
            serverSort,
            infiniteScroll,
            onSortChange: handleServerSortChange,
        },
        trackingMenu: {
            isOpen: isTrackingMenuOpen,
            anchorRef: trackingMenuAnchorRef,
            selectedTrackingUrl,
            selectedTrackingHref,
            openMenu: openTrackingMenu,
            closeMenu: closeTrackingMenu,
            copyUrl: copyTrackingUrl,
            openUrl: openTrackingUrl,
        },
        handleSearch,
    };
}
