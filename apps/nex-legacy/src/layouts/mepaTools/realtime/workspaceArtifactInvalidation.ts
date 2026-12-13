import type {
    MepaWorkspaceArtifactName,
    MepaWorkspaceArtifactReadinessItem,
    MepaWorkspaceExecution,
} from "../domain/workspace.types";

export const MEPA_WORKSPACE_ARTIFACT_ORDER: MepaWorkspaceArtifactName[] = [
    "TIMELINE",
    "PARTICIPATION",
    "ADMIN_DOSSIER",
    "DOSSIER",
    "GO_NO_GO",
];

export type MepaWorkspaceArtifactInvalidationKind = "INVALIDATE" | "REFRESH";

export type MepaWorkspaceArtifactInvalidationAction = {
    artifact: MepaWorkspaceArtifactName;
    kind: MepaWorkspaceArtifactInvalidationKind;
    previousRevision: string | null;
    revision: string;
    status: MepaWorkspaceArtifactReadinessItem["status"];
    consumerSafe: boolean;
};

export type MepaWorkspaceArtifactInvalidationEvent = {
    sequence: number;
    tenderId: string;
    executionId: string | null;
    workspaceRevision: string;
    actions: MepaWorkspaceArtifactInvalidationAction[];
};

function itemFor(
    execution: MepaWorkspaceExecution | null | undefined,
    artifact: MepaWorkspaceArtifactName,
): MepaWorkspaceArtifactReadinessItem | null {
    const readiness = execution?.artifactReadiness;
    if (
        execution?.artifactRevisionContractVersion !== "mepa-workspace-artifact-revision-v1"
        || readiness?.revisionContractVersion !== "mepa-workspace-artifact-revision-v1"
    ) return null;
    return readiness.artifacts?.[artifact] ?? null;
}

function revisionFor(
    execution: MepaWorkspaceExecution | null | undefined,
    artifact: MepaWorkspaceArtifactName,
): string | null {
    const direct = execution?.artifactRevisions?.[artifact];
    if (direct) return direct;
    return itemFor(execution, artifact)?.revision ?? null;
}

/**
 * Produces the minimal UI action set needed when durable artifact generations
 * change. The first accepted workspace snapshot establishes a baseline and never
 * causes reloads. Later non-consumer-safe revisions invalidate the old view,
 * while current revisions request a selective authoritative refresh.
 */
export function deriveWorkspaceArtifactInvalidations(params: {
    previous: MepaWorkspaceExecution | null | undefined;
    incoming: MepaWorkspaceExecution | null | undefined;
}): MepaWorkspaceArtifactInvalidationAction[] {
    if (!params.previous || !params.incoming) return [];
    if (params.previous.tenderId !== params.incoming.tenderId) return [];

    return MEPA_WORKSPACE_ARTIFACT_ORDER.flatMap((artifact) => {
        const incomingItem = itemFor(params.incoming, artifact);
        if (!incomingItem || !incomingItem.required || incomingItem.status === "NOT_REQUIRED") return [];

        const previousRevision = revisionFor(params.previous, artifact);
        const revision = revisionFor(params.incoming, artifact);
        if (!revision || previousRevision === revision) return [];

        return [{
            artifact,
            kind: incomingItem.consumerSafe ? "REFRESH" : "INVALIDATE",
            previousRevision,
            revision,
            status: incomingItem.status,
            consumerSafe: incomingItem.consumerSafe,
        } satisfies MepaWorkspaceArtifactInvalidationAction];
    });
}
