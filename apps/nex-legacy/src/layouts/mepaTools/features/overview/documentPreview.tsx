import React from "react";
import { FiAlertTriangle, FiArchive, FiCheckCircle, FiCode, FiFile, FiFileText, FiGrid, FiImage, FiTrash2 } from "react-icons/fi";
import type { MepaTenderDocument } from "../../types";
import { isTenderCorpusWorkspaceDocument } from "../../utils/workspaceDocuments";
import { formatDate, formatFileSize } from "../../utils/formatters";
import { documentStatusBadgeClass } from "../../utils/status";

type DocumentVisualTone = "red" | "blue" | "emerald" | "teal" | "amber" | "purple" | "violet" | "slate";

type DocumentVisual = {
    extension: string;
    label: string;
    tone: DocumentVisualTone;
    Icon: React.ComponentType<{ className?: string }>;
};

/**
 * Design-token map for file visual identity.
 *
 * Keeping color classes centralized prevents scattered Tailwind strings and makes
 * it easy to add new extensions without touching the row rendering logic.
 */
const DOCUMENT_VISUAL_TONE_CLASSES: Record<DocumentVisualTone, { shell: string; icon: string; badge: string }> = {
    red: {
        shell: "nex-op-status-danger",
        icon: "nex-op-danger",
        badge: "nex-op-status-danger",
    },
    blue: {
        shell: "nex-op-status-info",
        icon: "nex-op-info",
        badge: "nex-op-status-info",
    },
    emerald: {
        shell: "nex-op-status-success",
        icon: "nex-op-panel-success-text",
        badge: "nex-op-status-success",
    },
    teal: {
        shell: "nex-op-document-type-core",
        icon: "nex-op-product-core-text",
        badge: "nex-op-document-type-core",
    },
    amber: {
        shell: "nex-op-status-warning",
        icon: "nex-op-warning",
        badge: "nex-op-status-warning",
    },
    purple: {
        shell: "nex-op-status-neutral",
        icon: "nex-op-secondary",
        badge: "nex-op-status-neutral",
    },
    violet: {
        shell: "nex-op-status-neutral",
        icon: "nex-op-secondary",
        badge: "nex-op-status-neutral",
    },
    slate: {
        shell: "nex-op-status-neutral",
        icon: "nex-op-secondary",
        badge: "nex-op-status-neutral",
    },
};

/** Normalizes backend counters that may arrive as string, number or undefined. */
function compactCount(value: unknown, fallback = 0) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
}

/** Returns a lowercase extension without the leading dot. */
function normalizeExtension(value?: string | null) {
    return String(value ?? "").trim().replace(/^\./, "").toLowerCase();
}

/**
 * Selects the most human-readable filename available.
 *
 * The fallback chain is intentionally defensive because historical documents can
 * be stored with different metadata depending on upload version or migration path.
 */
function getDocumentFileName(doc: MepaTenderDocument) {
    return String(doc.documentTitle ?? doc.originalFileName ?? doc.normalizedFileName ?? doc.storageKey ?? doc.documentId ?? doc._id ?? "Documento gara").trim();
}

/**
 * Best-effort extension inference for documents without a file suffix.
 *
 * This is presentation-only: it never changes the persisted document metadata.
 */
function getExtensionFromMimeType(mimeType?: string | null) {
    const normalized = String(mimeType ?? "").toLowerCase();
    if (!normalized) return "";
    if (normalized.includes("pdf")) return "pdf";
    if (normalized.includes("spreadsheet") || normalized.includes("excel")) return "xlsx";
    if (normalized.includes("csv")) return "csv";
    if (normalized.includes("word") || normalized.includes("officedocument.wordprocessing")) return "docx";
    if (normalized.includes("zip") || normalized.includes("compressed")) return "zip";
    if (normalized.includes("xml")) return "xml";
    if (normalized.includes("image/")) return normalized.split("/")[1] ?? "image";
    if (normalized.includes("plain")) return "txt";
    return "";
}

/**
 * Resolves the extension used by the Overview icon/badge.
 *
 * Order matters: explicit filenames are more reliable than MIME type, while MIME
 * type is a safe fallback for object-storage keys that do not include suffixes.
 */
export function getTenderDocumentExtension(doc: MepaTenderDocument) {
    const candidates = [doc.originalFileName, doc.normalizedFileName, doc.documentTitle, doc.storageKey]
        .map((value) => String(value ?? ""))
        .filter(Boolean);

    for (const candidate of candidates) {
        const cleanCandidate = candidate.split(/[?#]/)[0] ?? "";
        const match = cleanCandidate.match(/\.([a-zA-Z0-9]{2,8})$/);
        if (match?.[1]) return normalizeExtension(match[1]);
    }

    return getExtensionFromMimeType(doc.mimeType);
}

/** Maps a tender document to its icon, label and color tone. */
export function getTenderDocumentVisual(doc: MepaTenderDocument): DocumentVisual {
    const extension = getTenderDocumentExtension(doc);
    if (["pdf"].includes(extension)) return { extension, label: "PDF", tone: "red", Icon: FiFileText };
    if (["doc", "docx", "rtf", "odt"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "blue", Icon: FiFileText };
    if (["xls", "xlsx", "xlsm", "ods"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "emerald", Icon: FiGrid };
    if (["csv"].includes(extension)) return { extension, label: "CSV", tone: "teal", Icon: FiGrid };
    if (["zip", "rar", "7z"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "amber", Icon: FiArchive };
    if (["png", "jpg", "jpeg", "webp", "gif", "tif", "tiff"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "purple", Icon: FiImage };
    if (["xml", "json", "html", "htm"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "violet", Icon: FiCode };
    if (["txt", "log"].includes(extension)) return { extension, label: extension.toUpperCase(), tone: "slate", Icon: FiFileText };
    return { extension: extension || "file", label: extension ? extension.toUpperCase() : "FILE", tone: "slate", Icon: FiFile };
}

/** Determines whether the document is usable by downstream AI/RAG workflows. */
export function isTenderDocumentProcessed(doc: MepaTenderDocument) {
    return Boolean(doc.processedByAgents || String(doc.processingStatus ?? "").toUpperCase() === "PROCESSED");
}

/** Reads chunk counts from all known response shapes produced by service-ai. */
export function getTenderDocumentChunks(doc: MepaTenderDocument) {
    return compactCount(doc.chunkCount ?? doc.extraction?.indexedChunks ?? doc.extraction?.chunkCount, 0);
}

/** Timestamp used for stable latest-documents sorting. */
export function getTenderDocumentTimestamp(doc: MepaTenderDocument) {
    const raw = doc.uploadedAt ?? doc.createdAt ?? doc.updatedAt ?? "";
    const value = raw ? new Date(raw).getTime() : 0;
    return Number.isFinite(value) ? value : 0;
}

/**
 * Returns the most recent active documents for the compact Overview card.
 *
 * Deleted/superseded documents stay available in the full document registry, but
 * the Overview should focus on the current operational evidence set.
 */
export function getLatestActiveTenderDocuments(source: MepaTenderDocument[] = [], limit = 5): MepaTenderDocument[] {
    return [...source]
        .filter((doc) => isTenderCorpusWorkspaceDocument(doc) && !["DELETED", "SUPERSEDED"].includes(String(doc.processingStatus ?? "").toUpperCase()))
        .sort((a, b) => getTenderDocumentTimestamp(b) - getTenderDocumentTimestamp(a))
        .slice(0, limit);
}

/** Human label for the processing badge shown in compact rows. */
function getProcessingLabel(status: string, processed: boolean) {
    if (processed) return "Elaborato";
    if (status === "PROCESSING") return "In corso";
    if (status === "FAILED") return "Errore";
    if (status === "UPLOADED") return "Caricato";
    return status || "N.D.";
}

/** Small file-icon atom used by every Overview document row. */
function DocumentFileIcon({ visual }: { visual: DocumentVisual }) {
    const toneClasses = DOCUMENT_VISUAL_TONE_CLASSES[visual.tone];
    const Icon = visual.Icon;

    return (
        <div className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${toneClasses.shell}`} aria-hidden="true">
            <Icon className={`h-5 w-5 ${toneClasses.icon}`} />
            <span className={`absolute -bottom-1 left-1/2 max-w-[42px] -translate-x-1/2 truncate rounded-md px-1.5 py-0.5 text-[9px] font-black leading-none ring-1 ${toneClasses.badge}`}>
                {visual.label}
            </span>
        </div>
    );
}

/**
 * Compact responsive document preview row for the tender overview.
 *
 * Status and chunk badges are intentionally rendered below the file metadata on
 * narrow cards. This preserves filename readability on constrained layouts and
 * avoids the badge cluster stealing horizontal space from the primary content.
 */
export const OverviewDocumentPreviewRow = React.memo(function OverviewDocumentPreviewRow({ _key, doc, onDelete, loading }: { _key: string; doc: MepaTenderDocument; onDelete?: (documentId: string) => void; loading?: string | null }) {
    // All values below are derived once per row render to keep JSX readable and
    // prevent repeating defensive fallback logic in multiple markup locations.
    const status = String(doc.processingStatus ?? "UPLOADED").toUpperCase();
    const processed = isTenderDocumentProcessed(doc);
    const chunks = getTenderDocumentChunks(doc);
    const documentId = doc.documentId ?? doc._id ?? "";
    const isDeleting = Boolean(documentId && loading === `document-delete-${documentId}`);
    const visual = getTenderDocumentVisual(doc);
    const fileName = getDocumentFileName(doc);
    const processingLabel = getProcessingLabel(status, processed);

    return (
        <article key={_key} className="group px-3 py-3 transition nex-op-hover">
            <div className="flex min-w-0 items-start gap-3">
                <DocumentFileIcon visual={visual} />

                <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex min-w-0 items-start gap-2">
                        {processed ? <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 nex-op-panel-success-text" aria-hidden="true" /> : <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 nex-op-warning" aria-hidden="true" />}
                        <p className="min-w-0 flex-1 truncate text-sm font-black nex-op-text" title={fileName}>{fileName}</p>
                    </div>

                    <div className="mt-1 grid min-w-0 gap-1 text-xs nex-op-secondary">
                        <div className="truncate font-semibold uppercase tracking-[0.04em] nex-op-secondary" title={doc.documentType ?? "GARA_UPLOAD"}>{doc.documentType ?? "GARA_UPLOAD"}</div>
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="shrink-0">{formatFileSize(doc.sizeBytes)}</span>
                            <span className="h-1 w-1 rounded-full nex-op-status-dot" aria-hidden="true" />
                            <span className="shrink-0">{formatDate(doc.uploadedAt ?? doc.createdAt)}</span>
                        </div>
                    </div>
                </div>

                {documentId && onDelete && (
                    <button
                        type="button"
                        onClick={() => onDelete(documentId)}
                        disabled={isDeleting}
                        aria-label={`Elimina documento ${fileName}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border nex-op-panel-danger-border nex-op-danger transition nex-op-portfolio-danger-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 pl-14 sm:flex sm:flex-wrap sm:justify-start">
                <span className={`min-w-0 truncate rounded-full px-2.5 py-1 text-center text-[11px] font-black ring-1 ${documentStatusBadgeClass(status)}`} title={processingLabel}>{processingLabel}</span>
                <span className="min-w-0 truncate rounded-full nex-op-panel-subtle px-2.5 py-1 text-center text-[11px] font-black nex-op-secondary" title={`${chunks} chunk indicizzati`}>{chunks} chunk</span>
            </div>
        </article>
    );
});
