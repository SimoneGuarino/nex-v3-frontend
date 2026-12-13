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
        <div className="w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl bg-transparent text-white">
            <div className={`bg-gradient-to-r ${appearance.gradient} px-4 py-4 text-white`}>
                <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 text-xl shadow-lg backdrop-blur">
                            <TimelineEventGlyph appearance={appearance} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{event.title}</p>
                            <p className="mt-0.5 truncate text-xs text-white/75">
                                {timelineCategoryLabel(appearance.category)} · {semanticKey}
                            </p>
                        </div>
                    </div>
                    {onClose ? (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Chiudi personalizzazione"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            <FiXIcon />
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="max-h-[min(620px,calc(100vh-48px))] space-y-5 overflow-y-auto bg-transparent p-4 scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent">
                <section>
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-300">Colore indicatore</h4>
                            <p className="mt-1 text-xs text-neutral-400">Dai il colore che preferisci all’evento della gara.</p>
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
                                    className={`relative grid h-10 place-items-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#161616] ${theme.node} ${theme.nodeHover} ${selected ? "scale-[1.04] border-white/80 ring-2 ring-white/25" : "border-transparent opacity-80 hover:opacity-100"}`}
                                >
                                    {selected ? <FiCheckIcon className="h-4 w-4" /> : <span className="h-2.5 w-2.5 rounded-full bg-white/70" />}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section>
                    <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-300">Icone</h4>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                        <button
                            type="button"
                            onClick={() => selectIcon("AUTO")}
                            aria-pressed={!preference.iconKey && !preference.emoji}
                            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${!preference.iconKey && !preference.emoji ? "border-sky-400/70 bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/20" : "border-white/10 bg-white/[0.03] text-neutral-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"}`}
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
                                    className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${selected ? "border-white/25 bg-white/10 text-white ring-1 ring-white/10" : "border-white/10 bg-white/[0.03] text-neutral-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white"}`}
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
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-300">Emoji</h4>
                            <p className="mt-1 text-xs text-neutral-400">Sostituisce l’icona mantenendo colore e significato dell’evento.</p>
                        </div>
                        <FDButton
                            variant="outline"
                            color="dark"
                            size="xs"
                            radius="xl"
                            onClick={() => setShowEmojiPicker((value) => !value)}
                            icon={<FiSmileIcon />}
                            className="border-white/15 bg-white/[0.04] text-neutral-200 hover:bg-white/[0.1]"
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
                                    className={`grid h-9 place-items-center rounded-lg border text-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${selected ? "border-white/25 bg-white/10 ring-1 ring-white/10" : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.08]"}`}
                                >
                                    {emoji}
                                </button>
                            );
                        })}
                    </div>
                    {showEmojiPicker ? (
                        <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#111111]">
                            <SimpleEmojiPicker
                                appearance="dark"
                                onEmojiClick={({ emoji }: { emoji: string }) => {
                                    onUpdate(event, { emoji, iconKey: "AUTO" });
                                    setShowEmojiPicker(false);
                                }}
                            />
                        </div>
                    ) : null}
                </section>

                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <p className="max-w-[210px] text-[11px] leading-4 text-neutral-500">
                        La preferenza è locale, versionata e applicata agli eventi con la stessa chiave semantica.
                    </p>
                    <FDButton
                        variant="ghost"
                        color="dark"
                        size="xs"
                        radius="xl"
                        onClick={() => onReset(event)}
                        icon={<FiRefreshCwIcon />}
                        className="text-neutral-300 hover:bg-white/[0.08] hover:text-white"
                    >
                        Ripristina
                    </FDButton>
                </div>
            </div>
        </div>
    );
}

export default TimelineAppearancePanel;
