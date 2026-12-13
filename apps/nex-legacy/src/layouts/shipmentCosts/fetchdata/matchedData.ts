import { FetchData } from "examples/Fetch";
import { buildShippingCostsListParams, ShippingCostsListQueryBase } from "./listShared";
import { normalizeOffset } from "./paginationShared";

type AbortRef = { current: AbortController | null };
type AbortLike = AbortController | AbortRef;

export interface MatchedShippingCostItem {
    // version alimenta il controllo di concorrenza ottimistico della Fase 2.
    version?: number | null;
    _id?: string;
    reconciliationId?: string;
    supplier?: string | null;
    competenceMonth?: string | null;
    orderNumber?: string | null;
    matchStatus?: "MATCHED" | "UNMATCHED" | "PARTIAL" | string | null;
    nolo?: number | null;
    ttras?: number | null;
    real?: number | null;
    diffFt?: number | null;
    commercial?:
    | {
        codice?: string | null;
        descrizione?: string | null;
    }
    | null;
    // internalOrder contiene i dati AS400 collegati dal backend alle righe Matched e Unmatched interne visualizzate.
    internalOrder?: {
        // orderNumber rende verificabile il collegamento con la riconciliazione mostrata.
        orderNumber?: string | null;
        // codiceCliente conserva il riferimento cliente, compresi eventuali zeri iniziali.
        codiceCliente?: string | null;
        // tipoDocumento espone il tipo amministrativo dell'ordine.
        tipoDocumento?: string | null;
        // canaleVenditaScorte identifica il canale AS400 di provenienza.
        canaleVenditaScorte?: string | null;
        // ragioneSocialeCliente mostra il nome completo del cliente.
        ragioneSocialeCliente?: string | null;
        // dataOrdine è una Date MongoDB serializzata dall'API.
        dataOrdine?: string | Date | null;
        // codiceMagazzino identifica il magazzino dell'ordine.
        codiceMagazzino?: string | null;
        // codiceModalitaPagamento conserva il codice di pagamento AS400.
        codiceModalitaPagamento?: string | null;
        // numeroBolla resta nullo quando la bolla non esiste.
        numeroBolla?: string | null;
        // dataBolla è una Date MongoDB serializzata dall'API.
        dataBolla?: string | Date | null;
        // numeroFattura resta nullo quando la fattura non esiste.
        numeroFattura?: string | null;
        // dataFattura è una Date MongoDB serializzata dall'API.
        dataFattura?: string | Date | null;
        // valoreContrassegno rappresenta l'importo dell'eventuale contrassegno.
        valoreContrassegno?: number | null;
        // valtotTotale rappresenta il totale dell'ordine AS400.
        valtotTotale?: number | null;
        // codiceModalitaSpedizione identifica la modalità di spedizione.
        codiceModalitaSpedizione?: string | null;
        // codiceModalitaConsegna identifica la modalità di consegna.
        codiceModalitaConsegna?: string | null;
        // carrierCode conserva il codice vettore AS400 prima della normalizzazione fornitore.
        carrierCode?: string | null;
        // pesoKg espone il peso totale in chilogrammi.
        pesoKg?: number | null;
        // volumeM3 espone il volume totale in metri cubi.
        volumeM3?: number | null;
        // colli espone il numero di colli dell'ordine.
        colli?: number | null;
        // contrassegno indica se l'ordine prevede il contrassegno.
        contrassegno?: string | null;
        // utenteUltimaManutenzione identifica l'ultimo operatore AS400.
        utenteUltimaManutenzione?: string | null;
        // areaGeografica conserva il codice territoriale AS400.
        areaGeografica?: string | null;
        // localitaCliente mostra la località di destinazione.
        localitaCliente?: string | null;
        // provinciaCliente mostra la sigla della provincia di destinazione.
        provinciaCliente?: string | null;
        // percentualeScontoTrasporto espone lo sconto trasporto applicato.
        percentualeScontoTrasporto?: number | null;
        // valoreTrasportoIntero espone il componente trasporto calcolato a valore.
        valoreTrasportoIntero?: number | null;
        // valoreTrasportoPercentuale espone il componente trasporto percentuale.
        valoreTrasportoPercentuale?: number | null;
    } | null;
    componentRowIds?: string[];
    snapshotId?: string | null;
    executionId?: string | null;
    warnings?: string[];
    // manualMatch distingue tutti gli esiti manuali dai risultati automatici.
    manualMatch?: boolean | null;
    // manualMatchStillValid evita di presentare come attiva una chiusura successivamente invalidata.
    manualMatchStillValid?: boolean | null;
    // manualCompletion espone i metadata audit necessari a badge, tooltip e dettaglio.
    manualCompletion?: {
        reason?: string | null;
        actorId?: string | null;
        actorLabel?: string | null;
        completedAt?: string | Date | null;
        correlationId?: string | null;
        idempotencyKey?: string | null;
    } | null;
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
    [key: string]: unknown;
}

export interface MatchedShippingCostsResponse {
    offset: number;
    limit: number;
    total: number;
    hasMore: boolean;
    items: MatchedShippingCostItem[];
}

interface GetMatchedDataArgs {
    offset?: number;
    query?: ShippingCostsListQueryBase;
    abortController?: AbortLike;
}

export function getMatchedData({
    offset = 0,
    query,
    abortController,
}: GetMatchedDataArgs = {}): Promise<MatchedShippingCostsResponse> {
    const safeOffset = normalizeOffset(offset);
    const params = buildShippingCostsListParams(query);
    params.set("offset", String(safeOffset));
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/matched?${params.toString()}`;

    return FetchData<MatchedShippingCostsResponse>(url, "GET", null, abortController);
}
