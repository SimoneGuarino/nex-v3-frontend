/** Export filtrato tramite lo stesso endpoint e perimetro AuthZ della lista quotazioni. */
import type { GetOwnQtsFilters } from "../../types/quotations";
import { downloadFile } from "utils/dwdFile";

export async function downloadQuotationsList(filters: GetOwnQtsFilters, token: string, format: "CSV" | "XLSX", signal?: AbortSignal): Promise<void> {
    const url = new URL(`${import.meta.env.VITE_API_ORDER ?? ""}quotations/get/own`);
    Object.entries(filters).forEach(([key, value]) => {
        if (key !== "limit" && key !== "page" && value !== undefined && value !== null && String(value).trim() !== "") {
            url.searchParams.set(key, String(value));
        }
    });
    url.searchParams.set("exportFormat", format);
    const response = await fetch(url.toString(), {
        method: "GET", headers: { Authorization: `Bearer ${token}`, Accept: "text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
        cache: "no-store", signal,
    });
    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(typeof error?.msg === "string" ? error.msg : `Esportazione non riuscita (${response.status}).`);
    }
    const disposition = response.headers.get("content-disposition") ?? "";
    const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? `quotazioni.${format === "CSV" ? "csv" : "xlsx"}`;
    await downloadFile(await response.blob(), filename);
}
