import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { getMepaDossierReport } from "../fetchData/mepaAi";
import type { MepaDossierOperationalReport } from "../types";

type UseMepaDossierControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    tenderId?: string | null;
    setLoading: (loading: string | null) => void;
};

/**
 * Owns the dossier read-model lifecycle for the selected MEPA tender.
 *
 * Dossier generation can be comparatively expensive because it combines
 * operational synthesis and structured requirements. The hook isolates the
 * side effects from the page shell and guards against stale responses when the
 * user switches tender while a request is still in flight.
 */
export function useMepaDossierController({ abortController, tenderId, setLoading }: UseMepaDossierControllerParams) {
    // Monotonic request sequence used to invalidate stale async responses.
    const requestSeqRef = useRef(0);

    // Operational dossier report used by the Dossier AI tab.
    const [dossierReport, setDossierReport] = useState<MepaDossierOperationalReport | null>(null);

    /** Clears dossier read models and invalidates any in-flight dossier request. */
    const resetDossierState = useCallback(() => {
        requestSeqRef.current += 1;
        setDossierReport(null);
    }, []);

    // A dossier belongs to one tender only; switching tender must clear stale data.
    useEffect(() => {
        resetDossierState();
    }, [tenderId, resetDossierState]);

    /** Loads the operational dossier report. */
    const loadDossierReport = useCallback(async () => {
        if (!tenderId) return;
        const requestSeq = ++requestSeqRef.current;
        try {
            setLoading("dossier-report");
            const res = await getMepaDossierReport({ abortController, tenderId });
            if (requestSeq !== requestSeqRef.current) return;
            setDossierReport(res?.data ?? null);
        } catch (error) {
            if (requestSeq !== requestSeqRef.current) return;
            console.error(error);
            enqueueSnackbar?.("Non riesco a generare il report operativo del dossier.", { variant: "warning" } as any);
        } finally {
            if (requestSeq === requestSeqRef.current) setLoading(null);
        }
    }, [abortController, tenderId, setLoading]);

    return {
        dossierReport,
        resetDossierState,
        loadDossierReport,
    };
}
