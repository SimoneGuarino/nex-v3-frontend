/**
 * Mutation della nota generale Quotazione.
 *
 * Contratto UX: editing inline solo in BOZZA, massimo 2000 caratteri, stringa vuota = rimozione.
 * Il controllo definitivo di stato/ownership vive comunque sul backend; questa funzione non deve contenere
 * logica di autorizzazione duplicata.
 */

import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export interface EditQuotationNoteResponse {
    msg?: string;
    note?: string | null;
    updated_at?: string | Date;
}

export interface EditQuotationNoteProps {
    abortController: AbortLike;
    user?: UserState | null;
    quotationId: string;
    note: string | null;
}

const isObjectId = (value?: string) =>
    typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value ?? "");

/**
 * Aggiorna esclusivamente la nota generale della quotazione.
 *
 * La business rule definitiva resta lato backend:
 * - quotazione in stato BOZZA;
 * - commerciale proprietario oppure Admin/Dev autorizzato;
 * - massimo 2000 caratteri;
 * - stringa vuota/null => rimozione della nota.
 *
 * Il client non invia identità/ruolo: vengono risolti dal token autenticato.
 */
export const EditQuotationNoteAPI = async ({
    abortController,
    user,
    quotationId,
    note,
}: EditQuotationNoteProps): Promise<EditQuotationNoteResponse> => {
    if (!user?.details) {
        throw new Error("Utente non autenticato.");
    }
    if (!isObjectId(quotationId)) {
        throw new Error("Id quotazione non valido.");
    }
    if (note !== null && typeof note !== "string") {
        throw new Error("Nota generale non valida.");
    }
    if (typeof note === "string" && note.length > 2000) {
        throw new Error("La nota generale non può superare i 2000 caratteri.");
    }

    try {
        const base = import.meta.env.VITE_API_ORDER ?? "";
        const url = new URL(`${base}quotations/${quotationId}/note`);

        return await FetchData<EditQuotationNoteResponse>(
            url.toString(),
            "PATCH",
            { note },
            abortController,
        );
    } catch (err: unknown) {
        const error = err as { name?: string; message?: any };
        if (error?.name === "AbortError") throw err;

        const backendMessage =
            typeof error?.message === "string"
                ? error.message
                : error?.message?.msg ||
                "Errore durante l'aggiornamento della nota generale della quotazione.";

        console.error("[EditQuotationNoteAPI] error:", err);
        throw new Error(backendMessage);
    }
};
