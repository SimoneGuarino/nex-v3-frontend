import { formatISODateWithoutTimezone } from "utils/date/getDate";

type UnknownRecord = Record<string, unknown>;

interface RowWithShipmentExtras extends UnknownRecord {
    _id?: unknown;
    orderNumber?: unknown;
    commercial?: {
        codice?: unknown;
        descrizione?: unknown;
    } | null;
    // internalOrder contiene le Date AS400 da normalizzare come le altre celle testuali.
    internalOrder?: {
        // dataOrdine può arrivare come stringa ISO o Date nei test locali.
        dataOrdine?: unknown;
        // dataBolla può essere assente quando l'ordine non possiede una bolla.
        dataBolla?: unknown;
        // dataFattura può essere assente quando l'ordine non possiede una fattura.
        dataFattura?: unknown;
    } | null;
    componentRowIds?: unknown;
    warnings?: unknown;
}

export interface ShipmentRowExtras {
    commercialCode: string;
    commercialName: string;
    componentRowsCount: number;
    warningsText: string;
    competenceMonthLabel: string;
    // dataOrdineLabel usa lo stesso rendering testuale compatto del mese di competenza.
    dataOrdineLabel: string;
    // dataBollaLabel evita il renderer custom che ingrandiva il font della cella.
    dataBollaLabel: string;
    // dataFatturaLabel mantiene font e allineamento coerenti con le altre colonne.
    dataFatturaLabel: string;
}

export type ShipmentRowWithExtras<T extends UnknownRecord> = T & ShipmentRowExtras;

/**
 * sanifica i campi per le tabelle
 * @param row 
 * @returns 
 */
export function normalizeShipmentTableRow<T extends RowWithShipmentExtras>(
    row: T
): ShipmentRowWithExtras<T> {
    const commercialCode = String(row?.commercial?.codice ?? "").trim();
    const commercialName = String(row?.commercial?.descrizione ?? "").trim();
    const componentRowsCount = Array.isArray(row?.componentRowIds) ? row.componentRowIds.length : 0;
    const warningsText = Array.isArray(row?.warnings) ? row.warnings.join(", ") : "";
    const competenceMonthLabel = formatISODateWithoutTimezone(
        typeof row?.competenceMonth === "string" ? row.competenceMonth : undefined,
        { includeTime: false, includeDay: false },
    );
    // La conversione accetta sia la stringa HTTP sia una Date usata negli scenari di test.
    const normalizeDateValue = (value: unknown): string | undefined => value instanceof Date
        // toISOString produce il formato già gestito dal formatter condiviso.
        ? value.toISOString()
        // Le sole stringhe non vuote vengono inoltrate al formatter.
        : typeof value === "string" && value.trim() !== "" ? value : undefined;
    // Data ordine viene presentata come giorno/mese/anno senza orario.
    const dataOrdineLabel = formatISODateWithoutTimezone(normalizeDateValue(row?.internalOrder?.dataOrdine), { includeTime: false, includeDay: true });
    // Data bolla usa il segnaposto condiviso quando il valore è nullo.
    const dataBollaLabel = formatISODateWithoutTimezone(normalizeDateValue(row?.internalOrder?.dataBolla), { includeTime: false, includeDay: true });
    // Data fattura usa lo stesso formato compatto delle altre date AS400.
    const dataFatturaLabel = formatISODateWithoutTimezone(normalizeDateValue(row?.internalOrder?.dataFattura), { includeTime: false, includeDay: true });

    return {
        ...(row as UnknownRecord),
        commercialCode,
        commercialName,
        componentRowsCount,
        warningsText,
        competenceMonthLabel,
        // La label preformattata viene resa dal componente tabella standard.
        dataOrdineLabel,
        // La label preformattata eredita font e spaziatura standard.
        dataBollaLabel,
        // La label preformattata evita dimensioni diverse tra le tre date.
        dataFatturaLabel,
    } as ShipmentRowWithExtras<T>;
}

/**
 * recuper il numero ordine da una riga selezionata
 * @param row 
 * @param index 
 * @returns 
 */
export function getShipmentRowSelectionKey(
    row: { _id?: unknown; orderNumber?: unknown },
    index: number
): string {
    const id = String(row?._id ?? "").trim();
    if (id) return id;

    const orderNumber = String(row?.orderNumber ?? "").trim();
    return orderNumber ? `${orderNumber}-${index}` : String(index);
}

