import { enqueueSnackbar } from "components/MessageBox";
import { BuyerAssistantFetch, isBuyerAssistantCurrent } from "./transport";
import type { BuyerAssistantRequestContext } from "../scope";

export interface lastUpdateResponse {
    success: boolean
    dataAggiornamentoGestioneScorte: string
    dataAggiornamentoAS: string
};

// ——————————————————————————————————————————————————————————
// API CALLS
// ——————————————————————————————————————————————————————————
/**
 * Recupera la data dell'ultimo aggiornamento
 * @param abortController - controller per abort
 * @param setData - callback per impostare i dati
 * @param ChangeLoadStatus - callback per aggiornare lo stato di loading
 */
export function GetLastUpdateAPI(context: BuyerAssistantRequestContext, { abortController, setData, ChangeLoadStatus }: {
    abortController: any,
    setData: (prev: lastUpdateResponse) => void,
    ChangeLoadStatus: ({ from, bool }: { from: string, bool: boolean }) => void;
}): void {


    BuyerAssistantFetch<any>(context, `${import.meta.env.VITE_API_PRODUCTS}noPromo/ultima-modifica`, "GET", null, abortController)
        .then((res: any) => {
            if (!isBuyerAssistantCurrent(context, abortController)) return;
            if (res && res.success) {
                const dataAggiornamentoGestioneScorte = res.data.dataAggiornamentoGestioneScorte
                const dataAggiornamentoAS = res.dataAs.dataAggiornamentoAS
                // typeof res.dataAggiornamento === "string"
                //     ? res.dataAggiornamento
                //     : typeof res?.data?.dataAggiornamentoGestioneScorte === "string"
                //         ? res.data.dataAggiornamento
                //         : "N.D.";

                setData({
                    success: true,
                    dataAggiornamentoGestioneScorte,
                    dataAggiornamentoAS
                });
            };
            if (isBuyerAssistantCurrent(context, abortController)) ChangeLoadStatus({ from: 'last-update', bool: false });
        })
        .catch((errorState: any) => {
            if (isBuyerAssistantCurrent(context, abortController)) ChangeLoadStatus({ from: 'last-update', bool: false });
            if (errorState.name !== 'AbortError' && isBuyerAssistantCurrent(context, abortController)) {
                let error_ = "";
                const error: string | { [key: string]: string } | undefined = errorState?.message;
                console.error(errorState);
                if (error) {
                    if (typeof error === 'string') {
                        error_ = error;
                    } else if (error !== undefined && error?.msg) {
                        error_ = error.msg;
                    };
                };

                if (!error_ || error_.trim() == "") {
                    error_ = "Sembra che ci sia stato un problema nel retrive dei dati nella tabella, perfavore contatta un tecnico."
                }

                enqueueSnackbar(error_, {
                    title: 'Ops..',
                    type: 'error',
                });
                return;
            };
        });
};
