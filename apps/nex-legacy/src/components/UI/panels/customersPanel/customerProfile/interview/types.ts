import type { CustomerProfileCustomerRef } from "../types";

export type CustomerProfileInterviewStatus =
    | "IN_PROGRESS"
    | "PAUSED"
    | "COMPLETED"
    | "CANCELLED";

export type CustomerProfileInterviewLifecycleAction =
    | "PAUSE"
    | "RESUME"
    | "COMPLETE"
    | "CANCEL";

export type CustomerProfileInterviewAnswerStatus = "ANSWERED" | "SKIPPED";

export type CustomerProfileInterviewFieldDisposition =
    | "CONFIRMED"
    | "CHANGED"
    | "CLASSIFIED"
    | "CAPTURED"
    | "NOT_ASKED";

export type CustomerProfileInterviewValueSource =
    | "CUSTOMER_MASTER"
    | "PROFILE_INTERNAL"
    | "AS400"
    | "CREDITSAFE"
    | "INTERVIEW"
    | "NONE";

export type CustomerProfileInterviewTargetDomain =
    | "CUSTOMER_MASTER_PROPOSAL"
    | "PROFILE_INTERNAL"
    | "INTERVIEW_ONLY"
    | "PROFILE_LIFECYCLE"
    | "SYSTEM";

export type CustomerProfileInterviewResponseKind =
    | "ACKNOWLEDGEMENT"
    | "TEXT"
    | "NUMBER"
    | "SINGLE_SELECT"
    | "MULTI_SELECT"
    | "TRI_STATE"
    | "CUSTOMER_LINK"
    | "STRUCTURED_CONTACT"
    | "COMPOSITE"
    | "SYSTEM";

export type CustomerProfileInterviewContact = { firstName?: string | null; lastName?: string | null; email?: string | null };
export type CustomerProfileInterviewDistributor = { supplierName: string; estimatedAnnualVolume: number | null; creditLimit: number | null; /** Descrizione del metodo di pagamento dal catalogo Fido; conserva anche valori storici. */ paymentTerms: string | null; /** Legacy: code stored by older interviews. */ paymentMethodCode?: string | null };
export type CustomerProfileInterviewValue = string | number | boolean | null | Array<string | number | boolean | null> | CustomerProfileInterviewContact[] | CustomerProfileInterviewDistributor[];

export type CustomerProfileInterviewTargetField = {
    fieldKey: string;
    domain: CustomerProfileInterviewTargetDomain;
    profilePath?: string | null;
    taxonomyKey?: string | null;
};

export type CustomerProfileInterviewSelectOption = {
    value: string;
    label: string;
    group?: string | null;
};

export type CustomerProfileInterviewTemplateEntry = {
    id: string;
    order: number;
    kind: "QUESTION" | "SYSTEM_STEP";
    prompt: string;
    guidance?: string | null;
    responseKind: CustomerProfileInterviewResponseKind;
    targetFields: CustomerProfileInterviewTargetField[];
    visibility?: { customerChannels?: string[] } | null;
    selectOptions?: CustomerProfileInterviewSelectOption[] | null;
};

export type CustomerProfileInterviewTemplatePhase = {
    id: string;
    index: number;
    title: string;
    ownerHint: string;
    note?: string | null;
    entries: CustomerProfileInterviewTemplateEntry[];
};

export type CustomerProfileInterviewTemplate = {
    key: string;
    version: number;
    title: string;
    phaseCount: number;
    questionCount: number;
    entryCount: number;
    completionPolicy: "OPERATOR_CONFIRMATION";
    phases: CustomerProfileInterviewTemplatePhase[];
};

export type CustomerProfileInterviewApplicability = {
    customerChannel: string | null;
    applicableQuestionIds: string[];
    inapplicableQuestionIds: string[];
    applicableQuestionCount: number;
};

export type CustomerProfileInterviewTemplateResponse = {
    customer: CustomerProfileCustomerRef;
    template: CustomerProfileInterviewTemplate;
    applicability: CustomerProfileInterviewApplicability;
    access: {
        canRead: boolean;
        canWrite: boolean;
        canEvaluateInterviewRegistrationPotential?: boolean;
    };
};

export type CustomerProfileInterviewFieldResponse = {
    fieldKey: string;
    currentValue: CustomerProfileInterviewValue;
    capturedValue: CustomerProfileInterviewValue;
    disposition: CustomerProfileInterviewFieldDisposition;
    valueSource: CustomerProfileInterviewValueSource;
};

export type CustomerProfileInterviewAnswer = {
    questionId: string;
    status: CustomerProfileInterviewAnswerStatus;
    rawResponse: string | null;
    note: string | null;
    fieldResponses: CustomerProfileInterviewFieldResponse[];
    answeredAt: string | Date | null;
    answeredBy: string | null;
    updatedAt: string | Date | null;
    updatedBy: string | null;
};

export type CustomerProfileInterviewProgress = {
    templateQuestionCount: number;
    applicableQuestionCount: number;
    answeredCount: number;
    skippedCount: number;
    recordedCount: number;
    percentage: number;
};

export type CustomerProfileInterview = {
    id: string;
    customer: CustomerProfileCustomerRef;
    templateKey: string;
    templateVersion: number;
    status: CustomerProfileInterviewStatus;
    version: number;
    baseProfileVersion: number;
    syncedProfileVersion?: number;
    currentTemplateVersion?: number;
    needsTemplateRevision?: boolean;
    latestProgress?: CustomerProfileInterviewProgress | null;
    pendingTemplateReviewQuestionIds?: string[];
    reviewRequiredQuestionIds?: string[];
    supersedesInterviewId?: string | null;
    currentPhase: number;
    currentQuestionId: string | null;
    progress: CustomerProfileInterviewProgress;
    answers: CustomerProfileInterviewAnswer[];
    specializationSummary?: {
        values: string[];
        entries: Array<{ value: string; sources: string[] }>;
        manualValues: string[];
        automaticallyAddedValues: string[];
        exceedsThreeRecommended: boolean;
    } | null;
    startedAt: string | Date | null;
    startedBy: string | null;
    pausedAt: string | Date | null;
    pausedBy: string | null;
    completedAt: string | Date | null;
    completedBy: string | null;
    cancelledAt: string | Date | null;
    cancelledBy: string | null;
    lastActivityAt: string | Date | null;
    createdAt: string | Date | null;
    updatedAt: string | Date | null;
    updatedBy: string | null;
    access: {
        canRead: boolean;
        canWrite: boolean;
        canEvaluateInterviewRegistrationPotential?: boolean;
    };
};

export type CustomerProfileInterviewResponse = {
    interview: CustomerProfileInterview | null;
};

export type CustomerProfileInterviewAnswerInput = {
    status: CustomerProfileInterviewAnswerStatus;
    rawResponse?: string | null;
    note?: string | null;
    fieldResponses?: CustomerProfileInterviewFieldResponse[];
};

export type CustomerProfileInterviewSourceAvailability = "AVAILABLE" | "MISSING";

export type CustomerProfileInterviewSourceField = {
    fieldKey: string;
    currentValue: CustomerProfileInterviewValue;
    displayValue: string | null;
    valueSource: CustomerProfileInterviewValueSource;
    sourcePath: string | null;
    availability: CustomerProfileInterviewSourceAvailability;
};

export type CustomerProfileInterviewAddressCandidate = {
    key: string;
    code: string | null;
    description: string | null;
    businessName: string | null;
    address: string | null;
    postalCode: string | null;
    city: string | null;
    province: string | null;
    phone: string | null;
    displayValue: string;
};

export type CustomerProfileInterviewSourceContext = {
    customerCode: string;
    customerChannel: string | null;
    fields: Record<string, CustomerProfileInterviewSourceField>;
    addressCandidates: CustomerProfileInterviewAddressCandidate[];
    builtAt: string;
};
