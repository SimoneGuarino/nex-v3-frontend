import { enqueueSnackbar } from "components/MessageBox";
// src/layouts/stocks/payments/index.tsx
import React, {
    useContext,
    useEffect,
    useState,
    useRef,
    useCallback,
    MutableRefObject,
    useMemo,
} from "react";

import { getUserSocket } from "@nex/realtime-core";

import { UserContext } from "../../../context/UserContext";

import { Tooltip } from "react-tooltip";

// components
import Loader from "../../../Loader";
import { FDBox } from "@nex/fd-ui";

// fetch data
import { FiltersDataAPI } from "./fetchData/filtersData";
import { DataRetriveAPI, type PaymentRow } from "./fetchData/data";

// layout
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";

// icons
import { MdFilterList } from "react-icons/md";
import { IoSearch } from "react-icons/io5";

// altri componenti
import { TableVirtualized } from "components/Virtualized/table";
import { Column } from "components/Virtualized/table/headerVirtualized";

/* Context menu + pannello filtri */
import { ContextMenu } from "@nex/fd-ui";
import { FiltersPanel, type Customer } from "./filters/index";
import type { PaymentsSortDirection, PaymentsSortField, UserChoose } from "./types";

// tour
import { useSectionTour } from "tour/useSectionTour";
import { Role } from "tour/types";
import { FDButton } from "@nex/fd-ui";


/* =======================
   Tipi locali e utility
   ======================= */

type LoadStatus = {
    table: boolean;
    filters: boolean;
    search: boolean;
    infiniteScroll: boolean;
};

type ChangeLoadArgs = { from: keyof LoadStatus; bool?: boolean };
type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

const SORT_FIELD_BY_COLUMN_KEY: Record<string, PaymentsSortField> = {
    NUMOV: "NUMOV",
    DAMOV: "DAMOV",
    CDCLI: "CDCLI",
    CLIFO: "CLIFO",
    RASCL: "RASCL",
    CDAGE: "CDAGE",
    IMPMO: "IMPMO",
    CAUSA: "CAUSA",
    DERIG: "DERIG",
};

function normalizePaymentsSort(sort: HeaderSortPayload): {
    sortField?: PaymentsSortField;
    sortDirection?: PaymentsSortDirection;
} {
    const field = SORT_FIELD_BY_COLUMN_KEY[String(sort.columnKey || "").trim()];
    if (!field) return {};

    if (sort.sortDirection === 1) {
        return { sortField: field, sortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { sortField: field, sortDirection: "desc" };
    }

    return {};
}


type UserContextMinimal = {
    details:
    | undefined
    | null
    | {
        _id?: string;
        ruolo?: string | number;
        codici?: { agente?: string | null };
        permissions?: unknown;
    };
    token?: string;
};

type AbortRef = MutableRefObject<AbortController | null>;


/* =======================
   Componente
   ======================= */

function Payments() {
    // hooks utente / contesto
    const [userContext] = useContext(UserContext) as [
        UserContextMinimal,
        React.Dispatch<React.SetStateAction<UserContextMinimal>>
    ];

    // load status
    const [loadStatus, setLoadStatus] = useState<LoadStatus>({
        table: true,
        filters: true,
        search: true,
        infiniteScroll: false,
    });

    const ChangeLoadStatus = useCallback(({ from, bool }: ChangeLoadArgs) => {
        setLoadStatus((prev) => ({
            ...prev,
            [from]: bool !== undefined ? bool : !prev[from],
        }));
    }, []);

    // tour
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!tour.isOpen) return false;
        return reason === "backdropClick" || reason === "clickAway" || reason === "escapeKeyDown";
    };

    const tour = useSectionTour({
        id: "nex_v2_payments",
        version: "2.0.0",
        user: {
            id: userContext?.details?._id ?? "",
            role: (userContext?.details?.ruolo as Role) ?? "Tester",
        },
        keys: "payments",
        actions: {
            1: () => {
                setFilterStatus(false);
            },
            2: () => {
                setFilterStatus(false);
            },
            3: () => {
                setFilterStatus(true);
            },
            7: () => {
                setFilterStatus(true);
            },
            8: () => {
                setFilterStatus(false);
            },
        },
    });

    // helper: filtri di default (come primo accesso)
    const getDefaultUserChoose = useCallback((): UserChoose => {
        return {
            nmv: "",
            acd: null,
            ccd: null,
            ird: null,
            erd: null,
        } as any;
    }, []);

    // filtri scelti dall’utente
    const [userChoose, setUserChoose] = useState<UserChoose>(getDefaultUserChoose());
    const [serverSort, setServerSort] = useState<HeaderSortPayload>({
        columnKey: "",
        sortDirection: 0,
    });

    // chiave per forzare remount tabella
    const [tableKey, setTableKey] = useState(0);

    // dati filtri (clienti)
    const [filtersData, setFiltersData] = useState<Customer[] | null>(null);

    // dati tabella (paginati + infinite scroll)
    const [rows, setRows] = useState<PaymentRow[]>([]);
    const [total, setTotal] = useState<number>(0);
    const offsetRef = useRef(0); // offset “già caricato”
    const PAGE_SIZE = 50;

    // stato pannello filtri in ContextMenu
    const [filterStatus, setFilterStatus] = useState<boolean>(false);
    const filterBtnRef = useRef<HTMLDivElement | null>(null);

    // abort controller per fetch
    const abortController = useRef<AbortController | null>(null) as AbortRef;
    const cancelRequest = () => {
        if (abortController.current) abortController.current.abort();
    };
    const ensureAbort = () => {
        if (!abortController.current || abortController.current.signal.aborted) {
            abortController.current = new AbortController();
        }
        return abortController.current;
    };

    const openErrorSB = (icon: string, message: string) => {
        enqueueSnackbar(message, { title: "Focelda Dashboard", type: icon === "success" || icon === "error" || icon === "info" ? icon : "warning" });
    };

    // Current committed view state for the shared socket callback.
    const paymentViewRef = useRef({ userChoose, rowCount: rows.length });
    React.useLayoutEffect(() => {
        paymentViewRef.current = { userChoose, rowCount: rows.length };
    }, [userChoose, rows.length]);

    /* ========= Calcola filtri attivi per tooltip ========= */
    const { filtersCount, filtersTooltip } = useMemo(() => {
        const active: string[] = [];

        if (userChoose.nmv && userChoose.nmv.trim()) {
            active.push(`Movimento: ${userChoose.nmv}`);
        }
        if (userChoose.acd) {
            active.push(`Agente: ${userChoose.acd}`);
        }
        if (userChoose.ccd) {
            active.push(`Cliente: ${userChoose.ccd}`);
        }
        if (userChoose.dateRange && (userChoose.ird || userChoose.erd)) {
            const from = userChoose.ird ? userChoose.ird : "inizio";
            const to = userChoose.erd ? userChoose.erd : "fine";
            active.push(`Date: ${from} → ${to}`);
        }

        return {
            filtersCount: active.length,
            filtersTooltip: active.length > 0 ? active.join("\n") : "Nessun filtro attivo",
        };
    }, [userChoose]);

    /* ========= Sincronizza date se range disattivato ========= */
    // Rimosso - gestito dal BE

    /* ========= Fetch filtri clienti ========= */
    const FiltersData = useCallback(() => {
        ChangeLoadStatus({ from: "filters", bool: true });
        ensureAbort();

        FiltersDataAPI(
            userContext as any,
            abortController as any,
            (res: Customer[]) => setFiltersData(res),
            ChangeLoadStatus as any
        );
    }, [userContext, ChangeLoadStatus]);

    /* ========= Fetch pagamenti (prima pagina o append) ========= */
    const fetchPaymentsPage = useCallback(
        async (opts: { reset: boolean; uc?: UserChoose; sort?: HeaderSortPayload }) => {
            const uc = opts.uc ?? userChoose;
            const sort = opts.sort ?? serverSort;

            ensureAbort();

            const offset = opts.reset ? 0 : offsetRef.current;
            const normalizedSort = normalizePaymentsSort(sort);
            const userChooseWithPagination: UserChoose = {
                ...uc,
                ofs: offset,
                limit: PAGE_SIZE,
            };
            if (normalizedSort.sortField && normalizedSort.sortDirection) {
                userChooseWithPagination.sortField = normalizedSort.sortField;
                userChooseWithPagination.sortDirection = normalizedSort.sortDirection;
            } else {
                delete userChooseWithPagination.sortField;
                delete userChooseWithPagination.sortDirection;
            }

            return new Promise<boolean>((resolve) => {
                DataRetriveAPI(
                    { token: userContext.token, details: userContext.details } as any,
                    abortController as any,
                    (items: PaymentRow[]) => {
                        if (opts.reset) {
                            setRows(items);
                            offsetRef.current = items.length;
                        } else {
                            // append senza duplicati (NUMOV)
                            setRows((prev) => {
                                const seen = new Set(prev.map((r) => r.NUMOV));
                                const toAdd = items.filter((r) => !seen.has(r.NUMOV));
                                return [...prev, ...toAdd];
                            });
                            offsetRef.current = offset + items.length;
                        }

                        resolve(items.length > 0);
                    },
                    userChooseWithPagination,
                    ChangeLoadStatus as any,
                    [],
                    () => { },
                    (n: number) => {
                        setTotal(n);
                    }
                );
            });
        },
        [userChoose, serverSort, PAGE_SIZE, userContext.token, userContext.details, ChangeLoadStatus]
    );

    /* ========= Fetch prima pagina ========= */
    const fetchFirstPage = useCallback(
        async (uc?: UserChoose, sort?: HeaderSortPayload) => {
            try {
                ChangeLoadStatus({ from: "table", bool: true });
                ChangeLoadStatus({ from: "search", bool: true });

                offsetRef.current = 0;
                setRows([]);
                setTotal(0);

                await fetchPaymentsPage({ reset: true, uc, sort });

                ChangeLoadStatus({ from: "table", bool: false });
                ChangeLoadStatus({ from: "search", bool: false });
            } catch (e: any) {
                console.error(e);
                openErrorSB("error", e?.message || "Errore durante il recupero pagamenti");
                ChangeLoadStatus({ from: "table", bool: false });
                ChangeLoadStatus({ from: "search", bool: false });
            }
        },
        [ChangeLoadStatus, fetchPaymentsPage]
    );

    /* ========= Infinite scroll ========= */
    const infiniteScroll = useCallback(() => {
        if (loadStatus.table || loadStatus.infiniteScroll) return Promise.resolve(false);
        if (total && rows.length >= total) return Promise.resolve(false);

        ChangeLoadStatus({ from: "infiniteScroll", bool: true });

        return fetchPaymentsPage({ reset: false })
            .then((hasData) => {
                ChangeLoadStatus({ from: "infiniteScroll", bool: false });
                return hasData;
            })
            .catch((e: any) => {
                console.error(e);
                openErrorSB("error", e?.message || "Errore durante lo scroll infinito");
                ChangeLoadStatus({ from: "infiniteScroll", bool: false });
                return false;
            });
    }, [loadStatus.table, loadStatus.infiniteScroll, total, rows.length, ChangeLoadStatus, fetchPaymentsPage]);

    /* ========= Realtime socket ========= */
    useEffect(() => {
        const userId = userContext?.details?._id;
        if (!userId || !userContext?.token) return;
        const socket = getUserSocket();
        const subscribe = () => socket.emit("paymentsUserConnected", userId);
        const onPayments = (elements: { userID?: string; data?: PaymentRow[] }) => {
            if (elements?.userID !== userId || !Array.isArray(elements.data) || !elements.data.length) return;
            const incoming = elements.data;
            const { userChoose: filters, rowCount } = paymentViewRef.current;
            const hasRestrictiveFilters = !!filters.nmv || !!filters.acd || !!filters.ccd
                || !!(filters.dateRange && (filters.ird || filters.erd));
            // With an active filter or deeper pagination, don't splice unfiltered rows into the view.
            if (!hasRestrictiveFilters && rowCount <= PAGE_SIZE) {
                setRows((prev) => [...incoming, ...prev]);
                offsetRef.current += incoming.length;
                setTotal((prev) => prev + incoming.length);
            }
            openErrorSB("success", "Hai dei nuovi pagamenti!.");
        };
        socket.on("paymentsData", onPayments);
        socket.on("connect", subscribe);
        if (socket.connected) subscribe();
        return () => {
            socket.off("connect", subscribe);
            socket.off("paymentsData", onPayments);
        };
    }, [userContext?.details?._id, userContext?.token]);

    /* ========= Fetch iniziali ========= */
    useEffect(() => {
        if (userContext.details === undefined) return;

        setLoadStatus({ table: true, filters: true, search: true, infiniteScroll: false });

        FiltersData();
        fetchFirstPage(userChoose);

        return () => cancelRequest();
    }, [userContext.details]);

    /* ========= Azioni ========= */
    const Search = useCallback(
        (uc: UserChoose) => {
            setFilterStatus(false);
            fetchFirstPage(uc);
        },
        [fetchFirstPage]
    );

    const handleServerSortChange = useCallback(
        ({ columnKey, sortDirection }: HeaderSortPayload) => {
            setServerSort((prev) => {
                if (prev.columnKey === columnKey && prev.sortDirection === sortDirection) {
                    return prev;
                }
                return { columnKey, sortDirection };
            });
            fetchFirstPage(userChoose, { columnKey, sortDirection });
        },
        [fetchFirstPage, userChoose]
    );

    
    /* ========= Render ========= */
    return userContext.details === null ? (
        <>Error Loading User details</>
    ) : !userContext.details ? (
        <div>
            <Loader />
        </div>
    ) : (
        <DashboardLayout>
            <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" className="w-full flex justify-between items-center gap-3">
                <h1 className="text-xl font-bold">Pagamenti</h1>

                <div className="flex gap-2 items-center">
                    {/* apri pannello filtri */}
                    <div ref={filterBtnRef} data-tour="payments-fil">
                        <FDButton
                            variant="outline"
                            color="neutral"
                            size="small"
                            radius="md"
                            fullWidth
                            onClick={() => setFilterStatus(true)}
                            dataTooltipId="payments-tooltip"
                            dataTooltipContent={filtersTooltip}
                            rightIcon={MdFilterList({})}
                        >
                            Filtri
                            {filtersCount > 0 && (
                                <span className="text-xs nex-op-accent ml-1 font-bold">
                                    ({filtersCount})
                                </span>
                            )}
                        </FDButton>
                    </div>

                    {/* pulsante cerca esterno */}
                    <span data-tour="payments-ric">
                        <FDButton
                            radius="md"
                            variant="solid"
                            color="primary"
                            size="small"
                            onClick={() => Search(userChoose)}
                            dataTooltipId="payments-tooltip"
                            // dataTooltipContent="Cerca"
                            disabled={loadStatus.filters || loadStatus.table || loadStatus.search}
                            rightIcon={IoSearch({})}
                        >
                            Cerca
                        </FDButton>
                    </span>
                </div>
            </FDBox>
            
            <div className="w-full h-full mt-3" data-tour="payments-now">
                <TableVirtualized
                    key={tableKey}
                    footer={true}
                    data={rows as any}
                    setData={setRows as any}
                    tableName="Pagamenti"
                    textCenter
                    loadStatus={loadStatus.table as any}
                    results={total as any}
                    whereToFindData={false}
                    infiniteScroll={{
                        func: infiniteScroll as any,
                        loadStatus: loadStatus.infiniteScroll as any,
                    }}
                    headerSettings={{
                        onSortChange: handleServerSortChange,
                        sortState: serverSort,
                    }}
                    className="h-full"
                />
            </div>

            {/* Context menu filtri */}
            <ContextMenu panelPresentation="adaptive"
                openFor={filterStatus}
                pos={filterBtnRef}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    setFilterStatus(false);
                }}
                placement="auto"
                className="rounded-xl"
                panel={
                    <FiltersPanel
                        userContext={userContext as any}
                        filtersData={filtersData || []}
                        userChoose={userChoose}
                        setUserChoose={setUserChoose}
                        loadStatus={{ filters: loadStatus.filters, search: loadStatus.search }}
                        onApply={() => {
                            Search(userChoose);
                            setFilterStatus(false);
                        }}
                    />
                }
            />


            <Tooltip
                id="payments-tooltip"
                place="bottom"
                style={{
                    maxWidth: "15vw",
                    minWidth: 150,
                    fontSize: "0.87rem",
                    textAlign: "center",
                    zIndex: 999999,
                }}
            />
        </DashboardLayout>
    );
}

export default Payments;
