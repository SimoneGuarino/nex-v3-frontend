/**
 * Contratti frontend del dominio Quotazioni.
 *
 * Lifecycle testata
 * BOZZA -> [VALIDAZIONE] -> APERTA -> DA_CHIUDERE -> OK | KO
 * con ANNULLATA come uscita separata. Una Quotazione KO non torna direttamente APERTA: la riapertura genera
 * una nuova revisione collegata. La proroga, invece, mantiene la stessa testata e modifica solo la validità.
 *
 * Lifecycle riga prodotto
 * ATTESA_VALUTAZIONE -> VALUTAZIONE_COMPLETATA / VALUTAZIONE_RIFIUTATA oppure flusso di controproposta.
 * I tipi qui descrivono ciò che la UI può renderizzare; il backend resta autorità su transizioni e permessi.
 */

import { User } from "types/user";
import { Customer } from "./customers";

export type SortDir = 'asc' | 'desc';
export type LoadStatusKeys = "req_customersList" | "get_own_quotations" | "get_all_quotations" | "get_quotation_details" | "create_quotation" | "update_quotation" | "delete_quotation" | "get_cart_products" | "get_quotation_ok_links" ;
export type Tipologia = "STANDARD" | "BID_ATTIVO" | "BID_PASSIVO" | "MEPA" | "CTO" | "LICENZE";
export const filterTypeOptions = ["STANDARD", "BID_ATTIVO", "BID_PASSIVO", "MEPA", "CTO", "LICENZE"];

export type Scope = "TUTTI" | Tipologia;

/**
 * Stato della TESTATA Quotazione.
 *
 * - BOZZA: composizione iniziale; il Commerciale può ancora completare contenuto/nota/validità.
 * - VALIDAZIONE: gate preliminare usato da workflow che richiedono approvazione prima dell'apertura (es. BID_PASSIVO).
 * - APERTA: fase operativa in cui i Buyer lavorano le righe e il Commerciale riceve/valuta le proposte.
 * - DA_CHIUDERE: le lavorazioni necessarie sono terminali; la pratica attende l'esito complessivo.
 * - OK: esito positivo terminale.
 * - KO: esito negativo terminale; per riprendere la trattativa si crea una REVISIONE, non `KO -> APERTA`.
 * - ANNULLATA: chiusura separata dall'esito commerciale.
 *
 * La UI non deve inventare transizioni: il backend valida sempre stato corrente, actor e precondizioni.
 */
export type Stato = "BOZZA" | "VALIDAZIONE" | "APERTA" | "ANNULLATA" | "DA_CHIUDERE" | "OK" | "KO";
export const filterStateOptions = ["BOZZA", "VALIDAZIONE", "APERTA", "ANNULLATA", "DA_CHIUDERE", "OK", "KO"];
export const STATE_COLOR_STYLES: Record<Stato, { text: string; bg: string; dot: string; dotDark: string }> = {
    "BOZZA": { text: "nex-op-secondary", bg: "nex-op-panel-subtle", dot: "nex-op-status-bar-neutral", dotDark: "" },
    "VALIDAZIONE": { text: "nex-op-warning", bg: "nex-op-panel-warning-bg", dot: "nex-op-status-bar-warning", dotDark: "" },
    "APERTA": { text: "nex-op-info", bg: "nex-op-panel-info-bg", dot: "nex-op-status-bar-info", dotDark: "" },
    "KO": { text: "nex-op-danger", bg: "nex-op-panel-danger-bg", dot: "nex-op-status-bar-danger", dotDark: "" },
    "OK": { text: "nex-op-panel-success-text", bg: "nex-op-panel-success-bg", dot: "nex-op-status-bar-success", dotDark: "" },
    "ANNULLATA": { text: "nex-op-danger", bg: "nex-op-panel-danger-bg", dot: "nex-op-status-bar-danger", dotDark: "" },
    "DA_CHIUDERE": { text: "nex-op-warning", bg: "nex-op-panel-warning-bg", dot: "nex-op-status-bar-warning", dotDark: "" },
};

/**
 * Stato della SINGOLA RIGA prodotto/richiesta descrittiva.
 *
 * Percorso diretto: ATTESA_VALUTAZIONE -> VALUTAZIONE_COMPLETATA | VALUTAZIONE_RIFIUTATA.
 * Percorso negoziale: il Buyer può produrre una proposta/controproposta che richiede un passaggio Commerciale;
 * gli stati `CONTROPROPOSTA_*` descrivono quel round senza cambiare il lifecycle della testata.
 *
 * Una sostituzione Buyer NON crea stati aggiuntivi: il sostituto esegue lo stesso workflow del titolare e
 * l'audit separa actor reale da `codice_buyer` owner.
 */
export type RigaStato = "ATTESA_VALUTAZIONE" | "VALUTAZIONE_COMPLETATA" | "VALUTAZIONE_RIFIUTATA" | "ATTESA_APPROVAZIONE"
    | "CONTROPROPOSTA_RICHIESTA" | "CONTROPROPOSTA_INVIATA" | "CONTROPROPOSTA_ACCETTATA" | "CONTROPROPOSTA_RIFIUTATA";

export const stateProductOptionsPalette: { [key in RigaStato]: string } = {
    ATTESA_VALUTAZIONE: "nex-op-status-neutral",
    VALUTAZIONE_COMPLETATA: "nex-op-status-info",
    VALUTAZIONE_RIFIUTATA: "nex-op-status-danger",
    ATTESA_APPROVAZIONE:
        "nex-op-status-warning",
    CONTROPROPOSTA_RICHIESTA:
        "nex-op-quote-state-requested",
    CONTROPROPOSTA_INVIATA:
        "nex-op-quote-state-sent",
    CONTROPROPOSTA_ACCETTATA:
        "nex-op-status-info",
    CONTROPROPOSTA_RIFIUTATA:
        "nex-op-status-danger",
};

export const stateProductLabels: { [key in RigaStato]: string } = {
    ATTESA_VALUTAZIONE: "In attesa di valutazione",
    VALUTAZIONE_COMPLETATA: "Valutazione completata",
    VALUTAZIONE_RIFIUTATA: "Valutazione rifiutata",
    ATTESA_APPROVAZIONE: "In attesa di approvazione",
    CONTROPROPOSTA_INVIATA: "Controproposta inviata",
    CONTROPROPOSTA_RICHIESTA: "Controproposta richiesta",
    CONTROPROPOSTA_ACCETTATA: "Controproposta accettata",
    CONTROPROPOSTA_RIFIUTATA: "Controproposta rifiutata",
};

/**Tabella delle conversioni label degli stati prodotto */
export const productStateTransitions: Record<string, string> = {
    "VALUTAZIONE_COMPLETATA": "QUOTAZIONE_CONFERMATA",
    "CONTROPROPOSTA_ACCETTATA": "QUOTAZIONE_CONFERMATA",
};

type ExtraProps = {
    isEndUser?: boolean;
    type?: {
        value?: "RDO" | "CIG" | "ACCORDO_QUADRO" | "ND" | null;
        CIG?: string;
        RDO?: string;
        ACCORDO_QUADRO?: string;
    };
    details?: {
        nome: string;
        partitaIva: string;
        riferimento?: string;
        telefono?: string;
        email?: string;
        sedeLegale?: string;
    };
};

export type MepaBridgeQuotationInfo = {
    source?: string | null;
    tenderId?: string | null;
    shared?: boolean;
    createdBy?: string | null;
    lastEditedBy?: string | null;
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
};

export type TenderAssistantIntegration = {
    source?: { type?: "MEPA_TENDER_ASSISTANT" | null } | null;
    tenderId?: string | null;
    dossierVersion?: number | null;
    handoffKey?: string | null;
    isAccordoQuadro?: boolean;
    accordoQuadro?: string | null;
    sourceNavigation?: { tenderId?: string | null; quotationId?: string | null; quotationProgNum?: number | null } | null;
};

export interface IQuotationBuyerProgress {
    buyerCode: string;
    total: number;
    toDo: number;
    waiting: number;
    done: number;
    refused: number;
    hasToDo: boolean;
    hasWaiting: boolean;
    lastUpdate: Date;
};

/**
 * Snapshot descrittivo di una Quotazione creata durante una sostituzione Commerciale.
 * Serve alla UI per trasparenza/audit; non deve essere interpretato come autorizzazione corrente.
 */
export type QuotationDelegationContext = {
    delegationId: string;
    scope: "QUOTATIONS";
    principalType: "AGENT" | "BUYER";
    principalUserId: string;
    principalCode: string;
    principalDisplayName?: string | null;
    delegateUserId: string;
    delegateCode?: string | null;
    delegateDisplayName?: string | null;
    validFrom: Date | string;
    validTo: Date | string;
    createdBy: string;
    capturedAt?: Date | string | null;
};

export interface QuotazioneDTO {
    _id: string;
    titolo: string;
    tipologia: Tipologia;
    stato: Stato;
    agenteId: string;
    agente: Pick<User, "nome" | "cognome" | "username" | "immagini" | "biografia">;
    cliente: {
        ragione_sociale: string;
        codice: {
            [k: string]: string | undefined;
        };
    } | null;
    buyersProgress?: IQuotationBuyerProgress[];
    delegationContext?: QuotationDelegationContext;
    valore?: number;
    note?: string; // nota del utente che ha creato la quotazione

    scadenza?: Date;      // ISO
    created_at?: Date;    // ISO
    updated_at?: Date;    // ISO
    prog_num?: number; // ide progressivo alla creazione di una nuova quotazione

    /* Stato della approval fatta dagli utenti autorizzati quando la quotazione è in fase di approval con tipologia BID_PASSIVO */
    approvazione?: {
        reason: string | null,
        timestamp: Date,
        action_by: string,
        stato: "APPROVATA" | "RIFIUTATA",
    };

    /** la finestra di validità fa riferimento al range di date che l'utente puo inserire nel momento della creazione della quotazione */
    finestraValidita?: {
        inizio?: Date;
        fine: Date;
    };

    extra: ExtraProps;

    /** 
     * Definsice il risultato finale se la controproposta è stata accettata e ha generato un link "OK" (es. ordine, MEPA, ecc.)
     * Può essere usato per mostrare un link diretto all'ordine creato o alla RDO MEPA, se applicabile.
    */
    okLinkedProducts?: {
        _id: string;
        final_ok_link: {
            oc?: string;
            fb?: string;
            linked_by: string; // userId di chi ha effettuato il link
            linked_at: Date;   // ISO
        }
    }[];
    mepaBridge?: MepaBridgeQuotationInfo | null;
    integration?: { mepa?: TenderAssistantIntegration | null } | null;
    [k: string]: any;
};

type InfinitePaginationState = {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
    nextPage: number | null;
};

export type QuotationVisibilityMode = "OPERATIONAL" | "SUPERVISION";

export interface QuotazioniListResponse {
    data: QuotazioneDTO[];
    meta?: {
        scopeMode?: QuotationVisibilityMode;
    };
    pagination: InfinitePaginationState;
};

export interface QuotazioneDetailsResponse {
    data: QuotazioneDTO;
    cliente: Customer | null;
};

export type SortableField = "_id" | "created_at" | "updated_at";
export type SortOrderStr = "asc" | "desc";

export interface BaseQtsFilters {
    scopeMode?: QuotationVisibilityMode;
    stato?: Stato;
    tipologia?: Tipologia;
    limit?: number;         // default 50, max 200
    page?: number;          // default 1
    sortBy?: SortableField; // default created_at
    order?: SortOrderStr;   // default desc
    // Questi filtri vengono inviati al BE: niente filtro locale "post-fetch".
    dateFrom?: string; // YYYY-MM-DD
    dateTo?: string;   // YYYY-MM-DD
    prog_num?: number; // numero progressivo
    valoreMin?: number; // valore minimo quotazione
    valoreMax?: number; // valore massimo quotazione
    buyerCode?: string; // filtro buyer (codice univoco)
    agenteId?: string;  // filtro agente (id Mongo)
    osf?: number; // offset for infinite scroll, se usato come filtro viene passato come "page" al BE, altrimenti è un parametro a parte per le API di infinite scroll che usano offset invece di page number
};

export interface GetOwnQtsFilters extends BaseQtsFilters {
    agenteIdOverride?: string; // per test/override manuale
};

export interface GetAllQtsFilters extends BaseQtsFilters {
};

export type Filters = {
    types?: string[];
    dateFrom?: string; // ISO
    dateTo?: string;   // ISO
    text?: string;
};

export type Pagination = {
    limit: number;
    mode: "offset" | "cursor";
    offset: number;
    totale?: number;
    page?: number;

    nextOffset: number | null;
    hasMore: boolean;
    loadingInitial: boolean;
    loadingMore: boolean;
};

export type ChangeLoadStatusArgs = {
    from: LoadStatusKeys;
    bool?: boolean;
};
