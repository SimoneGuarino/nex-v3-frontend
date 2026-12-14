import React, { useMemo, useState } from "react";
import { FiCheck, FiRefreshCw, FiSmile, FiX } from "react-icons/fi";
import SimpleEmojiPicker from "components/EmojiPicker";
import { FDButton } from "@nex/fd-ui";
import type { MepaTimelineExperienceEvent } from "../../domain/timeline.types";
import {
    TIMELINE_APPEARANCE_COLORS,
    TIMELINE_MARKER_ICON_OPTIONS,
    TimelineEventGlyph,
    resolveTimelineAppearance,
    timelineAppearanceSemanticKey,
    timelineCategoryLabel,
    timelineQuickEmojiOptions,
    type TimelineAppearancePreferences,
    type TimelineMarkerIconKey,
    type TimelineMarkerPreference,
} from "./timeline.appearance";

const FiCheckIcon = FiCheck as React.FC<{ className?: string }>;
const FiRefreshCwIcon = FiRefreshCw as React.FC<{ className?: string }>;
const FiSmileIcon = FiSmile as React.FC<{ className?: string }>;
const FiXIcon = FiX as React.FC<{ className?: string }>;

type TimelineAppearancePanelProps = {
    event: MepaTimelineExperienceEvent;
    preferences: TimelineAppearancePreferences;
    onUpdate: (event: MepaTimelineExperienceEvent, patch: TimelineMarkerPreference) => void;
    onReset: (event: MepaTimelineExperienceEvent) => void;
    onClose?: () => void;
};

/**
 * Versioned, local presentation preferences. Business semantics never change:
 * only marker color/glyph are customized, keyed by the stable semantic key.
 */
export function TimelineAppearancePanel({
    event,
    preferences,
    onUpdate,
    onReset,
    onClose,
}: TimelineAppearancePanelProps) {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const semanticKey = timelineAppearanceSemanticKey(event);
    const preference = preferences.bySemanticKey[semanticKey] ?? {};
    const appearance = useMemo(() => resolveTimelineAppearance(event, preferences), [event, preferences]);
    const quickEmojis = useMemo(() => timelineQuickEmojiOptions(), []);

    const selectIcon = (iconKey: TimelineMarkerIconKey) => {
        onUpdate(event, { iconKey, emoji: null });
    };

    return (
        <div className="w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl nex-op-menu-surface">
            <div className="nex-op-menu-group border-b nex-op-border px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl shadow-lg ${appearance.node}`}>
                            <TimelineEventGlyph appearance={appearance} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{event.title}</p>
                            <p className="mt-0.5 truncate text-xs nex-op-muted">
                                {timelineCategoryLabel(appearance.category)} · {semanticKey}
                            </p>
                        </div>
                    </div>
                    {onClose ? (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Chiudi personalizzazione"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full nex-op-menu-action nex-op-focus transition"
                        >
                            <FiXIcon />
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="max-h-[min(620px,calc(100vh-48px))] space-y-5 overflow-y-auto bg-transparent p-4 scrollbar-thin nex-op-timeline-scroll">
                <section>
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">Colore indicatore</h4>
                            <p className="mt-1 text-xs nex-op-muted">Dai il colore che preferisci all’evento della gara.</p>
                        </div>
                    </div>
                    <div className="mt-3 grid grid-cols-5 gap-2">
                        {TIMELINE_APPEARANCE_COLORS.map((theme) => {
                            const selected = (preference.color ?? appearance.color) === theme.color;
                            return (
                                <button
                                    key={theme.color}
                                    type="button"
                                    onClick={() => onUpdate(event, { color: theme.color })}
                                    aria-label={`Usa colore ${theme.label}`}
                                    aria-pressed={selected}
                                    title={theme.label}
                                    className={`relative grid h-10 place-items-center rounded-xl border transition nex-op-timeline-swatch nex-op-focus ${theme.node} ${theme.nodeHover} ${selected ? "scale-[1.04]" : "opacity-80 hover:opacity-100"}`}
                                >
                                    {selected ? <FiCheckIcon className="h-4 w-4" /> : <span className="h-2.5 w-2.5 rounded-full bg-current" />}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section>
                    <h4 className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">Icone</h4>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                        <button
                            type="button"
                            onClick={() => selectIcon("AUTO")}
                            aria-pressed={!preference.iconKey && !preference.emoji}
                            className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition nex-op-timeline-option nex-op-focus"
                        >
                            <TimelineEventGlyph appearance={{ ...appearance, emoji: null }} className="h-5 w-5" />
                            <span className="text-[10px] font-semibold">Automatico</span>
                        </button>
                        {TIMELINE_MARKER_ICON_OPTIONS.map((option) => {
                            const optionAppearance = { ...appearance, emoji: null, iconKey: option.key };
                            const selected = preference.iconKey === option.key && !preference.emoji;
                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    onClick={() => selectIcon(option.key)}
                                    aria-label={`Usa icona ${option.label}`}
                                    aria-pressed={selected}
                                    className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition nex-op-timeline-option nex-op-focus"
                                >
                                    <TimelineEventGlyph appearance={optionAppearance} className="h-5 w-5" />
                                    <span className="line-clamp-1 text-[10px] font-semibold">{option.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section>
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] nex-op-secondary">Emoji</h4>
                            <p className="mt-1 text-xs nex-op-muted">Sostituisce l’icona mantenendo colore e significato dell’evento.</p>
                        </div>
                        <FDButton
                            variant="outline"
                            color="dark"
                            size="xs"
                            radius="xl"
                            onClick={() => setShowEmojiPicker((value) => !value)}
                            icon={<FiSmileIcon />}
                        >
                            {showEmojiPicker ? "Riduci" : "Tutte"}
                        </FDButton>
                    </div>
                    <div className="mt-3 grid grid-cols-8 gap-1.5">
                        {quickEmojis.map((emoji) => {
                            const selected = preference.emoji === emoji;
                            return (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => onUpdate(event, { emoji, iconKey: "AUTO" })}
                                    aria-label={`Usa emoji ${emoji}`}
                                    aria-pressed={selected}
                                    className="grid h-9 place-items-center rounded-lg border text-lg transition nex-op-timeline-option nex-op-focus"
                                >
                                    {emoji}
                                </button>
                            );
                        })}
                    </div>
                    {showEmojiPicker ? (
                        <div className="mt-3 overflow-hidden rounded-xl border nex-op-border nex-op-menu-surface">
                            <SimpleEmojiPicker
                                appearance="system"
                                onEmojiClick={({ emoji }: { emoji: string }) => {
                                    onUpdate(event, { emoji, iconKey: "AUTO" });
                                    setShowEmojiPicker(false);
                                }}
                            />
                        </div>
                    ) : null}
                </section>

                <div className="flex items-center justify-between gap-3 border-t nex-op-border pt-4">
                    <p className="max-w-[210px] text-[11px] leading-4 nex-op-muted">
                        La preferenza è locale, versionata e applicata agli eventi con la stessa chiave semantica.
                    </p>
                    <FDButton
                        variant="ghost"
                        color="dark"
                        size="xs"
                        radius="xl"
                        onClick={() => onReset(event)}
                        icon={<FiRefreshCwIcon />}
                    >
                        Ripristina
                    </FDButton>
                </div>
            </div>
        </div>
    );
}

export default TimelineAppearancePanel;
