import React, { type SetStateAction, useMemo } from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { AttachmentsForm } from "components/Upload";
import type {
    CofaceImportConfirmResult,
    CofaceImportCounters,
    CofaceImportJob,
    CofaceImportPreview,
    CofaceImportWarning,
} from "../types";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type CofaceImportDialogProps = {
    open: boolean;
    selectedFiles: File[];
    setSelectedFiles: React.Dispatch<SetStateAction<File[]>>;
    preview: CofaceImportPreview | null;
    confirmResult: CofaceImportConfirmResult | null;
    jobPollingState: CofaceImportJob | null;
    previewReady: boolean;
    loadingPreview: boolean;
    loadingConfirm: boolean;
    polling: boolean;
    onClose: () => void;
    onPreviewImport: (file: File) => void;
    onConfirmImport: (file: File) => void;
};


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const PREVIEW_COUNTERS: Array<{ key: keyof CofaceImportCounters; label: string }> = [
    { key: "sheetsProcessed", label: "Sheet processati" },
    { key: "candidateCount", label: "Righe candidate" },
    { key: "readyCount", label: "Righe pronte" },
    { key: "skippedCount", label: "Righe saltate" },
    { key: "duplicateCount", label: "Duplicati" },
    { key: "warningCount", label: "Warning" },
];

const REPORT_COUNTERS: Array<{ key: keyof CofaceImportCounters; label: string }> = [
    { key: "sheetsProcessed", label: "Sheet processati" },
    { key: "candidateCount", label: "Righe candidate" },
    { key: "importedCount", label: "Righe importate" },
    { key: "skippedCount", label: "Righe saltate" },
    { key: "duplicateCount", label: "Duplicati" },
    { key: "warningCount", label: "Warning" },
    { key: "errorCount", label: "Errori" },
];


// ——————————————————————————————————————————————————————————
// RENDER HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Render compatto dei contatori summary per preview o report finale.
 * @param summary
 * @param counters
 * @returns
 */
function renderCounters(
    summary: CofaceImportCounters | null | undefined,
    counters: Array<{ key: keyof CofaceImportCounters; label: string }>
) {
    if (!summary) return null;

    const items = counters.filter(({ key }) => summary[key] !== undefined);
    if (items.length === 0) return null;

    return (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {items.map(({ key, label }) => (
                <div
                    key={String(key)}
                    className="rounded-xl border nex-op-border px-3 py-2"
                >
                    <div className="text-xs uppercase tracking-[0.16em] nex-op-muted">
                        {label}
                    </div>
                    <div className="mt-1 text-sm font-semibold nex-op-text">
                        {String(summary[key] ?? 0)}
                    </div>
                </div>
            ))}
        </div>
    );
}

/**
 * Render warning non bloccanti restituiti dalla preview o dal report finale.
 * @param warnings
 * @returns
 */
function renderWarnings(warnings: CofaceImportWarning[] | null | undefined) {
    if (!warnings || warnings.length === 0) return null;

    return (
        <div className="rounded-2xl border nex-op-panel-warning-border nex-op-panel-warning-bg p-4">
            <div className="mb-2 text-sm font-semibold nex-op-warning">
                Warning non bloccanti
            </div>
            <div className="space-y-2">
                {warnings.map((warning, index) => (
                    <div
                        key={`${warning.sheet ?? "sheet"}-${warning.rowNumber ?? index}-${warning.code ?? "warning"}`}
                        className="rounded-xl border nex-op-panel-warning-border nex-op-panel-surface nex-op-warning px-3 py-2 text-sm"
                    >
                        <div className="font-medium">
                            {warning.sheet || "Sheet"}{warning.rowNumber ? ` Â· Riga ${warning.rowNumber}` : ""}
                        </div>
                        <div className="mt-1 text-xs uppercase tracking-[0.16em] nex-op-warning">
                            {warning.code || "warning"}
                        </div>
                        <div className="mt-1 text-sm">
                            {warning.message || "Warning restituito dal backend."}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/**
 * Render elenco sheet con i contatori piu importanti.
 * @param sheets
 * @param valueKeys
 * @returns
 */
function renderSheets(
    sheets: Array<Record<string, any>> | null | undefined,
    valueKeys: string[]
) {
    if (!sheets || sheets.length === 0) return null;

    return (
        <div className="space-y-2">
            {sheets.map((sheet, index) => (
                <div
                    key={`${String(sheet.sheet ?? sheet.name ?? "sheet")}-${index}`}
                    className="rounded-xl border nex-op-border px-3 py-3"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold nex-op-text">
                            {String(sheet.sheet ?? sheet.name ?? `Sheet ${index + 1}`)}
                        </div>
                        {sheet.competenceYear !== undefined && sheet.competenceYear !== null && (
                            <span className="rounded-full nex-op-status-neutral px-2.5 py-1 text-xs font-medium">
                                {sheet.competenceYear}
                            </span>
                        )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
                        {valueKeys.map((key) => (
                            <div
                                key={key}
                                className="rounded-lg nex-op-panel-subtle px-3 py-2 text-sm"
                            >
                                <div className="text-[11px] uppercase tracking-[0.14em] nex-op-muted">
                                    {key}
                                </div>
                                <div className="mt-1 font-medium nex-op-text">
                                    {String(sheet[key] ?? 0)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

/**
 * Render metadati file/chchecksum comuni tra preview e report.
 * @param fileName
 * @param fileChecksum
 * @returns
 */
function renderFileInfo(fileName?: string | null, fileChecksum?: string | null) {
    if (!fileName && !fileChecksum) return null;

    return (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <div className="rounded-xl border nex-op-border px-3 py-2">
                <div className="text-xs uppercase tracking-[0.16em] nex-op-muted">
                    File
                </div>
                <div className="mt-1 text-sm font-semibold nex-op-text">
                    {fileName || "-"}
                </div>
            </div>
            <div className="rounded-xl border nex-op-border px-3 py-2">
                <div className="text-xs uppercase tracking-[0.16em] nex-op-muted">
                    Checksum
                </div>
                <div className="mt-1 break-all text-sm font-medium nex-op-text">
                    {fileChecksum || "-"}
                </div>
            </div>
        </div>
    );
}

/**
 * Sezione visuale riusabile del dialog import.
 * @param props
 * @returns
 */
function Section(props: { title: string; subtitle?: string; children: React.ReactNode }) {
    return (
        <div className="rounded-2xl border nex-op-border p-4">
            <div className="mb-3">
                <div className="text-sm font-semibold nex-op-text">
                    {props.title}
                </div>
                {props.subtitle && (
                    <div className="mt-1 text-xs nex-op-muted">
                        {props.subtitle}
                    </div>
                )}
            </div>
            {props.children}
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Dialog di preview/conferma import excel con supporto al polling del job backend.
 * @returns
 */
export function CofaceImportDialog({
    open,
    selectedFiles,
    setSelectedFiles,
    preview,
    confirmResult,
    jobPollingState,
    previewReady,
    loadingPreview,
    loadingConfirm,
    polling,
    onClose,
    onPreviewImport,
    onConfirmImport,
}: CofaceImportDialogProps) {
    const selectedFile = selectedFiles[0] ?? null;
    // il job in polling ha priorita sul primo esito sync di conferma
    const activeResult = jobPollingState ?? confirmResult;
    const isImportRunning = polling || activeResult?.status === "RUNNING";

    // styling badge stato coerente con l'ultima fase nota del job
    const statusTone = useMemo(() => {
        switch (activeResult?.status) {
            case "COMPLETED":
                return "nex-op-status-success";
            case "FAILED":
                return "nex-op-status-danger";
            case "RUNNING":
                return "nex-op-status-info";
            default:
                return "nex-op-status-neutral";
        }
    }, [activeResult?.status]);

    const reportSummary = activeResult?.counters ?? activeResult?.report?.summary ?? null;
    const reportWarnings = activeResult?.report?.warningsSample ?? [];
    const reportSheets = activeResult?.report?.sheets ?? [];
    const reportHasErrors = Number(reportSummary?.errorCount ?? 0) > 0;

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Import Excel Sinistri COFACE"
            size="3xl"
            hideActions
        >
            <div className="flex flex-col gap-4">
                <Section
                    title="File sorgente"
                    subtitle="La preview non modifica i dati. Il confirm reinvia lo stesso file al backend."
                >
                    <AttachmentsForm
                        selectedFile={selectedFiles}
                        setSelectedFile={setSelectedFiles}
                        showPdfSelected
                        buttonType="button"
                        extensions={["xlsx"]}
                        maxFileSize={20}
                        loading={loadingPreview || loadingConfirm || isImportRunning}
                    />
                </Section>

                {preview && (
                    <Section
                        title="Preview compatta"
                        subtitle="Conteggi per sheet e warning sintetici prima dell'import reale."
                    >
                        <div className="flex flex-col gap-4">
                            {renderFileInfo(preview.fileName, preview.fileChecksum)}
                            {renderCounters(preview.summary, PREVIEW_COUNTERS)}
                            {renderWarnings(preview.warningsSample)}
                            {renderSheets(preview.sheets, [
                                "candidateCount",
                                "readyCount",
                                "skippedCount",
                                "duplicateCount",
                                "warningCount",
                            ])}
                        </div>
                    </Section>
                )}

                {activeResult && (
                    <Section
                        title="Esito import"
                        subtitle="Report finale compatto restituito dal backend."
                    >
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <div className="text-sm font-semibold nex-op-text">
                                        Job {activeResult.jobId || "-"}
                                    </div>
                                    {polling && (
                                        <div className="mt-1 text-xs nex-op-muted">
                                            Polling in corso sul job di import...
                                        </div>
                                    )}
                                </div>
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone}`}>
                                    {activeResult.status || "-"}
                                </span>
                            </div>

                            {renderFileInfo(activeResult.fileName, activeResult.fileChecksum)}

                            {activeResult.errorMessage && (
                                <div className="rounded-xl border nex-op-status-danger px-3 py-2 text-sm">
                                    {activeResult.errorMessage}
                                </div>
                            )}

                            {reportHasErrors && (
                                <div className="rounded-xl border nex-op-status-warning px-3 py-2 text-sm">
                                    Il backend ha completato l'import con righe non importate. Verifica{" "}
                                    <code>errorCount</code>{" "}
                                    e il dettaglio per sheet.
                                </div>
                            )}

                            {renderCounters(reportSummary, REPORT_COUNTERS)}
                            {renderWarnings(reportWarnings)}
                            {renderSheets(reportSheets, [
                                "importedCount",
                                "skippedCount",
                                "duplicateCount",
                                "warningCount",
                                "errorCount",
                            ])}
                        </div>
                    </Section>
                )}

                <div className="flex items-center justify-end gap-2 border-t nex-op-border pt-4">
                    <FDButton variant="outline" color="neutral" onClick={onClose}>
                        Chiudi
                    </FDButton>
                    <FDButton
                        variant="outline"
                        color="neutral"
                        loading={loadingPreview}
                        disabled={!selectedFile || loadingConfirm || isImportRunning}
                        onClick={() => selectedFile && onPreviewImport(selectedFile)}
                    >
                        Genera preview
                    </FDButton>
                    <FDButton
                        variant="solid"
                        color="primary"
                        loading={loadingConfirm}
                        disabled={!selectedFile || !previewReady || loadingPreview || isImportRunning}
                        onClick={() => selectedFile && onConfirmImport(selectedFile)}
                    >
                        Conferma import
                    </FDButton>
                </div>
            </div>
        </FDDialog>
    );
}

export default CofaceImportDialog;