import { FormatDateString } from "utils/date/getDate";

/**
 * Data ISO `YYYY-MM-DD` dal backend -> `GG/MM/AAAA`, tramite la utility comune FormatDateString.
 * Ritorna "" se la data è assente o vuota ("0000-00-00"), così il chiamante sceglie il fallback ("-", "Non disponibile", ecc.).
 */
export function formatDateIt(iso?: string | null): string {
    if (!iso || iso.startsWith("0000")) return ""; // Guardia esplicita: "0000-00-00" è la data vuota di AS400 e non deve passare per il parsing.
    return FormatDateString({ date: iso, actualFromat: "yyyy-mm-dd", desiredFormat: "dd/mm/yyyy" });
}

/** Testo "dal GG/MM/AAAA al GG/MM/AAAA" usato da card e tabella; "" se manca una delle due date. */
export function formatPromoPeriod(startDate?: string | null, endDate?: string | null): string {
    if (!startDate || !endDate) return "";
    return `dal ${formatDateIt(startDate)} al ${formatDateIt(endDate)}`;
}