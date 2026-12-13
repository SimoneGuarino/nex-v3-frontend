import type { MutableRefObject } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { downloadFile } from "utils/dwdFile";
import { getAuthToken } from "utils/auth/authToken";
import type { SearchParams } from "./getFilteredFidoRequestList";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

export type FidoRequestListExportFormat = "XLSX" | "CSV";

interface ExportFidoRequestListParams {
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

async function readErrorMessage(response: Response): Promise<string> {
    try {
        const payload = await response.json();
        if (payload && typeof payload.msg === "string") return payload.msg;
    } catch {
        // La risposta potrebbe non essere JSON: si usa il fallback HTTP.
    }

    return `Errore durante l'esportazione (${response.status} ${response.statusText})`;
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
    filters,
    format,
    abortController,
}: ExportFidoRequestListParams): Promise<void> {
    abortController.current = new AbortController();

    try {
        const headers: Record<string, string> = {
            Accept:
                format === "XLSX"
                    ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    : "text/csv",
            "Content-Type": "application/json",
        };
        const token = getAuthToken();
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(`${import.meta.env.VITE_API_CUSTOMERSFIDO}fido-requests/export`, {
            method: "POST",
            headers,
            body: JSON.stringify({ filters, format }),
            signal: abortController.current.signal,
        });

        if (!response.ok) {
            throw new Error(await readErrorMessage(response));
        }

        const blob = await response.blob();
        const filename =
            parseFilename(response.headers.get("Content-Disposition")) || fallbackFilename(format);

        await downloadFile(blob, filename);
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
