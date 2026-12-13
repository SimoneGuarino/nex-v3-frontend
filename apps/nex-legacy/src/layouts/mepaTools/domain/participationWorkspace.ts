import type { WorkspaceSnapshot } from "./workspace.types";

export type ParticipationWorkspaceAvailability =
    | "READY"
    | "PROCESSING"
    | "FAILED"
    | "MISSING";


export function resolveCurrentParticipationWorkspaceProjection(
    snapshot: WorkspaceSnapshot | null | undefined,
) {
    const projection = snapshot?.participation ?? null;
    if (!projection || projection.contractVersion !== "mepa-workspace-participation-projection-v1") {
        return null;
    }

    const artifact = snapshot?.execution?.artifactReadiness?.artifacts?.PARTICIPATION ?? null;
    if (artifact && !["CURRENT", "CURRENT_WITH_WARNINGS"].includes(artifact.status)) {
        return null;
    }
    if (artifact?.artifactId && artifact.artifactId !== projection.participationAssessmentId) {
        return null;
    }
    if (artifact?.snapshotId && artifact.snapshotId !== projection.workspaceSnapshotId) {
        return null;
    }
    return projection;
}

export function resolveParticipationWorkspaceAvailability(
    snapshot: WorkspaceSnapshot | null | undefined,
): ParticipationWorkspaceAvailability {
    if (resolveCurrentParticipationWorkspaceProjection(snapshot)) return "READY";

    const execution = snapshot?.execution ?? null;
    const component = execution?.components?.find(
        (item) => item.component === "PARTICIPATION_SCREENING",
    ) ?? null;
    const componentStatus = String(component?.status ?? "").trim();
    const artifactStatus = execution?.artifactReadiness?.artifacts?.PARTICIPATION?.status ?? null;

    if (componentStatus === "FAILED" || artifactStatus === "BLOCKED") return "FAILED";
    if (
        artifactStatus === "BUILDING"
        || [
            "QUEUED",
            "PENDING",
            "RUNNING",
            "WAITING_DEPENDENCIES",
            "RETRY_WAIT",
            "RETRYING",
        ].includes(componentStatus)
    ) {
        return "PROCESSING";
    }
    if (execution && !execution.terminal) return "PROCESSING";
    return "MISSING";
}

export function participationWorkspaceAvailabilityMessage(
    availability: ParticipationWorkspaceAvailability,
): string {
    if (availability === "PROCESSING") {
        return "La pipeline sta elaborando automaticamente la valutazione preliminare Vale la pena?.";
    }
    if (availability === "FAILED") {
        return "Il componente Vale la pena? non ha prodotto un artifact utilizzabile. Consulta Osservabilità per il dettaglio operativo.";
    }
    if (availability === "MISSING") {
        return "La valutazione automatica non è ancora disponibile sul workspace corrente.";
    }
    return "Valutazione automatica disponibile.";
}
