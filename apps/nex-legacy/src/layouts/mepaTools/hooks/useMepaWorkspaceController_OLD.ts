import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    getMepaTenderReadiness,
    getMepaTenderWorkspace,
} from "../fetchData/mepaAi";
import type {
    MepaTenderDocument,
    MepaTenderDocumentsSummary,
    MepaTenderListItem,
    MepaTenderReadiness,
} from "../types";
import type { WorkspaceSnapshot, WorkspaceTab } from "../domain/workspace.types";
import {
    isAnalysisStillRunning,
    isOperationalTenderWorkspace,
    normalizeTender,
} from "../utils/tender";

// Polling cadence for agentic analysis refresh.
// Keep this conservative: the workspace endpoint aggregates dossier, jobs,
// documents and previews, so aggressive polling would amplify backend load.
const WORKSPACE_POLL_INTERVAL_MS = 15000;

// Backoff window after HTTP 429.
// The controller pauses non-forced refreshes to avoid retry storms when the
// service-ai or reverse proxy is protecting itself with rate limits.
const WORKSPACE_RATE_LIMIT_PAUSE_MS = 15000;

type ResetWorkspaceFeatureState = () => void;

export type MepaWorkspaceController = ReturnType<typeof useMepaWorkspaceController>;

function normalizeInitialTender(seed: unknown, routeTenderId: string) {
    const tender = normalizeTender((seed as any)?.tender ?? seed ?? {});
    if (!tender._id || tender._id !== routeTenderId) return null;
    return tender;
}

/**
 * Owns the MEPA workspace lifecycle for the details route only.
 *
 * The route id is the single navigation source of truth: this controller
 * bootstraps, refreshes and polls exactly one tender workspace at a time and
 * never decides whether the list or details page should be rendered.
 */
export function useMepaWorkspaceController(params: {
    abortController: MutableRefObject<AbortController | null>;
    routeTenderId: string;
    initialTender?: unknown;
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

    // Current route tender id mirror shared with polling and evidence controller.
    const selectedTenderIdRef = useRef<string>(routeTenderId);

    const seededTender = useMemo(
        () => normalizeInitialTender(initialTender, routeTenderId),
        [initialTender, routeTenderId],
    );

    // Active workspace tab. The details route resets it to Overview on every id change.
    const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");

    // Currently selected tender summary. Detailed data lives in workspaceSnapshot.
    const [selectedTender, setSelectedTender] = useState<MepaTenderListItem | null>(
        seededTender,
    );

    // Aggregated workspace payload returned by service-ai.
    const [workspaceSnapshot, setWorkspaceSnapshot] =
        useState<WorkspaceSnapshot | null>(null);

    // Operational readiness model shown in the right column of the Overview.
    const [tenderReadiness, setTenderReadiness] =
        useState<MepaTenderReadiness | null>(null);

    // Document read model shared by Overview and Documents tab.
    const [tenderDocuments, setTenderDocuments] = useState<MepaTenderDocument[]>(
        [],
    );

    // Compact counters for indexed/processed/chunked documents.
    const [tenderDocumentsSummary, setTenderDocumentsSummary] =
        useState<MepaTenderDocumentsSummary | null>(null);

    const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(
        Boolean(routeTenderId),
    );
    const [workspaceNotFound, setWorkspaceNotFound] = useState(false);

    useEffect(() => {
        workspaceSnapshotRef.current = workspaceSnapshot;
    }, [workspaceSnapshot]);

    useEffect(() => {
        selectedTenderIdRef.current = routeTenderId;
    }, [routeTenderId]);

    /** Clears tender-specific runtime data before opening another workspace. */
    const resetWorkspaceRuntimeState = useCallback(() => {
        setWorkspaceSnapshot(null);
        setTenderReadiness(null);
        setTenderDocuments([]);
        setTenderDocumentsSummary(null);
        onResetFeatureState?.();
    }, [onResetFeatureState]);

    /**
     * Normalizes the workspace response and fans it out to the route read models.
     *
     * Non-operational tenders are treated as missing details pages: the route
     * exists, but there is no usable workspace to render yet.
     */
    const applyWorkspaceResponse = useCallback((data: any) => {
        const tender = normalizeTender(data?.tender ?? {});
        if (!isOperationalTenderWorkspace(tender)) return null;

        const snapshot: WorkspaceSnapshot = {
            tender,
            statusSummary: data?.statusSummary,
            dossier: data?.dossier ?? null,
            latestAgentRun: data?.latestAgentRun ?? null,
            latestAnalysisJob: data?.latestAnalysisJob ?? null,
            extractedItemsPreview: data?.extractedItemsPreview ?? [],
            documents: data?.documents ?? [],
            documentsSummary:
                data?.documentsSummary ?? data?.statusSummary?.documentsSummary,
        };

        setSelectedTender((current) =>
            current ? { ...current, ...tender } : tender,
        );
        setWorkspaceSnapshot(snapshot);
        setTenderDocuments(snapshot.documents ?? []);
        setTenderDocumentsSummary(snapshot.documentsSummary ?? null);

        return snapshot;
    }, []);

    /**
     * Refreshes workspace data and readiness with concurrency/rate-limit guards.
     *
     * `force` bypasses the 429 pause and is used for explicit user actions or
     * after mutations. Background polling should call this without force.
     */
    const refreshWorkspaceData = useCallback(
        async (
            tenderId = selectedTenderIdRef.current,
            options: { force?: boolean } = {},
        ) => {
            if (!tenderId) return;
            if (!options.force && Date.now() < retryPauseUntil.current) return;
            if (refreshInFlightTenderIds.current.has(tenderId)) return;

            refreshInFlightTenderIds.current.add(tenderId);
            if (selectedTenderIdRef.current === tenderId) {
                setIsWorkspaceLoading(true);
                setWorkspaceNotFound(false);
            }

            try {
                const res = await getMepaTenderWorkspace({
                    abortController,
                    tenderId,
                });

                if (selectedTenderIdRef.current !== tenderId) return;


                const snapshot = applyWorkspaceResponse(res?.data);
                if (!snapshot) {
                    resetWorkspaceRuntimeState();
                    setSelectedTender(null);
                    setWorkspaceNotFound(true);
                    return;
                }

                try {
                    const readinessRes = await getMepaTenderReadiness({
                        abortController,
                        tenderId,
                    });
                    if (selectedTenderIdRef.current === tenderId) {
                        setTenderReadiness(readinessRes?.data ?? null);
                    }
                } catch (readinessError) {
                    if (selectedTenderIdRef.current === tenderId) {
                        console.warn("MEPA readiness unavailable", readinessError);
                        setTenderReadiness(null);
                    }
                }
            } catch (error: any) {
                if (error?.status === 429) {
                    retryPauseUntil.current =
                        Date.now() + WORKSPACE_RATE_LIMIT_PAUSE_MS;
                }
                if (selectedTenderIdRef.current !== tenderId) return;

                if (error?.status === 404) {
                    resetWorkspaceRuntimeState();
                    setSelectedTender(null);
                    setWorkspaceNotFound(true);
                    return;
                }

                console.warn("Workspace refresh unavailable", error);
            } finally {
                refreshInFlightTenderIds.current.delete(tenderId);
                if (selectedTenderIdRef.current === tenderId) {
                    setIsWorkspaceLoading(false);
                }
            }
        },
        [abortController, applyWorkspaceResponse, resetWorkspaceRuntimeState],
    );

    useEffect(() => {
        selectedTenderIdRef.current = routeTenderId;
        retryPauseUntil.current = 0;
        setActiveTab("overview");
        setSelectedTender(seededTender);
        setWorkspaceNotFound(!routeTenderId);
        setIsWorkspaceLoading(Boolean(routeTenderId));
        resetWorkspaceRuntimeState();

        if (!routeTenderId) return;
        void refreshWorkspaceData(routeTenderId, { force: true });
    }, [
        routeTenderId,
        seededTender,
        refreshWorkspaceData,
        resetWorkspaceRuntimeState,
    ]);

    // Conditional polling while the selected workspace still has running agents.
    useEffect(() => {
        if (!routeTenderId || workspaceNotFound) return undefined;

        const tenderId = routeTenderId;
        const interval = window.setInterval(() => {
            if (selectedTenderIdRef.current !== tenderId) return;
            if (isAnalysisStillRunning(workspaceSnapshotRef.current)) {
                void refreshWorkspaceData(tenderId);
            }
        }, WORKSPACE_POLL_INTERVAL_MS);

        return () => window.clearInterval(interval);
    }, [routeTenderId, refreshWorkspaceData, workspaceNotFound]);

    const routeScopedSelectedTender =
        selectedTender?._id === routeTenderId ? selectedTender : seededTender;
    const routeScopedSnapshot =
        workspaceSnapshot?.tender?._id === routeTenderId ? workspaceSnapshot : null;
    const routeScopedReadiness = routeScopedSnapshot ? tenderReadiness : null;
    const routeScopedDocuments = routeScopedSnapshot ? tenderDocuments : [];
    const routeScopedDocumentsSummary = routeScopedSnapshot
        ? tenderDocumentsSummary
        : null;

    return {
        activeTab,
        setActiveTab,
        selectedTender: routeScopedSelectedTender,
        workspaceSnapshot: routeScopedSnapshot,
        tenderReadiness: routeScopedReadiness,
        tenderDocuments: routeScopedDocuments,
        setTenderDocuments,
        tenderDocumentsSummary: routeScopedDocumentsSummary,
        setTenderDocumentsSummary,
        selectedTenderIdRef,
        refreshWorkspaceData,
        isWorkspaceLoading,
        workspaceNotFound,
    };
}
