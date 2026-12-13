import { FetchData } from "examples/Fetch";

type AbortRef = { current: AbortController | null };
type AbortLike = AbortController | AbortRef;

export interface ManualMatchPayload {
    supplier: string;
    supplierOrderNumber: string;
    orphanOrderNumber: string;
}

export interface ManualMatchResponse {
    msg: string;
    manualMatchId: string;
    reconciliationId: string;
    supplier: string;
    supplierOrderNumber: string;
    orphanOrderNumber: string;
    manualOrderNumber: string;
    competenceMonth: string;
}

interface ManualMatchArgs {
    payload: ManualMatchPayload;
    abortController?: AbortLike;
}

function normalizeText(value: unknown): string {
    return String(value ?? "").trim();
}

export function manualMatch({
    payload,
    abortController,
}: ManualMatchArgs): Promise<ManualMatchResponse> {
    const supplier = normalizeText(payload?.supplier).toUpperCase();
    const supplierOrderNumber = normalizeText(payload?.supplierOrderNumber);
    const orphanOrderNumber = normalizeText(payload?.orphanOrderNumber);

    if (!supplier) {
        return Promise.reject(new Error("Parametro obbligatorio mancante: supplier"));
    }
    if (!supplierOrderNumber) {
        return Promise.reject(new Error("Parametro obbligatorio mancante: supplierOrderNumber"));
    }
    if (!orphanOrderNumber) {
        return Promise.reject(new Error("Parametro obbligatorio mancante: orphanOrderNumber"));
    }

    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/manual-match`;

    return FetchData<ManualMatchResponse>(
        url,
        "POST",
        {
            supplier,
            supplierOrderNumber,
            orphanOrderNumber,
        },
        abortController
    );
}

export default manualMatch;
