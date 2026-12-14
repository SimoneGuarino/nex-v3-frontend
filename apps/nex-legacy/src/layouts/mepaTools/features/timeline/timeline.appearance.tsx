import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { IconType } from "react-icons";
import {
    FiAlertTriangle,
    FiAward,
    FiBell,
    FiBriefcase,
    FiCalendar,
    FiCheckCircle,
    FiClock,
    FiCreditCard,
    FiFileText,
    FiFlag,
    FiHelpCircle,
    FiMessageCircle,
    FiPackage,
    FiRefreshCw,
    FiSearch,
    FiShield,
    FiTool,
    FiTruck,
    FiUploadCloud,
} from "react-icons/fi";
import { type FDColor } from "@nex/fd-ui";
import type { MepaTimelineExperienceEvent } from "../../domain/timeline.types";

export const TIMELINE_APPEARANCE_STORAGE_VERSION = 1 as const;
export const TIMELINE_APPEARANCE_EVENT = "nex:mepa:timeline-appearance-changed";

type SupportedTimelineColor = Extract<
    FDColor,
    "primary" | "secondary" | "info" | "success" | "warning" | "error" | "purple" | "lightPurple" | "neutral" | "dark"
>;

export type TimelineMarkerIconKey =
    | "AUTO"
    | "deadline"
    | "calendar"
    | "clarification"
    | "offer"
    | "contract"
    | "document"
    | "delivery"
    | "support"
    | "security"
    | "payment"
    | "award"
    | "review"
    | "upload"
    | "recurring"
    | "warning"
    | "flag";

export type TimelineMarkerPreference = {
    color?: SupportedTimelineColor;
    iconKey?: TimelineMarkerIconKey;
    emoji?: string | null;
};

export type TimelineAppearancePreferences = {
    version: typeof TIMELINE_APPEARANCE_STORAGE_VERSION;
    updatedAt: string;
    bySemanticKey: Record<string, TimelineMarkerPreference>;
};

export type TimelineVisualCategory =
    | "DEADLINE"
    | "CLARIFICATION"
    | "OFFER"
    | "CONTRACT"
    | "DOCUMENT"
    | "DELIVERY"
    | "SUPPORT"
    | "SECURITY"
    | "PAYMENT"
    | "AWARD"
    | "REVIEW"
    | "OTHER";

export type TimelineColorTheme = {
    color: SupportedTimelineColor;
    label: string;
    node: string;
    nodeHover: string;
    soft: string;
    border: string;
    text: string;
    strongText: string;
    rail: string;
    railSoft: string;
    gradient: string;
    focusRing: string;
};

export type ResolvedTimelineAppearance = TimelineColorTheme & {
    category: TimelineVisualCategory;
    iconKey: Exclude<TimelineMarkerIconKey, "AUTO">;
    emoji: string | null;
    customized: boolean;
};

const COLOR_THEMES: Record<SupportedTimelineColor, TimelineColorTheme> = {
    primary: {
        color: "primary",
        label: "Blu",
        node: "bg-sky-600 text-white shadow-sky-500/25",
        nodeHover: "hover:bg-sky-500",
        soft: "bg-sky-50 dark:bg-sky-950/35",
        border: "border-sky-200 dark:border-sky-800/70",
        text: "text-sky-700 dark:text-sky-300",
        strongText: "text-sky-950 dark:text-sky-100",
        rail: "bg-sky-500 dark:bg-sky-400",
        railSoft: "bg-sky-100/90 dark:bg-sky-900/55",
        gradient: "from-sky-600 via-blue-500 to-cyan-400",
        focusRing: "focus-visible:ring-sky-500",
    },
    secondary: {
        color: "secondary",
        label: "Viola",
        node: "bg-violet-600 text-white shadow-violet-500/25",
        nodeHover: "hover:bg-violet-500",
        soft: "bg-violet-50 dark:bg-violet-950/35",
        border: "border-violet-200 dark:border-violet-800/70",
        text: "text-violet-700 dark:text-violet-300",
        strongText: "text-violet-950 dark:text-violet-100",
        rail: "bg-violet-500 dark:bg-violet-400",
        railSoft: "bg-violet-100/90 dark:bg-violet-900/55",
        gradient: "from-violet-600 via-purple-500 to-fuchsia-400",
        focusRing: "focus-visible:ring-violet-500",
    },
    info: {
        color: "info",
        label: "Azzurro",
        node: "bg-cyan-600 text-white shadow-cyan-500/25",
        nodeHover: "hover:bg-cyan-500",
        soft: "bg-cyan-50 dark:bg-cyan-950/35",
        border: "border-cyan-200 dark:border-cyan-800/70",
        text: "text-cyan-700 dark:text-cyan-300",
        strongText: "text-cyan-950 dark:text-cyan-100",
        rail: "bg-cyan-500 dark:bg-cyan-400",
        railSoft: "bg-cyan-100/90 dark:bg-cyan-900/55",
        gradient: "from-cyan-600 via-sky-500 to-blue-400",
        focusRing: "focus-visible:ring-cyan-500",
    },
    success: {
        color: "success",
        label: "Verde",
        node: "bg-emerald-600 text-white shadow-emerald-500/25",
        nodeHover: "hover:bg-emerald-500",
        soft: "bg-emerald-50 dark:bg-emerald-950/35",
        border: "border-emerald-200 dark:border-emerald-800/70",
        text: "text-emerald-700 dark:text-emerald-300",
        strongText: "text-emerald-950 dark:text-emerald-100",
        rail: "bg-emerald-500 dark:bg-emerald-400",
        railSoft: "bg-emerald-100/90 dark:bg-emerald-900/55",
        gradient: "from-emerald-600 via-teal-500 to-cyan-400",
        focusRing: "focus-visible:ring-emerald-500",
    },
    warning: {
        color: "warning",
        label: "Ambra",
        node: "bg-amber-500 text-amber-950 shadow-amber-500/25",
        nodeHover: "hover:bg-amber-400",
        soft: "bg-amber-50 dark:bg-amber-950/35",
        border: "border-amber-200 dark:border-amber-800/70",
        text: "text-amber-700 dark:text-amber-300",
        strongText: "text-amber-950 dark:text-amber-100",
        rail: "bg-amber-500 dark:bg-amber-400",
        railSoft: "bg-amber-100/90 dark:bg-amber-900/55",
        gradient: "from-amber-500 via-orange-500 to-rose-400",
        focusRing: "focus-visible:ring-amber-500",
    },
    error: {
        color: "error",
        label: "Rosso",
        node: "bg-rose-600 text-white shadow-rose-500/25",
        nodeHover: "hover:bg-rose-500",
        soft: "bg-rose-50 dark:bg-rose-950/35",
        border: "border-rose-200 dark:border-rose-800/70",
        text: "text-rose-700 dark:text-rose-300",
        strongText: "text-rose-950 dark:text-rose-100",
        rail: "bg-rose-500 dark:bg-rose-400",
        railSoft: "bg-rose-100/90 dark:bg-rose-900/55",
        gradient: "from-rose-600 via-red-500 to-orange-400",
        focusRing: "focus-visible:ring-rose-500",
    },
    purple: {
        color: "purple",
        label: "Porpora",
        node: "bg-purple-600 text-white shadow-purple-500/25",
        nodeHover: "hover:bg-purple-500",
        soft: "bg-purple-50 dark:bg-purple-950/35",
        border: "border-purple-200 dark:border-purple-800/70",
        text: "text-purple-700 dark:text-purple-300",
        strongText: "text-purple-950 dark:text-purple-100",
        rail: "bg-purple-500 dark:bg-purple-400",
        railSoft: "bg-purple-100/90 dark:bg-purple-900/55",
        gradient: "from-purple-600 via-fuchsia-500 to-pink-400",
        focusRing: "focus-visible:ring-purple-500",
    },
    lightPurple: {
        color: "lightPurple",
        label: "Fucsia",
        node: "bg-fuchsia-500 text-white shadow-fuchsia-500/25",
        nodeHover: "hover:bg-fuchsia-400",
        soft: "bg-fuchsia-50 dark:bg-fuchsia-950/35",
        border: "border-fuchsia-200 dark:border-fuchsia-800/70",
        text: "text-fuchsia-700 dark:text-fuchsia-300",
        strongText: "text-fuchsia-950 dark:text-fuchsia-100",
        rail: "bg-fuchsia-500 dark:bg-fuchsia-400",
        railSoft: "bg-fuchsia-100/90 dark:bg-fuchsia-900/55",
        gradient: "from-fuchsia-600 via-pink-500 to-rose-400",
        focusRing: "focus-visible:ring-fuchsia-500",
    },
    neutral: {
        color: "neutral",
        label: "Grigio",
        node: "bg-slate-600 text-white shadow-slate-500/20 dark:bg-neutral-600",
        nodeHover: "hover:bg-slate-500 dark:hover:bg-neutral-500",
        soft: "bg-slate-100 dark:bg-neutral-800",
        border: "border-slate-200 dark:border-neutral-700",
        text: "text-slate-600 dark:text-neutral-300",
        strongText: "text-slate-950 dark:text-white",
        rail: "bg-slate-400 dark:bg-neutral-500",
        railSoft: "bg-slate-100 dark:bg-neutral-800",
        gradient: "from-slate-600 via-slate-500 to-slate-400",
        focusRing: "focus-visible:ring-slate-500",
    },
    dark: {
        color: "dark",
        label: "Nero",
        node: "bg-slate-950 text-white shadow-slate-950/20 dark:bg-white dark:text-neutral-950",
        nodeHover: "hover:bg-slate-800 dark:hover:bg-neutral-100",
        soft: "bg-slate-100 dark:bg-neutral-800",
        border: "border-slate-300 dark:border-neutral-600",
        text: "text-slate-800 dark:text-neutral-200",
        strongText: "text-slate-950 dark:text-white",
        rail: "bg-slate-950 dark:bg-white",
        railSoft: "bg-slate-200 dark:bg-neutral-700",
        gradient: "from-slate-950 via-slate-800 to-slate-600",
        focusRing: "focus-visible:ring-slate-700 dark:focus-visible:ring-white",
    },
};

export const TIMELINE_APPEARANCE_COLORS = (Object.keys(COLOR_THEMES) as SupportedTimelineColor[])
    .map((color) => COLOR_THEMES[color]);

export const TIMELINE_MARKER_ICON_OPTIONS: Array<{
    key: Exclude<TimelineMarkerIconKey, "AUTO">;
    label: string;
}> = [
    { key: "deadline", label: "Scadenza" },
    { key: "calendar", label: "Calendario" },
    { key: "clarification", label: "Chiarimenti" },
    { key: "offer", label: "Offerta" },
    { key: "contract", label: "Contratto" },
    { key: "document", label: "Documento" },
    { key: "delivery", label: "Consegna" },
    { key: "support", label: "Supporto" },
    { key: "security", label: "Sicurezza" },
    { key: "payment", label: "Pagamento" },
    { key: "award", label: "Aggiudicazione" },
    { key: "review", label: "Verifica" },
    { key: "upload", label: "Caricamento" },
    { key: "recurring", label: "Ricorrente" },
    { key: "warning", label: "Attenzione" },
    { key: "flag", label: "Milestone" },
];

const ICONS: Record<Exclude<TimelineMarkerIconKey, "AUTO">, IconType> = {
    deadline: FiClock,
    calendar: FiCalendar,
    clarification: FiMessageCircle,
    offer: FiBriefcase,
    contract: FiFileText,
    document: FiFileText,
    delivery: FiTruck,
    support: FiTool,
    security: FiShield,
    payment: FiCreditCard,
    award: FiAward,
    review: FiSearch,
    upload: FiUploadCloud,
    recurring: FiRefreshCw,
    warning: FiAlertTriangle,
    flag: FiFlag,
};

const CATEGORY_DEFAULTS: Record<TimelineVisualCategory, { color: SupportedTimelineColor; iconKey: Exclude<TimelineMarkerIconKey, "AUTO"> }> = {
    DEADLINE: { color: "error", iconKey: "deadline" },
    CLARIFICATION: { color: "info", iconKey: "clarification" },
    OFFER: { color: "primary", iconKey: "offer" },
    CONTRACT: { color: "secondary", iconKey: "contract" },
    DOCUMENT: { color: "neutral", iconKey: "document" },
    DELIVERY: { color: "success", iconKey: "delivery" },
    SUPPORT: { color: "purple", iconKey: "support" },
    SECURITY: { color: "dark", iconKey: "security" },
    PAYMENT: { color: "success", iconKey: "payment" },
    AWARD: { color: "warning", iconKey: "award" },
    REVIEW: { color: "warning", iconKey: "review" },
    OTHER: { color: "neutral", iconKey: "flag" },
};

function normalizedEventCode(event: MepaTimelineExperienceEvent) {
    return `${event.semanticKey} ${event.eventType} ${event.phase}`.toUpperCase();
}

export function timelineAppearanceSemanticKey(event: Pick<MepaTimelineExperienceEvent, "semanticKey" | "eventType">) {
    return String(event.semanticKey || event.eventType || "UNKNOWN_EVENT")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9:_-]+/g, "_");
}

export function resolveTimelineVisualCategory(event: MepaTimelineExperienceEvent): TimelineVisualCategory {
    const code = normalizedEventCode(event);
    if (
        event.semanticStatus === "REVIEW_REQUIRED"
        || event.origin === "REVIEW_REQUIRED"
        || event.calendarization?.status === "REVIEW_REQUIRED"
    ) return "REVIEW";
    if (/SECURITY|CYBER|INCIDENT_NOTIFICATION/.test(code)) return "SECURITY";
    if (/PAYMENT|INVOICE/.test(code) || event.phase === "PAYMENT") return "PAYMENT";
    if (/DELIVERY|SHIPMENT|INSTALLATION|ACCEPTANCE/.test(code) || event.phase === "EXECUTION") return "DELIVERY";
    if (/SUPPORT|WARRANTY|MAINTENANCE|RESTORATION|SLA/.test(code) || event.phase === "SUPPORT") return "SUPPORT";
    if (/CLARIFICATION|RECTIFICATION|EXTENSION/.test(code) || event.phase === "CLARIFICATIONS") return "CLARIFICATION";
    if (/AWARD/.test(code) || event.phase === "AWARD") return "AWARD";
    if (/CONTRACT|WITHDRAWAL|FORCE_MAJEURE|CORPORATE_CHANGE/.test(code) || event.phase === "CONTRACT") return "CONTRACT";
    if (/UPLOAD/.test(code)) return "DOCUMENT";
    if (/DOCUMENT/.test(code)) return "DOCUMENT";
    if (/OFFER|SUBMISSION/.test(code) || event.phase === "OFFER") {
        if (/DEADLINE|TERM|BUFFER/.test(code)) return "DEADLINE";
        return "OFFER";
    }
    if (/DEADLINE|TERM|NOTICE|THRESHOLD/.test(code)) return "DEADLINE";
    return "OTHER";
}

function resolveDefaultIcon(event: MepaTimelineExperienceEvent, category: TimelineVisualCategory) {
    const code = normalizedEventCode(event);
    if (/UPLOAD/.test(code)) return "upload" as const;
    if (/RECURRING/.test(code)) return "recurring" as const;
    if (/DOCUMENT/.test(code)) return "document" as const;
    if (/PACKAGE|PRODUCT/.test(code)) return "delivery" as const;
    return CATEGORY_DEFAULTS[category].iconKey;
}

export function resolveTimelineAppearance(
    event: MepaTimelineExperienceEvent,
    preferences?: TimelineAppearancePreferences | null,
): ResolvedTimelineAppearance {
    const category = resolveTimelineVisualCategory(event);
    const preference = preferences?.bySemanticKey[timelineAppearanceSemanticKey(event)];
    const defaultConfig = CATEGORY_DEFAULTS[category];
    const color = preference?.color ?? defaultConfig.color;
    const iconKey = preference?.iconKey && preference.iconKey !== "AUTO"
        ? preference.iconKey
        : resolveDefaultIcon(event, category);
    return {
        ...COLOR_THEMES[color],
        category,
        iconKey,
        emoji: preference?.emoji?.trim() || null,
        customized: Boolean(preference && (preference.color || preference.iconKey || preference.emoji)),
    };
}

export function timelineStatusAccent(event: MepaTimelineExperienceEvent) {
    if (event.semanticStatus === "SUPERSEDED") {
        return {
            ring: "nex-op-timeline-status-ring-neutral",
            dot: "nex-op-status-bar-neutral",
            label: "Sostituito",
        };
    }
    if (
        event.semanticStatus === "REVIEW_REQUIRED"
        || event.origin === "REVIEW_REQUIRED"
        || event.calendarization?.status === "REVIEW_REQUIRED"
    ) {
        return {
            ring: "nex-op-status-ring-warning",
            dot: "nex-op-status-bar-warning",
            label: "Da verificare",
        };
    }
    if (event.calendarization?.status === "WAITING_FOR_CALENDAR_POLICY") {
        return {
            ring: "nex-op-status-ring-info",
            dot: "nex-op-status-bar-info",
            label: "Calendario da definire",
        };
    }
    if (["WAITING_FOR_ANCHOR", "WAITING_FOR_ANCHOR_PRECISION"].includes(event.calendarization?.status ?? "")) {
        return {
            ring: "nex-op-timeline-status-ring-neutral",
            dot: "nex-op-status-bar-neutral",
            label: "In attesa",
        };
    }
    if (event.temporalStatus === "OVERDUE") {
        return {
            ring: "nex-op-status-ring-danger",
            dot: "nex-op-status-bar-danger",
            label: "Scaduto",
        };
    }
    if (event.temporalStatus === "TODAY") {
        return {
            ring: "nex-op-timeline-status-ring-success",
            dot: "nex-op-status-bar-success",
            label: "Oggi",
        };
    }
    if (event.calendarization?.status === "MATERIALIZED") {
        return {
            ring: "nex-op-status-ring-info",
            dot: "nex-op-status-bar-info",
            label: "Calendarizzato",
        };
    }
    return {
        ring: "nex-op-timeline-status-ring-neutral",
        dot: "nex-op-status-bar-success",
        label: "Corrente",
    };
}

export function TimelineEventGlyph({
    appearance,
    className = "h-4 w-4",
}: {
    appearance: Pick<ResolvedTimelineAppearance, "emoji" | "iconKey">;
    className?: string;
}) {
    if (appearance.emoji) {
        return (
            <span aria-hidden="true" className="select-none text-[1.05em] leading-none">
                {appearance.emoji}
            </span>
        );
    }
    const Icon = ICONS[appearance.iconKey] ?? FiHelpCircle;
    return <Icon aria-hidden="true" className={className} />;
}

export function TimelineStatusGlyph({ event, className = "h-4 w-4" }: { event: MepaTimelineExperienceEvent; className?: string }) {
    if (event.temporalStatus === "OVERDUE") return <FiAlertTriangle aria-hidden="true" className={className} />;
    if (event.calendarization?.status === "MATERIALIZED" || event.calendarization?.status === "NOT_REQUIRED") {
        return <FiCheckCircle aria-hidden="true" className={className} />;
    }
    if (["WAITING_FOR_ANCHOR", "WAITING_FOR_ANCHOR_PRECISION", "WAITING_FOR_CALENDAR_POLICY"].includes(event.calendarization?.status ?? "")) {
        return <FiClock aria-hidden="true" className={className} />;
    }
    return <FiBell aria-hidden="true" className={className} />;
}

export function timelineAppearanceStorageKey(tenderId: string) {
    const safeTenderId = String(tenderId || "unknown").replace(/[^a-zA-Z0-9:_-]+/g, "_");
    return `nex:mepa:timeline-appearance:v${TIMELINE_APPEARANCE_STORAGE_VERSION}:${safeTenderId}`;
}

function emptyPreferences(): TimelineAppearancePreferences {
    return {
        version: TIMELINE_APPEARANCE_STORAGE_VERSION,
        updatedAt: new Date(0).toISOString(),
        bySemanticKey: {},
    };
}

export function readTimelineAppearancePreferences(tenderId: string): TimelineAppearancePreferences {
    if (typeof window === "undefined") return emptyPreferences();
    try {
        const raw = window.localStorage.getItem(timelineAppearanceStorageKey(tenderId));
        if (!raw) return emptyPreferences();
        const parsed = JSON.parse(raw) as Partial<TimelineAppearancePreferences>;
        if (parsed.version !== TIMELINE_APPEARANCE_STORAGE_VERSION || !parsed.bySemanticKey || typeof parsed.bySemanticKey !== "object") {
            return emptyPreferences();
        }
        return {
            version: TIMELINE_APPEARANCE_STORAGE_VERSION,
            updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date(0).toISOString(),
            bySemanticKey: parsed.bySemanticKey,
        };
    } catch {
        return emptyPreferences();
    }
}

function persistTimelineAppearancePreferences(tenderId: string, preferences: TimelineAppearancePreferences) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(timelineAppearanceStorageKey(tenderId), JSON.stringify(preferences));
    window.dispatchEvent(new CustomEvent(TIMELINE_APPEARANCE_EVENT, {
        detail: { tenderId, preferences },
    }));
}

export function useTimelineAppearancePreferences(tenderId: string) {
    const [preferences, setPreferences] = useState<TimelineAppearancePreferences>(() => readTimelineAppearancePreferences(tenderId));

    useEffect(() => {
        setPreferences(readTimelineAppearancePreferences(tenderId));
    }, [tenderId]);

    useEffect(() => {
        if (typeof window === "undefined") return undefined;
        const refresh = (event: Event) => {
            if (event.type === "storage") {
                const storageEvent = event as StorageEvent;
                if (storageEvent.key !== timelineAppearanceStorageKey(tenderId)) return;
            } else {
                const customEvent = event as CustomEvent<{ tenderId?: string }>;
                if (customEvent.detail?.tenderId !== tenderId) return;
            }
            setPreferences(readTimelineAppearancePreferences(tenderId));
        };
        window.addEventListener("storage", refresh);
        window.addEventListener(TIMELINE_APPEARANCE_EVENT, refresh);
        return () => {
            window.removeEventListener("storage", refresh);
            window.removeEventListener(TIMELINE_APPEARANCE_EVENT, refresh);
        };
    }, [tenderId]);

    const updatePreference = useCallback((event: MepaTimelineExperienceEvent, patch: TimelineMarkerPreference) => {
        const semanticKey = timelineAppearanceSemanticKey(event);
        setPreferences((current) => {
            const nextPreference = {
                ...(current.bySemanticKey[semanticKey] ?? {}),
                ...patch,
            };
            const cleaned: TimelineMarkerPreference = {
                ...(nextPreference.color ? { color: nextPreference.color } : {}),
                ...(nextPreference.iconKey && nextPreference.iconKey !== "AUTO" ? { iconKey: nextPreference.iconKey } : {}),
                ...(nextPreference.emoji ? { emoji: nextPreference.emoji } : {}),
            };
            const next: TimelineAppearancePreferences = {
                version: TIMELINE_APPEARANCE_STORAGE_VERSION,
                updatedAt: new Date().toISOString(),
                bySemanticKey: {
                    ...current.bySemanticKey,
                    [semanticKey]: cleaned,
                },
            };
            persistTimelineAppearancePreferences(tenderId, next);
            return next;
        });
    }, [tenderId]);

    const resetPreference = useCallback((event: MepaTimelineExperienceEvent) => {
        const semanticKey = timelineAppearanceSemanticKey(event);
        setPreferences((current) => {
            const nextBySemanticKey = { ...current.bySemanticKey };
            delete nextBySemanticKey[semanticKey];
            const next: TimelineAppearancePreferences = {
                version: TIMELINE_APPEARANCE_STORAGE_VERSION,
                updatedAt: new Date().toISOString(),
                bySemanticKey: nextBySemanticKey,
            };
            persistTimelineAppearancePreferences(tenderId, next);
            return next;
        });
    }, [tenderId]);

    const customizedCount = useMemo(() => Object.keys(preferences.bySemanticKey).length, [preferences.bySemanticKey]);

    return {
        preferences,
        updatePreference,
        resetPreference,
        customizedCount,
    };
}

export function timelineCategoryLabel(category: TimelineVisualCategory) {
    const labels: Record<TimelineVisualCategory, string> = {
        DEADLINE: "Scadenza",
        CLARIFICATION: "Chiarimento",
        OFFER: "Offerta",
        CONTRACT: "Contratto",
        DOCUMENT: "Documento",
        DELIVERY: "Consegna",
        SUPPORT: "Supporto",
        SECURITY: "Sicurezza",
        PAYMENT: "Pagamento",
        AWARD: "Aggiudicazione",
        REVIEW: "Da verificare",
        OTHER: "Milestone",
    };
    return labels[category];
}

export function timelineQuickEmojiOptions() {
    return ["⏰", "📅", "🏁", "📄", "💬", "📦", "🚚", "🛡️", "🧰", "💳", "⚖️", "🔔", "✅", "🔎", "⭐", "🚨"];
}

export function TimelinePackageGlyph({ className = "h-4 w-4" }: { className?: string }) {
    return <FiPackage aria-hidden="true" className={className} />;
}
