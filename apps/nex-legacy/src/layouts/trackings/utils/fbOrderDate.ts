import { FormatDateString } from "utils/date/getDate";

/**
 * La sorgente AS400 TDTOR restituisce YYMMDD, talvolta come numero.
 * Mostriamo DD/MM/YYYY usando la convenzione applicativa 20YY senza alterare
 * la riga originale: il sort e la paginazione rimangono server-side.
 * Gestisce anche YYYYMMDD per eventuali sorgenti future e rifiuta date impossibili.
 */
export function formatFbOrderDate(value: unknown): string {
    if (typeof value !== "string" && typeof value !== "number") return "—";

    const raw = String(value).trim();
    if (!/^\d{1,8}$/.test(raw)) return "—";

    // Nel caso numerico gli zeri iniziali possono essere persi (es. 010203 -> 10203).
    const compact = raw.length <= 6 ? raw.padStart(6, "0") : raw;
    if (compact.length !== 6 && compact.length !== 8) return "—";

    const isShort = compact.length === 6;
    const year = isShort ? 2000 + Number(compact.slice(0, 2)) : Number(compact.slice(0, 4));
    const month = Number(compact.slice(isShort ? 2 : 4, isShort ? 4 : 6));
    const day = Number(compact.slice(isShort ? 4 : 6, isShort ? 6 : 8));

    // Date.UTC con anni a due cifre è ambiguo; qui year è sempre YYYY.
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
        return "—";
    }

    return FormatDateString({
        date: compact,
        actualFromat: isShort ? "yymmdd" : "yyyymmdd",
        desiredFormat: "dd/mm/yyyy",
    });
}
