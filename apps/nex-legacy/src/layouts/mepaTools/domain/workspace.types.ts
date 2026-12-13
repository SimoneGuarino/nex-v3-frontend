import type {
    MepaAgentRunTrace,
    MepaParticipationAssessmentVerdict,
    MepaParticipationExecutiveOutcome,
    MepaParticipationExecutiveQuestionKey,
    MepaTenderDocument,
    MepaTenderDocumentsSummary,
    MepaTenderListItem,
    TenderQuoteHandoff,
} from "../types";
import type { ExtractedItemView } from "../features/products/products.types";

/**
 * Workspace tabs available after a tender is opened.
 *
 * This union is intentionally explicit: adding a tab should fail fast at compile
 * time until navigation metadata, lazy loader and tab renderer are updated.
 */


export type MepaWorkspaceArtifactName =
    | "TIMELINE"
    | "ADMIN_DOSSIER"
    | "DOSSIER"
    | "GO_NO_GO"
    | "PARTICIPATION";

export type MepaWorkspaceArtifactStatus =
    | "NOT_REQUIRED"
    | "BUILDING"
    | "CURRENT"
    | "CURRENT_WITH_WARNINGS"
    | "STALE"
    | "BLOCKED";

export type MepaWorkspaceArtifactReadinessItem = {
    artifact: MepaWorkspaceArtifactName;
    required: boolean;
    component: string | null;
    componentStatus: string | null;
    status: MepaWorkspaceArtifactStatus;
    consumerSafe: boolean;
    artifactId: string | null;
    snapshotId: string | null;
    assessmentId: string | null;
    version: string | null;
    contentFingerprint: string | null;
    revision: string;
    reasonCodes: string[];
    warningReasonCodes: string[];
    updatedAt: string | null;
};

export type MepaWorkspaceArtifactReadiness = {
    contractVersion: "mepa-workspace-artifact-readiness-v1";
    revisionContractVersion: "mepa-workspace-artifact-revision-v1";
    enforced: boolean;
    tenderId: string;
    executionId: string | null;
    snapshotId: string | null;
    assessmentId: string | null;
    status: "BUILDING" | "READY" | "READY_WITH_WARNINGS" | "BLOCKED";
    consumerSafe: boolean;
    terminalEligible: boolean;
    requiredArtifacts: MepaWorkspaceArtifactName[];
    readyArtifacts: MepaWorkspaceArtifactName[];
    warningArtifacts: MepaWorkspaceArtifactName[];
    buildingArtifacts: MepaWorkspaceArtifactName[];
    blockedArtifacts: MepaWorkspaceArtifactName[];
    artifacts: Record<MepaWorkspaceArtifactName, MepaWorkspaceArtifactReadinessItem>;
    artifactRevisions: Record<MepaWorkspaceArtifactName, string>;
    fingerprint: string;
    reasonCodes: string[];
    checkedAt: string;
};

export type MepaWorkspaceExecutionStatus =
    | "PREPARING"
    | "PROCESSING"
    | "WAITING_DEPENDENCIES"
    | "RETRYING"
    | "READY"
    | "READY_WITH_WARNINGS"
    | "FAILED";

export type MepaWorkspaceExecutionComponent = {
    component: string;
    status: string;
    priority: number;
    attempts: number;
    maxAttempts: number;
    executor: string | null;
    updatedAt: string | null;
};

export type MepaWorkspaceExecution = {
    contractVersion: "mepa-workspace-execution-v1";
    tenderId: string;
    executionId: string | null;
    executionOwner: "COMPONENT_DAG" | "LEGACY_AGENT_ORCHESTRATOR" | null;
    status: MepaWorkspaceExecutionStatus;
    terminal: boolean;
    consumerReady: boolean;
    pollingRequired: boolean;
    progress: {
        completed: number;
        completedWithWarnings: number;
        running: number;
        retrying: number;
        pending: number;
        failed: number;
        total: number;
        percent: number;
    };
    currentPhase: string | null;
    currentComponents: string[];
    artifactReadiness: MepaWorkspaceArtifactReadiness | null;
    artifactRevisionContractVersion: "mepa-workspace-artifact-revision-v1" | null;
    artifactRevisions: Partial<Record<MepaWorkspaceArtifactName, string>>;
    failedComponents: string[];
    warningComponents: string[];
    components: MepaWorkspaceExecutionComponent[];
    workspaceRevision: string;
    retryAfterMs: number | null;
    reasonCodes: string[];
    updatedAt: string;
};


export type MepaWorkspaceOpportunityQualificationSignalStatus =
    | "POSITIVE"
    | "NEGATIVE"
    | "NEUTRAL"
    | "UNKNOWN";

export type MepaWorkspaceOpportunityQualificationDimensionKey =
    | "OPPORTUNITY_VALUE"
    | "COMPANY_FIT"
    | "PURSUIT_POTENTIAL"
    | "QUALIFICATION_EFFORT";

export type MepaWorkspaceOpportunityQualificationEvidenceRef = {
    sourceType: string;
    sourceId?: string | null;
    documentId?: string | null;
    blockId?: string | null;
    page?: number | null;
    label?: string | null;
    value?: string | number | boolean | null;
};

export type MepaWorkspaceOpportunityQualificationReason = {
    code: string;
    title: string;
    summary: string;
    dimension: MepaWorkspaceOpportunityQualificationDimensionKey | "HARD_GATE";
    signal: MepaWorkspaceOpportunityQualificationSignalStatus;
    evidenceRefs: MepaWorkspaceOpportunityQualificationEvidenceRef[];
};

export type MepaWorkspaceOpportunityQualificationDimension = {
    key: MepaWorkspaceOpportunityQualificationDimensionKey;
    status: MepaWorkspaceOpportunityQualificationSignalStatus;
    label: string;
    summary: string;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    reasons: MepaWorkspaceOpportunityQualificationReason[];
    metrics?: Record<string, string | number | boolean | null>;
    effortLevel?: "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";
};

export type MepaWorkspaceOpportunityQualificationNextCheck = {
    code: string;
    title: string;
    reason: string;
    ownerRole?: string | null;
    dimension: MepaWorkspaceOpportunityQualificationDimensionKey;
    priority: number;
};

export type MepaWorkspaceOpportunityQualificationProjection = {
    contractVersion: "mepa-workspace-opportunity-qualification-projection-v1";
    sourceContractVersion: "mepa-opportunity-qualification-v1";
    qualificationId: string;
    tenderId: string;
    workspaceSnapshotId: string;
    assessmentId: string | null;
    outcome:
        | "PRIORITARIA"
        | "DA_APPROFONDIRE"
        | "VALORE_DA_DIMOSTRARE"
        | "NON_PRIORITARIA"
        | "NON_PERCORRIBILE";
    shouldInvestTime: boolean;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    headline: string;
    summary: string;
    policy: {
        configured: boolean;
        policyId: string | null;
        version: string | null;
    };
    hardGate: {
        passed?: boolean | null;
        blockers?: MepaWorkspaceOpportunityQualificationReason[];
    };
    dimensions: {
        opportunityValue?: MepaWorkspaceOpportunityQualificationDimension;
        companyFit?: MepaWorkspaceOpportunityQualificationDimension;
        pursuitPotential?: MepaWorkspaceOpportunityQualificationDimension;
        qualificationEffort?: MepaWorkspaceOpportunityQualificationDimension;
    };
    positiveReasons: MepaWorkspaceOpportunityQualificationReason[];
    limitingFactors: MepaWorkspaceOpportunityQualificationReason[];
    unknowns: MepaWorkspaceOpportunityQualificationReason[];
    nextChecks: MepaWorkspaceOpportunityQualificationNextCheck[];
    sourceSummary: {
        documents?: number;
        obligations?: number;
        extractedItems?: number;
        productMatches?: {
            matched?: number;
            partial?: number;
            noMatch?: number;
            failed?: number;
        };
    };
    fingerprint: string;
    generatedAt: string;
    updatedAt: string | null;
};


export type MepaTenderPrequalificationReason = {
    code: string;
    title: string;
    summary: string;
    source: "SEMANTIC_CURRENT_STATE" | "WORKPLAN" | "PRODUCT_MATCHING" | "TIMELINE" | "WORKSPACE";
};

export type MepaTenderPrequalificationProjection = {
    contractVersion: "mepa-tender-prequalification-projection-v2";
    policyVersion: "mepa-tender-prequalification-policy-v2-factual-no-business-thresholds";
    tenderId: string;
    workspaceSnapshotId: string | null;
    assessmentId: string | null;
    availability: "BUILDING" | "READY" | "BLOCKED";
    outcome: "APPROFONDIRE" | "DA_VERIFICARE" | "NON_PERCORRIBILE" | null;
    headline: string;
    summary: string;
    facts: {
        opportunityValue: {
            found: boolean;
            semanticKey: string | null;
            numericValue: number | null;
            displayValue: string | null;
            currency: string | null;
            economicConvenience: "NOT_EVALUATED";
            explanation: string;
        };
        deadline: {
            status: "OPEN" | "EXPIRED_REVIEW" | "EXPIRED_CONFIRMED" | "UNKNOWN";
            startsAt: string | null;
            displayValue: string | null;
            temporalStatus: string | null;
            coverageStatus: string | null;
            consumerSafe: boolean;
        };
        products: {
            extractedItems: number;
            validatedItems: number;
            pendingReviewItems: number;
            matchRuns: number;
            matched: number;
            partial: number;
            noMatch: number;
            failed: number;
        };
        workplan: {
            cutoverStatus: string | null;
            totalItems: number;
            openItems: number;
            doneItems: number;
            toVerifyItems: number;
            blockedItems: number;
            prequalificationInputs: number;
            goNoGoInputs: number;
            submissionItems: number;
            postAwardItems: number;
            missingRequiredDocuments: number;
        };
    };
    positiveReasons: MepaTenderPrequalificationReason[];
    blockingReasons: MepaTenderPrequalificationReason[];
    checks: MepaTenderPrequalificationReason[];
    reasonCodes: string[];
    lineage: {
        semanticPublicationHash: string | null;
        workplanFingerprint: string | null;
        productSummaryFingerprint: string | null;
        projectionFingerprint: string;
    };
    generatedAt: string;
};


export type MepaWorkspaceParticipationProjection = {
    contractVersion: "mepa-workspace-participation-projection-v1";
    participationAssessmentId: string;
    tenderId: string;
    workspaceSnapshotId: string;
    documentAssessmentId: string | null;
    verdict: MepaParticipationAssessmentVerdict;
    shouldInvestTime: boolean;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    headline: string;
    summary: string;
    executiveProspect: {
        outcome: MepaParticipationExecutiveOutcome;
        shouldProceed: boolean;
        confidence: "LOW" | "MEDIUM" | "HIGH";
        headline: string;
        summary: string;
        primaryAction: {
            type:
                | "OPEN_GO_NO_GO"
                | "OPEN_GO_NO_GO_WITH_CONDITIONS"
                | "REVIEW_DISCARD_REASON"
                | "COMPLETE_ESSENTIAL_DATA";
            label: string;
        };
        questions: Array<{
            key: MepaParticipationExecutiveQuestionKey;
            label: string;
            status: string;
            answer: string;
            reason: string;
            confidence: "LOW" | "MEDIUM" | "HIGH";
            decisiveForProceeding: boolean;
        }>;
        positiveReasons: Array<{
            code: string;
            title: string;
            summary: string;
            questionKey: MepaParticipationExecutiveQuestionKey;
            tone: "POSITIVE" | "RISK" | "NEGATIVE";
        }>;
        riskReasons: Array<{
            code: string;
            title: string;
            summary: string;
            questionKey: MepaParticipationExecutiveQuestionKey;
            tone: "POSITIVE" | "RISK" | "NEGATIVE";
        }>;
        decisiveConditions: Array<{
            actionId: string;
            title: string;
            reason: string;
            ownerRole: string;
            questionKey: MepaParticipationExecutiveQuestionKey;
            impact: "CAN_CHANGE_OUTCOME" | "DEEP_REVIEW_ONLY";
            priority: number;
        }>;
    };
    counts: {
        blockers: number;
        reviewItems: number;
        requirements: number;
        decisiveConditions: number;
    };
    evidenceCoverage: {
        totalRequirements: number;
        evidenceBackedRequirements: number;
        coveragePct: number;
        reviewRequirements: number;
        hardBlockers: number;
    };
    sourceReadiness: {
        status: string | null;
        decisionSafe: boolean;
        workflowSafe: boolean;
        reviewRequired: boolean;
        reasonCodes: string[];
    };
    governance: {
        revision: number;
        auditStatus: "PENDING" | "COMPLETE";
        lastOperation: string | null;
        lastChangedAt: string | null;
    };
    fingerprint: string;
    generatedAt: string;
    updatedAt: string | null;
};

export type WorkspaceTab =
    | "overview"
    | "timeline"
    | "participation"
    | "decision" // retained for legacy state compatibility; no longer registered as tab
    | "adminDossier"
    | "submission" // retained for legacy state compatibility; no longer registered as tab
    | "documents"
    | "dossier"
    | "products"
    | "chat"
    | "observability";

/**
 * Canonical client-side snapshot for a selected MEPA tender workspace.
 *
 * The back-end can return partial entities depending on the current pipeline phase;
 * this type keeps the UI contract explicit and avoids leaking raw response shapes
 * across tabs.
 */
export type WorkspaceSnapshot = {
    /** Selected tender normalized for UI rendering. */
    tender: MepaTenderListItem;
    /** Canonical execution read model produced from the durable DAG. */
    execution?: MepaWorkspaceExecution | null;
    /**
     * Lightweight operational status returned by the workspace endpoint.
     *
     * It powers readiness chips and overview counters without forcing every tab
     * to load its full read model immediately.
     */
    statusSummary?: {
        analysisStatus?: string;
        analysisJobStatus?: string | null;
        agentRunStatus?: string | null;
        completedSteps?: number;
        totalSteps?: number;
        runningStep?: string | null;
        failedStep?: string | null;
        dossierReady?: boolean;
        extractedItemsCount?: number;
        validationSummary?: {
            total?: number;
            validated?: number;
            corrected?: number;
            rejected?: number;
            needsReview?: number;
        };
    };
    /** TFC.5 read-only prequalification generated only from current governed workspace artifacts. */
    prequalification?: MepaTenderPrequalificationProjection | null;
    /** Legacy Opportunity Qualification artifact; primary clients must not use it after TFC.5. */
    opportunityQualification?: MepaWorkspaceOpportunityQualificationProjection | null;
    /** Legacy/detailed participation assessment kept for compatibility and advanced review. */
    participation?: MepaWorkspaceParticipationProjection | null;
    /** Latest dossier read model when already included in the workspace response. */
    dossier?: any | null;
    /** Last orchestrator trace used by observability panels and status strips. */
    latestAgentRun?: MepaAgentRunTrace | null;
    /** Latest analysis job metadata, kept loose because backend job details are operational diagnostics. */
    latestAnalysisJob?: any | null;
    /** Small product preview for Overview. Full review data is loaded by the products controller. */
    extractedItemsPreview?: ExtractedItemView[];
    /**
     * Snapshot bridge/handoff piu' recente gia' incluso dal workspace endpoint.
     *
     * Anche se il dettaglio gara ricarica la preview da endpoint dedicato, tenere
     * qui questo dato aiuta il primo paint e limita i refetch superflui.
     */
    quotationBridge?: TenderQuoteHandoff | null;
    /** Documents already known by the workspace endpoint. Full document actions stay in the documents controller. */
    documents?: MepaTenderDocument[];
    /** Aggregated document counters used by readiness and overview cards. */
    documentsSummary?: MepaTenderDocumentsSummary;
};
