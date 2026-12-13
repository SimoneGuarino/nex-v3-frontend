import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
    getMepaTenderExecution,
    getMepaTenderReadiness,
    getMepaTenderWorkspace,
} from "../fetchData/mepaAi";
import type { MepaTenderListItem, MepaTenderDocument, MepaTenderDocumentsSummary, MepaTenderReadiness } from "../types";
import type { MepaWorkspaceExecution, WorkspaceSnapshot, WorkspaceTab } from "../domain/workspace.types";
import { subscribeToMepaWorkspaceExecution } from "../realtime/mepaRealtime";
import type { MepaWorkspaceRealtimeStatus } from "../realtime/workspaceExecutionRealtime";
import {
    deriveWorkspaceArtifactInvalidations,
    type MepaWorkspaceArtifactInvalidationEvent,
} from "../realtime/workspaceArtifactInvalidation";
import {
    resolveWorkspaceRealtimeRefreshDelayMs,
    shouldAcceptWorkspaceExecutionSnapshot,
    workspaceExecutionSequence,
} from "../realtime/workspaceExecutionRealtime";
import {
    isAnalysisStillRunning,
    isOperationalTenderWorkspace,
    normalizeTender,
    resolveWorkspacePollIntervalMs,
    upsertTender,
} from "../utils/tender";

// Polling cadence for agentic analysis refresh.
// Keep this conservative: the workspace endpoint aggregates dossier, jobs,
// documents and previews, so aggressive polling would amplify backend load.
const WORKSPACE_POLL_INTERVAL_MS = 30000;

// Conservative fallback when a 429 response does not expose Retry-After.
// Normal responses use the server-provided window instead of guessing locally.
const WORKSPACE_RATE_LIMIT_FALLBACK_PAUSE_MS = 15000;
const WORKSPACE_RATE_LIMIT_MAX_PAUSE_MS = 5 * 60 * 1000;

type ResetWorkspaceFeatureState = () => void;

export type MepaWorkspaceController = ReturnType<typeof useMepaWorkspaceController>;

function normalizeInitialTender(seed: MepaTenderListItem | null, routeTenderId: string) {
    const tender = normalizeTender((seed as any)?.tender ?? seed ?? {});
    if (!tender._id || tender._id !== routeTenderId) return null;
    return tender;
}

/**
 * Owns the MEPA workspace/list lifecycle and the polling strategy.
 *
 * Keeping this orchestration outside the page container prevents the main route
 * from becoming the owner of unrelated side effects. Feature tabs receive the
 * already-normalized workspace state and can focus only on their own domain.
 */
export function useMepaWorkspaceController(params: {
    abortController: MutableRefObject<AbortController | null>;
    routeTenderId: string;
    initialTender: MepaTenderListItem | null;
    onResetFeatureState?: ResetWorkspaceFeatureState;
}) {
    const {
        abortController,
        routeTenderId,
        initialTender,
        onResetFeatureState,
    } = params;

    // Prevents overlapping workspace refreshes per tender id.
    const refreshInFlightTenderIds = useRef<Set<string>>(new Set());

    // Timestamp until which background refreshes are paused after a rate-limit.
    const retryPauseUntil = useRef(0);

    // Ref mirror of the latest snapshot used by polling without closing over stale state.
    const workspaceSnapshotRef = useRef<WorkspaceSnapshot | null>(null);

    // Realtime is an acceleration path, never the source of truth. These refs
    // let the HTTP watchdog adapt without rebuilding the route lifecycle.
    const workspaceRealtimeConnectedRef = useRef(false);
    const lastTerminalRefreshRevisionRef = useRef<string | null>(null);
    const artifactInvalidationSequenceRef = useRef(0);

    // Current route tender id mirror shared with polling and evidence controller.
    const selectedTenderIdRef = useRef<string>(routeTenderId);

    const seededTender = useMemo(
        () => normalizeInitialTender(initialTender, routeTenderId),
        [initialTender, routeTenderId],
    );

    // Active workspace tab. It must stay in this controller so tab changes can
    // cooperate with route lifecycle and prefetching without coupling each tab.
    const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");

    // Tender list read model. A mock fallback keeps the route usable in local/dev
    // when the backend is temporarily unavailable.
    const [tenders, setTenders] = useState<MepaTenderListItem[]>([]);

    // Currently selected tender summary. Detailed data lives in workspaceSnapshot.
    const [selectedTender, setSelectedTender] = useState<MepaTenderListItem | null>(seededTender);

    // Aggregated workspace payload returned by service-ai.
    // This is the source for dossier, latest runs, previews and status summary.
    const [workspaceSnapshot, setWorkspaceSnapshot] = useState<WorkspaceSnapshot | null>(null);
    const [readiness, setReadiness] = useState<{ tenderId: string; value: MepaTenderReadiness | null } | null>(null);

    // Document read model shared by Overview and Documents tab.
    const [tenderDocuments, setTenderDocuments] = useState<MepaTenderDocument[]>([]);

    // Compact counters for indexed/processed/chunked documents.
    const [tenderDocumentsSummary, setTenderDocumentsSummary] = useState<MepaTenderDocumentsSummary | null>(null);

    // Loading state per il workspace.
    const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(
        Boolean(routeTenderId),
    );

    const [workspaceRealtimeStatus, setWorkspaceRealtimeStatus] =
        useState<MepaWorkspaceRealtimeStatus>("CONNECTING");
    const [workspaceArtifactInvalidation, setWorkspaceArtifactInvalidation] =
        useState<MepaWorkspaceArtifactInvalidationEvent | null>(null);

    // Indicates that the workspace is not found (404) or the tender is not operational.
    const [workspaceNotFound, setWorkspaceNotFound] = useState(false);

    // Temporary service throttling is distinct from a missing workspace.
    const [workspaceRateLimitRetryAt, setWorkspaceRateLimitRetryAt] = useState<number | null>(null);

    // Controls the new tender wizard modal.
    const [newTenderOpen, setNewTenderOpen] = useState(false);

    // Keep the polling interval reading the latest snapshot without making the
    // interval depend on every snapshot update.
    useEffect(() => {
        workspaceSnapshotRef.current = workspaceSnapshot;
    }, [workspaceSnapshot]);

    useEffect(() => {
        selectedTenderIdRef.current = routeTenderId;
        setReadiness(null);
    }, [routeTenderId]);

    const publishArtifactInvalidation = useCallback((
        previous: MepaWorkspaceExecution | null | undefined,
        incoming: MepaWorkspaceExecution | null | undefined,
    ) => {
        const actions = deriveWorkspaceArtifactInvalidations({ previous, incoming });
        if (!incoming || actions.length === 0) return;
        const event: MepaWorkspaceArtifactInvalidationEvent = {
            sequence: ++artifactInvalidationSequenceRef.current,
            tenderId: incoming.tenderId,
            executionId: incoming.executionId,
            workspaceRevision: incoming.workspaceRevision,
            actions,
        };
        setWorkspaceArtifactInvalidation(event);
    }, []);

    /**
     * Normalizes the workspace response and fans it out to the route read models.
     *
     * The backend response is intentionally converted into a stable frontend
     * shape here, so individual tabs do not need to understand every backend
     * optional field or fallback path.
     */
    const applyWorkspaceResponse = useCallback((data: any) => {
        /**
        * Il backend restituisce i dati della gara, il riepilogo delle validazioni
        * e il bridge quotazione come proprietà separate della stessa risposta.
        *
        * `normalizeTender` deve ricevere tutte queste informazioni per poter
        * determinare correttamente la label da mostrare:
        *
        * - quotazione realmente collegata -> QUOTATION_CREATED;
        * - nessuna quotazione e tutti i prodotti validati -> READY_FOR_QUOTATION;
        * - nessuna quotazione e prodotti ancora da revisionare -> READY_FOR_REVIEW.
        *
        * Non utilizziamo `extractedItemsPreview` per questo controllo perché contiene
        * soltanto una parte delle righe prodotto e potrebbe quindi produrre un
        * risultato incompleto o errato.
        */
        const tender = normalizeTender({
            ...(data?.tender ?? {}),
            statusSummary: data?.statusSummary,
            quotationBridge: data?.quotationBridge,
        });
        if (!tender._id || tender._id !== selectedTenderIdRef.current) return null;

        const incomingExecution = data?.execution ?? null;
        const currentExecution = workspaceSnapshotRef.current?.tender?._id === tender._id
            ? workspaceSnapshotRef.current.execution ?? null : null;
        const execution = incomingExecution && currentExecution
            && !shouldAcceptWorkspaceExecutionSnapshot({
                current: workspaceExecutionSequence(currentExecution),
                incoming: incomingExecution,
            })
            ? currentExecution
            : incomingExecution;

        publishArtifactInvalidation(currentExecution, execution);

        const snapshot: WorkspaceSnapshot = {
            tender,
            execution,
            statusSummary: data?.statusSummary,
            prequalification: data?.prequalification ?? null,
            opportunityQualification: data?.opportunityQualification ?? null,
            participation: data?.participation ?? null,
            dossier: data?.dossier ?? null,
            latestAgentRun: data?.latestAgentRun ?? null,
            latestAnalysisJob: data?.latestAnalysisJob ?? null,
            extractedItemsPreview: data?.extractedItemsPreview ?? [],
            quotationBridge: data?.quotationBridge ?? null,
            documents: data?.documents ?? [],
            documentsSummary: data?.documentsSummary ?? data?.statusSummary?.documentsSummary,
        };

        setSelectedTender((current) =>
            current?._id === tender._id ? { ...current, ...tender } : tender,
        );
        workspaceSnapshotRef.current = snapshot;
        setWorkspaceSnapshot(snapshot);
        setTenderDocuments(snapshot.documents ?? []);
        setTenderDocumentsSummary(snapshot.documentsSummary ?? null);
        setTenders((current) => upsertTender(current, tender));

        return snapshot;
    }, [publishArtifactInvalidation]);

    /**
     * Refreshes workspace data with concurrency/rate-limit guards.
     *
     * `force` bypasses the 429 pause and is used for explicit user actions or
     * after mutations. Background polling should call this without force.
     */
    const refreshWorkspaceData = useCallback(async (tenderId = selectedTenderIdRef.current, options: { force?: boolean; includeReadiness?: boolean } = {}) => {
        if (!tenderId) return;
        // Even explicit refreshes respect Retry-After: bypassing it would create a retry storm.
        if (Date.now() < retryPauseUntil.current) return;
        if (refreshInFlightTenderIds.current.has(tenderId)) return;

        refreshInFlightTenderIds.current.add(tenderId);
        if (selectedTenderIdRef.current === tenderId) {
            setIsWorkspaceLoading(true);
            setWorkspaceNotFound(false);
        }

        try {
            const res = await getMepaTenderWorkspace({ abortController, tenderId });
            if (selectedTenderIdRef.current !== tenderId) return;
            const snapshot = applyWorkspaceResponse(res?.data);
            retryPauseUntil.current = 0;
            setWorkspaceRateLimitRetryAt(null);
            if (snapshot && (options.includeReadiness || options.force)) {
                try {
                    const result = await getMepaTenderReadiness({ abortController, tenderId });
                    if (selectedTenderIdRef.current === tenderId) {
                        setReadiness({ tenderId, value: result?.success ? result.data : null });
                    }
                } catch (error: unknown) {
                    if (selectedTenderIdRef.current !== tenderId) return;
                    setReadiness({ tenderId, value: null });
                    if ((error as { status?: number })?.status === 429) throw error;
                    console.warn("MEPA readiness unavailable", error);
                }
            }

        } catch (error: any) {
            if (selectedTenderIdRef.current !== tenderId) return;
            if (error?.status === 429) {
                const retryAfterMs = Math.max(
                    1_000,
                    Math.min(
                        WORKSPACE_RATE_LIMIT_MAX_PAUSE_MS,
                        Number(error?.retryAfterMs) || WORKSPACE_RATE_LIMIT_FALLBACK_PAUSE_MS,
                    ),
                );
                const retryAt = Date.now() + retryAfterMs;
                retryPauseUntil.current = retryAt;
                setWorkspaceRateLimitRetryAt(retryAt);
                setWorkspaceNotFound(false);
            } else if (error?.status === 404) {
                setWorkspaceNotFound(true);
            }
            console.warn("Workspace refresh unavailable", error);
        } finally {
            refreshInFlightTenderIds.current.delete(tenderId);
            if (selectedTenderIdRef.current === tenderId) {
                setIsWorkspaceLoading(false);
            }
        }
    }, [abortController, applyWorkspaceResponse]);

    // Durable SSE is the primary synchronization channel. HTTP is only a
    // lightweight execution watchdog while realtime is unavailable; the large
    // workspace payload is hydrated again only when the durable revision changes.
    // Hidden tabs release their SSE subscription and perform zero background HTTP.
    useEffect(() => {
        if (!routeTenderId) return undefined;

        const tenderId = routeTenderId;
        let cancelled = false;
        let timeoutId: number | null = null;
        let unsubscribeRealtime: (() => void) | null = null;
        let reconcileInFlight = false;

        const clearWatchdog = () => {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            timeoutId = null;
        };

        const applyExecutionSnapshot = (execution: MepaWorkspaceExecution) => {
            const currentSnapshot = workspaceSnapshotRef.current;
            if (currentSnapshot?.tender?._id !== tenderId) return false;
            const currentExecution = currentSnapshot.execution ?? null;
            if (
                currentExecution
                && !shouldAcceptWorkspaceExecutionSnapshot({
                    current: workspaceExecutionSequence(currentExecution),
                    incoming: execution,
                })
            ) return false;

            publishArtifactInvalidation(currentExecution, execution);
            const nextSnapshot = { ...currentSnapshot, execution };
            workspaceSnapshotRef.current = nextSnapshot;
            setWorkspaceSnapshot(nextSnapshot);
            return !currentExecution
                || currentExecution.executionId !== execution.executionId
                || currentExecution.workspaceRevision !== execution.workspaceRevision;
        };

        const reconcileExecution = async () => {
            if (
                cancelled
                || document.hidden
                || reconcileInFlight
                || selectedTenderIdRef.current !== tenderId
            ) return;
            reconcileInFlight = true;
            try {
                const response = await getMepaTenderExecution({ abortController, tenderId });
                const execution = response?.data;
                if (!execution || cancelled || selectedTenderIdRef.current !== tenderId) return;
                const changed = applyExecutionSnapshot(execution);
                if (changed) {
                    await refreshWorkspaceData(tenderId, {
                        includeReadiness: execution.terminal,
                    });
                }
            } catch (error: any) {
                if (!cancelled && error?.name !== "AbortError") {
                    console.warn("Workspace execution reconciliation unavailable", error);
                }
            } finally {
                reconcileInFlight = false;
            }
        };

        const scheduleWatchdog = () => {
            clearWatchdog();
            if (cancelled || document.hidden) return;
            const snapshot = workspaceSnapshotRef.current;
            const normalPollIntervalMs = resolveWorkspacePollIntervalMs(
                snapshot,
                WORKSPACE_POLL_INTERVAL_MS,
            );
            const delayMs = resolveWorkspaceRealtimeRefreshDelayMs({
                executionActive: isAnalysisStillRunning(snapshot),
                normalPollIntervalMs,
                realtimeConnected: workspaceRealtimeConnectedRef.current,
                pageVisible: !document.hidden,
            });
            if (delayMs === null) return;
            timeoutId = window.setTimeout(async () => {
                if (
                    cancelled
                    || document.hidden
                    || selectedTenderIdRef.current !== tenderId
                ) return;
                await reconcileExecution();
                scheduleWatchdog();
            }, delayMs);
        };

        const disconnectRealtime = () => {
            if (unsubscribeRealtime) unsubscribeRealtime();
            unsubscribeRealtime = null;
            workspaceRealtimeConnectedRef.current = false;
            clearWatchdog();
        };

        const connectRealtime = () => {
            if (cancelled || document.hidden || unsubscribeRealtime) return;
            unsubscribeRealtime = subscribeToMepaWorkspaceExecution({
                tenderId,
                initialExecution: workspaceSnapshotRef.current?.execution ?? null,
                onStatusChange: (status) => {
                    if (cancelled) return;
                    workspaceRealtimeConnectedRef.current = status === "CONNECTED";
                    setWorkspaceRealtimeStatus(status);
                    scheduleWatchdog();
                },
                onError: (error) => {
                    if (!cancelled) console.warn("Workspace realtime unavailable; lightweight execution watchdog enabled", error);
                },
                onSnapshot: (execution) => {
                    if (cancelled || selectedTenderIdRef.current !== tenderId) return;
                    const changed = applyExecutionSnapshot(execution);

                    if (
                        execution.terminal
                        && changed
                        && lastTerminalRefreshRevisionRef.current !== execution.workspaceRevision
                    ) {
                        lastTerminalRefreshRevisionRef.current = execution.workspaceRevision;
                        void refreshWorkspaceData(tenderId, {
                            force: true,
                            includeReadiness: true,
                        });
                    }
                    scheduleWatchdog();
                },
            });
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                disconnectRealtime();
                setWorkspaceRealtimeStatus("CLOSED");
                return;
            }

            // A hidden page may have missed durable changes. Reconcile the tiny
            // execution read model first; hydrate the large workspace only when
            // its durable revision actually changed, then restore realtime.
            void (async () => {
                await reconcileExecution();
                if (cancelled || document.hidden) return;
                connectRealtime();
                scheduleWatchdog();
            })();
        };

        const startObservation = async () => {
            setIsWorkspaceLoading(Boolean(routeTenderId));
            await refreshWorkspaceData(tenderId, {
                force: true,
                includeReadiness: true,
            });
            if (cancelled || document.hidden) return;
            connectRealtime();
            scheduleWatchdog();
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        void startObservation();

        return () => {
            cancelled = true;
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            disconnectRealtime();
            lastTerminalRefreshRevisionRef.current = null;
            setWorkspaceRealtimeStatus("CLOSED");
        };
    }, [routeTenderId, refreshWorkspaceData, publishArtifactInvalidation, abortController]);

    const routeScopedSelectedTender =
        selectedTender?._id === routeTenderId ? selectedTender : seededTender;
    const routeScopedSnapshot =
        workspaceSnapshot?.tender?._id === routeTenderId ? workspaceSnapshot : null;
    const routeScopedDocuments = routeScopedSnapshot ? tenderDocuments : [];
    const routeScopedDocumentsSummary = routeScopedSnapshot
        ? tenderDocumentsSummary
        : null;

    return {
        activeTab,
        setActiveTab,

        tenders,
        setTenders,

        selectedTender: routeScopedSelectedTender,

        workspaceSnapshot: routeScopedSnapshot,
        tenderReadiness: routeScopedSnapshot && readiness?.tenderId === routeTenderId ? readiness.value : null,

        tenderDocuments: routeScopedDocuments,
        setTenderDocuments,

        tenderDocumentsSummary: routeScopedDocumentsSummary,
        setTenderDocumentsSummary,

        newTenderOpen,
        setNewTenderOpen,
        selectedTenderIdRef,

        applyWorkspaceResponse,
        refreshWorkspaceData,

        isWorkspaceLoading,
        workspaceRealtimeStatus,
        workspaceArtifactInvalidation,
        workspaceNotFound,
        workspaceRateLimitRetryAt,
    };
}
