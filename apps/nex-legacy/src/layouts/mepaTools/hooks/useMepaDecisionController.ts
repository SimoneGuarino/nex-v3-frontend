import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { evaluateMepaTenderDecision, getMepaTenderDecision, setMepaTenderDecision, updateMepaTenderDecisionChecklist } from "../fetchData/mepaAi";
import type { MepaTenderDecision, MepaTenderDecisionChecklist, MepaTenderScreeningItem } from "../types";

type UseMepaDecisionControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    tenderId?: string | null;
    setLoading: (loading: string | null) => void;
    refreshWorkspaceData: (tenderId?: string, options?: { force?: boolean }) => Promise<void> | void;
};

/**
 * Owns the operational GO/NO-GO decision state for a tender.
 *
 * The decision is deliberately separated from AI outputs: the backend evaluates
 * blockers, while the user stores the formal decision with a mandatory reason.
 * This hook only coordinates transport and stale-response guards.
 */
export function useMepaDecisionController({ abortController, tenderId, setLoading, refreshWorkspaceData }: UseMepaDecisionControllerParams) {
    const requestSeqRef = useRef(0);
    const evaluateInFlightRef = useRef(false);
    const submitInFlightRef = useRef(false);
    const [decision, setDecision] = useState<MepaTenderDecision | null>(null);

    const resetDecision = useCallback(() => {
        requestSeqRef.current += 1;
        setDecision(null);
    }, []);

    useEffect(() => {
        resetDecision();
    }, [tenderId, resetDecision]);

    const loadDecision = useCallback(async () => {
        if (!tenderId) return;
        const requestSeq = ++requestSeqRef.current;
        try {
            setLoading("decision");
            const res = await getMepaTenderDecision({ abortController, tenderId });
            if (requestSeq === requestSeqRef.current) setDecision(res?.data ?? null);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Decisione gara non disponibile.", { variant: "warning" } as any);
        } finally {
            if (requestSeq === requestSeqRef.current) setLoading(null);
        }
    }, [abortController, tenderId, setLoading]);

    const evaluateDecision = useCallback(async () => {
        if (!tenderId || evaluateInFlightRef.current) return;
        evaluateInFlightRef.current = true;
        try {
            setLoading("decision-evaluate");
            const res = await evaluateMepaTenderDecision({ abortController, tenderId });
            setDecision(res?.data ?? null);
            enqueueSnackbar?.("Quality gate decisionale ricalcolato.", { variant: "success" } as any);
            await refreshWorkspaceData(tenderId, { force: true });
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Ricalcolo quality gate non riuscito.", { variant: "error" } as any);
        } finally {
            evaluateInFlightRef.current = false;
            setLoading(null);
        }
    }, [abortController, tenderId, setLoading, refreshWorkspaceData]);

    const updateChecklist = useCallback(async (checklist: Partial<MepaTenderDecisionChecklist> & { screeningChecklist?: Array<Partial<MepaTenderScreeningItem> & { key: string }> }, notes?: string | null) => {
        if (!tenderId) return;
        try {
            setLoading("decision-checklist");
            const res = await updateMepaTenderDecisionChecklist({ abortController, tenderId, checklist, notes });
            setDecision(res?.data ?? null);
            enqueueSnackbar?.("Checklist decisionale aggiornata.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Aggiornamento checklist non riuscito.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, tenderId, setLoading]);

    const submitDecision = useCallback(async (params: {
        decision: "GO" | "NO_GO";
        reason: string;
        confirmedBlockingReasons?: string[];
        overrideAcknowledged?: boolean;
    }) => {
        if (!tenderId || submitInFlightRef.current) return;
        submitInFlightRef.current = true;
        try {
            setLoading("decision-submit");
            const res = await setMepaTenderDecision({ abortController, tenderId, ...params });
            setDecision(res?.data ?? null);
            enqueueSnackbar?.("Decisione gara salvata.", { variant: "success" } as any);
            await refreshWorkspaceData(tenderId, { force: true });
        } catch (error: any) {
            console.error(error);
            const message = error?.body?.error ?? error?.message ?? "Decisione gara non salvata.";
            enqueueSnackbar?.(message, { variant: "error" } as any);
        } finally {
            submitInFlightRef.current = false;
            setLoading(null);
        }
    }, [abortController, tenderId, setLoading, refreshWorkspaceData]);

    return {
        decision,
        resetDecision,
        loadDecision,
        evaluateDecision,
        updateChecklist,
        submitDecision,
    };
}
