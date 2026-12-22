import { authenticatedFetch } from "@nex/shared-platform";
import type { CommonFilters } from "../../types/view";

export type BackordersBody = Record<string, any>;
export type BackordersPage = { items: any[]; total: number; offset: number; limit: number };
export type BackordersSort = { backordersSortField?: string; backordersSortDirection?: "asc" | "desc" };
export type BackordersLoader = (body: BackordersBody, offset: number, signal: AbortSignal) => Promise<BackordersPage>;

export function assertBackordersActive(signal: AbortSignal): void {
    if (signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
}

export function buildBackordersBody(c: CommonFilters, sort: BackordersSort = {}): BackordersBody {
    const body: BackordersBody = {
        cmp: c.companySelected, piva: c.piva, ragsoc: c.ragSoc,
        statoCliente: c.statoCliente, statoCommerciale: c.statoCommerciale,
        microSettore: c.microSettore, macroSettore: c.macroSettore,
        canaleVendita: c.canaleVendita, areaGeografica: c.areaGeografica,
        categoriaSconto: c.categoriaSconto, brand: c.brand, partnership: c.partnership,
        linee: c.linee, gruppi: c.gruppi, province: c.province,
        microSettoreAgg: c.microSettoreAgg, clientelaRif: c.clientelaRif,
        ...sort,
    };
    if (c.agentCodes?.length) body.agentCodes = c.agentCodes;
    if (c.customerSelected?.codice) body.ccli = c.customerSelected.codice;
    if (c.clientFilterCodes?.length) {
        body.cst = 1;
        body.ccli = c.clientFilterCodes.map(customer => ({ codice: customer.codiceCliente }));
    }
    return body;
}

export function parseBackordersPage(value: unknown, offset: number, limit: number): BackordersPage {
    const page = value as BackordersPage | null;
    if (!page || !Array.isArray(page.items) || !Number.isSafeInteger(page.total) || page.total < 0 ||
        page.offset !== offset || page.limit !== limit || page.items.length > limit ||
        !page.items.every(item => item && typeof item === "object" && !Array.isArray(item))) {
        throw new Error("Risposta Backorders non valida");
    }
    return page;
}

function endpoint(path: string) {
    const base = import.meta.env.VITE_API_CUSTOMERSFIDO;
    return base.replace(/\/$/, "") + "/customers/backorders" + path;
}

export async function fetchBackordersPage(
    kind: "list" | "details", body: BackordersBody, offset: number, signal: AbortSignal, limit = 50
): Promise<BackordersPage> {
    assertBackordersActive(signal);
    const response = await authenticatedFetch(endpoint((kind === "details" ? "/details" : "") + "?ofs=" + offset), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, limit }), signal,
    }, { source: "legacy-backorders" });
    assertBackordersActive(signal);
    const payload = await response.json();
    assertBackordersActive(signal);
    return parseBackordersPage(payload, offset, limit);
}

export async function fetchBackordersCsv(body: BackordersBody, signal: AbortSignal) {
    assertBackordersActive(signal);
    const response = await authenticatedFetch(endpoint("/export"), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
    }, { source: "legacy-backorders-export" });
    assertBackordersActive(signal);
    if (!/^(text\/csv|application\/octet-stream)(;|$)/i.test(response.headers.get("Content-Type") ?? "")) {
        throw new Error("Risposta export Backorders non valida");
    }
    const blob = await response.blob();
    assertBackordersActive(signal);
    const match = /filename="?([^";]+)"?/i.exec(response.headers.get("Content-Disposition") ?? "");
    const filename = match?.[1]?.trim().replace(/[\\/]/g, "_") || "backorders_clienti.csv";
    return { blob, filename };
}
