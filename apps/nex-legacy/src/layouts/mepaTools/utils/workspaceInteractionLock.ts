import type { WorkspaceSnapshot } from "../domain/workspace.types";
import { isAnalysisStillRunning, workspaceExecutionPhaseLabel } from "./tender";

export const MEPA_WORKSPACE_INTERACTION_LOCK_VERSION =
    "mepa-workspace-processing-interaction-lock-v1" as const;

export type MepaWorkspaceInteractionLock = {
    version: typeof MEPA_WORKSPACE_INTERACTION_LOCK_VERSION;
    locked: boolean;
    reasonCode: "PIPELINE_PROCESSING" | null;
    executionStatus: string | null;
    currentPhase: string | null;
    phaseLabel: string | null;
};

/**
 * Derives the UI interaction lock exclusively from the durable workspace execution.
 * No additional client state or polling is introduced: realtime execution updates
 * automatically unlock the mutable surfaces once the pipeline becomes terminal.
 */
export function resolveMepaWorkspaceInteractionLock(
    snapshot: WorkspaceSnapshot | null | undefined,
): MepaWorkspaceInteractionLock {
    const locked = isAnalysisStillRunning(snapshot ?? null);
    const executionStatus = String(
        snapshot?.execution?.status
        ?? snapshot?.statusSummary?.analysisJobStatus
        ?? snapshot?.statusSummary?.analysisStatus
        ?? "",
    ).trim() || null;
    const currentPhase = String(
        snapshot?.execution?.currentPhase
        ?? snapshot?.statusSummary?.runningStep
        ?? "",
    ).trim() || null;

    return {
        version: MEPA_WORKSPACE_INTERACTION_LOCK_VERSION,
        locked,
        reasonCode: locked ? "PIPELINE_PROCESSING" : null,
        executionStatus,
        currentPhase,
        phaseLabel: currentPhase ? workspaceExecutionPhaseLabel(currentPhase) : null,
    };
}
