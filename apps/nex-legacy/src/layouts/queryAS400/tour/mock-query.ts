import type { ExecResult, QueryAS400 } from "../types";

// ——————————————————————————————————————————————————————————
// TOUR CONSTANTS
// ——————————————————————————————————————————————————————————
export const QUERY_AS400_TOUR_MOCK_QUERY_ID = "__tour_mock_query_as400__";
export const QUERY_AS400_TOUR_MOCK_CUSTOMER_CODE = "054080";

/**
 * Type guard id query mock usata nel tour.
 * @param value
 * @returns
 */
export function isQueryAS400TourMockQueryId(value: unknown): boolean {
    return typeof value === "string" && value.trim() === QUERY_AS400_TOUR_MOCK_QUERY_ID;
}

/**
 * Costruisce una query fittizia stabile per gli step del tour.
 * @returns
 */
export function buildQueryAS400TourMockQuery(): QueryAS400 {
    const now = new Date("2026-05-29T10:00:00.000Z");

    return {
        id: QUERY_AS400_TOUR_MOCK_QUERY_ID,
        titolo: "Recupera cliente",
        query: "SELECT * FROM CLIENTI WHERE CODICE = :codice_cliente",
        descrizione: "recupera ragione sociale di un cliente + nome + cognome",
        tags: [],
        params: [
            {
                key: "codice_cliente",
                label: "Codice cliente",
                type: "STRING",
                required: false,
                description: "Parametro facoltativo usato nella simulazione tour.",
            },
        ],
        createdAt: now,
        updatedAt: now,
    };
}

/**
 * Costruisce un risultato fittizio coerente con la query mock del tour.
 * @returns
 */
export function buildQueryAS400TourMockResult(): ExecResult {
    return {
        mode: "saved",
        queryId: QUERY_AS400_TOUR_MOCK_QUERY_ID,
        titolo: "Recupera cliente",
        title: "Recupera cliente",
        count: 3,
        rows: [
            {
                codice_cliente: "054080",
                ragione_sociale: "CLIENTE DEMO TOUR SYSTEM",
                nome: "Mario",
                cognome: "Rossi",
            },
            {
                codice_cliente: "054081",
                ragione_sociale: "ALFA SERVIZI SRL",
                nome: "Laura",
                cognome: "Bianchi",
            },
            {
                codice_cliente: "054082",
                ragione_sociale: "BETA TRADING SRL",
                nome: "Giovanni",
                cognome: "Verdi",
            },
        ],
    };
}
