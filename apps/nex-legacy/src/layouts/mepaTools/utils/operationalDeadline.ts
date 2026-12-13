import type {
    MepaOperationalDeadlineReadModel,
    MepaOperationalDeadlineSource,
    MepaOperationalDeadlineStatus,
} from "../domain/operationalDeadline.types";

const VALID_STATUSES = new Set<MepaOperationalDeadlineStatus>([
    "CURRENT",
    "CURRENT_WITH_REVIEW",
    "LEGACY_FALLBACK",
    "BLOCKED",
    "UNAVAILABLE",
]);
const VALID_SOURCES = new Set<MepaOperationalDeadlineSource>([
    "SEMANTIC_CURRENT_STATE",
    "LEGACY_TIMELINE_FALLBACK",
    "LEGACY_TENDER_FIELD",
    "MANUAL_CONFIRMED",
    "NONE",
]);

const clean = (value: unknown) => String(value ?? "").trim();

export function normalizeOperationalDeadline(value: any): MepaOperationalDeadlineReadModel | null {
    if (!value || typeof value !== "object") return null;
    if (value.version !== "mepa-tender-operational-deadline-read-model-v1") return null;
    if (value.policyVersion !== "mepa-tender-operational-deadline-policy-v1") return null;
    if (!VALID_STATUSES.has(value.status)) return null;
    if (!VALID_SOURCES.has(value.source)) return null;
    return {
        ...value,
        tenderId: clean(value.tenderId),
        snapshotId: clean(value.snapshotId) || null,
        timelineHash: clean(value.timelineHash) || null,
        projectionHash: clean(value.projectionHash),
        generatedAt: clean(value.generatedAt),
        evaluatedAt: clean(value.evaluatedAt),
        asOfDate: clean(value.asOfDate),
        timezone: "Europe/Rome",
        locale: "it-IT",
        consumerSafe: Boolean(value.consumerSafe),
        official: value.official && clean(value.official.startsAt)
            ? { ...value.official, startsAt: clean(value.official.startsAt) }
            : null,
        internal: value.internal && clean(value.internal.startsAt)
            ? { ...value.internal, startsAt: clean(value.internal.startsAt) }
            : null,
        reasonCodes: Array.isArray(value.reasonCodes)
            ? [...new Set(value.reasonCodes.map(clean).filter(Boolean))].sort()
            : [],
    };
}

export function formatOperationalDeadlineDate(value: string | null | undefined, options: { includeTime?: boolean } = {}) {
    if (!value) return "—";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "—";
    return new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        ...(options.includeTime === false ? {} : { hour: "2-digit", minute: "2-digit" }),
    }).format(date);
}

export function operationalDeadlineSourceLabel(source: MepaOperationalDeadlineSource) {
    if (source === "MANUAL_CONFIRMED") return "Confermata manualmente";
    if (source === "SEMANTIC_CURRENT_STATE") return "Governata";
    if (source === "LEGACY_TIMELINE_FALLBACK") return "Fallback timeline";
    if (source === "LEGACY_TENDER_FIELD") return "Dato iniziale";
    return "Non disponibile";
}

export function operationalDeadlineStatusLabel(status: MepaOperationalDeadlineStatus) {
    if (status === "CURRENT") return "Corrente";
    if (status === "CURRENT_WITH_REVIEW") return "Corrente, copertura parziale";
    if (status === "LEGACY_FALLBACK") return "Fallback dichiarato";
    if (status === "BLOCKED") return "Bloccata";
    return "Non disponibile";
}

export function operationalDeadlineTone(deadline: MepaOperationalDeadlineReadModel | null | undefined) {
    if (!deadline || deadline.status === "UNAVAILABLE") return "neutral" as const;
    if (deadline.status === "BLOCKED") return "danger" as const;
    if (deadline.status === "CURRENT_WITH_REVIEW" || deadline.status === "LEGACY_FALLBACK") return "warning" as const;
    if (deadline.official?.temporalStatus === "OVERDUE") return "danger" as const;
    if (deadline.official?.temporalStatus === "TODAY") return "warning" as const;
    return "success" as const;
}

export function operationalDeadlinePrimaryText(deadline: MepaOperationalDeadlineReadModel | null | undefined) {
    if (!deadline) return "Scadenza non disponibile";
    if (deadline.status === "BLOCKED") return "Scadenza da verificare";
    if (!deadline.official) return "Scadenza non disponibile";
    return formatOperationalDeadlineDate(deadline.official.startsAt, {
        includeTime: deadline.official.datePrecision !== "DATE",
    });
}
