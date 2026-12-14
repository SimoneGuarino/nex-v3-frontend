import React from "react";
import { FiDownload, FiEye, FiFileText } from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import type { MepaDocumentPreview, MepaTenderDocument } from "../../types";

type Props = {
    open: boolean;
    document: MepaTenderDocument | null;
    preview: MepaDocumentPreview | null;
    blobUrl?: string | null;
    loading?: boolean;
    onClose: () => void;
    onSelectSheet?: (sheetName: string) => void;
    onDownload: () => void;
};

export function DocumentPreviewDialog({ open, document, preview, blobUrl, loading, onClose, onSelectSheet, onDownload }: Props) {
    const name = document?.originalFileName ?? document?.documentTitle ?? "Documento";
    const renderPreview = () => {
        if (loading) return <div className="flex min-h-[420px] items-center justify-center text-sm nex-op-muted">Caricamento anteprima...</div>;
        if (!preview) return <div className="flex min-h-[320px] items-center justify-center text-sm nex-op-muted">Anteprima non disponibile.</div>;
        if (preview.kind === "PDF") {
            return blobUrl ? <iframe title={`Anteprima ${name}`} src={blobUrl} className="h-[68vh] w-full rounded-xl border nex-op-border nex-op-panel-surface" /> : <div className="flex min-h-[420px] items-center justify-center text-sm nex-op-muted">Preparazione PDF...</div>;
        }
        if (preview.kind === "SPREADSHEET") {
            return (
                <div className="space-y-3">
                    {(preview.sheetNames?.length ?? 0) > 1 && (
                        <select value={preview.selectedSheet ?? ""} onChange={(e) => onSelectSheet?.(e.target.value)} className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm">
                            {preview.sheetNames?.map((sheet) => <option key={sheet} value={sheet}>{sheet}</option>)}
                        </select>
                    )}
                    <div className="max-h-[62vh] overflow-auto rounded-xl border nex-op-border">
                        <table className="min-w-full border-collapse text-xs">
                            <tbody>
                                {(preview.rows ?? []).map((row, rowIndex) => (
                                    <tr key={rowIndex} className={rowIndex === 0 ? "nex-op-panel-subtle font-bold" : ""}>
                                        {row.map((cell, cellIndex) => <td key={cellIndex} className="max-w-[260px] border-b border-r nex-op-border px-3 py-2 align-top">{cell}</td>)}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {preview.truncated && <p className="text-xs nex-op-warning">Anteprima limitata alle prime 100 righe e 30 colonne.</p>}
                </div>
            );
        }
        if (preview.kind === "ZIP") {
            return (
                <div className="max-h-[62vh] overflow-auto rounded-xl border nex-op-border">
                    {(preview.entries ?? []).map((entry) => <div key={entry.name} className="flex items-center gap-2 border-b nex-op-border px-4 py-2 text-sm"><FiFileText className="shrink-0 nex-op-muted" /> <span className="break-all">{entry.name}{entry.directory ? "/" : ""}</span></div>)}
                </div>
            );
        }
        if (["TEXT", "CSV", "JSON", "XML", "DOCX"].includes(preview.kind)) {
            return <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border nex-op-border nex-op-panel-subtle p-4 text-xs leading-5 nex-op-secondary">{preview.text || "Nessun contenuto testuale disponibile."}</pre>;
        }
        return <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-center text-sm nex-op-muted"><FiEye className="text-3xl" /><span>Anteprima non disponibile per questo formato. Puoi comunque scaricare il file originale.</span></div>;
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={name}
            titleIcon={<FiEye />}
            size="full"
            hideActions
            className="max-w-[1180px]"
        >
            <div className="mb-3 flex items-center justify-between gap-3">
                <div className="text-xs nex-op-muted">{preview?.mimeType ?? document?.mimeType ?? "File"}{preview?.sizeBytes ? ` · ${(preview.sizeBytes / 1024 / 1024).toFixed(2)} MB` : ""}</div>
                <FDButton size="sm" variant="outline" color="primary" icon={<FiDownload />} onClick={onDownload}>Scarica originale</FDButton>
            </div>
            {renderPreview()}
        </FDDialog>
    );
}
