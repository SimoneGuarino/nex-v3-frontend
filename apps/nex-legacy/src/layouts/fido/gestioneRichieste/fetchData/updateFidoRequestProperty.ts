import { fidoJson } from "layouts/fido/shared/fidoTransport";
import {
    BaseFidoFetchParams,
    UpdateFidoRequestPropertyResponse,
    FidoRequestDTO,
    FidoListStateSetters,
} from "../types/fidoRequestTypes";
import { appendChronologyLocally, buildChronologyRecord } from "../utils/fidoChronologyHelpers";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface UpdateFidoRequestPropertyParams
    extends BaseFidoFetchParams, Pick<FidoListStateSetters, "setFidoRequestList"> {
    elementSelected: FidoRequestDTO;
    editChanges: Record<string, string>;
    rowSelected: number | null;
    field: string;
    previousValue: number;
    parsedValue: number;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Aggiorna l'importo richiesto (o altre proprietà, se in futuro supportate dal backend)
 * di una richiesta fido esistente.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param elementSelected Richiesta fido da modificare
 * @param editChanges Mappa delle modifiche da inviare (es. { FidoRichiesto: "50000.5" })
 * @param setFidoRequestList Setter per la lista delle richieste fido
 * @param rowSelected Indice della riga da aggiornare localmente
 * @param field Campo di Dettagli modificato (es. "FidoRichiesto")
 * @param previousValue Valore prima della modifica, registrato nella cronologia
 * @param parsedValue Nuovo valore numerico, da applicare in locale
 * @returns Promise<void>
 */
export async function updateFidoRequestProperty({
    userContext,
    abortController,
    elementSelected,
    editChanges,
    setFidoRequestList,
    rowSelected,
    field,
    previousValue,
    parsedValue,
}: UpdateFidoRequestPropertyParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;
    const currentUser = userContext.details;

    try {
        await fidoJson<UpdateFidoRequestPropertyResponse>(userContext, 
            import.meta.env.VITE_API_CUSTOMERSFIDO + "fido-requests/" + elementSelected._id,
            "PATCH",
            {
                changes: editChanges,
            },
            abortController
        );

        appendChronologyLocally({
            setFidoRequestList,
            requestId: elementSelected._id,
            buildUpdate: (item) => ({
                record: buildChronologyRecord({
                    stato: item.Stato,
                    currentUser,
                    fido: { valore: previousValue, variazione: parsedValue },
                }),
                patch: item.Dettagli ? { Dettagli: { ...item.Dettagli, [field]: parsedValue } } : {},
            }),
        });
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "updateFidoRequestProperty"
        );
    }
}
