import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";

export type MovimentiSortField =
    | "COD_AGENTE"
    | "NUM_MOVIMENTO"
    | "BRAND"
    | "LINEA"
    | "GRUPPO"
    | "FAMIGLIA"
    | "COD_ARTICOLO"
    | "COD_PRODUTTORE"
    | "DESCRIZIONE"
    | "MAGAZZINO"
    | "CAUSALE"
    | "DATA_MOVIMENTO"
    | "QUANTITA"
    | "PREZZO"
    | "NUM_DOCUMENTO"
    | "COD_CLIENTE"
    | "RAG_SOCIALE"
    | "COSTO_MEDIO_GESTIONALE"
    | "COSTO_MEDIO"
    | "COD_BUYER";

export type MovimentiSortDirection = "asc" | "desc";

export type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number; //0 = reset, 1 = asc, 2 = desc
};

export interface Movimento {
    COD_AGENTE: string;
    NUM_MOVIMENTO: string;
    BRAND?: string;
    LINEA: string;
    GRUPPO: string;
    FAMIGLIA: string;
    COD_ARTICOLO: string;
    COD_PRODUTTORE: string;
    DESCRIZIONE: string;
    MAGAZZINO: string;
    CAUSALE: number;
    DATA_MOVIMENTO: number;
    QUANTITA: number;
    PREZZO: number;
    NUM_DOCUMENTO: string;
    COD_CLIENTE: string;
    RAG_SOCIALE: string;
    COSTO_MEDIO_GESTIONALE: number;
    COSTO_MEDIO: number;
    COD_BUYER: string;
}

export interface MovimentiPayload {
    causali?: number[];
    dataInizio?: number;
    dataFine?: number;
    numeroMovimento?: string;
    sortField?: MovimentiSortField;
    sortDirection?: MovimentiSortDirection;
}

export interface MovimentiResponse {
    total: number;
    ofs: number;
    pageSize: number;
    data: Movimento[];
}

const SORT_FIELD_BY_COLUMN_KEY: Record<string, MovimentiSortField> = {
    COD_AGENTE: "COD_AGENTE",
    NUM_MOVIMENTO: "NUM_MOVIMENTO",
    BRAND: "BRAND",
    LINEA: "LINEA",
    GRUPPO: "GRUPPO",
    FAMIGLIA: "FAMIGLIA",
    COD_ARTICOLO: "COD_ARTICOLO",
    COD_PRODUTTORE: "COD_PRODUTTORE",
    DESCRIZIONE: "DESCRIZIONE",
    MAGAZZINO: "MAGAZZINO",
    CAUSALE: "CAUSALE",
    DATA_MOVIMENTO: "DATA_MOVIMENTO",
    DATA_MOVIMENTO_NUM: "DATA_MOVIMENTO",
    QUANTITA: "QUANTITA",
    PREZZO: "PREZZO",
    NUM_DOCUMENTO: "NUM_DOCUMENTO",
    COD_CLIENTE: "COD_CLIENTE",
    RAG_SOCIALE: "RAG_SOCIALE",
    COSTO_MEDIO_GESTIONALE: "COSTO_MEDIO_GESTIONALE",
    COSTO_MEDIO: "COSTO_MEDIO",
    COD_BUYER: "COD_BUYER",
    NUMEROMOVIMENTO: "NUM_MOVIMENTO",
    DATAMOVIMENTO: "DATA_MOVIMENTO",
    CODICEARTICOLO: "COD_ARTICOLO",
    CODICEPRODUTTORE: "COD_PRODUTTORE",
    CODICECLIENTE: "COD_CLIENTE",
    RAGIONESOCIALE: "RAG_SOCIALE",
    CODICEBUYER: "COD_BUYER",
};

function normalizeSortToken(value: string): string {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "");
}

export function normalizeMovimentiSort(sort: HeaderSortPayload): {
    sortField?: MovimentiSortField;
    sortDirection?: MovimentiSortDirection;
} {
    const rawKey = String(sort.columnKey || "").trim().toUpperCase();
    const normalizedKey = normalizeSortToken(sort.columnKey || "");
    const field = SORT_FIELD_BY_COLUMN_KEY[rawKey] || SORT_FIELD_BY_COLUMN_KEY[normalizedKey];

    if (!field) return {};

    if (sort.sortDirection === 1) {
        return { sortField: field, sortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { sortField: field, sortDirection: "desc" };
    }

    return {};
}

/**
 * Recupera la lista dei movimenti filtrati per causali e data
 */
export async function getListaMovimenti(
    payload: MovimentiPayload,
    ofs: number = 0,
    abortController: MutableRefObject<AbortController | null> | AbortController
): Promise<MovimentiResponse> {
    return FetchData(
        `${import.meta.env.VITE_API_ORDER}/movimenti/list?ofs=${ofs}`,
        "POST",
        payload,
        abortController
    );
}
