import type { MutableRefObject } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { downloadFile } from "utils/dwdFile";
import { getAuthToken } from "utils/auth/authToken";
import type { SearchParam } from "./tableData";

export type OrdersUnlockExportFormat = "XLSX" | "CSV";

interface ExportOrdersUnlockListArgs {
    filters: SearchParam;
    format: OrdersUnlockExportFormat;
    abortController: MutableRefObject<AbortController | null>;
}

function fallbackFilename(format: OrdersUnlockExportFormat): string {
    const date = new Date().toLocaleDateString("it-IT").replace(/\//g, "_");
    return `sblocco_ordini_${date}.${format === "XLSX" ? "xlsx" : "csv"}`;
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

/**
 * Scarica dal servizio orders tutte le richieste appartenenti all'ultima
 * ricerca amministrativa applicata. Il file non dipende dai soli record
 * caricati dalla tabella virtualizzata nel browser.
 */
export async function ExportOrdersUnlockListAPI({
    filters,
    format,
    abortController,
}: ExportOrdersUnlockListArgs): Promise<void> {
    abortController.current = new AbortController();

    try {
        const headers: Record<string, string> = {
            Accept: format === "XLSX"
                ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                : "text/csv",
            "Content-Type": "application/json",
        };
        const token = getAuthToken();
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(
            `${import.meta.env.VITE_API_ORDER}fb/extbdg/export-list`,
            {
                method: "POST",
                headers,
                body: JSON.stringify({ filters, format }),
                signal: abortController.current.signal,
            },
        );

        if (!response.ok) {
            throw new Error(await readErrorMessage(response));
        }

        const blob = await response.blob();
        const filename = parseFilename(response.headers.get("Content-Disposition"))
            || fallbackFilename(format);

        await downloadFile(blob, filename);
    } catch (error: unknown) {
        if (error instanceof DOMException && error.name === "AbortError") return;

        const message = error instanceof Error && error.message
            ? error.message
            : "Sembra che ci sia stato un problema durante l'esportazione delle richieste di sblocco.";

        enqueueSnackbar(message, {
            title: "Ops..",
            type: "error",
        });
    }
}
