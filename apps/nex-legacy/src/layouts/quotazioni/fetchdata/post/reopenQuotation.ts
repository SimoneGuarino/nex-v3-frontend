/**
 * Mutation UX “Riapri Quotazione”.
 *
 * Non riattiva il documento KO: chiede al backend di creare una nuova revisione collegata. La response contiene
 * l'id della nuova Quotazione, che la UI usa per il redirect. Tutti i vincoli (KO, non-MEPA, no branching,
 * autorizzazione commerciale e nuova validità) restano server-side.
 */

import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";

export type ReopenQuotationPayload = {
    reason: string;
    fine: string;
};

export type ReopenQuotationResponse = {
    msg: string;
    quotation: {
        _id: string;
        prog_num?: number | null;
        stato: string;
        revision?: {
            rootQuotationId?: string | null;
            rootQuotationProgNum?: number | null;
            previousQuotationId?: string | null;
            previousQuotationProgNum?: number | null;
            revisionNumber?: number | null;
            reopenedAt?: string | Date | null;
            reopenedBy?: string | null;
            reopenReason?: string | null;
        } | null;
    };
};

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

type Props = {
    quotationId: string;
    payload: ReopenQuotationPayload;
    abortController: AbortLike;
};

/** Richiede una nuova revisione e restituisce l'identificativo della pratica creata per il redirect. */
export async function ReopenQuotationAPI({
    quotationId,
    payload,
    abortController,
}: Props): Promise<ReopenQuotationResponse> {
    const base = import.meta.env.VITE_API_ORDER ?? "";
    const url = new URL(`${base}quotations/${quotationId}/reopen`);

    return FetchData<ReopenQuotationResponse>(
        url.toString(),
        "POST",
        payload,
        abortController,
    );
}
