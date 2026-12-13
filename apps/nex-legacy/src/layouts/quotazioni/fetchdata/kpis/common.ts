import type {
    QuotationVisibilityMode,
    Stato,
    Tipologia,
} from "layouts/quotazioni/types/quotations";

/**
 * Filtri della lista condivisi dagli endpoint KPI.
 * Tutti i filtri non temporali vengono applicati dal backend.
 * dateFrom e dateTo vengono temporaneamente ignorati.
 */
export interface KpiCommonQuery {
    scopeMode?: QuotationVisibilityMode;
    stato?: Stato;
    tipologia?: Tipologia;
    prog_num?: number;
    dateFrom?: string;
    dateTo?: string;
    valoreMin?: number;
    valoreMax?: number;
    buyerCode?: string;
    agenteId?: string;
}

/**
 * Aggiunge all'URL tutti i filtri della lista.
 * Il backend li applica all'interno del perimetro autorizzato.
 * Il range temporale viene temporaneamente ignorato.
 */
export function appendKpiCommonQuery(url: URL, query?: KpiCommonQuery): void {
    if (!query) return;

    if (query.scopeMode) {
        url.searchParams.set("scopeMode", query.scopeMode);
    }

    if (query.stato) {
        url.searchParams.set("stato", query.stato);
    }

    if (query.tipologia) {
        url.searchParams.set("tipologia", query.tipologia);
    }

    if (typeof query.prog_num === "number" && Number.isFinite(query.prog_num)) {
        url.searchParams.set("prog_num", String(query.prog_num));
    }

    /*
     * Il range della lista viene comunque inviato.
     * Il backend lo ignora temporaneamente finché
     * APPLY_REQUEST_PERIOD_TO_KPIS rimane false.
     */
    if (query.dateFrom) {
        url.searchParams.set("dateFrom", query.dateFrom);
    }

    if (query.dateTo) {
        url.searchParams.set("dateTo", query.dateTo);
    }

    if (typeof query.valoreMin === "number" && Number.isFinite(query.valoreMin)) {
        url.searchParams.set("valoreMin", String(query.valoreMin));
    }

    if (typeof query.valoreMax === "number" && Number.isFinite(query.valoreMax)) {
        url.searchParams.set("valoreMax", String(query.valoreMax));
    }

    if (query.buyerCode?.trim()) {
        url.searchParams.set("buyerCode", query.buyerCode.trim());
    }

    if (query.agenteId?.trim()) {
        url.searchParams.set("agenteId", query.agenteId.trim());
    }
}