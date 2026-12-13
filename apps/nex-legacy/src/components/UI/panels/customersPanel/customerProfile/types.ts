export type CustomerProfileStatus = "DA_PROFILARE" | "IN_CORSO" | "PROFILATO" | "DA_RIVEDERE";
export type CustomerProfileTriState = "YES" | "NO" | "NOT_ASKED" | null;
export type CustomerProfileInternalLifecycleAction = "CLOSE" | "MARK_FOR_REVIEW";
export type CustomerProfileInternalClosureRequirement =
    | "MACRO_SECTOR"
    | "MICRO_SECTOR"
    | "ADDITIONAL_MICRO_SECTOR"
    | "TARGET_CUSTOMER"
    | "SERVED_MARKET";

export type CustomerProfileInternalLifecycle = {
    canClose: boolean;
    canMarkForReview: boolean;
    missingRequirements: CustomerProfileInternalClosureRequirement[];
    reviewOverdue: boolean;
};

export type CustomerProfileLinkType = "SUBENTRO" | "GRUPPO" | null;
export type CustomerProfileCommercialPotential = "BASSO" | "MEDIO" | "ALTO" | "MOLTO_ALTO" | null;

export type CustomerProfileCompletion = {
    completedCount: number;
    applicableCount: number;
    percentage: number | null;
    rulesVersion: number;
    calculatedAt: string | Date | null;
};


export type CustomerProfileAccessProjection = {
    canRead: boolean;
    canWriteInternal: boolean;
    canWriteExternal: boolean;
    /** Absent on older Registry deployments. */
    canWriteExternalVisits?: boolean;
    canReadHistory: boolean;
    /** Extra closure assessment; absent on older Registry deployments. */
    canEvaluateInterviewRegistrationPotential?: boolean;
    canManageExternalAssignments: boolean;
    relations: {
        owner: boolean;
        externalAssignee: boolean;
    };
    overrides: {
        internalWriteAll: boolean;
        externalWriteAll: boolean;
    };
};

export type CustomerProfileCustomerRef = {
    id: string;
    code: string | null;
    ragioneSociale: string | null;
    canaleVendita: string | null;
};

export type CustomerProfileTaxonomyOption = {
    value: string;
    label: string;
};

export type CustomerProfileTaxonomyOptionInput = string | CustomerProfileTaxonomyOption;

export type CustomerProfileInternalContent = {
    identity: {
        macroSector: string | null;
        microSector: string | null;
        specializations: string[];
    };
    market: {
        targetCustomer: string[];
        servedMarket: string[];
    };
    products: {
        productLines: string[];
        foceldaFocusBrands: string[];
        otherFoceldaBrands: string[];
        nonFoceldaBrands: string[];
        certifications: string[];
        companyCertifications: string[];
        partnerships: string[];
    };
    businessUnits: {
        server: CustomerProfileTriState;
        audioVideo: CustomerProfileTriState;
        cybersecurity: CustomerProfileTriState;
    };
    size: {
        employeeCount: number | null;
        technicianCount: number | null;
    };
    links: {
        linkedCustomerIds: string[];
        linkType: CustomerProfileLinkType;
        /** Legacy V1 response compatibility during migration. */
        linkedCustomerId?: string | null;
    };
    assessment: {
        registrationPotential: CustomerProfileCommercialPotential;
        commercialPotential: CustomerProfileCommercialPotential;
        note: string | null;
    };
    source: string | null;
};


export type CustomerProfileLinkedCustomerRef = {
    id: string;
    code: string | null;
    ragioneSociale: string | null;
    canaleVendita: string | null;
    attivo: boolean | null;
};

export type CustomerProfileLinkedCustomerSearchResult = {
    customer: CustomerProfileCustomerRef;
    query: string;
    limit: number;
    items: CustomerProfileLinkedCustomerRef[];
};

export type CustomerProfileRegistrationPotentialEvaluation = {
    status: "CALCULATED" | "UNAVAILABLE";
    level: CustomerProfileCommercialPotential;
    rulesVersion: number;
    verification?: "CONFIRMED" | "REVIEW_RECOMMENDED" | null;
    calculatedAt: string;
    sourceUpdatedAt: string | null;
    reasons: string[];
    missingFields: string[];
    source: "CREDITSAFE_CACHE";
};

export type CustomerProfileRegistrationPotentialConfirmation = {
    level: Exclude<CustomerProfileCommercialPotential, null>;
    rulesVersion: number;
    sourceUpdatedAt: string;
};

export type CustomerProfilePartnershipVerification = {
    value: string;
    status: "PENDING" | "VERIFIED";
    verifiedAt: string | null;
    verifiedBy: string | null;
};

export type CustomerProfileInternalResponse = {
    /** Metadata server-owned. Legacy partnerships without a record are PENDING. */
    partnershipVerifications?: CustomerProfilePartnershipVerification[];
    registrationPotentialEvaluation?: CustomerProfileRegistrationPotentialEvaluation | null;
    registrationPotentialConfirmationStatus?: "PENDING_CONFIRMATION" | "CONFIRMED";
    registrationPotentialSnapshot?: {
        level: string;
        sourceUpdatedAt: string;
        confirmedBy?: string | null;
        confirmedAt?: string | null;
        rulesVersion?: number;
        calculatedAt?: string;
        reasons?: string[];
        verification?: "CONFIRMED" | "REVIEW_RECOMMENDED" | null;
    } | null;
    customer: CustomerProfileCustomerRef;
    profileType: "INTERNAL";
    status: CustomerProfileStatus;
    version: number;
    profile: CustomerProfileInternalContent | null;
    linkedCustomers: CustomerProfileLinkedCustomerRef[];
    completion: CustomerProfileCompletion;
    profiledAt: string | Date | null;
    profiledBy: string | null;
    nextReviewAt: string | Date | null;
    lifecycle: CustomerProfileInternalLifecycle;
    updatedAt: string | Date | null;
    updatedBy: string | null;
    access: CustomerProfileAccessProjection;
};

export type CustomerProfileInternalOptions = {
    profileType: "INTERNAL";
    taxonomyVersion: number;
    configured: boolean;
    missingTaxonomies: string[];
    unresolvedMicroSectorCodes: string[];
    customerChannel: string | null;
    dataSources?: Record<string, string>;
    values: {
        macroSectors: CustomerProfileTaxonomyOptionInput[];
        microSectors: CustomerProfileTaxonomyOptionInput[];
        microSectorsByChannel?: Record<string, CustomerProfileTaxonomyOptionInput[]>;
        specializations: CustomerProfileTaxonomyOptionInput[];
        targetCustomers: CustomerProfileTaxonomyOptionInput[];
        servedMarkets: CustomerProfileTaxonomyOptionInput[];
        productLines: CustomerProfileTaxonomyOptionInput[];
        foceldaFocusBrands: CustomerProfileTaxonomyOptionInput[];
        otherFoceldaBrands: CustomerProfileTaxonomyOptionInput[];
        /** Campo additivo: assente soltanto durante rolling deployment del Registry. */
        companyCertifications?: CustomerProfileTaxonomyOptionInput[];
        partnerships: CustomerProfileTaxonomyOptionInput[];
        sources: CustomerProfileTaxonomyOptionInput[];
        triState: Array<"YES" | "NO" | "NOT_ASKED">;
        linkTypes: Array<"SUBENTRO" | "GRUPPO">;
        /**
         * Contratto additivo introdotto con Registry 1.13.0.
         * Opzionale durante rolling deployment; la UI usa commercialPotential come fallback.
         */
        registrationPotential?: Array<"BASSO" | "MEDIO" | "ALTO" | "MOLTO_ALTO">;
        commercialPotential: Array<"BASSO" | "MEDIO" | "ALTO" | "MOLTO_ALTO">;
    };
};

export type CustomerProfileExternalContent = {
    general: {
        note: string | null;
    };
    visit: {
        visitedAt: string | Date | null;
        classification: string | null;
        outcome: string | null;
        contactName: string | null;
        contactRole: string | null;
        nextAction: string | null;
        nextActionAt: string | Date | null;
        note: string | null;
    };
};


export type CustomerProfileExternalVisitContent = {
    visitedAt: string | Date | null;
    classification: string | null;
    outcome: string | null;
    contactName: string | null;
    contactRole: string | null;
    nextAction: string | null;
    nextActionAt: string | Date | null;
    note: string | null;
};

export type CustomerProfileExternalVisit = CustomerProfileExternalVisitContent & {
    canEdit?: boolean;
    id: string;
    customerId: string;
    assignmentId: string | null;
    assigneeUserId: string | null;
    version: number;
    createdAt: string | Date | null;
    createdBy: string | null;
    updatedAt: string | Date | null;
    updatedBy: string | null;
};

export type CustomerProfileExternalVisitsResponse = {
    customer: CustomerProfileCustomerRef;
    items: CustomerProfileExternalVisit[];
    page: {
        limit: number;
        hasMore: boolean;
        nextCursor: string | null;
    };
};

export type CustomerProfileExternalOptions = {
    profileType: "EXTERNAL";
    taxonomyVersion: number;
    configured: boolean;
    missingTaxonomies: string[];
    values: {
        classifications: string[];
        outcomes: string[];
        nextActions: string[];
    };
    completionMinimum: string[];
};

export type CustomerProfileExternalAssignee = {
    userId: string | null;
    assignedAt: string | Date | null;
    assignedBy: string | null;
    snapshot: {
        username: string | null;
        nome: string | null;
        cognome: string | null;
        agentCodes: string[];
    };
};

export type CustomerProfileExternalAssignment = {
    id: string | null;
    customerId: string | null;
    profileType: "EXTERNAL";
    status: "ACTIVE" | "REVOKED" | null;
    version: number;
    authorizationFence: number;
    assignees: CustomerProfileExternalAssignee[];
    revokedAt: string | Date | null;
    revokedBy: string | null;
    createdAt: string | Date | null;
    createdBy: string | null;
    updatedAt: string | Date | null;
    updatedBy: string | null;
};

export type CustomerProfileExternalResponse = {
    customer: CustomerProfileCustomerRef;
    profileType: "EXTERNAL";
    status: CustomerProfileStatus;
    version: number;
    profile: CustomerProfileExternalContent | null;
    completion: CustomerProfileCompletion;
    profiledAt: string | Date | null;
    profiledBy: string | null;
    updatedAt: string | Date | null;
    updatedBy: string | null;
    assignment: CustomerProfileExternalAssignment | null;
    access: CustomerProfileAccessProjection;
};

export type CustomerProfileExternalCandidate = {
    id: string;
    username: string | null;
    nome: string | null;
    cognome: string | null;
    agentCodes: string[];
};

export type CustomerProfileCandidateSearchResult = {
    items: CustomerProfileExternalCandidate[];
    total: number;
};

export type CustomerProfileAssignmentResponse = {
    customer: CustomerProfileCustomerRef;
    assignment: CustomerProfileExternalAssignment | null;
};

export type CustomerProfileBatchAssignmentStatus =
    | "SUCCESS"
    | "UNCHANGED"
    | "FORBIDDEN"
    | "CONFLICT"
    | "INVALID"
    | "ERROR";

export type CustomerProfileBatchAssignmentItemResult = {
    customerCode: string;
    status: CustomerProfileBatchAssignmentStatus;
    assignment?: CustomerProfileExternalAssignment | null;
    error?: {
        code: string;
        message: string;
        details?: Record<string, unknown>;
    };
    idempotentReplay?: boolean;
};

export type CustomerProfileBatchAssignmentResponse = {
    requestId: string;
    assigneeUserIds: string[];
    total: number;
    counts: Record<CustomerProfileBatchAssignmentStatus, number>;
    items: CustomerProfileBatchAssignmentItemResult[];
};

export type CustomerProfileExternalAssignmentContext = {
    status: CustomerProfileExternalAssignment["status"];
    version: number;
    assignees: Array<Pick<CustomerProfileExternalAssignee, "userId" | "snapshot">>;
    updatedAt: string | Date | null;
};

export type CustomerProfileExternalAssignmentContextItem = {
    customerCode: string;
    available: boolean;
    assignment: CustomerProfileExternalAssignmentContext | null;
};

export type CustomerProfileExternalAssignmentContextResponse = {
    items: CustomerProfileExternalAssignmentContextItem[];
    meta: {
        requestedCount: number;
        availableCount: number;
        unavailableCount: number;
        maxBatchSize: number;
        calculatedAt: string | Date;
    };
};

export type CustomerProfileCategorySummary = {
    applicable: boolean;
    status: CustomerProfileStatus;
    version: number;
    completion: CustomerProfileCompletion;
    updatedAt: string | Date | null;
};

export type CustomerProfileInterviewSummaryStatus =
    | "NOT_STARTED"
    | "IN_PROGRESS"
    | "PAUSED"
    | "COMPLETED"
    | "CANCELLED";

export type CustomerProfileInterviewSummary = {
    interviewId: string | null;
    status: CustomerProfileInterviewSummaryStatus;
    version: number;
    progress: {
        templateQuestionCount: number;
        applicableQuestionCount: number;
        answeredCount: number;
        skippedCount: number;
        recordedCount: number;
        percentage: number;
    };
    lastActivityAt: string | Date | null;
    startedAt: string | Date | null;
    completedAt: string | Date | null;
};

export type CustomerProfileSummary = {
    customer?: Partial<CustomerProfileCustomerRef>;
    internal: CustomerProfileCategorySummary;
    external: CustomerProfileCategorySummary;
    overall: CustomerProfileCompletion & { status: CustomerProfileStatus };
    interview?: CustomerProfileInterviewSummary | null;
    assignment?: CustomerProfileExternalAssignment | null;
};

export type CustomerProfileSummaryBatchItem = {
    customerCode: string;
    available: boolean;
    summary: CustomerProfileSummary | null;
};

export type CustomerProfileSummariesResponse = {
    items: CustomerProfileSummaryBatchItem[];
    meta: {
        requestedCount: number;
        availableCount: number;
        unavailableCount: number;
        maxBatchSize: number;
        calculatedAt: string | Date;
    };
};


export type CustomerProfileHistoryKind = "INTERNAL" | "EXTERNAL" | "ASSIGNMENT";

export type CustomerProfileHistoryActor = {
    id: string | null;
    username: string | null;
    nome: string | null;
    cognome: string | null;
};

export type CustomerProfileHistoryChange = {
    path: string;
    before: unknown;
    after: unknown;
};

export type CustomerProfileHistoryItem = {
    id: string;
    operation: string;
    versionFrom: number;
    versionTo: number;
    actor: CustomerProfileHistoryActor;
    requestId: string | null;
    changes: CustomerProfileHistoryChange[];
    createdAt: string | Date | null;
};

/** Pagina di autori, indipendente dalle pagine delle rispettive revisioni. */
export type CustomerProfileHistoryAuthor = {
    key: string;
    actor: CustomerProfileHistoryActor;
    totalEvents: number;
    latestAt: string | Date | null;
};

export type CustomerProfileHistoryAuthorsResponse = {
    customer: CustomerProfileCustomerRef;
    profileType: "INTERNAL" | "EXTERNAL";
    eventKind?: string;
    offset: number;
    limit: number;
    totalAuthors: number;
    totalEvents: number;
    authors: CustomerProfileHistoryAuthor[];
};

export type CustomerProfileHistoryResponse = {
    customer: CustomerProfileCustomerRef;
    profileType: "INTERNAL" | "EXTERNAL";
    eventKind?: string;
    offset: number;
    limit: number;
    total: number;
    items: CustomerProfileHistoryItem[];
    /** Read-only labels for linked customers mentioned in the current history page. */
    linkedCustomerRefs?: CustomerProfileLinkedCustomerRef[];
};

export type CustomerProfileConflict = {
    code: string;
    expectedVersion?: number;
    currentVersion?: number;
    message?: string;
};
