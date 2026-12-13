import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import {
    createMepaTenderManualTimelineEvent,
    submitMepaTemporalReviews,
    submitMepaTemporalPlan,
    deleteMepaTenderManualTimelineEvent,
    getMepaTenderTimelineExperience,
    updateMepaTenderManualTimelineEvent,
} from "../fetchData/mepaAi";
import type {
    MepaManualTimelineEventInput,
    MepaTemporalReviewBatch,
    MepaTemporalPlanSubmission,
    MepaTimelineExperienceReadModel,
    MepaTimelineLoadError,
} from "../domain/timeline.types";

type UseMepaTimelineControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    tenderId?: string | null;
};

function normalizeTimelineError(error: any): MepaTimelineLoadError {
    const payload = error?.payload ?? error?.body ?? null;
    const aborted = error?.name === "AbortError" || /aborted|aborterror/i.test(String(error?.message ?? ""));
    return {
        status: Number.isFinite(Number(error?.status)) ? Number(error.status) : null,
        code: String(payload?.code ?? (aborted ? "MEPA_TIMELINE_EXPERIENCE_REQUEST_ABORTED" : error?.code) ?? "MEPA_TIMELINE_EXPERIENCE_LOAD_FAILED"),
        message: String(payload?.error ?? (aborted ? "La richiesta della timeline è scaduta o è stata annullata." : error?.message) ?? "Timeline gara non disponibile."),
        correlationId: payload?.meta?.correlationId ? String(payload.meta.correlationId) : null,
    };
}

/**
 * Owns the lifecycle of the UI-ready Timeline Experience read model.
 *
 * The controller keeps one in-flight request per tender, caches the latest valid
 * projection for Overview/Timeline reuse and invalidates stale responses when the
 * user changes workspace. It never derives semantic truth client-side.
 */
export function useMepaTimelineController({ abortController, tenderId }: UseMepaTimelineControllerParams) {
    const requestSeqRef = useRef(0);
    const mutationEpochRef = useRef(0);
    const mutationInFlightRef = useRef(false);
    const inFlightRef = useRef<Promise<MepaTimelineExperienceReadModel | null> | null>(null);
    const loadedTenderIdRef = useRef<string | null>(null);
    const errorTenderIdRef = useRef<string | null>(null);
    const loadingTenderIdRef = useRef<string | null>(null);
    const timelineRef = useRef<MepaTimelineExperienceReadModel | null>(null);
    const [timeline, setTimeline] = useState<MepaTimelineExperienceReadModel | null>(null);
    const [timelineLoading, setTimelineLoading] = useState(false);
    const [timelineError, setTimelineError] = useState<MepaTimelineLoadError | null>(null);
    const [timelineMutationLoading, setTimelineMutationLoading] = useState(false);
    const [timelineMutationError, setTimelineMutationError] = useState<MepaTimelineLoadError | null>(null);

    const resetTimeline = useCallback(() => {
        requestSeqRef.current += 1;
        mutationEpochRef.current += 1;
        mutationInFlightRef.current = false;
        inFlightRef.current = null;
        loadedTenderIdRef.current = null;
        errorTenderIdRef.current = null;
        loadingTenderIdRef.current = null;
        timelineRef.current = null;
        setTimeline(null);
        setTimelineError(null);
        setTimelineLoading(false);
        setTimelineMutationLoading(false);
        setTimelineMutationError(null);
    }, []);

    useEffect(() => {
        resetTimeline();
    }, [tenderId, resetTimeline]);

    const loadTimeline = useCallback(async (options?: { force?: boolean }) => {
        if (!tenderId) return null;
        if (!options?.force && loadedTenderIdRef.current === tenderId && timelineRef.current) return timelineRef.current;
        if (inFlightRef.current) return inFlightRef.current;

        const requestSeq = ++requestSeqRef.current;
        loadingTenderIdRef.current = tenderId;
        errorTenderIdRef.current = null;
        setTimelineLoading(true);
        setTimelineError(null);

        const request = (async () => {
            try {
                const response = await getMepaTenderTimelineExperience({ abortController, tenderId });
                const next = response?.data ?? null;
                if (requestSeq === requestSeqRef.current) {
                    timelineRef.current = next;
                    setTimeline(next);
                    loadedTenderIdRef.current = next ? tenderId : null;
                    errorTenderIdRef.current = null;
                }
                return next;
            } catch (error: any) {
                if (requestSeq === requestSeqRef.current) {
                    errorTenderIdRef.current = tenderId;
                    setTimelineError(normalizeTimelineError(error));
                }
                return null;
            } finally {
                if (requestSeq === requestSeqRef.current) {
                    setTimelineLoading(false);
                    loadingTenderIdRef.current = null;
                    inFlightRef.current = null;
                }
            }
        })();

        inFlightRef.current = request;
        return request;
    }, [abortController, tenderId]);


    const runMutation = useCallback(async (mutation: () => Promise<unknown>) => {
        if (!tenderId || mutationInFlightRef.current) return false;
        const mutationEpoch = mutationEpochRef.current;
        mutationInFlightRef.current = true;
        setTimelineMutationLoading(true);
        setTimelineMutationError(null);
        try {
            await mutation();
            if (mutationEpoch !== mutationEpochRef.current) return false;
            // Wait out any GET that began before the mutation, then request the committed projection.
            if (inFlightRef.current) await inFlightRef.current;
            if (mutationEpoch !== mutationEpochRef.current) return false;
            await loadTimeline({ force: true });
            return mutationEpoch === mutationEpochRef.current;
        } catch (error: any) {
            if (mutationEpoch === mutationEpochRef.current) setTimelineMutationError(normalizeTimelineError(error));
            return false;
        } finally {
            if (mutationEpoch === mutationEpochRef.current) {
                mutationInFlightRef.current = false;
                setTimelineMutationLoading(false);
            }
        }
    }, [loadTimeline, tenderId]);

    const submitTemporalReviews = useCallback((input: MepaTemporalReviewBatch) => (
        runMutation(async () => {
            const response = await submitMepaTemporalReviews({ abortController, tenderId: tenderId as string, input });
            if (response?.success !== true || response.data?.accepted !== true || response.data.applied !== true || (response.data.queued?.length ?? 0) !== 0) {
                throw new Error("Il backend non ha confermato l'applicazione incrementale. Aggiorna i dati e verifica la versione del servizio AI.");
            }
        })
    ), [abortController, runMutation, tenderId]);

    const submitTemporalPlan = useCallback((input: MepaTemporalPlanSubmission) => (
        runMutation(async () => {
            const response = await submitMepaTemporalPlan({ abortController, tenderId: tenderId as string, input });
            if (response?.success !== true || response.data?.accepted !== true || response.data.applied !== true || !Array.isArray(response.data.queued) || response.data.queued.length !== 0) {
                throw new Error("Pianificazione non confermata. Aggiorna il calendario e verifica il servizio AI.");
            }
        })
    ), [abortController, runMutation, tenderId]);

    const createManualEvent = useCallback((input: MepaManualTimelineEventInput) => (
        runMutation(() => createMepaTenderManualTimelineEvent({
            abortController,
            tenderId: tenderId as string,
            input,
        }))
    ), [abortController, runMutation, tenderId]);

    const updateManualEvent = useCallback((params: {
        eventId: string;
        expectedRevision: number;
        input: Partial<MepaManualTimelineEventInput>;
    }) => (
        runMutation(() => updateMepaTenderManualTimelineEvent({
            abortController,
            tenderId: tenderId as string,
            ...params,
        }))
    ), [abortController, runMutation, tenderId]);

    const deleteManualEvent = useCallback((params: { eventId: string; expectedRevision: number }) => (
        runMutation(() => deleteMepaTenderManualTimelineEvent({
            abortController,
            tenderId: tenderId as string,
            ...params,
        }))
    ), [abortController, runMutation, tenderId]);

    const visibleTimeline = loadedTenderIdRef.current === tenderId ? timeline : null;
    const visibleError = errorTenderIdRef.current === tenderId ? timelineError : null;
    const visibleLoading = loadingTenderIdRef.current === tenderId ? timelineLoading : false;

    return {
        timeline: visibleTimeline,
        timelineLoading: visibleLoading,
        timelineError: visibleError,
        timelineMutationLoading,
        timelineMutationError,
        loadTimeline,
        resetTimeline,
        createManualEvent,
        submitTemporalReviews,
        submitTemporalPlan,
        updateManualEvent,
        deleteManualEvent,
    };
}
