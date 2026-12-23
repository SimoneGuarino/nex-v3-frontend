import { cofaceJson, cofaceResponse } from "./session";
import type { FetchFileResult } from "examples/Fetch/FetchFileDataV2";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import type {
    CofaceApiEnvelope,
    CofaceClaimDetail,
    CofaceClaimListItem,
    CofaceClaimParty,
    CofaceClaimsPage,
    CofaceClaimFile,
    CofaceFiltersApplied,
    CofaceFormValues,
    CofaceImportConfirmResult,
    CofaceImportJob,
    CofaceImportCounters,
    CofaceImportPreview,
    CofaceImportPreviewSheet,
    CofaceImportReport,
    CofaceImportReportSheet,
    CofaceImportWarning,
    CofaceSortState,
    CofaceTotals,
    CofaceTrendBucket,
} from "../types";
import {
    maybeNumber,
    normalizeTrendBuckets,
    safeNumber,
    safeString,
    serializeSort,
} from "../utils";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
/**
 * Errore normalizzato per tutte le chiamate COFACE.
 * Arricchisce `Error` con metadati backend utili alla UI.
 */
export type CofaceApiError = Error & {
    status?: number;
    code?: string;
    correlationId?: string;
    details?: any;
};

// payload interno condiviso tra create e update
type ClaimPayloadArgs = {
    values: CofaceFormValues;
    expectedVersion?: number;
};


// ——————————————————————————————————————————————————————————
// URL HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Normalizza slash iniziali/finali per comporre endpoint robusti.
 * @param value
 * @param mode
 * @returns
 */
function trimSlashes(value: string, mode: "start" | "end" | "both" = "both"): string {
    if (!value) return "";
    if (mode === "start") return value.replace(/^\/+/, "");
    if (mode === "end") return value.replace(/\/+$/, "");
    return value.replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * Base url del servizio COFACE derivata dalle env FE.
 * @returns
 */
function getCofaceApiBase(): string {
    const base = safeString(import.meta.env.VITE_API_STOCKS);
    return `${trimSlashes(base, "end")}/coface`;
}

/**
 * Base url della lookup clienti condivisa con altri layout.
 * @returns
 */
function getCustomersLookupBase(): string {
    return safeString(import.meta.env.VITE_API_CUSTOMERSFIDO);
}

/**
 * Costruisce un endpoint COFACE con querystring opzionale.
 * @param pathname
 * @param params
 * @returns
 */
function buildUrl(pathname: string, params?: Record<string, string | number | boolean | undefined>) {
    const url = new URL(
        `${getCofaceApiBase()}/${trimSlashes(pathname, "start")}`,
        window.location.origin
    );

    Object.entries(params || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        url.searchParams.set(key, String(value));
    });

    return url;
}

/**
 * Costruisce la endpoint di lookup cliente esterna al dominio COFACE.
 * @param params
 * @returns
 */
function buildCustomersLookupUrl(params?: Record<string, string | number | boolean | undefined>) {
    const base = getCustomersLookupBase();
    const url = new URL(`${trimSlashes(base, "end")}/v2/customers/search`, window.location.origin);

    Object.entries(params || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        url.searchParams.set(key, String(value));
    });

    return url;
}


// ——————————————————————————————————————————————————————————
// ENVELOPE & ERROR NORMALIZATION
// ——————————————————————————————————————————————————————————
/**
 * Converte qualunque errore fetch/backend nel contratto `CofaceApiError`.
 * @param error
 * @returns
 */
function normalizeApiError(error: any): CofaceApiError {
    if (error?.name === "AbortError") return error;
    const status = typeof error?.status === "number" ? error.status : undefined;
    const messagePayload = error?.body ?? error?.message;
    const envelope = (messagePayload && typeof messagePayload === "object" ? messagePayload : null) as CofaceApiEnvelope<any> | null;
    const backendMessage =
        safeString(envelope?.error?.message) ||
        safeString((messagePayload as any)?.message) ||
        safeString((messagePayload as any)?.msg) ||
        safeString(error?.message);

    const apiError = new Error(
        backendMessage || "Si e verificato un errore nella comunicazione con Sinistri COFACE."
    ) as CofaceApiError;

    apiError.status = status;
    apiError.code =
        safeString(envelope?.error?.code) ||
        safeString((messagePayload as any)?.code) ||
        (status === 409 ? "COFACE_VERSION_CONFLICT" : undefined);
    apiError.correlationId = safeString(envelope?.meta?.correlationId);
    apiError.details = envelope?.error?.details ?? (messagePayload as any)?.details;

    if (status === 409 && !apiError.message) {
        apiError.message = "La pratica e stata aggiornata da un altro utente. Ricarica i dati e riprova.";
    }

    return apiError;
}

/**
 * Rileva l'envelope standard backend e solleva errore se `success=false`.
 * @param payload
 * @returns
 */
function readEnvelope<T>(payload: unknown): CofaceApiEnvelope<T> | null {
    const maybeEnvelope = payload as CofaceApiEnvelope<T>;

    if (
        maybeEnvelope &&
        typeof maybeEnvelope === "object" &&
        ("success" in maybeEnvelope || "data" in maybeEnvelope || "error" in maybeEnvelope)
    ) {
        if (maybeEnvelope.success === false || maybeEnvelope.error) {
            throw normalizeApiError({ message: maybeEnvelope });
        }

        return maybeEnvelope;
    }

    return null;
}

/**
 * Estrae `data` dall'envelope oppure restituisce il payload raw se gia unwrapped.
 * @param payload
 * @returns
 */
function unwrapEnvelope<T>(payload: unknown): T {
    const envelope = readEnvelope<T>(payload);
    if (envelope) {
        return (envelope.data as T) ?? ({} as T);
    }

    return payload as T;
}


// ——————————————————————————————————————————————————————————
// OBJECT ID NORMALIZATION
// ——————————————————————————————————————————————————————————
/**
 * Verifica se una stringa e un Mongo ObjectId esadecimale valido.
 * @param value
 * @returns
 */
export function isMongoObjectIdHex(value: unknown): boolean {
    return /^[a-f0-9]{24}$/i.test(safeString(value));
}

// valida un singolo byte estratto da serializzazioni buffer-like
function normalizeObjectIdByte(value: unknown): number | null {
    return typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 255
        ? value
        : null;
}

/**
 * Estrae i 12 byte grezzi di un ObjectId serializzato in forme legacy.
 * @param value
 * @returns
 */
function extractObjectIdBytes(value: unknown): number[] | null {
    if (Array.isArray(value)) {
        if (value.length !== 12) return null;

        const bytes = value
            .map(normalizeObjectIdByte)
            .filter((item): item is number => item !== null);

        return bytes.length === 12 ? bytes : null;
    }

    if (!value || typeof value !== "object") return null;

    const source = value as Record<string, unknown>;

    const nestedCandidates = [source.data, source.buffer];
    for (const candidate of nestedCandidates) {
        const bytes = extractObjectIdBytes(candidate);
        if (bytes) return bytes;
    }

    const numericKeys = Object.keys(source)
        .filter((key) => /^\d+$/.test(key))
        .sort((left, right) => Number(left) - Number(right));

    if (numericKeys.length !== 12) return null;

    const hasExpectedIndexes = numericKeys.every((key, index) => Number(key) === index);
    if (!hasExpectedIndexes) return null;

    const bytes = numericKeys
        .map((key) => normalizeObjectIdByte(source[key]))
        .filter((item): item is number => item !== null);

    return bytes.length === 12 ? bytes : null;
}

// Runtime BE currently serializes Mongo ObjectId values as buffer-like objects instead of hex strings.
/**
 * Converte serializzazioni buffer-like del backend in ObjectId esadecimale.
 * @param value
 * @returns
 */
function normalizeBufferObjectId(value: unknown): string {
    const bytes = extractObjectIdBytes(value);
    if (!bytes) return "";
    return bytes.map((item) => item.toString(16).padStart(2, "0")).join("");
}

/**
 * Normalizza ricorsivamente id entita tollerando shape Mongo/legacy differenti.
 * @param value
 * @param depth
 * @returns
 */
export function normalizeEntityId(value: unknown, depth = 0): string {
    if (depth > 4) return "";

    if (typeof value === "string" || typeof value === "number") {
        return safeString(value);
    }

    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return "";
    }

    const source = value as Record<string, unknown>;
    const candidates = [source.$oid, source.oid, source.id, source._id];

    for (const candidate of candidates) {
        const normalized = normalizeEntityId(candidate, depth + 1);
        if (normalized) return normalized;
    }

    if (
        safeString(source._bsontype).toLowerCase() === "objectid" &&
        typeof source.toHexString === "function"
    ) {
        const hex = safeString(source.toHexString());
        if (isMongoObjectIdHex(hex)) return hex;
    }

    const stringified = safeString(String(value));
    if (stringified && stringified !== "[object Object]" && isMongoObjectIdHex(stringified)) {
        return stringified;
    }

    const normalizedBuffer = normalizeBufferObjectId(source);
    if (isMongoObjectIdHex(normalizedBuffer)) return normalizedBuffer;

    return "";
}

// rende obbligatorio un id gia normalizzato, con messaggio dominio-specifico
function requireEntityId(value: unknown, entityLabel: string): string {
    const normalized = normalizeEntityId(value);
    if (isMongoObjectIdHex(normalized)) return normalized;
    throw new Error(`Identificativo ${entityLabel} non valido.`);
}

// wrapper semantico per pratica
function requireClaimId(value: unknown): string {
    return requireEntityId(value, "pratica");
}

// wrapper semantico per allegato
function requireFileId(value: unknown): string {
    return requireEntityId(value, "allegato");
}


// ——————————————————————————————————————————————————————————
// CLAIM / IMPORT PAYLOAD NORMALIZATION
// ——————————————————————————————————————————————————————————
/**
 * Normalizza i metadati sorgente pratica.
 * @param payload
 * @returns
 */
function normalizeClaimSource(payload: any) {
    if (!payload || typeof payload !== "object") return null;

    return {
        ...payload,
        kind: safeString(payload?.kind) || null,
        label: safeString(payload?.label) || null,
        importJobId: normalizeEntityId(payload?.importJobId) || null,
    };
}

/**
 * Normalizza cliente o agente nelle shape usate dal frontend.
 * @param payload
 * @returns
 */
function normalizeClaimParty(payload: any): CofaceClaimParty | null {
    if (!payload || typeof payload !== "object") return null;

    return {
        ...payload,
        code: safeString(payload?.code) || null,
        name: safeString(payload?.name) || null,
        mongoCustomerId: normalizeEntityId(payload?.mongoCustomerId) || null,
        partitaIVA: safeString(payload?.partitaIVA) || null,
        codiceFiscale: safeString(payload?.codiceFiscale) || null,
    };
}

/**
 * Normalizza un allegato pratica lato FE.
 * @param payload
 * @returns
 */
export function normalizeClaimFile(payload: any): CofaceClaimFile {
    return {
        ...payload,
        _id: normalizeEntityId(payload?._id ?? payload?.id),
    } as CofaceClaimFile;
}

/**
 * Normalizza una riga pratica proveniente da lista o dettaglio.
 * @param payload
 * @returns
 */
export function normalizeClaim(payload: any): CofaceClaimListItem {
    return {
        ...(payload && typeof payload === "object" ? payload : {}),
        _id: normalizeEntityId(payload?._id ?? payload?.id),
        customer: normalizeClaimParty(payload?.customer),
        agent: normalizeClaimParty(payload?.agent),
        source: normalizeClaimSource(payload?.source),
    } as CofaceClaimListItem;
}

/**
 * Variante dettaglio con allegati gia trasformati.
 * @param payload
 * @returns
 */
export function normalizeClaimDetail(payload: any): CofaceClaimDetail {
    return {
        ...normalizeClaim(payload),
        files: (Array.isArray(payload?.files) ? payload.files : []).map(normalizeClaimFile),
    };
}

/**
 * Normalizza la pagina pratiche accettando sia envelope che array/raw object.
 * @param payload
 * @returns
 */
export function normalizeClaimsPage(payload: any): CofaceClaimsPage {
    const envelope = readEnvelope<any>(payload);
    const source = envelope?.data ?? payload;
    const meta = envelope?.meta ?? null;
    const items = Array.isArray(source)
        ? source.map(normalizeClaim)
        : Array.isArray(source?.items)
            ? source.items.map(normalizeClaim)
            : [];

    return {
        items,
        total: safeNumber(meta?.total ?? source?.total ?? items.length),
        page: safeNumber(meta?.page ?? source?.page) || 1,
        pageSize: safeNumber(meta?.pageSize ?? source?.pageSize) || 50,
    };
}

// aggrega campi legacy del backend nel contratto KPI FE
function normalizeTotals(payload: any): CofaceTotals {
    const focLosses = safeNumber(payload?.perditeFoc ?? payload?.focLoss);
    const directLosses = safeNumber(payload?.perdite ?? payload?.losses ?? payload?.loss);

    return {
        totalClaims: safeNumber(payload?.claimsCount ?? payload?.totalClaims ?? payload?.count),
        totalAttachments: safeNumber(
            payload?.attachmentsCount ?? payload?.totalAttachments
        ),
        unpaidCredit: safeNumber(payload?.insoluti ?? payload?.unpaidCredit ?? payload?.creditInsoluto),
        insuredCredit: safeNumber(
            payload?.insolutiAssicurati ?? payload?.insuredCredit
        ),
        grossCompensationExpected: safeNumber(
            payload?.indennizziLordi ??
            payload?.grossCompensationExpected ??
            payload?.grossIndemnity
        ),
        netCompensationReceived: safeNumber(
            payload?.indennizziNetti ??
            payload?.netCompensationReceived ??
            payload?.netIndemnity
        ),
        losses: focLosses + directLosses,
        recoveries: safeNumber(payload?.recuperi ?? payload?.recoveries),
        generatedAt: safeString(payload?.generatedAt) || null,
    };
}

// normalizza contatori opzionali lasciando `undefined` dove il backend non espone il dato
function maybeCount(value: unknown): number | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    return safeNumber(value);
}

/**
 * Normalizza i contatori del job import.
 * @param payload
 * @returns
 */
function normalizeImportCounters(payload: any): CofaceImportCounters | null {
    if (!payload || typeof payload !== "object") return null;

    return {
        ...payload,
        sheetsProcessed: safeNumber(payload?.sheetsProcessed),
        candidateCount: maybeCount(payload?.candidateCount),
        readyCount: maybeCount(payload?.readyCount),
        importedCount: maybeCount(payload?.importedCount),
        skippedCount: safeNumber(payload?.skippedCount),
        duplicateCount: safeNumber(payload?.duplicateCount),
        warningCount: safeNumber(payload?.warningCount),
        errorCount: safeNumber(payload?.errorCount),
    };
}

/**
 * Normalizza il campione warning restituito da preview/report.
 * @param payload
 * @returns
 */
function normalizeImportWarnings(payload: any): CofaceImportWarning[] {
    return (Array.isArray(payload) ? payload : []).map((warning) => ({
        ...warning,
        sheet: safeString(warning?.sheet) || null,
        competenceYear: maybeCount(warning?.competenceYear) ?? null,
        rowNumber: maybeCount(warning?.rowNumber) ?? null,
        code: safeString(warning?.code) || null,
        message: safeString(warning?.message) || null,
    }));
}

/**
 * Normalizza il riepilogo per sheet della preview.
 * @param payload
 * @returns
 */
function normalizePreviewSheets(payload: any): CofaceImportPreviewSheet[] {
    return (Array.isArray(payload) ? payload : []).map((sheet) => ({
        ...sheet,
        sheet: safeString(sheet?.sheet || sheet?.name) || "-",
        competenceYear: maybeCount(sheet?.competenceYear) ?? null,
        candidateCount: safeNumber(sheet?.candidateCount),
        readyCount: safeNumber(sheet?.readyCount),
        skippedCount: safeNumber(sheet?.skippedCount),
        duplicateCount: safeNumber(sheet?.duplicateCount),
        warningCount: safeNumber(sheet?.warningCount),
    }));
}

/**
 * Normalizza il riepilogo per sheet del report finale.
 * @param payload
 * @returns
 */
function normalizeReportSheets(payload: any): CofaceImportReportSheet[] {
    return (Array.isArray(payload) ? payload : []).map((sheet) => ({
        ...sheet,
        sheet: safeString(sheet?.sheet || sheet?.name) || "-",
        competenceYear: maybeCount(sheet?.competenceYear) ?? null,
        importedCount: safeNumber(sheet?.importedCount),
        skippedCount: safeNumber(sheet?.skippedCount),
        duplicateCount: safeNumber(sheet?.duplicateCount),
        warningCount: safeNumber(sheet?.warningCount),
        errorCount: safeNumber(sheet?.errorCount),
    }));
}

/**
 * Normalizza il report finale import mantenendo summary e warning sample.
 * @param payload
 * @returns
 */
function normalizeImportReport(payload: any): CofaceImportReport | null {
    if (!payload || typeof payload !== "object") return null;

    return {
        ...payload,
        sheets: normalizeReportSheets(payload?.sheets),
        summary: normalizeImportCounters(payload?.summary),
        warningsSample: normalizeImportWarnings(payload?.warningsSample),
    };
}

/**
 * Normalizza l'esito preview del file excel.
 * @param payload
 * @returns
 */
export function normalizeImportPreview(payload: any): CofaceImportPreview {
    return {
        fileName: safeString(payload?.fileName) || null,
        fileChecksum: safeString(payload?.fileChecksum) || null,
        sheets: normalizePreviewSheets(payload?.sheets),
        summary: normalizeImportCounters(payload?.summary),
        warningsSample: normalizeImportWarnings(payload?.warningsSample),
        raw: payload,
    };
}

/**
 * Normalizza la risposta del confirm import, sync o bootstrap del polling.
 * @param payload
 * @returns
 */
export function normalizeImportConfirmResult(payload: any): CofaceImportConfirmResult {
    const report = normalizeImportReport(payload?.report);
    return {
        jobId: normalizeEntityId(payload?.jobId ?? payload?._id ?? payload?.id),
        status: safeString(payload?.status),
        fileName: safeString(payload?.fileName) || null,
        fileChecksum: safeString(payload?.fileChecksum) || null,
        report,
        counters: normalizeImportCounters(payload?.counters ?? report?.summary),
        errorMessage: safeString(payload?.errorMessage ?? report?.errorMessage) || null,
        createdAt: safeString(payload?.createdAt) || null,
        updatedAt: safeString(payload?.updatedAt) || null,
        raw: payload,
    };
}

/**
 * Normalizza lo stato del job import letto in polling.
 * @param payload
 * @returns
 */
export function normalizeImportJob(payload: any): CofaceImportJob {
    return {
        jobId: normalizeEntityId(payload?.jobId ?? payload?._id ?? payload?.id),
        status: safeString(payload?.status),
        fileName: safeString(payload?.fileName) || null,
        fileChecksum: safeString(payload?.fileChecksum) || null,
        report: normalizeImportReport(payload?.report ?? payload),
        counters: normalizeImportCounters(payload?.counters ?? payload?.report?.summary ?? payload?.summary),
        errorMessage: safeString(payload?.errorMessage ?? payload?.report?.errorMessage) || null,
        createdAt: safeString(payload?.createdAt) || null,
        updatedAt: safeString(payload?.updatedAt) || null,
        raw: payload,
    };
}

// applica i filtri FE alla querystring solo quando valorizzati
function appendFilters(params: URLSearchParams, filters: CofaceFiltersApplied) {
    const entries: Array<[string, string]> = [
        ["competenceYear", (filters.competenceYears ?? []).join(",")],
        ["customerCode", filters.customerCode],
        ["agentName", filters.agentName],
    ];

    entries.forEach(([key, value]) => {
        const normalized = safeString(value);
        if (!normalized) return;
        params.set(key, normalized);
    });
}

/**
 * Costruisce il payload create/update riallineando date, numeri e campi opzionali.
 * @param args
 * @returns
 */
function buildClaimPayload({ values, expectedVersion }: ClaimPayloadArgs) {
    const payload: Record<string, any> = {
        competenceYear: maybeNumber(values.competenceYear),
        customer: {
            code: safeString(values.customerCode),
            name: safeString(values.customerName),
            mongoCustomerId: safeString(values.customerMongoCustomerId) || undefined,
        },
        agent: {
            code: safeString(values.agentCode) || undefined,
            name: safeString(values.agentName) || undefined,
            overriddenByUser: Boolean(values.agentOverriddenByUser),
        },
        data: {
            reportedAt: safeString(values.reportedAt) || undefined,
            practiceChannel: safeString(values.practiceChannel) || undefined,
            fidoType: safeString(values.fidoType) || undefined,
            fidoAmount: maybeNumber(values.fidoAmount),
            creditInsoluto: maybeNumber(values.creditInsoluto),
            insuredCredit: maybeNumber(values.insuredCredit),
            focLoss: maybeNumber(values.focLoss),
            grossIndemnity: maybeNumber(values.grossIndemnity),
            netIndemnity: maybeNumber(values.netIndemnity),
            recoveries: maybeNumber(values.recoveries),
            balanceAmount: maybeNumber(values.balanceAmount),
            istruttoriaFees: maybeNumber(values.istruttoriaFees),
            legalFeesRecovery: maybeNumber(values.legalFeesRecovery),
            unifiedContribution: maybeNumber(values.unifiedContribution),
            interestRecovery: maybeNumber(values.interestRecovery),
            loss: maybeNumber(values.loss),
            note: safeString(values.note) || undefined,
        },
    };

    if (typeof expectedVersion === "number") {
        payload.expectedVersion = expectedVersion;
    }

    if (!payload.customer.code) {
        delete payload.customer.code;
    }
    if (!payload.customer.name) {
        delete payload.customer.name;
    }
    if (!payload.customer.mongoCustomerId) {
        delete payload.customer.mongoCustomerId;
    }
    if (!payload.customer.code && !payload.customer.name && !payload.customer.mongoCustomerId) {
        delete payload.customer;
    }

    if (!payload.agent.code && !payload.agent.name) {
        delete payload.agent;
    }

    return payload;
}

/**
 * Payload create pratica COFACE.
 * @param values
 * @returns
 */
export function buildCreateClaimPayload(values: CofaceFormValues) {
    return buildClaimPayload({ values });
}

/**
 * Payload update pratica COFACE con gestione `expectedVersion`.
 * @param values
 * @param expectedVersion
 * @returns
 */
export function buildUpdateClaimPayload(values: CofaceFormValues, expectedVersion?: number) {
    return buildClaimPayload({
        values,
        expectedVersion:
            typeof expectedVersion === "number" ? expectedVersion : values.expectedVersion,
    });
}


// ——————————————————————————————————————————————————————————
// API CALLS
async function cofaceFile<T = any>(url: string, options: { method: string; body?: BodyInit; headers?: Record<string, string>; responseType: "json" | "blob"; abortController?: AbortController }): Promise<FetchFileResult<T>> {
    try {
        const { responseType, abortController, ...init } = options;
        return await cofaceResponse<FetchFileResult<T>>(url, init, async response => {
            const contentType = response.headers.get("Content-Type") || "";
            if (responseType === "json") return { kind: "json", json: await response.json(), contentType };
            const cd = response.headers.get("Content-Disposition") || "";
            const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(cd);
            let filename = match?.[1] ?? null;
            if (filename) { try { filename = decodeURIComponent(filename); } catch { /* retain raw filename */ } }
            return { kind: "blob", blob: await response.blob(), filename, contentType };
        }, abortController);
    } catch (error) { throw normalizeApiError(error); }
}

// ——————————————————————————————————————————————————————————
/**
 * Carica la prima pagina pratiche applicando filtri e sort richiesti dalla board.
 * @param args
 * @returns
 */
export async function getClaims(args: {
    page: number;
    pageSize: number;
    filters: CofaceFiltersApplied;
    sortState: CofaceSortState;
    abortController?: AbortController;
}): Promise<CofaceClaimsPage> {
    const { page, pageSize, filters, sortState, abortController } = args;
    const url = buildUrl("claims");
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", String(pageSize));

    const sort = serializeSort(sortState);
    if (sort) url.searchParams.set("sort", sort);
    appendFilters(url.searchParams, filters);

    try {
        const response = await cofaceJson(url.toString(), "GET", null, abortController);
        return normalizeClaimsPage(response);
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Recupera il dettaglio completo di una singola pratica.
 * @param args
 * @returns
 */
export async function getClaim(args: {
    claimId: string;
    abortController?: AbortController;
}): Promise<CofaceClaimDetail> {
    try {
        const claimId = requireClaimId(args.claimId);
        const response = await cofaceJson(
            buildUrl(`claims/${claimId}`).toString(),
            "GET",
            null,
            args.abortController
        );
        return normalizeClaimDetail(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Crea una nuova pratica COFACE.
 * @param args
 * @returns
 */
export async function createClaim(args: {
    values: CofaceFormValues;
    abortController?: AbortController;
}): Promise<CofaceClaimDetail> {
    try {
        const response = await cofaceJson(
            buildUrl("claims").toString(),
            "POST",
            buildCreateClaimPayload(args.values),
            args.abortController
        );
        return normalizeClaimDetail(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Aggiorna una pratica esistente rispettando l'eventuale versioning ottimistico.
 * @param args
 * @returns
 */
export async function updateClaim(args: {
    claimId: string;
    values: CofaceFormValues;
    expectedVersion?: number;
    abortController?: AbortController;
}): Promise<CofaceClaimDetail> {
    try {
        const claimId = requireClaimId(args.claimId);
        const response = await cofaceJson(
            buildUrl(`claims/${claimId}`).toString(),
            "PATCH",
            buildUpdateClaimPayload(args.values, args.expectedVersion),
            args.abortController
        );
        return normalizeClaimDetail(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Elimina una pratica dal dominio COFACE.
 * @param args
 * @returns
 */
export async function deleteClaim(args: {
    claimId: string;
    abortController?: AbortController;
}): Promise<void> {
    try {
        const claimId = requireClaimId(args.claimId);
        const response = await cofaceJson(
            buildUrl(`claims/${claimId}`).toString(),
            "DELETE",
            null,
            args.abortController
        );
        unwrapEnvelope<any>(response);
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Carica i KPI aggregati allineati ai filtri correnti.
 * @param args
 * @returns
 */
export async function getTotals(args: {
    filters: CofaceFiltersApplied;
    abortController?: AbortController;
}): Promise<CofaceTotals> {
    const url = buildUrl("totals");
    appendFilters(url.searchParams, args.filters);

    try {
        const response = await cofaceJson(url.toString(), "GET", null, args.abortController);
        return normalizeTotals(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Carica i bucket trend da usare nei grafici del layout.
 * @param args
 * @returns
 */
export async function getTrends(args: {
    filters: CofaceFiltersApplied;
    abortController?: AbortController;
}): Promise<CofaceTrendBucket[]> {
    const url = buildUrl("trends");
    appendFilters(url.searchParams, args.filters);

    try {
        const response = await cofaceJson(url.toString(), "GET", null, args.abortController);
        return normalizeTrendBuckets(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Carica un allegato su una pratica esistente.
 * @param args
 * @returns
 */
export async function uploadClaimFile(args: {
    claimId: string;
    file: File;
    abortController?: AbortController;
}): Promise<CofaceClaimFile | null> {
    const claimId = requireClaimId(args.claimId);
    const formData = new FormData();
    formData.append("file", args.file);

    const result = await cofaceFile<CofaceApiEnvelope<CofaceClaimFile>>(
        buildUrl(`claims/${claimId}/files`).toString(),
        {
            method: "POST",
            body: formData,
            responseType: "json",
            abortController: args.abortController,
        }
    );

    if (result.kind !== "json") return null;
    return normalizeClaimFile(unwrapEnvelope<any>(result.json));
}

/**
 * Elimina un allegato della pratica.
 * @param args
 * @returns
 */
export async function deleteClaimFile(args: {
    claimId: string;
    fileId: string;
    abortController?: AbortController;
}): Promise<void> {
    try {
        const claimId = requireClaimId(args.claimId);
        const fileId = requireFileId(args.fileId);
        const response = await cofaceJson(
            buildUrl(`claims/${claimId}/files/${fileId}`).toString(),
            "DELETE",
            null,
            args.abortController
        );
        unwrapEnvelope<any>(response);
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Scarica un allegato pratica come blob.
 * @param args
 * @returns
 */
export function downloadClaimFile(args: {
    claimId: string;
    fileId: string;
    abortController?: AbortController;
}): Promise<FetchFileResult> {
    const claimId = requireClaimId(args.claimId);
    const fileId = requireFileId(args.fileId);
    return cofaceFile(
        buildUrl(`claims/${claimId}/files/${fileId}/download`).toString(),
        {
            method: "GET",
            responseType: "blob",
            abortController: args.abortController,
        }
    );
}


/** 
 * BUG FIX A0248
 * L'export deve usare gli stessi nomi di filtro usati dalle altre chiamate di reportistica.
 * Prima veniva serializzato direttamente args.filters, che contiene i nomi lato frontend
 * come competenceYears. Il backend però si aspetta parametri normalizzati come competenceYear,
 * quindi il filtro anno veniva ignorato e l'export includeva tutti gli anni.
*/

/**
 * Esegue l'export del dataset filtrato nel formato richiesto.
 * @param args
 * @returns
 */
export function exportClaims(args: {
    filters: CofaceFiltersApplied;
    sortState: CofaceSortState;
    format: "csv" | "xlsx";
    abortController?: AbortController;
}): Promise<FetchFileResult> {
    // Normalizza i filtri frontend nel formato atteso dal backend.
    // Esempio: competenceYears -> competenceYear.
    const filterParams = new URLSearchParams();
    appendFilters(filterParams, args.filters);
    return cofaceFile(buildUrl("export").toString(), {
        method: "POST",
        body: JSON.stringify({
            // Inserisce nel body dell'export i filtri già normalizzati,
            // così CSV e XLSX vengono generati sugli stessi dati filtrati mostrati a video.
            ...Object.fromEntries(filterParams.entries()),
            sort: serializeSort(args.sortState),
            format: args.format,
        }),
        headers: {
            "Content-Type": "application/json",
        },
        responseType: "blob",
        abortController: args.abortController,
    });
}

/**
 * Genera la preview import del file excel senza modificare dati applicativi.
 * @param args
 * @returns
 */
export async function previewClaimsImport(args: {
    file: File;
    abortController?: AbortController;
}): Promise<CofaceImportPreview> {
    const formData = new FormData();
    formData.append("file", args.file);

    const result = await cofaceFile<CofaceApiEnvelope<any>>(
        buildUrl("import/excel/preview").toString(),
        {
            method: "POST",
            body: formData,
            responseType: "json",
            abortController: args.abortController,
        }
    );

    if (result.kind !== "json") {
        throw new Error("Risposta preview import non valida.");
    }

    return normalizeImportPreview(unwrapEnvelope<any>(result.json));
}

/**
 * Avvia l'import reale del file excel e restituisce il primo stato disponibile.
 * @param args
 * @returns
 */
export async function confirmClaimsImport(args: {
    file: File;
    abortController?: AbortController;
}): Promise<CofaceImportConfirmResult> {
    const formData = new FormData();
    formData.append("file", args.file);

    const result = await cofaceFile<CofaceApiEnvelope<any>>(
        buildUrl("import/excel/confirm").toString(),
        {
            method: "POST",
            body: formData,
            responseType: "json",
            abortController: args.abortController,
        }
    );

    if (result.kind !== "json") {
        throw new Error("Risposta conferma import non valida.");
    }

    return normalizeImportConfirmResult(unwrapEnvelope<any>(result.json));
}

/**
 * Interroga lo stato corrente di un job import precedentemente avviato.
 * @param args
 * @returns
 */
export async function getImportJob(args: {
    jobId: string;
    abortController?: AbortController;
}): Promise<CofaceImportJob> {
    try {
        const response = await cofaceJson(
            buildUrl(`import/jobs/${args.jobId}`).toString(),
            "GET",
            null,
            args.abortController
        );
        return normalizeImportJob(unwrapEnvelope<any>(response));
    } catch (error) {
        throw normalizeApiError(error);
    }
}

/**
 * Lookup cliente debounced riusata da top bar e dialog pratica.
 * @param args
 * @returns
 */
export async function searchCustomersLookup(args: {
    query: string;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerQuickDetailsDTO[]> {
    const query = safeString(args.query);
    if (query.length < 2) return [];

    try {
        const response = await cofaceJson(
            buildCustomersLookupUrl({
                query,
                context: "coface",
                modules: "basic",
                limit: args.limit ?? 20,
            }).toString(),
            "GET",
            null,
            args.abortController
        );

        const envelope = readEnvelope<any>(response);
        const payload = envelope?.data ?? response;
        const items = Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.data?.items)
                ? payload.data.items
                : [];

        return items;
    } catch (error) {
        throw normalizeApiError(error);
    }
}