import { FetchData } from "examples/Fetch";
import { ensureTrailingSlash } from "../helpers/panelUtils";
import type { AnyRecord, CustomerAccessContext } from "../types";

/** An explicit external scope cannot be upgraded by another endpoint. */
export async function resolvePanelScope(
    customerCode: string,
    requested: CustomerAccessContext | undefined,
    abortController: AbortController,
    requestBody?: AnyRecord | null,
): Promise<CustomerAccessContext> {
    if (!/^\d+$/.test(customerCode)) throw new Error("Codice cliente non valido");
    if (abortController.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    if (requested === "PROFILE_EXTERNAL") return "PROFILE_EXTERNAL";
    try {
        const base = ensureTrailingSlash(import.meta.env.VITE_API_CUSTOMERSFIDO);
        const response = await FetchData(`${base}customers/anagrafica?ofs=0`, "POST", {
            ...(requestBody ?? {}), limit: 1, ccli: { codice: customerCode },
        }, abortController);
        if (abortController.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
        const row = Array.isArray(response?.items)
            ? response.items.find((item: AnyRecord) => String(item?.CODICE_CLIENTE ?? "").trim() === customerCode)
            : null;
        return row?.accessContext === "OWN" ? "OWN" : "PROFILE_EXTERNAL";
    } catch (error) {
        if (abortController.signal.aborted || (error instanceof Error && error.name === "AbortError")) throw error;
        // Missing/denied scope is never a full access grant. Registry still authorizes the limited loader.
        return "PROFILE_EXTERNAL";
    }
}
