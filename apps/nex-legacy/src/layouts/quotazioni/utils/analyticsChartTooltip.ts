/**
 * Normalizza i payload dei tooltip Recharts in un modello UI stabile e tipizzato.
 * Il modulo non formatta i valori: ogni grafico mantiene il proprio significato tramite callback.
 */

export type AnalyticsChartTooltipRow = {
    key: string;
    label: string;
    value: string;
    color?: string;
};

export type AnalyticsChartTooltipModel = {
    title: string;
    subtitle?: string;
    rows: AnalyticsChartTooltipRow[];
};

export type AnalyticsTooltipPayloadEntry<Row> = {
    color?: string;
    dataKey?: unknown;
    fill?: string;
    name?: unknown;
    payload?: Row;
    stroke?: string;
    value?: unknown;
};

export type AnalyticsTooltipContentProps<Row> = {
    active?: boolean;
    payload?: readonly AnalyticsTooltipPayloadEntry<Row>[];
};

type AnalyticsTooltipRowFormatter<Row> = (
    entry: AnalyticsTooltipPayloadEntry<Row>,
    index: number,
) => Pick<AnalyticsChartTooltipRow, "label" | "value">;

/** Restituisce titolo e righe del tooltip, ignorando payload inattivi o privi di valore. */
export function buildAnalyticsChartTooltipModel<Row extends { bucket?: string; label?: string }>(
    { active, payload }: AnalyticsTooltipContentProps<Row>,
    formatRow: AnalyticsTooltipRowFormatter<Row>,
): AnalyticsChartTooltipModel | null {
    if (!active || !Array.isArray(payload) || payload.length === 0) return null;

    const sourceRow = payload[0]?.payload;
    const rows = payload
        .filter((entry) => typeof entry.value !== "undefined")
        .map((entry, index) => {
            const formatted = formatRow(entry, index);
            return {
                key: String(entry.dataKey ?? entry.name ?? index),
                label: formatted.label,
                value: formatted.value,
                color: entry.color ?? entry.stroke ?? entry.fill,
            };
        });

    if (rows.length === 0) return null;

    return {
        title: sourceRow?.label ?? "",
        subtitle: sourceRow?.bucket && sourceRow.bucket !== sourceRow.label
            ? sourceRow.bucket
            : undefined,
        rows,
    };
}
