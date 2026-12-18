import { BuyerAssistantFetch, isBuyerAssistantCurrent } from "./transport";
import type { BuyerAssistantRequestContext } from "../scope";
import { enqueueSnackbar } from "components/MessageBox";
import { GeneralAPIProps } from "../types/types";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————

// Modalità supportate dal menu di prenotazione.
export type ReservationMode = "brand" | "linea" | "raggruppamento";

// Campi presenti in tutte le modalità di prenotazione.
type CommonReservationPayload = {
    orizz_temporale: number;  // 1 = 30 giorni, 2 = 60 giorni.
    buyer?: string; // Codice buyer opzionale. Viene inviato solamente quando un admin/dev vuole fare la prenotazione per un buyer.
};

// Configurazione dei filtri appartenenti a un singolo brand.
export type SingleBrandFilters = {
    brand: string; // Codice brand obbligatorio.
    prefissi: string[]; // Uno o più prefissi obbligatori.
    linea?: string; // Codice linea opzionale.
    gruppo?: string; // Codice gruppo opzionale.
    famiglia?: string; // Codice famiglia opzionale.
};

// Payload della prenotazione per brand.
export type ReservationByBrandPayload = CommonReservationPayload & {
  reservationType: "brand";
  brands: SingleBrandFilters[]; // Filtri dei brand selezionati
  linee?: never; // Impedisce di inviare contemporaneamente anche le linee.
  raggruppamenti?: never; // Impedisce di inviare contemporaneamente anche i raggruppamenti.
};

// Payload della prenotazione per linea.
export type ReservationByLinePayload = CommonReservationPayload & {
  reservationType: "linea";
  linee: string[]; // Codici linea selezionati.
  brands?: never; // Impedisce di inviare contemporaneamente anche i brand.
  raggruppamenti?: never; // Impedisce di inviare contemporaneamente anche i raggruppamenti
};

// Payload della prenotazione per raggruppamento
export type ReservationByGroupingPayload = CommonReservationPayload & {
  reservationType: "raggruppamento";
  raggruppamenti: string[]; // Codici raggruppamento selezionati.
  brands?: never; // Impedisce di inviare contemporaneamente anche i brand.
  linee?: never; // Impedisce di inviare contemporaneamente anche le linee
};

// Il payload può avere una sola delle tre forme.
export type ReservationPayload =
    | ReservationByBrandPayload
    | ReservationByLinePayload
    | ReservationByGroupingPayload


export type ReservationResult = {
  reservationType: ReservationMode; // Modalità di prenotazione.
  orizz_temporale: number;
  brands?: SingleBrandFilters[]; // Sarà valorizzato nelle prenotazioni per brand.
  linee?: string[] // Sarà valorizzato nelle prenotazioni per linea.
  raggruppamenti?: string[] // Sarà valorizzato nelle prenotazioni per raggruppamento.
  productsFound: number;
  totalInserted: number;
  totalUpdated: number;
  totalSkipped: number;
};

export type ReservationResponse = {
    success: boolean;
    message: string;
    data: ReservationResult;
};

type MakeReservationAPIProps = GeneralAPIProps & {
    payload: ReservationPayload;
    onSuccess?: (data: ReservationResult) => void;
};

/**
 * registra prodotti in product List sulla base dei filtri selezionati
 * @param abortController - controller to cancel the request
 * @param payload - ReservationPayload
 * @param onSuccess - callback with ReservationResult
 * @param onError - optional error callback
 * @param setLoading - optional loading setter
 * @returns Promise<void>
 */
export async function MakeReservationAPI(context: BuyerAssistantRequestContext, {
    abortController,
    payload,
    onSuccess,
    onError,
    setLoading,
}: MakeReservationAPIProps): Promise<void> {
    try {
        setLoading?.(true);

        const url = `${import.meta.env.VITE_API_PRODUCTS}noPromo/prenota`;
      
        const res = await BuyerAssistantFetch<ReservationResponse>(context, url, "POST", payload, abortController);
        if (!isBuyerAssistantCurrent(context, abortController)) return;

        if (res && res.success) {
            const { totalInserted, totalUpdated, totalSkipped, productsFound } = res.data;

            let msg = `Operazione completata: prodotti trovati ${productsFound}. Inseriti: ${totalInserted}`;
            if (totalUpdated) msg += `, aggiornati: ${totalUpdated}`;
            if (totalSkipped) msg += `, saltati: ${totalSkipped}`;

            enqueueSnackbar(msg, {
                title: "Successo",
                type: "success",
            });

            onSuccess?.(res.data);
        } else {
            enqueueSnackbar("La prenotazione non è andata a buon fine.", {
                title: "Attenzione",
                type: "warning",
            });
        }
    } catch (error: any) {
        if (error?.name === "AbortError" || !isBuyerAssistantCurrent(context, abortController)) return;

        let errorMsg = "Errore durante la prenotazione.";

        if (error?.status === 400) {
            const msg = error?.message?.message || error?.message?.msg || error?.message;
            errorMsg = typeof msg === "string" ? msg : "Dati non validi. Controlla i campi e riprova.";
        } else if (error?.status === 403) {
            errorMsg = "Non hai i permessi per prenotare questo prodotto.";
        } else if (error?.status === 404) {
            errorMsg = "Prodotto non trovato.";
        }

        enqueueSnackbar(errorMsg, {
            title: "Errore",
            type: "error",
        });

        onError?.(error);
    } finally {
        if (isBuyerAssistantCurrent(context, abortController)) setLoading?.(false);
    }
}
