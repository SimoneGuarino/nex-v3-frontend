import React, { useEffect, useRef, useState } from "react";
import type { IconType } from "react-icons";
import { FiArchive, FiFile, FiFileText, FiGrid, FiImage } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import { formatWorkplaneDate } from "../presentation";
import type { WorkplaneAttachment } from "../types";
import { getAttachmentPreviewFormat } from "../attachmentPreview";
import { getWorkplaneAttachmentType, type WorkplaneAttachmentType } from "../attachmentType";
import AttachmentPreviewDialog from "./AttachmentPreviewDialog";
import WorkplanePerson from "./WorkplanePerson";

interface Props { taskId: string; canUpload: boolean; onChanged: () => void }
const MAX_CLIENT_UPLOAD_BYTES = 100 * 1024 * 1024; // Technical ceiling; stricter policy belongs to Logistics.
const ALLOWED_EXTENSIONS = /\.(pdf|png|jpg|jpeg)$/i;
const formatBytes = (size: number) => `${(size / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 })} KiB`;
const attachmentIcons: Record<WorkplaneAttachmentType, { label: string; icon: IconType; tone: string }> = {
    pdf: { label: "PDF", icon: FiFileText, tone: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" },
    image: { label: "Immagine", icon: FiImage, tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" },
    document: { label: "Documento", icon: FiFileText, tone: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" },
    spreadsheet: { label: "Foglio di calcolo", icon: FiGrid, tone: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300" },
    archive: { label: "Archivio", icon: FiArchive, tone: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
    other: { label: "File", icon: FiFile, tone: "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-slate-300" },
};

/** Private-file adapter: no static URL, no multipart buffering and no public filesystem path. */
export default function AttachmentsTab({ taskId, canUpload, onChanged }: Props) {
    const [items, setItems] = useState<WorkplaneAttachment[]>([]);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [moreLoading, setMoreLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [previewSelection, setPreviewSelection] = useState<{ taskId: string; attachment: WorkplaneAttachment } | null>(null);
    const [error, setError] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [revision, setRevision] = useState(0);
    const key = useRef(crypto.randomUUID());
    const fileInput = useRef<HTMLInputElement | null>(null);
    const activeUpload = useRef(false);
    const cursorBusy = useRef(false);
    const cursorAbort = useRef<AbortController | null>(null);
    const uploadAbort = useRef<AbortController | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        setItems([]); setNextCursor(null); setLoading(true); setError("");
        setPreviewSelection(null);
        workplaneApi.attachments(taskId, null, controller.signal)
            .then((page) => {
                if (!controller.signal.aborted) { setItems(page.items); setNextCursor(page.nextCursor); }
            })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => { controller.abort(); cursorAbort.current?.abort(); uploadAbort.current?.abort(); };
    }, [taskId, revision]);

    const loadMore = async () => {
        if (!nextCursor || cursorBusy.current || loading) return;
        cursorBusy.current = true; setMoreLoading(true); setError("");
        const controller = new AbortController(); cursorAbort.current = controller;
        try {
            const page = await workplaneApi.attachments(taskId, nextCursor, controller.signal);
            if (controller.signal.aborted) return;
            setItems((previous) => {
                const seen = new Set(previous.map((item) => item.id));
                return [...previous, ...page.items.filter((item) => !seen.has(item.id))];
            });
            setNextCursor(page.nextCursor);
        } catch (reason) { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); }
        finally {
            cursorBusy.current = false;
            if (!controller.signal.aborted) setMoreLoading(false);
            if (cursorAbort.current === controller) cursorAbort.current = null;
        }
    };

    const upload = async () => {
        if (!canUpload || !file || activeUpload.current) return;
        if (!file.size || file.size > MAX_CLIENT_UPLOAD_BYTES || !ALLOWED_EXTENSIONS.test(file.name)) {
            setError("Seleziona un file PDF, PNG o JPEG non vuoto (limite tecnico 100 MiB; si applica anche il limite del server).");
            return;
        }
        const controller = new AbortController(); uploadAbort.current = controller;
        activeUpload.current = true; setBusy(true); setError("");
        try {
            await workplaneApi.uploadAttachment(taskId, file, key.current, controller.signal);
            if (controller.signal.aborted) return;
            setFile(null); if (fileInput.current) fileInput.current.value = "";
            key.current = crypto.randomUUID();
            setRevision((value) => value + 1); onChanged();
        } catch (reason) {
            if (!controller.signal.aborted) {
                setError(normalizeWorkplaneError(reason));
                if ((reason as { status?: number })?.status === 409) onChanged();
            }
        } finally {
            activeUpload.current = false;
            if (!controller.signal.aborted) setBusy(false);
            if (uploadAbort.current === controller) uploadAbort.current = null;
        }
    };

    const download = async (attachment: WorkplaneAttachment) => {
        if (downloadingId) return;
        setDownloadingId(attachment.id); setError("");
        try {
            const blob = await workplaneApi.downloadAttachment(attachment.id);
            const url = URL.createObjectURL(blob);
            try {
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = attachment.name; // Metadata from authenticated Logistics response, never a path.
                anchor.style.display = "none";
                document.body.appendChild(anchor);
                try { anchor.click(); } finally { anchor.remove(); }
            } finally {
                // Revoking after the click task allows the browser to start its download.
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        } catch (reason) { setError(normalizeWorkplaneError(reason)); }
        finally { setDownloadingId(null); }
    };

    const selectedPreview = previewSelection?.taskId === taskId ? previewSelection.attachment : null;

    return (
        <section aria-label="Allegati della pratica" className="space-y-4">
            {canUpload && (
                <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-neutral-800 p-3">
                    <label htmlFor="workplane-upload" className="block text-sm font-medium">Carica un allegato</label>
                    <input id="workplane-upload" ref={fileInput} type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={busy}
                        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:px-3 file:py-2 file:bg-sky-100 dark:file:bg-sky-900"
                        onChange={(event) => {
                            if (busy) return;
                            setFile(event.target.files?.[0] ?? null);
                            key.current = crypto.randomUUID(); setError("");
                        }} />
                    <p className="text-xs text-slate-500">PDF, PNG e JPEG. Il server verifica il formato reale e applica il limite configurato.</p>
                    <div className="flex justify-end">
                        <FDButton asMotion={false} color="primary" size="sm" disabled={!file} loading={busy}
                            onClick={() => void upload()}>Carica file</FDButton>
                    </div>
                </div>
            )}
            {error && !selectedPreview && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {loading && <p role="status" className="text-sm text-slate-500">Caricamento allegati...</p>}
            {!loading && !items.length && !error && <p className="text-sm text-slate-500">Nessun allegato presente.</p>}
            <ul className="space-y-2">
                {items.map((attachment) => {
                    const visual = attachmentIcons[getWorkplaneAttachmentType(attachment.name, attachment.mime)];
                    const FileIcon = visual.icon;
                    return <li key={attachment.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-neutral-700 p-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span role="img" aria-label={`Tipo file: ${visual.label}`} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${visual.tone}`}>
                                <FileIcon className="h-6 w-6" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold text-slate-900 dark:text-neutral-100" title={attachment.name}>{attachment.name}</p>
                                <p className="mt-0.5 text-xs text-slate-500">{formatBytes(attachment.sizeBytes)} · {formatWorkplaneDate(attachment.createdAt)}</p>
                                <div className="mt-2"><WorkplanePerson user={attachment.uploader} compact /></div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {getAttachmentPreviewFormat(attachment.mime) && (
                                <FDButton asMotion={false} variant="outline" color="primary" size="sm"
                                    onClick={() => { setError(""); setPreviewSelection({ taskId, attachment }); }}>Anteprima</FDButton>
                            )}
                            <FDButton asMotion={false} variant="outline" size="sm" loading={downloadingId === attachment.id}
                                disabled={Boolean(downloadingId)} onClick={() => void download(attachment)}>Scarica</FDButton>
                        </div>
                    </li>;
                })}
            </ul>
            {nextCursor && <FDButton asMotion={false} variant="outline" size="sm" loading={moreLoading}
                onClick={() => void loadMore()}>Carica altri allegati</FDButton>}
            {!canUpload && <p className="text-xs text-slate-500">Caricamento disabilitato: pratica chiusa o azione non consentita.</p>}
            {selectedPreview && (
                <AttachmentPreviewDialog key={selectedPreview.id} attachment={selectedPreview}
                    onClose={() => { setPreviewSelection(null); setError(""); }}
                    onDownload={() => void download(selectedPreview)} downloading={downloadingId === selectedPreview.id}
                    downloadError={error} />
            )}
        </section>
    );
}
