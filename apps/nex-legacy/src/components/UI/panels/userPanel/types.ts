/**
 * Questo file descrive i contratti frontend della scheda profilo globale.
 * Mantiene tipizzati profilo, sezioni commerciali/buyer e portafoglio restituiti dal servizio accountability.
 */
export type UserPerformanceSystem = "FOCELDA" | "ADJ";
export type UserPerformancePeriod = "month" | "quarter" | "ytd";
/** Identifica quale dominio statistico è attualmente visibile nei profili che possiedono più funzioni. */
export type UserPerformanceView = "agent" | "buyer";
export type UserProfileType = "commercial" | "buyer" | "standard";
export type UserPortfolioStatus = "all" | "active" | "inactive";
export type UserPortfolioSort = "-revenue" | "revenue" | "label" | "-label" | "-lastMovement" | "lastMovement";
/** Identifica un profilo direttamente oppure tramite il codice agente proveniente da IBM i. */
export type UserPanelTarget =
    | { kind: "user"; userId: string }
    | { kind: "agent"; agentCode: string };

export type UserPerformanceProfile = {
    id: string;
    username: string;
    nome: string;
    cognome: string;
    ruolo: number | null;
    ruoloNome: string | null;
    ruoloDescrizione: string | null;
    stato: { codice?: string | number | null; ultimoAccesso?: string | null } | null;
    registrato: string | null;
    disabilitato: boolean;
    biografia: string | null;
    sede: string | null;
    divisione: string | null;
    bu: string | null;
    funzione: string | null;
    divGeo: string | null;
    /** Recapiti aziendali condivisi con gli utenti autenticati e già disponibili nella rubrica interna. */
    recapiti: {
        cellulare: string | null;
        interno: string | null;
        fissoSede: string | null;
    };
    immagini: { avatar: string | null; cover: string | null };
    profileType: UserProfileType;
    /** Codice principale proveniente da `codici.agente`, distinto dalle associazioni aggiuntive. */
    primaryAgentCode: string | null;
    /** Codici provenienti da `codici.ulterioriAgente`, normalizzati e senza duplicare il principale. */
    additionalAgentCodes: string[];
    agentCodes: string[];
    buyerCodes: string[];
    selectedAgentCode: string | null;
};

export type UserPortfolioRow = {
    code: string;
    label: string;
    revenue: number;
    profit: number | null;
    marginPct: number | null;
    documents: number;
    lastMovement: string | null;
    active: boolean;
};

export type UserPerformanceSummary = {
    /** Referente visuale principale scelto in modo deterministico dal backend. */
    profile: UserPerformanceProfile;
    /** Tutte le persone collegate al codice agente; nelle aperture per userId contiene il solo profilo richiesto. */
    associatedProfiles: UserPerformanceProfile[];
    /** Decisioni autorizzative già calcolate dal backend e consumate senza inferenze dal frontend. */
    access: {
        /** Abilita KPI e portafoglio dei profili commerciali. */
        canViewPerformance: boolean;
        /** Abilita la richiesta delle Analytics Quotazioni per i profili buyer. */
        canViewBuyerInsights: boolean;
        /** Consente a ogni autenticato di consultare il perimetro merceologico di un profilo buyer. */
        canViewBuyerAssignments: boolean;
    };
    context: null | {
        sysInfo: UserPerformanceSystem;
        companyLabel: string;
        period: UserPerformancePeriod;
        from: string;
        to: string;
        comparisonFrom: string;
        comparisonTo: string;
        granularity: "day" | "month";
        timezone: string;
    };
    analytics: null | {
        kpis: {
            revenue: number;
            previousRevenue: number;
            revenueDeltaPct: number | null;
            profit: number | null;
            marginPct: number | null;
            documents: number;
            avgTicket: number | null;
            assignedCustomers: number;
            activeCustomers: number;
            inactiveCustomers: number;
        };
        series: {
            granularity: "day" | "month";
            current: Array<{ x: string; y: number }>;
            previous: Array<{ x: string; y: number }>;
        };
        topCustomers: UserPortfolioRow[];
    };
    /** Dati organizzativi del buyer; i KPI Quotazioni rimangono nel contratto Analytics dedicato. */
    buyerInsights: null | {
        /** Insiemi merceologici assegnati ai codici buyer del profilo. */
        assignments: {
            /** Nomi dei brand assegnati, già deduplicati e ordinati dal backend. */
            brands: string[];
            /** Linee con codice stabile ed etichetta leggibile. */
            lines: Array<{ code: string; label: string }>;
            /** Gruppi con codice stabile ed etichetta leggibile. */
            groups: Array<{ code: string; label: string }>;
        };
    };
    warnings: string[];
    metadata: { generatedAt: string; partial: boolean; marginMasked: boolean };
};

export type UserPortfolioResponse = {
    items: UserPortfolioRow[];
    page: number;
    pageSize: number;
    total: number;
    hasMore: boolean;
    /** Absent in the original DTO: fail closed unless the server explicitly confirms unmasked margins. */
    marginMasked: boolean;
};
