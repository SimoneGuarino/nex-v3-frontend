import { enqueueSnackbar } from "components/MessageBox";

/**
 * Gestisce in modo uniforme gli errori delle chiamate FetchData usate in gestioneRichieste:
 * ignora silenziosamente gli AbortError (richieste annullate volontariamente),
 * logga l'errore originale in console e mostra un messaggio all'utente.
 * Centralizza qui il fallback perché ogni fetchData/*.ts ripeteva lo stesso blocco.
 */
export function handleFidoFetchError(error: unknown, fallbackMsg: string, logPrefix: string): void {
    const e = error as { name?: string; msg?: string; message?: string };
    if (e?.name === "AbortError") return;

    console.error(`[${logPrefix}] error:`, error);
    enqueueSnackbar(e?.msg || e?.message || fallbackMsg, {
        title: "Ops..",
        type: "error",
    });
}
