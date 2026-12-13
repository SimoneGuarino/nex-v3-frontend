/**
 * Funzioni di supporto per calcolare e normalizzare le performance delle quotazioni.
 *
 * Questo modulo centralizza le formule utilizzate dalla UI, protegge i calcoli
 * da valori non validi o divisioni per zero e identifica i periodi che contengono
 * attività reale.
 *
 * Il grafico può così conservare l’intera sequenza temporale, mentre i dettagli
 * possono escludere i periodi vuoti e mostrare soltanto informazioni utili.
 */
import type { SummaryDrilldownSeriesItem, SummaryFunnel, SummarySeriesItem, SummaryValues } from "../types/analytics";

export type AnalyticsPerformance = {
    createdQuotes: number;
    pendingQuotes: number;
    closedQuotes: number;
    okQuotes: number;
    koQuotes: number;
    cancelledQuotes: number;
    winRate: number;
    closeRate: number;
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
};

/** Stati ancora operativi, separati dagli esiti finali gia riepilogati nella Performance. */
export const ANALYTICS_PIPELINE_STATUS_KEYS = ["VALIDAZIONE", "APERTA", "DA_CHIUDERE"] as const;

/** Chiave ammessa nel riepilogo della pipeline corrente. */
export type AnalyticsPipelineStatusKey = (typeof ANALYTICS_PIPELINE_STATUS_KEYS)[number];

/** Singolo stato della pipeline con valore e incidenza sul solo lavoro ancora aperto. */
export type AnalyticsPipelineItem = {
    key: AnalyticsPipelineStatusKey;
    value: number;
    percentage: number;
};

/**
 * Costruisce la pipeline usando esclusivamente gli stati ancora lavorabili.
 * In questo modo OK, KO e annullate non vengono ripetuti rispetto alla Performance complessiva.
 */
export function buildAnalyticsPipeline(statuses: SummaryFunnel["statuses"]): {
    total: number;
    items: AnalyticsPipelineItem[];
} {
    const values = ANALYTICS_PIPELINE_STATUS_KEYS.map((key) => ({
        key,
        value: safeNumber(statuses[key]),
    }));
    const total = values.reduce((sum, item) => sum + item.value, 0);

    return {
        total,
        items: values.map((item) => ({
            ...item,
            percentage: safePercentage(item.value, total),
        })),
    };
}

/** Sostituisce valori negativi o non numerici con zero prima di mostrarli. */
function safeNumber(value: number): number {
    return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Evita divisioni per zero e restituisce una percentuale sempre valida. */
function safePercentage(numerator: number, denominator: number): number {
    return denominator > 0 ? (numerator / denominator) * 100 : 0;
}

/**
 * Costruisce la performance mostrata nella UI partendo dai conteggi elementari.
 * I tassi vengono ricalcolati qui per rendere esplicita e testabile la formula
 * usata dall'interfaccia, anche quando il payload contiene valori non validi.
 */
export function buildAnalyticsPerformance(
    funnel: SummaryFunnel,
    values: SummaryValues,
): AnalyticsPerformance {
    const createdQuotes = safeNumber(funnel.createdQuotes);
    const closedQuotes = safeNumber(funnel.closedQuotes);
    const okQuotes = safeNumber(funnel.okQuotes);
    const koQuotes = safeNumber(funnel.koQuotes);

    return {
        createdQuotes,
        pendingQuotes: safeNumber(funnel.pendingQuotes),
        closedQuotes,
        okQuotes,
        koQuotes,
        cancelledQuotes: safeNumber(funnel.annullate),
        winRate: safePercentage(okQuotes, okQuotes + koQuotes),
        closeRate: safePercentage(closedQuotes, createdQuotes),
        quotedValue: safeNumber(values.quotedValue),
        wonQuotedValue: safeNumber(values.wonQuotedValue),
        linkedQuotedValue: safeNumber(values.linkedQuotedValue),
    };
}

/**
 * Individua i bucket con attività reale nel dettaglio. Il grafico conserva tutti
 * i giorni per non alterare la linea temporale, mentre le liste possono evitare
 * di mostrare righe completamente vuote.
 */
export function hasSummarySeriesActivity(item: SummarySeriesItem): boolean {
    return item.createdQuotes > 0
        || item.okQuotes > 0
        || item.koQuotes > 0
        || item.annullate > 0
        || item.pendingQuotes > 0
        || item.quotedValue > 0
        || item.wonQuotedValue > 0
        || item.linkedQuotedValue > 0
        || item.linkedWonRows > 0;
}

/** Applica la stessa regola di pulizia ai punti temporali ricevuti dal drilldown. */
export function hasDrilldownSeriesActivity(item: SummaryDrilldownSeriesItem): boolean {
    return Number(item.value ?? 0) !== 0
        || Number(item.secondaryValue ?? 0) !== 0
        || Number(item.tertiaryValue ?? 0) !== 0;
}
