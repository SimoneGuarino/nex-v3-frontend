import type { MepaOperationalDeadlineReadModel } from "./domain/operationalDeadline.types";

/**
 * MEPA AI front-end contract types.
 *
 * This file is the UI-side boundary between React components/controllers and the
 * service-ai API. The goal is not to encode every backend implementation detail,
 * but to give the front-end a stable vocabulary for tender lifecycle, document
 * processing, RAG retrieval, product matching, chat, indexing and dossier
 * governance.
 *
 * Enterprise rule: components should consume these types as read models and keep
 * business decisions inside selectors/controllers. Avoid spreading raw API
 * objects through JSX when a normalized view model can be derived once.
 */

// ——————————————————————————————————————————————————————————
// Tender lifecycle, documents and readiness
// ——————————————————————————————————————————————————————————

/** Lifecycle states of a MEPA tender workspace as seen by the front-end. */
export type MepaTenderStatus =
    | "DRAFT"
    | "DOCUMENTS_UPLOADED"
    | "FORM_PREFILLED"
    | "FORM_PREFILL_PARTIAL"
    | "FORM_PREFILL_INSUFFICIENT_EVIDENCE"
    | "WORKSPACE_CREATED"
    | "ANALYSIS_RUNNING"
    | "READY_FOR_REVIEW"
    | "READY_FOR_QUOTATION"
    | "QUOTATION_CREATED"
    | "CLOSED"
    | "DOCUMENTS_DIRTY"
    | "REBUILDING_FROM_DOCUMENTS"
    | "REBUILD_FAILED";

/** Processing state for an uploaded tender document. */
export type MepaTenderDocumentStatus =
    | "UPLOADED"
    | "PROCESSING"
    | "PROCESSED"
    | "FAILED"
    | "SUPERSEDED"
    | "DELETED"
    | "PENDING_ADD"
    | "PENDING_DELETE"
    | "STORED"
    | "CLIENT_QUEUED"
    | "CLIENT_READING"
    | "CLIENT_UPLOADING"
    | "CLIENT_STAGING";


export type MepaWorkspaceDocumentScope = "TENDER_CORPUS" | "WORKSPACE_REFERENCE";
export type MepaWorkspaceDocumentCategory =
    | "TENDER_OFFICIAL"
    | "TECHNICAL"
    | "ADMINISTRATIVE"
    | "ECONOMIC"
    | "CONTRACTUAL"
    | "COMMUNICATION"
    | "SUPPLIER"
    | "INTERNAL"
    | "OTHER";

export type MepaDocumentTagColor =
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "purple"
    | "lightPurple"
    | "teal"
    | "light"
    | "neutral"
    | "dark";

export interface MepaDocumentTag {
    tagId: string;
    kind: "SYSTEM" | "CUSTOM";
    systemKey?: string | null;
    label: string;
    color: MepaDocumentTagColor;
    active: boolean;
    version: number;
    customized?: boolean;
}


export interface MepaDocumentFolder {
    folderId: string;
    parentFolderId?: string | null;
    name: string;
    active: boolean;
    version: number;
    sortOrder: number;
    documentCount: number;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface MepaDocumentFolderCatalog {
    version: string;
    folders: MepaDocumentFolder[];
    workspaceUnfiledCount: number;
}

export interface MepaDocumentPreview {
    version: string;
    documentId: string;
    fileName: string;
    mimeType?: string | null;
    sizeBytes?: number;
    kind: "PDF" | "TEXT" | "CSV" | "JSON" | "XML" | "DOCX" | "SPREADSHEET" | "ZIP" | "UNSUPPORTED";
    truncated?: boolean;
    text?: string;
    sheetNames?: string[];
    selectedSheet?: string | null;
    rows?: string[][];
    totalRows?: number;
    entries?: Array<{ name: string; directory: boolean }>;
    totalEntries?: number;
}

/**
 * Tender document metadata and extraction progress.
 *
 * The UI never reads raw file content from this object. It only uses metadata,
 * extraction counters and processing status to drive document cards, readiness
 * and evidence navigation.
 */
export interface MepaTenderDocument {
    _id?: string;
    tenderId: string;
    documentId: string;
    originalFileName?: string | null;
    normalizedFileName?: string | null;
    documentTitle?: string | null;
    documentType?: string | null;
    mimeType?: string | null;
    sizeBytes?: number | null;
    checksumSha256?: string | null;
    storageKey?: string | null;
    version?: number;
    parentDocumentId?: string | null;
    documentSetRevision?: number;
    previousProcessingStatus?: MepaTenderDocumentStatus | null;
    pendingOperation?: "ADD" | "DELETE" | null;
    pendingAt?: string | null;
    pendingBy?: string | null;
    processingStatus: MepaTenderDocumentStatus;
    workspacePolicy?: {
        version?: string | null;
        scope?: MepaWorkspaceDocumentScope;
        category?: MepaWorkspaceDocumentCategory;
        classifiedBy?: string | null;
        classifiedAt?: string | null;
        note?: string | null;
    } | null;
    workspaceMetadata?: {
        tagIds?: string[];
        folderId?: string | null;
        revision?: number;
        updatedBy?: string | null;
        updatedAt?: string | null;
    } | null;
    aiIncluded?: boolean;
    extraction?: {
        method?: string | null;
        quality?: number | null;
        warnings?: string[];
        chunkCount?: number;
        indexedChunks?: number;
        vespaIndexedChunks?: number;
        processedAt?: string | null;
        failedAt?: string | null;
        error?: string | null;
    };
    chunkCount?: number;
    processedByAgents?: boolean;
    uploadedBy?: string | null;
    uploadedAt?: string;
    deletedBy?: string | null;
    deletedAt?: string | null;
    deleteReason?: string | null;
    createdAt?: string;
    updatedAt?: string;
    /**
     * Client-only upload progress used before the backend returns a persistent
     * document row. It is intentionally optional and never sent back to service-ai.
     */
    clientUpload?: {
        phase: "QUEUED" | "READING" | "UPLOADING" | "STAGING" | "FAILED";
        progress: number;
        phaseLabel?: string;
        startedAt: string;
        updatedAt: string;
        totalBytes?: number;
        elapsedMs?: number;
        estimatedRemainingMs?: number;
    };
}

/** Aggregated document counters returned by workspace/document endpoints. */
export interface MepaTenderDocumentsSummary {
    total: number;
    processed: number;
    processing: number;
    failed: number;
    deleted: number;
    chunks: number;
    stale: boolean;
    dirty?: boolean;
    pendingAdd?: number;
    pendingDelete?: number;
    workspace?: {
        total: number;
        stored?: number;
        byCategory?: Partial<Record<MepaWorkspaceDocumentCategory, number>>;
    };
}

/** Retrieval backend effectively used for a RAG operation. */
export type MepaRetrievalProvider = "VESPA" | "MONGO_FALLBACK" | "MONGO_ONLY" | "DOCUMENT_BLOCKS";
/** Strategy selected by the RAG layer when Vespa is available. */
export type MepaVespaQueryStrategy =
    | "HYBRID_VECTOR"
    | "LEXICAL_STRICT"
    | "RELAXED_SCOPED"
    | "DOCUMENT_BLOCKS"
    | "VESPA_INDEXED_QUERY"
    | "VESPA_INDEXED_FIELD_USERINPUT"
    | "VESPA_INDEXED_SINGLE_TOKEN_RESCUE"
    | "VESPA_INDEXED_TOKEN_RESCUE"
    | "VESPA_CONTEXT_SCAN_LEXICAL"
    | "MONGO_FALLBACK"
    | "MIXED"
    | "NOT_USED";


export type MepaDocumentRetrievalPath =
    | "VESPA_INDEXED_QUERY"
    | "VESPA_INDEXED_FIELD_USERINPUT"
    | "VESPA_INDEXED_SINGLE_TOKEN_RESCUE"
    | "VESPA_INDEXED_TOKEN_RESCUE"
    | "VESPA_CONTEXT_SCAN_LEXICAL"
    | "MONGO_FALLBACK"
    | "NO_HITS"
    | "MIXED";

export type MepaRetrievalQualityTier = "PRIMARY" | "RESCUE" | "FALLBACK" | "NO_HITS";

export interface MepaTenderProductReviewSummary {
    total: number;
    rawTotal: number;
    linkedTechnicalRequirements: number;
    validated: number;
    corrected: number;
    rejected: number;
    pending: number;
    transferable: number;
    complete: boolean;
    quotationReady: boolean;
}

/** Compact tender row used by list/search views and workspace headers. */
export type MepaTenderEconomicAmount = {
    status: "CURRENT" | "REVIEW_REQUIRED" | "UNAVAILABLE";
    numericValue: number | null;
    currency: string | null;
    resolutionId: string | null;
    sources: Array<{ documentId: string; blockIds: string[]; pages: number[] }>;
};
export type MepaTenderEconomicSummary = {
    snapshotId: string | null;
    publicationHash: string | null;
    estimatedValue: MepaTenderEconomicAmount;
    baseAmount: MepaTenderEconomicAmount;
};

export interface MepaTenderListItem {
    _id: string;
    prog_num?: number;
    metadataRevision?: number;
    /** Canonical tender team assignment; null is an explicit unassignment. */
    responsibleUserId?: string | null;
    participantUserIds?: string[];
    assignmentRevision?: number;
    /** Read-only fallback for tenders created before team assignment migration. */
    createdBy?: string | null;
    title: string;
    cig?: string;
    rdo?: string;
    ente?: string;
    deadlineAt?: string;
    operationalDeadline?: MepaOperationalDeadlineReadModel | null;
    economicSummary?: MepaTenderEconomicSummary | null;
    status: MepaTenderStatus;
    goNoGo?: "GO" | "NO_GO" | "PENDING";
    extractedItemsCount?: number;
    productReview?: MepaTenderProductReviewSummary;
    ownerName?: string;
    quotationId?: string;
}

export type MepaQuotationLinkKind = "PRODUCT" | "TEXT_REQUEST";

export interface MepaQuotationLinkTextRequest {
    titolo?: string | null;
    descrizione: string;
    note?: string | null;
}

export interface MepaQuotationLink {
    linkId?: string;
    kind: MepaQuotationLinkKind;
    codice_buyer?: string | null;
    productId?: string | null;
    quantita?: number;
    textRequest?: MepaQuotationLinkTextRequest | null;
    dettagli_prodotto?: {
        codiceProduttore?: string | null;
        codiceEAN?: string | null;
        descrizione?: string | null;
        anteprima?: string | null;
        marca?: string | null;
        prefisso?: string | null;
        linea?: string | null;
        gruppo?: string | null;
        famiglia?: string | null;
        descrizioneLinea?: string | null;
        descrizioneGruppo?: string | null;
        descrizioneFamiglia?: string | null;
    } | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
}

/**
 * Richiesta descrittiva manuale salvata direttamente nel workspace MEPA.
 *
 * Questo oggetto non appartiene a una singola riga prodotto: rappresenta una
 * necessita' testuale che il buyer dovra' vedere in Quotazioni come
 * `TEXT_REQUEST` autonoma.
 */
export interface MepaManualDescriptiveItem {
    _id?: string;
    tenderId: string;
    dossierVersion: number;
    descrizione: string;
    normalizedDescription?: string | null;
    note?: string | null;
    buyerCode?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export type MepaQuotationLinkInput =
    | {
        linkId?: string;
        kind: "PRODUCT";
        codice_buyer?: string | null;
        productId: string;
        quantita: number;
    }
    | {
        linkId?: string;
        kind: "TEXT_REQUEST";
        codice_buyer?: string | null;
        textRequest: MepaQuotationLinkTextRequest;
    };

export interface MepaTenderQuotationBridge {
    quotationId?: string | null;
    quotationState?: string | null;
    existingQuotationId?: string | null;
    existingQuotationState?: string | null;
    canCreateDraft?: boolean;
    missingLinkedItems?: number;
    linkedItemsCount?: number;
    linkedEntriesCount?: number;
    operationalItemsCount?: number;
    missingItemIds?: string[];
    shared?: boolean;
    createdAt?: string | null;
    createdBy?: string | null;
    updatedAt?: string | null;
}

/**
 * Riferimento alla quotazione già collegata, restituito dal backend del bridge.
 *
 * La UI deve considerare questo link valido solo quando il backend espone sia
 * `quotationId` tecnico sia `quotationProgNum` business positivo.
 */
export interface TenderQuoteLinkedQuotationRef {
    quotationId: string;
    quotationProgNum?: number | null;
    quotationTitle?: string | null;
    dossierVersion: number;
    handoffKey: string;
    linkedAt?: string | null;
    linkedBy?: string | null;
    status?: string | null;
}

export interface TenderQuoteHandoffEvidenceRef {
    sourceType?: string | null;
    documentId?: string | null;
    chunkId?: string | null;
    productId?: string | null;
    icecatId?: string | null;
    page?: number | null;
    chunkIndex?: number | null;
    sectionTitle?: string | null;
    score?: number | null;
    retrievalProvider?: string | null;
}

export interface TenderQuoteHandoffSelectedProduct {
    source?: string | null;
    productId: string;
    title: string;
    brand?: string | null;
    manufacturerCode?: string | null;
    ean?: string | null;
    buyerCode?: string | null;
    sourcePriority?: string | null;
    confidence?: string | null;
    finalScore?: number | null;
    quotationUsabilityStatus?: string | null;
    warnings?: string[];
}

export interface TenderQuoteHandoffRowBase {
    extractedItemId: string;
    sourceAnalysisJobId?: string | null;
    matchRunId?: string | null;
    originalDescription: string;
    normalizedDescription: string;
    quantity?: number | null;
    unit?: string | null;
    lot?: string | null;
    categoryHint?: string | null;
    certifications?: string[];
    notes?: string | null;
    validationStatus: "VALIDATED" | "CORRECTED";
    catalogMatchStatus?: string | null;
    confidence?: number | null;
    evidenceRefs: TenderQuoteHandoffEvidenceRef[];
    buyerCode?: string | null;
    excludeFromQuotation: boolean;
    matchReason?: string | null;
    selectedCandidateRef?: string | null;
    selectedCandidateOrigin?: string | null;
    manualOverride?: boolean;
    warnings: string[];
}

export interface TenderQuoteHandoffCatalogItem extends TenderQuoteHandoffRowBase {
    rowType: "PRODUCT";
    productId: string;
    selectedProduct: TenderQuoteHandoffSelectedProduct;
}

export interface TenderQuoteHandoffDescriptiveItem extends TenderQuoteHandoffRowBase {
    rowType: "TEXT_REQUEST";
    itemSource?: "AI";
    descriptiveReason:
    | "NON_CATALOG_REQUIREMENT"
    | "SERVICE_OR_SOLUTION"
    | "NO_SELECTED_PRODUCT"
    | "CATALOG_MATCH_NOT_USABLE";
    descriptiveNote?: string | null;
    selectedProduct?: TenderQuoteHandoffSelectedProduct | null;
}

export interface TenderQuoteHandoffExcludedItem {
    extractedItemId: string;
    originalDescription: string;
    normalizedDescription: string;
    validationStatus?: string | null;
    excludedReason: string;
    excludeFromQuotation: boolean;
}

/**
 * Snapshot ufficiale del bridge MEPA -> Quotazioni.
 *
 * Payload prodotto dal backend che il frontend usa per mostrare l'anteprima e
 * controlli, anteprima, avvisi e creazione senza ricostruire regole nel frontend.
 */
export interface TenderQuoteHandoff {
    version: 2;
    sourceType: "MEPA_TENDER_ASSISTANT";
    handoffKey: string;
    handoffFingerprint?: string | null;
    tenderId: string;
    dossierVersion: number;
    sourceAnalysisJobId?: string | null;
    aiRunId?: string | null;
    matchRunIds: string[];
    title?: string | null;
    ente?: string | null;
    cig?: string | null;
    cup?: string | null;
    rdo?: string | null;
    isAccordoQuadro: boolean;
    accordoQuadro?: string | null;
    deadlineAt?: string | null;
    procedureType?: string | null;
    readinessStatus?: string | null;
    decisionStatus?: string | null;
    canCreateQuotation: boolean;
    blockingReasons: string[];
    warnings: string[];
    catalogItems: TenderQuoteHandoffCatalogItem[];
    descriptiveItems: TenderQuoteHandoffDescriptiveItem[];
    excludedItems: TenderQuoteHandoffExcludedItem[];
    counts: {
        catalogItems: number;
        descriptiveItems: number;
        excludedItems: number;
        warnings: number;
    };
    linkedQuotationState?: "NONE" | "CURRENT" | "LEGACY_CURRENT" | "STALE";
    existingLinkedQuotation?: TenderQuoteLinkedQuotationRef | null;
    staleLinkedQuotation?: TenderQuoteLinkedQuotationRef | null;
    suggestedNavigation?: {
        tenderId: string;
        quotationId?: string | null;
        quotationProgNum?: number | null;
        handoffKey: string;
    };
}

/** Risposta restituita dal modulo Quotazioni dopo la creazione della pratica. */
export interface CreateMepaQuotationFromTenderResponse {
    quotationId: string;
    quotationProgNum: number | null;
    quotationTitle: string;
    tenderId: string;
    handoffKey: string;
    linkStatus: "CREATED" | "ALREADY_LINKED";
}

/**
 * Correzioni compilabili dall'utente prima della creazione della quotazione.
 *
 * Il backend continua a governare l'handoff tecnico della gara, mentre questi
 * campi permettono all'utente di confermare o correggere le informazioni MEPA.
 * Il formato degli override coincide con quello già usato dal modulo Quotazioni.
 */
export interface TenderQuoteCreateOverrides {
    titolo: string;
    note?: string | null;
    dateTo?: string | null;
    extra: MepaQuotationDraftExtra;
}

export interface MepaQuotationDraftExtra {
    isEndUser?: boolean;
    type: {
        value: "RDO" | "CIG" | "ACCORDO_QUADRO" | "ND" | null;
        CIG?: string | null;
        RDO?: string | null;
        ACCORDO_QUADRO?: string | null;
        isAccordoQuadro?: boolean;
    };
    details: {
        nome: string;
        partitaIva: string;
        riferimento?: string | null;
        telefono?: string | null;
        email?: string | null;
        sedeLegale?: string | null;
    };
}

/** Overall readiness classification for moving from analysis to quotation. */
export type MepaTenderReadinessStatus = "READY" | "READY_WITH_WARNINGS" | "BLOCKED";
export type MepaTenderReadinessChecklistStatus = "OK" | "WARNING" | "BLOCKER";

/** Single readiness checklist entry shown to users as OK/WARNING/BLOCKER. */
export interface MepaTenderReadinessChecklistItem {
    key: string;
    label: string;
    status: MepaTenderReadinessChecklistStatus;
    description: string;
    count?: number;
}

/**
 * Server-driven readiness read model.
 *
 * These metrics are deliberately calculated by the backend so the UI does not
 * duplicate governance rules around documents, products, criticalities and
 * validations.
 */
export interface MepaTenderReadiness {
    tenderId: string;
    status: MepaTenderReadinessStatus;
    label: string;
    score: number;
    canProceedToNextPhase: boolean;
    checkedAt: string;
    checklist: MepaTenderReadinessChecklistItem[];
    blockers: string[];
    warnings: string[];
    nextRecommendedActions: string[];
    quotationBridge?: MepaTenderQuotationBridge | null;
    quotationHandoff?: TenderQuoteHandoff | null;
    metrics: {
        documentsChunksCount: number;
        documentsWithPageCount: number;
        documentsWithSectionCount: number;
        extractedItemsTotal: number;
        extractedItemsValidated: number;
        extractedItemsCorrected: number;
        extractedItemsRejected: number;
        extractedItemsPendingReview: number;
        extractedItemsWithoutEvidence: number;
        highCriticalitiesCount: number;
        managedHighCriticalitiesCount: number;
        validationsCount: number;
        productMatchEligibleItems?: number;
        productMatchAiMatched?: number;
        productMatchValidated?: number;
        productMatchNeedsReview?: number;
        productMatchNoMatch?: number;
        productMatchOnlyIcecat?: number;
        productMatchDisabledWarnings?: number;
        productMatchWithRecommendation?: number;
        productMatchWithSubstitutes?: number;
        productMatchUsableWithReview?: number;
        latestAnalysisStatus: string | null;
        dossierVersion: number | null;
    };
}

export type MepaAnalysisDiagnosticStatus = "PASS" | "WARNING" | "FAIL";

/**
 * Milestone 1 diagnostic read model produced by service-ai.
 * It is intentionally broader than the user-facing readiness model because it is
 * used by developers to decide whether the AI pipeline is stable and measurable.
 */
export interface MepaAnalysisDiagnostics {
    tenderId: string;
    status: MepaAnalysisDiagnosticStatus;
    label: string;
    generatedAt: string;
    milestone: {
        id: "MEPA_MILESTONE_1";
        title: string;
        scope: string[];
        explicitlyOutOfScope: string[];
        version: string;
    };
    exitCriteria: Array<{
        key: string;
        label: string;
        status: MepaAnalysisDiagnosticStatus;
        target: string;
        actual: string;
        description: string;
    }>;
    blockers: string[];
    warnings: string[];
    nextActions: string[];
    latestAnalysisJob: Record<string, any> | null;
    latestAgentRun: Record<string, any> | null;
    agentPipeline: {
        expectedRoles: string[];
        totalExpected: number;
        totalReported: number;
        completed: number;
        completedWithWarnings: number;
        running: number;
        pending: number;
        failed: number;
        missingRoles: string[];
        failedRoles: string[];
        averageStepDurationMs: number | null;
        steps: Array<{
            role: string;
            status: string;
            startedAt: string | null;
            completedAt: string | null;
            durationMs: number | null;
            model: string | null;
            inputKeys: string[];
            outputKeys: string[];
            error: Record<string, any> | null;
        }>;
    };
    documents: {
        uploaded: number;
        processed: number;
        processing: number;
        failed: number;
        deleted: number;
        chunks: number;
        chunksWithPage: number;
        chunksWithSection: number;
        evidencePageCoveragePct: number | null;
        evidenceSectionCoveragePct: number | null;
    };
    rag?: {
        status: MepaAnalysisDiagnosticStatus;
        label: string;
        provider: string;
        canonical: boolean;
        pipelineVersion: string | null;
        mongoBlocks: number;
        mongoPages: number;
        mongoDocuments: number;
        vespaEnabled: boolean;
        vespaOk: boolean;
        vespaSchema: string | null;
        vespaTotalCount: number | null;
        vespaSyncedBlocks: number;
        vespaFailedBlocks: number;
        vespaPendingBlocks: number;
        vespaUnsyncedBlocks: number;
        vespaSyncCoveragePct: number | null;
        fallbackToMongo: boolean;
        lowConfidenceOcrBlocks: number;
        lastMongoBlockAt: string | null;
        recommendations: string[];
    };
    products: {
        extractedItemsTotal: number;
        validated: number;
        corrected: number;
        rejected: number;
        pendingReview: number;
        withEvidence: number;
        withoutEvidence: number;
        evidenceCoveragePct: number | null;
        catalogMatchedOrRecommended: number;
        matchCoveragePct: number | null;
        noMatchOrFailed: number;
    };
    dossier: Record<string, any>;
    companyProfile: Record<string, any>;
    adminDossier: Record<string, any>;
}


export interface MepaEnterpriseReadinessCriterion {
    code: string;
    label: string;
    status: MepaAnalysisDiagnosticStatus;
    severity: "INFO" | "WARNING" | "BLOCKER";
    target: string;
    actual: string;
    nextAction?: string | null;
}

export interface MepaEnterpriseReadiness {
    tenderId: string;
    status: MepaAnalysisDiagnosticStatus;
    label: string;
    summary: string;
    generatedAt: string;
    milestone: {
        id: "MEPA_MILESTONE_7";
        title: string;
        version: string;
        scope: string[];
        explicitlyOutOfScope: string[];
    };
    runtime: {
        mongo: { status: "OK" | "DEGRADED" | "DISABLED" | "FAIL"; readyState: number | null; message: string };
        vespa: { status: "OK" | "DEGRADED" | "DISABLED" | "FAIL"; enabled: boolean; ok: boolean; endpoint: string | null; message: string };
        embeddings: { status: "OK" | "DEGRADED" | "DISABLED" | "FAIL"; enabled: boolean; ok?: boolean; vectorSearchEnabled: boolean; provider: string; model: string; dimensions: number | null; endpoint?: string | null; message: string; elapsedMs?: number | null; timeoutMs?: number; reason?: string | null };
        parser?: { status: "OK" | "DEGRADED" | "DISABLED" | "FAIL"; enabled: boolean; ok?: boolean; endpoint?: string | null; message: string; elapsedMs?: number | null; timeoutMs?: number; reason?: string | null };
        rabbitmq: { status: "OK" | "DEGRADED" | "DISABLED" | "FAIL"; enabled: boolean; started: boolean; queueName: string; exchange: string; message: string; lastError?: string | null };
    };
    degradedMode?: {
        active: boolean;
        policy: "MEPA_ENTERPRISE_DEGRADED_MODE_V1";
        services: Array<{
            service: string;
            status: "OK" | "DEGRADED" | "DISABLED" | "FAIL";
            reason?: string | null;
            message: string;
            operationalImpact: string;
            recommendedAction: string;
        }>;
        acceptableWarnings: string[];
        blockerFailures: string[];
    };
    consistency: {
        latestAnalysisJobStatus: string | null;
        latestAnalysisJobId: string | null;
        latestAgentRunStatus: string | null;
        latestAgentRunId: string | null;
        duplicateRunningAnalysisJobs: number;
        duplicateRunningAgentRuns: number;
        staleAnalysisJobs: number;
        staleAgentRuns: number;
        concurrencyPolicy?: string;
        operationLockStaleMinutes?: number;
        staleDecision: boolean;
        staleDossier: boolean;
        ragSyncStatus: MepaAnalysisDiagnosticStatus;
        ragSyncCoveragePct: number | null;
        documentBlocks: number;
        vespaPendingBlocks: number;
        vespaFailedBlocks: number;
        decisionUpdatedAt: string | null;
        dossierUpdatedAt: string | null;
        agentRunUpdatedAt: string | null;
    };
    criteria: MepaEnterpriseReadinessCriterion[];
    blockers: string[];
    warnings: string[];
    nextActions: string[];
}

// ——————————————————————————————————————————————————————————
// M2.6.7 — Participation eligibility / pre-GO-NO-GO
// ——————————————————————————————————————————————————————————

export type MepaParticipationAssessmentVerdict =
    | "INVESTIGATE"
    | "INVESTIGATE_WITH_REVIEW"
    | "DO_NOT_INVEST"
    | "INSUFFICIENT_EVIDENCE";

export type MepaParticipationRequirementStatus =
    | "SATISFIED"
    | "REVIEW_REQUIRED"
    | "NOT_SATISFIED"
    | "UNKNOWN"
    | "NOT_APPLICABLE";

export type MepaParticipationGateStatus =
    | "PASS"
    | "REVIEW"
    | "FAIL"
    | "UNKNOWN"
    | "NOT_APPLICABLE";

export interface MepaParticipationManualReview {
    status: MepaParticipationRequirementStatus;
    note?: string | null;
    updatedBy?: string | null;
    updatedAt: string;
}

export type MepaParticipationCompanyCapabilityMatchStatus =
    | "MATCHED"
    | "PARTIAL_MATCH"
    | "NOT_MATCHED"
    | "INSUFFICIENT_EVIDENCE"
    | "NOT_APPLICABLE";

export interface MepaParticipationCompanyCapabilityMatch {
    matcherVersion: string;
    policyVersion: string;
    capabilityKey: string;
    capabilityLabel: string;
    status: MepaParticipationCompanyCapabilityMatchStatus;
    decisive: boolean;
    reason: string;
    matchedSignals: string[];
    missingSignals: string[];
    requiredValues: Record<string, any>;
    observedValues: Record<string, any>;
    evidenceValidity: "VALID" | "EXPIRING" | "EXPIRED" | "UNKNOWN" | "NOT_APPLICABLE";
    evaluatedAt: string;
}

export interface MepaParticipationCompanyCapabilitySummary {
    matcherVersion: string;
    policyVersion: string;
    companyKey?: string | null;
    companyName?: string | null;
    profileId?: string | null;
    profileVersion?: number | null;
    profileStatus?: string | null;
    totalEvaluated: number;
    matched: number;
    partialMatches: number;
    notMatched: number;
    insufficientEvidence: number;
    decisiveFailures: number;
    expiredEvidence: number;
    coveragePct: number;
    evaluatedAt: string;
}

export type MepaParticipationRequirementClass =
    | "ELIGIBILITY_CONDITION"
    | "SUBMISSION_ACTIVITY"
    | "ECONOMIC_FEASIBILITY"
    | "TECHNICAL_FEASIBILITY"
    | "EXECUTION_OBLIGATION"
    | "POST_AWARD_OBLIGATION"
    | "INFORMATIONAL";

export type MepaParticipationExclusionImpact =
    | "AUTOMATIC_EXCLUSION"
    | "POTENTIAL_EXCLUSION"
    | "NON_EXCLUSION"
    | "UNKNOWN"
    | "NOT_APPLICABLE";

export type MepaParticipationPreScreeningConsequence =
    | "BLOCK_INVESTMENT"
    | "REVIEW_BEFORE_INVESTMENT"
    | "TRACK_FOR_SUBMISSION"
    | "TRACK_FOR_DEEP_REVIEW"
    | "TRACK_POST_AWARD"
    | "IGNORE_FOR_PRE_SCREENING";

export interface MepaParticipationApplicabilityDecision {
    resolverVersion: string;
    policyVersion: string;
    requirementClass: MepaParticipationRequirementClass;
    requirementClassLabel: string;
    applicability: "APPLICABLE" | "NOT_APPLICABLE" | "TO_BE_DETERMINED";
    basis: string;
    exclusionImpact: MepaParticipationExclusionImpact;
    preScreeningConsequence: MepaParticipationPreScreeningConsequence;
    conditionSummary?: string | null;
    matchedConditions: string[];
    unresolvedConditions: string[];
    reason: string;
    reasonCodes: string[];
    evaluatedAt: string;
}

export interface MepaParticipationApplicabilitySummary {
    resolverVersion: string;
    policyVersion: string;
    totalEvaluated: number;
    applicable: number;
    notApplicable: number;
    toBeDetermined: number;
    automaticExclusions: number;
    potentialExclusions: number;
    submissionActivities: number;
    postAwardObligations: number;
    executionObligations: number;
    preScreeningBlockers: number;
    suppressedHardBlockers: number;
    unresolvedConditions: number;
    countsByClass: Record<string, number>;
    countsByExclusionImpact: Record<string, number>;
    countsByConsequence: Record<string, number>;
    evaluatedAt: string;
}

export type MepaParticipationTechnicalFeasibilityStatus =
    | "FEASIBLE"
    | "FEASIBLE_WITH_REVIEW"
    | "NOT_FEASIBLE"
    | "INSUFFICIENT_EVIDENCE"
    | "NOT_APPLICABLE";

export type MepaParticipationTechnicalDimension =
    | "PRODUCT_OR_SOLUTION_COVERAGE"
    | "VENDOR_CHANNEL"
    | "LICENSING_ENTITLEMENT"
    | "TRAINING_CAPABILITY"
    | "SUPPORT_AND_SLA"
    | "DELIVERY_AND_INSTALLATION"
    | "QUANTITY_CAPACITY"
    | "TECHNICAL_CERTIFICATION"
    | "SECURITY_AND_COMPLIANCE_DELIVERY"
    | "CUSTOM_SOLUTION_CAPABILITY"
    | "GENERIC_TECHNICAL_REQUIREMENT";

export interface MepaParticipationTechnicalFeasibilityDecision {
    resolverVersion: string;
    policyVersion: string;
    dimension: MepaParticipationTechnicalDimension;
    dimensionLabel: string;
    status: MepaParticipationTechnicalFeasibilityStatus;
    decisive: boolean;
    reason: string;
    matchedSignals: string[];
    missingSignals: string[];
    relatedItemIds: string[];
    matchedProductIds: string[];
    requestedBrands: string[];
    candidateBrands: string[];
    vendorEvidenceStatus:
        | "CONFIRMED"
        | "PARTIAL"
        | "UNCONFIRMED"
        | "NOT_REQUIRED"
        | "NOT_APPLICABLE";
    exactModelRequired: boolean;
    exactModelRisk: boolean;
    catalogMatchStatus:
        | "MATCHED"
        | "PARTIAL_MATCH"
        | "SUBSTITUTE_ONLY"
        | "NO_MATCH"
        | "NOT_RUN"
        | "NOT_REQUIRED"
        | "NOT_APPLICABLE"
        | "UNKNOWN";
    productCoveragePct: number;
    evidenceRefs: Array<Record<string, any>>;
    evaluatedAt: string;
}

export interface MepaParticipationTechnicalFeasibilitySummary {
    resolverVersion: string;
    policyVersion: string;
    totalEvaluated: number;
    feasible: number;
    feasibleWithReview: number;
    notFeasible: number;
    insufficientEvidence: number;
    notApplicable: number;
    decisiveFailures: number;
    vendorConfirmed: number;
    vendorPartial: number;
    vendorUnconfirmed: number;
    exactModelRisks: number;
    noCatalogMatch: number;
    totalExtractedItems: number;
    relatedExtractedItems: number;
    matchedExtractedItems: number;
    productCoveragePct: number;
    coveragePct: number;
    countsByDimension: Record<string, number>;
    countsByStatus: Record<string, number>;
    evaluatedAt: string;
}

export type MepaParticipationEconomicFeasibilityStatus =
    | "ECONOMICALLY_FEASIBLE"
    | "FEASIBLE_WITH_REVIEW"
    | "NOT_FEASIBLE"
    | "INSUFFICIENT_INPUTS"
    | "NOT_APPLICABLE";

export type MepaParticipationEconomicCostCategory =
    | "PRODUCTS_AND_HARDWARE"
    | "LICENSES_AND_SUBSCRIPTIONS"
    | "PROFESSIONAL_SERVICES"
    | "TRAINING"
    | "SUPPORT_AND_MAINTENANCE"
    | "LOGISTICS_AND_INSTALLATION"
    | "PARTICIPATION_AND_GUARANTEES"
    | "FINANCING_AND_CASHFLOW"
    | "CONTINGENCY"
    | "OTHER";

export interface MepaParticipationEconomicCostInput {
    costId: string;
    category: MepaParticipationEconomicCostCategory;
    label: string;
    amount: number;
    currency: string;
    source: "MANUAL" | "IMPORTED" | "SYSTEM";
    note?: string | null;
}

export interface MepaParticipationEconomicInputSet {
    inputVersion: string;
    currency: string;
    offerAmount?: number | null;
    minimumMarginPct?: number | null;
    contingencyPct?: number | null;
    costItems: MepaParticipationEconomicCostInput[];
    assessmentNote?: string | null;
    confirmedForSnapshotId?: string | null;
    revision: number;
    updatedBy?: string | null;
    updatedAt: string;
}

export interface MepaParticipationEconomicFeasibilityDecision {
    resolverVersion: string;
    policyVersion: string;
    status: MepaParticipationEconomicFeasibilityStatus;
    decisive: boolean;
    reason: string;
    currency: string;
    tenderValue?: number | null;
    offerAmount?: number | null;
    totalKnownCosts?: number | null;
    contingencyAmount?: number | null;
    totalEstimatedCosts?: number | null;
    grossMarginAmount?: number | null;
    grossMarginPct?: number | null;
    minimumMarginPct?: number | null;
    contingencyPct?: number | null;
    costCoveragePct: number;
    requiredCostCategories: MepaParticipationEconomicCostCategory[];
    coveredCostCategories: MepaParticipationEconomicCostCategory[];
    missingCostCategories: MepaParticipationEconomicCostCategory[];
    costBreakdown: Record<string, number>;
    missingInputs: string[];
    riskFlags: string[];
    inputRevision?: number | null;
    confirmedForSnapshotId?: string | null;
    evaluatedAt: string;
}

export interface MepaParticipationEconomicFeasibilitySummary {
    resolverVersion: string;
    policyVersion: string;
    status: MepaParticipationEconomicFeasibilityStatus;
    decisiveFailure: boolean;
    currency: string;
    tenderValue?: number | null;
    offerAmount?: number | null;
    totalKnownCosts?: number | null;
    contingencyAmount?: number | null;
    totalEstimatedCosts?: number | null;
    grossMarginAmount?: number | null;
    grossMarginPct?: number | null;
    minimumMarginPct?: number | null;
    contingencyPct?: number | null;
    costCoveragePct: number;
    requiredCostCategories: MepaParticipationEconomicCostCategory[];
    coveredCostCategories: MepaParticipationEconomicCostCategory[];
    missingCostCategories: MepaParticipationEconomicCostCategory[];
    costBreakdown: Record<string, number>;
    missingInputs: string[];
    riskFlags: string[];
    costItemsCount: number;
    inputRevision?: number | null;
    confirmedForCurrentSnapshot: boolean;
    evaluatedAt: string;
}

export type MepaParticipationSourceReadinessStatus =
    | "READY"
    | "READY_WITH_REVIEW"
    | "BLOCKED"
    | "STALE";

export interface MepaParticipationSourceReadiness {
    contractVersion: string;
    resolverVersion: string;
    status: MepaParticipationSourceReadinessStatus;
    decisionSafe: boolean;
    workflowSafe: boolean;
    reviewRequired: boolean;
    workspaceSnapshotId: string;
    documentCount: number;
    semanticState: {
        available: boolean;
        aligned: boolean;
        consumerSafe: boolean;
        reviewRequired: boolean;
        status?: string | null;
        readModelVersion?: string | null;
        publicationHash?: string | null;
        reasonCodes: string[];
    };
    fallbackSources: {
        adminDossierAvailable: boolean;
        agentBundleAvailable: boolean;
    };
    reasonCodes: string[];
    fingerprint: string;
    evaluatedAt: string;
}

export interface MepaParticipationApiMeta {
    generatedAt: string;
    correlationId: string;
    architecture: string;
    executor: string;
    policy: string;
    schemaVersion: number;
    sourceReadinessContract: string;
    decisionBoundary: "PRE_GO_NO_GO";
}

export type MepaParticipationExecutiveOutcome =
    | "APPROFONDIRE"
    | "APPROFONDIRE_CON_RISERVE"
    | "SCARTARE"
    | "NON_DETERMINABILE";

export type MepaParticipationExecutiveQuestionStatus =
    | "YES"
    | "PROBABLY_YES"
    | "NO"
    | "TO_CONFIRM"
    | "NOT_DETERMINABLE"
    | "NOT_APPLICABLE";

export type MepaParticipationExecutiveQuestionKey =
    | "PARTICIPATION"
    | "TECHNICAL"
    | "ECONOMIC"
    | "TIME"
    | "SUBMISSION";

export interface MepaParticipationRequirementDecisionRelevance {
    policyVersion: string;
    level: "DECISIVE" | "SUPPORTING" | "OPERATIONAL" | "NOISE";
    questionKey: MepaParticipationExecutiveQuestionKey;
    reasonCode: string;
    reason: string;
    countsTowardsDecision: boolean;
    hiddenFromExecutive: boolean;
    evaluatedAt: string;
}

export interface MepaParticipationExecutiveQuestion {
    key: MepaParticipationExecutiveQuestionKey;
    label: string;
    status: MepaParticipationExecutiveQuestionStatus;
    answer: string;
    reason: string;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    decisiveForProceeding: boolean;
    requirementIds: string[];
    openRequirementIds: string[];
    negativeRequirementIds: string[];
}

export interface MepaParticipationExecutiveReason {
    code: string;
    title: string;
    summary: string;
    questionKey: MepaParticipationExecutiveQuestionKey;
    tone: "POSITIVE" | "RISK" | "NEGATIVE";
    requirementIds: string[];
}

export interface MepaParticipationExecutiveAction {
    actionId: string;
    title: string;
    reason: string;
    ownerRole: string;
    questionKey: MepaParticipationExecutiveQuestionKey;
    requirementIds: string[];
    impact: "CAN_CHANGE_OUTCOME" | "DEEP_REVIEW_ONLY";
    priority: number;
}

export interface MepaParticipationExecutiveProspect {
    contractVersion: string;
    resolverVersion: string;
    policyVersion: string;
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
    questions: MepaParticipationExecutiveQuestion[];
    positiveReasons: MepaParticipationExecutiveReason[];
    riskReasons: MepaParticipationExecutiveReason[];
    decisiveConditions: MepaParticipationExecutiveAction[];
    diagnostics: {
        sourceRequirements: number;
        decisionRelevantRequirements: number;
        decisiveRequirements: number;
        supportingRequirements: number;
        operationalRequirements: number;
        excludedNoiseRequirements: number;
        companyCoveragePct?: number | null;
        technicalCoveragePct?: number | null;
        economicCoveragePct?: number | null;
    };
    fingerprint: string;
    generatedAt: string;
}

export interface MepaParticipationRequirement {
    requirementId: string;
    sourceKey?: string | null;
    sourceArtifact: string;
    sourceArtifactId?: string | null;
    gateKey: string;
    category: string;
    stage: "PRE_SCREENING" | "DEEP_REVIEW" | "SUBMISSION" | "POST_AWARD";
    title: string;
    description?: string | null;
    obligation: "MANDATORY" | "CONDITIONAL" | "OPTIONAL" | "POST_AWARD";
    applicability: "APPLICABLE" | "NOT_APPLICABLE" | "TO_BE_DETERMINED";
    automatedStatus: MepaParticipationRequirementStatus;
    effectiveStatus: MepaParticipationRequirementStatus;
    blockingLevel: "HARD_BLOCKER" | "REVIEW_GATE" | "NON_BLOCKING";
    ownerRole?: string | null;
    assessmentReason: string;
    nextAction?: string | null;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    tenderEvidence: Array<Record<string, any>>;
    companyEvidence: Array<Record<string, any>>;
    sourceReference?: Record<string, any> | null;
    automationMode: string;
    userCanOverride: boolean;
    companyCapabilityMatch?: MepaParticipationCompanyCapabilityMatch | null;
    applicabilityDecision?: MepaParticipationApplicabilityDecision | null;
    technicalFeasibilityDecision?: MepaParticipationTechnicalFeasibilityDecision | null;
    economicFeasibilityDecision?: MepaParticipationEconomicFeasibilityDecision | null;
    decisionRelevance?: MepaParticipationRequirementDecisionRelevance | null;
    manualReview?: MepaParticipationManualReview | null;
}

export interface MepaParticipationGate {
    key: string;
    label: string;
    question: string;
    ownerRole: string;
    status: MepaParticipationGateStatus;
    summary: string;
    counts: Record<string, number>;
    requirementIds: string[];
    blockerRequirementIds: string[];
    reviewRequirementIds: string[];
}

export type MepaParticipationGovernanceOperation =
    | "EVALUATE"
    | "REVIEW_REQUIREMENTS"
    | "UPDATE_ECONOMIC_INPUTS";

export interface MepaParticipationGovernanceSummary {
    contractVersion: string;
    revision: number;
    lastOperation: MepaParticipationGovernanceOperation;
    lastAuditEventId?: string | null;
    lastChangedAt: string;
    lastChangedBy?: string | null;
    auditStatus: "PENDING" | "COMPLETE";
    optimisticConcurrency: "REQUIRED";
}

export interface MepaParticipationAuditEvent {
    eventId: string;
    contractVersion: string;
    tenderId: string;
    workspaceSnapshotId: string;
    participationAssessmentId: string;
    operation: MepaParticipationGovernanceOperation;
    capability: string;
    expectedRevision: number;
    previousRevision: number;
    resultingRevision: number;
    previousFingerprint?: string | null;
    resultingFingerprint: string;
    actorId?: string | null;
    correlationId: string;
    outcome: Record<string, any>;
    occurredAt: string;
}

export type MepaParticipationPortfolioReadiness =
    | "QUALIFIED"
    | "REVIEW_REQUIRED"
    | "STALE";

export interface MepaParticipationPortfolioItem {
    tenderId: string;
    title: string;
    cig?: string | null;
    rdo?: string | null;
    authority?: string | null;
    tenderStatus?: string | null;
    deadlineAt?: string | null;
    participationAssessmentId: string;
    workspaceSnapshotId: string;
    governanceRevision: number;
    governanceAuditStatus: string;
    verdict: MepaParticipationAssessmentVerdict;
    shouldInvestTime: boolean;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    blockerCount: number;
    reviewCount: number;
    evidenceCoveragePct: number;
    companyCoveragePct?: number | null;
    technicalCoveragePct?: number | null;
    productCoveragePct?: number | null;
    economicStatus?: MepaParticipationEconomicFeasibilityStatus | null;
    economicCoveragePct?: number | null;
    grossMarginPct?: number | null;
    contractAligned: boolean;
    snapshotAligned: boolean;
    sourceReadinessStatus: string;
    sourceWorkflowSafe: boolean;
    readiness: MepaParticipationPortfolioReadiness;
    readinessReasons: string[];
    fingerprint: string;
    generatedAt: string;
    updatedAt?: string | null;
}

export interface MepaParticipationPortfolioReadModel {
    contractVersion: string;
    generatedAt: string;
    fingerprint: string;
    summary: {
        total: number;
        qualified: number;
        reviewRequired: number;
        stale: number;
        investigate: number;
        investigateWithReview: number;
        doNotInvest: number;
        insufficientEvidence: number;
        economicInsufficient: number;
        economicNotFeasible: number;
        blockerTenders: number;
        averageEvidenceCoveragePct: number;
    };
    items: MepaParticipationPortfolioItem[];
}

export interface MepaParticipationPortfolioQualification {
    contractVersion: string;
    status: "PASS" | "PASS_WITH_REVIEW" | "FAIL";
    generatedAt: string;
    fingerprint: string;
    sampleSize: number;
    passed: number;
    review: number;
    failed: number;
    reasons: string[];
    tenders: Array<{
        tenderId: string;
        status: "PASS" | "REVIEW" | "FAIL";
        assessmentId?: string | null;
        governanceRevision?: number | null;
        verdict?: string | null;
        reasons: string[];
        currentAuditMatched: boolean;
    }>;
}

export interface MepaParticipationDecisionIntegrity {
    tenderId: string;
    participationAssessmentId?: string | null;
    workspaceSnapshotId?: string | null;
    governanceRevision?: number | null;
    verdict?: string | null;
    shouldInvestTime?: boolean | null;
    status: "PASS" | "REVIEW" | "FAIL";
    confirmedBlockers: number;
    reviewOnlyRequirements: number;
    postAwardRequirements: number;
    submissionRequirements: number;
    notApplicableRequirements: number;
    falseBlockerReasons: string[];
    falsePositiveReasons: string[];
    contractReasons: string[];
    reviewReasons: string[];
    fingerprint?: string | null;
}

export interface MepaParticipationFinalAcceptanceReport {
    qualificationId: string;
    contractVersion: string;
    reportVersion: string;
    checklistMatrixVersion: string;
    portfolioQualificationVersion: string;
    status: "PASS" | "PASS_WITH_REVIEW" | "FAIL";
    generatedAt: string;
    generatedBy?: string | null;
    correlationId: string;
    fingerprint: string;
    sampleSize: number;
    passed: number;
    review: number;
    failed: number;
    reasons: string[];
    matrixSummary: {
        matrixVersion: string;
        totalControls: number;
        sectionCounts: {
            ADMINISTRATIVE: number;
            ECONOMIC: number;
            TECHNICAL_EXECUTION: number;
            POST_AWARD: number;
        };
        criticalControls: number;
        conditionalControls: number;
        postAwardControls: number;
        submissionControls: number;
        invariantCounts: Record<string, number>;
    };
    matrixValidation: {
        status: "PASS" | "FAIL";
        reasons: string[];
    };
    portfolioQualification: MepaParticipationPortfolioQualification;
    decisionIntegrity: MepaParticipationDecisionIntegrity[];
    tenders: Array<{
        tenderId: string;
        status: "PASS" | "REVIEW" | "FAIL";
        portfolioStatus: "PASS" | "REVIEW" | "FAIL";
        integrityStatus: "PASS" | "REVIEW" | "FAIL";
        assessmentId?: string | null;
        governanceRevision?: number | null;
        verdict?: string | null;
        reasons: string[];
        falseBlockerReasons: string[];
        falsePositiveReasons: string[];
    }>;
    reportMarkdown: string;
}

export interface MepaTenderParticipationAssessment {
    _id?: string;
    participationAssessmentId: string;
    tenderId: string;
    workspaceSnapshotId: string;
    documentAssessmentId?: string | null;
    architectureVersion: string;
    executorVersion: string;
    policyVersion: string;
    verdict: MepaParticipationAssessmentVerdict;
    shouldInvestTime: boolean;
    confidence: "LOW" | "MEDIUM" | "HIGH";
    headline: string;
    summary: string;
    gates: MepaParticipationGate[];
    requirements: MepaParticipationRequirement[];
    companyCapabilitySummary?: MepaParticipationCompanyCapabilitySummary | null;
    applicabilitySummary?: MepaParticipationApplicabilitySummary | null;
    technicalFeasibilitySummary?: MepaParticipationTechnicalFeasibilitySummary | null;
    economicInputs?: MepaParticipationEconomicInputSet | null;
    economicFeasibilitySummary?: MepaParticipationEconomicFeasibilitySummary | null;
    executiveProspect?: MepaParticipationExecutiveProspect | null;
    sourceReadiness: MepaParticipationSourceReadiness;
    governance: MepaParticipationGovernanceSummary;
    blockers: Array<Record<string, any>>;
    reviewItems: Array<Record<string, any>>;
    nextActions: string[];
    evidenceCoverage: {
        totalRequirements?: number;
        evidenceBackedRequirements?: number;
        coveragePct?: number;
        satisfiedRequirements?: number;
        reviewRequirements?: number;
        hardBlockers?: number;
        [key: string]: any;
    };
    sourceArtifacts: Record<string, any>;
    fingerprint: string;
    validity: Record<string, any>;
    generatedAt: string;
    generatedBy?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
    correlationId: string;
    schemaVersion: number;
    createdAt?: string;
    updatedAt?: string;
}

// ——————————————————————————————————————————————————————————
// Tender decision workflow / GO-NO-GO
// ——————————————————————————————————————————————————————————

export type MepaTenderDecisionStatus =
    | "TO_REVIEW"
    | "GO"
    | "NO_GO"
    | "NEEDS_CLARIFICATION"
    | "READY_FOR_VALIDATION"
    | "ON_HOLD";

export type MepaTenderScreeningValue = "YES" | "NO" | "UNKNOWN" | "NOT_APPLICABLE";

export interface MepaTenderScreeningItem {
    key: string;
    category: string;
    label: string;
    question: string;
    value: MepaTenderScreeningValue;
    aiSuggestedValue?: MepaTenderScreeningValue;
    aiConfidence?: "LOW" | "MEDIUM" | "HIGH";
    required: boolean;
    ownerRole?: string | null;
    guidance?: string | null;
    evidence?: string[];
    aiAnswerReason?: string | null;
    answeredByAgents?: string[];
    decisionAxis?: string | null;
    missingBecause?: string | null;
    automationMode?: string | null;
    userCanOverride?: boolean;
    note?: string | null;
    updatedBy?: string | null;
    updatedAt?: string | null;
}

export type MepaTenderEvidenceGateStatus = "PASS" | "WARNING" | "FAIL";

export interface MepaTenderEvidenceGateCriterion {
    code: string;
    label: string;
    target: string;
    actual: string;
    status: MepaTenderEvidenceGateStatus;
    severity: "INFO" | "WARNING" | "BLOCKER";
}

export interface MepaTenderEvidenceGate {
    key: string;
    status: MepaTenderEvidenceGateStatus;
    title: string;
    summary: string;
    evidenceCoveragePct: number;
    totalQuestions: number;
    questionsWithTrace: number;
    questionsWithoutTrace: string[];
    unresolvedRequiredQuestions: string[];
    acceptedOutOfScopeQuestions: string[];
    blockingReasonsWithoutAction: string[];
    overrideRequiredForGo: boolean;
    criteria: MepaTenderEvidenceGateCriterion[];
    nextActions: string[];
    closureDefinition: string[];
    generatedAt: string;
}

export interface MepaTenderAiRecommendation {
    suggestedDecision: Exclude<MepaTenderDecisionStatus, "TO_REVIEW">;
    canProceed: boolean;
    riskLevel: "LOW" | "MEDIUM" | "HIGH";
    confidence: "LOW" | "MEDIUM" | "HIGH";
    title: string;
    summary: string;
    rationale: string[];
    nextActions: string[];
    decisionQuestions?: Array<Record<string, any>>;
    axisEvaluations?: Array<Record<string, any>>;
    missingInputs?: Array<Record<string, any>>;
    evidenceGate?: MepaTenderEvidenceGate;
    milestone?: Record<string, any>;
    generatedAt: string;
    source: string;
}

export interface MepaTenderDecisionChecklist {
    documentsComplete: boolean;
    deadlineKnown: boolean;
    productsExtracted: boolean;
    productMatchesReviewed: boolean;
    criticalitiesReviewed: boolean;
    certificationsReviewed: boolean;
    logisticsReviewed: boolean;
    administrativeRequirementsReviewed: boolean;
    buyerInterventionRequired: boolean;
    pmInterventionRequired: boolean;
    administrationInterventionRequired: boolean;
}

export interface MepaTenderBlockingReason {
    code: string;
    label: string;
    title?: string | null;
    description?: string | null;
    businessImpact?: string | null;
    recommendedAction?: string | null;
    ownerRole?: string | null;
    phase?: string | null;
    severity: "LOW" | "MEDIUM" | "HIGH";
    source: string;
    technical?: Record<string, any>;
    details?: Record<string, any>;
    detectedAt?: string;
}

export interface MepaTenderDecision {
    _id?: string;
    tenderId: string;
    status: MepaTenderDecisionStatus;
    decision?: "GO" | "NO_GO" | null;
    checklist: MepaTenderDecisionChecklist;
    screeningChecklist?: MepaTenderScreeningItem[];
    blockingReasons: MepaTenderBlockingReason[];
    aiRecommendation?: MepaTenderAiRecommendation | null;
    confirmedBlockingReasons?: string[];
    readinessSnapshot?: Record<string, any> | null;
    systemEvaluation?: Record<string, any> | null;
    notes?: string | null;
    decisionReason?: string | null;
    overrideAcknowledged?: boolean;
    decidedBy?: string | null;
    decidedAt?: string | null;
    updatedBy?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

// ——————————————————————————————————————————————————————————
// Administrative dossier / Adempimenti
// ——————————————————————————————————————————————————————————

export type MepaAdminDossierStatus =
    | "DRAFT"
    | "AI_GENERATED"
    | "IN_REVIEW"
    | "READY_FOR_VALIDATION"
    | "BLOCKED"
    | "VALIDATED";

export type MepaAdminDossierItemStatus =
    | "TO_PREPARE"
    | "TO_VERIFY"
    | "IN_PROGRESS"
    | "READY"
    | "UPLOADED"
    | "SIGNED"
    | "VERIFIED"
    | "NOT_APPLICABLE"
    | "BLOCKED";

export interface MepaAdminEvidenceRef {
    documentId?: string | null;
    documentTitle?: string | null;
    documentType?: string | null;
    chunkId?: string | null;
    page?: number | null;
    sectionTitle?: string | null;
    excerpt?: string | null;
    score?: number | null;
    query?: string | null;
}


export interface MepaCompanyProfileVersion {
    _id?: string;
    companyKey?: string;
    companyName?: string;
    version?: number;
    status?: "DRAFT" | "ACTIVE" | "ARCHIVED" | string;
    profile?: Record<string, any>;
    profileCoverage?: Record<string, any>;
    source?: string | null;
    changeReason?: string | null;
    supersedesProfileId?: string | null;
    activatedBy?: string | null;
    activatedAt?: string | null;
    validFrom?: string | null;
    validTo?: string | null;
    lastReviewedAt?: string | null;
    nextReviewAt?: string | null;
    createdBy?: string | null;
    updatedBy?: string | null;
    createdAt?: string;
    updatedAt?: string;
    schemaVersion?: number;
}

export interface MepaAdminDossierItem {
    itemId: string;
    workItemId?: string;
    workItemRevision?: number;
    manual?: boolean;
    presentationOverridden?: boolean;
    code: string;
    title?: string | null;
    label: string;
    description?: string | null;
    actionRequired?: string | null;
    blockingReason?: string | null;
    required?: boolean;
    applicability?: string | null;
    status: MepaAdminDossierItemStatus;
    severity?: "LOW" | "MEDIUM" | "HIGH" | "BLOCKING" | string | null;
    category?: string | null;
    ownerRole?: string | null;
    dueAt?: string | null;
    evidenceRefs?: MepaAdminEvidenceRef[];
    sourceEvidence?: MepaAdminEvidenceRef[];
    companyProfileRefs?: Array<Record<string, any> | string>;
    linkedFiles?: Array<Record<string, any>>;
    notes?: string | null;
    updatedBy?: string | null;
    updatedAt?: string | null;
    workItemKind?: string | null;
    sourceKinds?: string[];
    relatedWorkItemIds?: string[];
    processingStage?: string | null;
    decisionRelevance?: string | null;
}

export interface MepaAdminDossierSection {
    key: string;
    title: string;
    description?: string | null;
    items: MepaAdminDossierItem[];
}

export interface MepaAdminRiskFlag {
    code: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "BLOCKING" | string;
    title?: string | null;
    label: string;
    description?: string | null;
    actionRequired?: string | null;
    recommendedAction?: string | null;
    evidenceRefs?: MepaAdminEvidenceRef[];
    sourceEvidence?: MepaAdminEvidenceRef[];
}

export interface MepaAdminDossierValidation {
    validationVersion?: string;
    readinessScope?: string;
    submissionAuthority?: string;
    readyForValidation?: boolean;
    readyForSubmission?: boolean;
    completionPercent?: number;
    completedChecks?: number;
    totalChecks?: number;
    pendingRequiredItems?: number;
    pendingFinalChecks?: number;
    highRiskFlags?: number;
    blockers?: Array<{ code: string; label: string; title?: string | null; actionRequired?: string | null; severity?: string; ownerRole?: string | null }>;
    checkedAt?: string;
}

export interface MepaAdminDossierGeneratedDocuments {
    summaryDocumentTitle?: string;
    checklistDocumentTitle?: string;
    summaryMarkdown?: string;
    checklistMarkdown?: string;
    companyProfileMarkdown?: string;
    generatedAt?: string;
    generator?: Record<string, any>;
}

export interface MepaTenderAdminDossier {
    _id?: string;
    tenderId: string;
    status: MepaAdminDossierStatus;
    summary: Record<string, any>;
    sections: MepaAdminDossierSection[];
    finalChecks: MepaAdminDossierItem[];
    riskFlags: MepaAdminRiskFlag[];
    generatedDocuments?: MepaAdminDossierGeneratedDocuments;
    validation?: MepaAdminDossierValidation;
    companyProfile?: Record<string, any>;
    companyProfileCoverage?: Record<string, any>;
    sourceEvidence?: MepaAdminEvidenceRef[];
    aiMeta?: Record<string, any>;
    generatedBy?: string | null;
    generatedAt?: string | null;
    updatedBy?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface MepaAdminDossierExport {
    fileName: string;
    mimeType: string;
    content: string;
    encoding: string;
}

// ——————————————————————————————————————————————————————————
// TFC.7 Submission Workspace
// ——————————————————————————————————————————————————————————

export type MepaSubmissionWorkspaceAccess =
    | "LOCKED_PENDING_GO"
    | "LOCKED_NO_GO"
    | "OPEN";

export type MepaSubmissionWorkspaceStatus =
    | "BUILDING"
    | "LOCKED"
    | "NOT_STARTED"
    | "IN_PROGRESS"
    | "NEEDS_REVIEW"
    | "BLOCKED"
    | "READY_FOR_SUBMISSION";

export type MepaSubmissionWorkItemStatus =
    | "TO_DO"
    | "IN_PROGRESS"
    | "TO_VERIFY"
    | "DONE"
    | "BLOCKED"
    | "NOT_APPLICABLE";

export interface MepaSubmissionWorkspaceDecisionGate {
    access: MepaSubmissionWorkspaceAccess;
    formalDecision: "GO" | "NO_GO" | null;
    current: boolean;
    decidedBy: string | null;
    decidedAt: string | null;
    reasonCode: string;
}

export interface MepaSubmissionWorkspaceItem {
    workItemId: string;
    title: string;
    description: string | null;
    domain: string;
    mandatoryLevel: string;
    applicability: string;
    blockingLevel: string;
    dueAt: string | null;
    status: MepaSubmissionWorkItemStatus;
    progressStatus: string;
    revision: number;
    ownerRole: string | null;
    notes: string | null;
    linkedFiles: string[];
    updatedBy: string | null;
    updatedAt: string | null;
    sources: Array<Record<string, any>>;
    evidenceRefs: Array<Record<string, any>>;
    reasonCodes: string[];
}

export interface MepaSubmissionWorkspace {
    contractVersion: "mepa-submission-workspace-v1-canonical-workplan";
    policyVersion: "mepa-submission-workspace-policy-v1-human-go-gate";
    tenderId: string;
    workspaceSnapshotId: string | null;
    assessmentId: string | null;
    graphRevision: number | null;
    workplanFingerprint: string | null;
    consumerSafe: boolean;
    status: MepaSubmissionWorkspaceStatus;
    access: MepaSubmissionWorkspaceAccess;
    decisionGate: MepaSubmissionWorkspaceDecisionGate;
    counts: {
        total: number;
        mandatory: number;
        done: number;
        open: number;
        inProgress: number;
        toVerify: number;
        blocked: number;
        notApplicable: number;
    };
    items: MepaSubmissionWorkspaceItem[];
    reasonCodes: string[];
    projectionFingerprint: string;
    projectedAt: string;
}

// ——————————————————————————————————————————————————————————
// Product matching and product RAG contracts
// ——————————————————————————————————————————————————————————

/**
 * Catalog candidate proposed by the product matching layer.
 *
 * It can represent Focelda-coded products, supplier uncoded records or Icecat
 * candidates. UI code must use ranking/warning fields for display only; final
 * accept/reject governance remains explicit through validation actions.
 */
export interface MepaAiProductCandidate {
    source: "products" | "icecats";
    productId: string;
    title: string;
    brand?: string | null;
    manufacturerCode?: string | null;
    ean?: string | null;
    buyerCode?: string | null;
    sourcePriority: "FOCELDA_CODED" | "SUPPLIER_UNCODED" | "ICECAT" | "UNKNOWN";
    scores: {
        lexical: number;
        semantic?: number;
        attribute?: number;
        code?: number;
        business: number;
        businessPriorityScore?: number;
        catalogSourceScore?: number;
        buyerMappingScore?: number;
        icecatCommercialRiskScore?: number;
        commercialReadinessScore?: number;
        final: number;
    };
    rationale: string;
    matchReasons?: string[];
    verificationNotes?: string[];
    recommendationType?: "BEST_MATCH" | "SUBSTITUTE" | "CANDIDATE";
    confidence?: "HIGH" | "MEDIUM" | "LOW";
    quotationUsability?: {
        status: "USABLE" | "USABLE_WITH_REVIEW" | "NOT_RECOMMENDED";
        reasons: string[];
    };
    mepaSemanticCompatibilityGuardrail?: {
        policy?: string;
        blocked?: boolean;
        decision?: {
            decision?: "COMPATIBLE" | "NEEDS_REVIEW" | "INCOMPATIBLE";
            confidence?: number;
            requiredEntityClass?: string | null;
            candidateEntityClass?: string | null;
            reasonCodes?: string[];
            violatedAttributes?: string[];
            missingAttributes?: string[];
        };
    };
    mepaCatalogMatchDecision?: {
        policy?: "MEPA_CATALOG_MATCH_DECISION_V2" | string;
        status?: "CONFIRMED" | "REVIEW_REQUIRED" | "REJECTED";
        positiveIdentityConfirmed?: boolean;
        semanticDecision?: "COMPATIBLE" | "NEEDS_REVIEW" | "INCOMPATIBLE" | null;
        semanticConfidence?: number | null;
        requiredEntityClass?: string | null;
        candidateEntityClass?: string | null;
        groundingRole?: string | null;
        groundingRecommendable?: boolean;
        finalScore?: number;
        technicalCompliance?: "SUPPORTED" | "PARTIAL" | "NOT_DEMONSTRATED" | "INCOMPATIBLE";
        reasonCodes?: string[];
    };
    warnings: string[];
}

/** Search hit returned by tender-document RAG. */
export interface MepaDocumentChunkSearchResult {
    sourceType: "DOCUMENT_RAG";
    documentId?: string;
    chunkId?: string;
    page?: number;
    sectionTitle?: string;
    score: number;
    text: string;
    documentTitle?: string | null;
    documentType?: string | null;
    retrievalProvider?: MepaRetrievalProvider;
}

/** Detail payload used by the evidence modal to explain where an AI claim came from. */
export interface MepaEvidenceDetail {
    tenderId: string;
    evidence: {
        documentId?: string | null;
        documentTitle?: string | null;
        documentType?: string | null;
        chunkId?: string | null;
        chunkIndex?: number | null;
        page?: number | null;
        sectionTitle?: string | null;
        text: string;
        excerpt?: string | null;
        source?: Record<string, any>;
        quality?: { level?: string; hasPage?: boolean; hasSection?: boolean; hasText?: boolean };
        indexedAt?: string | null;
        updatedAt?: string | null;
    };
}

/** Diagnostics and chunks returned by a document RAG query. */
export interface MepaRagResponseData {
    chunks: MepaDocumentChunkSearchResult[];
    retrievalProvider: MepaRetrievalProvider;
    fallbackUsed: boolean;
    vespaEnabled: boolean;
    elapsedMs: number;
    retrievalMode?: "LEXICAL" | "HYBRID_VECTOR" | "DOCUMENT_BLOCKS";
    vespaQueryStrategy?: MepaVespaQueryStrategy;
    documentProvider?: string | null;
    retrievalPath?: MepaDocumentRetrievalPath | null;
    retrievalQualityTier?: MepaRetrievalQualityTier;
    rescueUsed?: boolean;
    rescueRatio?: number;
    primaryQuerySucceeded?: boolean;
    primaryQuerySuccessRate?: number;
    retrievalExecuted?: boolean;
    fallbackReason?: "VESPA_ERROR" | "VESPA_NO_HITS" | null;
    embeddingError?: string | null;
    vespaHitsBeforeScope?: number | null;
    vespaScopedHits?: number | null;
    vespaSelfHealAttempted?: boolean;
    vespaSelfHealFed?: number;
    vespaSelfHealFailed?: number;
    vespaSelfHealEmbeddingFailed?: number;
    vespaSelfHealError?: string | null;
    embeddingsEnabled?: boolean;
    vectorSearchEnabled?: boolean;
}

/** Overall status for a batch catalog-matching run. */
export type MepaProductMatchingBatchStatus =
    | "COMPLETED"
    | "COMPLETED_WITH_WARNINGS"
    | "PARTIAL"
    | "FAILED";
export type MepaProductMatchingItemStatus = "MATCHED" | "PARTIAL_MATCH" | "NO_CANDIDATES" | "SKIPPED" | "SKIPPED_NOT_CATALOG_MATCHABLE" | "FAILED";

/** Batch result produced by the product catalog matching orchestrator. */
export interface MepaProductMatchingBatchResult {
    tenderId: string;
    status: MepaProductMatchingBatchStatus;
    correlationId: string;
    generatedAt: string;
    policy: "MEPA_PRODUCT_MATCHING_ORCHESTRATOR_V1";
    queryLayer: "VESPA_PRODUCT_CATALOG_FIRST";
    includeIcecat: boolean;
    validationStatuses: Array<"VALIDATED" | "CORRECTED" | "PENDING_REVIEW">;
    onlyWithEvidence: boolean;
    minFinalScore: number;
    summary: {
        eligibleItems: number;
        processedItems: number;
        matchedItems: number;
        partialMatchItems?: number;
        noCandidateItems: number;
        skippedItems: number;
        failedItems: number;
        vespaHits: number;
        mongoFallbackHits: number;
        averageElapsedMs: number;
    };
    results: Array<{
        itemId: string;
        status: MepaProductMatchingItemStatus;
        queryText: string;
        runId?: string | null;
        candidates: MepaAiProductCandidate[];
        topCandidate?: MepaAiProductCandidate | null;
        retrievalProvider?: MepaRetrievalProvider;
        fallbackUsed?: boolean;
        fallbackReason?: "VESPA_ERROR" | "VESPA_NO_HITS" | null;
        searchMode?: "LEXICAL" | "HYBRID_VECTOR";
        elapsedMs?: number;
        warnings: string[];
        error?: { code: string; message: string } | null;
    }>;
}

/** End-to-end result of the product requirements + catalog matching agent pipeline. */
export interface MepaProductAgentsPipelineResult {
    status: "COMPLETED" | "COMPLETED_WITH_WARNINGS" | "FAILED";
    tenderId: string;
    analysisJobId: string;
    agentRunId: string;
    extractedItems: number;
    productCatalogMatchingSummary: {
        totalItems: number;
        matched: number;
        partial: number;
        noMatch: number;
        failed: number;
        vespaHits: number;
        fallbackHits: number;
        recommendedProducts: number;
        itemsWithSubstitutes: number;
        reviewRequired: number;
        averageElapsedMs: number;
        recommendationCoverageRatio: number;
        coverageRatio: number;
        policy: string;
    };
    productMatchingBatch: MepaProductMatchingBatchResult;
    productCatalogMatches: Array<{
        itemId: string;
        status: "MATCHED" | "PARTIAL_MATCH" | "NO_MATCH" | "FAILED";
        queryText: string;
        bestMatches: MepaAiProductCandidate[];
        substitutes: MepaAiProductCandidate[];
        retrievalProvider?: MepaRetrievalProvider | null;
        retrievalMeta?: Record<string, any>;
        warnings: string[];
        elapsedMs: number;
    }>;
}

/** Response for an on-demand product catalog search from the manual drawer. */
export interface MepaProductSearchResponseData {
    candidates: MepaAiProductCandidate[];
    retrievalProvider: MepaRetrievalProvider;
    fallbackUsed: boolean;
    fallbackReason?: "VESPA_ERROR" | "VESPA_NO_HITS" | null;
    vespaEnabled: boolean;
    elapsedMs: number;
    searchMode: "LEXICAL" | "HYBRID_VECTOR";
    embeddingsEnabled: boolean;
    vectorSearchEnabled: boolean;
    includeIcecat: boolean;
    queryTokens: string[];
    rankingPolicy?: "PRODUCT_BUSINESS_RANKING_V1";
}

/** Operational stats for the product search layer and its Vespa/Mongo coverage. */
export interface MepaProductSearchStats {
    vespa: {
        enabled: boolean;
        ok: boolean;
        endpoint: string;
        productCatalogTotalCount: number | null;
        productCatalogProductsCount: number | null;
        productCatalogIcecatsCount: number | null;
    };
    mongo: {
        productsEstimatedCount: number | null;
        icecatsEstimatedCount: number | null;
        productsDbName: string;
        icecatDbName: string;
    };
    embeddings?: {
        enabled: boolean;
        vectorSearchEnabled: boolean;
        provider: "OPENAI" | "LOCAL_HTTP" | "OLLAMA" | "DISABLED";
        model: string;
        dimensions: number;
    };
    config: {
        productSchema: string;
        ingestLimit: number;
        fallbackToMongo: boolean;
        icecatGovernance?: {
            requireFilter: boolean;
            maxUnfilteredItems: number;
            defaultCategories: string[];
            defaultBrands: string[];
        };
        ranking?: {
            policy: "PRODUCT_BUSINESS_RANKING_V1";
            semanticWeight: number;
            lexicalWeight: number;
            attributeWeight: number;
            codeWeight: number;
            businessWeight: number;
        };
    };
}

/** Operational stats for tender document RAG indexing. */
export interface MepaRagStats {
    tenderId: string;
    // Legacy chunk fields retained for older service-ai responses.
    mongoChunks?: number;
    vespaSyncedChunks?: number;
    vespaFailedChunks?: number;
    vespaPendingChunks?: number;
    lastMongoChunkAt?: string | null;
    // Canonical document_blocks fields returned by the current RAG v3 endpoint.
    mongoBlocks?: number;
    mongoPages?: number;
    mongoDocuments: number;
    blockLevels?: { metadata?: number; parent?: number; child?: number };
    quality?: { lowConfidenceOcrBlocks?: number };
    vespaEnabled: boolean;
    vespaOk: boolean;
    vespaSchema?: string | null;
    vespaTotalCount: number | null;
    vespaSyncedBlocks?: number;
    vespaFailedBlocks?: number;
    vespaPendingBlocks?: number;
    fallbackToMongo: boolean;
    schemas: {
        tenderDocumentChunk?: string;
        canonicalDocumentBlock?: string;
    };
    embeddings?: {
        enabled: boolean;
        vectorSearchEnabled: boolean;
        provider: "OPENAI" | "LOCAL_HTTP" | "OLLAMA" | "DISABLED";
        model: string;
        dimensions: number;
    };
    lastMongoBlockAt?: string | null;
    vespaDetails?: unknown;
}

// ——————————————————————————————————————————————————————————
// Tender chat contracts
// ——————————————————————————————————————————————————————————

export type MepaTenderChatMode = "DOCUMENTS" | "DOSSIER" | "VALIDATED_DATA" | "FULL_CONTEXT";

export type MepaTenderChatSourceKey =
    | "TENDER_FACTS"
    | "DOCUMENTS"
    | "ANALYSIS_JOB"
    | "DOSSIER"
    | "PRODUCTS"
    | "PRODUCT_MATCHES"
    | "ADMIN_DOSSIER"
    | "TENDER_DECISION"
    | "HUMAN_VALIDATIONS"
    | "COMPANY_PROFILE"
    | "CHAT_MEMORY";

export type MepaTenderChatSourcePlan = Record<MepaTenderChatSourceKey, boolean> & { mode: MepaTenderChatMode };

export interface MepaTenderChatWorkspaceSnapshotSource {
    included: boolean;
    available: boolean;
    sourceId?: string | null;
    version?: string | number | null;
    updatedAt?: string | null;
    alignedToAnalysisJob?: boolean | null;
    count?: number | null;
}

export interface MepaTenderChatWorkspaceSnapshot {
    snapshotVersion: string;
    snapshotId: string;
    tenderId: string;
    mode: MepaTenderChatMode;
    generatedAt: string;
    documentSetRevision: number | null;
    documentsDirty: boolean;
    tenderStatus: string | null;
    analysisJobId: string | null;
    analysisStatus: string | null;
    pipelineVersion: string | null;
    dossierId: string | null;
    dossierVersion: number | null;
    adminDossierId: string | null;
    companyProfileId: string | null;
    companyProfileVersion: number | null;
    validationRevision: string | null;
    consistency: "CONSISTENT" | "PARTIAL" | "STALE";
    consistencyIssues: string[];
    sources: Record<MepaTenderChatSourceKey, MepaTenderChatWorkspaceSnapshotSource>;
}

/** Intent classification assigned to a chat question over tender documents. */
export type MepaTenderChatIntent =
    | "SUMMARY"
    | "REQUIREMENTS"
    | "CERTIFICATIONS"
    | "PRODUCTS"
    | "CRITICALITIES"
    | "DEADLINES"
    | "ADMINISTRATIVE"
    | "TECHNICAL"
    | "GO_NO_GO"
    | "BUYER_BRIEF"
    | "QUOTE_PREPARATION"
    | "GENERIC_DOCUMENT_QUESTION";


export type MepaChatFollowUpResolutionStatus = "NOT_REQUIRED" | "RESOLVED" | "UNRESOLVED" | "STALE_CONTEXT";
export type MepaChatFollowUpResolutionMode = "NOT_REQUIRED" | "DETERMINISTIC" | "MODEL" | "FALLBACK";

export interface MepaChatFollowUpResolution {
    version: string;
    originalQuestion: string;
    standaloneQuestion: string;
    status: MepaChatFollowUpResolutionStatus;
    mode: MepaChatFollowUpResolutionMode;
    confidence: number;
    usedOpenAI: boolean;
    model?: string | null;
    referencedCorrelationId?: string | null;
    referencedSnapshotId?: string | null;
    reasonCodes: string[];
    limitations: string[];
}

export interface MepaStructuredConversationMemory {
    version: string;
    tenderId: string;
    threadId: string;
    status: "EMPTY" | "CURRENT" | "STALE";
    workspaceBinding?: {
        snapshotId: string;
        snapshotVersion: string;
        documentSetRevision?: number | null;
        analysisJobId?: string | null;
        dossierVersion?: number | null;
        companyProfileVersion?: number | null;
        boundAt: string;
    } | null;
    activeReference?: {
        correlationId: string;
        originalQuestion: string;
        standaloneQuestion: string;
        intent: MepaTenderChatIntent;
        topic: string;
        snapshotId: string;
        sourceKeys: string[];
        evidenceRefCount: number;
        confidence: number;
        retrievalQualityTier?: string | null;
        createdAt: string;
    } | null;
    invalidationReasonCodes: string[];
    recentTurns: Array<Record<string, any>>;
    userTopics: Array<Record<string, any>>;
    updatedAt: string;
}

export type MepaChatEvidenceSourceType =
    | "DOCUMENT_BLOCK"
    | "TENDER_FACTS"
    | "ANALYSIS_JOB"
    | "DOSSIER"
    | "EXTRACTED_ITEMS"
    | "PRODUCT_MATCH_RUNS"
    | "ADMIN_DOSSIER"
    | "TENDER_DECISION"
    | "HUMAN_VALIDATION"
    | "COMPANY_PROFILE_BLOCK";

export type MepaChatClaimType = "FACT" | "INFERENCE" | "RECOMMENDATION" | "LIMITATION";
export type MepaChatClaimSupport = "DIRECT" | "STRUCTURED" | "DERIVED" | "NONE";
export type MepaChatClaimStatus = "SUPPORTED" | "PARTIALLY_SUPPORTED" | "UNSUPPORTED";
export type MepaChatClaimRelevance = "DIRECT" | "SUPPORTING" | "IRRELEVANT";
export type MepaChatClaimAnswerRole = "DIRECT_ANSWER" | "SUPPORTING_CONTEXT" | "ACTION" | "LIMITATION";
export type MepaChatClaimAnswerBucket = "NONE" | "COVERED" | "MISSING" | "VERIFY";
export type MepaChatEvidenceRelation = "DIRECTLY_ENTAILS" | "SUPPORTS_INFERENCE" | "CONTRADICTS";
export type MepaChatEntailmentStatus = "DIRECTLY_ENTAILED" | "PARTIALLY_ENTAILED" | "NOT_ENTAILED" | "CONTRADICTED";
export type MepaChatAnswerType = "DIRECT" | "LIST" | "COMPARISON" | "NO_ANSWER" | "PROCEDURE";

export type MepaChatQuestionScope =
    | "TENDER_ONLY"
    | "COMPANY_ONLY"
    | "TENDER_COMPANY_COMPARISON"
    | "WORKSPACE_STATUS"
    | "PRODUCT_ANALYSIS"
    | "ADMINISTRATIVE_ANALYSIS"
    | "FULL_WORKSPACE_SYNTHESIS";

export type MepaChatAnswerShape =
    | "DIRECT"
    | "EXHAUSTIVE_LIST"
    | "COMPARISON"
    | "PROCEDURE"
    | "SUMMARY";

export type MepaChatCoverageExpectation = "POINT" | "COMPLETE" | "COMPARATIVE" | "SEQUENTIAL";

export type MepaChatFacetKey =
    | "CERTIFICATIONS"
    | "CONFORMITY_REQUIREMENTS"
    | "ADMINISTRATIVE_REQUIREMENTS"
    | "TECHNICAL_REQUIREMENTS"
    | "GENERAL_REQUIREMENTS"
    | "DEADLINES"
    | "PRODUCTS_SERVICES"
    | "PRODUCT_MATCHING"
    | "CRITICALITIES"
    | "DECISION_READINESS"
    | "COMPANY_CAPABILITIES"
    | "VALIDITY_AND_EXPIRY"
    | "DOCUMENTATION_EVIDENCE"
    | "WORKSPACE_STATUS"
    | "GENERAL_ANSWER";

export interface MepaChatQuestionFacet {
    key: MepaChatFacetKey;
    label: string;
    required: boolean;
    retrievalQuery: string;
    queryTerms: string[];
    allowedEvidenceTypes: MepaChatEvidenceSourceType[];
}

export interface MepaChatQuestionUnderstanding {
    version: string;
    question: string;
    intent: MepaTenderChatIntent;
    scope: MepaChatQuestionScope;
    answerShape: MepaChatAnswerShape;
    expectedCoverage: MepaChatCoverageExpectation;
    exhaustive: boolean;
    facets: MepaChatQuestionFacet[];
    allowedEvidenceTypes: MepaChatEvidenceSourceType[];
    useDocuments: boolean;
    useCompanyProfile: boolean;
    useStructuredWorkspace: boolean;
    maxRetrievalRounds: number;
    reasonCodes: string[];
}

export type MepaChatFacetCoverageStatus = "COVERED" | "PARTIAL" | "MISSING";

export interface MepaChatFacetCoverage {
    facetKey: MepaChatFacetKey;
    label: string;
    required: boolean;
    status: MepaChatFacetCoverageStatus;
    evidenceCount: number;
    directClaimCount: number;
    limitationClaimCount: number;
    evidenceIds: string[];
    claimIds: string[];
    reasonCodes: string[];
}

export interface MepaChatCoverageReport {
    version: string;
    expectedCoverage: MepaChatCoverageExpectation;
    totalRequiredFacets: number;
    coveredFacets: number;
    partialFacets: number;
    missingFacets: MepaChatFacetKey[];
    coverageRatio: number;
    answerComplete: boolean;
    falseCompletePrevented: boolean;
    retrievalRounds: number;
    recoveryQueries: string[];
    facets: MepaChatFacetCoverage[];
    reasonCodes: string[];
}

export interface MepaChatStructuredRetrievalSummary {
    version: string;
    candidates: number;
    allowedCandidates: number;
    selectedEvidenceIds: string[];
    sourceCounts: Record<string, number>;
    facetCoverage: Record<string, number>;
    reasonCodes: string[];
}

export interface MepaChatTypedEvidence {
    version: string;
    evidenceId: string;
    sourceType: MepaChatEvidenceSourceType;
    sourceId: string;
    sourceVersion?: string | number | null;
    snapshotId: string;
    title: string;
    excerpt: string;
    path?: string | null;
    documentId?: string | null;
    documentTitle?: string | null;
    chunkId?: string | null;
    page?: number | null;
    sectionTitle?: string | null;
    relevance?: number | null;
    metadata?: Record<string, any>;
}

export interface MepaChatValidatedEvidenceRef {
    evidenceId: string;
    quote: string;
    relation: MepaChatEvidenceRelation;
    verified: true;
}

export interface MepaChatValidatedClaim {
    claimId: string;
    text: string;
    facetKeys: MepaChatFacetKey[];
    claimType: MepaChatClaimType;
    answerRole: MepaChatClaimAnswerRole;
    answerBucket: MepaChatClaimAnswerBucket;
    relevance: MepaChatClaimRelevance;
    atomicSubject: string;
    atomicPredicate: string;
    atomicObject: string;
    evidenceIds: string[];
    evidenceRefs: MepaChatValidatedEvidenceRef[];
    support: MepaChatClaimSupport;
    status: MepaChatClaimStatus;
    entailment: MepaChatEntailmentStatus;
    confidence: number;
    reasonCodes: string[];
    answerReasonCodes: string[];
}

export interface MepaChatClaimValidationReport {
    version: string;
    totalClaims: number;
    displayedClaims: number;
    supportedClaims: number;
    partiallySupportedClaims: number;
    unsupportedClaims: number;
    omittedClaims: number;
    irrelevantClaims: number;
    notEntailedClaims: number;
    contradictedClaims: number;
    atomicityRejectedClaims: number;
    sourceScopeRejectedClaims: number;
    unknownEvidenceIds: string[];
    invalidEvidenceQuotes: Array<{ evidenceId: string; quote: string }>;
    usedEvidenceIds: string[];
    reasonCodes: string[];
    answerReasonCodes: string[];
}

export interface MepaChatAnswerSynthesis {
    version: string;
    requestedAnswerType: MepaChatAnswerType;
    renderedAnswerType: MepaChatAnswerType;
    directClaimIds: string[];
    supportingClaimIds: string[];
    actionClaimIds: string[];
    caveatClaimIds: string[];
    omittedClaimIds: string[];
    usedEvidenceIds: string[];
    reasonCodes: string[];
}

/** Citation/evidence pointer shown below chat answers and AI summaries. */
export interface MepaChatCitation {
    evidenceId?: string | null;
    sourceType?: MepaChatEvidenceSourceType | string | null;
    sourceId?: string | null;
    sourceVersion?: string | number | null;
    snapshotId?: string | null;
    title?: string | null;
    documentId?: string | null;
    documentTitle?: string | null;
    chunkId?: string | null;
    page?: number | null;
    sectionTitle?: string | null;
    excerpt?: string | null;
    relevance?: number | null;
}

/** Suggested next action emitted by the chat assistant. */
export interface MepaChatSuggestedAction {
    type: string;
    label: string;
    requiresConfirmation?: boolean;
}

/** Persisted or transient chat message in the MEPA tender thread. */
export interface MepaChatMessage {
    _id?: string;
    tenderId?: string;
    threadId?: string;
    turnId?: string | null;
    clientTurnId?: string | null;
    role: "user" | "assistant" | "system";
    content: string;
    evidenceRefs?: MepaChatCitation[];
    typedEvidence?: MepaChatTypedEvidence[];
    claims?: MepaChatValidatedClaim[];
    claimValidation?: MepaChatClaimValidationReport;
    answerType?: MepaChatAnswerType | null;
    answerSynthesis?: MepaChatAnswerSynthesis;
    answerPolicyTrace?: Record<string, any>;
    qualityPolicyTrace?: Record<string, any>;
    questionUnderstanding?: MepaChatQuestionUnderstanding;
    coverageReport?: MepaChatCoverageReport;
    structuredRetrieval?: MepaChatStructuredRetrievalSummary;
    retrievalProvider?: MepaRetrievalProvider | null;
    retrievalMeta?: Record<string, any>;
    conversationMeta?: Record<string, any>;
    messageStatus?: "PERSISTED" | "CANCELLED" | "FAILED";
    suggestedActions?: MepaChatSuggestedAction[];
    createdAt?: string;
}

export type MepaChatTurnStatus =
    | "RECEIVED"
    | "RESOLVING_CONTEXT"
    | "PLANNING"
    | "RETRIEVING"
    | "ANSWERING"
    | "VALIDATING"
    | "COMPLETED"
    | "VALIDATED" // TEST
    | "FAILED"
    | "CANCELLED";

export interface MepaChatTurn {
    turnId: string;
    tenderId: string;
    threadId: string;
    clientTurnId: string;
    status: MepaChatTurnStatus;
    request: {
        question: string;
        mode: MepaTenderChatMode;
        includeDossier: boolean;
        includeValidatedData: boolean;
    };
    attempt: number;
    correlationId: string;
    userMessageId?: string | null;
    assistantMessageId?: string | null;
    workspaceSnapshotId?: string | null;
    cancellationRequestedAt?: string | null;
    cancelledAt?: string | null;
    error?: { code?: string; message?: string; retryable?: boolean } | null;
    resultMeta?: Record<string, any>;
    metrics?: Record<string, any>;
    policyTrace?: Record<string, any>;
    createdAt?: string;
    updatedAt?: string;
    completedAt?: string | null;
}

export interface MepaChatTurnEnvelope {
    turn: MepaChatTurn;
    result: MepaTenderChatResponseData | null;
    created?: boolean;
    idempotentReplay?: boolean;
    runtime?: Record<string, any>;
}

export interface MepaChatTurnRealtimeEvent {
    type: string;
    payload: {
        turnId: string;
        clientTurnId?: string;
        tenderId?: string;
        threadId?: string;
        status?: MepaChatTurnStatus | "VALIDATED";
        delta?: string;
        sequence?: number;
        final?: boolean;
        error?: { code?: string; message?: string; retryable?: boolean } | null;
        [key: string]: any;
    };
    meta?: Record<string, any>;
}

/** Full response from the MEPA tender chat endpoint. */
export interface MepaTenderChatResponseData {
    threadId: string;
    structuredMemory?: MepaStructuredConversationMemory;
    originalQuestion?: string;
    standaloneQuestion?: string;
    followUpResolution?: MepaChatFollowUpResolution;
    conversationPolicyTrace?: Record<string, any>;
    evidencePolicyTrace?: Record<string, any>;
    answerPolicyTrace?: Record<string, any>;
    qualityPolicyTrace?: Record<string, any>;
    questionUnderstanding?: MepaChatQuestionUnderstanding;
    coverageReport?: MepaChatCoverageReport;
    structuredRetrieval?: MepaChatStructuredRetrievalSummary;
    answerType: MepaChatAnswerType;
    answerSynthesis: MepaChatAnswerSynthesis;
    claims: MepaChatValidatedClaim[];
    typedEvidence: MepaChatTypedEvidence[];
    claimValidation: MepaChatClaimValidationReport;
    userMessage?: MepaChatMessage | null;
    message: MepaChatMessage;
    answer: string;
    intent: MepaTenderChatIntent;
    confidence: number;
    citations: MepaChatCitation[];
    evidenceRefs: MepaChatCitation[];
    suggestedActions: MepaChatSuggestedAction[];
    limitations: string[];
    chunks: MepaDocumentChunkSearchResult[];
    retrievalProvider: MepaRetrievalProvider;
    fallbackUsed: boolean;
    vespaEnabled: boolean;
    elapsedMs: number;
    retrievalMode?: "LEXICAL" | "HYBRID_VECTOR" | "DOCUMENT_BLOCKS";
    vespaQueryStrategy?: MepaVespaQueryStrategy;
    documentProvider?: string | null;
    retrievalPath?: MepaDocumentRetrievalPath | null;
    retrievalQualityTier?: MepaRetrievalQualityTier;
    rescueUsed?: boolean;
    rescueRatio?: number;
    primaryQuerySucceeded?: boolean;
    primaryQuerySuccessRate?: number;
    retrievalExecuted?: boolean;
    mode?: MepaTenderChatMode;
    sourcePlan?: MepaTenderChatSourcePlan;
    workspaceSnapshot?: MepaTenderChatWorkspaceSnapshot;
    policyTrace?: Record<string, any>;
    fallbackReason?: "VESPA_ERROR" | "VESPA_NO_HITS" | "MONGO_FALLBACK_SELECTED" | null;
    embeddingError?: string | null;
    vespaHitsBeforeScope?: number | null;
    vespaScopedHits?: number | null;
    vespaSelfHealAttempted?: boolean;
    vespaSelfHealFed?: number;
    vespaSelfHealFailed?: number;
    vespaSelfHealEmbeddingFailed?: number;
    vespaSelfHealError?: string | null;
    embeddingsEnabled?: boolean;
    vectorSearchEnabled?: boolean;
    embeddingProvider?: string | null;
    embeddingModel?: string | null;
    embeddingDimensions?: number | null;
    lexicalHits?: number;
    vectorHits?: number;
    hybridHits?: number;
    rerankedHits?: number;
    answerGenerationRounds?: number;
    answerRepairFacetKeys?: MepaChatFacetKey[];
    answerRepairImprovedCoverage?: boolean;
    usedOpenAI?: boolean;
    model?: string;
}

// ——————————————————————————————————————————————————————————
// Product index control-plane contracts
// ——————————————————————————————————————————————————————————

/** Product index source selectable in product RAG bootstrap/jobs. */
export type MepaProductIndexSource = "products" | "icecats" | "both";
export type MepaProductIndexJobStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";

/** Persisted product indexing job used by the observability/control-plane UI. */
export interface MepaProductIndexJob {
    _id: string;
    source: MepaProductIndexSource;
    status: MepaProductIndexJobStatus;
    progress: number;
    requestedBy?: string | null;
    correlationId: string;
    input: {
        batchSize: number;
        maxItems: number;
        includeEmbeddings: boolean;
        embeddingDimensions: number;
        productDbName: string;
        icecatDbName: string;
        vespaSchema: string;
        filters?: {
            categories?: string[];
            brands?: string[];
            textQuery?: string | null;
            sourcePriorities?: string[];
            allowUnfilteredIcecat?: boolean;
        };
        governance?: {
            requireIcecatFilter: boolean;
            icecatMaxUnfilteredItems: number;
            policy: string;
        };
    };
    cursors: { products?: string | null; icecats?: string | null };
    counters: {
        attempted: number;
        fed: number;
        failed: number;
        productsFed: number;
        icecatsFed: number;
    };
    exhausted: { products: boolean; icecats: boolean };
    error?: { code: string; message: string; details?: unknown } | null;
    createdAt?: string;
    updatedAt?: string;
    startedAt?: string | null;
    completedAt?: string | null;
}

/** Small control-plane overview for product indexing queue and latest jobs. */
export interface MepaProductIndexOverview {
    vespaEnabled: boolean;
    embeddingsEnabled: boolean;
    defaults: { batchSize: number; maxItems: number; includeEmbeddings: boolean };
    icecatGovernance?: {
        requireFilter: boolean;
        maxUnfilteredItems: number;
        defaultCategories: string[];
        defaultBrands: string[];
    };
    counters: { running: number; queued: number; failed: number };
    latestJobs: MepaProductIndexJob[];
}

export type MepaProductIndexBootstrapMode =
    | "PRODUCTS_FIRST"
    | "FOCELDA_ONLY"
    | "SUPPLIERS_ONLY"
    | "GOVERNED_ICECAT"
    | "PRODUCTS_AND_GOVERNED_ICECAT";

/** Product RAG control-plane snapshot rendered in Observability. */
export interface MepaProductRagControlPlane {
    architecture: string;
    policy: string;
    overview: MepaProductIndexOverview;
    stats: MepaProductSearchStats;
    coverage: {
        productCoverage: number | null;
        icecatCoverage: number | null;
        vespaProducts: number;
        mongoProducts: number;
        vespaIcecats: number;
        mongoIcecats: number;
    };
    recommendedActions: string[];
}

/** Response returned when product indexing bootstrap jobs are created. */
export interface MepaProductIndexBootstrapResult {
    mode: MepaProductIndexBootstrapMode;
    policy: string;
    jobs: MepaProductIndexJob[];
    runResults: MepaProductIndexRunResult[];
    warnings: string[];
    nextRecommendedActions: string[];
}

/** Result of running the next queued product indexing jobs. */
export interface MepaProductIndexRunNextResult {
    correlationId: string;
    processedJobs: number;
    elapsedMs: number;
    results: Array<MepaProductIndexRunResult | Record<string, any>>;
}

/** Per-job execution summary for product indexing workers. */
export interface MepaProductIndexRunResult {
    jobId: string;
    status: MepaProductIndexJobStatus;
    source: MepaProductIndexSource;
    attempted: number;
    fed: number;
    failed: number;
    productsFed: number;
    icecatsFed: number;
    lastProductCursor?: string | null;
    lastIcecatCursor?: string | null;
    elapsedMs: number;
    exhausted: { products: boolean; icecats: boolean };
    errors: string[];
}

// ——————————————————————————————————————————————————————————
// Agent orchestrator and dossier contracts
// ——————————————————————————————————————————————————————————

/** Agent roles participating in the MEPA analysis orchestrator. */
export type MepaAgentRole =
    | "DOCUMENT_EXTRACTION_AGENT"
    | "DOCUMENT_CHUNKING_AGENT"
    | "RAG_INDEXING_AGENT"
    | "FORM_PREFILL_AGENT"
    | "TENDER_METADATA_FIELD_RETRIEVAL"
    | "FORM_PREFILL_METADATA_RESOLVER"
    | "TENDER_OVERVIEW_AGENT"
    | "REQUIREMENTS_AGENT"
    | "PRODUCT_REQUIREMENTS_AGENT"
    | "PRODUCT_CATALOG_MATCHING_AGENT"
    | "CRITICALITY_AGENT"
    | "ACTION_PLANNER_AGENT"
    | "QUALITY_REVIEW_AGENT";

export type MepaAgentStepStatus =
    | "PENDING"
    | "RUNNING"
    | "COMPLETED"
    | "COMPLETED_WITH_WARNINGS"
    | "FAILED";
export type MepaAgentRunStatus =
    | "QUEUED"
    | "RUNNING"
    | "COMPLETED"
    | "COMPLETED_WITH_WARNINGS"
    | "FAILED"
    | "CANCELLED";

/** Single agent step trace used for observability and debugging. */
export interface MepaAgentStepTrace {
    role: MepaAgentRole;
    status: MepaAgentStepStatus;
    startedAt?: string;
    completedAt?: string;
    input?: Record<string, unknown>;
    output?: Record<string, unknown>;
    error?: { code: string; message: string; details?: unknown } | null;
}

/** Full orchestrator run trace for a tender analysis. */
export interface MepaAgentRunTrace {
    _id: string;
    tenderId: string;
    analysisJobId: string;
    status: MepaAgentRunStatus;
    orchestrator: "MEPA_AGENT_ORCHESTRATOR_V1";
    pipelineVersion: string;
    steps: MepaAgentStepTrace[];
    outputs?: Record<string, unknown>;
    metrics?: Record<string, unknown>;
    error?: { code: string; message: string; details?: unknown } | null;
    correlationId: string;
    createdAt?: string;
    updatedAt?: string;
    completedAt?: string | null;
}

/** Versioned D4 presentation data; source timezone remains explicitly unverified. */
export interface MepaTenderDeadlineV2 {
    contractVersion: 'mepa-deadline-v2';
    instantUtc: string;
    localDateTime: string;
    displayTimeZone: 'Europe/Rome';
    precision: 'MINUTE';
    sourceTimeZone: null;
    sourceTimeZoneStatus: 'NOT_ATTESTED';
    disposition: 'REVIEW_REQUIRED';
    origin: 'M32_REATTESTED';
    snapshotId: string;
    verifiedCitationCount: number;
}

/** AI-generated prefill proposal used by the new tender wizard before human confirmation. */
export interface MepaTenderPrefill {
    /** Optional: older service-ai builds did not expose the publication status. */
    status?: "FORM_PREFILLED" | "FORM_PREFILL_PARTIAL" | "FORM_PREFILL_INSUFFICIENT_EVIDENCE";
    lineage?: { reasonCodes?: string[]; snapshotId?: string | null; assessmentId?: string | null; [key: string]: unknown };
    validity?: { status: "CURRENT" | "STALE"; [key: string]: unknown };
    title: string | null;
    ente: string | null;
    cig: string | null;
    cup: string | null;
    rdo: string | null;
    isAccordoQuadro?: boolean;
    submissionChannel?: string | null;
    procedureNatureText?: string | null;
    domainAssessmentV1?: {
        frameworkAgreement: 'YES' | 'NO' | 'UNKNOWN';
        submissionChannel: 'SUPPORTED' | 'UNKNOWN';
        procedureNature: 'SUPPORTED' | 'UNKNOWN';
        needsHumanReview: true;
    };
    accordoQuadro?: string | null;
    deadlineAt: string | null;
    deadlineV2?: MepaTenderDeadlineV2;
    procedureType: string | null;
    lots: Array<{ lotCode?: string | null; title?: string | null; amount?: number | null }>;
    confidence: number;
    missingFields: string[];
    rationale: string;
    evidenceRefs: Array<{
        field?: string;
        verificationStatus?: "VERIFIED" | "REVIEW_REQUIRED" | "REJECTED" | string | null;
        sourceIntegrityStatus?: string | null;
        semanticSupportStatus?: string | null;
        reasonCodes?: string[];
        documentId?: string | null;
        chunkId?: string | null;
        page?: number | null;
        chunkIndex?: number | null;
        documentTitle?: string | null;
        documentType?: string | null;
        documentClassification?: string | null;
        retrievalProvider?: MepaRetrievalProvider | string | null;
        score?: number | null;
        value?: string | null;
    }>;
    model: string;
    usedOpenAI: boolean;
}

/** Draft tender created before the workspace is finalized. */
export interface MepaTenderDraft {
    _id: string;
    title?: string | null;
    ente?: string | null;
    cig?: string | null;
    cup?: string | null;
    rdo?: string | null;
    isAccordoQuadro?: boolean | null;
    accordoQuadro?: string | null;
    deadlineAt?: string | null;
    status: string;
    draftPrefill?: MepaTenderPrefill | null;
}

export type MepaDossierRequirementCategory =
    | "TECHNICAL"
    | "OPERATIONAL"
    | "ADMINISTRATIVE"
    | "CONTRACTUAL"
    | "CERTIFICATION";

export interface MepaDossierRequirementProjectionItem {
    id: string;
    category: MepaDossierRequirementCategory;
    governance: "CONFIRMED" | "REVIEW_REQUIRED";
    text: string;
    semanticKey?: string | null;
    domain?: string | null;
    source?: string | null;
    reasonCodes?: string[];
    evidenceRefs?: MepaChatCitation[];
}

export interface MepaDossierRequirementsProjection {
    version: string;
    policyVersion: string;
    inputFingerprint: string;
    lineage: Record<string, any>;
    summary: {
        total: number;
        confirmed: number;
        reviewRequired: number;
        technical: number;
        operational: number;
        administrative: number;
        contractual: number;
        certifications: number;
        certificationsReviewRequired?: number;
    };
    groups: Record<MepaDossierRequirementCategory, MepaDossierRequirementProjectionItem[]>;
    companyWarnings: string[];
    missingDocuments: Array<{ referenceLabel: string; relationType?: string | null; domains?: string[] }>;
    sourceCoverage?: Record<string, number>;
    reasonCodes?: string[];
}

/** Operational dossier report rendered in the Dossier AI tab. */
export interface MepaDossierOperationalReport {
    tenderId: string;
    title: string;
    generatedAt: string;
    tender: Record<string, any>;
    analysis: Record<string, any>;
    executiveSummary: string;
    technicalSummary?: string;
    executiveSynthesis?: Record<string, any> | null;
    overview: Record<string, any>;
    requirementsProjection?: MepaDossierRequirementsProjection | null;
    requirements: {
        certifications: Array<Record<string, any>>;
        operationalRequirements: string[];
        administrativeRequirements: string[];
        deliveryConstraints: string[];
        warrantyConstraints: string[];
        warnings: string[];
        evidenceRefs?: MepaChatCitation[];
    };
    sections: Array<Record<string, any>>;
    criticalities: Array<Record<string, any>>;
    actions: Array<Record<string, any>>;
    extractedItems: Array<Record<string, any>>;
    goNoGo: Record<string, any>;
    validationSummary: Record<string, number>;
    evidence: {
        documents: Array<Record<string, any>>;
        totalDocuments: number;
        totalChunks: number;
    };
    readiness: {
        canPrepareQuotation: boolean;
        blockers: string[];
        nextSuggestedStep: string;
    };
    markdown: string;
}
