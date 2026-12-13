import type { MepaWorkspaceExecution } from "../domain/workspace.types";

export type MepaWorkspaceRealtimeStatus =
    | "CONNECTING"
    | "CONNECTED"
    | "FALLBACK_POLLING"
    | "CLOSED";

export type MepaWorkspaceExecutionSequence = {
    executionId: string | null;
    workspaceRevision: string;
    updatedAt: string;
};

export function workspaceExecutionSequence(
    execution: MepaWorkspaceExecution,
): MepaWorkspaceExecutionSequence {
    return {
        executionId: execution.executionId ?? null,
        workspaceRevision: execution.workspaceRevision,
        updatedAt: execution.updatedAt,
    };
}

function timestamp(value: string | null | undefined): number | null {
    if (!value) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Rejects duplicate or stale SSE snapshots without assuming that revisions are
 * numerically sortable. A new execution id is accepted only when its durable
 * updatedAt is not older than the last accepted execution.
 */
export function shouldAcceptWorkspaceExecutionSnapshot(params: {
    current: MepaWorkspaceExecutionSequence | null;
    incoming: MepaWorkspaceExecution;
}): boolean {
    const incoming = workspaceExecutionSequence(params.incoming);
    const current = params.current;
    if (!current) return true;
    if (
        current.executionId === incoming.executionId
        && current.workspaceRevision === incoming.workspaceRevision
    ) return false;

    const currentTimestamp = timestamp(current.updatedAt);
    const incomingTimestamp = timestamp(incoming.updatedAt);
    if (
        current.executionId === incoming.executionId
        && currentTimestamp !== null
        && incomingTimestamp !== null
    ) {
        return incomingTimestamp >= currentTimestamp;
    }
    if (
        current.executionId !== incoming.executionId
        && currentTimestamp !== null
        && incomingTimestamp !== null
    ) {
        return incomingTimestamp >= currentTimestamp;
    }
    return true;
}

/**
 * Returns the cadence for the lightweight HTTP watchdog.
 *
 * Durable SSE is the primary synchronization channel. While it is connected we
 * do not perform background HTTP reconciliation at all; reconnecting EventSource
 * receives a fresh durable initial snapshot. A terminal workspace also does not
 * require an HTTP timer: local mutations refresh explicitly and cross-tab changes
 * are reconciled when realtime reconnects or the page becomes visible again.
 */
export function resolveWorkspaceRealtimeRefreshDelayMs(params: {
    executionActive: boolean;
    normalPollIntervalMs: number;
    realtimeConnected: boolean;
    lastRealtimeSnapshotAt?: number;
    now?: number;
    pageVisible?: boolean;
}): number | null {
    if (params.pageVisible === false) return null;
    if (!params.executionActive) return null;
    if (params.realtimeConnected) return null;
    return Math.max(3_000, Math.min(params.normalPollIntervalMs, 60_000));
}
