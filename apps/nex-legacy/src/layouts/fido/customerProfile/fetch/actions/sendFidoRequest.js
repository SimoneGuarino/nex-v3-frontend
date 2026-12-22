import { enqueueSnackbar } from "components/MessageBox";
import { fidoJson, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";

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
        return false;
    }

    try {
        const res = await fidoJson(userContext, 
            import.meta.env.VITE_API_CUSTOMERSFIDO + "rgis-fdo",
            "POST",
            { usawr: userASW },
            abortController
        );

        if (!isFidoSessionCurrent(userContext)) return false;
        handleClose();
        enqueueSnackbar(res.msg, {
            title: "Fido",
            type: "success",
        });
        return true;
    } catch (error) {
        if (error?.name === "AbortError") return false;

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
        return false;
    }
}
