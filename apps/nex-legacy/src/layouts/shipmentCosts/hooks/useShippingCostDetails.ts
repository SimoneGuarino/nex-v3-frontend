import { enqueueSnackbar } from "components/MessageBox";
import { useEffect, useRef, useState } from "react";
import {
    getShippingCostDetailsData,
    type ShippingCostDetailsResponse,
} from "../fetchdata/detailsData";

interface UseShippingCostDetailsArgs {
    enabled: boolean;
    orderNumber?: string | null;
    supplier?: string | null;
    competenceMonth?: string | null;
    fallbackErrorMessage: string;
    notifyOnError?: boolean;
    resetOnDisable?: boolean;
}

interface UseShippingCostDetailsResult {
    details: ShippingCostDetailsResponse | null;
    loading: boolean;
    error: string | null;
}

/**
 * hook usato per gestire i dettagli di un ordine
 * @param param0 
 * @returns 
 */
export function useShippingCostDetails({
    enabled,
    orderNumber,
    supplier,
    competenceMonth,
    fallbackErrorMessage,
    notifyOnError = true,
    resetOnDisable = false,
}: UseShippingCostDetailsArgs): UseShippingCostDetailsResult {
    const [details, setDetails] = useState<ShippingCostDetailsResponse | null>(null);//state con cui passiamo la response della chiamata
    const [loading, setLoading] = useState<boolean>(false);//state di loading
    const [error, setError] = useState<string | null>(null);//state di error
    const abortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        const safeOrderNumber = String(orderNumber ?? "").trim();
        const safeSupplier = String(supplier ?? "").trim();
        const safeCompetenceMonth = String(competenceMonth ?? "").trim();

        if (!enabled) {
            abortControllerRef.current?.abort();
            if (resetOnDisable) {
                setDetails(null);
                setLoading(false);
                setError(null);
            }
            return;
        }

        if (!safeOrderNumber) {
            setDetails(null);
            setLoading(false);
            setError(null);
            return;
        }

        abortControllerRef.current?.abort();
        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        setDetails(null);
        setLoading(true);
        setError(null);

        getShippingCostDetailsData({
            orderNumber: safeOrderNumber,
            supplier: safeSupplier || undefined,
            competenceMonth: safeCompetenceMonth || undefined,
            abortController,
        })
            .then((response) => {
                if (abortController.signal.aborted) return;
                setDetails(response);
            })
            .catch((err: any) => {
                if (abortController.signal.aborted || err?.name === "AbortError") return;

                const rawMessage = err?.message?.msg || err?.message || err?.msg || fallbackErrorMessage;
                const errorMessage = typeof rawMessage === "string" ? rawMessage : fallbackErrorMessage;

                setError(errorMessage);
                if (notifyOnError) {
                    enqueueSnackbar(errorMessage, {
                        title: "Ops..",
                        type: "error",
                    });
                }
            })
            .finally(() => {
                if (abortController.signal.aborted) return;
                setLoading(false);
            });

        return () => {
            abortController.abort();
        };
    }, [
        competenceMonth,
        enabled,
        fallbackErrorMessage,
        notifyOnError,
        orderNumber,
        resetOnDisable,
        supplier,
    ]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    return {
        details,
        loading,
        error,
    };
}

