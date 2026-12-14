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
            className="relative overflow-hidden rounded-[26px] border nex-op-border nex-op-panel-translucent p-4 shadow-sm backdrop-blur md:p-5"
        >
            <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full nex-op-portfolio-halo blur-3xl" />
            <div className="relative flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full nex-op-portfolio-action px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] nex-op-portfolio-action-text">
                            <FiLayersIcon /> Timeline gara
                        </span>
                        <span className="rounded-full nex-op-panel-subtle px-2.5 py-1 text-[10px] font-bold nex-op-muted">
                            {timeline ? presentation?.officialBlocked ? "Date AI da verificare" : timelineCoverageLabel(timeline.coverage.status) : "In attesa"}
                        </span>
                        {activeTab === "timeline" ? (
                            <span className="rounded-full nex-op-panel-info-bg px-2.5 py-1 text-[10px] font-bold nex-op-info">Dettaglio aperto</span>
                        ) : null}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] nex-op-muted">
                        <span className="inline-flex items-center gap-1.5"><FiClockIcon /> <strong className="nex-op-secondary">Scadenza:</strong> {deadline ? operationalDeadlinePrimaryText(deadline) : "non disponibile"}</span>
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
                    className={`group inline-flex shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 nex-op-interview-focus-ring ${activeTab === "timeline" ? "cursor-default nex-op-portfolio-calendar-selected shadow-sm ring-1" : "nex-op-border nex-op-panel-subtle hover:-translate-y-0.5 nex-op-profile-accent-border-hover nex-op-hover hover:shadow-sm"}`}
                >
                    <span className={`grid h-9 w-9 place-items-center rounded-xl nex-op-portfolio-action-text shadow-md ${activeTab === "timeline" ? "nex-op-portfolio-calendar-success" : "nex-op-portfolio-calendar-icon"}`}>
                        {activeTab === "timeline" ? <FiCheckCircleIcon /> : <FiCalendarIcon />}
                    </span>
                    <span className="min-w-0">
                        <span className={`block text-[9px] font-bold uppercase tracking-[0.12em] ${activeTab === "timeline" ? "nex-op-accent" : "nex-op-muted"}`}>
                            {activeTab === "timeline" ? "Vista attiva" : "Prossimo evento"}
                        </span>
                        <span className="block max-w-[250px] truncate text-xs font-bold nex-op-text">
                            {activeTab === "timeline" ? "Calendario aperto" : nextEvent?.title ?? "Apri calendario"}
                        </span>
                        <span className="mt-0.5 block text-[10px] nex-op-muted">
                            {activeTab === "timeline" ? "Sei nella Timeline della gara" : nextEvent ? formatTimelineWindow(nextEvent, { compact: true }) : "Consulta tutte le milestone"}
                        </span>
                    </span>
                    {activeTab === "timeline" ? (
                        <span className="rounded-full nex-op-panel-success-bg px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] nex-op-panel-success-text">Attiva</span>
                    ) : (
                        <FiArrowRightIcon className="nex-op-muted transition group-hover:translate-x-0.5 nex-op-portfolio-arrow-hover" />
                    )}
                </button>
            </div>

            {timelineLoading && !timeline ? (
                <div className="mt-4 h-36 animate-pulse rounded-2xl nex-op-skeleton" />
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
                <p className="mt-4 rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-4 py-6 text-center text-sm nex-op-warning">
                    {timelineError.message || "Timeline temporaneamente non disponibile."}
                </p>
            ) : (
                <p className="mt-4 rounded-2xl border border-dashed nex-op-border nex-op-panel-subtle px-4 py-6 text-center text-sm nex-op-muted">
                    La linea temporale sarà disponibile dopo la materializzazione semantica.
                </p>
            )}
        </section>
    );
}
