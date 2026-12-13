import { enqueueSnackbar } from "components/MessageBox";
import { useEffect, useRef, useState } from "react";

interface UseShipmentAbortableLoaderArgs<TData> {
    enabled: boolean;
    initialData: TData;
    fetcher: (abortController: AbortController) => Promise<TData>;
    fallbackErrorMessage: string;
    // refreshKey permette un aggiornamento esplicito anche quando filtri e fetcher non cambiano.
    refreshKey?: unknown;
    // Durante un refresh esplicito conserva i dati correnti fino all'arrivo della nuova risposta.
    keepDataOnRefresh?: boolean;
}

interface UseShipmentAbortableLoaderResult<TData> {
    data: TData;
    loading: boolean;
    error: string | null;
}

/**
 * callback generica per abortire le chiamate fetch
 * @param param0 
 * @returns 
 */
export function useShipmentAbortableLoader<TData>({
    enabled,
    initialData,
    fetcher,
    fallbackErrorMessage,
    refreshKey,
    keepDataOnRefresh = false,
}: UseShipmentAbortableLoaderArgs<TData>): UseShipmentAbortableLoaderResult<TData> {
    const [data, setData] = useState<TData>(initialData);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const hasStartedRef = useRef(false);
    const previousRefreshKeyRef = useRef(refreshKey);

    useEffect(() => {
        if (!enabled) return;

        abortControllerRef.current?.abort();
        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        const isExplicitRefresh = hasStartedRef.current
            && !Object.is(previousRefreshKeyRef.current, refreshKey);
        previousRefreshKeyRef.current = refreshKey;
        hasStartedRef.current = true;

        // I refresh mirati possono aggiornare in background senza sostituire la card con uno skeleton.
        if (!keepDataOnRefresh || !isExplicitRefresh) {
            setLoading(true);
        }
        // Ogni nuova richiesta azzera l'errore precedente prima di caricare i dati aggiornati.
        setError(null);

        fetcher(abortController)
            .then((response) => {
                if (abortController.signal.aborted) return;
                setData(response);
            })
            .catch((error: any) => {
                if (abortController.signal.aborted || error?.name === "AbortError") return;

                const backendMessage = error?.message?.msg || error?.message || error?.msg || fallbackErrorMessage;
                const message = typeof backendMessage === "string" ? backendMessage : fallbackErrorMessage;
                // L'errore viene restituito anche al componente, che può evitare di mostrare dati obsoleti.
                setError(message);

                enqueueSnackbar(message, {
                    title: "Ops..",
                    type: "error",
                });
            })
            .finally(() => {
                if (abortController.signal.aborted) return;
                setLoading(false);
            });

        return () => {
            abortController.abort();
        };
    }, [enabled, fallbackErrorMessage, fetcher, keepDataOnRefresh, refreshKey]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    return {
        data,
        loading,
        error,
    };
}

