import { FetchData } from "examples/Fetch";
import type {
    AgentsConversionResponse,
    AnalyticsSectionError,
    AppliedAnalyticsFilters,
    BrandsConversionResponse,
    BuyersConversionResponse,
    CustomerParticipantsResponse,
    SummaryDrilldownResponse,
    SummaryDrilldownTarget,
    SummaryResponse,
} from "../../types/analytics";
import { toApiDateExclusiveEnd, toApiDateStart } from "../../utils/analytics";

type QueryBuilderOptions = {
    includeMinRequestedRows?: boolean;
};

type RawCreatedQuotesCarrier = {
    createdQuotes?: number;
    officialCreatedQuotes?: number;
};

type RawSummaryFunnel = Omit<SummaryResponse["funnel"], "createdQuotes"> & RawCreatedQuotesCarrier & {
    draftQuotes?: number;
};

type RawSummaryByTipologiaItem =
    Omit<SummaryResponse["breakdown"]["byTipologia"][number], "createdQuotes">
    & RawCreatedQuotesCarrier;

type RawSummarySeriesItem = Omit<SummaryResponse["series"][number], "createdQuotes"> & RawCreatedQuotesCarrier;

type RawSummaryResponse = Omit<SummaryResponse, "funnel" | "breakdown" | "series"> & {
    funnel: RawSummaryFunnel;
    breakdown: {
        byTipologia: RawSummaryByTipologiaItem[];
    };
    series: RawSummarySeriesItem[];
};

type RawSummaryDrilldownTarget = SummaryDrilldownTarget | "officialCreatedQuotes";
type ReplaceDrilldownTarget<T> = T extends { target: unknown }
    ? Omit<T, "target"> & { target: RawSummaryDrilldownTarget }
    : never;

type RawSummaryDrilldownResponse = ReplaceDrilldownTarget<SummaryDrilldownResponse>;

function normalizeCreatedQuotes(values: RawCreatedQuotesCarrier): number {
    const numeric = Number(values.officialCreatedQuotes ?? values.createdQuotes ?? 0);
    return Number.isFinite(numeric) ? numeric : 0;
}

function normalizeSummaryResponse(response: RawSummaryResponse): SummaryResponse {
    const {
        createdQuotes: _funnelCreatedQuotes,
        officialCreatedQuotes: _funnelOfficialCreatedQuotes,
        draftQuotes: _draftQuotes,
        ...funnelRest
    } = response.funnel;

    return {
        ...response,
        funnel: {
            ...funnelRest,
            createdQuotes: normalizeCreatedQuotes(response.funnel),
        },
        breakdown: {
            ...response.breakdown,
            byTipologia: response.breakdown.byTipologia.map((item) => {
                const {
                    createdQuotes: _itemCreatedQuotes,
                    officialCreatedQuotes: _itemOfficialCreatedQuotes,
                    ...itemRest
                } = item;

                return {
                    ...itemRest,
                    createdQuotes: normalizeCreatedQuotes(item),
                };
            }),
        },
        series: response.series.map((item) => {
            const {
                createdQuotes: _seriesCreatedQuotes,
                officialCreatedQuotes: _seriesOfficialCreatedQuotes,
                ...itemRest
            } = item;

            return {
                ...itemRest,
                createdQuotes: normalizeCreatedQuotes(item),
            };
        }),
    };
}

function normalizeCreatedDrilldownCopy(value: string | undefined): string | undefined {
    if (!value) return value;

    return value
        .replace(/Quotazioni ufficiali/g, "Quotazioni create")
        .replace(/quotazioni ufficiali/g, "quotazioni create")
        .replace(/Create ufficiali/g, "Create")
        .replace(/create ufficiali/g, "create")
        .replace(/Ufficiali/g, "Create")
        .replace(/ufficiali/g, "create")
        .replace(/Ufficiale/g, "Create")
        .replace(/ufficiale/g, "create")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function normalizeSummaryDrilldownResponse(response: RawSummaryDrilldownResponse): SummaryDrilldownResponse {
    const normalizedTarget = response.target === "officialCreatedQuotes"
        ? "createdQuotes"
        : response.target;

    if (normalizedTarget !== "createdQuotes") {
        return {
            ...response,
            target: normalizedTarget,
        } as SummaryDrilldownResponse;
    }

    return {
        ...response,
        target: "createdQuotes",
        title: "Create",
        summary: {
            ...response.summary,
            helper: normalizeCreatedDrilldownCopy(response.summary.helper),
        },
        ...("meta" in response && response.meta
            ? {
                meta: {
                    ...response.meta,
                    primaryLabel: "Create",
                    secondaryLabel: normalizeCreatedDrilldownCopy(response.meta.secondaryLabel),
                    tertiaryLabel: normalizeCreatedDrilldownCopy(response.meta.tertiaryLabel),
                },
            }
            : {}),
    } as SummaryDrilldownResponse;
}

function toBackendSummaryDrilldownTarget(target: SummaryDrilldownTarget): RawSummaryDrilldownTarget {
    return target === "createdQuotes" ? "officialCreatedQuotes" : target;
}

function getAnalyticsBase(): string {
    const base = import.meta.env.VITE_API_ORDERS ?? import.meta.env.VITE_API_ORDER ?? "";
    if (!base) return "";
    return base.endsWith("/") ? base : `${base}/`;
}

function appendRepeated(sp: URLSearchParams, key: string, values: string[]) {
    for (const value of values) {
        const normalized = String(value ?? "").trim();
        if (!normalized) continue;
        sp.append(key, normalized);
    }
}

export function buildAnalyticsQueryParams(
    filters: AppliedAnalyticsFilters,
    options: QueryBuilderOptions = {},
): URLSearchParams {
    const sp = new URLSearchParams();
    const from = toApiDateStart(filters.from);
    const to = toApiDateExclusiveEnd(filters.to);

    if (from && to) {
        sp.set("from", from);
        sp.set("to", to);
    }

    sp.set("granularity", filters.granularity);
    appendRepeated(sp, "tipologia[]", filters.tipologie);
    appendRepeated(sp, "agentId[]", filters.agentIds);
    appendRepeated(sp, "buyerCode[]", filters.buyerCodes);
    appendRepeated(
        sp,
        "customerCode[]",
        filters.customerCodes.map((customer) => customer.code),
    );
    appendRepeated(sp, "brand[]", filters.brands);

    if (options.includeMinRequestedRows) {
        sp.set("minRequestedRows", String(filters.minRequestedRows));
    }

    return sp;
}

export function buildAnalyticsSummaryQueryParams(
    filters: AppliedAnalyticsFilters,
    options: QueryBuilderOptions = {},
): URLSearchParams {
    const query = buildAnalyticsQueryParams(filters, options);
    // P1 usa il profilo core: le classifiche pesanti vengono caricate solo dalle viste che le richiedono.
    query.set("profile", "core");
    return query;
}

export function toAnalyticsRequestError(error: unknown): AnalyticsSectionError {
    const err = error as { status?: unknown; message?: unknown };
    const status = Number(err?.status ?? 500);

    if (typeof err?.message === "string") {
        return { status, message: err.message };
    }

    if (err?.message && typeof err.message === "object" && "msg" in err.message) {
        return {
            status,
            message: String((err.message as { msg?: unknown }).msg ?? "Errore inatteso."),
        };
    }

    return {
        status,
        message: "Errore inatteso durante il recupero delle analytics.",
    };
}

async function fetchAnalytics<T>(path: string, query: URLSearchParams, abortController: AbortController): Promise<T> {
    const base = getAnalyticsBase();
    const url = new URL(`${base}${path}`);

    const qs = query.toString();
    if (qs) {
        url.search = qs;
    }

    return FetchData<T>(url.toString(), "GET", null, abortController);
}

export function getQuotationsAnalyticsSummary(
    filters: AppliedAnalyticsFilters,
    abortController: AbortController,
    options: QueryBuilderOptions = {},
) {
    return fetchAnalytics<RawSummaryResponse>(
        "quotations/analytics/summary",
        buildAnalyticsSummaryQueryParams(filters, {
            includeMinRequestedRows: options.includeMinRequestedRows,
        }),
        abortController,
    ).then(normalizeSummaryResponse);
}

export function getQuotationsAnalyticsSummaryDrilldown(
    filters: AppliedAnalyticsFilters,
    target: SummaryDrilldownTarget,
    options: {
        customerCode?: string | null;
        includeMinRequestedRows?: boolean;
    },
    abortController: AbortController,
) {
    const query = buildAnalyticsQueryParams(filters, {
        includeMinRequestedRows: options.includeMinRequestedRows,
    });
    query.set("target", toBackendSummaryDrilldownTarget(target));

    const customerCode = String(options.customerCode ?? "").trim();
    if (customerCode) {
        query.set("customerCode", customerCode);
    }

    return fetchAnalytics<RawSummaryDrilldownResponse>(
        "quotations/analytics/summary/drilldown",
        query,
        abortController,
    ).then(normalizeSummaryDrilldownResponse);
}

export function getQuotationsAnalyticsCustomerParticipants(
    filters: AppliedAnalyticsFilters,
    abortController: AbortController,
    options: QueryBuilderOptions = {},
) {
    return fetchAnalytics<CustomerParticipantsResponse>(
        "quotations/analytics/customer-participants",
        buildAnalyticsQueryParams(filters, {
            includeMinRequestedRows: options.includeMinRequestedRows,
        }),
        abortController,
    );
}

export function getQuotationsAnalyticsAgents(
    filters: AppliedAnalyticsFilters,
    abortController: AbortController,
) {
    return fetchAnalytics<AgentsConversionResponse>(
        "quotations/analytics/agents/conversion",
        buildAnalyticsQueryParams(filters),
        abortController,
    );
}

export function getQuotationsAnalyticsBuyers(
    filters: AppliedAnalyticsFilters,
    abortController: AbortController,
) {
    return fetchAnalytics<BuyersConversionResponse>(
        "quotations/analytics/buyers/conversion",
        buildAnalyticsQueryParams(filters),
        abortController,
    );
}

export function getQuotationsAnalyticsBrands(
    filters: AppliedAnalyticsFilters,
    abortController: AbortController,
    options: QueryBuilderOptions = {},
) {
    return fetchAnalytics<BrandsConversionResponse>(
        "quotations/analytics/brands/conversion",
        buildAnalyticsQueryParams(filters, {
            includeMinRequestedRows: options.includeMinRequestedRows,
        }),
        abortController,
    );
}
