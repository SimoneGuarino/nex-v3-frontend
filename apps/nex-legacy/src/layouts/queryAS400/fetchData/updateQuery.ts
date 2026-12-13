// src/layouts/queryAS400/fetchData/updateQuery.ts
/**
 * PATCH aggiornamento query AS400 (titolo/query/descrizione/tags/params).
 * Gestione tags/params:
 * - omesso: non modifica
 * - []: query pubblica
 * - null: reset esplicito (backend lo tratta come [])
 */
import { enqueueSnackbar } from "components/MessageBox";
import { FetchData } from "examples/Fetch";
import type { AbortLike } from "../types";
import {
    normalizeQuery,
    type QueryAS400API,
    type QueryAS400,
    type UpdateQueryPatch,
    sanitizeTagsClient,
    alignParamsAndQueryForBackend,
} from "../types";

const BASE = (import.meta.env.VITE_API_REGISTRY || "").replace(/\/+$/, "");

/**
 * Normalizza e mostra errore API su snackbar.
 * @param err
 * @param fallback
 */
function notifyApiError(err: any, fallback: string) {
    const status = err?.status ?? 0;
    const payload = err?.message;
    const msg =
        (payload && (payload.msg || payload.message || payload.error || payload.details)) ||
        (status === 401
            ? "non autorizzato (token mancante o invalido)"
            : status === 403
                ? "accesso negato (ruolo insufficiente)"
                : status === 404
                    ? "query non trovata"
                    : status === 409
                        ? "esiste gia una query con questo titolo"
                        : status === 400
                            ? "richiesta non valida"
                            : fallback);

    enqueueSnackbar(msg, { title: status >= 500 ? "Errore server" : "Ops...", type: "error" });
}

/**
 * PATCH /queries/update/:id
 * @returns query aggiornata (raw o normalizzata) oppure null in caso errore
 */
export async function UpdateQueryAPI({
    id,
    patch,
    abortLike,
    baseUrl = BASE,
    parseDates = false,
}: {
    id: string;
    patch: UpdateQueryPatch;
    abortLike: AbortLike;
    baseUrl?: string;
    parseDates?: boolean;
}): Promise<QueryAS400API | QueryAS400 | null> {
    const url = `${baseUrl}/queries/update/${encodeURIComponent(id)}`;

    // sanificazione difensiva FE su tags/params
    const payload: any = { ...patch };
    if (Object.prototype.hasOwnProperty.call(patch, "tags")) {
        if (Array.isArray(patch.tags)) {
            payload.tags = sanitizeTagsClient(patch.tags);
        } else if (patch.tags === null) {
            payload.tags = null;
        } else {
            delete payload.tags;
        }
    }

    if (Object.prototype.hasOwnProperty.call(patch, "params")) {
        if (Array.isArray(patch.params)) {
            const aligned = alignParamsAndQueryForBackend(typeof payload.query === "string" ? payload.query : "", patch.params);
            payload.params = aligned.params;
            // se la query e presente nella patch, riallinea anche i placeholder
            if (typeof payload.query === "string") payload.query = aligned.query;
        } else if (patch.params === null) {
            payload.params = null;
        } else {
            delete payload.params;
        }
    }

    try {
        const data = await FetchData<QueryAS400API>(url, "PATCH", payload, abortLike);
        return parseDates ? normalizeQuery(data) : data;
    } catch (err) {
        notifyApiError(err, "errore durante l'aggiornamento della query");
        return null;
    }
}
