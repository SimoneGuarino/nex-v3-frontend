import type { PromoPeriod, PromoProductSortField } from "./detailsData";
import type { AbortRef, FetchFileResult } from "examples/Fetch/FetchFileDataV2";
import { createAndDownloadPdfJob } from "./pdfJobDownload";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————

/**
 * Parametri necessari per generare il PDF Promo/Listini.
 * Devono essere coerenti con quelli utilizzati per caricare i prodotti mostrati a video.
 */
export type FetchPromoExportPdfParams = {
    abortRef?: AbortRef; // Permette di annullare una precedente richiesta di esportazione ancora in corso.
    promoCode: string; // odice della promozione selezionata.
    period: PromoPeriod; // Periodo utilizzato per cercare la promozione: ATTUALI, FUTURE oppure CUSTOM.
    from?: string; // Data di inizio promozione richiesta solamente per il periodo CUSTOM.
    to?: string; // Data di fine promozione richiesta solamente per il periodo CUSTOM.
    listino?: string | string[]; // Listino applicato ai risultati. Il backend lo utilizza come preferenza: se il prodotto non possiede quel listino, usa il primo listino disponibile.
    productCode?: string; // Eventuale codice prodotto scelto mediante la ricerca mirata.
    onlyAvailable?: boolean; // Se true, il PDF contiene solamente prodotti con disponibilità positiva.
    sortField?: PromoProductSortField; // Ordinamento utilizzato nella schermata.
    sortDirection?: "asc" | "desc"; // Ordinamento utilizzato nella schermata.
};


// ——————————————————————————————————————————————————————————
// MAIN FUNCTION
// ——————————————————————————————————————————————————————————

/**
 * Richiede al backend il PDF della promozione.
 * FetchFileData aggiunge automaticamente: Authorization: Bearer <JWT utente>
 */
export async function fetchPromoExportPdf(
    params: FetchPromoExportPdfParams
): Promise<FetchFileResult> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";

    const searchParams = new URLSearchParams();

    searchParams.set("period", params.period); // Il periodo è obbligatorio per il backend.

    // from e to devono essere inviati solamente quando l'utente ha effettuato una ricerca CUSTOM.
    if (params.period === "CUSTOM") {
        if (params.from) searchParams.set("from", params.from);
        if (params.to) searchParams.set("to", params.to);
    }

    // Il listino può essere singolo oppure multiplo. In caso di array lo inviamo come:  listino=03,04
    if (Array.isArray(params.listino)) {
        if (params.listino.length > 0) searchParams.set("listino", params.listino.join(","));
    } else if (params.listino) {
        searchParams.set("listino", params.listino);
    }

    // Filtro opzionale sul singolo prodotto.
    if (params.productCode) searchParams.set("productCode", params.productCode);

    // Il parametro viene inviato solamente quando il filtro "Solo disponibili" è attivo. Se manca, il backend lo considera false.
    if (params.onlyAvailable === true) searchParams.set("onlyAvailable", "true");

    // Invia lo stesso ordinamento utilizzato per la lista mostrata all'utente.
    if (params.sortField) searchParams.set("sortField", params.sortField);

    if (params.sortDirection) searchParams.set("sortDirection", params.sortDirection);

    const url = `${base}products/promo/pdf/` + encodeURIComponent(params.promoCode) + `?${searchParams.toString()}`;

    /**
     * Products crea il job Rabbit da inviare a Drive. createAndDownloadPdfJob:
     * 1. riceve il jobId;
     * 2. interroga Drive;
     * 3. scarica il PDF quando è pronto. attende Drive e scarica il PDF pronto.
     */
    return createAndDownloadPdfJob(url, params.abortRef);
}
