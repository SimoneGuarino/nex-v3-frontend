export type MepaOperationalDeadlineStatus =
    | "CURRENT"
    | "CURRENT_WITH_REVIEW"
    | "LEGACY_FALLBACK"
    | "BLOCKED"
    | "UNAVAILABLE";

export type MepaOperationalDeadlineSource =
    | "SEMANTIC_CURRENT_STATE"
    | "LEGACY_TIMELINE_FALLBACK"
    | "LEGACY_TENDER_FIELD"
    | "MANUAL_CONFIRMED"
    | "NONE";

export type MepaOperationalDeadlineTemporalStatus =
    | "PAST"
    | "TODAY"
    | "UPCOMING"
    | "OVERDUE"
    | "UNSCHEDULED";

export type MepaOperationalDeadlineDatePrecision =
    | "DATE_TIME"
    | "DATE"
    | "UNKNOWN";

export type MepaOperationalDeadlineReadModel = {
    version: "mepa-tender-operational-deadline-read-model-v1";
    policyVersion: "mepa-tender-operational-deadline-policy-v1";
    tenderId: string;
    snapshotId: string | null;
    timelineHash: string | null;
    projectionHash: string;
    generatedAt: string;
    evaluatedAt: string;
    asOfDate: string;
    timezone: "Europe/Rome";
    locale: "it-IT";
    status: MepaOperationalDeadlineStatus;
    consumerSafe: boolean;
    source: MepaOperationalDeadlineSource;
    coverageStatus: "COMPLETE" | "COMPLETE_EMPTY" | "PARTIAL" | "BLOCKED" | null;
    official: {
        eventId: string | null;
        startsAt: string;
        displayValue: string | null;
        datePrecision: MepaOperationalDeadlineDatePrecision;
        temporalStatus: MepaOperationalDeadlineTemporalStatus;
    } | null;
    internal: {
        startsAt: string;
        leadMinutes: number;
        derivedFromEventId: string | null;
        policyVersion: "mepa-tender-operational-deadline-policy-v1";
    } | null;
    reasonCodes: string[];
};
