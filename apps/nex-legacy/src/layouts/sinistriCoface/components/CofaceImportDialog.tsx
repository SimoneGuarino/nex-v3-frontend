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
                    className="rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-800"
                >
                    <div className="text-xs uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                        {label}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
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
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
            <div className="mb-2 text-sm font-semibold text-amber-800 dark:text-amber-200">
                Warning non bloccanti
            </div>
            <div className="space-y-2">
                {warnings.map((warning, index) => (
                    <div
                        key={`${warning.sheet ?? "sheet"}-${warning.rowNumber ?? index}-${warning.code ?? "warning"}`}
                        className="rounded-xl border border-amber-200/80 bg-white/70 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-neutral-950/40 dark:text-amber-100"
                    >
                        <div className="font-medium">
                            {warning.sheet || "Sheet"}{warning.rowNumber ? ` Â· Riga ${warning.rowNumber}` : ""}
                        </div>
                        <div className="mt-1 text-xs uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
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
                    className="rounded-xl border border-neutral-200 px-3 py-3 dark:border-neutral-800"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {String(sheet.sheet ?? sheet.name ?? `Sheet ${index + 1}`)}
                        </div>
                        {sheet.competenceYear !== undefined && sheet.competenceYear !== null && (
                            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                                {sheet.competenceYear}
                            </span>
                        )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
                        {valueKeys.map((key) => (
                            <div
                                key={key}
                                className="rounded-lg bg-neutral-50 px-3 py-2 text-sm dark:bg-neutral-900/70"
                            >
                                <div className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                                    {key}
                                </div>
                                <div className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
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
            <div className="rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                <div className="text-xs uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                    File
                </div>
                <div className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {fileName || "-"}
                </div>
            </div>
            <div className="rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                <div className="text-xs uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                    Checksum
                </div>
                <div className="mt-1 break-all text-sm font-medium text-neutral-900 dark:text-neutral-100">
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
        <div className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
            <div className="mb-3">
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {props.title}
                </div>
                {props.subtitle && (
                    <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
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
                return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
            case "FAILED":
                return "bg-rose-500/15 text-rose-700 dark:text-rose-300";
            case "RUNNING":
                return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
            default:
                return "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";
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
                                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                        Job {activeResult.jobId || "-"}
                                    </div>
                                    {polling && (
                                        <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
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
                                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                                    {activeResult.errorMessage}
                                </div>
                            )}

                            {reportHasErrors && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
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

                <div className="flex items-center justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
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