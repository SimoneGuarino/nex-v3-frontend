import { enqueueSnackbar } from "components/MessageBox";
import { postSblocco, sbloccoError } from "../../api";
import SendLogs from "logs/index";
import type { UserState } from "types/UserContext";
import { Notifications } from "utils/index";

interface FindOrderAPIProps {
    userContext: UserState;
    abortController: any;
    tp: number;
    objToSend: any;
    setErr: (prev: boolean) => void;
    setOnLoad: (prev: boolean) => void;
    ChangeSendPanelStatus: () => void;
    setHandleNote: (prev: string) => void;
    setFBAlreadyInRequest: (prev: boolean) => void;
    setSuccess: (prev: boolean) => void;
    onCommitted: (saved: any) => void;
}

const escapeHtml = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function SendRequestAPI({ userContext, abortController, setErr, setOnLoad, ChangeSendPanelStatus,
    tp, objToSend, setHandleNote, setFBAlreadyInRequest, setSuccess, onCommitted }: FindOrderAPIProps): void {
    if (!userContext?.details) { setOnLoad(false); return; }
    const details = userContext.details;
    postSblocco("et-rq", { tp, dati: objToSend }, abortController)
        .then(async (response: any) => {
            const saved = response?.data;
            if (!saved?._id || (tp === 1 && saved.stato !== objToSend.stato)) {
                throw new Error("Conferma dal server non valida");
            }
            // From this point the mutation is committed. A notification failure is not a failed save.
            setOnLoad(false);
            try { onCommitted(saved); } catch (error) {
                console.error("Sblocco ordini: aggiornamento UI non riuscito", error);
                enqueueSnackbar("Richiesta salvata. Aggiorna la lista per visualizzare il nuovo stato.", { title: "Aggiornamento lista", type: "warning" });
            }
            ChangeSendPanelStatus();
            setHandleNote("");
            if (tp === 0) setFBAlreadyInRequest(true);
            setSuccess(true);
            if (tp === 0 || tp === 2) {
                enqueueSnackbar("Richiesta inviata con successo, l'esito ti verrà inviato tramite notifica.", { title: "Inviato correttamente", type: "success" });
                return;
            }
            const recipient = saved.creata?.da?.username;
            if (!recipient) {
                enqueueSnackbar("Esito salvato, destinatario della notifica non disponibile.", { title: "Notifica non inviata", type: "warning" });
                return;
            }
            const body_: any = {
                desc: `<p>Gentile utente, riguardo alla sua richiesta di <em>sblocco ordine</em> per il cliente:
                <strong>${escapeHtml(saved.cliente?.nome)}</strong>,
                la informiamo che il fido da Lei richiesto è stato <strong><em>${saved.stato === 1 ? "Approvato" : "Rifiutato"}.</em></strong></p>
                ${saved.esito?.nota ? "<p>Per il seguente motivo:</p>" + saved.esito.nota : ""}`,
                modality: "Singola", timerMode: false, type: "Info",
                user_from: details.username,
                user_from_details: { nome: "Sistema", fullName: "Sistema", system: true },
                user_target: [recipient], usersTargetStatus: "Tutti",
            };
            try { await SendLogs(userContext.token, "Notification", "commerciale/sblocco_ordini", null, null, body_); }
            catch (error) { console.error("Sblocco ordini: log notifica non disponibile", error); }
            try {
                await Notifications({ _id: details._id, body: body_, userToken: userContext.token });
            } catch (error) {
                console.error("Sblocco ordini: notifica non inviata", error);
                enqueueSnackbar("Esito salvato, ma non è stato possibile inviare la notifica.", { title: "Notifica non inviata", type: "warning" });
            }
        }).catch((error: any) => {
            if (error?.name === "AbortError") return;
            setOnLoad(false);
            const message = sbloccoError(error, "Non è stato possibile salvare la richiesta. Aggiorna i dati e riprova.");
            enqueueSnackbar(message || "Non è stato possibile salvare la richiesta. Aggiorna i dati e riprova.", { title: "Ops..", type: "error" });
        });
}
