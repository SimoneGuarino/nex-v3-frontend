import type {
    MepaParticipationApiMeta,
    MepaTenderParticipationAssessment,
} from "../../types";

export const MEPA_PARTICIPATION_MIN_CLIENT_SCHEMA_VERSION = 7 as const;
export const MEPA_PARTICIPATION_CLIENT_DECISION_BOUNDARY =
    "PRE_GO_NO_GO" as const;

export type MepaParticipationApiResponse = {
    success: boolean;
    data: MepaTenderParticipationAssessment;
    meta?: Partial<MepaParticipationApiMeta> | null;
};

export class MepaParticipationContractError extends Error {
    code = "MEPA_PARTICIPATION_CLIENT_CONTRACT_DRIFT" as const;
    details: Record<string, unknown>;

    constructor(message: string, details: Record<string, unknown>) {
        super(message);
        this.name = "MepaParticipationContractError";
        this.details = details;
    }
}

function contractError(
    message: string,
    response: MepaParticipationApiResponse,
    reasonCode: string,
): never {
    throw new MepaParticipationContractError(message, {
        reasonCode,
        assessmentId: response.data?.participationAssessmentId ?? null,
        assessmentArchitecture: response.data?.architectureVersion ?? null,
        assessmentExecutor: response.data?.executorVersion ?? null,
        assessmentPolicy: response.data?.policyVersion ?? null,
        assessmentSchemaVersion: response.data?.schemaVersion ?? null,
        assessmentSourceReadinessContract:
            response.data?.sourceReadiness?.contractVersion ?? null,
        responseMeta: response.meta ?? null,
    });
}

/**
 * Fail-closed runtime guard for the participation read model.
 *
 * The backend remains the source of truth for concrete contract versions. The
 * client verifies that response metadata and payload versions agree, rather
 * than duplicating every server version string in the frontend.
 */
export function validateMepaParticipationApiResponse<T extends MepaParticipationApiResponse>(
    response: T,
): T {
    const assessment = response?.data;
    const meta = response?.meta ?? null;

    if (!assessment || !assessment.sourceReadiness) {
        return contractError(
            "La valutazione ricevuta non contiene il contratto di readiness richiesto.",
            response,
            "SOURCE_READINESS_MISSING",
        );
    }
    if (
        !Number.isFinite(Number(assessment.schemaVersion)) ||
        Number(assessment.schemaVersion) < MEPA_PARTICIPATION_MIN_CLIENT_SCHEMA_VERSION
    ) {
        return contractError(
            "La valutazione ricevuta usa uno schema precedente e deve essere ricalcolata.",
            response,
            "ASSESSMENT_SCHEMA_VERSION_DRIFT",
        );
    }
    if (
        assessment.sourceReadiness.workspaceSnapshotId !==
        assessment.workspaceSnapshotId
    ) {
        return contractError(
            "La readiness delle fonti non è allineata allo snapshot della valutazione.",
            response,
            "SOURCE_READINESS_SNAPSHOT_DRIFT",
        );
    }
    if (!assessment.sourceReadiness.fingerprint) {
        return contractError(
            "La readiness delle fonti non è verificabile.",
            response,
            "SOURCE_READINESS_FINGERPRINT_MISSING",
        );
    }

    if (meta) {
        if (
            meta.decisionBoundary &&
            meta.decisionBoundary !== MEPA_PARTICIPATION_CLIENT_DECISION_BOUNDARY
        ) {
            return contractError(
                "La risposta appartiene a un confine decisionale non supportato.",
                response,
                "DECISION_BOUNDARY_DRIFT",
            );
        }
        if (meta.architecture && meta.architecture !== assessment.architectureVersion) {
            return contractError(
                "La versione architetturale dichiarata non coincide con il payload.",
                response,
                "ARCHITECTURE_METADATA_DRIFT",
            );
        }
        if (meta.executor && meta.executor !== assessment.executorVersion) {
            return contractError(
                "La versione executor dichiarata non coincide con il payload.",
                response,
                "EXECUTOR_METADATA_DRIFT",
            );
        }
        if (meta.policy && meta.policy !== assessment.policyVersion) {
            return contractError(
                "La versione policy dichiarata non coincide con il payload.",
                response,
                "POLICY_METADATA_DRIFT",
            );
        }
        if (
            Number.isFinite(Number(meta.schemaVersion)) &&
            Number(meta.schemaVersion) !== Number(assessment.schemaVersion)
        ) {
            return contractError(
                "La versione schema dichiarata non coincide con il payload.",
                response,
                "SCHEMA_METADATA_DRIFT",
            );
        }
        if (
            meta.sourceReadinessContract &&
            meta.sourceReadinessContract !==
                assessment.sourceReadiness.contractVersion
        ) {
            return contractError(
                "Il contratto di readiness dichiarato non coincide con il payload.",
                response,
                "SOURCE_READINESS_METADATA_DRIFT",
            );
        }
    }

    return response;
}

export function isMepaParticipationGuidedReviewEnabled(): boolean {
    return String(
        import.meta.env.VITE_MEPA_PARTICIPATION_GUIDED_REVIEW_ENABLED ??
            "false",
    ).toLowerCase() === "true";
}
