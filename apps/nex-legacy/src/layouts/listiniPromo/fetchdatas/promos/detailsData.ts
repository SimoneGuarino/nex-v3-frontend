// src/layouts/listiniPromo/fetchdatas/promos/detailsData.ts
import type { MutableRefObject } from "react";
import { FetchData } from "examples/Fetch";
import type { WarehouseProductListino } from "./warehouseData";

export type PromoPeriod = "ATTUALI" | "FUTURE" | "CUSTOM"; //"SCADUTE" |

/**
 * Campi ordinabili supportati dall'endpoint Promo/Listini.
 * `customerPrice` non è presente perché il prezzo cliente
 * esiste solamente nel flusso Interroga magazzino.
 */
export type PromoProductSortField =
    | "productCode"
    | "denominazioneUscita"
    | "descrizioneArticolo"
    | "codiceListino"
    | "firstTierPrice"

export type ProductImageInfo = {
    highPic?: string | null;
    lowPic?: string | null;
    pic500x500?: string | null;
    thumbPic?: string | null;
};

export type WarehouseAvailability = {
    codiceMagazzino: string;
    descrizioneMagazzino: string;
    disponibilita: number | null;
    quantitaOrdinata: number | null;
    quantitaInArrivo: number | null; // WQTIA del singolo magazzino.
    dataConsegna: string | null;
};

export type PromotionProduct = {
    productCode: string;
    denominazioneUscita: string;
    descrizioneArticolo: string;
    codiceListino: string;
    descrizioneListino: string;
    /** prezzo del primo scaglione (raw, lato BE) */
    firstTierPrice: number | null;
    image?: ProductImageInfo | null;
    /** disponibilità per magazzino restituite dal BE */
    disponibilitaMagazzini?: WarehouseAvailability[] | null;
    /** dettaglio promo/listini collegati al prodotto nel flusso magazzino */
    listini?: WarehouseProductListino[];
    /** totale disponibilita gia' calcolato dal backend nel flusso magazzino */
    disponibilitaTotale?: number | null;
    /** somma delle quantità in arrivo di tutti i magazzini, già calcolata dal BE */
    quantitaInArrivoTotale?: number | null;
    /** listino usato per risolvere il prezzo mostrato nel flusso magazzino */
    selectedListinoCode?: string;
    /** true quando il prodotto proviene da una ricerca magazzino effettuata richiedendo un prezzo cliente.*/
    customerPriceRequested?: boolean;
    /** Prezzo del cliente selezionato. Null significa che il prezzo cliente non è disponibile.*/
    selectedCustomerPrice?: number | null;
    /** prezzo promo attivo sul listino selezionato (se presente) */
    selectedPromoPrice?: number | null;
    /** true quando esiste una promo attiva sul listino visualizzato */
    hasActivePromo?: boolean;
    /** codice promo attiva mostrabile nella UI magazzino */
    activePromoCode?: string | null;
    /** descrizione promo attiva mostrabile nella UI magazzino */
    activePromoDescription?: string | null;
    /** inizio validita promo attiva (ISO yyyy-mm-dd) */
    activePromoStartDate?: string | null;
    /** fine validita promo attiva (ISO yyyy-mm-dd) */
    activePromoEndDate?: string | null;
};

export type PromotionInfo = {
    promoCode: string;
    description: string;
    startDate: string | null;
    endDate: string | null;
    classification: string | null;
    visibility: string | null;
    productsCount: number;
};

export type PromoDetailsResponse = PromotionInfo & {
    products: PromotionProduct[];
    pagination: {
        offset: number;
        limit: number;
        total: number;
    };
    metadata: {
        generatedAt: string;
        partial: boolean;
        /**
         * Warning funzionali opzionali inviati dal backend.
         *
         * Per il bug "promo con visibilita' mista" il BE puo' inviare:
         * - code: "PROMO_MIXED_VISIBILITY"
         * - details.visibilities: elenco dei valori WVIOF trovati (es. ["S", "G"]).
         *
         * In questo modo la UI non deve dedurre anomalie dai dati grezzi:
         * riceve un segnale esplicito e puo' mostrare informazioni chiare all'utente.
         */
        warnings?: Array<{
            code: string;
            message: string;
            details?: Record<string, unknown>;
        }>;
    };
};

type FetchPromoDetailsParams = {
    abortController: MutableRefObject<AbortController | null>;
    promoCode: string;
    period: PromoPeriod;
    from?: string;
    to?: string;
    offset?: number;
    limit?: number;
    listino?: string | string[];  // multi-listino supportato
    productCode?: string;         // opzionale, per ricerca mirata
    sortField?: PromoProductSortField;
    sortDirection?: "asc" | "desc";
    onlyAvailable?: boolean; // Se true, include solamente prodotti con disponibilità positiva in almeno un magazzino qualsiasi.
};

export async function fetchPromoDetails({
    abortController,
    promoCode,
    period,
    from,
    to,
    offset = 0,
    limit = 20,
    listino,
    productCode,
    sortField,
    sortDirection,
    onlyAvailable,
}: FetchPromoDetailsParams): Promise<PromoDetailsResponse> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";

    const params = new URLSearchParams();
    params.set("period", period);
    if (period === "CUSTOM") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
    }
    params.set("offset", String(offset));
    params.set("limit", String(limit));

    if (Array.isArray(listino)) {
        if (listino.length > 0) {
            params.set("listino", listino.join(","));
        }
    } else if (listino) {
        params.set("listino", listino);
    }

    if (productCode) params.set("productCode", productCode);
    if (onlyAvailable === true) params.set("onlyAvailable", "true");
    if (sortField) params.set("sortField", sortField);
    if (sortDirection) params.set("sortDirection", sortDirection);

    const url = `${base}products/promo/details/${encodeURIComponent(
        promoCode
    )}?${params.toString()}`;

    return await FetchData<PromoDetailsResponse>(
        url,
        "GET",
        null,
        abortController
    );
}




