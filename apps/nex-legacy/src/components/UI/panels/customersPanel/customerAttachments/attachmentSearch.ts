/**
 * Contratto di ricerca degli allegati, condiviso dalle viste lista/griglia e dal ContextMenu.
 * Converte i filtri UI in query string compatibile con Drive; la validazione qui aiuta
 * la UX, mentre la validazione definitiva rimane sul server.
 */

import type { AttachmentCategory } from "./api";
import type { CustomerAttachmentFileKind } from "./attachmentFileVisual";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Sort, formato e filtri applicabili alla ricerca documentale.

/**
 * Campi di ordinamento ammessi: mapping coerente con il contratto Drive.
 */
export type AttachmentSortBy = "date" | "name" | "size" | "category" | "type";
export type AttachmentSortDirection = "asc" | "desc";
/**
 * Stato dei filtri UI: le dimensioni sono espresse in MB e le date in YYYY-MM-DD locali.
 */
export type AttachmentFilters = {
    category: AttachmentCategory | "";
    fileType: CustomerAttachmentFileKind | "";
    dateFrom: string;
    dateTo: string;
    minMB: string;
    maxMB: string;
    sortBy: AttachmentSortBy;
    sortDirection: AttachmentSortDirection;
};



// ——————————————————————————————————————————————————————————
// DEFAULT CONFIGURATION
// ——————————————————————————————————————————————————————————
// Condizioni iniziali: nessun filtro, data più recente prima.

/**
 * Baseline ripristinabile tramite il pulsante Azzera del ContextMenu.
 */
export const defaultAttachmentFilters: AttachmentFilters = {
    category: "", fileType: "", dateFrom: "", dateTo: "", minMB: "", maxMB: "",
    sortBy: "date", sortDirection: "desc",
};



// ——————————————————————————————————————————————————————————
// PURE UTILITY FUNCTIONS
// ——————————————————————————————————————————————————————————
// Queste funzioni non producono side effect né richieste di rete.

/**
 * Conta le opzioni effettivamente applicate, includendo un ordinamento non predefinito.
 */
export function activeFilterCount(filters: AttachmentFilters): number {
    return [filters.category, filters.fileType, filters.dateFrom, filters.dateTo,
    filters.minMB, filters.maxMB].filter(Boolean).length +
        (filters.sortBy !== "date" || filters.sortDirection !== "desc" ? 1 : 0);
}

/**
 * Traduce l’inizio di un giorno locale in ISO UTC; la fine è esclusiva (giorno seguente).
 * Questo evita di ignorare gli allegati inseriti nell’ultimo giorno selezionato.
 */
function localDayBoundary(value: string, nextDay = false): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Intervallo date non valido");
    const [year, month, day] = value.split("-").map(Number);
    const local = new Date(year, month - 1, day);
    if (local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day) throw new Error("Intervallo date non valido");
    if (nextDay) local.setDate(local.getDate() + 1);
    return local.toISOString();
}

/**
 * Converte i MB inseriti nell’interfaccia in byte, unità usata da MongoDB.
 */
function mbToBytes(value: string): string {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || number > 953674) throw new Error("Dimensione file non valida");
    return String(Math.round(number * 1024 * 1024));
}



// ——————————————————————————————————————————————————————————
// VALIDATION & SERIALIZATION
// ——————————————————————————————————————————————————————————
// Validazione del draft prima dell’applicazione; il server la ripete indipendentemente.

/**
 * Restituisce il messaggio di errore oppure null; non modifica lo stato del form.
 */
export function validateAttachmentFilters(filters: AttachmentFilters): string | null {
    try {
        if (filters.dateFrom) localDayBoundary(filters.dateFrom);
        if (filters.dateTo) localDayBoundary(filters.dateTo);
    } catch { return "Intervallo date non valido."; }
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) return "La data iniziale deve precedere quella finale.";
    for (const entry of [filters.minMB, filters.maxMB]) {
        if (entry && (!/^\d+(?:\.\d{1,2})?$/.test(entry) || Number(entry) > 953674)) return "Inserisci dimensioni valide in MB (massimo due decimali).";
    }
    if (filters.minMB && filters.maxMB && Number(filters.minMB) > Number(filters.maxMB)) return "La dimensione minima supera quella massima.";
    return null;
}

/** Contratto additivo dell'endpoint Drive: senza filtri, la paginazione e invariata. */
/**
 * Costruisce parametri GET opzionali per la paginazione, ricerca e ordinamento.
 * Non aggiunge customerId o status: sono vincoli imposti dalla route autenticata.
 */
export function buildAttachmentSearchParams(page: number, limit: number, name: string, filters: AttachmentFilters): URLSearchParams {
    const error = validateAttachmentFilters(filters);
    if (error) throw new Error(error);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (name.trim()) params.set("name", name.trim().slice(0, 100));
    if (filters.category) params.set("category", filters.category);
    if (filters.fileType) params.set("fileType", filters.fileType);
    if (filters.dateFrom) params.set("dateFrom", localDayBoundary(filters.dateFrom));
    if (filters.dateTo) params.set("dateTo", localDayBoundary(filters.dateTo, true));
    if (filters.minMB) params.set("minSize", mbToBytes(filters.minMB));
    if (filters.maxMB) params.set("maxSize", mbToBytes(filters.maxMB));
    if (filters.sortBy !== "date") params.set("sortBy", filters.sortBy);
    if (filters.sortDirection !== "desc") params.set("sortDirection", filters.sortDirection);
    return params;
}
