/**
 * assicura che l'offset sia numerico
 * @param value 
 * @returns 
 */
export function normalizeOffset(value?: number): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return 0;
    return Math.max(0, Math.floor(parsed));
}

