/**
 * Contiene presentazione e comportamento del grafico temporale condiviso dalle Analytics Quotazioni.
 * Isola Recharts dai componenti UI generici e riusa il modello tooltip normalizzato.
 */
import { useMemo } from "react";
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type { AnalyticsGranularity, SummarySeriesItem } from "../../types/analytics";
import {
    formatAnalyticsBucketLabel,
    formatAnalyticsCurrency,
    formatAnalyticsInteger,
} from "../../utils/analytics";
import {
    buildAnalyticsChartTooltipModel,
    type AnalyticsChartTooltipModel,
    type AnalyticsTooltipContentProps,
} from "../../utils/analyticsChartTooltip";
import { analyticsChartColors } from "../../utils/analyticsColorSystem";

type AnalyticsTrendChartProps = {
    granularity: AnalyticsGranularity;
    mode: "volume" | "value";
    series: SummarySeriesItem[];
    height?: number;
};

type TrendRow = {
    bucket: string;
    label: string;
    createdQuotes: number;
    pendingQuotes: number;
    okQuotes: number;
    koQuotes: number;
    quotedValue: number;
    wonQuotedValue: number;
    linkedQuotedValue: number;
};

type TrendSeriesConfig = {
    dataKey: keyof Pick<
        TrendRow,
        "createdQuotes" | "pendingQuotes" | "okQuotes" | "koQuotes" | "quotedValue" | "wonQuotedValue" | "linkedQuotedValue"
    >;
    label: string;
    color: string;
    kind: "line" | "bar";
    strokeWidth?: number;
};

// Le configurazioni statiche mostrano volumi, lavoro pendente ed entrambi gli esiti commerciali senza essere ricreate durante il render.
const volumeTrendSeries: TrendSeriesConfig[] = [
    { dataKey: "createdQuotes", label: "Create", color: analyticsChartColors.info, kind: "line" },
    { dataKey: "pendingQuotes", label: "Pendenti", color: analyticsChartColors.warning, kind: "line" },
    { dataKey: "okQuotes", label: "OK", color: analyticsChartColors.success, kind: "line", strokeWidth: 3 },
    { dataKey: "koQuotes", label: "KO", color: analyticsChartColors.danger, kind: "line" },
];

// La palette economica resta separata da quella dei volumi ma condivide la stessa struttura stabile.
const valueTrendSeries: TrendSeriesConfig[] = [
    { dataKey: "quotedValue", label: "Valore quotato", color: analyticsChartColors.info, kind: "bar" },
    { dataKey: "wonQuotedValue", label: "Valore vinto", color: analyticsChartColors.success, kind: "line", strokeWidth: 3 },
    { dataKey: "linkedQuotedValue", label: "Valore collegato", color: analyticsChartColors.economic, kind: "line" },
];

/** Abbrevia i valori degli assi in modo uniforme per grafici principali e drilldown. */
export function formatAnalyticsAxisValue(value: number) {
    const numeric = Number(value ?? 0);
    if (Math.abs(numeric) >= 1_000_000) {
        return `${(numeric / 1_000_000).toFixed(1)}M`;
    }

    if (Math.abs(numeric) >= 1_000) {
        return `${(numeric / 1_000).toFixed(1)}k`;
    }

    return String(Math.round(numeric));
}

/** Disegna il contenuto visuale comune a tutti i tooltip dei grafici Analytics. */
export function AnalyticsChartTooltip({ title, subtitle, rows }: AnalyticsChartTooltipModel) {
    if (!rows.length) return null;

    return (
        <div className="min-w-[180px] rounded-[18px] border nex-op-border nex-op-analytics-tooltip px-3 py-2 text-[11px] leading-[1.15] nex-op-secondary shadow-2xl backdrop-blur-sm nex-op-analytics-tooltip-shadow">
            <div className="border-b nex-op-border pb-1">
                <p className="font-semibold nex-op-text">{title}</p>
                {subtitle && <p className="mt-0.5 text-[10px] nex-op-muted">{subtitle}</p>}
            </div>
            <div className="mt-1.5 space-y-1">
                {rows.map((row) => (
                    <div key={row.key} className="flex items-center gap-2">
                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color || analyticsChartColors.neutral }}
                        />
                        <span className="min-w-0 flex-1 truncate nex-op-secondary">{row.label}</span>
                        <span className="shrink-0 font-semibold nex-op-text">{row.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Mostra in legenda colore e spessore delle serie con lo stesso tratto continuo usato nel grafico. */
function AnalyticsTrendLegend({ items }: { items: TrendSeriesConfig[] }) {
    return (
        <div className="flex flex-wrap items-center gap-3 text-[10px] nex-op-muted">
            {items.map((item) => (
                <span key={item.dataKey} className="inline-flex items-center gap-1.5">
                    {item.kind === "bar" ? (
                        <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: item.color }} />
                    ) : (
                        <svg width="16" height="6" viewBox="0 0 16 6" aria-hidden="true">
                            <line x1="0" y1="3" x2="16" y2="3" stroke={item.color} strokeWidth={item.strokeWidth ?? 2} />
                        </svg>
                    )}
                    {item.label}
                </span>
            ))}
        </div>
    );
}

/** Normalizza una volta i bucket e disegna volumi o valori con configurazioni statiche. */
export function AnalyticsTrendChart({
    granularity,
    mode,
    series,
    height = 280,
}: AnalyticsTrendChartProps) {
    // La normalizzazione viene ripetuta soltanto quando cambiano serie o granularità.
    const data = useMemo<TrendRow[]>(() => series.map((item) => ({
        bucket: item.bucket,
        label: formatAnalyticsBucketLabel(item.bucket, granularity),
        createdQuotes: item.createdQuotes,
        pendingQuotes: item.pendingQuotes,
        okQuotes: item.okQuotes,
        koQuotes: item.koQuotes,
        quotedValue: item.quotedValue,
        wonQuotedValue: item.wonQuotedValue,
        linkedQuotedValue: item.linkedQuotedValue,
    })), [granularity, series]);
    const trendSeries = mode === "volume" ? volumeTrendSeries : valueTrendSeries;

    /** Applica al valore del tooltip il formato coerente con volumi o importi economici. */
    const tooltipFormatter = (value: unknown, name: string) => {
        const numeric = Number(value ?? 0);
        return mode === "value"
            ? [formatAnalyticsCurrency(numeric), name] as [string, string]
            : [formatAnalyticsInteger(numeric), name] as [string, string];
    };

    /** Converte il payload Recharts nel tooltip condiviso mantenendo la modalità corrente. */
    const renderTooltip = (props: AnalyticsTooltipContentProps<TrendRow>) => {
        const model = buildAnalyticsChartTooltipModel(props, (entry) => {
            const [value, label] = tooltipFormatter(entry.value, String(entry.name ?? ""));
            return { label, value };
        });
        return model ? <AnalyticsChartTooltip {...model} /> : null;
    };

    return (
        <div className="flex min-w-0 w-full flex-col gap-3">
            <div style={{ height }} className="w-full nex-op-analytics-chart" role="img" aria-label={mode === "volume" ? "Andamento della composizione delle quotazioni create" : "Confronto dei valori economici delle quotazioni"}>
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 5" strokeOpacity={0.12} vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={formatAnalyticsAxisValue} tickLine={false} axisLine={false} />
                        <Tooltip content={renderTooltip} isAnimationActive={false} />
                        {trendSeries.map((item) => (
                            item.kind === "bar" ? (
                                <Bar key={item.dataKey} dataKey={item.dataKey} name={item.label} fill={item.color} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                            ) : (
                                <Line key={item.dataKey} type="monotone" dataKey={item.dataKey} name={item.label} stroke={item.color} strokeWidth={item.strokeWidth ?? 2} dot={false} isAnimationActive={false} />
                            )
                        ))}
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <AnalyticsTrendLegend items={trendSeries} />
        </div>
    );
}
