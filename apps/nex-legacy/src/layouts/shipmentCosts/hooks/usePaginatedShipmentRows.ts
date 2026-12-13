import { enqueueSnackbar } from "components/MessageBox";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";

interface PaginatedResponse<TItem> {
    items?: TItem[];
    total?: unknown;
    hasMore?: unknown;
}

interface FetchPageArgs<TQuery> {
    offset: number;
    query: TQuery;
    abortController: AbortController;
}

interface UsePaginatedShipmentRowsArgs<TItem, TRow, TQuery> {
    enabled: boolean;
    query: TQuery;
    // refreshKey forza il reload della prima pagina soltanto dopo una modifica reale dei dati.
    refreshKey?: unknown;
    fetchPageData: (args: FetchPageArgs<TQuery>) => Promise<PaginatedResponse<TItem>>;
    mapItem: (item: TItem) => TRow;
    fallbackErrorMessage: string;
}

interface UsePaginatedShipmentRowsResult<TRow> {
    rows: TRow[];
    setRows: Dispatch<SetStateAction<TRow[]>>;
    total: number;
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    tableResults: number;
    infiniteOffsetRef: MutableRefObject<number>;
    loadFirstPage: () => Promise<void>;
    loadMore: () => Promise<boolean>;
    // removeRows elimina risultati già risolti senza eseguire una nuova richiesta alla lista.
    removeRows: (shouldRemove: (row: TRow) => boolean) => void;
}

/**
 * callback per gestire le chiamate alle rotte "list"
 * gestisce la paginazione
 * @param param0 
 * @returns 
 */
export function usePaginatedShipmentRows<TItem, TRow, TQuery>({
    enabled,
    query,
    refreshKey,
    fetchPageData,
    mapItem,
    fallbackErrorMessage,
}: UsePaginatedShipmentRowsArgs<TItem, TRow, TQuery>): UsePaginatedShipmentRowsResult<TRow> {
    const [rows, setRows] = useState<TRow[]>([]);
    const [total, setTotal] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(true);
    const [loadingMore, setLoadingMore] = useState<boolean>(false);
    const [hasMore, setHasMore] = useState<boolean>(true);

    // rowsRef rende disponibile al comando di rimozione l'ultima lista confermata dal rendering.
    const rowsRef = useRef<TRow[]>([]);
    const offsetRef = useRef<number>(0);
    const abortControllerRef = useRef<AbortController | null>(null);
    const infiniteOffsetRef = useRef<number>(0);

    const ensureAbortController = useCallback(() => {
        if (!abortControllerRef.current || abortControllerRef.current.signal.aborted) {
            abortControllerRef.current = new AbortController();
        }

        return abortControllerRef.current;
    }, []);

    const fetchPage = useCallback(
        async ({ reset }: { reset: boolean }): Promise<boolean> => {
            if (reset) {
                abortControllerRef.current?.abort();
                abortControllerRef.current = new AbortController();
                offsetRef.current = 0;
                infiniteOffsetRef.current = 0;
            }

            try {
                const response = await fetchPageData({
                    offset: offsetRef.current,
                    query,
                    abortController: ensureAbortController(),
                });

                const nextRows = Array.isArray(response?.items) ? response.items.map((item) => mapItem(item)) : [];
                const nextOffset = offsetRef.current + nextRows.length;
                const totalValue = Number(response?.total);

                setRows((prev) => (reset ? nextRows : [...prev, ...nextRows]));
                setTotal((prev) => (Number.isFinite(totalValue) ? totalValue : prev));
                setHasMore(
                    typeof response?.hasMore === "boolean"
                        ? response.hasMore
                        : Number.isFinite(totalValue)
                            ? nextOffset < totalValue
                            : nextRows.length > 0
                );

                offsetRef.current = nextOffset;
                return true;
            } catch (error: any) {
                if (error?.name === "AbortError") {
                    return false;
                }

                const errorMessage = String(error?.message || error?.msg || fallbackErrorMessage);
                enqueueSnackbar(errorMessage, {
                    title: "Ops..",
                    type: "error",
                });
                return false;
            }
        },
        [ensureAbortController, fallbackErrorMessage, fetchPageData, mapItem, query]
    );

    const loadFirstPage = useCallback(async () => {
        setLoading(true);
        setLoadingMore(false);
        setHasMore(true);
        setRows([]);
        setTotal(0);

        await fetchPage({ reset: true });
        setLoading(false);
    }, [fetchPage]);

    const loadMore = useCallback(async (): Promise<boolean> => {
        if (loading || loadingMore || !hasMore) {
            return false;
        }

        setLoadingMore(true);
        const ok = await fetchPage({ reset: false });
        setLoadingMore(false);

        if (ok) {
            infiniteOffsetRef.current += 1;
        }

        return ok;
    }, [fetchPage, hasMore, loading, loadingMore]);

    /** Rimuove localmente le righe concluse e riallinea conteggio e offset della paginazione. */
    const removeRows = useCallback((shouldRemove: (row: TRow) => boolean) => {
        // Il predicato ricevuto dalla tabella identifica la riga tramite il suo id stabile.
        const remainingRows = rowsRef.current.filter((row) => !shouldRemove(row));
        // La differenza indica quante righe erano realmente presenti nella pagina caricata.
        const removedRowsCount = rowsRef.current.length - remainingRows.length;

        // Se la riga non è caricata, non vengono alterati lista, conteggio e cursore locali.
        if (removedRowsCount === 0) return;

        // Il riferimento viene aggiornato insieme allo stato per gestire anche salvataggi consecutivi rapidi.
        rowsRef.current = remainingRows;
        // La nuova lista viene applicata immediatamente, senza skeleton o refetch.
        setRows(remainingRows);
        // Il totale visibile deve diminuire insieme alla lista mostrata all'utente.
        setTotal((currentTotal) => Math.max(0, currentTotal - removedRowsCount));
        // L'offset torna indietro perché il dataset backend ora contiene meno elementi.
        offsetRef.current = Math.max(0, offsetRef.current - removedRowsCount);
    }, []);

    useEffect(() => {
        // Ogni caricamento o modifica effettuata dalla tabella mantiene il riferimento sincronizzato.
        rowsRef.current = rows;
    }, [rows]);

    useEffect(() => {
        if (!enabled) return;
        // La lettura rende esplicito che una variazione della revisione invalida i dati conservati.
        void refreshKey;
        loadFirstPage();

        return () => {
            abortControllerRef.current?.abort();
        };
    }, [enabled, loadFirstPage, refreshKey]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    const tableResults = useMemo(() => {
        if (Number.isFinite(total) && total > 0) {
            return total;
        }

        return hasMore ? rows.length + 1 : rows.length;
    }, [hasMore, rows.length, total]);

    return {
        rows,
        setRows,
        total,
        loading,
        loadingMore,
        hasMore,
        tableResults,
        infiniteOffsetRef,
        loadFirstPage,
        loadMore,
        // Il comando consente alle tabelle di recepire un salvataggio puntuale in memoria.
        removeRows,
    };
}
