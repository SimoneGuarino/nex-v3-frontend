import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    FiAlertCircle,
    FiAlertTriangle,
    FiCalendar,
    FiCheckCircle,
    FiChevronRight,
    FiClock,
    FiFileText,
    FiFilter,
    FiGitBranch,
    FiGrid,
    FiLayers,
    FiLink2,
    FiList,
    FiMap,
    FiPlus,
    FiEdit3,
    FiTrash2,
    FiRefreshCw,
    FiSliders,
    FiTarget,
} from "react-icons/fi";
import { ContextMenu } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { buildTimelineReviewSubmission, canPrepareTimelineReview, getTimelineReviewBlockReason, isTimelineReviewAccessMissing } from "./timelineReviewAccess";
import { TimelinePlanningForm } from "./TimelinePlanningForm";
import { buildTimelinePlanSubmission, isTimelinePlanEligible } from "./timelinePlanning";
import { TimelineEvidenceReviewForm } from "./TimelineEvidenceReviewForm";
import { EmptyState } from "../../components/shared/EmptyState";
import { WorkspaceProcessingLockNotice } from "../../components/shared/WorkspaceProcessingLockNotice";
import type { MepaWorkspaceInteractionLock } from "../../utils/workspaceInteractionLock";
import type {
    MepaManualTimelineEventInput,
    MepaTemporalReviewInput,
    MepaTemporalReviewBatch,
    MepaTemporalPlanSubmission,
    MepaTemporalPlanInput,
    MepaTimelineExperienceEvent,
    MepaTimelineExperienceReadModel,
    MepaTimelineLoadError,
    MepaTimelineSourceRef,
} from "../../domain/timeline.types";
import TimelineAppearancePanel from "./TimelineAppearancePanel";
import TimelineManualEventDialog from "./TimelineManualEventDialog";
import { TimelineCalendarView } from "./TimelineCalendarView";
import { UnifiedTimelineRail } from "./UnifiedTimelineRail";
import {
    TimelineEventGlyph,
    TimelineStatusGlyph,
    resolveTimelineAppearance,
    timelineCategoryLabel,
    timelineStatusAccent,
    useTimelineAppearancePreferences,
} from "./timeline.appearance";
import {
    TIMELINE_FILTERS,
    TIMELINE_FILTER_LABELS,
    filterTimelineEvents,
    formatTimelineDate,
    formatTimelineGeneratedAt,
    formatTimelineWindow,
    groupTimelineEventsByCalendarization,
    groupTimelineEventsByPhase,
    humanizeCode,
    resolveTimelineEventWindow,
    resolveTimelineSurfaceState,
    resolveTimelinePresentation,
    isManualTimelineEvent,
    summarizeTimelineEvents,
    timelineCalendarLabel,
    timelineCalendarizationLabel,
    timelineCoverageLabel,
    timelineDurationLabel,
    timelineEventAccessibleLabel,
    timelineEventTypeLabel,
    timelineOriginLabel,
    timelinePhaseLabel,
    timelineQualifierLabel,
    timelineSemanticLabel,
    timelineTemporalLabel,
    type TimelineFilter,
} from "./timeline.utils";

const FiAlertCircleIcon = FiAlertCircle as React.FC<{ className?: string }>;
const FiAlertTriangleIcon = FiAlertTriangle as React.FC<{ className?: string }>;
const FiCalendarIcon = FiCalendar as React.FC<{ className?: string }>;
const FiCheckCircleIcon = FiCheckCircle as React.FC<{ className?: string }>;
const FiChevronRightIcon = FiChevronRight as React.FC<{ className?: string }>;
const FiClockIcon = FiClock as React.FC<{ className?: string }>;
const FiFileTextIcon = FiFileText as React.FC<{ className?: string }>;
const FiFilterIcon = FiFilter as React.FC<{ className?: string }>;
const FiGitBranchIcon = FiGitBranch as React.FC<{ className?: string }>;
const FiGridIcon = FiGrid as React.FC<{ className?: string }>;
const FiLayersIcon = FiLayers as React.FC<{ className?: string }>;
const FiLink2Icon = FiLink2 as React.FC<{ className?: string }>;
const FiListIcon = FiList as React.FC<{ className?: string }>;
const FiMapIcon = FiMap as React.FC<{ className?: string }>;
const FiPlusIcon = FiPlus as React.FC<{ className?: string }>;
const FiEdit3Icon = FiEdit3 as React.FC<{ className?: string }>;
const FiTrash2Icon = FiTrash2 as React.FC<{ className?: string }>;
const FiRefreshCwIcon = FiRefreshCw as React.FC<{ className?: string }>;
const FiSlidersIcon = FiSliders as React.FC<{ className?: string }>;
const FiTargetIcon = FiTarget as React.FC<{ className?: string }>;

type TimelineTabProps = {
    timeline?: MepaTimelineExperienceReadModel | null;
    timelineLoading?: boolean;
    timelineError?: MepaTimelineLoadError | null;
    timelineMutationLoading?: boolean;
    timelineMutationError?: MepaTimelineLoadError | null;
    canManageTimeline?: boolean;
    onSubmitTemporalPlan?: (input: MepaTemporalPlanSubmission) => Promise<boolean> | boolean;
    onSubmitTemporalReviews?: (input: MepaTemporalReviewBatch) => Promise<boolean> | boolean;
    workspaceInteractionLock?: MepaWorkspaceInteractionLock | null;
    onLoadTimeline?: (options?: { force?: boolean }) => Promise<MepaTimelineExperienceReadModel | null> | void;
    onCreateManualTimelineEvent?: (input: MepaManualTimelineEventInput) => Promise<boolean> | boolean;
    onUpdateManualTimelineEvent?: (params: { eventId: string; expectedRevision: number; input: Partial<MepaManualTimelineEventInput> }) => Promise<boolean> | boolean;
    onDeleteManualTimelineEvent?: (params: { eventId: string; expectedRevision: number }) => Promise<boolean> | boolean;
};

type TimelineViewMode = "CALENDAR" | "TIMELINE" | "AGENDA";

const VIEW_MODES: Array<{ value: TimelineViewMode; label: string; icon: React.ReactNode }> = [
    { value: "CALENDAR", label: "Calendario", icon: <FiCalendarIcon /> },
    { value: "TIMELINE", label: "Timeline", icon: <FiMapIcon /> },
    { value: "AGENDA", label: "Agenda", icon: <FiListIcon /> },
];

function allEvents(timeline: MepaTimelineExperienceReadModel) {
    return [
        ...timeline.currentEvents,
        ...timeline.reviewEvents,
        ...timeline.historicalEvents,
    ];
}

function sourceChunkId(source: MepaTimelineSourceRef) {
    return source.openTarget?.blockId ?? source.blockId ?? source.blockIds?.[0] ?? null;
}

function openSource(source: MepaTimelineSourceRef) {
    const chunkId = sourceChunkId(source);
    if (!chunkId) return;
    window.dispatchEvent(new CustomEvent("nex:mepa:evidence:open", { detail: { chunkId } }));
}

function TimelineLoadingState() {
    return (
        <div className="space-y-4 rounded-[28px] border border-white/70 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="h-24 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-900" />
            <div className="grid gap-3 sm:grid-cols-4">
                {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-900" />)}
            </div>
            <div className="h-[420px] animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-900" />
        </div>
    );
}

function TimelineErrorState({ error, onRetry }: { error: MepaTimelineLoadError; onRetry: () => void }) {
    return (
        <div className="rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm dark:border-rose-900/70 dark:bg-rose-950/25 dark:text-rose-100">
            <div className="flex items-start gap-3">
                <FiAlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                    <h2 className="font-bold">Timeline non disponibile</h2>
                    <p className="mt-1 text-sm opacity-80">{error.message || "Non è stato possibile caricare la Timeline."}</p>
                    {error.correlationId ? <p className="mt-2 text-xs opacity-60">Correlation ID: {error.correlationId}</p> : null}
                </div>
                <FDButton variant="outline" color="error" size="sm" radius="xl" onClick={onRetry}>Riprova</FDButton>
            </div>
        </div>
    );
}

function TimelineHeader({
    timeline,
    loading,
    canManage,
    onRefresh,
    onCreate,
}: {
    timeline: MepaTimelineExperienceReadModel;
    loading: boolean;
    canManage: boolean;
    onRefresh: () => void;
    onCreate: () => void;
}) {
    const policy = timeline.calendarization?.policy;
    const { officialBlocked } = resolveTimelinePresentation(timeline);
    return (
        <header className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-slate-950 px-5 py-5 text-white shadow-xl shadow-slate-950/10 dark:border-neutral-800 sm:px-6">
            <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-sky-500/25 blur-3xl" />
            <div className="pointer-events-none absolute bottom-[-120px] left-[30%] h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/80 backdrop-blur">
                            <FiLayersIcon /> Unified experience
                        </span>
                        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${officialBlocked ? "border-amber-300/30 bg-amber-400/15 text-amber-200" : "border-emerald-300/20 bg-emerald-400/15 text-emerald-200"}`}>
                            {officialBlocked ? "Date AI da verificare" : "Consumer-safe"}
                        </span>
                    </div>
                    <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Timeline operativa</h2>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                        Calendario, milestone e durate relative in un’unica esperienza visuale, senza perdere governance, anchor o lineage.
                    </p>
                    <p className="mt-3 text-[11px] text-slate-400">
                        Aggiornata {formatTimelineGeneratedAt(timeline.generatedAt)} · copertura {timelineCoverageLabel(timeline.coverage.status)} · {timeline.timezone}
                        {policy ? ` · ${policy.policyId} (${humanizeCode(policy.profile)})` : ""}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {canManage ? (
                        <FDButton
                            onClick={onCreate}
                            disabled={loading}
                            variant="solid"
                            color="primary"
                            radius="xl"
                        >
                            <span className="inline-flex items-center gap-2">
                                <FiPlusIcon />
                                Aggiungi evento
                            </span>
                        </FDButton>
                    ) : null}
                    <FDButton
                        onClick={onRefresh}
                        disabled={loading}
                        variant="outline"
                        color="light"
                        radius="xl"
                        className="border-white/20 bg-white/10 text-white hover:bg-white/15"
                    >
                        <span className="inline-flex items-center gap-2">
                            <FiRefreshCwIcon className={loading ? "animate-spin" : ""} />
                            Aggiorna dati
                        </span>
                    </FDButton>
                </div>
            </div>
        </header>
    );
}

function TimelineCoverageNotice({ timeline }: { timeline: MepaTimelineExperienceReadModel }) {
    const state = resolveTimelineSurfaceState(timeline);
    if (["READY", "CONFIRMED_EMPTY", "EMPTY"].includes(state)) return null;
    const blocked = state === "BLOCKED";
    const reasons = [...new Set([...timeline.reasonCodes, ...timeline.coverage.reasonCodes])];
    return (
        <section className={`rounded-2xl border px-4 py-3 ${blocked ? "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-100" : "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100"}`}>
            <div className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${blocked ? "bg-rose-100 dark:bg-rose-900/40" : "bg-amber-100 dark:bg-amber-900/40"}`}>
                    <FiAlertTriangleIcon />
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-bold">{blocked ? "Date automatiche non verificate" : "Copertura parziale governata"}</p>
                    <p className="mt-1 text-xs leading-5 opacity-80">
                        {blocked
                            ? "Le date estratte dall’AI non possono essere usate come scadenze verificate. Il calendario resta disponibile per inserire e gestire eventi manuali, separati dalle date ufficiali."
                            : "Gli eventi mostrati sono utilizzabili; documenti mancanti e claim in review restano segnalati senza nascondere le informazioni certe."}
                    </p>
                    {reasons.length ? <p className="mt-1.5 line-clamp-2 text-[10px] opacity-60">{reasons.map(humanizeCode).join(" · ")}</p> : null}
                </div>
            </div>
        </section>
    );
}

function SummaryCards({ timeline, events }: { timeline: MepaTimelineExperienceReadModel; events: MepaTimelineExperienceEvent[] }) {
    const summary = useMemo(() => summarizeTimelineEvents(events), [events]);
    const { officialBlocked, withheldEvents, nextCriticalEvent: next } = resolveTimelinePresentation(timeline);
    const cards = [
        {
            key: "next",
            label: officialBlocked ? "Prossimo evento interno" : "Prossimo evento critico",
            value: next ? next.title : "Nessuno",
            detail: next ? formatTimelineWindow(next, { compact: true }) : officialBlocked ? "Nessuna data interna in programma" : "Nessuna scadenza imminente",
            icon: <FiTargetIcon />,
            classes: "from-rose-500 to-orange-400 text-white",
        },
        {
            key: "calendarized",
            label: "Posizionati",
            value: String(summary.calendarized),
            detail: `${summary.total} elementi complessivi`,
            icon: <FiCalendarIcon />,
            classes: "from-sky-500 to-cyan-400 text-white",
        },
        {
            key: "waiting",
            label: "In attesa",
            value: String(summary.waiting),
            detail: "Anchor o policy mancanti",
            icon: <FiClockIcon />,
            classes: "from-violet-500 to-fuchsia-400 text-white",
        },
        {
            key: "review",
            label: "Da verificare",
            value: String(officialBlocked ? withheldEvents.length : summary.review),
            detail: officialBlocked ? "Esclusi dal calendario operativo" : `${summary.overdue} scaduti · ${summary.critical} critici`,
            icon: <FiAlertTriangleIcon />,
            classes: "from-amber-400 to-orange-400 text-amber-950",
        },
    ];
    return (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
                <div key={card.key} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-950">
                    <span className={`absolute right-[-20px] top-[-22px] h-24 w-24 rounded-full bg-gradient-to-br opacity-10 blur-xl ${card.classes}`} />
                    <div className="relative flex items-start gap-3">
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br shadow-lg ${card.classes}`}>{card.icon}</span>
                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500">{card.label}</p>
                            <p className={`${card.key === "next" ? "mt-1 line-clamp-1 text-sm" : "mt-0.5 text-2xl"} font-bold tracking-tight text-slate-950 dark:text-white`}>{card.value}</p>
                            <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-neutral-400">{card.detail}</p>
                        </div>
                    </div>
                </div>
            ))}
        </section>
    );
}

function ViewToolbar({
    viewMode,
    onViewModeChange,
    filter,
    onFilterChange,
}: {
    viewMode: TimelineViewMode;
    onViewModeChange: (mode: TimelineViewMode) => void;
    filter: TimelineFilter;
    onFilterChange: (filter: TimelineFilter) => void;
}) {
    const filterButtonRef = useRef<HTMLButtonElement | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const activeFilterLabel = TIMELINE_FILTER_LABELS[filter];

    const filterButtons = useMemo(() => TIMELINE_FILTERS.map((item, index) => ({
        title: TIMELINE_FILTER_LABELS[item],
        icon: filter === item
            ? <FiCheckCircleIcon className="h-4 w-4 nex-fd-menu-success" />
            : <span className="h-4 w-4 rounded-full border nex-fd-overlay-divider" aria-hidden="true" />,
        separator: index === 2 || index === 8,
        className: filter === item
            ? "nex-fd-menu-selected font-bold"
            : undefined,
        onClick: () => onFilterChange(item),
    })), [filter, onFilterChange]);

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div
                    className="grid min-w-0 grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-neutral-900 max-w-120"
                    role="group"
                    aria-label="Modalità di visualizzazione Timeline"
                >
                    {VIEW_MODES.map((mode) => (
                        <button
                            key={mode.value}
                            type="button"
                            onClick={() => onViewModeChange(mode.value)}
                            aria-pressed={viewMode === mode.value}
                            className={`inline-flex min-w-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${viewMode === mode.value ? "bg-white text-slate-950 shadow-sm dark:bg-neutral-800 dark:text-white" : "text-slate-500 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white"}`}
                        >
                            <span className="shrink-0">{mode.icon}</span>
                            <span className="truncate">{mode.label}</span>
                        </button>
                    ))}
                </div>

                <div className="flex min-w-0 items-center justify-end gap-2">
                    <span className="hidden min-w-0 text-right sm:block">
                        <span className="block text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Filtro attivo</span>
                        <span className="block max-w-[150px] truncate text-[11px] font-bold text-slate-700 dark:text-neutral-200">{activeFilterLabel}</span>
                    </span>
                    <button
                        ref={filterButtonRef}
                        type="button"
                        onClick={() => setFiltersOpen((current) => !current)}
                        aria-expanded={filtersOpen}
                        aria-haspopup="menu"
                        className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${filtersOpen || filter !== "ALL" ? "border-sky-200 bg-sky-50 text-sky-800 shadow-sm dark:border-sky-800 dark:bg-sky-950/35 dark:text-sky-200" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}
                    >
                        <FiSlidersIcon className="h-4 w-4" />
                        <span>Filtri</span>
                        {filter !== "ALL" ? (
                            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sky-600 px-1 text-[9px] text-white" aria-label={`Filtro attivo: ${activeFilterLabel}`}>1</span>
                        ) : null}
                    </button>
                    <ContextMenu
                        openFor={filtersOpen ? "timeline-filter-menu" : null}
                        pos={filterButtonRef}
                        menuButtons={filterButtons}
                        onClose={() => setFiltersOpen(false)}
                        placement="bottom-end"
                        className="w-[min(300px,calc(100vw-24px))]"
                        aria-label="Filtri della Timeline"
                    />
                </div>
            </div>
        </section>
    );
}

function WaitingBacklog({
    events,
    selectedEventId,
    onSelect,
    preferences,
}: {
    events: MepaTimelineExperienceEvent[];
    selectedEventId: string | null;
    onSelect: (event: MepaTimelineExperienceEvent) => void;
    preferences: ReturnType<typeof useTimelineAppearancePreferences>["preferences"];
}) {
    const waiting = events.filter((event) => !resolveTimelineEventWindow(event));
    if (!waiting.length) return null;
    return (
        <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white"><FiClockIcon className="text-violet-500" /> Backlog temporale</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Durate visibili ma non posizionate finché anchor e calendario non sono dimostrabili.</p>
                </div>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 dark:bg-violet-950/35 dark:text-violet-300">{waiting.length} elementi</span>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700">
                {waiting.map((event) => {
                    const appearance = resolveTimelineAppearance(event, preferences);
                    const selected = selectedEventId === event.eventId;
                    return (
                        <button
                            key={event.eventId}
                            type="button"
                            onClick={() => onSelect(event)}
                            aria-pressed={selected}
                            className={`flex w-[230px] shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${appearance.border} ${appearance.soft} ${selected ? "ring-2 ring-slate-950/15 dark:ring-white/20" : ""}`}
                        >
                            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-md ${appearance.node}`}>
                                <TimelineEventGlyph appearance={appearance} className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                                <span className={`block truncate text-xs font-bold ${appearance.strongText}`}>{event.title}</span>
                                <span className="mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400">{timelineCalendarizationLabel(event.calendarization?.status)}</span>
                                <span className="mt-0.5 block truncate text-[10px] font-semibold text-slate-400">{timelineDurationLabel(event) ?? "Durata da definire"}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

function TimelinePhaseBoard({
    events,
    selectedEventId,
    onSelect,
    preferences,
}: {
    events: MepaTimelineExperienceEvent[];
    selectedEventId: string | null;
    onSelect: (event: MepaTimelineExperienceEvent) => void;
    preferences: ReturnType<typeof useTimelineAppearancePreferences>["preferences"];
}) {
    const groups = useMemo(() => groupTimelineEventsByPhase(events), [events]);
    return (
        <section className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700">
            <div className="flex min-w-max gap-3">
                {groups.map((group) => (
                    <div key={group.phase} className="w-[280px] rounded-[22px] border border-slate-200 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-900/55">
                        <div className="flex items-center justify-between gap-2 px-1">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{group.phase}</p>
                                <h3 className="mt-0.5 text-sm font-bold text-slate-950 dark:text-white">{group.label}</h3>
                            </div>
                            <span className="grid h-7 min-w-7 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-slate-500 shadow-sm dark:bg-neutral-800 dark:text-neutral-300">{group.events.length}</span>
                        </div>
                        <div className="mt-3 space-y-2">
                            {group.events.map((event) => {
                                const appearance = resolveTimelineAppearance(event, preferences);
                                const selected = selectedEventId === event.eventId;
                                const status = timelineStatusAccent(event);
                                return (
                                    <button
                                        key={event.eventId}
                                        type="button"
                                        onClick={() => onSelect(event)}
                                        aria-label={timelineEventAccessibleLabel(event)}
                                        aria-pressed={selected}
                                        className={`group flex w-full items-start gap-3 rounded-2xl border bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-neutral-950 ${appearance.border} ${selected ? "ring-2 ring-slate-950/15 dark:ring-white/20" : ""}`}
                                    >
                                        <span className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl shadow-md ${appearance.node}`}>
                                            <TimelineEventGlyph appearance={appearance} className="h-4 w-4" />
                                            <span className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-neutral-950 ${status.dot}`} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block line-clamp-2 text-xs font-bold text-slate-900 dark:text-white">{event.title}</span>
                                            <span className="mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400">{formatTimelineWindow(event, { compact: true })}</span>
                                            <span className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-bold ${appearance.soft} ${appearance.text}`}>{status.label}</span>
                                        </span>
                                        <FiChevronRightIcon className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-neutral-700" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function TimelineAgendaView({
    events,
    selectedEventId,
    onSelect,
    preferences,
}: {
    events: MepaTimelineExperienceEvent[];
    selectedEventId: string | null;
    onSelect: (event: MepaTimelineExperienceEvent) => void;
    preferences: ReturnType<typeof useTimelineAppearancePreferences>["preferences"];
}) {
    const groups = useMemo(() => groupTimelineEventsByCalendarization(events), [events]);
    return (
        <div className="space-y-4">
            {groups.map((group) => (
                <section key={group.status} className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
                    <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/60">
                        <div>
                            <p className="text-xs font-bold text-slate-950 dark:text-white">{group.label}</p>
                            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-neutral-400">{group.events.length} elementi</p>
                        </div>
                        <span className="grid h-8 min-w-8 place-items-center rounded-full bg-white px-1 text-xs font-bold text-slate-500 shadow-sm dark:bg-neutral-800 dark:text-neutral-300">{group.events.length}</span>
                    </header>
                    <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                        {group.events.map((event) => {
                            const appearance = resolveTimelineAppearance(event, preferences);
                            const status = timelineStatusAccent(event);
                            const selected = selectedEventId === event.eventId;
                            return (
                                <button
                                    key={event.eventId}
                                    type="button"
                                    onClick={() => onSelect(event)}
                                    aria-pressed={selected}
                                    className={`grid w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:hover:bg-neutral-900 sm:grid-cols-[auto_minmax(0,1fr)_180px_150px] sm:items-center ${selected ? "bg-sky-50/70 dark:bg-sky-950/20" : ""}`}
                                >
                                    <span className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-md ${appearance.node}`}>
                                        <TimelineEventGlyph appearance={appearance} className="h-4 w-4" />
                                        <span className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-neutral-950 ${status.dot}`} />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-xs font-bold text-slate-950 dark:text-white">{event.title}</span>
                                        <span className="mt-1 block truncate text-[10px] text-slate-500 dark:text-neutral-400">{timelinePhaseLabel(event.phase)} · {timelineCategoryLabel(appearance.category)}</span>
                                    </span>
                                    <span className="truncate text-[11px] font-semibold text-slate-600 dark:text-neutral-300">{formatTimelineWindow(event, { compact: true })}</span>
                                    <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold ${appearance.soft} ${appearance.text}`}><TimelineStatusGlyph event={event} className="h-3 w-3" /> {status.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            ))}
        </div>
    );
}

function DetailRow({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) {
    if (value == null || value === "") return null;
    return (
        <div className="grid grid-cols-[20px_minmax(0,1fr)] gap-2 py-2.5">
            <span className="mt-0.5 text-slate-400 dark:text-neutral-600">{icon}</span>
            <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500">{label}</p>
                <div className="mt-0.5 break-words text-[11px] font-semibold leading-5 text-slate-700 dark:text-neutral-200">{value}</div>
            </div>
        </div>
    );
}

function EventInspector({
    event,
    timeline,
    eventTitleById,
    appearanceStore,
    canManage,
    mutationLoading,
    onEdit,
    onDelete,
    reviewForm,
    planningForm,
}: {
    event: MepaTimelineExperienceEvent | null;
    timeline: MepaTimelineExperienceReadModel;
    eventTitleById: Map<string, string>;
    appearanceStore: ReturnType<typeof useTimelineAppearancePreferences>;
    canManage: boolean;
    mutationLoading: boolean;
    onEdit: (event: MepaTimelineExperienceEvent) => void;
    onDelete: (event: MepaTimelineExperienceEvent) => void;
    reviewForm?: React.ReactNode;
    planningForm?: React.ReactNode;
}) {
    const appearanceAnchorRef = useRef<HTMLElement | null>(null);
    const [appearanceOpen, setAppearanceOpen] = useState(false);
    if (!event) {
        return (
            <aside className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center dark:border-neutral-700 dark:bg-neutral-900/40">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-200 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400"><FiTargetIcon /></span>
                <p className="mt-3 text-sm font-bold text-slate-700 dark:text-neutral-200">Seleziona un evento</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Apri una milestone, una finestra o una durata sospesa per vedere il dettaglio.</p>
            </aside>
        );
    }

    const appearance = resolveTimelineAppearance(event, appearanceStore.preferences);
    const status = timelineStatusAccent(event);
    const calendarization = event.calendarization;
    const semantics = event.temporalSemantics;
    const sources = event.sourceRefs ?? [];
    const relatedTitles = event.relatedEventIds.map((eventId) => eventTitleById.get(eventId) ?? eventId);

    return (
        <aside className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950 lg:sticky lg:top-4">
            <div className={`relative overflow-hidden bg-gradient-to-br ${appearance.gradient} px-5 py-5 text-white`}>
                <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 text-xl shadow-lg backdrop-blur">
                        <TimelineEventGlyph appearance={appearance} className="h-5 w-5" />
                        <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white ${status.dot}`} />
                    </span>
                    <button
                        type="button"
                        ref={(node: HTMLButtonElement | null) => {
                            if (node) appearanceAnchorRef.current = node;
                        }}
                        onClick={() => setAppearanceOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        <FiSlidersIcon /> Aspetto
                    </button>
                </div>
                <h3 className="relative mt-4 text-lg font-bold leading-6">{event.title}</h3>
                <p className="relative mt-1 text-xs text-white/75">{timelineCategoryLabel(appearance.category)} · {timelinePhaseLabel(event.phase)}</p>
                <div className="relative mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]">{status.label}</span>
                    <span className="rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]">{event.planning?.status === "APPLIED" ? "Pianificato" : timelineOriginLabel(event.origin)}</span>
                    <span className="rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]">{event.criticality}</span>
                </div>
            </div>

            <div className="max-h-[calc(100vh-210px)] overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700">
                {(event.origin === "REVIEW_REQUIRED" || resolveTimelineSurfaceState(timeline) === "BLOCKED") && !isManualTimelineEvent(event) ? (
                    <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100">Informazione AI non verificata. Valore consultabile a scopo di revisione, non utilizzabile come scadenza operativa.</p>
                ) : null}
                <div className={`rounded-2xl border p-3 ${appearance.border} ${appearance.soft}`}>
                    <p className={`text-xs font-bold ${appearance.strongText}`}>{formatTimelineWindow(event)}</p>
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-neutral-400">{timelineCalendarizationLabel(calendarization?.status)}</p>
                </div>

                {event.description ? <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-neutral-300">{event.description}</p> : null}

                {event.manual?.editable ? (
                    <section className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900/60 dark:bg-sky-950/20">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-300">Evento interno</p>
                                <p className="mt-1 text-[11px] leading-5 text-sky-900/75 dark:text-sky-100/70">Inserito manualmente dal team. Non modifica le scadenze ufficiali estratte dai documenti.</p>
                            </div>
                            {canManage ? (
                                <div className="flex shrink-0 gap-1.5">
                                    <FDButton variant="outline" color="primary" size="xs" radius="xl" disabled={mutationLoading} onClick={() => onEdit(event)} icon={<FiEdit3Icon />}>
                                        Modifica
                                    </FDButton>
                                    <FDButton variant="outline" color="error" size="xs" radius="xl" disabled={mutationLoading} onClick={() => onDelete(event)} icon={<FiTrash2Icon />}>
                                        Elimina
                                    </FDButton>
                                </div>
                            ) : null}
                        </div>
                    </section>
                ) : reviewForm ? reviewForm : planningForm ? (event.planning?.status === "APPLIED" ? <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100">Date di pianificazione interna, calcolate da un riferimento utente. La fonte AI resta invariata.</p> : null) : (
                    <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">{resolveTimelineSurfaceState(timeline) === "BLOCKED" ? "Informazione AI · sola lettura" : "Evento governato · sola lettura"}</p>
                        <p className="mt-1 text-[11px] leading-5 text-emerald-900/70 dark:text-emerald-100/65">Data e contenuto derivano dalle fonti della gara. Per correggerli va aggiornata la fonte o la governance documentale.</p>
                    </section>
                )}

                {planningForm}
                <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100 dark:divide-neutral-800 dark:border-neutral-800">
                    <DetailRow label="Tipo" value={timelineEventTypeLabel(event.eventType)} icon={<FiGridIcon />} />
                    <DetailRow label="Stato semantico" value={`${timelineSemanticLabel(event.semanticStatus)} · ${timelineTemporalLabel(event.temporalStatus)}`} icon={<FiCheckCircleIcon />} />
                    <DetailRow label="Durata" value={timelineDurationLabel(event)} icon={<FiClockIcon />} />
                    <DetailRow label="Calendario" value={calendarization ? `${timelineCalendarLabel(calendarization.calendar)} · ${timelineQualifierLabel(calendarization.qualifier)}` : null} icon={<FiCalendarIcon />} />
                    <DetailRow label="Anchor" value={calendarization?.anchorSemanticKey ? `${humanizeCode(calendarization.anchorSemanticKey)} · ${humanizeCode(calendarization.relation)}` : semantics?.anchor.anchorKey ? humanizeCode(semantics.anchor.anchorKey) : null} icon={<FiTargetIcon />} />
                    <DetailRow label="Lineage" value={event.planning?.status === "APPLIED" ? "Riferimento utente · pianificazione interna" : calendarization?.anchorSource ? `${humanizeCode(calendarization.anchorSource)} · profondità ${calendarization.materializationDepth}` : null} icon={<FiGitBranchIcon />} />
                    <DetailRow label="Policy" value={calendarization?.policyId ? `${calendarization.policyId} · ${calendarization.policyVersion}` : timeline.calendarization?.policy.policyId} icon={<FiLayersIcon />} />
                    <DetailRow label="Precisione" value={calendarization?.precision ?? event.datePrecision} icon={<FiTargetIcon />} />
                    <DetailRow label="Weekend / festività saltati" value={calendarization ? `${calendarization.skippedWeekendDates.length} / ${calendarization.skippedHolidayDates.length}` : null} icon={<FiCalendarIcon />} />
                    <DetailRow label="Confidenza" value={event.confidence != null ? `${Math.round(event.confidence * 100)}%` : null} icon={<FiCheckCircleIcon />} />
                </div>

                {relatedTitles.length ? (
                    <section className="mt-4">
                        <h4 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><FiLink2Icon /> Eventi collegati</h4>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {relatedTitles.map((title) => <span key={title} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">{title}</span>)}
                        </div>
                    </section>
                ) : null}

                {sources.length ? (
                    <section className="mt-4">
                        <h4 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400"><FiFileTextIcon /> Evidenze ({sources.length})</h4>
                        <div className="mt-2 space-y-2">
                            {sources.slice(0, 8).map((source) => (
                                <button
                                    key={source.sourceRefId}
                                    type="button"
                                    disabled={!sourceChunkId(source)}
                                    onClick={() => openSource(source)}
                                    className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-[10px] font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-sky-800 dark:hover:bg-sky-950/25 dark:hover:text-sky-300"
                                >
                                    <FiFileTextIcon className="shrink-0" />
                                    <span className="min-w-0 flex-1 truncate">{source.documentTitle ?? source.originalFileName ?? source.documentId}</span>
                                    {source.page ? <span className="shrink-0 text-slate-400">p. {source.page}</span> : null}
                                </button>
                            ))}
                        </div>
                    </section>
                ) : null}

                {event.reasonCodes.length ? (
                    <section className="mt-4 rounded-2xl bg-slate-50 p-3 dark:bg-neutral-900">
                        <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Diagnostica</h4>
                        <p className="mt-2 text-[10px] leading-5 text-slate-500 dark:text-neutral-400">{event.reasonCodes.map(humanizeCode).join(" · ")}</p>
                    </section>
                ) : null}

                {calendarization?.calculationHash ? (
                    <p className="mt-4 break-all text-[9px] leading-4 text-slate-300 dark:text-neutral-700">calculationHash: {calendarization.calculationHash}</p>
                ) : null}
            </div>

            <ContextMenu panelPresentation="adaptive"
                openFor={appearanceOpen}
                pos={appearanceAnchorRef}
                placement="bottom-end"
                offset={8}
                onClose={() => setAppearanceOpen(false)}
                panel={appearanceOpen ? (
                    <TimelineAppearancePanel
                        event={event}
                        preferences={appearanceStore.preferences}
                        onUpdate={appearanceStore.updatePreference}
                        onReset={appearanceStore.resetPreference}
                        onClose={() => setAppearanceOpen(false)}
                    />
                ) : null}
            />
        </aside>
    );
}

function TimelineRefreshWarning({ error, onRetry }: { error: MepaTimelineLoadError; onRetry: () => void }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100">
            <FiAlertTriangleIcon className="shrink-0" />
            <p className="min-w-0 flex-1 truncate text-xs">Aggiornamento non riuscito: {error.message}</p>
            <FDButton variant="ghost" color="warning" size="xs" radius="xl" onClick={onRetry}>Riprova</FDButton>
        </div>
    );
}

function TimelineTabBase({
    timeline,
    timelineLoading = false,
    timelineError,
    timelineMutationLoading = false,
    timelineMutationError,
    canManageTimeline = false,
    onSubmitTemporalReviews,
    onSubmitTemporalPlan,
    workspaceInteractionLock = null,
    onLoadTimeline,
    onCreateManualTimelineEvent,
    onUpdateManualTimelineEvent,
    onDeleteManualTimelineEvent,
}: TimelineTabProps) {
    const reduceMotion = useReducedMotion();
    const [filter, setFilter] = useState<TimelineFilter>("ALL");
    const [viewMode, setViewMode] = useState<TimelineViewMode>("CALENDAR");
    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [manualDialogOpen, setManualDialogOpen] = useState(false);
    const [manualEditingEvent, setManualEditingEvent] = useState<MepaTimelineExperienceEvent | null>(null);
    const [manualDeleteEvent, setManualDeleteEvent] = useState<MepaTimelineExperienceEvent | null>(null);
    const reviewSubmittingRef = useRef(false);
    const [reviewSubmitting, setReviewSubmitting] = useState(false);
    const [reviewFeedback, setReviewFeedback] = useState<{ tenderId: string; snapshotId: string | null; success: boolean } | null>(null);
    const presentation = useMemo(() => timeline ? resolveTimelinePresentation(timeline) : null, [timeline]);
    const events = useMemo(() => timeline ? allEvents(timeline) : [], [timeline]);
    const operationalEvents = useMemo(() => presentation?.operationalEvents ?? [], [presentation]);
    const withheldEvents = useMemo(() => presentation?.withheldEvents ?? [], [presentation]);
    const filteredEvents = useMemo(() => filterTimelineEvents(operationalEvents, filter), [operationalEvents, filter]);
    const eventTitleById = useMemo(() => new Map(events.map((event) => [event.eventId, event.title] as const)), [events]);
    const appearanceStore = useTimelineAppearancePreferences(timeline?.tenderId ?? "pending");
    const interactionLocked = Boolean(workspaceInteractionLock?.locked);
    const canWriteManual = canManageTimeline && !interactionLocked && timeline?.manualOverlay?.writable !== false;

    useEffect(() => {
        if (canWriteManual) return;
        setManualDialogOpen(false);
        setManualEditingEvent(null);
        setManualDeleteEvent(null);
    }, [canWriteManual]);

    useEffect(() => {
        if (!timeline) return;
        const preferred = presentation?.nextCriticalEvent?.eventId;
        const next = filteredEvents.find((event) => event.eventId === selectedEventId)
            ?? withheldEvents.find((event) => event.eventId === selectedEventId)
            ?? filteredEvents.find((event) => event.eventId === preferred)
            ?? filteredEvents[0]
            ?? null;
        if (next?.eventId !== selectedEventId) setSelectedEventId(next?.eventId ?? null);
    }, [filteredEvents, selectedEventId, timeline, presentation, withheldEvents]);

    if (timelineLoading && !timeline) return <TimelineLoadingState />;
    if (timelineError && !timeline) return <TimelineErrorState error={timelineError} onRetry={() => void onLoadTimeline?.({ force: true })} />;
    if (!timeline) return <EmptyState text="La timeline non è stata ancora generata per questa gara." />;

    const selectedEvent = events.find((event) => event.eventId === selectedEventId) ?? null;
    const officialBlocked = Boolean(presentation?.officialBlocked);
    const reviewAccessParams = { timeline, locked: interactionLocked, queued: reviewSubmitting || timelineMutationLoading, hasSubmitHandler: Boolean(onSubmitTemporalReviews), refreshing: timelineLoading, refreshFailed: Boolean(timelineError) };
    const reviewBlockReason = getTimelineReviewBlockReason(reviewAccessParams);
    const canPrepareReview = canPrepareTimelineReview(reviewAccessParams);
    const refreshReviewAccess = (isTimelineReviewAccessMissing(timeline) || timelineError) && !interactionLocked && onLoadTimeline ? () => { void onLoadTimeline({ force: true }); } : undefined;
    const canReview = reviewBlockReason === null;
    const reviewFeedbackVisible = reviewFeedback?.tenderId === timeline.tenderId && reviewFeedback.snapshotId === timeline.snapshotId ? reviewFeedback : null;
    const saveReview = async (review: MepaTemporalReviewInput) => {
        if (reviewSubmittingRef.current || !onSubmitTemporalReviews) return;
        const input = buildTimelineReviewSubmission(reviewAccessParams, review, selectedEvent?.reviewCandidate?.claimId);
        if (!input) return;
        reviewSubmittingRef.current = true;
        setReviewSubmitting(true);
        setReviewFeedback(null);
        try {
            const success = await onSubmitTemporalReviews(input);
            setReviewFeedback({ tenderId: timeline.tenderId, snapshotId: timeline.snapshotId, success });
        } catch {
            setReviewFeedback({ tenderId: timeline.tenderId, snapshotId: timeline.snapshotId, success: false });
        } finally {
            reviewSubmittingRef.current = false;
            setReviewSubmitting(false);
        }
    };

    return (
        <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="mb-10 space-y-4"
        >
            <TimelineHeader timeline={timeline} loading={timelineLoading} canManage={canWriteManual} onCreate={() => { setManualEditingEvent(null); setManualDialogOpen(true); }} onRefresh={() => void onLoadTimeline?.({ force: true })} />
            {interactionLocked && workspaceInteractionLock ? <WorkspaceProcessingLockNotice lock={workspaceInteractionLock} surface="calendario" /> : null}
            {timelineError ? <TimelineRefreshWarning error={timelineError} onRetry={() => void onLoadTimeline?.({ force: true })} /> : null}
            {timelineMutationError ? <TimelineRefreshWarning error={timelineMutationError} onRetry={() => void onLoadTimeline?.({ force: true })} /> : null}
            <TimelineCoverageNotice timeline={timeline} />
            {reviewFeedbackVisible ? <div role="status" className={`rounded-xl border p-3 text-xs ${reviewFeedbackVisible.success ? "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100" 
                : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100"}`}>
                    {reviewFeedbackVisible.success ? (timelineError ? "Revisione salvata. Impossibile aggiornare il calendario: aggiorna i dati prima di proseguire." 
                        : "Revisione applicata senza rieseguire l'elaborazione della Timeline") 
                    : "Salvataggio non confermato. Consulta eventuali errori e aggiorna i dati prima di riprovare."}</div> : null
            }
            <SummaryCards timeline={timeline} events={operationalEvents} />
            <ViewToolbar viewMode={viewMode} onViewModeChange={setViewMode} filter={filter} onFilterChange={setFilter} />

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <main className="min-w-0 space-y-4">
                    {viewMode === "CALENDAR" ? (
                        <TimelineCalendarView
                            events={filteredEvents}
                            selectedEventId={selectedEventId}
                            onSelectEvent={(event) => setSelectedEventId(event.eventId)}
                            preferences={appearanceStore.preferences}
                        />
                    ) : null}
                    {filteredEvents.length ? (
                        <>
                            {viewMode === "TIMELINE" ? (
                                <>
                                    <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 sm:p-5">
                                        <div className="mb-4 flex items-center justify-between gap-3">
                                            <div>
                                                <h3 className="text-sm font-bold text-slate-950 dark:text-white">Asse temporale interattivo</h3>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Icone, finestre e marker personalizzabili senza modificare la verità semantica.</p>
                                            </div>
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">{filteredEvents.length} eventi</span>
                                        </div>
                                        <UnifiedTimelineRail
                                            timeline={timeline}
                                            events={filteredEvents}
                                            density="expanded"
                                            selectedEventId={selectedEventId}
                                            onSelectEvent={(event) => setSelectedEventId(event.eventId)}
                                            ariaLabel="Timeline unificata con marker iconografici, intervalli e finestre operative"
                                        />
                                    </section>
                                    <TimelinePhaseBoard
                                        events={filteredEvents}
                                        selectedEventId={selectedEventId}
                                        onSelect={(event) => setSelectedEventId(event.eventId)}
                                        preferences={appearanceStore.preferences}
                                    />
                                </>
                            ) : null}
                            {viewMode === "AGENDA" ? (
                                <TimelineAgendaView
                                    events={filteredEvents}
                                    selectedEventId={selectedEventId}
                                    onSelect={(event) => setSelectedEventId(event.eventId)}
                                    preferences={appearanceStore.preferences}
                                />
                            ) : null}
                            <WaitingBacklog
                                events={filterTimelineEvents(officialBlocked ? operationalEvents : timeline.currentEvents, filter)}
                                selectedEventId={selectedEventId}
                                onSelect={(event) => setSelectedEventId(event.eventId)}
                                preferences={appearanceStore.preferences}
                            />
                        </>
                    ) : viewMode !== "CALENDAR" ? (
                        <div className="rounded-[24px] border border-slate-200 bg-white py-12 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
                            <EmptyState text={`Nessun evento corrisponde al filtro “${TIMELINE_FILTER_LABELS[filter]}”.`} />
                        </div>
                    ) : null}
                    {withheldEvents.length ? (
                        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                            <h3 className="text-sm font-bold text-amber-900 dark:text-amber-100">Informazioni AI da verificare ({withheldEvents.length})</h3>
                            <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">Seleziona e verifica ogni evidenza. Il salvataggio applica direttamente la revisione. I candidati non sono scadenze operative.</p>
                            <div className="mt-3 space-y-2">
                                {withheldEvents.map((event) => (
                                    <button key={event.eventId} type="button" aria-pressed={selectedEventId === event.eventId} onClick={() => setSelectedEventId(event.eventId)} className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white/80 px-3 py-2 text-left text-xs text-amber-900 hover:bg-white dark:border-amber-900/60 dark:bg-neutral-900 dark:text-amber-100">
                                        <span>{event.title} · {event.displayValue ?? "Valore non disponibile"}</span><span className="shrink-0 text-[10px]">{event.reviewCandidate ? "Non verificato" : "Da esaminare"}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    ) : null}
                    {timeline.humanReviewHistory?.length ? <details className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"><summary className="cursor-pointer text-sm font-bold">Storico revisioni umane ({timeline.humanReviewHistory.length})</summary><div className="mt-3 space-y-2">{timeline.humanReviewHistory.map(review => <div key={review.reviewId} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-neutral-800"><p className="font-semibold">{humanizeCode(review.semanticKey)} · {review.action === "CONFIRM" ? "Confermata" : review.action === "CORRECT" ? "Corretta" : "Scartata"} · {review.applied ? "Applicata" : "Non ancora applicata"}</p><p>{review.originalValue}{review.correctedValue ? ` → ${review.correctedValue}` : ""}</p><p className="mt-1 text-slate-500">{review.note} · {new Date(review.reviewedAt).toLocaleString("it-IT")} · Operatore {review.actorId}</p></div>)}</div></details> : null}
                </main>

                <EventInspector
                    event={selectedEvent}
                    timeline={timeline}
                    eventTitleById={eventTitleById}
                    appearanceStore={appearanceStore}
                    canManage={canWriteManual}
                    mutationLoading={timelineMutationLoading}
                    onEdit={(event) => { setManualEditingEvent(event); setManualDialogOpen(true); }}
                    onDelete={(event) => setManualDeleteEvent(event)}
                    planningForm={selectedEvent && timeline.planningAvailable === true && !officialBlocked && isTimelinePlanEligible(selectedEvent) ? <TimelinePlanningForm key={`${timeline.snapshotId}:${selectedEvent.eventId}:${selectedEvent.planningRevision ?? 0}`} event={selectedEvent} timeline={timeline} disabled={interactionLocked || timelineLoading || Boolean(timelineError) || timeline.humanReviewAccess?.allowed !== true || !onSubmitTemporalPlan} saving={timelineMutationLoading || reviewSubmitting} blockReason={getTimelineReviewBlockReason({...reviewAccessParams,hasSubmitHandler:Boolean(onSubmitTemporalPlan)})} onSubmit={async (plan: MepaTemporalPlanInput) => { const input=buildTimelinePlanSubmission(timeline,selectedEvent,plan); return input && onSubmitTemporalPlan ? await onSubmitTemporalPlan(input) : false; }} /> : undefined}
                    reviewForm={selectedEvent?.reviewCandidate ? <TimelineEvidenceReviewForm key={`${timeline.snapshotId}:${timeline.publicationHash}:${selectedEvent.reviewCandidate.claimId}`} event={selectedEvent} disabled={!canPrepareReview || timelineMutationLoading || reviewSubmitting} canSubmit={canReview} saving={reviewSubmitting} blockReason={reviewBlockReason} onRefreshAccess={refreshReviewAccess} refreshingAccess={timelineLoading} onSubmit={review => { void saveReview(review); }} /> : undefined}
                />
            </div>


            <TimelineManualEventDialog
                open={manualDialogOpen && canWriteManual}
                event={manualEditingEvent}
                loading={timelineMutationLoading}
                error={timelineMutationError?.message ?? null}
                onClose={() => {
                    if (timelineMutationLoading) return;
                    setManualDialogOpen(false);
                    setManualEditingEvent(null);
                }}
                onSubmit={async (input) => {
                    if (!canWriteManual) return false;
                    if (manualEditingEvent?.manual?.editable) {
                        return onUpdateManualTimelineEvent?.({
                            eventId: manualEditingEvent.eventId,
                            expectedRevision: manualEditingEvent.manual.revision,
                            input,
                        }) ?? false;
                    }
                    const created = await (onCreateManualTimelineEvent?.(input) ?? false);
                    if (created) setFilter("ALL");
                    return created;
                }}
            />

            <FDDialog
                open={Boolean(manualDeleteEvent) && canWriteManual}
                onClose={() => { if (!timelineMutationLoading) setManualDeleteEvent(null); }}
                title="Elimina evento"
                titleIcon={<FiTrash2Icon className="text-rose-500" />}
                confirmText="Elimina evento"
                cancelText="Annulla"
                color="error"
                loading={timelineMutationLoading}
                disableBackdropClose={timelineMutationLoading}
                onConfirm={() => {
                    if (!canWriteManual || !manualDeleteEvent?.manual?.editable) return;
                    void Promise.resolve(onDeleteManualTimelineEvent?.({
                        eventId: manualDeleteEvent.eventId,
                        expectedRevision: manualDeleteEvent.manual.revision,
                    }) ?? false).then((success) => {
                        if (success) {
                            if (selectedEventId === manualDeleteEvent.eventId) setSelectedEventId(null);
                            setManualDeleteEvent(null);
                        }
                    });
                }}
            >
                <div className="space-y-3">
                    <p className="text-sm leading-6 text-slate-600 dark:text-neutral-300">
                        Stai eliminando l'evento interno <strong className="text-slate-900 dark:text-white">{manualDeleteEvent?.title}</strong>.
                    </p>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
                        Le scadenze ufficiali della gara non vengono toccate. L'evento resta nello storico audit ma non sarà più mostrato in Calendario, Timeline o Agenda.
                    </div>
                </div>
            </FDDialog>
        </motion.div>
    );
}

export const TimelineTab = React.memo(TimelineTabBase);
export default TimelineTab;
