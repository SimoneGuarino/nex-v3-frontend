import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction,
} from "react";
import { LoadQueriesAPI } from "../fetchData/getQueries";
import type { QueryAS400 as QueryAS400Type } from "../types";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseQueryAS400SavedQueriesReturn {
    loadingList: boolean;
    queries: QueryAS400Type[];
    setQueries: Dispatch<SetStateAction<QueryAS400Type[]>>;
    prependQuery: (query: QueryAS400Type) => void;
    updateQueryById: (id: string, query: QueryAS400Type) => void;
    removeQueryById: (id: string) => void;
    filter: string;
    setFilter: Dispatch<SetStateAction<string>>;
    visibleQueries: QueryAS400Type[];
    refreshQueries: () => void;
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Gestisce caricamento e filtro locale delle query salvate.
 * Include protezione da race conditions (request id + abort) durante refresh multipli.
 * @param userRole
 * @returns
 */
export function useQueryAS400SavedQueries(
    userRole: string
): UseQueryAS400SavedQueriesReturn {
    // loading lista query salvate
    const [loadingList, setLoadingList] = useState<boolean>(false);
    // dataset completo query ricevute da backend
    const [queries, setQueries] = useState<QueryAS400Type[]>([]);
    // filtro testuale locale (titolo/descrizione)
    const [filter, setFilter] = useState<string>("");
    // contatore monotono per invalidare risposte obsolete
    const requestIdRef = useRef<number>(0);
    // abort controller dell'ultima richiesta lista
    const listAbortRef = useRef<AbortController | null>(null);
    // ruolo corrente in ref per callback stabili senza dipendenze extra
    const userRoleRef = useRef<string>(userRole);

    // mantiene il ref del ruolo allineato all'ultimo valore
    useEffect(() => {
        userRoleRef.current = userRole;
    }, [userRole]);

    /**
     * Ricarica lista query:
     * - abort della richiesta precedente
     * - ignora risposte obsolete o non coerenti con ruolo corrente
     */
    const refreshQueries = useCallback(() => {
        const currentRole = userRoleRef.current;
        if (!currentRole) return;

        listAbortRef.current?.abort();
        const controller = new AbortController();
        listAbortRef.current = controller;
        const requestId = ++requestIdRef.current;

        setLoadingList(true);
        LoadQueriesAPI({
            abortLike: controller,
            parseDates: true,
            onComplete: (data) => {
                if (controller.signal.aborted) return;
                if (requestId !== requestIdRef.current) return;
                if (currentRole !== userRoleRef.current) return;

                setLoadingList(false);
                if (Array.isArray(data)) {
                    setQueries(data as QueryAS400Type[]);
                }
            },
        });
    }, []);

    // primo caricamento / reload quando cambia il ruolo utente
    useEffect(() => {
        if (!userRole) return;
        refreshQueries();
    }, [refreshQueries, userRole]);

    // cleanup unmount: abort eventuale fetch pendente
    useEffect(
        () => () => {
            listAbortRef.current?.abort();
        },
        []
    );

    /**
     * Lista visibile filtrata lato client per titolo/descrizione.
     */
    const visibleQueries = useMemo(() => {
        const normalizedFilter = filter.trim().toLowerCase();
        if (!normalizedFilter) return queries;

        return queries.filter(
            (query) =>
                query.titolo.toLowerCase().includes(normalizedFilter) ||
                (query.descrizione ?? "").toLowerCase().includes(normalizedFilter)
        );
    }, [filter, queries]);

    /**
     * Inserisce una query in testa alla lista (es. dopo create).
     * @param query
     */
    const prependQuery = useCallback((query: QueryAS400Type) => {
        setQueries((prev) => [query, ...prev]);
    }, []);

    /**
     * Sostituisce una query per id (es. dopo update).
     * @param id
     * @param query
     */
    const updateQueryById = useCallback((id: string, query: QueryAS400Type) => {
        setQueries((prev) => prev.map((item) => (item.id === id ? query : item)));
    }, []);

    /**
     * Rimuove una query per id (es. dopo delete).
     * @param id
     */
    const removeQueryById = useCallback((id: string) => {
        setQueries((prev) => prev.filter((item) => item.id !== id));
    }, []);

    return {
        loadingList,
        queries,
        setQueries,
        prependQuery,
        updateQueryById,
        removeQueryById,
        filter,
        setFilter,
        visibleQueries,
        refreshQueries,
    };
}

export default useQueryAS400SavedQueries;
