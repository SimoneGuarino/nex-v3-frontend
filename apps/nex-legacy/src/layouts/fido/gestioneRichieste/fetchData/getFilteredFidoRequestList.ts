import { fidoJson } from "layouts/fido/shared/fidoTransport";
import {
    BaseFidoFetchParams,
    FidoListStateSetters,
    GetFilteredFidoRequestListResponse,
} from "../types/fidoRequestTypes";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

export interface SearchParams {
    state: string | number;
    amm: string | null;
    com: string | null;
    dateRange: {
        da: Date;
        a: Date;
    } | null;
}

interface GetFilteredFidoRequestListParams extends BaseFidoFetchParams, FidoListStateSetters {
    searchParams: SearchParams;
    onSuccess?: () => void;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Cerca le richieste fido che corrispondono ai criteri di filtro applicati
 * (stato, amministrativo, commerciale, intervallo di date).
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param setFidoRequestList Setter per la lista delle richieste fido risultanti dalla ricerca
 * @param searchParams Criteri di ricerca applicati
 * @param setLoadState Setter per lo stato di caricamento
 * @param onSuccess Callback opzionale eseguita solo se la ricerca va a buon fine
 * @returns Promise<void>
 */
export async function getFilteredFidoRequestList({
    userContext,
    abortController,
    setFidoRequestList,
    searchParams,
    setLoadState,
    onSuccess,
}: GetFilteredFidoRequestListParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;

    try {
        const res = await fidoJson<GetFilteredFidoRequestListResponse>(userContext, 
            `${import.meta.env.VITE_API_CUSTOMERSFIDO}fido-requests/search`,
            "POST",
            {
                srp: searchParams,
            },
            abortController
        );

        setFidoRequestList(res.data);
        onSuccess?.();
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "getFilteredFidoRequestList"
        );
    } finally {
        setLoadState(false);
    }
}
