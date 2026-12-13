import type { CustomerOption } from "types/customers";
import type { Tipologia } from "./quotations";

export type AnalyticsGranularity = "day" | "week" | "month";

export type AnalyticsErrorResponse = {
    msg: string;
};

export type AnalyticsPeriod = {
    label: string;
    from: string;
    to: string;
    granularity: AnalyticsGranularity;
    timezone: string;
};

export type AnalyticsTimingMetrics = {
    avgResponseTimeMs?: number;
    responseSamples?: number;
    avgQuotationDurationMs?: number;
    quotationDurationSamples?: number;
};

export type AgentConversionItem = AnalyticsTimingMetrics & {
    agentId: string;
    label: string;
    createdQuotes: number;
    closedQuotes: number;
    okQuotes: number;
    koQuotes: number;
    annullate: number;
    pendingQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
    winRate: number;
    closeRate: number;
    avgQuoteValue: number;
};

export type AgentConversionTotals = Omit<AgentConversionItem, "agentId" | "label">;

export type BuyerConversionItem = AnalyticsTimingMetrics & {
    buyerCode: string;
    label: string;
    assignedRows: number;
    completedRows: number;
    acceptedRows: number;
    rejectedRows: number;
    rowsWithCounterproposal: number;
    acceptedCounterproposalRows: number;
    linkedWonRows: number;
    quotedValue: number;
    linkedQuotedValue: number;
    completionRate: number;
    acceptanceRate: number;
    linkedConversionRate: number;
};

export type BuyerConversionTotals = Omit<BuyerConversionItem, "buyerCode" | "label">;

export type BrandConversionItem = {
    brand: string;
    requestedRows: number;
    completedRows: number;
    okRows: number;
    linkedWonRows: number;
    quotedValue: number;
    linkedQuotedValue: number;
    winRate: number;
    linkedConversionRate: number;
};

export type BrandConversionTotals = Omit<BrandConversionItem, "brand">;

export type SummaryFunnel = {
    createdQuotes: number;
    pendingQuotes: number;
    closedQuotes: number;
    okQuotes: number;
    koQuotes: number;
    annullate: number;
    statuses: {
        VALIDAZIONE: number;
        APERTA: number;
        DA_CHIUDERE: number;
        OK: number;
        KO: number;
        ANNULLATA: number;
    };
    winRate: number;
    closeRate: number;
};

export type SummaryValues = {
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
    linkedWonRows: number;
};

export type SummaryByTipologiaItem = {
    tipologia: string;
    createdQuotes: number;
    okQuotes: number;
    koQuotes: number;
    annullate: number;
    pendingQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
    linkedWonRows: number;
    winRate: number;
    closeRate: number;
};

export type SummaryTopCustomerItem = {
    code: string;
    label: string;
    quotations: number;
    okQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    winRate: number;
};

export type SummaryHighestQuotation = {
    quotationId: string;
    progNum: number | null;
    title: string;
    quotedValue: number;
    customerCode: string | null;
    customerLabel: string;
    agentId: string | null;
    agentLabel: string;
    buyerCode: string | null;
    buyerLabel: string | null;
    tipologia: string;
    createdAt: string;
};

export type SummaryHighlights = {
    highestQuotation: SummaryHighestQuotation | null;
};

export type SummarySeriesItem = {
    bucket: string;
    createdQuotes: number;
    okQuotes: number;
    koQuotes: number;
    annullate: number;
    pendingQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
    linkedWonRows: number;
};

export type SummaryResponse = {
    meta?: {
        profile: "core" | "legacy";
        participantsDeferred: boolean;
    };
    period: AnalyticsPeriod;
    filters: AnalyticsSummaryResponseFilters;
    funnel: SummaryFunnel;
    values: SummaryValues;
    breakdown: {
        byTipologia: SummaryByTipologiaItem[];
    };
    topCustomers: SummaryTopCustomerItem[];
    highlights: SummaryHighlights;
    series: SummarySeriesItem[];
};

export type CustomerParticipantsResponse = {
    period: AnalyticsPeriod;
    filters: AnalyticsSummaryResponseFilters;
    availability: {
        agents: boolean;
        buyers: boolean;
        brands: boolean;
    };
    agents: AgentConversionItem[];
    buyers: BuyerConversionItem[];
    brands: BrandConversionItem[];
};

export type AgentsConversionResponse = {
    period: AnalyticsPeriod;
    filters: AnalyticsCommonResponseFilters;
    totals: AgentConversionTotals;
    items: AgentConversionItem[];
};

export type BuyersConversionResponse = {
    period: AnalyticsPeriod;
    filters: AnalyticsCommonResponseFilters;
    totals: BuyerConversionTotals;
    items: BuyerConversionItem[];
};

export type BrandsConversionResponse = {
    period: AnalyticsPeriod;
    filters: AnalyticsSummaryResponseFilters;
    totals: BrandConversionTotals;
    items: BrandConversionItem[];
    topConverted: BrandConversionItem[];
    leastConverted: BrandConversionItem[];
};

export type AnalyticsCustomerSelection = Pick<CustomerOption, "id" | "codiceCliente" | "ragioneSociale">;

export type AnalyticsFiltersDraft = {
    from: string;
    to: string;
    granularity: AnalyticsGranularity;
    tipologie: Tipologia[];
    agentIds: string[];
    customerSelections: AnalyticsCustomerSelection[];
    buyerCodes: string[];
    brands: string[];
    minRequestedRows: string;
};

export type AppliedAnalyticsCustomer = {
    code: string;
    label: string;
    ragioneSociale?: string;
};

export type AppliedAnalyticsFilters = {
    from: string;
    to: string;
    granularity: AnalyticsGranularity;
    tipologie: Tipologia[];
    agentIds: string[];
    customerCodes: AppliedAnalyticsCustomer[];
    buyerCodes: string[];
    brands: string[];
    minRequestedRows: number;
};

export type SummaryDrilldownTarget =
    | "createdQuotes"
    | "closedQuotes"
    | "winRate"
    | "closeRate"
    | "quotedValue"
    | "wonQuotedValue"
    | "linkedQuotedValue"
    | "topCustomer"
    | "highestQuotation";

export type SummaryDrilldownValueFormat = "integer" | "currency" | "percent" | "text";

export type SummaryDrilldownMeta = {
    primaryLabel: string;
    primaryFormat: SummaryDrilldownValueFormat;
    secondaryLabel?: string;
    secondaryFormat?: SummaryDrilldownValueFormat;
    tertiaryLabel?: string;
    tertiaryFormat?: SummaryDrilldownValueFormat;
};

export type SummaryDrilldownSeriesItem = {
    bucket: string;
    value: number;
    secondaryValue?: number;
    tertiaryValue?: number;
};

export type SummaryTopCustomerDrilldownRecord = {
    recordType: "topCustomer";
    customerCode: string;
    customerLabel: string;
    quotations: number;
    okQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    winRate: number;
};

export type SummaryHighestQuotationDrilldownRecord =
    SummaryHighestQuotation
    & {
        recordType: "highestQuotation";
    };

type SummaryDrilldownBase = {
    target: SummaryDrilldownTarget;
    title: string;
    period: AnalyticsPeriod;
    summary: {
        primaryValue: number | string;
        helper?: string;
    };
};

export type SummaryDrilldownTimeseriesResponse = SummaryDrilldownBase & {
    detailType: "timeseries";
    meta: SummaryDrilldownMeta;
    items: SummaryDrilldownSeriesItem[];
};

export type SummaryDrilldownRecordResponse = SummaryDrilldownBase & {
    detailType: "record";
    meta?: SummaryDrilldownMeta;
    items?: SummaryDrilldownSeriesItem[];
    record: SummaryTopCustomerDrilldownRecord | SummaryHighestQuotationDrilldownRecord;
};

export type SummaryDrilldownResponse =
    | SummaryDrilldownTimeseriesResponse
    | SummaryDrilldownRecordResponse;

export type AnalyticsSectionKey = "summary" | "agents" | "buyers" | "brands";

export type AnalyticsSectionError = {
    status: number;
    message: string;
};

export type AnalyticsSectionState<T> = {
    data: T | null;
    error: AnalyticsSectionError | null;
    loaded: boolean;
    loading: boolean;
    unauthorized: boolean;
};

export type AnalyticsCapabilityMap = {
    canAgent: boolean;
    canBuyer: boolean;
    canExecutive: boolean;
    canViewBrands: boolean;
    canConfigureMinRequestedRows: boolean;
};

export type AnalyticsCommonResponseFilters = {
    tipologie: string[];
    agentIds: string[];
    customerCodes: string[];
    buyerCodes: string[];
    brands: string[];
};

export type AnalyticsSummaryResponseFilters = AnalyticsCommonResponseFilters & {
    minRequestedRows: number;
};

export type AnalyticsFilterSupport = {
    canFilterAgentIds: boolean;
    canFilterCustomerCodes: boolean;
    canFilterBuyerCodes: boolean;
    canFilterBrands: boolean;
    canFilterMinRequestedRows: boolean;
};

export type AnalyticsFocusKind = "tipologia" | "agent" | "customer" | "buyer" | "brand";

export type AnalyticsFocusChip = {
    key: string;
    kind: AnalyticsFocusKind;
    value: string;
    label: string;
};

export type AnalyticsFocusFilterInput =
    | {
        kind: "tipologia";
        value: Tipologia;
        label?: string;
    }
    | {
        kind: "agent";
        value: string;
        label?: string;
    }
    | {
        kind: "customer";
        value: string;
        label?: string;
        ragioneSociale?: string;
    }
    | {
        kind: "buyer";
        value: string;
        label?: string;
    }
    | {
        kind: "brand";
        value: string;
        label?: string;
    };
