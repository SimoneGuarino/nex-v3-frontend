import type { MutableRefObject } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { downloadFile } from "utils/dwdFile";
import { assertSbloccoCurrent, managementFilters, restartSbloccoRequest, sbloccoResponse } from "../../api";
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
    restartSbloccoRequest(abortController);
    try {
        const accept = format === "XLSX"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv";
        const { response, signal } = await sbloccoResponse("export-list", { filters: managementFilters(filters), format }, abortController, accept);
        const blob = await response.blob();
        assertSbloccoCurrent(signal);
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
