import React, { useEffect, useState } from "react";
import { FiDownload, FiEye, FiX } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { openAttachmentPreview } from "../attachmentPreview";
import type { OpenedAttachmentPreview } from "../attachmentPreview";
import { normalizeWorkplaneError } from "../query";
import type { WorkplaneAttachment } from "../types";

interface Props {
    attachment: WorkplaneAttachment;
    onClose: () => void;
    onDownload: () => void;
    downloading: boolean;
    downloadError: string;
}

/** Read-only private preview. Unmounting aborts the GET and releases its object URL. */
export default function AttachmentPreviewDialog({ attachment, onClose, onDownload, downloading, downloadError }: Props) {
    const [preview, setPreview] = useState<OpenedAttachmentPreview | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const { id, mime } = attachment;

    useEffect(() => {
        const controller = new AbortController();
        let objectUrl: string | null = null;
        setPreview(null); setError(""); setLoading(true);
        openAttachmentPreview({ id, mime }, controller.signal)
            .then((result) => {
                if (!result) return;
                objectUrl = result.url;
                if (controller.signal.aborted) {
                    URL.revokeObjectURL(objectUrl);
                    objectUrl = null;
                    return;
                }
                setPreview(result);
            })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [id, mime]);

    // This dialog is opened over the task-detail FDDialog. Capture Escape so it closes
    // only the preview, rather than also triggering the parent dialog's document handler.
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopImmediatePropagation();
            onClose();
        };
        document.addEventListener("keydown", handleEscape, true);
        return () => document.removeEventListener("keydown", handleEscape, true);
    }, [onClose]);

    return (
        <FDDialog open onClose={onClose} size="full" className="max-w-[1180px]" hideActions
            title={<span className="break-all">Anteprima: {attachment.name}</span>} titleIcon={<FiEye />}>
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="break-all text-xs text-slate-500">{attachment.mime} · {(attachment.sizeBytes / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 })} KiB</p>
                    <div className="flex flex-wrap gap-2">
                        <FDButton asMotion={false} size="sm" variant="outline" color="primary" icon={<FiDownload />}
                            loading={downloading} disabled={downloading} onClick={onDownload}>Scarica originale</FDButton>
                        <FDButton asMotion={false} size="sm" variant="outline" color="neutral" icon={<FiX />}
                            onClick={onClose}>Chiudi</FDButton>
                    </div>
                </div>
                {downloadError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{downloadError}</p>}
                {loading && <div role="status" className="flex min-h-[320px] items-center justify-center text-sm text-slate-500">Caricamento anteprima...</div>}
                {!loading && error && <div role="alert" className="flex min-h-[220px] items-center justify-center text-center text-sm text-red-600 dark:text-red-400">{error}</div>}
                {!loading && !error && !preview && <p role="status" className="py-8 text-center text-sm text-slate-500">Anteprima non disponibile. Puoi scaricare il file originale.</p>}
                {preview?.kind === "pdf" && (
                    <iframe title={`Anteprima PDF: ${attachment.name}`} src={preview.url}
                        className="h-[68vh] min-h-[320px] w-full rounded-xl border border-slate-200 bg-white dark:border-neutral-700" />
                )}
                {preview?.kind === "image" && (
                    <div className="flex min-h-[240px] max-h-[68vh] items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-neutral-700 dark:bg-neutral-950">
                        <img src={preview.url} alt={`Anteprima di ${attachment.name}`} className="max-h-[64vh] max-w-full object-contain" />
                    </div>
                )}
            </div>
        </FDDialog>
    );
}
