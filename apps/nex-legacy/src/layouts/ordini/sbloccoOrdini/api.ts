import { authenticatedFetch } from "@nex/shared-platform";
import type { MutableRefObject } from "react";

export type RequestRef = MutableRefObject<AbortController | null>;
export type SbloccoEndpoint = "gt-dt" | "gt-cm-dt" | "gt-rq" | "rd-cm" | "ex-rq" | "et-rq" | "export-list";

// Restart a logical operation, including any associated detail/existence requests.
export function restartSbloccoRequest(ref: RequestRef): void {
    ref.current?.abort();
    ref.current = new AbortController();
}
function requestController(ref: RequestRef): AbortController {
    if (!ref.current || ref.current.signal.aborted) ref.current = new AbortController();
    return ref.current;
}
export function assertSbloccoCurrent(signal: AbortSignal): void {
    if (signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
}
export async function sbloccoResponse(endpoint: SbloccoEndpoint, body: Record<string, unknown>, ref: RequestRef, accept = "application/json") {
    const controller = requestController(ref);
    const response = await authenticatedFetch(import.meta.env.VITE_API_ORDER + "fb/extbdg/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: accept },
        body: JSON.stringify(body),
        signal: controller.signal,
    }, { source: "legacy-sblocco-ordini" }).catch(error => {
        assertSbloccoCurrent(controller.signal);
        throw error;
    });
    assertSbloccoCurrent(controller.signal);
    return { response, signal: controller.signal };
}
export async function postSblocco(endpoint: SbloccoEndpoint, body: Record<string, unknown>, ref: RequestRef): Promise<any> {
    const { response, signal } = await sbloccoResponse(endpoint, body, ref);
    const data = await response.json().catch(error => {
        assertSbloccoCurrent(signal);
        throw error;
    });
    assertSbloccoCurrent(signal);
    return data;
}
export function sbloccoError(error: unknown, fallback: string): string {
    return error instanceof Error && error.message ? error.message : fallback;
}

export type SearchParam = {
    stato?: number | null;
    com?: string | null;
    amm?: string | null;
    cli?: string | null;
    dateRange?: { da: Date | string | number; a: Date | string | number } | null;
};
export function ownFilters(filters: SearchParam): SearchParam {
    return { stato: filters.stato ?? null, cli: filters.cli ?? null, dateRange: filters.dateRange ?? null };
}
export function managementFilters(filters: SearchParam): SearchParam {
    return { ...ownFilters(filters), com: filters.com ?? null, amm: filters.amm ?? null };
}
export function searchBody(filters: SearchParam, offset: number, management: boolean, firstPage: boolean) {
    return { ...(management ? managementFilters(filters) : ownFilters(filters)), ofs: offset, ...(firstPage ? { fsc: true } : {}) };
}
export function customerFilter(items: any[], selection: unknown): string | null {
    if (selection === "" || selection == null) return null;
    const item = items[Number(selection)];
    const code = item?.codiceCliente?.Focelda;
    return typeof code === "string" && code.trim() ? code : typeof code === "number" ? String(code) : null;
}
