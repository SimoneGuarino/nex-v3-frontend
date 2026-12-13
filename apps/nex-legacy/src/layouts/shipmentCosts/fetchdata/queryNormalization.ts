type NullableText = string | number | null | undefined;

/**
 * converte il valore passato in stringa
 * @param value 
 * @returns 
 */
export function normalizeText(value: NullableText): string {
    return String(value ?? "").trim();
}

/**
 * converte il valore passato in stringa maiuscola
 * @param value 
 * @returns 
 */
export function normalizeUpperText(value: NullableText): string {
    return normalizeText(value).toUpperCase();
}

/**
 * converte l'anno passato in più possibili types in stinga
 * @param value 
 * @returns 
 */
export function normalizeYear(value: NullableText): string | null {
    const normalized = normalizeText(value);
    return /^\d{4}$/.test(normalized) ? normalized : null;
}

/**
 * converte il mese passato in più possibili types in stinga
 * @param value 
 * @returns 
 */
export function normalizeMonth(value: NullableText): string | null {
    const normalized = normalizeText(value);
    if (!normalized) return null;

    if (/^(0[1-9]|1[0-2])$/.test(normalized)) return normalized;

    const numeric = Number.parseInt(normalized, 10);
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 12) return null;
    return String(numeric).padStart(2, "0");
}

/**
 * verifica se il mese di competenza è correttamente normalizzato,
 * ritorna il mese normalizzato o null
 * @param value 
 * @returns 
 */
export function normalizeCompetenceMonth(value: NullableText): string | null {
    const normalized = normalizeText(value);
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(normalized) ? normalized : null;
}

