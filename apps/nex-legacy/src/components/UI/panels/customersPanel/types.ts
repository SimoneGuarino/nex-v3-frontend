import type { PaymentRow } from "layouts/stocks/payments/fetchData/data";
import type { CustomersPanelInteractionLockConfig } from "./tour-system-utils/types";

export type AnyRecord = Record<string, any>;

/** Scope supplied by the Registry; not a client-side authorization grant. */
export type CustomerAccessContext = "OWN" | "PROFILE_EXTERNAL";

export type PanelMode = "summary" | "details";

// Sezioni disponibili nel pannello secondario (details).
// Ogni nuovo valore richiede:
// - un case in `CustomersPanelDetailsContent`
// - metadati in `helpers/panelSections`
// - (opzionale) bottone summary che richiama `onOpenDetails`
export type DetailsSection =
    | "anagrafica"
    | "fido"
    | "credit"
    | "creditSafe"
    | "statement"
    | "backorders"
    | "payments"
    | "profilazione"
    | "trackings"
    | "attachments"
    | "notes"
    | "sconti";

// Sezioni tracciate per loading/fetch-state.
// Note:
// - le chiavi possono differire da `DetailsSection` (es. "credits" -> details "fido")
// - mantenere allineamento con `createEmptyLoadingStates` e `createEmptySectionFetchStates`
export type LoadingSection = "anagrafica" | "credits" | "creditsYears" | "creditSafe" | "statement" | "backorders" | "payments" | "profilazione" | "trackings" | "quotes" | "purchases" | "notes" | "sconti";

export type LoadingStates = Record<LoadingSection, boolean>;

export type SectionFetchState = "idle" | "success" | "error";

export type SectionFetchStates = Record<LoadingSection, SectionFetchState>;

export type BackordersDetailsPayload = {
    requestBody?: Record<string, any>; // exact authorized initial request; absent for mocks/legacy cached payloads
    total: number;
    items: AnyRecord[];
    nextOfs: number;
};

export type BackordersSummaryPayload = {
    totalRows: number;
    agg: AnyRecord | null;
};

export type PaymentsDetailsPayload = {
    // Live data is scoped; untagged fixtures are reserved for the existing tour.
    scopeKey?: string;
    sort?: Pick<import("layouts/stocks/payments/types").UserChoose, "sortField" | "sortDirection">;
    failure?: import("./helpers/paymentsDetailAccess").CustomerPaymentsFailure;
    total: number;
    items: PaymentRow[];
    nextOfs: number;
};

export type TrackingPreviewRow = {
    DATA_INSERIMENTO_TRACKING?: string | null;
    CORRIERE?: string | null;
    NUM_FB?: string | number | null;
    URL_TRACKING?: string | null;
    [key: string]: any;
};

export type TrackingsDetailsPayload = {
    total: number;
    items: TrackingPreviewRow[];
    nextOfs: number;
};

export type ScontiDetailsPayload = {
    total: number;
    items: AnyRecord[];
};

export type ScontiViewType = "cliente" | "categoria";

export type ScontiPayload = {
    total: number;
    cliente: ScontiDetailsPayload;
    categoria: ScontiDetailsPayload;
};

export type CustomerStatementBusiness = "focelda" | "iot";
export type CustomerStatementView = "statement" | "deadlines" | "provisions";

export type CustomerStatementRow = {
    Descrizione?: string | null;
    Numero_Riferimento?: string | number | null;
    Anno_Riferimento?: string | number | null;
    Data_Doc?: string | null;
    Numero_Documento?: string | number | null;
    Importo?: string | number | null;
    Data_Scadenza?: string | null;
    [key: string]: any;
};

export type CustomerStatementSummary = {
    saldoPartita: number;
    saldoComplessivo: number;
    scadenzaUltimoRecord: string | null;
    annoUltimoRecord: string | null;
    descrizioneUltimoRecord: string | null;
};

export type CustomerStatementDatasetPayload = {
    loaded: boolean;
    total: number;
    items: CustomerStatementRow[];
    nextOfs: number;
    pageSize: number;
    paginated: boolean;
    summary: CustomerStatementSummary | null;
};

export type CustomerStatementDeadlinesPayload = CustomerStatementDatasetPayload & {
    summary: CustomerStatementSummary | null;
};

export type CustomerStatementBusinessPayload = {
    deadlines: CustomerStatementDeadlinesPayload;
    statement: CustomerStatementDatasetPayload;
    provisions: CustomerStatementDatasetPayload;
};

export type CustomerStatementPayload = {
    activeBusiness: CustomerStatementBusiness;
    activeView: CustomerStatementView;
    focelda: CustomerStatementBusinessPayload;
    iot: CustomerStatementBusinessPayload;
};

/**
 * Preview minima dei preventivi usata nel CustomersPanel.
 * Non rappresenta la vista completa Preventivi: serve solo a mostrare
 * poche righe recenti e il totale complessivo del cliente.
 */
export type CustomerQuotesSummaryPayload = {
    total: number;
    items: AnyRecord[];
};

/**
 * Preview minima acquisti usata nel CustomersPanel.
 * Mostra massimo 10 righe recenti come punto di accesso rapido alla vista completa.
 */
export type CustomerPurchasesSummaryPayload = {
    total: number;
    items: AnyRecord[];
};

export type CustomerFullPayload = {
    // Payload centralizzato: summary e details leggono entrambi da qui.
    // Ogni nuova section con dati remoti dovrebbe avere il proprio campo dedicato.
    anagrafica: AnyRecord | null;
    creditsProfile: AnyRecord | null;
    creditsYears: AnyRecord | null;
    creditSafe: AnyRecord | null;
    backordersSummary: BackordersSummaryPayload | null;
    backordersDetails: BackordersDetailsPayload | null;
    paymentsDetails: PaymentsDetailsPayload | null;
    quotesSummary: CustomerQuotesSummaryPayload | null;
    purchasesSummary: CustomerPurchasesSummaryPayload | null;
    profilazioneReport: AnyRecord | null;
    trackingDetails: TrackingsDetailsPayload | null;
    sconti: ScontiPayload | null;
    statement: CustomerStatementPayload | null;
    // warnings: string[]; @deprecated
};

export type CustomersPanelOpenFor = boolean | string | null;

export type CustomersPanelProps = {
    cliente: string | number; //numero cliente
    openFor: CustomersPanelOpenFor; //state per cui è aperto il pannello
    onClose: () => void; //state da aggiornare alla chiusura
    accessContext?: CustomerAccessContext;
    customerSnapshot?: AnyRecord | null;
    requestBody?: AnyRecord | null;
    onCustomerProfileSummaryChange?: (code: string, summary: import("./customerProfile/types").CustomerProfileSummary) => void;
    sizeClassName?: string; //classe per gestire la larghezza
    closeOnBackdrop?: boolean; //se false impedisce la chiusura con click esterno
    closeOnEsc?: boolean; //se false impedisce la chiusura con esc
    className?: string; //classi aggiuntive
    zIndexClassName?: string; //personalizza z-index
    //     /**
    //      * Payload opzionale iniettato dal runtime tour quotazioni.
    //      *
    //      * Se presente, il pannello usa questi dati locali e NON invoca il fetch API:
    //      * in questo modo il tour resta stabile anche quando il ruolo non è autorizzato
    //      * a leggere la scheda cliente reale backend.
    //      */
    tourMockPayload?: CustomerFullPayload | null;
    //     /**
    //      * Configurazione lock interazioni per i tour.
    //      *
    //      * Obiettivo:
    //      * - rendere il lock della scheda cliente riusabile su più tour;
    //      * - evitare hardcode di indici nella UI;
    //      * - agganciare il lock al selector step attivo del tour.
    //      */
    interactionLockConfig?: CustomersPanelInteractionLockConfig;
};
