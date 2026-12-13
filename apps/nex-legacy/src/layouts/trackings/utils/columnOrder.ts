import type { TrackingsTableColumn } from "../types";

/**
 * L'ordine della tabella Tracking e' specifico del pannello, non di tutte le
 * griglie che condividono il catalogo colonne di Configurators.
 * Conserviamo l'ordine relativo delle altre colonne, anche se la risposta
 * da MongoDB non ha una posizione esplicita.
 */
const TRACKINGS_PRIORITY_KEYS = [
    "__TRACKINGS_OPTIONS__",
    "ANNO",
    "NUM_FB",
    "DATA_ORDINE_FB",
] as const;

function normalizeColumnIdentifier(value: unknown): string {
    return typeof value === "string"
        ? value.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")
        : "";
}

function priorityForColumn(column: TrackingsTableColumn): number {
    const key = normalizeColumnIdentifier(column.key);
    const label = normalizeColumnIdentifier(column.label);
    const aliases = [key, label];

    if (aliases.some((name) => name === "TRACKINGS_OPTIONS" || name === "OPZIONI")) return 0;
    if (aliases.includes("ANNO")) return 1;
    if (aliases.some((name) => name === "NUM_FB" || name === "NUMERO_FB")) return 2;
    if (aliases.includes("DATA_ORDINE_FB")) return 3;
    return TRACKINGS_PRIORITY_KEYS.length;
}

/** Reordina senza mutare l'array ricevuto e senza perdere le altre colonne. */
export function orderTrackingsColumns(columns: TrackingsTableColumn[]): TrackingsTableColumn[] {
    return columns
        .map((column, index) => ({ column, index, priority: priorityForColumn(column) }))
        .sort((left, right) => left.priority - right.priority || left.index - right.index)
        .map(({ column }) => column);
}
