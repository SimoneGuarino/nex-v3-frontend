/**
 * Raccoglie le funzioni condivise per preparare e confrontare serie temporali.
 *
 * Normalizza le date ricevute dal backend, completa i giorni senza movimenti
 * con valore zero e allinea periodi correnti e precedenti per giorno o mese.
 * In questo modo Fatturati e scheda utente applicano le stesse regole,
 * evitando duplicazioni e confronti errati quando una serie contiene periodi mancanti.
 */

import { addDays, format, parseISO } from "date-fns";

/** Rappresenta un singolo valore economico associato a un giorno o a un mese. */
export interface SeriesPoint {
    x: string;
    y: number;
}

/** Identifica una serie prima che i suoi punti vengano riuniti nello stesso grafico. */
export interface InputSeries {
    label: string;
    points: SeriesPoint[];
}

/** Conserva la data originale di ogni serie, necessaria per mostrare tooltip comprensibili. */
export interface MergedSeriesMeta {
    [seriesKey: string]: { x: string };
}

/** Descrive una riga pronta per Recharts, con posizione comune e valori delle singole serie. */
export interface MergedSeriesRow {
    ts: number;
    __meta: MergedSeriesMeta;
    [seriesKey: string]: number | MergedSeriesMeta;
}

/** Trasforma un'etichetta leggibile in una chiave stabile utilizzabile dentro una riga dati. */
export const safeTimeSeriesKey = (value: string): string =>
    value.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");

/** Converte i formati IBM i e ISO supportati nel timestamp UTC usato per ordinare i punti. */
export function parseXToTs(value: string): number {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split("-").map(Number);
        return Date.UTC(year, month - 1, day);
    }

    if (/^\d{8}$/.test(value)) {
        const year = Number(value.slice(0, 4));
        const month = Number(value.slice(4, 6));
        const day = Number(value.slice(6, 8));
        return Date.UTC(year, month - 1, day);
    }

    if (/^\d{6}$/.test(value)) {
        const year = Number(value.slice(0, 4));
        const month = Number(value.slice(4, 6));
        return Date.UTC(year, month - 1, 1);
    }

    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
}

/** Restituisce una Date a partire dagli stessi formati accettati dal grafico Fatturati. */
export function parseXToDate(value: string): Date {
    return new Date(parseXToTs(value));
}

/** Normalizza una data nella chiave giornaliera AAAAMMGG usata per riconoscere i punti reali. */
export function normalizeDayKey(value: string): string | null {
    const date = parseXToDate(value);
    const timestamp = date.getTime();
    if (!Number.isFinite(timestamp)) return null;
    return format(date, "yyyyMMdd");
}

/** Estrae il mese numerico per sovrapporre lo stesso mese di due anni differenti. */
export function monthIndexFromX(value: string): number {
    if (/^\d{6}$/.test(value)) return Number(value.slice(4, 6));
    if (/^\d{8}$/.test(value)) return Number(value.slice(4, 6));
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return Number(value.slice(5, 7));

    const date = new Date(value);
    const month = date.getUTCMonth();
    return Number.isNaN(month) ? 1 : month + 1;
}

/** Estrae anno e mese senza imporre al chiamante il formato ricevuto dal backend. */
export function extractYearMonthFromX(value: string): { year: number; month: number } {
    if (/^\d{6}$/.test(value) || /^\d{8}$/.test(value)) {
        return { year: Number(value.slice(0, 4)), month: Number(value.slice(4, 6)) };
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return { year: Number(value.slice(0, 4)), month: Number(value.slice(5, 7)) };
    }

    const date = parseXToDate(value);
    return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

/** Legge una data ISO opzionale e restituisce null quando il valore non è utilizzabile. */
export function parseIsoSafe(value?: string): Date | null {
    if (!value) return null;

    try {
        const date = parseISO(value);
        return Number.isNaN(date.getTime()) ? null : date;
    } catch {
        return null;
    }
}

/**
 * Completa tutti i giorni compresi nell'intervallo e assegna zero ai giorni senza movimenti.
 * Questa densificazione impedisce che due serie sparse vengano confrontate usando indici sfalsati.
 */
export function buildDenseDailyPoints(points: SeriesPoint[], start: Date, end: Date): SeriesPoint[] {
    const valuesByDay = new Map<string, number>();

    for (const point of points) {
        const dayKey = format(parseXToDate(point.x), "yyyyMMdd");
        valuesByDay.set(dayKey, (valuesByDay.get(dayKey) ?? 0) + point.y);
    }

    const densePoints: SeriesPoint[] = [];
    let currentDay = new Date(start.getTime());
    const normalizedEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    while (currentDay.getTime() <= normalizedEnd.getTime()) {
        const dayKey = format(currentDay, "yyyyMMdd");
        densePoints.push({ x: dayKey, y: valuesByDay.get(dayKey) ?? 0 });
        currentDay = addDays(currentDay, 1);
    }

    return densePoints;
}

/**
 * Riunisce più serie sulla stessa coordinata temporale.
 * Il confronto mensile usa il numero del mese; quello giornaliero già densificato usa la posizione nel periodo.
 */
export function mergeSeries(
    series: InputSeries[],
    granularity: "day" | "week" | "month",
    overlapMonthYearOverYear: boolean,
    overlapDayCurrentPrevious: boolean,
): { rows: MergedSeriesRow[]; keys: string[] } {
    const rowsByTimestamp = new Map<number, MergedSeriesRow>();
    const keys: string[] = [];
    const comparisonStartTimestamp = Date.UTC(2000, 0, 1);

    for (const currentSeries of series) {
        const seriesKey = safeTimeSeriesKey(currentSeries.label);
        if (!keys.includes(seriesKey)) keys.push(seriesKey);
        // Il fallback conserva la tolleranza del grafico storico verso payload JavaScript privi dell'array points.
        const points = currentSeries.points ?? [];

        for (let pointIndex = 0; pointIndex < points.length; pointIndex += 1) {
            const point = points[pointIndex];
            let timestamp: number;

            if (overlapMonthYearOverYear && granularity === "month") {
                const month = monthIndexFromX(point.x);
                timestamp = Date.UTC(2000, month - 1, 1);
            } else if (overlapDayCurrentPrevious && granularity === "day") {
                timestamp = comparisonStartTimestamp + pointIndex * 86400000;
            } else {
                timestamp = parseXToTs(point.x);
            }

            if (!rowsByTimestamp.has(timestamp)) {
                rowsByTimestamp.set(timestamp, { ts: timestamp, __meta: {} });
            }

            const row = rowsByTimestamp.get(timestamp)!;
            row[seriesKey] = point.y;
            row.__meta[seriesKey] = { x: point.x };
        }
    }

    const rows = Array.from(rowsByTimestamp.values()).sort((first, second) => first.ts - second.ts);
    return { rows, keys };
}

/** Parametri necessari per confrontare le serie compatte corrente e precedente. */
export interface CurrentPreviousComparisonOptions {
    current: SeriesPoint[];
    previous: SeriesPoint[];
    granularity: "day" | "month";
    currentFrom?: string;
    currentTo?: string;
    previousFrom?: string;
    previousTo?: string;
}

/**
 * Prepara il confronto usato dalla scheda utente applicando le stesse regole del grafico Fatturati.
 * Gli intervalli completi sono richiesti solo per il confronto giornaliero, perché i mesi si allineano per numero.
 */
export function buildCurrentPreviousComparisonRows({
    current,
    previous,
    granularity,
    currentFrom,
    currentTo,
    previousFrom,
    previousTo,
}: CurrentPreviousComparisonOptions): MergedSeriesRow[] {
    // Se entrambe le sorgenti sono vuote, il chiamante può mostrare il proprio stato "nessun dato" invece di una linea piatta artificiale.
    if (current.length === 0 && previous.length === 0) return [];

    const currentStart = parseIsoSafe(currentFrom);
    const currentEnd = parseIsoSafe(currentTo);
    const previousStart = parseIsoSafe(previousFrom);
    const previousEnd = parseIsoSafe(previousTo);

    const preparedCurrent = granularity === "day" && currentStart && currentEnd
        ? buildDenseDailyPoints(current, currentStart, currentEnd)
        : current;
    const preparedPrevious = granularity === "day" && previousStart && previousEnd
        ? buildDenseDailyPoints(previous, previousStart, previousEnd)
        : previous;

    return mergeSeries(
        [
            { label: "current", points: preparedCurrent },
            { label: "previous", points: preparedPrevious },
        ],
        granularity,
        granularity === "month",
        granularity === "day",
    ).rows;
}
