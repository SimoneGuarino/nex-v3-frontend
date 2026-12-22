import { fidoJson, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import {
    BaseFidoFetchParams,
    FidoListStateSetters,
    TakeChargeOfFidoRequestResponse,
} from "../types/fidoRequestTypes";
import { FidoRequestDTO } from "../types/fidoRequestTypes";
import { getFidoRequestList } from "./getFidoRequestList";
import { appendChronologyLocally, buildChronologyRecord } from "../utils/fidoChronologyHelpers";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";
import { ActionOnBlockParams } from "context/GeneralDataContext";
import { enqueueSnackbar } from "components/MessageBox";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface TakeChargeOfFidoRequestParams extends BaseFidoFetchParams, FidoListStateSetters {
    elementSelected: FidoRequestDTO;
    reloadData: typeof getFidoRequestList;
    rowSelected: number | null;
    ActionOnBlock: (args: ActionOnBlockParams) => void;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Prende in carico una richiesta fido per l'utente corrente.
 * Se l'operazione non va a buon fine lato backend (es. già presa in carico da altri),
 * ricarica l'intera lista per mostrare lo stato aggiornato.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param elementSelected Richiesta fido da prendere in carico
 * @param reloadData Funzione da richiamare per ricaricare la lista in caso di fallimento
 * @param setFidoRequestList Setter per la lista delle richieste fido
 * @param setLoadState Setter per lo stato di caricamento, passato a `reloadData`
 * @returns void
 */
export async function takeChargeOfFidoRequest({
    userContext,
    abortController,
    elementSelected,
    setFidoRequestList,
    setLoadState,
    reloadData,
    rowSelected,
    ActionOnBlock,
}: TakeChargeOfFidoRequestParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;

    const currentUser = userContext.details;

    try {
        setLoadState(true);

        await fidoJson<TakeChargeOfFidoRequestResponse>(userContext, 
            import.meta.env.VITE_API_CUSTOMERSFIDO +
            "fido-requests/" +
            elementSelected._id +
            "/take-charge",
            "PATCH",
            null,
            abortController
        );

        appendChronologyLocally({
            setFidoRequestList,
            requestId: elementSelected._id,
            buildUpdate: () => ({
                record: buildChronologyRecord({ stato: 1, statoPrecedente: 0, currentUser }),
                patch: {
                    Stato: 1,
                    DettagliUtenteTaskInCarico: {
                        ID: currentUser._id,
                        NomeCompleto: `${currentUser.nome} ${currentUser.cognome}`,
                    },
                },
            }),
        });
        if (isFidoSessionCurrent(userContext)) {
            try { await ActionOnBlock({ data: { idb: elementSelected._id }, tp: 1 }); }
            catch { enqueueSnackbar("Presa in carico salvata; chat non aggiornata.", { type: "warning" }); }
        }
    } catch (error: unknown) {
        const status = (error as { status?: number })?.status;

        if (status === 409) {
            const conflictMessage =
                (error as { message?: { msg?: string } })?.message?.msg ??
                "Un altro utente ha già preso in carico questa richiesta.";
            enqueueSnackbar(conflictMessage, { title: "Ops..", variant: "warning" });
            await reloadData({
                userContext,
                abortController,
                setFidoRequestList,
                setLoadState,
            });
        } else {
            handleFidoFetchError(
                error,
                "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
                "takeChargeOfFidoRequest"
            );
        }
    } finally {
        setLoadState(false);
    };
};