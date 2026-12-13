// src/layouts/rubrica/fetchdatas/getRubricaData.ts

import { FetchData } from "examples/Fetch";
import { MutableRefObject } from "react";

type AbortLike = AbortController | MutableRefObject<AbortController | null>;

const BASE = (import.meta.env.VITE_API_REGISTRY || "").replace(/\/+$/, "");

export type RubricaEditableField =
    | "nome"
    | "cognome"
    | "interno"
    | "numeroSede"
    | "mobile"
    | "email"
    | "sede"
    | "divisione"
    | "bu"
    | "funzione";

export interface RubricaItem {
    id: string;
    version: number;
    overrideFields?: RubricaEditableField[];
    interno?: string | null;
    nome: string | null;
    cognome: string | null;
    sede?: string | null;
    numeroSede?: string | null;
    mobile?: string | null;
    email?: string | null;
    divisione?: string | null;
    bu?: string | null;
    funzione?: string | null;
    agente1?: string | null;
    agente2?: string | null;
    agente3?: string | null;
    agente4?: string | null;
    buyer?: string | null;
}

export interface RubricaResponse {
    mode: "list" | "search";
    offset: number;
    limit: number;
    q?: string;
    total: number;
    items: RubricaItem[];
}

/**
 * GET /lsd/rubrica/list
 * La paginazione è uniforme anche in search mode.
 */
export async function LoadRubricaAPI({
    abortLike,
    baseUrl = BASE,
    offset = 0,
    limit = 25,
    q,
    onComplete,
}: {
    abortLike: AbortLike;
    baseUrl?: string;
    offset?: number;
    limit?: number;
    q?: string;
    onComplete: (data: RubricaResponse | null) => void;
}) {
    try {
        const params = new URLSearchParams();
        const safeOffset = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
        const safeLimit = Number.isFinite(limit) ? Math.min(100, Math.max(1, Math.floor(limit))) : 25;

        params.set("offset", String(safeOffset));
        params.set("limit", String(safeLimit));

        const trimmedQ = q?.trim();
        if (trimmedQ) params.set("q", trimmedQ);

        const url = `${baseUrl}/lsd/rubrica/list?${params.toString()}`;
        const data = await FetchData<RubricaResponse>(url, "GET", null, abortLike);
        onComplete(data);
        return data;
    } catch (err: any) {
        if (err?.name === "AbortError") return null;
        console.error("[LoadRubricaAPI]", err);
        onComplete(null);
        return null;
    }
}
