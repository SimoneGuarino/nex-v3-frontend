import React from "react";
import { FiArrowRight, FiCalendar, FiCheckCircle, FiClock, FiLayers } from "react-icons/fi";
import type { MepaTenderListItem } from "../../types";
import type { WorkspaceTab } from "../../domain/workspace.types";
import type {
    MepaTimelineExperienceReadModel,
    MepaTimelineLoadError,
} from "../../domain/timeline.types";
import {
    formatTimelineWindow,
    resolveTimelinePresentation,
    summarizeTimelineEvents,
    timelineCoverageLabel,
} from "../timeline/timeline.utils";
import { UnifiedTimelineRail } from "../timeline/UnifiedTimelineRail";
import {
    operationalDeadlinePrimaryText,
    operationalDeadlineStatusLabel,
} from "../../utils/operationalDeadline";

const FiArrowRightIcon = FiArrowRight as React.FC<{ className?: string }>;
const FiCalendarIcon = FiCalendar as React.FC<{ className?: string }>;
const FiCheckCircleIcon = FiCheckCircle as React.FC<{ className?: string }>;
const FiClockIcon = FiClock as React.FC<{ className?: string }>;
const FiLayersIcon = FiLayers as React.FC<{ className?: string }>;

/**
 * Persistent product-level timeline displayed below the tender header on every
 * workspace tab. It stays intentionally compact, while iconography and the
 * active-event preview make every marker understandable without opening the tab.
 */
export function TimelineWorkspaceHero({
    activeTab,
    selectedTender,
    timeline,
    timelineLoading = false,
    timelineError,
    onOpenTimeline,
}: {
    activeTab: WorkspaceTab;
    selectedTender: MepaTenderListItem;
    timeline: MepaTimelineExperienceReadModel | null;
    timelineLoading?: boolean;
    timelineError?: MepaTimelineLoadError | null;
    onLoadTimeline?: () => void;
    onOpenTimeline: () => void;
}) {
    const deadline = timeline?.operationalDeadline ?? selectedTender.operationalDeadline ?? null;
    const presentation = timeline ? resolveTimelinePresentation(timeline) : null;
    const visibleEvents = timeline ? presentation?.officialBlocked
        ? presentation.operationalEvents
        : [...timeline.currentEvents, ...timeline.reviewEvents] : [];
    const summary = summarizeTimelineEvents(visibleEvents);
    const nextEvent = presentation?.nextCriticalEvent ?? null;

    return (
        <section
            aria-label="Timeline gara sempre visibile"
            className="relative overflow-hidden rounded-[26px] border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 md:p-5"
        >
            <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" />
            <div className="relative flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white dark:bg-white dark:text-neutral-950">
                            <FiLayersIcon /> Timeline gara
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">
                            {timeline ? presentation?.officialBlocked ? "Date AI da verificare" : timelineCoverageLabel(timeline.coverage.status) : "In attesa"}
                        </span>
                        {activeTab === "timeline" ? (
                            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700 dark:bg-sky-950/35 dark:text-sky-300">Dettaglio aperto</span>
                        ) : null}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1.5"><FiClockIcon /> <strong className="text-slate-700 dark:text-neutral-200">Scadenza:</strong> {deadline ? operationalDeadlinePrimaryText(deadline) : "non disponibile"}</span>
                        {deadline ? <span>{operationalDeadlineStatusLabel(deadline.status)}</span> : null}
                        {timeline ? <span>{summary.calendarized} posizionati · {summary.waiting} in attesa · {presentation?.officialBlocked ? presentation.withheldEvents.length : summary.review} da verificare</span> : null}
                    </div>
                </div>

                <button
                    id="mepa-workspace-calendar-entry"
                    type="button"
                    onClick={activeTab === "timeline" ? undefined : onOpenTimeline}
                    disabled={activeTab === "timeline"}
                    aria-current={activeTab === "timeline" ? "page" : undefined}
                    className={`group inline-flex shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${activeTab === "timeline" ? "cursor-default border-sky-300 bg-gradient-to-r from-sky-50 to-violet-50 shadow-sm ring-1 ring-sky-100 dark:border-sky-800 dark:from-sky-950/45 dark:to-violet-950/35 dark:ring-sky-900/50" : "border-slate-200 bg-slate-50 hover:-translate-y-0.5 hover:border-sky-200 hover:bg-sky-50 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-sky-800 dark:hover:bg-sky-950/25"}`}
                >
                    <span className={`grid h-9 w-9 place-items-center rounded-xl text-white shadow-md ${activeTab === "timeline" ? "bg-gradient-to-br from-emerald-500 to-sky-500" : "bg-gradient-to-br from-sky-500 to-violet-500"}`}>
                        {activeTab === "timeline" ? <FiCheckCircleIcon /> : <FiCalendarIcon />}
                    </span>
                    <span className="min-w-0">
                        <span className={`block text-[9px] font-bold uppercase tracking-[0.12em] ${activeTab === "timeline" ? "text-sky-600 dark:text-sky-300" : "text-slate-400"}`}>
                            {activeTab === "timeline" ? "Vista attiva" : "Prossimo evento"}
                        </span>
                        <span className="block max-w-[250px] truncate text-xs font-bold text-slate-900 dark:text-white">
                            {activeTab === "timeline" ? "Calendario aperto" : nextEvent?.title ?? "Apri calendario"}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-neutral-400">
                            {activeTab === "timeline" ? "Sei nella Timeline della gara" : nextEvent ? formatTimelineWindow(nextEvent, { compact: true }) : "Consulta tutte le milestone"}
                        </span>
                    </span>
                    {activeTab === "timeline" ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">Attiva</span>
                    ) : (
                        <FiArrowRightIcon className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-sky-500 dark:text-neutral-700" />
                    )}
                </button>
            </div>

            {timelineLoading && !timeline ? (
                <div className="mt-4 h-36 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-900" />
            ) : timeline ? (
                <UnifiedTimelineRail
                    timeline={timeline}
                    events={visibleEvents}
                    density="compact"
                    className="mt-4"
                    ariaLabel="Timeline sintetica iconografica della gara; seleziona un evento per aprire il calendario completo"
                    onSelectEvent={() => onOpenTimeline()}
                />
            ) : timelineError ? (
                <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-6 text-center text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
                    {timelineError.message || "Timeline temporaneamente non disponibile."}
                </p>
            ) : (
                <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:border-neutral-700 dark:bg-neutral-900/50 dark:text-neutral-400">
                    La linea temporale sarà disponibile dopo la materializzazione semantica.
                </p>
            )}
        </section>
    );
}
