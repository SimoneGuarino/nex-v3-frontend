import type { MutableRefObject } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { downloadFile } from "utils/dwdFile";
import { fidoResponse, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import type { UserState } from "types/UserContext";
import type { SearchParams } from "./getFilteredFidoRequestList";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

export type FidoRequestListExportFormat = "XLSX" | "CSV";

interface ExportFidoRequestListParams {
    userContext: UserState | null;
    filters: SearchParams;
    format: FidoRequestListExportFormat;
    abortController: MutableRefObject<AbortController | null>;
}

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————

function fallbackFilename(format: FidoRequestListExportFormat): string {
    const date = new Date().toLocaleDateString("it-IT").replace(/\//g, "_");
    return `richieste_fido_${date}.${format === "XLSX" ? "xlsx" : "csv"}`;
}

function parseFilename(contentDisposition: string | null): string | null {
    if (!contentDisposition) return null;
    const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(contentDisposition);
    return match ? decodeURIComponent(match[1]) : null;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Scarica dal servizio fido gli elementi appartenenti alla ricerca attualmente
 * applicata nel pannello. Il file viene generato server-side per non dipendere
 * dai soli record già materializzati nel browser.
 */
export async function exportFidoRequestList({
    userContext,
    filters,
    format,
    abortController,
}: ExportFidoRequestListParams): Promise<void> {

    try {
        const headers: Record<string, string> = {
            Accept:
                format === "XLSX"
                    ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    : "text/csv",
            "Content-Type": "application/json",
        };
        const result = await fidoResponse(userContext, `${import.meta.env.VITE_API_CUSTOMERSFIDO}fido-requests/export`,
            "POST", { filters, format }, abortController, async response => ({
                blob: await response.blob(),
                filename: parseFilename(response.headers.get("Content-Disposition")) || fallbackFilename(format),
            }), headers) as { blob: Blob; filename: string };
        if (isFidoSessionCurrent(userContext)) await downloadFile(result.blob, result.filename);
    } catch (error: unknown) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("[exportFidoRequestList] error:", error);

        const message =
            error instanceof Error && error.message
                ? error.message
                : "Sembra che ci sia stato un problema durante l'esportazione degli elementi in elenco.";

        enqueueSnackbar(message, {
            title: "Ops..",
            type: "error",
        });
    }
}
