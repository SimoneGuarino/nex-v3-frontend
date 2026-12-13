import { enqueueSnackbar } from "components/MessageBox";
import { FetchData } from "../../../../../examples/Fetch";

/**
 * Invia una nuova richiesta fido compilata dal cliente nel wizard.
 * @param {object} userContext Stato utente corrente
 * @param {object} abortController Controller per abortire la richiesta
 * @param {object} userASW Le risposte del wizard, così come costruite progressivamente
 * @param {Function} handleClose Callback eseguita per chiudere il wizard dopo l'invio
 * @returns {Promise<void>}
 */
export async function SendFidoRequestAPI(userContext, abortController, userASW, handleClose) {
    if (!userContext || userContext.details == null) {
        enqueueSnackbar("Sembra che la tua sessione non sia più valida, effettua di nuovo il login.", {
            title: "Ops..",
            type: "error",
        });
        return;
    }

    try {
        const res = await FetchData(
            import.meta.env.VITE_API_CUSTOMERSFIDO + "rgis-fdo",
            "POST",
            { usawr: userASW },
            abortController
        );

        handleClose();
        enqueueSnackbar(res.msg, {
            title: "Fido",
            type: "success",
        });
    } catch (error) {
        if (error?.name === "AbortError") return;

        console.error("[SendFidoRequestAPI] error:", error);
        const backendMsg =
            typeof error?.message === "string"
                ? error.message
                : error?.message?.msg ||
                "Sembra che ci sia stato un problema nel comunicare con il server, perfavore contatta l'assistenza.";
        enqueueSnackbar(backendMsg, {
            title: "Ops..",
            type: "error",
        });
    }
}
