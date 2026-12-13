import {
    assertFatturatiAuth,
    assignActiveCompareParamsToPayload,
    assignBooleanToPayload,
    assignFiltersToPayload,
    buildExportFallbackFilename,
    downloadBlobFile,
    FatturatiApiError,
    getResponseFilename,
    normalizeDimension,
    resolveFatturatiBaseUrl,
    type CompareMode,
    type Dimension,
    type FatturatiApiCallBase,
    type FatturatiBusinessFilters,
} from "./common";

export type FatturatiExportFilters = FatturatiBusinessFilters;

export interface FatturatiExportParams {
    from: string;
    to: string;
    sysInfo: string;
    dimension?: Dimension;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
    sort?: string;
    assignedCustomersOnly?: boolean;
    splitByAgent?: boolean;
    filters?: FatturatiExportFilters;
    columns?: string[];
}

export async function FatturatiExportDataAPI({
    userContext,
    abortController,
    params,
    setStatus,
    baseUrlOverride,
}: FatturatiApiCallBase<FatturatiExportParams>): Promise<string | null> {
    assertFatturatiAuth(userContext);

    const {
        from,
        to,
        sysInfo,
        dimension = "CLIENT",
        compareMode = "none",
        compareFrom,
        compareTo,
        sort = "-revenue",
        assignedCustomersOnly,
        splitByAgent,
        filters = {},
        columns,
    } = params;

    setStatus?.(true);

    try {
        const base = resolveFatturatiBaseUrl(baseUrlOverride);
        const normalizedDimension = normalizeDimension(dimension);

        const payload: Record<string, unknown> = {
            from,
            to,
            sysInfo,
            dimension: normalizedDimension,
            sort: String(sort).trim(),
        };

        assignActiveCompareParamsToPayload({
            payload,
            compareMode,
            compareFrom,
            compareTo,
        });
        assignBooleanToPayload(payload, "assignedCustomersOnly", assignedCustomersOnly);
        assignBooleanToPayload(payload, "splitByAgent", splitByAgent);

        if (Array.isArray(columns) && columns.length > 0) {
            payload.columns = columns;
        }

        assignFiltersToPayload(payload, filters);

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${userContext.token}`,
        };

        const res = await fetch(`${base}/fatturati/export`, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            signal: abortController.signal,
        });

        if (!res.ok) {
            let message: unknown = null;

            try {
                message = await res.json();
            } catch {
                try {
                    message = await res.text();
                } catch {
                    message = null;
                }
            }

            throw new FatturatiApiError({
                status: res.status,
                message: typeof message === "string" && message.trim() !== ""
                    ? message
                    : "Esportazione non riuscita.",
                payload: message,
            });
        }

        const blob = await res.blob();
        const fallbackFilename = buildExportFallbackFilename(normalizedDimension, from, to);
        const filename = getResponseFilename(res, fallbackFilename);

        downloadBlobFile(blob, filename);
        return filename;
    } finally {
        setStatus?.(false);
    }
}
