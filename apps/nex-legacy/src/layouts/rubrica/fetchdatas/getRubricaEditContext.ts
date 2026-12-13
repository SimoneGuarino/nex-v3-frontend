import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { RubricaEditableField } from "./getRubricaData";

type AbortLike = AbortController | MutableRefObject<AbortController | null>;
const BASE = (import.meta.env.VITE_API_REGISTRY || "").replace(/\/+$/, "");

export type RubricaEditableValues = Record<RubricaEditableField, string | null>;

export interface RubricaEditContext {
    id: string;
    version: number;
    source: RubricaEditableValues;
    overrides: Partial<RubricaEditableValues>;
    effective: RubricaEditableValues;
    readOnly: {
        agente1?: string | null;
        agente2?: string | null;
        agente3?: string | null;
        agente4?: string | null;
        buyer?: string | null;
    };
}

interface ResponseEnvelope {
    success: boolean;
    data: RubricaEditContext;
}

export async function GetRubricaEditContextAPI(userId: string, abortLike?: AbortLike): Promise<RubricaEditContext> {
    if (!/^[0-9a-fA-F]{24}$/.test(userId)) throw new Error("Identificativo utente non valido.");
    const url = `${BASE}/lsd/rubrica/${encodeURIComponent(userId)}/edit-context`;
    const response = await FetchData<ResponseEnvelope>(url, "GET", null, abortLike);
    if (!response?.data) throw new Error("Contesto di modifica non disponibile.");
    return response.data;
}
