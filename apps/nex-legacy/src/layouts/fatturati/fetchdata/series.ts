import { FetchData } from "examples/Fetch";

import {
    applyCompareParams,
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
    type Granularity,
} from "./common";

export interface FatturatiSeriesParams {
    from: string;
    to: string;
    sysInfo: string;
    granularity?: Granularity;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
    topN?: number | string;
    dimension?: Dimension;
    assignedCustomersOnly?: boolean;
    splitByAgent?: boolean;
    filters?: FatturatiBusinessFilters;
}

export interface FatturatiSeriesResponse {
    granularity: Granularity;
    series: Array<{ label: string; points: Array<{ x: string; y: number }> }>;
    kpi: {
        current: number;
        previous: number | null;
        deltaYoYPct: number | null;
        documents: number | null;
        avgTicket: number | null;
    };
    topN: Array<
        FatturatiAgentBreakdownFields & {
            code: string;
            label: string;
            revenue: number;
            profit?: number;
            marginPct?: number;
            qta: number;
        }
    >;
    metadata: { generatedAt: string; partial: boolean; marginMasked?: boolean };
}

export async function FatturatiSeriesDataAPI({
    userContext,
    abortController,
    params,
    setStatus,
    baseUrlOverride,
}: FatturatiApiCallBase<FatturatiSeriesParams>): Promise<FatturatiSeriesResponse | null> {
    assertFatturatiAuth(userContext);

    const {
        from,
        to,
        sysInfo,
        granularity = "month",
        compareMode = "yoy",
        compareFrom,
        compareTo,
        topN = 200,
        dimension = "CLIENT",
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

        if (granularity) qs.set("granularity", granularity);
        qs.set("dimension", normalizeDimension(dimension));
        qs.set("topN", String(topN));

        applyCompareParams({
            qs,
            compareMode,
            compareFrom,
            compareTo,
        });
        appendBooleanParam(qs, "assignedCustomersOnly", assignedCustomersOnly);
        appendBooleanParam(qs, "splitByAgent", splitByAgent);
        appendMultiValueFilters(qs, filters);

        const url = `${base}/fatturati/series?${qs.toString()}`;
        const res = await FetchData(url, "GET", null, abortController);

        if (!res || typeof res !== "object") {
            throw new FatturatiApiError({
                message: "Risposta inattesa dal server per fatturati/series.",
            });
        }

        return res as FatturatiSeriesResponse;
    } finally {
        setStatus?.(false);
    }
}
