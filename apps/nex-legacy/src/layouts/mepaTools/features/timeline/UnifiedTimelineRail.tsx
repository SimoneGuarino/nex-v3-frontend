import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiCalendar, FiMoreHorizontal, FiSliders, FiTarget } from "react-icons/fi";
import { ContextMenu } from "@nex/fd-ui";
import type {
    MepaTimelineExperienceEvent,
    MepaTimelineExperienceReadModel,
} from "../../domain/timeline.types";
import TimelineAppearancePanel from "./TimelineAppearancePanel";
import {
    TimelineEventGlyph,
    TimelineStatusGlyph,
    resolveTimelineAppearance,
    timelineCategoryLabel,
    timelineStatusAccent,
    useTimelineAppearancePreferences,
} from "./timeline.appearance";
import {
    buildUnifiedTimelineAxis,
    buildUnifiedTimelineAxisTicks,
    formatTimelineDate,
    formatTimelineWindow,
    humanizeCode,
    timelineCalendarizationLabel,
    timelineEventAccessibleLabel,
    resolveTimelinePresentation,
} from "./timeline.utils";

const FiCalendarIcon = FiCalendar as React.FC<{ className?: string }>;
const FiMoreHorizontalIcon = FiMoreHorizontal as React.FC<{ className?: string }>;
const FiSlidersIcon = FiSliders as React.FC<{ className?: string }>;
const FiTargetIcon = FiTarget as React.FC<{ className?: string }>;

export type UnifiedTimelineRailDensity = "compact" | "expanded";

type UnifiedTimelineRailProps = {
    timeline: MepaTimelineExperienceReadModel;
    events?: MepaTimelineExperienceEvent[];
    density?: UnifiedTimelineRailDensity;
    selectedEventId?: string | null;
    onSelectEvent?: (event: MepaTimelineExperienceEvent) => void;
    className?: string;
    ariaLabel?: string;
    allowCustomization?: boolean;
};

function allEvents(timeline: MepaTimelineExperienceReadModel) {
    return [
        ...timeline.currentEvents,
        ...timeline.reviewEvents,
        ...timeline.historicalEvents,
    ];
}

function defaultSelectedEvent(timeline: MepaTimelineExperienceReadModel, events: MepaTimelineExperienceEvent[]) {
    if (timeline.nextCriticalEvent && events.some((event) => event.eventId === timeline.nextCriticalEvent?.eventId)) {
        return timeline.nextCriticalEvent;
    }
    return events.find((event) => event.temporalStatus === "TODAY")
        ?? events.find((event) => event.temporalStatus === "UPCOMING")
        ?? events[0]
        ?? null;
}

function markerSize(density: UnifiedTimelineRailDensity) {
    return density === "compact" ? 34 : 42;
}

function ActiveEventPreview({
    event,
    timeline,
    density,
    preferences,
    onOpenAppearance,
}: {
    event: MepaTimelineExperienceEvent;
    timeline: MepaTimelineExperienceReadModel;
    density: UnifiedTimelineRailDensity;
    preferences: ReturnType<typeof useTimelineAppearancePreferences>["preferences"];
    onOpenAppearance: (button: HTMLElement, event: MepaTimelineExperienceEvent) => void;
}) {
    const appearance = resolveTimelineAppearance(event, preferences);
    const status = timelineStatusAccent(event);
    return (
        <div className={`relative overflow-hidden rounded-2xl border ${appearance.border} ${appearance.soft} ${density === "compact" ? "px-3 py-2.5" : "px-4 py-3.5"}`} aria-live="polite">
            <div className={`pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${appearance.gradient}`} />
            <div className="flex min-w-0 items-center gap-3">
                <motion.span
                    layoutId={density === "compact" ? undefined : `timeline-active-icon:${event.eventId}`}
                    className={`relative grid shrink-0 place-items-center rounded-2xl shadow-lg ${appearance.node}`}
                    style={{ width: density === "compact" ? 38 : 46, height: density === "compact" ? 38 : 46 }}
                >
                    <TimelineEventGlyph appearance={appearance} className={density === "compact" ? "h-4 w-4" : "h-5 w-5"} />
                    <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-900 ${status.dot}`} />
                </motion.span>
                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <p className={`min-w-0 truncate font-bold ${density === "compact" ? "text-sm" : "text-base"} ${appearance.strongText}`}>
                            {event.title}
                        </p>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] ${appearance.border} ${appearance.text} bg-white/70 dark:bg-neutral-950/50`}>
                            {timelineCategoryLabel(appearance.category)}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-bold text-slate-500 dark:bg-neutral-950/50 dark:text-neutral-400">
                            <TimelineStatusGlyph event={event} className="h-3 w-3" /> {status.label}
                        </span>
                    </div>
                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1.5 font-semibold"><FiCalendarIcon /> {formatTimelineWindow(event, { compact: true })}</span>
                        <span>{timelineCalendarizationLabel(event.calendarization?.status)}</span>
                        {density === "expanded" ? <span>{humanizeCode(event.phase)}</span> : null}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={(clickEvent: React.MouseEvent<HTMLButtonElement>) => onOpenAppearance(clickEvent.currentTarget, event)}
                    aria-label={`Personalizza indicatore di ${event.title}`}
                    title="Personalizza indicatore"
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-white/70 text-slate-500 shadow-sm transition hover:-translate-y-px hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 dark:bg-neutral-950/50 dark:text-neutral-400 dark:hover:text-white ${appearance.border} ${appearance.focusRing}`}
                >
                    <FiSlidersIcon />
                </button>
            </div>
            {density === "expanded" && event.description ? (
                <p className="mt-3 line-clamp-2 border-t border-black/5 pt-2 text-xs leading-5 text-slate-500 dark:border-white/10 dark:text-neutral-400">
                    {event.description}
                </p>
            ) : null}
            <span className="sr-only">Timeline {timeline.tenderId}</span>
        </div>
    );
}

/**
 * Shared product-grade timeline rail used by the persistent workspace hero and
 * the full Timeline experience. Temporal coordinates remain backend-governed;
 * local preferences only alter marker presentation by semantic key.
 */
export function UnifiedTimelineRail({
    timeline,
    events: providedEvents,
    density = "expanded",
    selectedEventId,
    onSelectEvent,
    className = "",
    ariaLabel = "Timeline temporale della gara",
    allowCustomization = true,
}: UnifiedTimelineRailProps) {
    const reduceMotion = useReducedMotion();
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const centeredProjectionRef = useRef<string | null>(null);
    const contextAnchorRef = useRef<HTMLElement | null>(null);
    const [now, setNow] = useState(() => new Date());
    const events = useMemo(() => {
        const presentation = resolveTimelinePresentation(timeline);
        const allowed = new Set(presentation.operationalEvents.map((event) => event.eventId));
        const requested = providedEvents ?? allEvents(timeline);
        return presentation.officialBlocked ? requested.filter((event) => allowed.has(event.eventId)) : requested;
    }, [providedEvents, timeline]);
    const axis = useMemo(() => buildUnifiedTimelineAxis(events, { includeToday: true, now }), [events, now]);
    const ticks = useMemo(() => buildUnifiedTimelineAxisTicks(axis, density === "compact" ? 7 : 11), [axis, density]);
    const defaultEvent = useMemo(() => defaultSelectedEvent(timeline, events), [events, timeline]);
    const [internalSelectedId, setInternalSelectedId] = useState<string | null>(defaultEvent?.eventId ?? null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [appearanceEvent, setAppearanceEvent] = useState<MepaTimelineExperienceEvent | null>(null);
    const appearanceStore = useTimelineAppearancePreferences(timeline.tenderId);

    useEffect(() => {
        const refreshClock = () => setNow(new Date());
        const timer = window.setInterval(refreshClock, 60_000);
        const handleVisibility = () => {
            if (document.visibilityState === "visible") refreshClock();
        };
        document.addEventListener("visibilitychange", handleVisibility);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, []);

    useEffect(() => {
        if (!events.some((event) => event.eventId === internalSelectedId)) {
            setInternalSelectedId(defaultEvent?.eventId ?? null);
        }
    }, [defaultEvent, events, internalSelectedId]);

    useEffect(() => {
        const container = scrollRef.current;
        if (!container || !axis.items.length || centeredProjectionRef.current === timeline.projectionHash) return;
        const focusPosition = defaultEvent
            ? axis.items.find((item) => item.event.eventId === defaultEvent.eventId)?.startPosition ?? axis.todayPosition
            : axis.todayPosition;
        const target = (focusPosition / 100) * container.scrollWidth - container.clientWidth / 2;
        container.scrollTo({
            left: Math.max(0, target),
            behavior: reduceMotion ? "auto" : "smooth",
        });
        centeredProjectionRef.current = timeline.projectionHash;
    }, [axis.items, axis.todayPosition, defaultEvent, reduceMotion, timeline.projectionHash]);

    const effectiveSelectedId = selectedEventId ?? internalSelectedId;
    const activeId = hoveredId ?? effectiveSelectedId;
    const activeEvent = events.find((event) => event.eventId === activeId) ?? defaultEvent;
    const rangeLaneHeight = density === "compact" ? 24 : 30;
    const axisY = density === "compact"
        ? Math.max(102, 82 + axis.rangeLanes * rangeLaneHeight)
        : Math.max(154, 116 + axis.rangeLanes * rangeLaneHeight);
    const pointLabelHeight = density === "compact" ? 58 : 78;
    const height = axisY + pointLabelHeight + 34;
    const nodeSize = markerSize(density);

    const selectEvent = (event: MepaTimelineExperienceEvent) => {
        setInternalSelectedId(event.eventId);
        onSelectEvent?.(event);
    };

    const openAppearance = (anchor: HTMLElement, event: MepaTimelineExperienceEvent) => {
        if (!allowCustomization) return;
        contextAnchorRef.current = anchor;
        setAppearanceEvent(event);
    };

    if (!axis.items.length) {
        return (
            <div className={`rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-8 text-center dark:border-neutral-700 dark:bg-neutral-900/40 ${className}`}>
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-200 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400">
                    <FiTargetIcon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-neutral-200">Nessun evento posizionabile sull’asse</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Le durate in attesa di anchor restano disponibili nel calendario e nel registro.</p>
            </div>
        );
    }

    return (
        <div className={className}>
            {activeEvent ? (
                <ActiveEventPreview
                    event={activeEvent}
                    timeline={timeline}
                    density={density}
                    preferences={appearanceStore.preferences}
                    onOpenAppearance={openAppearance}
                />
            ) : null}

            <div className="relative mt-3 overflow-hidden rounded-[22px] border border-slate-200 bg-[radial-gradient(circle_at_1px_1px,rgba(148,163,184,0.22)_1px,transparent_0)] bg-[length:20px_20px] dark:border-neutral-800 dark:bg-[radial-gradient(circle_at_1px_1px,rgba(82,82,91,0.35)_1px,transparent_0)]">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white via-white/80 to-transparent dark:from-neutral-950 dark:via-neutral-950/75" />
                <div
                    ref={scrollRef}
                    className="overflow-x-auto overscroll-x-contain px-3 pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-neutral-700"
                >
                    <div
                        role="group"
                        aria-label={ariaLabel}
                        className="relative"
                        style={{ minWidth: axis.minWidth, height }}
                    >
                        {ticks.map((tick) => (
                            <div
                                key={tick.value}
                                aria-hidden="true"
                                className="absolute bottom-7 top-3 w-px bg-slate-200/70 dark:bg-neutral-800/80"
                                style={{ left: `${tick.position}%` }}
                            >
                                <span className={`absolute -left-8 bottom-[-22px] w-16 text-center text-[9px] font-semibold ${tick.emphasized ? "text-slate-700 dark:text-neutral-300" : "text-slate-400 dark:text-neutral-600"}`}>
                                    {tick.label}
                                </span>
                            </div>
                        ))}

                        <div
                            aria-hidden="true"
                            className="absolute left-0 right-0 h-1 rounded-full bg-slate-200 shadow-inner dark:bg-neutral-800"
                            style={{ top: axisY }}
                        />
                        <motion.div
                            aria-hidden="true"
                            className="absolute left-0 h-1 rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-fuchsia-500 shadow-[0_0_18px_rgba(14,165,233,0.35)]"
                            style={{ top: axisY }}
                            initial={reduceMotion ? false : { width: 0 }}
                            animate={{ width: `${axis.progressPosition}%` }}
                            transition={{ duration: reduceMotion ? 0 : 0.85, ease: "easeOut" }}
                        />

                        <div
                            aria-hidden="true"
                            className="absolute bottom-7 top-4 z-10 w-px bg-rose-500/60"
                            style={{ left: `${axis.todayPosition}%` }}
                        >
                            <span className="absolute -left-5 -top-2 inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-white shadow-lg shadow-rose-500/20">
                                Oggi
                            </span>
                        </div>

                        {axis.items.map((item) => {
                            const event = item.event;
                            const selected = effectiveSelectedId === event.eventId;
                            const appearance = resolveTimelineAppearance(event, appearanceStore.preferences);
                            const status = timelineStatusAccent(event);
                            if (item.kind === "RANGE") {
                                const left = item.startPosition;
                                const width = Math.max(item.endPosition - item.startPosition, 1.25);
                                const top = axisY - 42 - item.lane * rangeLaneHeight;
                                return (
                                    <motion.button
                                        key={event.eventId}
                                        type="button"
                                        aria-label={timelineEventAccessibleLabel(event)}
                                        aria-pressed={selected}
                                        title={`${event.title} · ${formatTimelineWindow(event)}`}
                                        onClick={() => selectEvent(event)}
                                        onContextMenu={(contextEvent: React.MouseEvent<HTMLButtonElement>) => {
                                            contextEvent.preventDefault();
                                            openAppearance(contextEvent.currentTarget, event);
                                        }}
                                        onMouseEnter={() => setHoveredId(event.eventId)}
                                        onMouseLeave={() => setHoveredId(null)}
                                        className={`group absolute flex h-7 min-w-7 items-center overflow-hidden rounded-full border bg-white/90 pr-2 text-left shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:bg-neutral-900/90 dark:focus-visible:ring-offset-neutral-950 ${appearance.border} ${appearance.focusRing} ${selected ? "ring-2 ring-slate-950/15 dark:ring-white/20" : ""}`}
                                        style={{ left: `${left}%`, width: `${width}%`, top }}
                                        initial={reduceMotion ? false : { scaleX: 0, transformOrigin: "left" }}
                                        animate={{ scaleX: 1 }}
                                        transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
                                    >
                                        <span className={`grid h-full w-8 shrink-0 place-items-center ${appearance.node}`}>
                                            <TimelineEventGlyph appearance={appearance} className="h-3.5 w-3.5" />
                                        </span>
                                        <span className={`min-w-0 truncate px-2 text-[10px] font-bold ${appearance.strongText}`}>
                                            {event.title}
                                        </span>
                                        <span className={`ml-auto h-2 w-2 shrink-0 rounded-full ${status.dot}`} />
                                    </motion.button>
                                );
                            }

                            const labelTop = axisY + nodeSize / 2 + 10 + item.labelLane * (density === "compact" ? 18 : 22);
                            return (
                                <React.Fragment key={event.eventId}>
                                    <motion.button
                                        type="button"
                                        aria-label={timelineEventAccessibleLabel(event)}
                                        aria-pressed={selected}
                                        title={`${event.title} · ${formatTimelineWindow(event)}`}
                                        onClick={() => selectEvent(event)}
                                        onContextMenu={(contextEvent: React.MouseEvent<HTMLButtonElement>) => {
                                            contextEvent.preventDefault();
                                            openAppearance(contextEvent.currentTarget, event);
                                        }}
                                        onMouseEnter={() => setHoveredId(event.eventId)}
                                        onMouseLeave={() => setHoveredId(null)}
                                        className={`absolute z-20 grid -translate-x-1/2 place-items-center rounded-2xl border-4 border-white shadow-xl transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:border-neutral-950 dark:focus-visible:ring-offset-neutral-950 ${appearance.node} ${appearance.nodeHover} ${appearance.focusRing} ${selected ? `scale-110 ring-4 ${status.ring}` : ""}`}
                                        style={{
                                            left: `${item.startPosition}%`,
                                            top: axisY - nodeSize / 2 + 2,
                                            width: nodeSize,
                                            height: nodeSize,
                                        }}
                                        initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                                        animate={{ opacity: 1, scale: selected ? 1.1 : 1 }}
                                        transition={{ duration: reduceMotion ? 0 : 0.24 }}
                                    >
                                        <TimelineEventGlyph appearance={appearance} className={density === "compact" ? "h-4 w-4" : "h-5 w-5"} />
                                        <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white dark:border-neutral-950 ${status.dot}`} />
                                    </motion.button>
                                    <button
                                        type="button"
                                        onClick={() => selectEvent(event)}
                                        onMouseEnter={() => setHoveredId(event.eventId)}
                                        onMouseLeave={() => setHoveredId(null)}
                                        className={`absolute -translate-x-1/2 text-center focus-visible:outline-none ${selected || hoveredId === event.eventId ? "z-30" : "z-10"}`}
                                        style={{ left: `${item.startPosition}%`, top: labelTop, width: density === "compact" ? 118 : 150 }}
                                    >
                                        <span className={`block truncate text-[10px] font-bold leading-4 ${selected || hoveredId === event.eventId ? appearance.strongText : "text-slate-500 dark:text-neutral-400"}`}>
                                            {event.title}
                                        </span>
                                        {density === "expanded" ? (
                                            <span className="mt-0.5 block truncate text-[9px] text-slate-400 dark:text-neutral-600">
                                                {formatTimelineDate(item.start.toISOString(), event.datePrecision, { compact: true })}
                                            </span>
                                        ) : null}
                                    </button>
                                </React.Fragment>
                            );
                        })}

                        <div aria-hidden="true" className="absolute bottom-7 left-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600">
                            {axis.start ? formatTimelineDate(axis.start.toISOString(), "DATE", { compact: true }) : null}
                        </div>
                        <div aria-hidden="true" className="absolute bottom-7 right-0 text-[9px] font-semibold text-slate-400 dark:text-neutral-600">
                            {axis.end ? formatTimelineDate(axis.end.toISOString(), "DATE", { compact: true }) : null}
                        </div>
                    </div>
                </div>
            </div>

            {density === "expanded" ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500 dark:text-neutral-400">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Corrente</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Da verificare</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" /> Regola calendario</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-400" /> In attesa</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-semibold"><FiMoreHorizontalIcon /> Click destro su un indicatore per personalizzarlo</span>
                </div>
            ) : null}

            <ContextMenu panelPresentation="adaptive"
                openFor={appearanceEvent?.eventId ?? false}
                pos={contextAnchorRef}
                placement="bottom-end"
                offset={10}
                onClose={() => setAppearanceEvent(null)}
                panel={appearanceEvent ? (
                    <TimelineAppearancePanel
                        event={appearanceEvent}
                        preferences={appearanceStore.preferences}
                        onUpdate={appearanceStore.updatePreference}
                        onReset={appearanceStore.resetPreference}
                        onClose={() => setAppearanceEvent(null)}
                    />
                ) : null}
            />
        </div>
    );
}

export default UnifiedTimelineRail;
