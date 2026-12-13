/**
 * Questo file contiene il contratto HTTP frontend della compilazione monetaria di Fase 2.
 * Invia TTRAS, REAL, motivazione facoltativa e metadata di conferma, poi riceve la riconciliazione aggiornata con il relativo audit.
 * Identità, autorizzazione e calcolo DIFF FT restano esclusivamente sul backend.
 */

// FetchData applica token, serializzazione JSON e gestione AbortController già usati dal modulo.
import { FetchData } from "examples/Fetch";

// AbortRef mantiene compatibilità con gli altri client HTTP della sezione Costi.
type AbortRef = { current: AbortController | null };
// AbortLike accetta sia il controller diretto sia il riferimento React.
type AbortLike = AbortController | AbortRef;

// Il payload rappresenta il contratto usato dal nuovo form, compatibile con il campo opzionale del backend.
export interface ManualMonetaryCompletionPayload {
    // real contiene il costo effettivo verificato dall'operatore.
    real: number;
    // ttras contiene il trasporto confermato o modificato nel nuovo form.
    ttras: number;
    // reason rende auditabile la decisione quando l'operatore sceglie di descriverla.
    reason?: string;
    // idempotencyKey protegge dai retry e dal doppio click.
    idempotencyKey: string;
    // expectedVersion impedisce di chiudere un record già modificato.
    expectedVersion: number;
}

// La response espone il read model finale e i metadata audit.
export interface ManualMonetaryCompletionResponse {
    // msg alimenta la notifica di successo.
    msg: string;
    // reconciliation contiene lo stato MATCHED e la nuova versione.
    reconciliation: Record<string, unknown>;
    // manualCompletion contiene l'audit restituito dal server.
    manualCompletion: {
        id?: string;
        mode: "MONETARY_COMPLETION";
        // reason è null quando la compilazione è stata confermata senza motivazione.
        reason: string | null;
        actorId: string;
        actorLabel: string;
        completedAt: string;
        correlationId: string;
        idempotencyKey: string;
    };
}

// Gli argomenti separano l'id nel path dal body validato.
interface ManualMonetaryCompletionArgs {
    // reconciliationId identifica il documento da aggiornare.
    reconciliationId: string;
    // payload contiene soltanto importi e metadata pubblici della compilazione.
    payload: ManualMonetaryCompletionPayload;
    // abortController annulla la richiesta quando il pannello viene chiuso.
    abortController?: AbortLike;
}

/** Invia la chiusura monetaria all'endpoint Fase 2. */
export function manualMonetaryCompletion({
    // reconciliationId viene codificato per sicurezza nel segmento URL.
    reconciliationId,
    // payload è già stato validato dal form.
    payload,
    // abortController segue il ciclo di vita del pannello.
    abortController,
}: ManualMonetaryCompletionArgs): Promise<ManualMonetaryCompletionResponse> {
    // Un id vuoto viene rifiutato prima di eseguire una chiamata non valida.
    if (!String(reconciliationId ?? "").trim()) {
        // La Promise rejected viene gestita dalla stessa UI degli errori server.
        return Promise.reject(new Error("Identificativo riconciliazione mancante."));
    }
    // La base URL resta quella già configurata per il servizio Logistics.
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/reconciliations/${encodeURIComponent(
        String(reconciliationId).trim()
    )}/manual-monetary-completion`;
    // FetchData aggiunge automaticamente il token della sessione.
    return FetchData<ManualMonetaryCompletionResponse>(
        // url segue il percorso esplicito del requisito.
        url,
        // POST modifica lo stato della riconciliazione.
        "POST",
        // Il body non include mai utente o campi di sicurezza.
        payload,
        // Il controller evita aggiornamenti UI dopo la chiusura.
        abortController
    );
}

// Il default export mantiene una modalità di import coerente con manualMatch.
export default manualMonetaryCompletion;
