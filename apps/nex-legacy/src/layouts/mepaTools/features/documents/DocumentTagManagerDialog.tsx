import React, { useEffect, useMemo, useState } from "react";
import { FiArchive, FiPlus, FiTag } from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import type { MepaDocumentTag, MepaDocumentTagColor } from "../../types";
import { documentTagColorClass } from "./documentTags";
import { FDColorPicker } from "./FDColorPicker";

type Props = {
    open: boolean;
    tags: MepaDocumentTag[];
    busy?: boolean;
    onClose: () => void;
    onCreate: (input: { label: string; color: MepaDocumentTagColor }) => Promise<void> | void;
    onUpdate: (tag: MepaDocumentTag, input: { label: string; color: MepaDocumentTagColor }) => Promise<void> | void;
    onArchive: (tag: MepaDocumentTag) => Promise<void> | void;
};

export function DocumentTagManagerDialog({ open, tags, busy, onClose, onCreate, onUpdate, onArchive }: Props) {
    const [drafts, setDrafts] = useState<Record<string, { label: string; color: MepaDocumentTagColor }>>({});
    const [newLabel, setNewLabel] = useState("");
    const [newColor, setNewColor] = useState<MepaDocumentTagColor>("neutral");

    useEffect(() => {
        if (!open) return;
        setDrafts(Object.fromEntries(tags.map((tag) => [tag.tagId, { label: tag.label, color: tag.color }])));
        setNewLabel("");
        setNewColor("neutral");
    }, [open, tags]);

    const visibleTags = useMemo(() => tags.filter((tag) => tag.kind === "SYSTEM" || tag.active), [tags]);

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Configura tag documenti"
            titleIcon={<FiTag />}
            size="2xl"
            hideActions
            disableBackdropClose={Boolean(busy)}
            className="overflow-visible"
        >
            <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-black nex-op-text">Organizza il fascicolo</p>
                        <p className="mt-1 max-w-xl text-xs leading-5 nex-op-muted">
                            Personalizza nome e colore dei tag della gara. I tag aiutano l&apos;organizzazione del workspace e non modificano l&apos;analisi AI.
                        </p>
                    </div>
                </div>

                <div className="rounded-2xl border nex-op-profile-accent-border nex-op-interview-active-bg p-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.08em] nex-op-accent">Nuovo tag</p>
                            <p className="mt-0.5 text-[11px] nex-op-muted">Crea un&apos;etichetta personalizzata per questa gara.</p>
                        </div>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
                        <FDInput
                            value={newLabel}
                            onChange={(e) => setNewLabel(String(e.target.value))}
                            maxLength={60}
                            placeholder="Es. Da quotare, Urgente, Fornitore verificato"
                            size="sm"
                            radius="xl"
                            color="neutral"
                            fullWidth
                            animatedLabel={false}
                        />
                        <FDColorPicker value={newColor} onChange={setNewColor} disabled={busy} ariaLabel="Colore del nuovo tag" />
                        <FDButton
                            size="sm"
                            radius="xl"
                            color="primary"
                            icon={<FiPlus />}
                            disabled={!newLabel.trim() || busy}
                            onClick={() => void onCreate({ label: newLabel.trim(), color: newColor })}
                        >
                            Aggiungi
                        </FDButton>
                    </div>
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between px-1">
                        <div>
                            <p className="text-xs font-black uppercase tracking-[0.08em] nex-op-muted">Tag disponibili</p>
                            <p className="mt-0.5 text-[11px] nex-op-muted">{visibleTags.length} tag nella gara</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {visibleTags.map((tag) => {
                            const draft = drafts[tag.tagId] ?? { label: tag.label, color: tag.color };
                            const changed = draft.label.trim() !== tag.label || draft.color !== tag.color;
                            return (
                                <div
                                    key={tag.tagId}
                                    className="grid gap-2.5 rounded-2xl border nex-op-border nex-op-panel-surface p-3 transition-shadow hover:shadow-sm sm:grid-cols-[minmax(130px,0.65fr)_minmax(190px,1fr)_auto_auto] sm:items-center"
                                >
                                    <div className="min-w-0">
                                        <span className={`inline-flex max-w-full truncate rounded-full border px-2.5 py-1 text-[11px] font-black ${documentTagColorClass[draft.color]}`}>
                                            {draft.label.trim() || tag.label}
                                        </span>
                                        <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.06em] nex-op-muted">
                                            {tag.kind === "SYSTEM" ? "Standard gara" : "Personalizzato"}
                                        </p>
                                    </div>

                                    <FDInput
                                        value={draft.label}
                                        onChange={(e) => setDrafts((current) => ({ ...current, [tag.tagId]: { ...draft, label: String(e.target.value) } }))}
                                        maxLength={60}
                                        size="sm"
                                        radius="xl"
                                        color="neutral"
                                        fullWidth
                                        animatedLabel={false}
                                    />

                                    <FDColorPicker
                                        value={draft.color}
                                        onChange={(color) => setDrafts((current) => ({ ...current, [tag.tagId]: { ...draft, color } }))}
                                        disabled={busy}
                                        ariaLabel={`Colore del tag ${draft.label || tag.label}`}
                                    />

                                    <div className="flex items-center justify-end gap-1.5">
                                        <FDButton
                                            size="sm"
                                            radius="xl"
                                            variant="outline"
                                            color="primary"
                                            disabled={!changed || !draft.label.trim() || busy}
                                            onClick={() => void onUpdate(tag, { label: draft.label.trim(), color: draft.color })}
                                        >
                                            Salva
                                        </FDButton>
                                        {tag.kind === "CUSTOM" ? (
                                            <FDButton
                                                size="sm"
                                                radius="xl"
                                                variant="ghost"
                                                color="error"
                                                icon={<FiArchive />}
                                                disabled={busy}
                                                dataTooltipContent="Archivia tag"
                                                aria-label={`Archivia ${tag.label}`}
                                                onClick={() => void onArchive(tag)}
                                            />
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </FDDialog>
    );
}
