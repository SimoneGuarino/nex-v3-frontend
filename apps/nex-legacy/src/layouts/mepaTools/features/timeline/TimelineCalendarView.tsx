import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiChevronLeft, FiChevronRight, FiCalendar, FiLayers } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import type { MepaTimelineExperienceEvent } from "../../domain/timeline.types";
import {
    TimelineEventGlyph,
    resolveTimelineAppearance,
    timelineStatusAccent,
    type TimelineAppearancePreferences,
} from "./timeline.appearance";
import {
    buildTimelineCalendarMonth,
    formatTimelineWindow,
    resolveTimelineDefaultMonth,
    resolveTimelineEventWindow,
    shiftTimelineMonthKey,
    timelineCalendarizationLabel,
    timelineMonthKey,
    formatTimelineDayKey,
} from "./timeline.utils";

const FiChevronLeftIcon = FiChevronLeft as React.FC<{ className?: string }>;
const FiChevronRightIcon = FiChevronRight as React.FC<{ className?: string }>;
const FiCalendarIcon = FiCalendar as React.FC<{ className?: string }>;
const FiLayersIcon = FiLayers as React.FC<{ className?: string }>;

const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

type TimelineCalendarViewProps = {
    events: MepaTimelineExperienceEvent[];
    selectedEventId?: string | null;
    onSelectEvent: (event: MepaTimelineExperienceEvent) => void;
    preferences: TimelineAppearancePreferences;
};

function eventOccursFirstOnDay(event: MepaTimelineExperienceEvent, dayKey: string) {
    const window = resolveTimelineEventWindow(event);
    return Boolean(window && formatTimelineDayKey(window.start) === dayKey);
}

function CalendarEventChip({
    event,
    dayKey,
    selected,
    preferences,
    onSelect,
}: {
    event: MepaTimelineExperienceEvent;
    dayKey: string;
    selected: boolean;
    preferences: TimelineAppearancePreferences;
    onSelect: () => void;
}) {
    const appearance = resolveTimelineAppearance(event, preferences);
    const status = timelineStatusAccent(event);
    const isRange = resolveTimelineEventWindow(event)?.kind === "RANGE";
    const startsHere = eventOccursFirstOnDay(event, dayKey);
    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            title={`${event.title} · ${formatTimelineWindow(event)}`}
            className={`group flex w-full min-w-0 items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 nex-op-analytics-focus-offset ${appearance.border} ${appearance.soft} ${appearance.focusRing} ${selected ? "ring-2 nex-op-document-ring" : "hover:-translate-y-px hover:shadow-sm"}`}
        >
            <span className={`relative grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] shadow-sm ${appearance.node}`}>
                <TimelineEventGlyph appearance={appearance} className="h-3 w-3" />
                <span className={`absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ring-1 nex-op-timeline-marker-halo ${status.dot}`} />
            </span>
            <span className={`min-w-0 truncate text-[10px] font-semibold ${appearance.strongText}`}>
                {isRange && !startsHere ? "↳ " : ""}{event.title}
            </span>
        </button>
    );
}

export const TimelineCalendarView = React.memo(function TimelineCalendarView({
    events,
    selectedEventId,
    onSelectEvent,
    preferences,
}: TimelineCalendarViewProps) {
    const reduceMotion = useReducedMotion();
    const defaultMonth = useMemo(() => resolveTimelineDefaultMonth(events), [events]);
    const [monthKey, setMonthKey] = useState(defaultMonth);
    const calendar = useMemo(() => buildTimelineCalendarMonth(events, monthKey), [events, monthKey]);

    useEffect(() => {
        const selected = events.find((event) => event.eventId === selectedEventId);
        const selectedWindow = selected ? resolveTimelineEventWindow(selected) : null;
        const selectedMonth = timelineMonthKey(selectedWindow?.start ?? null);
        if (selectedMonth && selectedMonth !== monthKey) setMonthKey(selectedMonth);
    // Month changes are deliberately driven by selection only, not by every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedEventId]);

    return (
        <section className="overflow-hidden rounded-[24px] border shadow-sm nex-op-border nex-op-panel-surface">
            <header className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between nex-op-border nex-op-panel-subtle">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-lg nex-op-check-active nex-op-wizard-neutral-shadow">
                        <FiCalendarIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold tracking-tight nex-op-text">{calendar.label}</h3>
                        <p className="mt-0.5 text-xs nex-op-secondary">
                            {calendar.eventCount} eventi nel mese · Europe/Rome
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <FDButton
                        variant="outline"
                        color="neutral"
                        size="sm"
                        radius="xl"
                        onClick={() => setMonthKey(shiftTimelineMonthKey(monthKey, -1))}
                        aria-label="Mese precedente"
                        icon={<FiChevronLeftIcon />}
                    />
                    <FDButton
                        variant="soft"
                        color="primary"
                        size="sm"
                        radius="xl"
                        onClick={() => setMonthKey(timelineMonthKey(new Date()) ?? resolveTimelineDefaultMonth(events, new Date()))}
                    >
                        Oggi
                    </FDButton>
                    <FDButton
                        variant="outline"
                        color="neutral"
                        size="sm"
                        radius="xl"
                        onClick={() => setMonthKey(shiftTimelineMonthKey(monthKey, 1))}
                        aria-label="Mese successivo"
                        icon={<FiChevronRightIcon />}
                    />
                </div>
            </header>

            <div className="overflow-x-auto overscroll-x-contain scrollbar-thin nex-op-timeline-scroll">
                <div className="min-w-[860px]">
                    <div className="grid grid-cols-7 border-b nex-op-border nex-op-panel-subtle">
                        {WEEKDAY_LABELS.map((label, index) => (
                            <div
                                key={label}
                                className={`px-3 py-2 text-center text-[10px] font-bold uppercase tracking-[0.14em] ${index > 4 ? "nex-op-info" : "nex-op-secondary"}`}
                            >
                                {label}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7">
                        {calendar.weeks.flat().map((day, index) => {
                            const visibleEvents = day.events.slice(0, 4);
                            const hiddenCount = Math.max(0, day.events.length - visibleEvents.length);
                            return (
                                <motion.div
                                    key={day.dayKey}
                                    initial={reduceMotion ? false : { opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ duration: reduceMotion ? 0 : 0.18, delay: reduceMotion ? 0 : Math.min(index * 0.004, 0.12) }}
                                    className={`relative min-h-[132px] border-b border-r p-2 last:border-r-0 nex-op-border ${day.isWeekend ? "nex-op-panel-subtle" : "nex-op-panel-surface"} ${day.inMonth ? "" : "nex-op-timeline-outside-month"}`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className={`grid h-7 min-w-7 place-items-center rounded-full px-1 text-xs font-bold ${day.isToday ? "shadow-md nex-op-check-active" : day.inMonth ? "nex-op-text" : "nex-op-secondary"}`}>
                                            {day.dayNumber}
                                        </span>
                                        {day.events.length ? (
                                            <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold nex-op-status-neutral">
                                                <FiLayersIcon /> {day.events.length}
                                            </span>
                                        ) : null}
                                    </div>
                                    <div className="mt-2 space-y-1">
                                        {visibleEvents.map((event) => (
                                            <CalendarEventChip
                                                key={`${day.dayKey}:${event.eventId}`}
                                                event={event}
                                                dayKey={day.dayKey}
                                                selected={selectedEventId === event.eventId}
                                                preferences={preferences}
                                                onSelect={() => onSelectEvent(event)}
                                            />
                                        ))}
                                        {hiddenCount ? (
                                            <button
                                                type="button"
                                                onClick={() => onSelectEvent(day.events[4])}
                                                className="w-full rounded-lg px-2 py-1 text-left text-[10px] font-bold transition nex-op-secondary nex-op-hover nex-op-hover-text nex-op-focus"
                                            >
                                                + {hiddenCount} altri eventi
                                            </button>
                                        ) : null}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </div>

            <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-4 py-3 text-[10px] font-semibold nex-op-border nex-op-secondary">
                <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full nex-op-status-bar-success" /> Corrente / calendarizzato</span>
                <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full nex-op-status-bar-warning" /> Da verificare</span>
                <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full nex-op-status-bar-info" /> Regola calendario</span>
                <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full nex-op-status-bar-neutral" /> In attesa anchor</span>
            </footer>
        </section>
    );
});

export default TimelineCalendarView;
