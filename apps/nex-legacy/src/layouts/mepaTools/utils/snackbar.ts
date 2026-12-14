import { createElement } from "react";
import { closeSnackbar } from "components/MessageBox";

/**
 * Mantiene gli avvisi operativi MEPA in alto a destra e consente all'utente
 * di rimuoverli subito quando coprono i comandi del flusso prodotti.
 */
export function dismissibleMepaSnackbarOptions(variant: "success" | "warning" | "error" | "info") {
    // L'azione riceve la chiave generata dal provider e chiude soltanto lo snackbar selezionato.
    const action = (snackbarId: string | number) => createElement(
        "button",
        {
            type: "button",
            onClick: () => closeSnackbar(snackbarId),
            className: "rounded-md px-2 py-1 text-lg leading-none nex-op-mepa-snackbar-dismiss",
            "aria-label": "Chiudi avviso",
            title: "Chiudi avviso",
        },
        "×",
    );

    // Le opzioni restano locali al modulo MEPA e non alterano gli snackbar del resto dell'applicazione.
    return {
        variant,
        className: "nex-op-mepa-snackbar",
        anchorOrigin: { vertical: "top", horizontal: "right" },
        action,
    } as const;
}
