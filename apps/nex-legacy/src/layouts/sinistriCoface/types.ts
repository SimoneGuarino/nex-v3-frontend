// ——————————————————————————————————————————————————————————
// CLAIM DOMAIN TYPES
// ——————————————————————————————————————————————————————————
/**
 * Provenienza logica della pratica COFACE.
 * Il backend puo estendere il set di valori senza rompere il FE.
 */
export type CofaceSourceKind = "MANUAL" | "IMPORT" | "API" | string;

/**
 * Stati del job di import excel.
 * Il tipo resta aperto per tollerare nuove fasi lato backend.
 */
export type CofaceImportJobStatus =
    | "RUNNING"
    | "COMPLETED"
    | "FAILED"
    | string;

/**
 * Anagrafica sintetica usata per cliente o agente dentro la pratica.
 */
export type CofaceClaimParty = {
    code?: string | null;
    name?: string | null;
    mongoCustomerId?: string | null;
    partitaIVA?: string | null;
    codiceFiscale?: string | null;
    overriddenByUser?: boolean;
    [key: string]: any;
};

/**
 * Allegato associato a una pratica.
 */
export type CofaceClaimFile = {
    _id: string;
    originalName?: string | null;
    fileName?: string | null;
    mimeType?: string | null;
    size?: number | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    deletedAt?: string | null;
    [key: string]: any;
};

/**
 * Dati operativi ed economici della pratica.
 */
export type CofaceClaimData = {
    reportedAt?: string | null;
    practiceChannel?: string | null;
    fidoType?: string | null;
    fidoAmount?: number | null;
    creditInsoluto?: number | null;
    insuredCredit?: number | null;
    focLoss?: number | null;
    grossIndemnity?: number | null;
    grossCompensationExpected?: number | null;
    netIndemnity?: number | null;
    netCompensationReceived?: number | null;
    recoveries?: number | null;
    balanceAmount?: number | null;
    istruttoriaFees?: number | null;
    legalFeesRecovery?: number | null;
    unifiedContribution?: number | null;
    interestRecovery?: number | null;
    loss?: number | null;
    note?: string | null;
    [key: string]: any;
};

/**
 * Metadati sulla sorgente che ha generato la pratica.
 */
export type CofaceClaimSource = {
    kind?: CofaceSourceKind | null;
    label?: string | null;
    [key: string]: any;
};

/**
 * Riga lista pratiche restituita dalle endpoint principali.
 */
export type CofaceClaimListItem = {
    _id: string;
    claimCode?: string | null;
    competenceYear?: number | null;
    periodLabel?: string | null;
    customer?: CofaceClaimParty | null;
    agent?: CofaceClaimParty | null;
    data?: CofaceClaimData | null;
    source?: CofaceClaimSource | null;
    visual?: Record<string, any> | null;
    raw?: Record<string, any> | null;
    attachmentsCount?: number | null;
    status?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    version?: number | null;
    [key: string]: any;
};

/**
 * Variante dettaglio con allegati inclusi.
 */
export type CofaceClaimDetail = CofaceClaimListItem & {
    files?: CofaceClaimFile[];
};

/**
 * Risposta paginata della board pratiche.
 */
export type CofaceClaimsPage = {
    items: CofaceClaimListItem[];
    total: number;
    page: number;
    pageSize: number;
};

/**
 * KPI aggregati usati da cards e grafici.
 */
export type CofaceTotals = {
    totalClaims: number;
    totalAttachments: number;
    unpaidCredit: number;
    insuredCredit: number;
    grossCompensationExpected: number;
    netCompensationReceived: number;
    losses: number;
    recoveries: number;
    generatedAt?: string | null;
};

/**
 * Bucket temporale normalizzato per i grafici trend.
 */
export type CofaceTrendBucket = {
    label: string;
    year?: number | null;
    competenceYear?: number | null;
    month?: number | null;
    monthLabel?: string | null;
    claimsCount?: number | null;
    unpaidCredit: number;
    insuredCredit?: number | null;
    grossCompensationExpected: number;
    netCompensationReceived: number;
    losses?: number | null;
    recoveries?: number | null;
    [key: string]: any;
};

/**
 * Riga singola del grafico snapshot portafoglio.
 */
export type CofacePortfolioSnapshotRow = {
    key: string;
    label: string;
    value: number;
    color: string;
};

/**
 * Riga di breakdown per singola pratica cliente.
 */
export type CofaceClaimBreakdownRow = {
    key: string;
    claimCode: string;
    customerCodeLabel: string;
    customerDisplayLabel: string;
    competenceYearLabel: string;
    unpaidCredit: number;
    insuredCredit: number;
    uncoveredCredit: number;
    netIndemnity: number;
};


// ——————————————————————————————————————————————————————————
// IMPORT TYPES
// ——————————————————————————————————————————————————————————
/**
 * Warning non bloccante prodotto da preview o report finale.
 */
export type CofaceImportWarning = {
    sheet?: string | null;
    competenceYear?: number | null;
    rowNumber?: number | null;
    code?: string | null;
    message?: string | null;
    [key: string]: any;
};

/**
 * Contatori sintetici del flusso import.
 */
export type CofaceImportCounters = {
    sheetsProcessed: number;
    candidateCount?: number;
    readyCount?: number;
    importedCount?: number;
    skippedCount: number;
    duplicateCount: number;
    warningCount: number;
    errorCount: number;
    [key: string]: any;
};

/**
 * Riepilogo per sheet nella preview.
 */
export type CofaceImportPreviewSheet = {
    sheet: string;
    competenceYear?: number | null;
    candidateCount: number;
    readyCount: number;
    skippedCount: number;
    duplicateCount: number;
    warningCount: number;
    [key: string]: any;
};

/**
 * Riepilogo per sheet nel report finale.
 */
export type CofaceImportReportSheet = {
    sheet: string;
    competenceYear?: number | null;
    importedCount: number;
    skippedCount: number;
    duplicateCount: number;
    warningCount: number;
    errorCount: number;
    [key: string]: any;
};

/**
 * Esito della preview prima della conferma reale.
 */
export type CofaceImportPreview = {
    fileName?: string | null;
    fileChecksum?: string | null;
    sheets: CofaceImportPreviewSheet[];
    summary: CofaceImportCounters | null;
    warningsSample: CofaceImportWarning[];
    raw?: Record<string, any> | null;
};

/**
 * Report finale associato a un job di import.
 */
export type CofaceImportReport = {
    sheets: CofaceImportReportSheet[];
    summary: CofaceImportCounters | null;
    warningsSample: CofaceImportWarning[];
    [key: string]: any;
};

/**
 * Payload sincrono restituito al confirm dell'import.
 */
export type CofaceImportConfirmResult = {
    jobId: string;
    status: CofaceImportJobStatus;
    fileName?: string | null;
    fileChecksum?: string | null;
    report: CofaceImportReport | null;
    counters: CofaceImportCounters | null;
    errorMessage?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    raw?: Record<string, any> | null;
};

/**
 * Stato interrogabile del job di import in polling.
 */
export type CofaceImportJob = {
    jobId: string;
    status: CofaceImportJobStatus;
    fileName?: string | null;
    fileChecksum?: string | null;
    report: CofaceImportReport | null;
    counters?: CofaceImportCounters | null;
    errorMessage?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
    raw?: Record<string, any> | null;
};


// ——————————————————————————————————————————————————————————
// FORM TYPES
// ——————————————————————————————————————————————————————————
/**
 * Draft string-based usato dal dialog pratica.
 */
export type CofaceFormValues = {
    competenceYear: string;
    claimCode: string;
    customerCode: string;
    customerName: string;
    customerMongoCustomerId: string;
    agentCode: string;
    agentName: string;
    agentOverriddenByUser: boolean;
    reportedAt: string;
    practiceChannel: string;
    fidoType: string;
    fidoAmount: string;
    creditInsoluto: string;
    insuredCredit: string;
    focLoss: string;
    grossIndemnity: string;
    netIndemnity: string;
    recoveries: string;
    balanceAmount: string;
    istruttoriaFees: string;
    legalFeesRecovery: string;
    unifiedContribution: string;
    interestRecovery: string;
    loss: string;
    note: string;
    sourceKind: string;
    expectedVersion?: number;
    stagedFiles: File[];
};

/**
 * Modalita del dialog pratica.
 */
export type CofaceFormMode = "create" | "edit";

/**
 * Errori di validazione esposti alla UI per tab e campi principali.
 */
export type CofaceFormValidationErrors = {
    customerCode?: string;
    competenceYear?: string;
    reportedAt?: string;
    fidoType?: string;
    agentCode?: string;
    economicValues?: string;
};


// ——————————————————————————————————————————————————————————
// FILTERS, SORT & API ENVELOPE TYPES
// ——————————————————————————————————————————————————————————
/**
 * Draft filtri editabile nel top bar menu.
 */
export type CofaceFiltersDraft = {
    competenceYears: string[];
    customerCode: string;
    agentName: string;
};

/**
 * Filtri effettivamente applicati alle chiamate API.
 */
export type CofaceFiltersApplied = CofaceFiltersDraft;

/**
 * Sort FE basato sul contratto richiesto dalla board.
 */
export type CofaceSortState = {
    columnKey: string;
    sortDirection: number;
};

/**
 * Envelope backend tollerante usato da molte endpoint COFACE.
 */
export type CofaceApiEnvelope<T> = {
    success?: boolean;
    data?: T;
    error?: {
        code?: string;
        message?: string;
        details?: any;
        [key: string]: any;
    } | null;
    meta?: {
        correlationId?: string;
        page?: number;
        pageSize?: number;
        total?: number;
        [key: string]: any;
    } | null;
};