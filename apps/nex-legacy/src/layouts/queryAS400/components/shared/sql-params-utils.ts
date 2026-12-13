import type { QueryExecutionValues, QueryParamDef } from "../../types";

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function quoteSqlStringLiteral(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
}

function formatRuntimeDateValue(value: string, dateFormat?: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!match || !dateFormat) {
        throw new Error("Valore data non valido per l'esecuzione della query");
    }

    const [, year, month, day] = match;
    return dateFormat
        .replace(/YYYY/g, year)
        .replace(/YY/g, year.slice(-2))
        .replace(/MM/g, month)
        .replace(/DD/g, day);
}

function normalizeMultiRuntimeValues(rawValue: QueryExecutionValues[string]): string[] {
    const values = Array.isArray(rawValue)
        ? rawValue
        : rawValue === undefined || rawValue === null
            ? []
            : [String(rawValue)];

    const seen = new Set<string>();
    const out: string[] = [];

    for (const value of values) {
        const normalized = String(value ?? "").trim();
        if (!normalized || seen.has(normalized)) continue;
        seen.add(normalized);
        out.push(normalized);
    }

    return out;
}

function findParamTokenOccurrences(sql: string, paramKey: string) {
    const escaped = escapeRegex(paramKey.trim());
    if (!escaped) return [];

    const tokenRegex = new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}|:${escaped}\\b`, "g");
    const occurrences: Array<{ start: number; end: number; raw: string }> = [];
    let match: RegExpExecArray | null = tokenRegex.exec(sql);

    while (match) {
        const raw = match[0] ?? "";
        const start = match.index;
        occurrences.push({
            start,
            end: start + raw.length,
            raw,
        });
        match = tokenRegex.exec(sql);
    }

    return occurrences;
}

function classifySelectTokenUsage(sql: string, tokenStart: number) {
    const beforeToken = sql.slice(0, tokenStart);
    const invalidParenMatch = /(?:NOT\s+IN|IN)\s*\(\s*$/i.exec(beforeToken);
    if (invalidParenMatch) {
        return {
            kind: "in_parens" as const,
            operatorStart: invalidParenMatch.index,
        };
    }

    const validInMatch = /(?:NOT\s+IN|IN)\s+$/i.exec(beforeToken);
    if (validInMatch) {
        return {
            kind: "in" as const,
            operatorStart: validInMatch.index,
        };
    }

    return {
        kind: "other" as const,
        operatorStart: -1,
    };
}

function findClauseStart(sql: string, operatorStart: number): number {
    let depth = 0;

    for (let idx = operatorStart - 1; idx >= 0; idx -= 1) {
        const char = sql[idx];

        if (char === ")") {
            depth += 1;
            continue;
        }

        if (char === "(") {
            if (depth === 0) return idx + 1;
            depth -= 1;
            continue;
        }

        if (depth > 0) continue;
        if (char === "," || char === ";") return idx + 1;

        const before = sql.slice(0, idx + 1);
        const boundaryMatch = /\b(?:WHERE|AND|OR)\s*$/i.exec(before);
        if (boundaryMatch) {
            return boundaryMatch.index + boundaryMatch[0].length;
        }
    }

    return 0;
}

function findClauseEnd(sql: string, tokenEnd: number): number {
    let depth = 0;

    for (let idx = tokenEnd; idx < sql.length; idx += 1) {
        const char = sql[idx];

        if (char === "(") {
            depth += 1;
            continue;
        }

        if (char === ")") {
            if (depth === 0) return idx;
            depth -= 1;
            continue;
        }

        if (depth > 0) continue;
        if (char === "," || char === ";") return idx;

        const after = sql.slice(idx);
        if (
            /^\s+(?:AND|OR|GROUP\s+BY|ORDER\s+BY|HAVING|UNION|EXCEPT|INTERSECT|FETCH|LIMIT)\b/i.test(
                after
            )
        ) {
            return idx;
        }
    }

    return sql.length;
}

function neutralizeOptionalMultiSelectClauses(sql: string, param: QueryParamDef): string {
    const key = param.key.trim();
    const occurrences = findParamTokenOccurrences(sql, key);
    if (occurrences.length === 0) return sql;

    let nextSql = sql;

    for (const occurrence of [...occurrences].reverse()) {
        const usage = classifySelectTokenUsage(nextSql, occurrence.start);
        if (usage.kind !== "in" || usage.operatorStart < 0) {
            throw new Error(
                `Il parametro multi "${param.label}" puo essere omesso solo in clausole IN/NOT IN semplici`
            );
        }

        const clauseStart = findClauseStart(nextSql, usage.operatorStart);
        const clauseEnd = findClauseEnd(nextSql, occurrence.end);
        const leftSide = nextSql.slice(clauseStart, usage.operatorStart).trim();

        if (!leftSide) {
            throw new Error(
                `Impossibile neutralizzare in modo sicuro il parametro multi "${param.label}"`
            );
        }

        nextSql = `${nextSql.slice(0, clauseStart)}1=1${nextSql.slice(clauseEnd)}`;
    }

    return nextSql;
}

function serializeRuntimeParamValue(
    param: QueryParamDef,
    values: QueryExecutionValues
): string {
    const rawValue = values[param.key];

    if (param.type === "SELECT" && param.multiOptions) {
        const normalizedValues = normalizeMultiRuntimeValues(rawValue);

        if (normalizedValues.length === 0) {
            throw new Error(`Seleziona almeno un valore per il parametro "${param.label}"`);
        }

        return `(${normalizedValues.map(quoteSqlStringLiteral).join(",")})`;
    }

    const normalizedValue =
        typeof rawValue === "number"
            ? rawValue
            : typeof rawValue === "string"
                ? rawValue.trim()
                : "";

    if (normalizedValue === "") {
        return param.type === "NUMBER" || (param.type === "DATE" && param.dateValueType === "NUMBER")
            ? "NULL"
            : "''";
    }

    if (param.type === "NUMBER") {
        const nextNumber =
            typeof normalizedValue === "number" ? normalizedValue : Number(normalizedValue);
        if (!Number.isFinite(nextNumber)) {
            throw new Error(`Valore numerico non valido per il parametro "${param.label}"`);
        }
        return String(nextNumber);
    }

    if (param.type === "DATE") {
        const formattedDate = formatRuntimeDateValue(String(normalizedValue), param.dateFormat);
        if (param.dateValueType === "NUMBER") {
            if (!/^\d+$/.test(formattedDate)) {
                throw new Error(
                    `Il parametro "${param.label}" e numerico: usa un formato data senza separatori`
                );
            }
            // Non convertire con Number(): preserviamo il formato esatto (es. 000101).
            return formattedDate;
        }
        return quoteSqlStringLiteral(formattedDate);
    }

    return quoteSqlStringLiteral(String(normalizedValue));
}

/**
 * Rimuove dal SQL i placeholder legati a un parametro:
 * - formato `{{key}}`
 * - formato `:key`
 * Esegue anche una pulizia minima di righe vuote residue.
 * @param sql
 * @param paramKey
 * @returns
 */
export function removeParamTokensFromSql(sql: string, paramKey: string): string {
    const key = paramKey.trim();
    if (!key) return sql;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const reMustache = new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`, "g");
    const reColon = new RegExp(`:${escaped}\\b`, "g");

    return sql
        .replace(reMustache, "")
        .replace(reColon, "")
        .replace(/^\s*(AND|WHERE)\s*$/gim, "")
        .replace(/\n{3,}/g, "\n\n");
}

/**
 * Appende uno snippet SQL in coda preservando spacing minimo.
 * @param sql
 * @param snippet
 * @returns
 */
export function appendSnippetToSql(sql: string, snippet: string): string {
    const normalizedSql = sql.replace(/\s+$/, "");
    const normalizedSnippet = snippet.replace(/^\s+/, "");
    const spacer = normalizedSql.length > 0 ? "\n" : "";
    return `${normalizedSql}${spacer}${normalizedSnippet}`;
}

/**
 * Costruisce snippet condizione per un parametro runtime.
 * Attualmente usa il placeholder neutro `{{key}}`.
 * @param _sql
 * @param param
 * @param _allParams
 * @returns
 */
export function buildConditionSnippetForParam(
    _sql: string,
    param: QueryParamDef,
    _allParams: QueryParamDef[] = []
): string {
    const key = param.key.trim();
    if (!key) return "";
    if (param.type === "SELECT" && param.multiOptions) return `IN {{${key}}}`;
    return `{{${key}}}`;
}

/**
 * Restituisce solo i parametri realmente referenziati nel SQL.
 * Supporta sia `{{key}}` sia `:key`.
 * @param sql
 * @param params
 * @returns
 */
export function filterParamsUsedInSql(sql: string, params: QueryParamDef[]): QueryParamDef[] {
    const normalizedSql = String(sql ?? "");

    return params.filter((param) => {
        const key = param.key.trim();
        if (!key) return false;

        const escaped = escapeRegex(key);
        const hasMustacheToken = new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`).test(normalizedSql);
        const hasColonToken = new RegExp(`:${escaped}\\b`).test(normalizedSql);

        return hasMustacheToken || hasColonToken;
    });
}

/**
 * Valida l'uso dei parametri SELECT nel SQL per distinguere
 * select singolo e multi-select.
 * @param sql
 * @param params
 * @returns
 */
export function validateSelectParamUsageInSql(
    sql: string,
    params: QueryParamDef[]
): string | null {
    const normalizedSql = String(sql ?? "");

    for (const param of params) {
        if (param.type !== "SELECT") continue;

        const key = param.key.trim();
        if (!key) continue;

        const label = param.label.trim() || key;
        const occurrences = findParamTokenOccurrences(normalizedSql, key);

        for (const occurrence of occurrences) {
            const usage = classifySelectTokenUsage(normalizedSql, occurrence.start);

            if (param.multiOptions) {
                if (usage.kind === "in_parens") {
                    return `Il parametro "${label}" con multi selezione attiva non supporta la forma IN (${occurrence.raw})`;
                }

                if (usage.kind !== "in") {
                    return `Il parametro "${label}" con multi selezione attiva deve essere usato solo con IN o NOT IN`;
                }
                continue;
            }

            if (usage.kind === "in" || usage.kind === "in_parens") {
                return `Il parametro "${label}" a selezione singola non puo essere usato in IN o NOT IN`;
            }
        }
    }

    return null;
}

/**
 * Risolve i placeholder runtime del SQL con valori gia confermati dal dialog.
 * Supporta sia `{{key}}` sia `:key`.
 * @param sql
 * @param params
 * @param values
 * @returns
 */
export function resolveSqlRuntimeParams(
    sql: string,
    params: QueryParamDef[],
    values: QueryExecutionValues
): string {
    let nextSql = String(sql ?? "");
    const skippedMultiParamKeys = new Set<string>();

    for (const param of params) {
        if (param.type !== "SELECT" || !param.multiOptions) continue;

        const key = param.key.trim();
        const normalizedValues = normalizeMultiRuntimeValues(values[param.key]);
        if (normalizedValues.length > 0) continue;
        if (param.required) {
            throw new Error(`Seleziona almeno un valore per il parametro "${param.label}"`);
        }

        nextSql = neutralizeOptionalMultiSelectClauses(nextSql, param);
        if (findParamTokenOccurrences(nextSql, key).length > 0) {
            throw new Error(
                `Impossibile neutralizzare in modo sicuro il parametro multi "${param.label}"`
            );
        }
        skippedMultiParamKeys.add(key);
    }

    const replacements = params
        .filter((param) => !skippedMultiParamKeys.has(param.key.trim()))
        .map((param, index) => {
        const key = param.key.trim();
        const escaped = escapeRegex(key);
        return {
            label: param.label.trim() || key,
            mustacheRegex: new RegExp(`\\{\\{\\s*${escaped}\\s*\\}\\}`, "g"),
            colonRegex: new RegExp(`:${escaped}\\b`, "g"),
            sentinel: `\u0000QUERY_AS400_PARAM_${index}\u0000`,
            serializedValue: serializeRuntimeParamValue(param, values),
        };
        });

    for (const replacement of replacements) {
        nextSql = nextSql
            .replace(replacement.mustacheRegex, replacement.sentinel)
            .replace(replacement.colonRegex, replacement.sentinel);
    }

    const unresolved = replacements
        .filter((replacement) => {
            replacement.mustacheRegex.lastIndex = 0;
            replacement.colonRegex.lastIndex = 0;
            return (
                replacement.mustacheRegex.test(nextSql) ||
                replacement.colonRegex.test(nextSql)
            );
        })
        .map((replacement) => replacement.label);

    if (unresolved.length > 0) {
        throw new Error(`Parametri runtime non risolti: ${unresolved.join(", ")}`);
    }

    for (const replacement of replacements) {
        nextSql = nextSql.replace(
            new RegExp(escapeRegex(replacement.sentinel), "g"),
            replacement.serializedValue
        );
    }

    return nextSql;
}
