// src/layouts/queryAS400/fetchData/postQuery.ts
/**
 * Chiamata POST per creare una nuova query AS400.
 * Se `tags` e omesso o vuoto la query risulta pubblica.
 */
import { enqueueSnackbar } from "components/MessageBox";
import { FetchData } from "examples/Fetch";
import type { AbortLike } from "../types";
import {
    normalizeQuery,
    type QueryAS400API,
    type QueryAS400,
    type CreateQueryBody,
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
                : status === 409
                    ? "esiste gia una query con questo titolo"
                    : status === 400
                        ? "richiesta non valida"
                        : fallback);

    enqueueSnackbar(msg, { title: status >= 500 ? "Errore server" : "Ops...", type: "error" });
}

/**
 * POST /queries/save
 * @returns query creata (raw o normalizzata) oppure null in caso errore
 */
export async function CreateQueryAPI({
    body,
    abortLike,
    baseUrl = BASE,
    parseDates = false,
}: {
    body: CreateQueryBody;
    abortLike: AbortLike;
    baseUrl?: string;
    parseDates?: boolean;
}): Promise<QueryAS400API | QueryAS400 | null> {
    const url = `${baseUrl}/queries/save`;
    const aligned = alignParamsAndQueryForBackend(body.query, body.params ?? []);

    // sanificazione difensiva FE (il backend sanifica comunque)
    const payload: CreateQueryBody = {
        titolo: body.titolo,
        query: aligned.query,
        descrizione: typeof body.descrizione === "string" ? body.descrizione : body.descrizione ?? undefined,
        tags: Array.isArray(body.tags) ? sanitizeTagsClient(body.tags) : undefined,
        params: aligned.params,
    };

    try {
        const data = await FetchData<QueryAS400API>(url, "POST", payload, abortLike);
        return parseDates ? normalizeQuery(data) : data;
    } catch (err) {
        notifyApiError(err, "errore durante la creazione della query");
        return null;
    }
}
