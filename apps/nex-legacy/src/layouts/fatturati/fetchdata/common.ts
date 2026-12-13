import { enqueueSnackbar } from "components/MessageBox";

export type Granularity = "day" | "week" | "month";
export type CompareMode = "yoy" | "custom" | "none";
export type Dimension =
    | "AGENT"
    | "CLIENT"
    | "CAPO"
    | "CNV"
    | "BUY"
    | "PRF"
    | "LIP"
    | "GRU"
    | "FAM"
    | "ARG";

export interface FatturatiBusinessFilters {
    CAPO?: string | string[];
    CLI?: string | string[];
    AGE?: string | string[];
    PRF?: string | string[];
    LIP?: string | string[];
    GRU?: string | string[];
    FAM?: string | string[];
    ART?: string | string[];
    MAG?: string | string[];
    CNV?: string | string[];
    BUY?: string | string[];
    ARG?: string | string[];
    CCA?: string | string[];
}

export interface FatturatiAgentBreakdownFields {
    agentCode?: string | null;
    agentCodes?: string[];
}

export interface FatturatiApiCallBase<TParams> {
    userContext: any;
    abortController: AbortController;
    params: TParams;
    setStatus?: (loading: boolean) => void;
    baseUrlOverride?: string;
}

export interface SerializedFatturatiApiError {
    status?: number;
    message: string;
    isAbort: boolean;
    isForbidden: boolean;
    shouldNotify: boolean;
}

export interface SerializeFatturatiApiErrorOptions {
    forbiddenMessage?: string;
}

export interface NotifyFatturatiApiErrorOptions extends SerializeFatturatiApiErrorOptions {
    title?: string;
    silent?: boolean;
}

export const FATTURATI_FORBIDDEN_MESSAGE =
    "I clienti selezionati non rientrano nel tuo perimetro commerciale.";

export class FatturatiApiError extends Error {
    status?: number;
    payload?: unknown;

    constructor(args: { message: string; status?: number; payload?: unknown; name?: string }) {
        super(args.message);
        this.name = args.name ?? "FatturatiApiError";
        this.status = args.status;
        this.payload = args.payload;
    }
}

function extractMessage(value: unknown): string {
    if (typeof value === "string") return value;

    if (value && typeof value === "object") {
        const record = value as Record<string, unknown>;
        const directKeys = ["msg", "message", "error", "details"];

        for (const key of directKeys) {
            const candidate = record[key];
            if (typeof candidate === "string" && candidate.trim() !== "") {
                return candidate;
            }
        }

        for (const candidate of Object.values(record)) {
            if (typeof candidate === "string" && candidate.trim() !== "") {
                return candidate;
            }
        }
    }

    return "";
}

export function serializeFatturatiApiError(
    errorState: unknown,
    fallbackMessage: string,
    options: SerializeFatturatiApiErrorOptions = {}
): SerializedFatturatiApiError {
    const source = (errorState ?? {}) as {
        status?: unknown;
        name?: unknown;
        message?: unknown;
        payload?: unknown;
    };

    const status = typeof source.status === "number" ? source.status : undefined;
    const isAbort = source.name === "AbortError";
    const isForbidden = status === 403;
    const extracted = extractMessage(source.payload ?? source.message ?? errorState).trim();
    const forbiddenMessage = String(options.forbiddenMessage ?? "").trim();

    return {
        status,
        isAbort,
        isForbidden,
        shouldNotify: !isAbort && status !== 404,
        message: isForbidden
            ? forbiddenMessage || extracted || fallbackMessage
            : extracted || fallbackMessage,
    };
}

export function notifyFatturatiApiError(
    errorState: unknown,
    fallbackMessage: string,
    options: NotifyFatturatiApiErrorOptions = {}
): SerializedFatturatiApiError {
    const serialized = serializeFatturatiApiError(errorState, fallbackMessage, options);

    if (!options.silent && serialized.shouldNotify) {
        enqueueSnackbar(serialized.message, {
            title: options.title ?? (serialized.isForbidden ? "Accesso negato" : "Ops.."),
            type: serialized.isForbidden ? "warning" : "error",
        });
    }

    return serialized;
}

export function assertFatturatiAuth(userContext: any) {
    if (!userContext?.token) {
        throw new FatturatiApiError({
            status: 401,
            message: "Sembra che tu non sia loggato, perfavore effettua il login.",
        });
    }
}

export function resolveFatturatiBaseUrl(baseUrlOverride?: string) {
    const baseEnv = baseUrlOverride ?? import.meta.env.VITE_API_STOCKS;
    if (!baseEnv) {
        throw new FatturatiApiError({
            message: "L'endpoint dell'API non e configurato.",
        });
    }

    return baseEnv.endsWith("/") ? baseEnv.slice(0, -1) : baseEnv;
}

export function normalizeDimension(dimension?: Dimension | string): Dimension {
    const normalized = String(dimension || "CLIENT").trim().toUpperCase();

    switch (normalized) {
        case "AGENT":
        case "CLIENT":
        case "CAPO":
        case "CNV":
        case "BUY":
        case "PRF":
        case "LIP":
        case "GRU":
        case "FAM":
        case "ARG":
            return normalized;
        default:
            return "CLIENT";
    }
}

export function applyCompareParams(args: {
    qs: URLSearchParams;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
}) {
    const { qs, compareMode = "yoy", compareFrom, compareTo } = args;

    if (compareMode === "yoy") {
        qs.set("compare", "yoy");
        return;
    }

    qs.set("compare", "custom");

    if (compareMode === "custom") {
        if (compareFrom) qs.set("compareFrom", compareFrom);
        if (compareTo) qs.set("compareTo", compareTo);
    }
}

export function applyActiveCompareParams(args: {
    qs: URLSearchParams;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
}) {
    const { qs, compareMode = "none", compareFrom, compareTo } = args;

    if (compareMode === "yoy") {
        qs.set("compare", "yoy");
        return;
    }

    if (compareMode === "custom" && compareFrom && compareTo) {
        qs.set("compare", "custom");
        qs.set("compareFrom", compareFrom);
        qs.set("compareTo", compareTo);
    }
}

export function assignActiveCompareParamsToPayload(args: {
    payload: Record<string, unknown>;
    compareMode?: CompareMode;
    compareFrom?: string;
    compareTo?: string;
}) {
    const { payload, compareMode = "none", compareFrom, compareTo } = args;

    if (compareMode === "yoy") {
        payload.compare = "yoy";
        return;
    }

    if (compareMode === "custom" && compareFrom && compareTo) {
        payload.compare = "custom";
        payload.compareFrom = compareFrom;
        payload.compareTo = compareTo;
    }
}

export function appendMultiValueFilters(
    qs: URLSearchParams,
    filters: FatturatiBusinessFilters = {}
) {
    Object.entries(filters).forEach(([key, value]) => {
        if (Array.isArray(value)) {
            value.forEach((entry) => {
                const normalized = entry == null ? "" : String(entry).trim();
                if (normalized !== "") qs.append(key, normalized);
            });
            return;
        }

        if (value != null) {
            const normalized = String(value).trim();
            if (normalized !== "") qs.set(key, normalized);
        }
    });
}

export function appendBooleanParam(
    qs: URLSearchParams,
    key: string,
    value: boolean | undefined
) {
    if (typeof value !== "boolean") return;
    qs.set(key, value ? "true" : "false");
}

export function assignFiltersToPayload(
    payload: Record<string, unknown>,
    filters: FatturatiBusinessFilters = {}
) {
    Object.entries(filters).forEach(([key, value]) => {
        if (value == null) return;

        if (Array.isArray(value)) {
            const normalized = value
                .map((entry) => String(entry ?? "").trim())
                .filter(Boolean);
            if (normalized.length > 0) payload[key] = normalized;
            return;
        }

        const normalized = String(value).trim();
        if (normalized !== "") payload[key] = normalized;
    });
}

export function assignBooleanToPayload(
    payload: Record<string, unknown>,
    key: string,
    value: boolean | undefined
) {
    if (typeof value !== "boolean") return;
    payload[key] = value;
}

export function hasCustomerOwnershipFilter(
    filters: Pick<FatturatiBusinessFilters, "CLI"> | FatturatiBusinessFilters = {}
) {
    const value = filters.CLI;

    if (Array.isArray(value)) {
        return value.some((entry) => String(entry ?? "").trim() !== "");
    }

    return String(value ?? "").trim() !== "";
}

export function buildExportFallbackFilename(
    dimension: Dimension | string | undefined,
    from: string,
    to: string
) {
    const normalizedDimension = normalizeDimension(dimension);
    return `fatturati_${normalizedDimension}_${from}_${to}.csv`;
}

export function getResponseFilename(res: Response, fallbackFilename: string) {
    const disposition =
        res.headers.get("Content-Disposition") ?? res.headers.get("content-disposition");

    if (!disposition) return fallbackFilename;

    const match = disposition.match(/filename="?([^"]+)"?/i);
    return match?.[1] ? match[1] : fallbackFilename;
}

export function downloadBlobFile(blob: Blob, filename: string) {
    const blobUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(blobUrl);
}
