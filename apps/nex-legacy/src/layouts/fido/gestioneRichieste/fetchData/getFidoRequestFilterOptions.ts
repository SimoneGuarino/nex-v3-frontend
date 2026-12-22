import { fidoJson } from "layouts/fido/shared/fidoTransport";
import { BaseFidoFetchParams, FidoRequestFilterOptions } from "../types/fidoRequestTypes";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface GetFidoRequestFilterOptionsParams extends BaseFidoFetchParams {
    setFilterOptions: React.Dispatch<React.SetStateAction<FidoRequestFilterOptions>>;
    setLoadState: React.Dispatch<React.SetStateAction<boolean>>;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Recupera le liste di amministrativi e commerciali usate dai filtri
 * del pannello di ricerca delle richieste fido.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param setFilterOptions Setter per le liste di amministrativi e commerciali
 * @param setLoadState Setter per lo stato di caricamento
 * @param openErrorSB Callback eseguita in caso di errore
 * @returns Promise<void>
 */
export async function getFidoRequestFilterOptions({
    userContext,
    abortController,
    setFilterOptions,
    setLoadState,
}: GetFidoRequestFilterOptionsParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;
    try {
        const filterOptions = await fidoJson<FidoRequestFilterOptions>(userContext, 
            `${import.meta.env.VITE_API_CUSTOMERSFIDO}fido-requests/filter-options`,
            "GET",
            null,
            abortController
        );

        setFilterOptions(filterOptions);
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "getFidoRequestFilterOptions"
        );
    } finally {
        setLoadState(false);
    }
}
