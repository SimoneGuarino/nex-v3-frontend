//src\layouts\quotazioni\fetchdata\agent\cart\addProducts.ts
import { FetchData } from "examples/Fetch";
import { Stato } from "layouts/quotazioni/types/quotations";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";
import type { ClosureDraft } from "../../types/closure";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————
type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export type OpenQuotationStateResponse = {
    ok?: boolean;
    msg?: string;
    _id?: string;
};

export type OpenQuotationStateError = {
    status?: number;
    code?: string;
    message: string;
    textRequestIds?: string[];
    duplicates?: { _id: string; codice?: string; cig?: string; cup?: string; stato?: Stato; created_at?: string }[];
};

export interface AddProductsProps {
    abortController: AbortLike;
    user?: UserState | null;
    quotationId: string;
    state: string;
    extraParams?: {
        closed_reason?: string;
        forceOpen?: boolean;
        closureDraft?: ClosureDraft;
    };
    duplicateCheck: {
        setDuplicateModalOpen: (open: boolean) => void;
        setDuplicateCandidates: (candidates: { _id: string; codice?: string; cig?: string; cup?: string; stato?: Stato; created_at?: string }[]) => void;
        pendingOpenRef: MutableRefObject<{ id: string; state: string } | null>;
    };
    HandleComplete: (payload: OpenQuotationStateResponse) => void;
    HandleError: (error: OpenQuotationStateError) => void;
    ChangeLoadStatus?: (args: { from: string; bool: boolean }) => void;
};

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————

const isObjectId = (v: unknown): v is string =>
    typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v.trim());

const getErrorMessage = (payload: any, fallback: string) => {
    if (typeof payload?.message === "string" && payload.message.trim()) return payload.message;
    if (typeof payload?.msg === "string" && payload.msg.trim()) return payload.msg;
    return fallback;
};

/**
 * Aggiunge prodotti al carrello di una quotazione
 * @param abortController Controller per abortire la richiesta
 * @param quotationId Id della quotazione
 * @param item Dati del prodotto da aggiungere
 * @param HandleComplete Callback eseguita al completamento con successo
 * @param HandleError Callback eseguita in caso di errore
 * @param ChangeLoadStatus Callback per aggiornare lo stato di caricamento
 * @returns id della riga creata o parametro msg qual'ora fosse una modifica 
 */
export async function OpenQuotationAPI({
    abortController,
    quotationId,
    state,
    extraParams,
    duplicateCheck,
    HandleComplete,
    HandleError,
    ChangeLoadStatus,
}: AddProductsProps): Promise<void> {
    const FROM = "editQuotationState";

    try {
        ChangeLoadStatus?.({ from: FROM, bool: true });

        if (!isObjectId(quotationId)) {
            HandleError({
                message: "id quotazione non valido.",
            });
            return;
        }

        if (!state) {
            HandleError({
                message: "Si è verificato un errore interno: dati prodotto mancanti.",
            });
            return;
        }

        if (state.startsWith("VALIDAZIONE") && state.endsWith("RIFIUTATA") && !extraParams?.closed_reason) {
            HandleError({
                message: "Per rifiutare una quotazione è necessario inserire un motivo di rifiuto.",
            });
            return;
        }

        const base = import.meta.env.VITE_API_ORDER ?? "";
        const url = new URL(`${base}quotations/${quotationId}/state`);

        const res = await FetchData<OpenQuotationStateResponse>(
            url.toString(),
            "POST",
            { state, ...extraParams },
            abortController
        );

        HandleComplete(res ?? {});
    } catch (err: unknown) {
        const e = err as { name?: string; status?: number; message?: any };
        if (e?.name === "AbortError") {
            return;
        }

        const payload = e?.message;
        const error: OpenQuotationStateError = {
            status: e?.status,
            code: payload?.code,
            message: getErrorMessage(
                payload,
                "Errore durante il cambio di stato della quotazione.",
            ),
            textRequestIds: Array.isArray(payload?.textRequestIds) ? payload.textRequestIds : undefined,
            duplicates: Array.isArray(payload?.duplicates) ? payload.duplicates : undefined,
        };

        if (error.code === "DUPLICATE_QUOTATION") {
            duplicateCheck.setDuplicateCandidates(error.duplicates ?? []);
            duplicateCheck.setDuplicateModalOpen(true);
            duplicateCheck.pendingOpenRef.current = { id: quotationId, state };
            HandleError(error);
            return;
        }

        console.error("[OpenQuotationAPI] error:", err);
        HandleError(error);
    } finally {
        ChangeLoadStatus?.({ from: FROM, bool: false });
    }
}
