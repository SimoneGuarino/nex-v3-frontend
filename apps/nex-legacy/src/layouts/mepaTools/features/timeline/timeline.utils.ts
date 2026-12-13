import {
    MEPA_TIMELINE_PHASES,
    type MepaTimelineCalendarizationStatus,
    type MepaTimelineExperienceEvent,
    type MepaTimelineExperienceReadModel,
    type MepaTimelineOrigin,
    type MepaTimelinePhase,
    type MepaTimelineSemanticStatus,
    type MepaTimelineTemporalCalendar,
    type MepaTimelineTemporalQualifier,
    type MepaTimelineTemporalStatus,
    type MepaTimelineTemporalUnit,
} from "../../domain/timeline.types";

export const TIMELINE_FILTERS = [
    "ALL",
    "CALENDARIZED",
    "WAITING",
    "DEADLINES",
    "CLARIFICATIONS",
    "OFFER",
    "EVALUATION",
    "CONTRACT",
    "EXECUTION",
    "OFFICIAL",
    "INTERNAL",
    "REVIEW",
    "SUPERSEDED",
] as const;
export type TimelineFilter = (typeof TIMELINE_FILTERS)[number];

export const TIMELINE_FILTER_LABELS: Record<TimelineFilter, string> = {
    ALL: "Tutti",
    CALENDARIZED: "Calendarizzati",
    WAITING: "In attesa",
    DEADLINES: "Scadenze",
    CLARIFICATIONS: "Chiarimenti",
    OFFER: "Offerta",
    EVALUATION: "Valutazione",
    CONTRACT: "Contratto",
    EXECUTION: "Esecuzione",
    OFFICIAL: "Ufficiali",
    INTERNAL: "Interni",
    REVIEW: "Da verificare",
    SUPERSEDED: "Sostituiti",
};

const DEADLINE_KEYS = new Set([
    "SUBMISSION_DEADLINE",
    "CLARIFICATION_DEADLINE",
    "DELIVERY_LEAD_TIME",
    "ACCEPTANCE_TERM",
    "PAYMENT_TERM",
    "CONTRACT_DOCUMENTS_SUBMISSION_TERM",
    "PENALTY_CONTESTATION_RESPONSE_TERM",
    "FORCE_MAJEURE_NOTICE_TERM",
    "CORPORATE_CHANGE_NOTICE_TERM",
    "WITHDRAWAL_EXERCISE_TERM",
    "WITHDRAWAL_NOTICE_TERM",
    "SECURITY_INCIDENT_NOTIFICATION_TIME",
    "UPLOAD_SUPPORT_NOTICE_BUFFER",
]);

const PHASE_LABELS: Record<MepaTimelinePhase, string> = {
    PUBLICATION: "Pubblicazione e avvio",
    CLARIFICATIONS: "Chiarimenti e rettifiche",
    OFFER: "Presentazione dell'offerta",
    EVALUATION: "Valutazione",
    AWARD: "Aggiudicazione",
    CONTRACT: "Contratto",
    EXECUTION: "Esecuzione",
    SUPPORT: "Garanzia, manutenzione e supporto",
    PAYMENT: "Pagamenti",
    OTHER: "Altri eventi",
};

const ORIGIN_LABELS: Record<MepaTimelineOrigin, string> = {
    OFFICIAL: "Ufficiale",
    INTERNAL: "Interno",
    DERIVED: "Derivato",
    REVIEW_REQUIRED: "Da verificare",
};

const SEMANTIC_LABELS: Record<MepaTimelineSemanticStatus, string> = {
    CURRENT: "Corrente",
    SUPERSEDED: "Sostituito",
    REVIEW_REQUIRED: "Da verificare",
    CONFLICTING: "Conflitto aperto",
    MISSING_SOURCE: "Fonte mancante",
    PARTIAL_COVERAGE: "Copertura parziale",
};

const TEMPORAL_LABELS: Record<MepaTimelineTemporalStatus, string> = {
    PAST: "Trascorso",
    TODAY: "Oggi",
    UPCOMING: "In arrivo",
    OVERDUE: "Scaduto",
    UNSCHEDULED: "Non calendarizzato",
};

const CALENDARIZATION_LABELS: Record<MepaTimelineCalendarizationStatus, string> = {
    NOT_REQUIRED: "Data documentale",
    MATERIALIZED: "Calendarizzato",
    WAITING_FOR_ANCHOR: "In attesa dell'evento di partenza",
    WAITING_FOR_ANCHOR_PRECISION: "Anchor da precisare",
    WAITING_FOR_CALENDAR_POLICY: "Regola di calendario da definire",
    REVIEW_REQUIRED: "Calendarizzazione da verificare",
    UNSUPPORTED: "Non supportato",
};

const CALENDAR_LABELS: Record<MepaTimelineTemporalCalendar, string> = {
    ELAPSED: "Tempo trascorso",
    NATURAL_DAY: "Giorni naturali",
    BUSINESS_DAY: "Giorni lavorativi",
    CALENDAR_MONTH: "Mesi di calendario",
    CALENDAR_YEAR: "Anni di calendario",
    UNSPECIFIED: "Calendario non specificato",
};

const QUALIFIER_LABELS: Record<MepaTimelineTemporalQualifier, string> = {
    EXACT: "Esatto",
    MAXIMUM: "Entro",
    MINIMUM: "Almeno",
    UP_TO: "Fino a",
};

const UNIT_LABELS: Record<MepaTimelineTemporalUnit, [string, string]> = {
    MINUTE: ["minuto", "minuti"],
    HOUR: ["ora", "ore"],
    DAY: ["giorno", "giorni"],
    MONTH: ["mese", "mesi"],
    YEAR: ["anno", "anni"],
};

const COVERAGE_LABELS: Record<MepaTimelineExperienceReadModel["coverage"]["status"], string> = {
    COMPLETE: "Completa",
    COMPLETE_EMPTY: "Completa, nessun evento rilevato",
    PARTIAL: "Parziale",
    BLOCKED: "Bloccata",
};

const EVENT_TYPE_LABELS: Record<string, string> = {
    FACT: "Fatto temporale",
    AUTHORITY_CHANGE: "Rettifica o proroga",
    REVIEW_ITEM: "Informazione da verificare",
    MANUAL_USER_EVENT: "Evento interno",
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function timelinePhaseLabel(phase: MepaTimelinePhase) {
    return PHASE_LABELS[phase] ?? phase;
}

export function timelineOriginLabel(origin: MepaTimelineOrigin) {
    return ORIGIN_LABELS[origin] ?? humanizeCode(origin);
}

export function timelineSemanticLabel(status: MepaTimelineSemanticStatus) {
    return SEMANTIC_LABELS[status] ?? humanizeCode(status);
}

export function timelineTemporalLabel(status: MepaTimelineTemporalStatus) {
    return TEMPORAL_LABELS[status] ?? humanizeCode(status);
}

export function timelineCalendarizationLabel(status: MepaTimelineCalendarizationStatus | null | undefined) {
    return status ? CALENDARIZATION_LABELS[status] ?? humanizeCode(status) : "Stato non disponibile";
}

export function timelineCalendarLabel(calendar: MepaTimelineTemporalCalendar | null | undefined) {
    return calendar ? CALENDAR_LABELS[calendar] ?? humanizeCode(calendar) : "Non applicabile";
}

export function timelineQualifierLabel(qualifier: MepaTimelineTemporalQualifier | null | undefined) {
    return qualifier ? QUALIFIER_LABELS[qualifier] ?? humanizeCode(qualifier) : "Non specificato";
}

export function timelineDurationLabel(event: MepaTimelineExperienceEvent) {
    const duration = event.temporalSemantics?.duration;
    const value = event.calendarization?.durationValue ?? duration?.value ?? null;
    const unit = event.calendarization?.durationUnit ?? duration?.unit ?? null;
    const qualifier = event.calendarization?.qualifier ?? duration?.qualifier ?? null;
    if (value == null || unit == null) return event.displayValue ?? null;
    const labels = UNIT_LABELS[unit];
    const unitLabel = labels[Math.abs(value) === 1 ? 0 : 1];
    const prefix = qualifier === "MAXIMUM" ? "entro " : qualifier === "MINIMUM" ? "almeno " : qualifier === "UP_TO" ? "fino a " : "";
    return `${prefix}${value} ${unitLabel}`;
}

export function timelineCoverageLabel(status: MepaTimelineExperienceReadModel["coverage"]["status"]) {
    return COVERAGE_LABELS[status] ?? humanizeCode(status);
}

export function timelineEventTypeLabel(eventType: string) {
    return EVENT_TYPE_LABELS[String(eventType ?? "").toUpperCase()] ?? humanizeCode(eventType);
}

export function humanizeCode(value: string | null | undefined) {
    const text = String(value ?? "").trim();
    if (!text) return "Non specificato";
    const normalized = text
        .replace(/^TIMELINE_EXPERIENCE:/, "")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .toLocaleLowerCase("it-IT");
    return normalized.charAt(0).toLocaleUpperCase("it-IT") + normalized.slice(1);
}

export function parseTimelineInstant(value: string | null | undefined) {
    if (!value) return null;
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00.000Z` : value;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatTimelineDate(
    value: string | null,
    precision: MepaTimelineExperienceEvent["datePrecision"],
    options?: { includeWeekday?: boolean; compact?: boolean },
) {
    if (!value) return null;
    if (precision === "DURATION" || precision === "MONTH" || precision === "UNKNOWN") return value;

    const parsed = parseTimelineInstant(value);
    if (!parsed) return value;

    const formatter = new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        weekday: options?.includeWeekday ? "long" : undefined,
        day: "2-digit",
        month: options?.compact ? "short" : "long",
        year: "numeric",
        hour: precision === "DATE_TIME" ? "2-digit" : undefined,
        minute: precision === "DATE_TIME" ? "2-digit" : undefined,
        hour12: false,
    });
    return formatter.format(parsed);
}

export function formatTimelineGeneratedAt(value: string | null | undefined) {
    if (!value) return "n.d.";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(parsed);
}

export type TimelineEventWindow = {
    start: Date;
    end: Date;
    startValue: string;
    endValue: string;
    kind: "POINT" | "RANGE";
};

/**
 * Resolves the authoritative visual window. Calendarization fields win over the
 * legacy event timestamps; the fallback keeps cached pre-v6 projections usable.
 */
export function resolveTimelineEventWindow(event: MepaTimelineExperienceEvent): TimelineEventWindow | null {
    const calendarization = event.calendarization;
    const semantics = event.temporalSemantics;
    const rangeVisual = ["BAR", "RANGE", "SLA_BAR", "RECURRING_BAND"].includes(semantics?.visualKind ?? "");

    const startValue = calendarization?.startsAt
        ?? calendarization?.earliestAt
        ?? event.startsAt
        ?? calendarization?.deadlineAt
        ?? calendarization?.latestAt
        ?? null;
    const endValue = calendarization?.endsAt
        ?? calendarization?.extensionEndsAt
        ?? calendarization?.deadlineAt
        ?? calendarization?.latestAt
        ?? event.endsAt
        ?? startValue;

    const start = parseTimelineInstant(startValue);
    const end = parseTimelineInstant(endValue);
    if (!start || !end) return null;

    const orderedStart = start.getTime() <= end.getTime() ? start : end;
    const orderedEnd = start.getTime() <= end.getTime() ? end : start;
    const hasSpan = orderedEnd.getTime() > orderedStart.getTime();
    return {
        start: orderedStart,
        end: orderedEnd,
        startValue: start.getTime() <= end.getTime() ? String(startValue) : String(endValue),
        endValue: start.getTime() <= end.getTime() ? String(endValue) : String(startValue),
        kind: rangeVisual && hasSpan ? "RANGE" : hasSpan ? "RANGE" : "POINT",
    };
}

export function formatTimelineWindow(event: MepaTimelineExperienceEvent, options?: { compact?: boolean }) {
    const window = resolveTimelineEventWindow(event);
    if (!window) return timelineDurationLabel(event) ?? event.displayValue ?? "Non calendarizzato";
    const precision = event.calendarization?.precision === "DATE_TIME"
        ? "DATE_TIME"
        : event.calendarization?.precision === "DATE"
            ? "DATE"
            : event.datePrecision;
    const start = formatTimelineDate(window.startValue, precision, { compact: options?.compact });
    if (window.kind === "POINT" || window.start.getTime() === window.end.getTime()) return start;
    const end = formatTimelineDate(window.endValue, precision, { compact: options?.compact });
    return `${start ?? window.startValue} → ${end ?? window.endValue}`;
}

export type UnifiedTimelineAxisItem = {
    event: MepaTimelineExperienceEvent;
    kind: "POINT" | "RANGE";
    start: Date;
    end: Date;
    startPosition: number;
    endPosition: number;
    lane: number;
    labelLane: number;
};

export type UnifiedTimelineAxis = {
    items: UnifiedTimelineAxisItem[];
    start: Date | null;
    end: Date | null;
    today: Date;
    todayPosition: number;
    progressPosition: number;
    rangeLanes: number;
    minWidth: number;
};

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

function assignRangeLanes(items: Array<Omit<UnifiedTimelineAxisItem, "lane" | "labelLane">>) {
    const laneEnds: number[] = [];
    return items.map((item) => {
        if (item.kind !== "RANGE") return { ...item, lane: 0 };
        let lane = laneEnds.findIndex((end) => end <= item.start.getTime());
        if (lane < 0) {
            lane = laneEnds.length;
            laneEnds.push(item.end.getTime());
        } else {
            laneEnds[lane] = item.end.getTime();
        }
        return { ...item, lane };
    });
}

function assignPointLabelLanes(items: Array<Omit<UnifiedTimelineAxisItem, "labelLane">>) {
    const lastPosition = [-Infinity, -Infinity, -Infinity];
    return items.map((item) => {
        if (item.kind === "RANGE") return { ...item, labelLane: item.lane % 2 };
        let lane = lastPosition.findIndex((position) => item.startPosition - position >= 8);
        if (lane < 0) lane = lastPosition.indexOf(Math.min(...lastPosition));
        lastPosition[lane] = item.startPosition;
        return { ...item, labelLane: lane };
    });
}

export function buildUnifiedTimelineAxis(
    events: MepaTimelineExperienceEvent[],
    options?: { now?: Date; includeToday?: boolean },
): UnifiedTimelineAxis {
    const today = options?.now ?? new Date();
    const raw = events
        .map((event) => ({ event, window: resolveTimelineEventWindow(event) }))
        .filter((item): item is { event: MepaTimelineExperienceEvent; window: TimelineEventWindow } => Boolean(item.window))
        .sort((left, right) => {
            const delta = left.window.start.getTime() - right.window.start.getTime();
            if (delta !== 0) return delta;
            const endDelta = left.window.end.getTime() - right.window.end.getTime();
            if (endDelta !== 0) return endDelta;
            return left.event.eventId.localeCompare(right.event.eventId);
        });

    if (!raw.length) {
        return {
            items: [],
            start: null,
            end: null,
            today,
            todayPosition: 0,
            progressPosition: 0,
            rangeLanes: 0,
            minWidth: 920,
        };
    }

    const points = raw.flatMap((item) => [item.window.start.getTime(), item.window.end.getTime()]);
    if (options?.includeToday !== false) points.push(today.getTime());
    const minimum = Math.min(...points);
    const maximum = Math.max(...points);
    const rawRange = Math.max(maximum - minimum, DAY_MS);
    const padding = Math.max(DAY_MS, rawRange * 0.045);
    const start = new Date(minimum - padding);
    const end = new Date(maximum + padding);
    const range = Math.max(end.getTime() - start.getTime(), DAY_MS);
    const positionFor = (date: Date) => clamp(((date.getTime() - start.getTime()) / range) * 100, 0, 100);

    const positioned = raw.map(({ event, window }) => ({
        event,
        kind: window.kind,
        start: window.start,
        end: window.end,
        startPosition: positionFor(window.start),
        endPosition: positionFor(window.end),
    }));
    const lanes = assignPointLabelLanes(assignRangeLanes(positioned));
    const rangeLanes = Math.max(0, ...lanes.filter((item) => item.kind === "RANGE").map((item) => item.lane + 1));
    const todayPosition = positionFor(today);

    return {
        items: lanes,
        start,
        end,
        today,
        todayPosition,
        progressPosition: todayPosition,
        rangeLanes,
        minWidth: Math.max(920, Math.min(2400, 720 + lanes.length * 58)),
    };
}

export function matchesTimelineFilter(event: MepaTimelineExperienceEvent, filter: TimelineFilter) {
    const calendarizationStatus = event.calendarization?.status;
    switch (filter) {
        case "ALL":
            return true;
        case "CALENDARIZED":
            return calendarizationStatus === "MATERIALIZED" || calendarizationStatus === "NOT_REQUIRED" || Boolean(resolveTimelineEventWindow(event));
        case "WAITING":
            return ["WAITING_FOR_ANCHOR", "WAITING_FOR_ANCHOR_PRECISION", "WAITING_FOR_CALENDAR_POLICY"].includes(calendarizationStatus ?? "");
        case "DEADLINES":
            return DEADLINE_KEYS.has(String(event.semanticKey ?? "").toUpperCase());
        case "CLARIFICATIONS":
            return event.phase === "CLARIFICATIONS" || /CLARIFICATION|RECTIFICATION|EXTENSION|AUTHORITY_CHANGE/i.test(event.eventType);
        case "OFFER":
            return event.phase === "OFFER";
        case "EVALUATION":
            return ["EVALUATION", "AWARD"].includes(event.phase);
        case "CONTRACT":
            return event.phase === "CONTRACT";
        case "EXECUTION":
            return ["EXECUTION", "SUPPORT", "PAYMENT"].includes(event.phase);
        case "OFFICIAL":
            return event.origin === "OFFICIAL";
        case "INTERNAL":
            return event.origin === "INTERNAL";
        case "REVIEW":
            return event.semanticStatus === "REVIEW_REQUIRED"
                || event.origin === "REVIEW_REQUIRED"
                || calendarizationStatus === "REVIEW_REQUIRED";
        case "SUPERSEDED":
            return event.semanticStatus === "SUPERSEDED";
        default:
            return true;
    }
}

export function filterTimelineEvents(events: MepaTimelineExperienceEvent[], filter: TimelineFilter) {
    return events.filter((event) => matchesTimelineFilter(event, filter));
}

export type TimelinePhaseGroup = {
    phase: MepaTimelinePhase;
    label: string;
    events: MepaTimelineExperienceEvent[];
};

export function groupTimelineEventsByPhase(events: MepaTimelineExperienceEvent[]): TimelinePhaseGroup[] {
    const grouped = new Map<MepaTimelinePhase, MepaTimelineExperienceEvent[]>();
    for (const event of events) {
        const current = grouped.get(event.phase) ?? [];
        current.push(event);
        grouped.set(event.phase, current);
    }

    return MEPA_TIMELINE_PHASES
        .filter((phase) => grouped.has(phase))
        .map((phase) => ({
            phase,
            label: timelinePhaseLabel(phase),
            events: grouped.get(phase) ?? [],
        }));
}

export type TimelineCalendarizationGroup = {
    status: MepaTimelineCalendarizationStatus | "LEGACY_UNSCHEDULED";
    label: string;
    events: MepaTimelineExperienceEvent[];
};

const CALENDARIZATION_ORDER: Array<TimelineCalendarizationGroup["status"]> = [
    "MATERIALIZED",
    "NOT_REQUIRED",
    "WAITING_FOR_ANCHOR",
    "WAITING_FOR_ANCHOR_PRECISION",
    "WAITING_FOR_CALENDAR_POLICY",
    "REVIEW_REQUIRED",
    "UNSUPPORTED",
    "LEGACY_UNSCHEDULED",
];

export function groupTimelineEventsByCalendarization(events: MepaTimelineExperienceEvent[]) {
    const grouped = new Map<TimelineCalendarizationGroup["status"], MepaTimelineExperienceEvent[]>();
    for (const event of events) {
        const status = event.calendarization?.status ?? (resolveTimelineEventWindow(event) ? "NOT_REQUIRED" : "LEGACY_UNSCHEDULED");
        grouped.set(status, [...(grouped.get(status) ?? []), event]);
    }
    return CALENDARIZATION_ORDER
        .filter((status) => grouped.has(status))
        .map((status) => ({
            status,
            label: status === "LEGACY_UNSCHEDULED" ? "Non calendarizzato" : timelineCalendarizationLabel(status),
            events: grouped.get(status) ?? [],
        }));
}

export type TimelineSurfaceState =
    | "READY"
    | "PARTIAL"
    | "BLOCKED"
    | "CONFIRMED_EMPTY"
    | "EMPTY"
    | "LEGACY";

export function resolveTimelineSurfaceState(model: MepaTimelineExperienceReadModel): TimelineSurfaceState {
    if (!model.consumerSafe || !model.coverage.consumerSafe || model.coverage.status === "BLOCKED") return "BLOCKED";
    const manualEventCount = Number(model.manualOverlay?.eventCount ?? 0);
    if ((model.coverage.status === "COMPLETE_EMPTY" || model.coverage.confirmedEmpty) && manualEventCount === 0) return "CONFIRMED_EMPTY";
    if (model.sourceMode && !String(model.sourceMode).includes("SEMANTIC")) return "LEGACY";
    if (model.coverage.status === "PARTIAL") return "PARTIAL";
    const total = model.currentEvents.length + model.reviewEvents.length + model.historicalEvents.length;
    return total > 0 ? "READY" : "EMPTY";
}

/** Official coverage governs AI projections, not user-managed planning. */
export function isManualTimelineEvent(event: MepaTimelineExperienceEvent): boolean {
    return event.eventType === "MANUAL_USER_EVENT" && event.origin === "INTERNAL" && Boolean(event.manual);
}

export function resolveTimelinePresentation(model: MepaTimelineExperienceReadModel) {
    const officialBlocked = resolveTimelineSurfaceState(model) === "BLOCKED";
    const all = [...model.currentEvents, ...model.reviewEvents, ...model.historicalEvents];
    const operationalEvents = officialBlocked
        ? model.currentEvents.filter(isManualTimelineEvent)
        : [...model.currentEvents, ...model.historicalEvents];
    const operationalIds = new Set(operationalEvents.map((event) => event.eventId));
    const withheldEvents = all.filter((event) => !operationalIds.has(event.eventId));
    // A previous backend may still return an AI event as nextCriticalEvent.
    // Never present it as actionable when the official projection is unsafe.
    const next = model.nextCriticalEvent;
    const nextCriticalEvent = next ? operationalEvents.find((event) => event.eventId === next.eventId) ?? null : null;
    return { officialBlocked, operationalEvents, withheldEvents, nextCriticalEvent };
}

export function timelineEventAccessibleLabel(event: MepaTimelineExperienceEvent) {
    const date = formatTimelineWindow(event) ?? "data non disponibile";
    const calendarization = timelineCalendarizationLabel(event.calendarization?.status);
    return `${event.title}. ${date}. ${timelineOriginLabel(event.origin)}. ${timelineSemanticLabel(event.semanticStatus)}. ${calendarization}.`;
}

export type UnifiedTimelineAxisTick = {
    value: string;
    date: Date;
    position: number;
    label: string;
    emphasized: boolean;
};

function timelineDateParts(value: Date) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(value);
    const byType = new Map(parts.map((part) => [part.type, part.value]));
    return {
        year: Number(byType.get("year")),
        month: Number(byType.get("month")),
        day: Number(byType.get("day")),
    };
}

export function formatTimelineDayKey(value: string | Date | null | undefined) {
    if (!value) return null;
    const parsed = value instanceof Date ? value : parseTimelineInstant(value);
    if (!parsed) return null;
    const { year, month, day } = timelineDateParts(parsed);
    if (![year, month, day].every(Number.isFinite)) return null;
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function timelineMonthKey(value: string | Date | null | undefined) {
    const dayKey = formatTimelineDayKey(value);
    return dayKey?.slice(0, 7) ?? null;
}

function parseMonthKey(value: string) {
    const match = /^(\d{4})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (!Number.isInteger(year) || month < 1 || month > 12) return null;
    return { year, month };
}

export function shiftTimelineMonthKey(monthKeyValue: string, delta: number) {
    const parsed = parseMonthKey(monthKeyValue);
    if (!parsed) return monthKeyValue;
    const shifted = new Date(Date.UTC(parsed.year, parsed.month - 1 + delta, 15, 12));
    return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatTimelineMonthLabel(monthKeyValue: string) {
    const parsed = parseMonthKey(monthKeyValue);
    if (!parsed) return monthKeyValue;
    const date = new Date(Date.UTC(parsed.year, parsed.month - 1, 15, 12));
    const label = new Intl.DateTimeFormat("it-IT", {
        timeZone: "UTC",
        month: "long",
        year: "numeric",
    }).format(date);
    return label.charAt(0).toLocaleUpperCase("it-IT") + label.slice(1);
}

export function buildUnifiedTimelineAxisTicks(axis: UnifiedTimelineAxis, maxTicks = 9): UnifiedTimelineAxisTick[] {
    if (!axis.start || !axis.end) return [];
    const startMs = axis.start.getTime();
    const endMs = axis.end.getTime();
    const rangeMs = Math.max(endMs - startMs, DAY_MS);
    const desired = Math.max(2, Math.min(14, maxTicks));
    const candidates = [
        1,
        2,
        3,
        7,
        14,
        30,
        60,
        90,
        180,
        365,
    ];
    const rangeDays = rangeMs / DAY_MS;
    const targetStep = rangeDays / Math.max(1, desired - 1);
    const stepDays = candidates.find((candidate) => candidate >= targetStep) ?? Math.ceil(targetStep / 365) * 365;
    const stepMs = stepDays * DAY_MS;
    const firstMs = Math.ceil(startMs / stepMs) * stepMs;
    const result: UnifiedTimelineAxisTick[] = [];
    const positionFor = (value: number) => clamp(((value - startMs) / rangeMs) * 100, 0, 100);
    const formatter = new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        day: rangeDays <= 120 ? "2-digit" : undefined,
        month: "short",
        year: rangeDays > 270 ? "2-digit" : undefined,
    });

    for (let current = firstMs; current <= endMs; current += stepMs) {
        const date = new Date(current);
        const parts = timelineDateParts(date);
        result.push({
            value: date.toISOString(),
            date,
            position: positionFor(current),
            label: formatter.format(date),
            emphasized: parts.day === 1 || (rangeDays > 270 && parts.month === 1),
        });
        if (result.length > 32) break;
    }
    return result;
}

export type TimelineCalendarDay = {
    dayKey: string;
    date: Date;
    dayNumber: number;
    inMonth: boolean;
    isToday: boolean;
    isWeekend: boolean;
    events: MepaTimelineExperienceEvent[];
};

export type TimelineCalendarMonth = {
    monthKey: string;
    label: string;
    weeks: TimelineCalendarDay[][];
    eventCount: number;
};

function dateKeyFromUtcCalendarDate(date: Date) {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function buildTimelineCalendarMonth(
    events: MepaTimelineExperienceEvent[],
    monthKeyValue: string,
    options?: { now?: Date },
): TimelineCalendarMonth {
    const parsed = parseMonthKey(monthKeyValue);
    const fallbackParts = timelineDateParts(options?.now ?? new Date());
    const year = parsed?.year ?? fallbackParts.year;
    const month = parsed?.month ?? fallbackParts.month;
    const firstOfMonth = new Date(Date.UTC(year, month - 1, 1, 12));
    const mondayOffset = (firstOfMonth.getUTCDay() + 6) % 7;
    const gridStart = new Date(Date.UTC(year, month - 1, 1 - mondayOffset, 12));
    const todayKey = formatTimelineDayKey(options?.now ?? new Date());
    const windowByEvent = events
        .map((event) => ({ event, window: resolveTimelineEventWindow(event) }))
        .filter((item): item is { event: MepaTimelineExperienceEvent; window: TimelineEventWindow } => Boolean(item.window))
        .map(({ event, window }) => ({
            event,
            startKey: formatTimelineDayKey(window.start) ?? "",
            endKey: formatTimelineDayKey(window.end) ?? "",
        }))
        .filter((item) => item.startKey && item.endKey);

    const days: TimelineCalendarDay[] = Array.from({ length: 42 }, (_, index) => {
        const date = new Date(gridStart.getTime() + index * DAY_MS);
        const dayKey = dateKeyFromUtcCalendarDate(date);
        const dayEvents = windowByEvent
            .filter((item) => item.startKey <= dayKey && item.endKey >= dayKey)
            .map((item) => item.event)
            .sort((left, right) => {
                const leftWindow = resolveTimelineEventWindow(left);
                const rightWindow = resolveTimelineEventWindow(right);
                const timeDelta = (leftWindow?.start.getTime() ?? 0) - (rightWindow?.start.getTime() ?? 0);
                if (timeDelta !== 0) return timeDelta;
                const criticalityOrder = { CRITICAL: 0, IMPORTANT: 1, INFORMATIONAL: 2 } as const;
                const criticalityDelta = criticalityOrder[left.criticality] - criticalityOrder[right.criticality];
                if (criticalityDelta !== 0) return criticalityDelta;
                return left.eventId.localeCompare(right.eventId);
            });
        return {
            dayKey,
            date,
            dayNumber: date.getUTCDate(),
            inMonth: date.getUTCMonth() === month - 1,
            isToday: dayKey === todayKey,
            isWeekend: date.getUTCDay() === 0 || date.getUTCDay() === 6,
            events: dayEvents,
        };
    });

    const weeks = Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7));
    const eventIds = new Set(days.filter((day) => day.inMonth).flatMap((day) => day.events.map((event) => event.eventId)));
    return {
        monthKey: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`,
        label: formatTimelineMonthLabel(`${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`),
        weeks,
        eventCount: eventIds.size,
    };
}

export function resolveTimelineDefaultMonth(events: MepaTimelineExperienceEvent[], now = new Date()) {
    const calendarized = events
        .map((event) => ({ event, window: resolveTimelineEventWindow(event) }))
        .filter((item): item is { event: MepaTimelineExperienceEvent; window: TimelineEventWindow } => Boolean(item.window))
        .sort((left, right) => {
            const leftDistance = Math.abs(left.window.start.getTime() - now.getTime());
            const rightDistance = Math.abs(right.window.start.getTime() - now.getTime());
            return leftDistance - rightDistance || left.event.eventId.localeCompare(right.event.eventId);
        });
    return timelineMonthKey(calendarized[0]?.window.start ?? now) ?? timelineMonthKey(now) ?? "1970-01";
}

export type TimelineSummaryCounts = {
    total: number;
    calendarized: number;
    waiting: number;
    review: number;
    overdue: number;
    critical: number;
};

export function summarizeTimelineEvents(events: MepaTimelineExperienceEvent[]): TimelineSummaryCounts {
    return events.reduce<TimelineSummaryCounts>((summary, event) => {
        const status = event.calendarization?.status;
        summary.total += 1;
        if (status === "MATERIALIZED" || status === "NOT_REQUIRED" || Boolean(resolveTimelineEventWindow(event))) summary.calendarized += 1;
        if (["WAITING_FOR_ANCHOR", "WAITING_FOR_ANCHOR_PRECISION", "WAITING_FOR_CALENDAR_POLICY"].includes(status ?? "")) summary.waiting += 1;
        if (status === "REVIEW_REQUIRED" || event.semanticStatus === "REVIEW_REQUIRED" || event.origin === "REVIEW_REQUIRED") summary.review += 1;
        if (event.temporalStatus === "OVERDUE") summary.overdue += 1;
        if (event.criticality === "CRITICAL") summary.critical += 1;
        return summary;
    }, {
        total: 0,
        calendarized: 0,
        waiting: 0,
        review: 0,
        overdue: 0,
        critical: 0,
    });
}
