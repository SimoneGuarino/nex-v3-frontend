// src/layouts/queryAS400/fetchData/getQueries.ts
/**
 * Fetch lista query AS400.
 * Di default usa il filtro ruoli gia applicato dal backend.
 * Opzionalmente puo applicare anche un filtro client-side di safety net.
 */
import { enqueueSnackbar } from "components/MessageBox";
import { FetchData } from "examples/Fetch";
import type { AbortLike } from "../types";
import {
    normalizeQueriesMany,
    type QueryAS400API,
    type QueryAS400,
    sanitizeTagsClient,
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
        (payload && (payload.msg || payload.error || payload.details)) ||
        (status === 401
            ? "non autorizzato (token mancante o invalido)"
            : status === 403
                ? "accesso negato (ruolo insufficiente)"
                : status === 404
                    ? "risorsa non trovata"
                    : status === 400
                        ? "richiesta non valida"
                        : fallback);

    enqueueSnackbar(msg, { title: status >= 500 ? "Errore server" : "Ops...", type: "error" });
}

/**
 * Filtro ruoli client-side opzionale.
 * Replica la logica di visibilita del backend su `tags`.
 * @param list
 * @param roles
 * @param isAdminDev
 * @returns
 */
function filterByRolesClient<T extends { tags?: string[] }>(
    list: T[],
    roles: number[],
    isAdminDev: boolean
): T[] {
    if (isAdminDev) return list;
    const roleSet = new Set(roles.map((n) => String(n)));
    return list.filter((item) => {
        const tags = sanitizeTagsClient((item as any).tags);
        return tags.length === 0 || tags.some((t) => roleSet.has(t));
    });
}

/**
 * GET /queries/get
 * @returns query raw o normalizzate in base a `parseDates`; null in caso errore
 */
export async function LoadQueriesAPI({
    abortLike,
    baseUrl = BASE,
    parseDates = false,
    onComplete,
    clientFilter,
}: {
    abortLike: AbortLike;
    baseUrl?: string;
    parseDates?: boolean;
    onComplete: (data: QueryAS400API[] | QueryAS400[] | null) => void;
    clientFilter?: { roles: number[]; isAdminDev: boolean };
}) {
    const url = `${baseUrl}/queries/get`;

    await FetchData<QueryAS400API[]>(url, "GET", null, abortLike)
        .then((data) => {
            // normalizzazione shape/date se richiesta
            const normalized = parseDates ? normalizeQueriesMany(data) : data;

            // filtro safety net client-side opzionale
            const finalData =
                clientFilter && Array.isArray(normalized)
                    ? filterByRolesClient(normalized as any[], clientFilter.roles, clientFilter.isAdminDev)
                    : normalized;

            onComplete(finalData);
        })
        .catch((err) => {
            notifyApiError(err, "errore durante il recupero delle query");
            onComplete(null);
        });
}
