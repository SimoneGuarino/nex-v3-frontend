/**
 * Layer dati per la nuova "Interrogazione magazzino" del pannello Listini e Promo.
 *
 * Questo file centralizza tutte le chiamate FE verso le nuove rotte BE dedicate
 * al requisito "Listini e Promo / Interrogazione magazzino".
 *
 * - Il flusso storico promo continua a usare detailsData.ts, listData.ts,
 *   searchData.ts ed exportCSV.ts;
 * - il nuovo flusso magazzino deve poter cercare prodotti anche senza promo
 *   selezionata e senza periodo promo obbligatorio;
 * - la UI deve lavorare su prodotti unici, con listini e disponibilità
 *   agganciati come dati interni del prodotto;
 * - Il listino selezionato determina il prezzo di listino associato al prodotto.
 *   L'eventuale prezzo promozionale mantiene sempre la precedenza.
 * - Se viene selezionato un cliente: viene mostrato il prezzo cliente, quando disponibile;
 * - il download CSV magazzino ha una rotta separata rispetto all'export promo
 *   storico.
 *
 * Le rotte BE usate qui sono:
 * - GET /products/promo/warehouse/filters
 * - GET /products/promo/warehouse/search
 * - GET /products/promo/warehouse/export
 *
 * In questo modo il resto del frontend non deve conoscere i dettagli tecnici
 * degli endpoint o dei nomi query param usati dal backend.
 */

import type { MutableRefObject } from "react";
import { FetchData } from "examples/Fetch";
import {
    FetchFileData,
    type AbortRef,
    type FetchFileResult,
} from "examples/Fetch/FetchFileDataV2";
import type { ProductImageInfo, PromoPeriod, PromoProductSortField } from "./detailsData";
import { createAndDownloadPdfJob } from "./pdfJobDownload";

/**
 * Opzione generica usata nei menu della maschera magazzino.
 *
 * Esempi:
 * - linea
 * - gruppo
 * - famiglia
 * - magazzino
 *
 * `code` è il valore tecnico da mandare al backend (codice prodotto).
 * `description` è il testo leggibile da mostrare all'utente.
 */
export type WarehouseFilterOption = {
    code: string;
    description: string;
};

/**
 * Opzione specifica per il brand.
 *
 * Alcuni dati legacy usano il concetto di prefisso brand.
 * Per questo il brand espone anche `prefix`, oltre a `code`.
 */
export type WarehouseBrandOption = WarehouseFilterOption & {
    prefix: string;
};

/**
 * Risposta della rotta /warehouse/filters.
 *
 * Serve a popolare la maschera iniziale "Interroga magazzino":
 * - brand
 * - linee
 * - gruppi
 * - famiglie
 * - magazzini
 *
 * Questa chiamata non esegue la ricerca prodotti.
 * Recupera solo i valori disponibili per costruire i menu del frontend.
 */
export type WarehouseFiltersResponse = {
    filters: {
        brands: WarehouseBrandOption[];
        lines: WarehouseFilterOption[];
        groups: WarehouseFilterOption[];
        families: WarehouseFilterOption[];
        warehouses: WarehouseFilterOption[];
    };
    metadata: {
        generatedAt: string;
        partial: boolean;
    };
};

/**
 * Snapshot minimo del cliente selezionato. Salviamo codice e ragione sociale.
 */
export type WarehouseCustomerSelection = {
    code: string;
    name: string;
};

/**
 * Nell'Interroga magazzino sono ammessi solamente i periodi usati per individuare promo attuali o future.
 * CUSTOM appartiene esclusivamente al flusso Promo/Listini.
 */
export type WarehousePromoPeriod = Exclude<PromoPeriod, "CUSTOM">;

/**
 * Filtri che la UI può usare per interrogare il magazzino.
 *
 * I primi sei campi sono i filtri prodotto richiesti dal requisito:
 * - brand
 * - linea
 * - gruppo
 * - famiglia
 * - codice prodotto
 * - descrizione prodotto
 *
 * Almeno uno di questi deve essere valorizzato prima di cercare.
 *
 * Gli altri campi sono opzionali:
 * - customer: se selezionato, richiede il prezzo cliente da mostrare. Se non esiste, la UI segnala l'assenza del prezzo cliente.
 * - promoCode: limita l'eventuale promo associata, senza restringere i prodotti;
 * - period: seleziona il periodo delle eventuali promo considerate;
 * - listino: determina il prezzo principale mostrato, senza restringere i prodotti;
 * - warehouseCode: non filtra la ricerca a video; viene usato solo dal CSV magazzino per scaricare un file piu' mirato quando l'utente lo richiede.
 * - onlyAvailable: se true include solamente prodotti con disponibilità in almeno un magazzino.
 * - onlyOnPromo: se true include solamente i prodotti con almeno una promo attiva sul listino selezionato.  La promo mostrata viene scelta utilizzando la logica già esistente nel backend.
 */
export type WarehouseSearchFilters = {
    brands?: string[];
    lines?: string[];
    groups?: string[];
    families?: string[];
    productCode?: string;
    description?: string;
    customer?: WarehouseCustomerSelection | null; // Cliente opzionale usato per richiedere il prezzo personalizzato. Non è un filtro sui prodotti e non rende valida da solo la ricerca.
    promoCode?: string;
    period?: WarehousePromoPeriod | null;
    listino?: string | string[] | null;
    warehouseCode?: string | string[];
    onlyAvailable?: boolean // Se true, include solamente prodotti con disponibilità positiva in almeno un magazzino qualsiasi. Se assente equivale a false.
    onlyOnPromo?: boolean; // Se true, include soltanto prodotti con almeno una promo attiva oggi. con listino: la promo deve appartenere al listino richiesto; senza listino: la promo può appartenere a qualsiasi listino.
};

/**
 * Disponibilità di un prodotto su un singolo magazzino.
 *
 * Questo dato alimenta il dettaglio operativo "Disponibilità per magazzino".
 */
export type WarehouseAvailability = {
    codiceMagazzino: string;
    descrizioneMagazzino: string;
    disponibilita: number | null;
    quantitaOrdinata: number | null;
    quantitaInArrivo: number | null // WQTIA del singolo magazzino
    dataConsegna: string | null;
};

/**
 * Informazioni promo/listino disponibili per un prodotto.
 *
 * Il requisito chiede che il prodotto compaia una sola volta in lista.
 * Per questo i listini non diventano righe separate, ma vengono raccolti
 * dentro l'array `listini` del prodotto.
 *
 * I campi firstTier/secondTier rappresentano gli scaglioni prezzo/sconto
 * restituiti dal backend, quando presenti nel DB IBM i.
 */
export type WarehouseProductListino = {
    promoCode: string;
    promoDescription: string;
    startDate: string | null;
    endDate: string | null;
    codiceListino: string;
    descrizioneListino: string;
    firstTierPrice: number | null;
    firstTierQtyFrom: number | null;
    firstTierQtyTo: number | null;
    firstTierDiscount: number | null;
    secondTierPrice: number | null;
    secondTierQtyFrom: number | null;
    secondTierQtyTo: number | null;
    secondTierDiscount: number | null;
};

/**
 * Prodotto restituito dalla nuova ricerca magazzino.
 *
 * Questo è il modello principale della nuova UI:
 * - listini disponibili come array interno;
 * - eventuale promo attiva tramite campi dedicati;
 * - immagine Icecat opzionale;
 * - prezzo corrente già risolto dal backend.
 */
export type WarehouseSearchProduct = {
    productCode: string;
    denominazioneUscita: string;
    descrizioneArticolo: string;
    image?: ProductImageInfo | null; // Immagine Icecat restituita da warehouse/search. Può essere null quando il prodotto non è presente in Icecat.
    brandPrefix: string | null;
    brandDescription: string | null;
    lineCode: string | null;
    lineDescription: string | null;
    groupCode: string | null;
    groupDescription: string | null;
    familyCode: string | null;
    familyDescription: string | null;
    disponibilitaTotale: number | null;
    disponibilitaMagazzini: WarehouseAvailability[];
    quantitaInArrivoTotale: number | null; // Somma delle WQTIA di tutti i magazzini.
    listini: WarehouseProductListino[];
    // Prezzo listino base da mostrare nella card in modalita Interroga magazzino.
    selectedListinoPrice: number | null; // Prezzo del listino effettivamente selezionato.
    selectedListinoCode: string;
    customerPriceRequested: boolean; // True quando la ricerca è stata eseguita richiedendo il prezzo di uno specifico cliente.
    selectedCustomerPrice: number | null; // Prezzo personalizzato del cliente. number: prezzo cliente disponibile; null: prezzo cliente non presente per questo prodotto. Il valore zero è un prezzo valido.
    // Campi opzionali per supportare il confronto con eventuale promo attiva.
    selectedPromoPrice?: number | null;
    hasActivePromo?: boolean;
    // Dati descrittivi promo attiva usati dalla card/tabella in modalita magazzino.
    activePromoCode?: string | null;
    activePromoDescription?: string | null;
    activePromoStartDate?: string | null;
    activePromoEndDate?: string | null;
};

/**
 * Risposta della rotta /warehouse/search.
 *
 * Contiene:
 * - items: prodotti trovati;
 * - pagination: dati per paginazione/infinite scroll;
 * - metadata: filtri effettivamente interpretati dal backend.
 */
export type WarehouseSearchResponse = {
    items: WarehouseSearchProduct[];
    pagination: {
        offset: number;
        limit: number;
        totalItems: number;
        returnedItems: number;
    };
    metadata: {
        generatedAt: string;
        partial: boolean;
        filters: {
            brands: string[];
            lines: string[];
            groups: string[];
            families: string[];
            productCode: string;
            description: string;
            onlyAvailable?: boolean;
            onlyOnPromo?: boolean;
        };
        customerCode: string | null; // Cliente effettivamente interpretato dal backend. Null quando la ricerca non richiede un prezzo cliente.
        promoCode: string | null;
        period: WarehousePromoPeriod | null;
        listini: string[];
        warehouses: string[];
    };
};

/**
 * Parametri per scaricare i filtri iniziali della maschera magazzino.
 *
 * `abortController` serve per annullare la richiesta se l'utente cambia pagina
 * o se il componente viene smontato.
 */
type FetchWarehouseFiltersParams = {
    abortController: MutableRefObject<AbortController | null>;
    /**
     * Filtri tassonomici correnti per ottenere opzioni a cascata dal backend.
     *
     * Esempio:
     * - uno o più brand selezionati restringono le linee;
     * - brand e linee selezionati restringono i gruppi;
     * - brand, linee e gruppi selezionati restringono le famiglie.
     *
     * La famiglia è l'ultimo livello della cascata e non restringe ulteriori menu, quindi non deve provocare il refresh delle opzioni.
     */
    filters?: Pick<WarehouseSearchFilters, "brands" | "lines" | "groups">;
};

/**
 * Campi ordinabili dell'Interroga magazzino.
 * Comprende tutti i campi del flusso Promo/Listini e aggiunge il prezzo del cliente selezionato.
 */
export type WarehouseProductSortField =
    | PromoProductSortField
    | "customerPrice";

/**
 * Parametri per eseguire la ricerca prodotti/magazzino.
 *
 * `filters` contiene i filtri della maschera.
 * `offset` e `limit` servono per paginare i risultati.
 * - `sortField` e `sortDirection`: ordinamento server-side opzionale.
 * 
 *  Se il sort è assente, il backend applica l'ordinamento predefinito.
 */
type FetchWarehouseSearchParams = {
    abortController: MutableRefObject<AbortController | null>;
    filters: WarehouseSearchFilters;
    offset?: number;
    limit?: number;
    sortField?: WarehouseProductSortField;
    sortDirection?: "asc" | "desc";
};

/**
 * Parametri per esportare il CSV della ricerca magazzino.
 *
 * Usa gli stessi filtri della ricerca corrente, ma chiama una rotta BE
 * dedicata che restituisce un file invece di JSON.
 */
export type FetchWarehouseExportCsvParams = {
    abortRef?: AbortRef;
    filters: WarehouseSearchFilters;
};

/**
 * Parametri per generare il PDF di Interroga magazzino.

 * Usa gli stessi filtri e lo stesso ordinamento applicati alla ricerca mostrata a video.
 */
export type FetchWarehouseExportPdfParams = {
    abortRef?: AbortRef;
    filters: WarehouseSearchFilters;
    sortField?: WarehouseProductSortField;
    sortDirection?: "asc" | "desc";
};


/**
 * Converte il valore ricevuto da FDSelect in un array di codici puliti.
 *
 * - elimina valori vuoti;
 * - elimina duplicati;
 * - mantiene l'ordine scelto dall'utente.
 */
export function normalizeWarehouseFilterCodes(value: unknown): string[] {
    if (!Array.isArray(value)) return [];

    return Array.from(
        new Set(
            value
                .filter((item): item is string => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean)
        )
    );
}

/**
 * Aggiunge un parametro testuale alla query string solo se è valorizzato.
 *
 * Evita di mandare al backend parametri vuoti come:
 * - brand=
 * - productCode=
 * - description=
 */
function appendStringParam(params: URLSearchParams, key: string, value?: string | null) {
    const normalized = value?.trim();
    if (normalized) params.set(key, normalized);
}

/**
 * Aggiunge un parametro che può essere singolo o multiplo.
 *
 * Serve per filtri come:
 * - brand, line, group e family;
 * - listino
 * - warehouse
 *
 * Esempi:
 * - "03" diventa listino=03
 * - ["03", "04"] diventa listino=03,04
 */
function appendStringListParam(
    params: URLSearchParams,
    key: string,
    value?: string | string[] | null
) {
    if (Array.isArray(value)) {
        const normalized = value.map((item) => item.trim()).filter(Boolean);
        if (normalized.length > 0) params.set(key, normalized.join(","));
        return;
    }

    appendStringParam(params, key, value);
}

/**
 * Converte i filtri prodotto/promo usati dalla UI nei query params attesi dal backend.
 *
 * Lo stato usa nomi inglesi plurali perché i filtri sono array:
 * - brands
 * - lines
 * - groups
 * - families
 *
 * Il contratto HTTP mantiene parametri singolari per compatibilità:
 * - brand
 * - line
 * - group
 * - family
 *
 * Tenere questa conversione in un solo punto evita di spargere dettagli tecnici
 * nei componenti React.
 */
function buildWarehouseBaseParams(filters: WarehouseSearchFilters) {
    const params = new URLSearchParams();

    // Filtri prodotto richiesti dal requisito.
    appendStringListParam(params, "brand", filters.brands);
    appendStringListParam(params, "line", filters.lines);
    appendStringListParam(params, "group", filters.groups);
    appendStringListParam(params, "family", filters.families);
    appendStringParam(params, "productCode", filters.productCode);
    appendStringParam(params, "description", filters.description);

    // Cliente opzionale: determina il prezzo cliente personalizzato da mostrare (se presente).
    appendStringParam(params, "customerCode", filters.customer?.code);

    // Filtro promo opzionale.
    appendStringParam(params, "promoCode", filters.promoCode);

    // Listino opzionale: determina il prezzo principale, senza restringere i prodotti.
    appendStringListParam(params, "listino", filters.listino);

    // Il magazzino resta fuori dalla ricerca a video: si usa solo nel CSV.

    // Il parametro viene inviato solamente quando il filtro è attivo.
    if (filters.onlyAvailable === true) {
        params.set("onlyAvailable", "true");
    }

    // Il filtro viene inviato soltanto quando attivo.
    if (filters.onlyOnPromo === true) {
        params.set("onlyOnPromo", "true");
    }

    // Periodo promo opzionale: ATTUALI/FUTURE.
    if (filters.period) {
        params.set("period", filters.period);
    }

    return params;
}

/**
 * Query param per la ricerca a video.
 *
 * Il magazzino non viene inviato qui: card, tabella e icona occhio devono mostrare 
 * sempre la disponibilita' completa del prodotto, come nel dettaglio promo/listino. 
 * Il listino viene inviato per risolvere il prezzo principale, ma non filtra i prodotti.
 */
function buildWarehouseSearchParams(filters: WarehouseSearchFilters) {
    return buildWarehouseBaseParams(filters);
}

/**
 * Query param per il download CSV magazzino.
 *
 * Qui invece aggiungiamo `warehouseCode`, perche' il requisito lo usa come
 * filtro pratico prima dello scarico del file e non come filtro della vista.
 */
function buildWarehouseExportParams(filters: WarehouseSearchFilters) {
    const params = buildWarehouseBaseParams(filters);
    appendStringListParam(params, "warehouse", filters.warehouseCode);
    return params;
}

/**
 * Recupera dal backend le opzioni da mostrare nella maschera magazzino.
 *
 * Da chiamare quando l'utente entra nel flusso "Interroga magazzino".
 */
export async function fetchWarehouseFilters({
    abortController,
    filters,
}: FetchWarehouseFiltersParams): Promise<WarehouseFiltersResponse> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";
    const params = new URLSearchParams();

    // Parametri cascata: stessi nomi supportati dal backend.
    appendStringListParam(params, "brand", filters?.brands);
    appendStringListParam(params, "line", filters?.lines);
    appendStringListParam(params, "group", filters?.groups);

    const queryString = params.toString();
    const url = `${base}products/promo/warehouse/filters${queryString ? `?${queryString}` : ""}`;

    return await FetchData<WarehouseFiltersResponse>(
        url,
        "GET",
        null,
        abortController
    );
}

/**
 * Esegue la ricerca magazzino.
 *
 * Questa è la chiamata principale del nuovo flusso.
 * Restituisce prodotti unici, con:
 * - disponibilità totale;
 * - disponibilità per magazzino;
 * - listini/promo disponibili;
 * - prezzo corrente risolto in base al listino.
 */
export async function fetchWarehouseSearch({
    abortController,
    filters,
    offset = 0,
    limit = 50,
    sortField,
    sortDirection,
}: FetchWarehouseSearchParams): Promise<WarehouseSearchResponse> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";
    const params = buildWarehouseSearchParams(filters);

    // Paginazione risultati.
    params.set("offset", String(offset));
    params.set("limit", String(limit));

    // Ordinamento risultati.
    if (sortField) params.set("sortField", sortField);
    if (sortDirection) params.set("sortDirection", sortDirection);

    const url = `${base}products/promo/warehouse/search?${params.toString()}`;

    return await FetchData<WarehouseSearchResponse>(
        url,
        "GET",
        null,
        abortController
    );
}

/**
 * Scarica il CSV della ricerca magazzino.
 *
 * Usa gli stessi filtri della ricerca corrente.
 * Se valorizzato, `warehouseCode` viene applicato solo al file CSV scaricato.
 * La risposta normale è un Blob CSV, ma FetchFileData può restituire JSON
 * se il backend risponde con errore strutturato.
 */
export async function fetchWarehouseExportCsv({
    abortRef,
    filters,
}: FetchWarehouseExportCsvParams): Promise<FetchFileResult> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";
    const params = buildWarehouseExportParams(filters);

    const url = `${base}products/promo/warehouse/export?${params.toString()}`;

    return await FetchFileData(url, {
        method: "GET",
        abortRef,
        responseType: "auto",
    });
}


/**
 * Scarica il PDF di Interroga magazzino.
 *
 * buildWarehouseBaseParams applica gli stessi parametri utilizzati dalla ricerca a video.
 * Non vengono inviati offset e limit perché il PDF contiene tutti i prodotti corrispondenti alla ricerca.
 */
export async function fetchWarehouseExportPdf({
    abortRef,
    filters,
    sortField,
    sortDirection,
}: FetchWarehouseExportPdfParams): Promise<FetchFileResult> {
    const base = import.meta.env.VITE_API_PRODUCTS ?? "";

    // Riutilizza la stessa serializzazione dei filtri utilizzata da warehouse/search.
    const params = buildWarehouseBaseParams(filters);

    // Mantiene nel PDF lo stesso ordinamento scelto dall'utente nella schermata.
    if (sortField) params.set("sortField", sortField);
    if (sortDirection) params.set("sortDirection", sortDirection);


    const url = `${base}products/promo/warehouse/pdf` + `?${params.toString()}`;

    /**
   * Products crea il job Rabbit da inviare a Drive. createAndDownloadPdfJob:
   * 1. riceve il jobId;
   * 2. interroga Drive;
   * 3. scarica il PDF quando è pronto. attende Drive e scarica il PDF pronto.
   */
    return createAndDownloadPdfJob(url, abortRef);
}