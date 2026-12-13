import React, { useEffect, useMemo, useState } from "react";
import { FiTag } from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import type { MepaDocumentTag, MepaTenderDocument } from "../../types";
import { documentTagColorClass } from "./documentTags";

type Props = {
    open: boolean;
    document: MepaTenderDocument | null;
    tags: MepaDocumentTag[];
    busy?: boolean;
    onClose: () => void;
    onSave: (tagIds: string[]) => Promise<void> | void;
};

export function DocumentTagsDialog({ open, document, tags, busy, onClose, onSave }: Props) {
    const [selected, setSelected] = useState<string[]>([]);
    useEffect(() => {
        if (open) setSelected(Array.isArray(document?.workspaceMetadata?.tagIds) ? document!.workspaceMetadata!.tagIds! : []);
    }, [document, open]);
    const activeTags = useMemo(() => tags.filter((tag) => tag.active || selected.includes(tag.tagId)), [selected, tags]);

    return (
        <FDDialog open={open} onClose={onClose} title={`Tag · ${document?.originalFileName ?? document?.documentTitle ?? "Documento"}`} titleIcon={<FiTag />} size="lg" confirmText="Salva tag" onConfirm={() => void onSave(selected)} loading={busy}>
            <p className="mb-4 text-xs leading-5 text-slate-500 dark:text-neutral-400">I tag organizzano il fascicolo ma non modificano il corpus AI, la classificazione semantica o la pipeline della gara.</p>
            <div className="grid gap-2 sm:grid-cols-2">
                {activeTags.map((tag) => {
                    const checked = selected.includes(tag.tagId);
                    return (
                        <label key={tag.tagId} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${checked ? "border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20" : "border-slate-100 hover:bg-slate-50 dark:border-neutral-800 dark:hover:bg-neutral-900"}`}>
                            <input type="checkbox" checked={checked} disabled={!tag.active} onChange={() => setSelected((current) => checked ? current.filter((id) => id !== tag.tagId) : [...current, tag.tagId].slice(0, 12))} />
                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-black ${documentTagColorClass[tag.color]}`}>{tag.label}{!tag.active ? " · archiviato" : ""}</span>
                        </label>
                    );
                })}
            </div>
        </FDDialog>
    );
}
