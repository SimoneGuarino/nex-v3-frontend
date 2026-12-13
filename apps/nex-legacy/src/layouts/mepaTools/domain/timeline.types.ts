import type { MepaOperationalDeadlineReadModel } from "./operationalDeadline.types";

export const MEPA_TIMELINE_PHASES = [
    "PUBLICATION",
    "CLARIFICATIONS",
    "OFFER",
    "EVALUATION",
    "AWARD",
    "CONTRACT",
    "EXECUTION",
    "SUPPORT",
    "PAYMENT",
    "OTHER",
] as const;
export type MepaTimelinePhase = (typeof MEPA_TIMELINE_PHASES)[number];

export const MEPA_TIMELINE_ORIGINS = [
    "OFFICIAL",
    "INTERNAL",
    "DERIVED",
    "REVIEW_REQUIRED",
] as const;
export type MepaTimelineOrigin = (typeof MEPA_TIMELINE_ORIGINS)[number];

export const MEPA_TIMELINE_SEMANTIC_STATUSES = [
    "CURRENT",
    "SUPERSEDED",
    "REVIEW_REQUIRED",
    "CONFLICTING",
    "MISSING_SOURCE",
    "PARTIAL_COVERAGE",
] as const;
export type MepaTimelineSemanticStatus = (typeof MEPA_TIMELINE_SEMANTIC_STATUSES)[number];

export const MEPA_TIMELINE_TEMPORAL_STATUSES = [
    "PAST",
    "TODAY",
    "UPCOMING",
    "OVERDUE",
    "UNSCHEDULED",
] as const;
export type MepaTimelineTemporalStatus = (typeof MEPA_TIMELINE_TEMPORAL_STATUSES)[number];

export type MepaTimelineDatePrecision =
    | "DATE_TIME"
    | "DATE"
    | "MONTH"
    | "DURATION"
    | "UNKNOWN";

export type MepaTimelineCriticality = "CRITICAL" | "IMPORTANT" | "INFORMATIONAL";

export type MepaTimelineTemporalItemKind =
    | "MILESTONE"
    | "INTERVAL"
    | "DEADLINE_WINDOW"
    | "SLA_WINDOW"
    | "RECURRING_WINDOW";

export type MepaTimelineTemporalVisualKind =
    | "POINT"
    | "BAR"
    | "RANGE"
    | "SLA_BAR"
    | "RECURRING_BAND";

export type MepaTimelineTemporalSchedulingStatus =
    | "CALENDARIZED"
    | "RELATIVE"
    | "WAITING_FOR_ANCHOR"
    | "WAITING_FOR_CALENDAR_POLICY"
    | "CONDITIONAL"
    | "REVIEW_REQUIRED";

export type MepaTimelineTemporalAnchorStatus =
    | "NOT_REQUIRED"
    | "RESOLVED"
    | "EXPECTED"
    | "UNRESOLVED";

export type MepaTimelineTemporalRelation = "FROM" | "AFTER" | "BEFORE";
export type MepaTimelineTemporalUnit = "MINUTE" | "HOUR" | "DAY" | "MONTH" | "YEAR";
export type MepaTimelineTemporalCalendar =
    | "ELAPSED"
    | "NATURAL_DAY"
    | "BUSINESS_DAY"
    | "CALENDAR_MONTH"
    | "CALENDAR_YEAR"
    | "UNSPECIFIED";
export type MepaTimelineTemporalQualifier = "EXACT" | "MAXIMUM" | "MINIMUM" | "UP_TO";

export type MepaTimelineTemporalDuration = {
    value: number;
    unit: MepaTimelineTemporalUnit;
    calendar: MepaTimelineTemporalCalendar;
    qualifier: MepaTimelineTemporalQualifier;
};

export type MepaTimelineTemporalSemantics = {
    ontologyVersion: string;
    anchorGraphVersion: string;
    calendarizationVersion: string;
    itemKind: MepaTimelineTemporalItemKind;
    visualKind: MepaTimelineTemporalVisualKind;
    schedulingStatus: MepaTimelineTemporalSchedulingStatus;
    duration: MepaTimelineTemporalDuration | null;
    anchor: {
        status: MepaTimelineTemporalAnchorStatus;
        anchorKey: string | null;
        relation: MepaTimelineTemporalRelation | null;
        expectedAnchorKeys: string[];
        source: "NOT_REQUIRED" | "EXPLICIT_EVIDENCE" | "POLICY_EXPECTED" | "UNRESOLVED";
        reasonCodes: string[];
    };
    applicability: {
        conditional: boolean;
        conditionKey: string | null;
    };
    renewal: {
        renewable: boolean;
        extensionValue: number | null;
        extensionUnit: MepaTimelineTemporalUnit | null;
    };
    reasonCodes: string[];
};

export type MepaTimelineCalendarizationStatus =
    | "NOT_REQUIRED"
    | "MATERIALIZED"
    | "WAITING_FOR_ANCHOR"
    | "WAITING_FOR_ANCHOR_PRECISION"
    | "WAITING_FOR_CALENDAR_POLICY"
    | "REVIEW_REQUIRED"
    | "UNSUPPORTED";

export type MepaTimelineCalendarization = {
    version: string;
    policyVersion: string;
    policyId: string;
    policyFingerprint: string;
    timezone: "Europe/Rome";
    status: MepaTimelineCalendarizationStatus;
    calendar: MepaTimelineTemporalCalendar | null;
    qualifier: MepaTimelineTemporalQualifier | null;
    relation: MepaTimelineTemporalRelation | null;
    durationValue: number | null;
    durationUnit: MepaTimelineTemporalUnit | null;
    anchorEventId: string | null;
    anchorSemanticKey: string | null;
    anchorStartsAt: string | null;
    anchorSource: "OBSERVED" | "DERIVED" | null;
    materializationDepth: number;
    dependencyEventIds: string[];
    producedAnchorKeys: string[];
    startsAt: string | null;
    endsAt: string | null;
    deadlineAt: string | null;
    earliestAt: string | null;
    latestAt: string | null;
    extensionEndsAt: string | null;
    precision: "DATE" | "DATE_TIME" | "NONE";
    traversedBusinessDays: number;
    skippedWeekendDates: string[];
    skippedHolidayDates: string[];
    calculationHash: string;
    reasonCodes: string[];
};

export type MepaTimelineCalendarPolicy = {
    version: string;
    registryVersion: string;
    policyId: string;
    timezone: "Europe/Rome";
    profile: "IT_NATIONAL" | "WEEKEND_ONLY" | "DISABLED";
    businessCalendarEnabled: boolean;
    weekendDays: number[];
    customHolidayDates: string[];
    source: "DEFAULT_DOMAIN_POLICY" | "ENVIRONMENT_CONFIGURED" | "EXPLICIT_INPUT";
    fingerprint: string;
    reasonCodes: string[];
};

export type MepaTimelineCalendarizationBatchSummary = {
    version: string;
    policy: MepaTimelineCalendarPolicy;
    consumerSafe: boolean;
    totalItems: number;
    materializedItems: number;
    notRequiredItems: number;
    waitingForAnchorItems: number;
    waitingForAnchorPrecisionItems: number;
    waitingForCalendarPolicyItems: number;
    reviewRequiredItems: number;
    unsupportedItems: number;
    reasonCodes: string[];
};

export type MepaTimelineAnchorGraph = {
    version: string;
    ontologyVersion: string;
    nodes: number;
    edges: Array<{
        edgeId: string;
        sourceEventId: string | null;
        sourceSemanticKey: string | null;
        targetEventId: string;
        targetSemanticKey: string;
        relation: MepaTimelineTemporalRelation | null;
        status: "RESOLVED" | "WAITING_FOR_ANCHOR" | "WAITING_FOR_CALENDAR_POLICY" | "NOT_REQUIRED";
        reasonCodes: string[];
    }>;
    resolvedEdges: number;
    waitingEdges: number;
    calendarPolicyWaitingEdges: number;
    cycles: string[][];
    consumerSafe: boolean;
    reasonCodes: string[];
};

export type MepaTimelineSourceRef = {
    sourceRefId: string;
    role: "EVIDENCE" | "RELATION_SOURCE" | "RELATION_TARGET";
    documentId: string;
    documentTitle: string | null;
    originalFileName: string | null;
    documentType: string | null;
    documentOfficialStatus: string | null;
    documentVersionLabel: string | null;
    documentIssuedAt: string | null;
    documentEffectiveFrom: string | null;
    page: number | null;
    pages: number[];
    sectionPath: string | null;
    blockId: string | null;
    blockIds: string[];
    claimId: string | null;
    factId: string | null;
    resolutionId: string | null;
    relationId: string | null;
    evidenceHash: string | null;
    validationStatus: string | null;
    confidence: number | null;
    openTarget: {
        kind: "DOCUMENT_EVIDENCE";
        documentId: string;
        blockId: string | null;
        page: number | null;
    };
};

export type MepaTimelineChange = {
    relationId: string;
    relationType: string;
    previousValue: string | null;
    newValue: string | null;
    effectiveFrom: string | null;
};

export type MepaTemporalReviewInput = { claimId: string; action: "CONFIRM" | "CORRECT" | "REJECT"; note: string; dateValue?: string; numericValue?: number };
export type MepaTemporalReviewBatch = { snapshotId: string; publicationHash: string; reviews: MepaTemporalReviewInput[] };

export type MepaTemporalPlanInput = {
    eventId: string; expectedRevision: number; action: "SAVE" | "REMOVE";
    referenceType?: "DATE" | "EVENT"; referenceDate?: string; referenceEventId?: string;
    referenceCertainty?: "PLANNED" | "OCCURRED"; calendar?: "NATURAL_DAY" | "BUSINESS_DAY";
    note?: string; conditionAcknowledged?: boolean;
};
export type MepaTemporalPlanSubmission = { snapshotId: string; publicationHash: string; projectionHash: string; plan: MepaTemporalPlanInput };
export type MepaTemporalPlanningInfo = Pick<MepaTemporalPlanInput, "referenceType" | "referenceDate" | "referenceEventId" | "referenceCertainty" | "calendar" | "note" | "conditionAcknowledged"> & { revision: number; status: "APPLIED" | "REFERENCE_UNAVAILABLE"; actorId: string; updatedAt: string };

export type MepaTimelineExperienceEvent = {
    eventId: string;
    semanticKey: string;
    eventType: string;
    phase: MepaTimelinePhase;
    title: string;
    description: string | null;
    startsAt: string | null;
    endsAt: string | null;
    displayValue: string | null;
    datePrecision: MepaTimelineDatePrecision;
    /** Optional only for compatibility with pre-v6 cached responses. */
    temporalSemantics?: MepaTimelineTemporalSemantics;
    /** Optional only for compatibility with pre-v6 cached responses. */
    calendarization?: MepaTimelineCalendarization;
    origin: MepaTimelineOrigin;
    semanticStatus: MepaTimelineSemanticStatus;
    temporalStatus: MepaTimelineTemporalStatus;
    criticality: MepaTimelineCriticality;
    supersedesEventIds: string[];
    supersededByEventId: string | null;
    relatedEventIds: string[];
    sourceRefs: MepaTimelineSourceRef[];
    change: MepaTimelineChange | null;
    reasonCodes: string[];
    confidence: number | null;
    planning?: MepaTemporalPlanningInfo | null;
    planningRevision?: number;
    reviewCandidate?: { claimId: string; value: { raw: string; normalized: string; valueType: string; numericValue: number | null; dateValue: string | null; unit: string | null; currency: string | null } } | null;
    manual?: {
        version: string;
        editable: boolean;
        revision: number;
        createdBy: string | null;
        updatedBy: string | null;
        createdAt: string | null;
        updatedAt: string | null;
    } | null;
};

export type MepaTimelineMissingDocumentReference = {
    relationId: string;
    relationType: string;
    referenceLabel: string | null;
    sourceDocumentId: string;
    domains: string[];
};

export type MepaTimelineExperienceCoverage = {
    status: "COMPLETE" | "COMPLETE_EMPTY" | "PARTIAL" | "BLOCKED";
    consumerSafe: boolean;
    confirmedEmpty: boolean;
    retrievalCoverage: "COMPLETE" | "PARTIAL" | "MISSING" | null;
    reasonCodes: string[];
    unresolvedFacets: string[];
    missingDocumentIds: string[];
    missingDocumentReferences: MepaTimelineMissingDocumentReference[];
    reviewItemCount: number;
    currentEventCount: number;
    historicalEventCount: number;
    reviewEventCount: number;
};

export type MepaTimelineExperienceReadModel = {
    version:
        | "mepa-tender-timeline-experience-read-model-v2-operational-deadline"
        | "mepa-tender-timeline-experience-read-model-v6-enterprise-calendarization"
        | string;
    policyVersion:
        | "mepa-tender-timeline-experience-policy-v2-operational-deadline"
        | "mepa-tender-timeline-experience-policy-v5-calendarized-relative-windows"
        | string;
    tenderId: string;
    snapshotId: string | null;
    assessmentId: string | null;
    graphRevision: number;
    publicationHash: string | null;
    timelineHash: string | null;
    projectionHash: string;
    generatedAt: string;
    evaluatedAt: string;
    asOfDate: string;
    timezone: "Europe/Rome";
    locale: "it-IT";
    status: string;
    sourceMode: string | null;
    consumerSafe: boolean;
    reasonCodes: string[];
    coverage: MepaTimelineExperienceCoverage;
    /** Present from the unified temporal ontology read model. */
    anchorGraph?: MepaTimelineAnchorGraph;
    /** Present from the enterprise calendarization read model. */
    calendarization?: MepaTimelineCalendarizationBatchSummary;
    operationalDeadline: MepaOperationalDeadlineReadModel;
    nextCriticalEvent: MepaTimelineExperienceEvent | null;
    manualOverlay?: {
        version: string;
        eventCount: number;
        fingerprint: string;
        writable: boolean;
    } | null;
    planningAvailable?: boolean;
    humanReviewAccess?: { allowed: boolean; reasonCode: string };
    humanReviewHistory?: Array<{ reviewId: string; originalClaimId: string; semanticKey: string; originalValue: string; correctedValue: string | null; action: string; note: string; actorId: string; reviewedAt: string; applied: boolean }>;
    currentEvents: MepaTimelineExperienceEvent[];
    reviewEvents: MepaTimelineExperienceEvent[];
    historicalEvents: MepaTimelineExperienceEvent[];
};

export type MepaTimelineLoadError = {
    status: number | null;
    code: string;
    message: string;
    correlationId: string | null;
};

export type MepaManualTimelineEventInput = {
    title: string;
    description?: string | null;
    startsAt: string;
    endsAt?: string | null;
    datePrecision: "DATE" | "DATE_TIME";
    phase: MepaTimelinePhase;
    criticality: MepaTimelineCriticality;
};
