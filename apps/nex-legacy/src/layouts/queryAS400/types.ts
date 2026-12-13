import type { MutableRefObject } from "react";

// ——————————————————————————————————————————————————————————
// COMMON TYPES
// ——————————————————————————————————————————————————————————
export type AbortLike = AbortController | MutableRefObject<AbortController | null>;
export type QueryParamType = "DATE" | "STRING" | "NUMBER" | "SELECT";
export type QueryDateValueType = "STRING" | "NUMBER";

export interface QueryParamSelectOption {
    value: string;
    label: string;
}

export interface QueryParamDef {
    key: string;
    label: string;
    type: QueryParamType;
    required?: boolean;
    description?: string | null;
    dateFormat?: string;
    /** Tipo SQL del valore DATE: STRING (con apici, default) o NUMBER (senza apici). */
    dateValueType?: QueryDateValueType;
    multiOptions?: boolean;
    selectOptions?: QueryParamSelectOption[];
}

// token validi per pattern data lato FE
const DATE_FORMAT_TOKEN_RE = /(YYYY|YY|MM|DD)/g;

/**
 * Converte una chiave parametro in formato compatibile backend.
 * - rimuove caratteri non ammessi
 * - garantisce prefisso valido per identificatore
 * @param raw
 * @returns
 */
export function toBackendParamKey(raw: string): string {
    const v = String(raw ?? "").trim();
    const cleaned = v
        .replace(/[^a-zA-Z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "");
    const startsOk = /^[a-zA-Z_]/.test(cleaned);
    return startsOk ? cleaned : `p_${cleaned || "campo"}`;
}

/**
 * Normalizza il flag required accettando diversi formati input.
 * @param raw
 * @returns
 */
function normalizeRequiredFlag(raw: unknown): boolean {
    if (raw === undefined) return true;
    if (typeof raw === "boolean") return raw;
    if (typeof raw === "number") return raw !== 0;
    if (typeof raw === "string") {
        const v = raw.trim().toLowerCase();
        if (["false", "0", "no", "off"].includes(v)) return false;
        if (["true", "1", "yes", "on"].includes(v)) return true;
    }
    return Boolean(raw);
}

/**
 * Normalizza il flag multiOptions accettando diversi formati input.
 * @param raw
 * @returns
 */
function normalizeMultiOptionsFlag(raw: unknown): boolean {
    if (raw === undefined) return false;
    if (typeof raw === "boolean") return raw;
    if (typeof raw === "number") return raw !== 0;
    if (typeof raw === "string") {
        const v = raw.trim().toLowerCase();
        if (["false", "0", "no", "off"].includes(v)) return false;
        if (["true", "1", "yes", "on"].includes(v)) return true;
    }
    return Boolean(raw);
}

/**
 * Sanifica un pattern data lato client:
 * accetta solo combinazioni token YYYY/YY/MM/DD e separatori non alfanumerici.
 * @param raw
 * @returns formato valido o null
 */
function sanitizeDateFormatPatternClient(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    const upper = raw.trim().toUpperCase();
    if (!upper) return null;

    const tokens = (upper.match(DATE_FORMAT_TOKEN_RE) ?? []) as Array<
        "YYYY" | "YY" | "MM" | "DD"
    >;
    if (tokens.length === 0) return null;

    const hasYearShort = tokens.includes("YY");
    const hasYearLong = tokens.includes("YYYY");
    if (!hasYearShort && !hasYearLong) return null;
    if (hasYearShort && hasYearLong) return null;

    const count = (token: "YYYY" | "YY" | "MM" | "DD") =>
        tokens.filter((t) => t === token).length;
    if (count("YYYY") > 1 || count("YY") > 1 || count("MM") > 1 || count("DD") > 1) {
        return null;
    }

    const residual = upper.replace(DATE_FORMAT_TOKEN_RE, "");
    if (/[A-Z0-9]/.test(residual)) return null;

    return upper;
}

/**
 * Sanifica le opzioni SELECT mantenendo solo coppie value/label valide e uniche.
 * @param raw
 * @returns
 */
function sanitizeSelectOptionsClient(raw: unknown): QueryParamSelectOption[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: QueryParamSelectOption[] = [];

    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const value = typeof (item as any).value === "string" ? (item as any).value.trim() : "";
        const label = typeof (item as any).label === "string" ? (item as any).label.trim() : "";
        if (!value || !label) continue;
        if (seen.has(value)) continue;
        seen.add(value);
        out.push({ value, label });
    }

    return out;
}

/**
 * Sanifica tags ruolo in array stringhe uniche.
 * Accetta stringhe e numeri finiti.
 * @param raw
 * @returns
 */
export function sanitizeTagsClient(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const v of raw) {
        let s: string | null = null;
        if (typeof v === "string") s = v.trim();
        else if (typeof v === "number" && Number.isFinite(v)) s = String(v);
        if (!s) continue;
        if (seen.has(s)) continue;
        seen.add(s);
        out.push(s);
    }
    return out;
}

/**
 * Sanifica la definizione params eliminando:
 * - record incompleti o invalidi
 * - chiavi duplicate
 * - tipi non supportati
 * - DATE senza formato valido
 * - SELECT senza opzioni valide
 * @param raw
 * @returns
 */
export function sanitizeParamsClient(raw: unknown): QueryParamDef[] {
    if (!Array.isArray(raw)) return [];
    const out: QueryParamDef[] = [];
    const seen = new Set<string>();

    for (const item of raw) {
        const rawKey = typeof (item as any)?.key === "string" ? (item as any).key.trim() : "";
        const key = rawKey ? toBackendParamKey(rawKey) : "";
        const label = typeof (item as any)?.label === "string" ? (item as any).label.trim() : "";
        const typeRaw = typeof (item as any)?.type === "string" ? (item as any).type.trim().toUpperCase() : "";
        const required = normalizeRequiredFlag((item as any)?.required);
        const description =
            typeof (item as any)?.description === "string"
                ? (item as any).description.trim() || null
                : null;
        const dateFormat = sanitizeDateFormatPatternClient((item as any)?.dateFormat);
        const dateValueType: QueryDateValueType =
            String((item as any)?.dateValueType ?? "STRING").trim().toUpperCase() === "NUMBER"
                ? "NUMBER"
                : "STRING";
        const multiOptions = normalizeMultiOptionsFlag((item as any)?.multiOptions);
        const selectOptions = sanitizeSelectOptionsClient((item as any)?.selectOptions);

        if (!key || !label) continue;
        if (seen.has(key)) continue;
        if (typeRaw !== "DATE" && typeRaw !== "STRING" && typeRaw !== "NUMBER" && typeRaw !== "SELECT") {
            continue;
        }
        if (typeRaw === "DATE" && !dateFormat) continue;
        if (typeRaw === "SELECT" && selectOptions.length === 0) continue;

        seen.add(key);

        const next: QueryParamDef = {
            key,
            label,
            type: typeRaw,
            required,
            description,
        };

        if (typeRaw === "DATE" && dateFormat) {
            next.dateFormat = dateFormat;
            next.dateValueType = dateValueType;
        }
        if (typeRaw === "SELECT") {
            next.selectOptions = selectOptions;
            next.multiOptions = multiOptions;
        }

        out.push(next);
    }

    return out;
}

/**
 * Allinea params e query per il backend:
 * - sanifica params
 * - risolve collisioni chiavi
 * - aggiorna placeholder nel SQL (`{{key}}` e `:key`)
 * @param query
 * @param rawParams
 * @returns
 */
export function alignParamsAndQueryForBackend(
    query: string,
    rawParams: unknown
): { query: string; params: QueryParamDef[] } {
    const source = sanitizeParamsClient(rawParams);
    const aliasesMap = new Map<string, string>();
    const used = new Set<string>();
    const params: QueryParamDef[] = [];

    for (const p of source) {
        const base = toBackendParamKey(p.key);
        let nextKey = base;
        let i = 2;
        while (used.has(nextKey)) {
            nextKey = `${base}_${i}`;
            i += 1;
        }
        used.add(nextKey);
        aliasesMap.set(p.key, nextKey);

        params.push({
            ...p,
            key: nextKey,
        });
    }

    let nextQuery = String(query ?? "");
    for (const [oldKey, newKey] of aliasesMap.entries()) {
        if (oldKey === newKey) continue;
        const escaped = oldKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        nextQuery = nextQuery
            .replace(new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`, "g"), `{{${newKey}}}`)
            .replace(new RegExp(`:${escaped}\\b`, "g"), `:${newKey}`);
    }

    return { query: nextQuery, params };
}

// ——————————————————————————————————————————————————————————
// API TYPES
// ——————————————————————————————————————————————————————————
export interface QueryAS400API {
    id: string;
    titolo: string;
    query: string;
    descrizione: string | null;
    tags?: string[];
    params?: QueryParamDef[];
    createdAt: string;
    updatedAt: string;
}

export interface QueryAS400
    extends Omit<QueryAS400API, "createdAt" | "updatedAt" | "tags" | "params"> {
    createdAt: Date;
    updatedAt: Date;
    tags: string[];
    params: QueryParamDef[];
}

export const QUERY_AS400_ADHOC_EXECUTION_ID = "__adhoc__";

export type QueryExecutionValues = Record<string, string | number | string[]>;

interface QueryExecutionTargetBase {
    id: string;
    titolo: string;
    query: string;
    params: QueryParamDef[];
}

export interface SavedQueryExecutionTarget extends QueryExecutionTargetBase {
    mode: "saved";
}

export interface AdhocQueryExecutionTarget extends QueryExecutionTargetBase {
    mode: "adhoc";
}

export type QueryExecutionTarget = SavedQueryExecutionTarget | AdhocQueryExecutionTarget;

/**
 * Normalizza una query API in shape UI.
 * @param api
 * @returns
 */
export function normalizeQuery(api: any): QueryAS400 {
    const id = api.id ?? (typeof api._id === "string" ? api._id : api._id?.$oid);
    const tags = sanitizeTagsClient(api.tags);
    const params = sanitizeParamsClient(api.params);

    return {
        id: String(id ?? ""),
        titolo: api.titolo ?? "",
        query: api.query ?? "",
        descrizione: api.descrizione ?? null,
        tags,
        params,
        createdAt: new Date(api.createdAt ?? api.created_at ?? api.created),
        updatedAt: new Date(api.updatedAt ?? api.updated_at ?? api.updated),
    };
}

/**
 * Normalizza una lista query API in shape UI.
 * @param apiList
 * @returns
 */
export function normalizeQueriesMany(apiList: any[]): QueryAS400[] {
    return Array.isArray(apiList) ? apiList.map(normalizeQuery) : [];
}

// ——————————————————————————————————————————————————————————
// EXECUTION TYPES
// ——————————————————————————————————————————————————————————
export interface ExecAdHocResponse {
    count: number;
    rows: any[];
}
export interface ExecSavedResponse {
    queryId: string;
    titolo?: string;
    count: number;
    rows: any[];
}

export type ExecResult =
    | ({ mode: "saved"; titolo?: string; title?: string; queryId?: string } & ExecSavedResponse)
    | ({ mode: "adhoc" } & ExecAdHocResponse)
    | null;

export interface DestroyQueryResponse {
    deleted: boolean;
    id: string;
    titolo?: string;
}

// ——————————————————————————————————————————————————————————
// MUTATION PAYLOAD TYPES
// ——————————————————————————————————————————————————————————
export interface CreateQueryBody {
    titolo: string;
    query: string;
    descrizione?: string | null;
    tags?: string[];
    params?: QueryParamDef[];
}
export interface UpdateQueryPatch {
    titolo?: string;
    query?: string;
    descrizione?: string | null;
    tags?: string[] | null;
    params?: QueryParamDef[] | null;
}
