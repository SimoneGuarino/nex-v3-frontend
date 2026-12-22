import { enqueueSnackbar } from "components/MessageBox";
import { fidoJson, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import {
    BaseFidoFetchParams,
    FidoListStateSetters,
    UpdateFidoRequestStatusResponse,
} from "../types/fidoRequestTypes";
import { FidoRequestDTO } from "../types/fidoRequestTypes";
import { AllowedFidoRequestStatus } from "../types/fidoRequestTypes";
import { appendChronologyLocally, buildChronologyRecord } from "../utils/fidoChronologyHelpers";
import { handleFidoFetchError } from "../utils/fidoFetchErrorHandler";
import { requireUserDetails } from "../utils/fidoUserGuards";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————

interface UpdateFidoRequestStatusParams extends BaseFidoFetchParams, FidoListStateSetters {
    fidoRequestSelected: Pick<FidoRequestDTO, "_id">;
    newStatus: AllowedFidoRequestStatus;
    comment: string;
    rowSelected: number | null;
    closeCommentPanel: () => void;
    finalAction?: () => void | Promise<void>;
}

// ——————————————————————————————————————————————————————————
// FETCH
// ——————————————————————————————————————————————————————————

/**
 * Cambia lo stato di una richiesta fido (es. approvata, rifiutata, re-impostata in attesa).
 * Se il nuovo stato è "in attesa" (0), svuota anche l'assegnatario, perché nessuno
 * sta più gestendo la richiesta.
 * @param userContext Stato utente corrente
 * @param abortController Controller per abortire la richiesta
 * @param fidoRequestSelected Richiesta fido di cui cambiare lo stato
 * @param newStatus Nuovo stato da inviare al backend e da applicare localmente
 * @param comment Commento opzionale associato al cambio di stato
 * @param setFidoRequestList Setter per la lista delle richieste fido
 * @param rowSelected Indice della riga da aggiornare localmente
 * @param setLoadActionState Setter per lo stato di caricamento dell'azione
 * @param closeCommentPanel Callback per chiudere il pannello dei commenti dopo il salvataggio
 * @returns Promise<void>
 */
export async function updateFidoRequestStatus({
    userContext,
    abortController,
    fidoRequestSelected,
    newStatus,
    comment,
    setFidoRequestList,
    rowSelected,
    setLoadState,
    closeCommentPanel,
    finalAction,
}: UpdateFidoRequestStatusParams): Promise<void> {
    if (!requireUserDetails(userContext)) return;
    const currentUser = userContext.details;

    try {
        await fidoJson<UpdateFidoRequestStatusResponse>(userContext, 
            import.meta.env.VITE_API_CUSTOMERSFIDO +
            "fido-requests/" +
            fidoRequestSelected._id +
            "/status",
            "PATCH",
            {
                csts: newStatus,
                cmt: comment,
            },
            abortController
        );

        appendChronologyLocally({
            setFidoRequestList,
            requestId: fidoRequestSelected._id,
            buildUpdate: (item) => ({
                record: buildChronologyRecord({
                    stato: newStatus,
                    statoPrecedente: item.Stato !== newStatus ? item.Stato : undefined,
                    currentUser,
                    commento: comment || null,
                }),
                patch: {
                    Stato: newStatus,
                    DettagliUtenteTaskInCarico:
                        newStatus === 0
                            ? { ...item.DettagliUtenteTaskInCarico, ID: null, NomeCompleto: null }
                            : item.DettagliUtenteTaskInCarico,
                },
            }),
        });

        closeCommentPanel();
        enqueueSnackbar("Lo stato della richiesta è stato modificato correttamente.", {
            title: "Successo",
            type: "success",
        });
    } catch (error: unknown) {
        handleFidoFetchError(
            error,
            "Sembra non sia stato possibile recuperare i dati richiesti, perfavore contatta un tecnico.",
            "updateFidoRequestStatus"
        );
        return;
    } finally {
        setLoadState(false);
    }
    try {
        if (isFidoSessionCurrent(userContext) && !abortController.current?.signal.aborted) await finalAction?.();
    } catch (error: unknown) {
        console.error("Fido: stato salvato, azione successiva fallita", error);
        enqueueSnackbar("Stato salvato; alcune azioni successive non sono riuscite.", { type: "error" });
    }
}
