import { BaseFidoFetchParams, FidoListStateSetters } from "../types/fidoRequestTypes";
import { fidoJson } from "layouts/fido/shared/fidoTransport";
import { FidoRequestDTO } from "../types/fidoRequestTypes";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface GetFidoRequestListParams extends BaseFidoFetchParams, FidoListStateSetters { }

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Recupera l'elenco delle richieste fido per l'utente corrente.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param setFidoRequestList Setter per la lista delle richieste fido
 * @param setLoadState Setter per lo stato di caricamento
 * @param openErrorSB Callback eseguita in caso di errore o utente non autenticato
 * @returns void
 */
export async function getFidoRequestList({
    userContext,
    abortController,
    setFidoRequestList,
    setLoadState,
}: GetFidoRequestListParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;
    try {
        setLoadState(true);

        const res = await fidoJson<FidoRequestDTO[]>(userContext, 
            import.meta.env.VITE_API_CUSTOMERSFIDO + "fido-requests",
            "GET",
            null,
            abortController
        );

        setFidoRequestList(res);
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "getFidoRequestList"
        );
    } finally {
        setLoadState(false);
    }
}
