import { enqueueSnackbar } from "components/MessageBox";
import { BuyerAssistantFetch, isBuyerAssistantCurrent } from "./transport";
import type { BuyerAssistantRequestContext } from "../scope";

export interface queueElement {
    quantita: number;
    prefisso_brand: string;
    data_prenotazione: string;
    orizzonte_temporale: number | null;
}

export interface queueListResponse {
    success: boolean
    data: queueElement[]
    avgTime: number | null
};

// ——————————————————————————————————————————————————————————
// API CALLS
// ——————————————————————————————————————————————————————————
/**
 * Recupera la lista di attesa delle prenotazioni noPromo
 * @param abortController - controller per abort
 * @param setData - callback per impostare i dati
 * @param ChangeLoadStatus - callback per aggiornare lo stato di loading
 */
export function GetQueueListAPI(context: BuyerAssistantRequestContext, { abortController, setData, ChangeLoadStatus }: {
    abortController: any,
    setData: (prev: queueListResponse) => void,
    ChangeLoadStatus: ({ from, bool }: { from: string, bool: boolean }) => void;
}): void {


    BuyerAssistantFetch<any>(context, `${import.meta.env.VITE_API_PRODUCTS}noPromo/lista-attesa`, "GET", null, abortController)
        .then((res: any) => {
            if (!isBuyerAssistantCurrent(context, abortController)) return;
            if (res && res.success) {
                const rows = Array.isArray(res.data)
                    ? res.data
                    : Array.isArray(res?.data?.data)
                        ? res.data.data
                        : [];

                setData({
                    success: true,
                    data: rows.map((row: any) => ({
                        quantita: Number(row?.quantita ?? 0),
                        prefisso_brand: typeof row?.prefisso_brand === "string" ? row.prefisso_brand : "",
                        data_prenotazione: typeof row?.data_prenotazione === "string" ? row.data_prenotazione : "",
                        orizzonte_temporale: typeof row?.orizz_temporale === "number" ? row.orizz_temporale : null,
                    })),
                    avgTime: (() => {
                        const raw = res?.avgTime;
                        const parsed = typeof raw === "number" ? raw : Number(raw);
                        return Number.isFinite(parsed) ? parsed : null;
                    })()
                });
            } else {
                setData({
                    success: false,
                    data: [],
                    avgTime: null
                });
            };
            if (isBuyerAssistantCurrent(context, abortController)) ChangeLoadStatus({ from: 'queue-list', bool: false });
        })
        .catch((errorState: any) => {
            if (isBuyerAssistantCurrent(context, abortController)) ChangeLoadStatus({ from: 'queue-list', bool: false });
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

                if (!error_ || error_.trim() === "") {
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
