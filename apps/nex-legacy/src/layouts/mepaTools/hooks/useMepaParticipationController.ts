import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
    evaluateMepaTenderParticipationAssessment,
    getMepaTenderParticipationAudit,
    getMepaTenderParticipationAssessment,
    updateMepaTenderParticipationEconomicInputs,
    updateMepaTenderParticipationRequirements,
} from "../fetchData/mepaAi";
import type {
    MepaParticipationAuditEvent,
    MepaParticipationEconomicInputSet,
    MepaParticipationRequirementStatus,
    MepaTenderParticipationAssessment,
} from "../types";

type UseMepaParticipationControllerParams = {
    abortController: MutableRefObject<AbortController | null>;
    tenderId?: string | null;
    enabled?: boolean;
    canEvaluate?: boolean;
    setLoading: (loading: string | null) => void;
    refreshWorkspaceData: (
        tenderId?: string,
        options?: { force?: boolean },
    ) => Promise<void> | void;
};

const AUTHORITATIVE_RELOAD_CODES = new Set([
    "MEPA_PARTICIPATION_REVISION_CONFLICT",
    "MEPA_PARTICIPATION_IDEMPOTENCY_RESULT_SUPERSEDED",
    "MEPA_PARTICIPATION_ASSESSMENT_STALE",
    "MEPA_PARTICIPATION_SOURCE_NOT_READY",
    "MEPA_PARTICIPATION_WORKFLOW_SOURCE_NOT_READY",
]);

function participationErrorCode(error: any): string {
    return String(error?.body?.code ?? error?.code ?? "");
}

function requiresAuthoritativeReload(error: any): boolean {
    return AUTHORITATIVE_RELOAD_CODES.has(participationErrorCode(error));
}

function participationErrorMessage(error: any, fallback: string): string {
    return String(error?.body?.error ?? error?.message ?? fallback);
}

function participationIdempotencyKey(): string {
    if (typeof globalThis.crypto?.randomUUID === "function") {
        return globalThis.crypto.randomUUID();
    }
    return `mepa-participation-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Owns detailed participation reads and governed user mutations.
 *
 * Initial materialization is owned exclusively by the first-class
 * PARTICIPATION_SCREENING component in the durable workspace DAG. The client
 * never starts that evaluation as a side effect of opening a tab or receiving
 * a missing-read response. Detailed reads reuse normal tender visibility;
 * governed manual recalculation/review reuses the standard MEPA analysis-run
 * authorization instead of requiring participation-specific grants.
 */
export function useMepaParticipationController({
    abortController,
    tenderId,
    enabled = true,
    canEvaluate = false,
    setLoading,
    refreshWorkspaceData,
}: UseMepaParticipationControllerParams) {
    const requestSeqRef = useRef(0);
    const evaluateInFlightRef = useRef(false);
    const updateInFlightRef = useRef(false);
    const economicUpdateInFlightRef = useRef(false);
    const [assessment, setAssessment] =
        useState<MepaTenderParticipationAssessment | null>(null);
    const assessmentRef = useRef<MepaTenderParticipationAssessment | null>(null);
    const [assessmentError, setAssessmentError] = useState<string | null>(null);
    const [auditEvents, setAuditEvents] = useState<MepaParticipationAuditEvent[]>([]);

    useEffect(() => {
        assessmentRef.current = assessment;
    }, [assessment]);

    const resetAssessment = useCallback(() => {
        requestSeqRef.current += 1;
        setAssessment(null);
        setAssessmentError(null);
        setAuditEvents([]);
    }, []);

    useEffect(() => {
        resetAssessment();
    }, [tenderId, resetAssessment]);

    const loadAudit = useCallback(async () => {
        if (!enabled || !tenderId) return;
        try {
            const response = await getMepaTenderParticipationAudit({
                abortController,
                tenderId,
                limit: 20,
            });
            setAuditEvents(response?.data ?? []);
        } catch (error: any) {
            console.error(error);
        }
    }, [abortController, enabled, tenderId]);

    const reloadAuthoritativeAssessment = useCallback(async () => {
        if (!enabled || !tenderId) return null;
        const response = await getMepaTenderParticipationAssessment({
            abortController,
            tenderId,
        });
        const current = response?.data ?? null;
        setAssessment(current);
        setAssessmentError(null);
        await loadAudit();
        return current;
    }, [abortController, enabled, loadAudit, tenderId]);

    const recoverFromGovernedWriteError = useCallback(
        async (error: any, fallback: string) => {
            const message = participationErrorMessage(error, fallback);
            if (!requiresAuthoritativeReload(error)) {
                setAssessmentError(message);
                enqueueSnackbar?.(message, { variant: "error" } as any);
                return;
            }

            try {
                await reloadAuthoritativeAssessment();
                const conflictMessage =
                    participationErrorCode(error) ===
                    "MEPA_PARTICIPATION_REVISION_CONFLICT"
                        ? "La valutazione è stata modificata da un altro utente. È stata caricata la versione corrente: verifica i dati prima di riprovare."
                        : `${message} È stata caricata la versione corrente.`;
                setAssessmentError(conflictMessage);
                enqueueSnackbar?.(conflictMessage, {
                    variant: "warning",
                } as any);
            } catch (reloadError: any) {
                console.error(reloadError);
                const reloadMessage = participationErrorMessage(
                    reloadError,
                    "Impossibile ricaricare la valutazione corrente.",
                );
                setAssessmentError(reloadMessage);
                enqueueSnackbar?.(reloadMessage, { variant: "error" } as any);
            }
        },
        [reloadAuthoritativeAssessment],
    );

    const evaluateAssessment = useCallback(
        async (options: { silent?: boolean } = {}) => {
            if (!enabled || !canEvaluate || !tenderId || evaluateInFlightRef.current) return;
            evaluateInFlightRef.current = true;
            try {
                setLoading("participation-evaluate");
                setAssessmentError(null);
                const response = await evaluateMepaTenderParticipationAssessment({
                    abortController,
                    tenderId,
                    expectedRevision: assessmentRef.current?.governance?.revision ?? 0,
                    idempotencyKey: participationIdempotencyKey(),
                });
                setAssessment(response?.data ?? null);
                await loadAudit();
                if (!options.silent) {
                    enqueueSnackbar?.("Valutazione iniziale aggiornata.", {
                        variant: "success",
                    } as any);
                }
                await refreshWorkspaceData(tenderId, { force: true });
            } catch (error: any) {
                console.error(error);
                if (requiresAuthoritativeReload(error)) {
                    await recoverFromGovernedWriteError(
                        error,
                        "Valutazione iniziale non aggiornata.",
                    );
                } else {
                    const message = participationErrorMessage(
                        error,
                        "Valutazione iniziale non disponibile.",
                    );
                    setAssessmentError(message);
                    if (!options.silent) {
                        enqueueSnackbar?.(message, { variant: "error" } as any);
                    }
                }
            } finally {
                evaluateInFlightRef.current = false;
                setLoading(null);
            }
        },
        [
            abortController,
            canEvaluate,
            enabled,
            loadAudit,
            recoverFromGovernedWriteError,
            refreshWorkspaceData,
            setLoading,
            tenderId,
        ],
    );

    const loadAssessment = useCallback(async () => {
        if (!enabled || !tenderId) return;
        const requestSeq = ++requestSeqRef.current;
        try {
            setLoading("participation");
            setAssessmentError(null);
            const current = await reloadAuthoritativeAssessment();
            if (requestSeq !== requestSeqRef.current) return;
            setAssessment(current);
        } catch (error: any) {
            if (requestSeq !== requestSeqRef.current) return;
            if (
                participationErrorCode(error) ===
                "MEPA_PARTICIPATION_ASSESSMENT_REQUIRED"
            ) {
                // Initial materialization belongs to PARTICIPATION_SCREENING in
                // the durable workspace DAG. Reading the tab must never create a
                // second, user-driven evaluation outside that lifecycle.
                setAssessmentError(
                    "La valutazione automatica non è ancora materializzata sullo snapshot corrente.",
                );
                return;
            }
            console.error(error);
            setAssessmentError(
                participationErrorMessage(
                    error,
                    "Valutazione iniziale non disponibile.",
                ),
            );
        } finally {
            if (requestSeq === requestSeqRef.current) setLoading(null);
        }
    }, [
        enabled,
        reloadAuthoritativeAssessment,
        setLoading,
        tenderId,
    ]);

    const updateRequirements = useCallback(
        async (
            requirements: Array<{
                requirementId: string;
                status: MepaParticipationRequirementStatus | null;
                note?: string | null;
            }>,
        ) => {
            if (!enabled || !tenderId || updateInFlightRef.current || !requirements.length) {
                return;
            }
            updateInFlightRef.current = true;
            try {
                setLoading("participation-review");
                const response = await updateMepaTenderParticipationRequirements({
                    abortController,
                    tenderId,
                    expectedRevision: assessmentRef.current?.governance?.revision ?? 0,
                    idempotencyKey: participationIdempotencyKey(),
                    requirements,
                });
                setAssessment(response?.data ?? null);
                setAssessmentError(null);
                await loadAudit();
                enqueueSnackbar?.("Verifica di partecipabilità aggiornata.", {
                    variant: "success",
                } as any);
            } catch (error: any) {
                console.error(error);
                await recoverFromGovernedWriteError(
                    error,
                    "Revisione non salvata.",
                );
            } finally {
                updateInFlightRef.current = false;
                setLoading(null);
            }
        },
        [
            abortController,
            enabled,
            loadAudit,
            recoverFromGovernedWriteError,
            setLoading,
            tenderId,
        ],
    );

    const updateEconomicInputs = useCallback(
        async (inputs: Partial<MepaParticipationEconomicInputSet>) => {
            if (!enabled || !tenderId || economicUpdateInFlightRef.current) return;
            economicUpdateInFlightRef.current = true;
            try {
                setLoading("participation-economic-inputs");
                const response = await updateMepaTenderParticipationEconomicInputs({
                    abortController,
                    tenderId,
                    expectedRevision: assessmentRef.current?.governance?.revision ?? 0,
                    idempotencyKey: participationIdempotencyKey(),
                    inputs,
                });
                setAssessment(response?.data ?? null);
                setAssessmentError(null);
                await loadAudit();
                enqueueSnackbar?.("Valutazione economica preliminare aggiornata.", {
                    variant: "success",
                } as any);
            } catch (error: any) {
                console.error(error);
                await recoverFromGovernedWriteError(
                    error,
                    "Input economici non salvati.",
                );
            } finally {
                economicUpdateInFlightRef.current = false;
                setLoading(null);
            }
        },
        [
            abortController,
            enabled,
            loadAudit,
            recoverFromGovernedWriteError,
            setLoading,
            tenderId,
        ],
    );

    return {
        participationAssessment: assessment,
        participationAssessmentError: assessmentError,
        participationAuditEvents: auditEvents,
        resetParticipationAssessment: resetAssessment,
        loadParticipationAssessment: loadAssessment,
        loadParticipationAudit: loadAudit,
        evaluateParticipationAssessment: evaluateAssessment,
        updateParticipationRequirements: updateRequirements,
        updateParticipationEconomicInputs: updateEconomicInputs,
    };
}
