/**
 * Mutation della finestra di validità della Quotazione.
 *
 * Lo stesso endpoint backend distingue automaticamente:
 * - DRAFT_EDIT: modifica ordinaria della BOZZA;
 * - EXTEND: proroga governata di una APERTA scaduta.
 *
 * Il FE non invia una modalità privilegiata: invia nuova scadenza/motivo e il server ricava la semantica dal
 * documento corrente, applicando capability, optimistic concurrency e audit.
 */

import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————
type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export type EditQuotationValidityPayload = {
    fine?: string | null;
    /** Usato esclusivamente dalla proroga post-BOZZA. Il backend decide la modalità. */
    reason?: string | null;
};

export type EditQuotationValidityResponse = {
    msg?: string;
    mode?: "DRAFT_EDIT" | "EXTEND";
    changed?: boolean;
    quotation?: {
        _id?: string;
        stato?: string;
        finestraValidita?: {
            inizio?: string | Date;
            fine?: string | Date;
        };
        updated_at?: string | Date;
    } | null;
};

export interface EditQuotationValidityProps {
    abortController: AbortLike;
    user?: UserState | null;
    quotationId: string;
    payload: EditQuotationValidityPayload;
    HandleComplete: (data: EditQuotationValidityResponse) => void;
    HandleError: (msg: string) => void;
    ChangeLoadStatus?: (payload: { from: string; bool: boolean }) => void;
};

const isObjectId = (v?: string) =>
    typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v ?? "");

// ——————————————————————————————————————————————————————————
// API
// ——————————————————————————————————————————————————————————
/**
 * Invia la nuova validità della Quotazione.
 *
 * Il client non forza la modalità: la stessa mutation può rappresentare un edit di BOZZA oppure una proroga
 * di una APERTA scaduta. Orders deriva la modalità dal documento corrente e applica i relativi guard.
 */
export const EditQuotationValidityAPI = async ({
    abortController,
    user,
    quotationId,
    payload,
    HandleComplete,
    HandleError,
    ChangeLoadStatus,
}: EditQuotationValidityProps): Promise<void> => {
    const FROM = "cart_editQuotationValidity";

    try {
        if (!user || !user.details) {
            HandleError("Utente non autenticato.");
            return;
        }

        ChangeLoadStatus?.({ from: FROM, bool: true });

        const errors: string[] = [];
        if (!isObjectId(quotationId)) errors.push("Id quotazione non valido");
        if (!payload || Object.keys(payload).length === 0) errors.push("Payload mancante");

        if (errors.length > 0) {
            HandleError(`Validazione fallita: ${errors.join("; ")}`);
            return;
        }

        const base = import.meta.env.VITE_API_ORDER ?? "";
        const url = new URL(`${base}quotations/${quotationId}/range-validity`);

        const res = await FetchData<EditQuotationValidityResponse>(
            url.toString(),
            "PATCH",
            payload,
            abortController,
        );

        HandleComplete(res);
    } catch (err: unknown) {
        const e = err as { name?: string; message?: any };
        if (e?.name !== "AbortError") {
            const backendMsg =
                typeof e?.message === "string"
                    ? e.message
                    : e?.message?.msg ||
                      "Errore durante il salvataggio della validità della quotazione.";
            console.error("[EditQuotationValidityAPI] error:", err);
            HandleError(backendMsg);
        }
    } finally {
        ChangeLoadStatus?.({ from: FROM, bool: false });
    }
};
