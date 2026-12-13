/** Strict narrowing for interview selections. Do not coerce invalid payload values. */
export function isStringArray(value: unknown): value is string[] {
    if (!Array.isArray(value)) return false;
    for (const item of value) {
        if (typeof item !== "string") return false;
    }
    return true;
}
