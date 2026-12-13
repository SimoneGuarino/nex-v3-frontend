import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { RubricaEditableField, RubricaItem } from "./getRubricaData";

type AbortLike = AbortController | MutableRefObject<AbortController | null>;
const BASE = (import.meta.env.VITE_API_REGISTRY || "").replace(/\/+$/, "");

export interface UpdateRubricaPayload {
    expectedVersion: number;
    changes: Partial<Record<RubricaEditableField, string | null>>;
    resetFields: RubricaEditableField[];
}

export interface UpdateRubricaResult {
    changed: boolean;
    item: RubricaItem;
    version: number;
    auditPersisted: boolean;
}

interface ResponseEnvelope {
    success: boolean;
    data: UpdateRubricaResult;
    correlationId?: string;
}

export class RubricaApiError extends Error {
    status?: number;
    correlationId?: string;

    constructor(message: string, status?: number, correlationId?: string) {
        super(message);
        this.name = "RubricaApiError";
        this.status = status;
        this.correlationId = correlationId;
    }
}

export async function UpdateRubricaAPI(
    userId: string,
    payload: UpdateRubricaPayload,
    abortLike?: AbortLike,
): Promise<UpdateRubricaResult> {
    try {
        const url = `${BASE}/lsd/rubrica/${encodeURIComponent(userId)}/overrides`;
        const response = await FetchData<ResponseEnvelope>(url, "PATCH", payload, abortLike);
        if (!response?.data?.item) throw new Error("Risposta di aggiornamento non valida.");
        return response.data;
    } catch (error: any) {
        if (error?.name === "AbortError") throw error;

        const backend = error?.message;
        const message =
            typeof backend === "string"
                ? backend
                : backend?.message || backend?.msg || error?.message || "Errore durante l'aggiornamento della Rubrica.";

        throw new RubricaApiError(message, Number(error?.status) || undefined, backend?.correlationId);
    }
}
