import { FetchData } from "examples/Fetch";

import {
    applyActiveCompareParams,
    appendBooleanParam,
    appendMultiValueFilters,
    assertFatturatiAuth,
    FatturatiApiError,
    normalizeDimension,
    resolveFatturatiBaseUrl,
    type FatturatiAgentBreakdownFields,
    type CompareMode,
    type Dimension,
    type FatturatiApiCallBase,
    type FatturatiBusinessFilters,
} from "./common";

export type FatturatiBreakdownFilters = FatturatiBusinessFilters;
export type RevenueYearKey = `revenue_${number}`;
export type FatturatiBreakdownYearValues = Partial<Record<RevenueYearKey, number>>;

export interface FatturatiBreakdownParams {
    from: string;
    to: string;
    sysInfo: string;
    dimension?: Dimension;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
    page?: number;
    pageSize?: number;
    sort?: string;
    assignedCustomersOnly?: boolean;
    splitByAgent?: boolean;
    filters?: FatturatiBreakdownFilters;
}

export interface FatturatiBreakdownItem
    extends FatturatiBreakdownYearValues,
    FatturatiAgentBreakdownFields {
    code: string;
    label: string;
    qta: number;
    revenue: number;
    profit?: number;
    marginPct?: number;
}

export interface FatturatiBreakdownTotals extends FatturatiBreakdownYearValues {
    qta: number;
    revenue: number;
    profit?: number;
    marginPct?: number;
}

export interface FatturatiBreakdownResponse {
    items: FatturatiBreakdownItem[];
    totals: FatturatiBreakdownTotals;
    page: number;
    pageSize: number;
    total: number | null;
    metadata: { generatedAt: string; partial: boolean; marginMasked?: boolean };
}

const REVENUE_YEAR_KEY_PATTERN = /^revenue_\d{4}$/i;

function normalizeRevenueYearKey(value: unknown): RevenueYearKey | null {
    if (typeof value !== "string") return null;

    const normalized = value.trim().toLowerCase();
    if (!REVENUE_YEAR_KEY_PATTERN.test(normalized)) return null;

    return normalized as RevenueYearKey;
}

export function normalizeBreakdownRevenueYearValues(
    raw: Record<string, unknown> | null | undefined
): FatturatiBreakdownYearValues {
    const yearValues: FatturatiBreakdownYearValues = {};

    if (!raw) return yearValues;

    Object.entries(raw).forEach(([key, value]) => {
        const normalizedKey = normalizeRevenueYearKey(key);
        if (!normalizedKey) return;

        yearValues[normalizedKey] = Number(value ?? 0);
    });

    return yearValues;
}

function sortRevenueYearKeys(keys: Iterable<RevenueYearKey>): RevenueYearKey[] {
    return Array.from(new Set(keys)).sort((left, right) => {
        const leftYear = Number(String(left).slice("revenue_".length));
        const rightYear = Number(String(right).slice("revenue_".length));
        return leftYear - rightYear;
    });
}

export function extractBreakdownRevenueYearKeys(
    breakdown: Pick<FatturatiBreakdownResponse, "items" | "totals"> | null | undefined
): RevenueYearKey[] {
    if (!breakdown) return [];

    const totalsKeys = Object.keys(breakdown.totals ?? {})
        .map((key) => normalizeRevenueYearKey(key))
        .filter(Boolean) as RevenueYearKey[];

    if (totalsKeys.length > 0) {
        return sortRevenueYearKeys(totalsKeys);
    }

    const itemKeys = (Array.isArray(breakdown.items) ? breakdown.items : []).flatMap((item) =>
        Object.keys(item ?? {})
            .map((key) => normalizeRevenueYearKey(key))
            .filter(Boolean) as RevenueYearKey[]
    );

    return sortRevenueYearKeys(itemKeys);
}

export async function FatturatiBreakdownDataAPI({
    userContext,
    abortController,
    params,
    setStatus,
    baseUrlOverride,
}: FatturatiApiCallBase<FatturatiBreakdownParams>): Promise<FatturatiBreakdownResponse | null> {
    assertFatturatiAuth(userContext);

    const {
        from,
        to,
        sysInfo,
        dimension = "CLIENT",
        compareMode = "none",
        compareFrom,
        compareTo,
        page = 1,
        pageSize = 50,
        sort,
        assignedCustomersOnly,
        splitByAgent,
        filters = {},
    } = params;

    setStatus?.(true);

    try {
        const base = resolveFatturatiBaseUrl(baseUrlOverride);
        const qs = new URLSearchParams();

        qs.set("from", from);
        qs.set("to", to);
        qs.set("sysInfo", sysInfo);
        qs.set("dimension", normalizeDimension(dimension));
        qs.set("page", String(page));
        qs.set("pageSize", String(pageSize));

        applyActiveCompareParams({
            qs,
            compareMode,
            compareFrom,
            compareTo,
        });

        if (sort && String(sort).trim() !== "") {
            qs.set("sort", String(sort).trim());
        }

        appendBooleanParam(qs, "assignedCustomersOnly", assignedCustomersOnly);
        appendBooleanParam(qs, "splitByAgent", splitByAgent);
        appendMultiValueFilters(qs, filters);

        const url = `${base}/fatturati/breakdown?${qs.toString()}`;
        const res = await FetchData(url, "GET", null, abortController);

        if (!res || typeof res !== "object" || !Array.isArray((res as any).items)) {
            throw new FatturatiApiError({
                message: "Risposta inattesa dal server per fatturati/breakdown.",
            });
        }

        return res as FatturatiBreakdownResponse;
    } finally {
        setStatus?.(false);
    }
}
