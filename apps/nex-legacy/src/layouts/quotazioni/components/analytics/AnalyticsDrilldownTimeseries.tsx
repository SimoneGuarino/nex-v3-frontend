/**
 * Presenta grafico, indicatori e periodi attivi dei drilldown temporali.
 * Isola Recharts e le trasformazioni delle serie dalla shell che orchestra il pannello laterale.
 */
import { FDButton } from "@nex/fd-ui";
import { useEffect, useId, useMemo, useState } from "react";
import {
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import type {
    SummaryDrilldownMeta,
    SummaryDrilldownResponse,
    SummaryDrilldownSeriesItem,
    SummaryDrilldownTarget,
    SummaryDrilldownValueFormat,
} from "../../types/analytics";
import { fillSparseDrilldownSeries, formatAnalyticsBucketLabel } from "../../utils/analytics";
import {
    buildAnalyticsChartTooltipModel,
    type AnalyticsTooltipContentProps,
} from "../../utils/analyticsChartTooltip";
import { buildAnalyticsDrilldownInsights } from "../../utils/analyticsDrilldownInsights";
import {
    analyticsChartColors,
    getAnalyticsDrilldownSeriesPresentation,
} from "../../utils/analyticsColorSystem";
import { hasDrilldownSeriesActivity } from "../../utils/analyticsPerformance";
import {
    ANALYTICS_INITIAL_VISIBLE_ITEMS,
    getNextProgressiveListCount,
} from "../../utils/analyticsProgressiveList";
import {
    AnalyticsChartTooltip,
    AnalyticsMetricCard,
    AnalyticsNotice,
    AnalyticsPill,
    analyticsFormatters,
    formatAnalyticsAxisValue,
} from "./shared";

/** Riga temporale arricchita con l'etichetta già pronta per la presentazione. */
type LabeledSeriesItem = SummaryDrilldownSeriesItem & { label: string };

// Le definizioni restano vicine alle serie per mantenere esplicito il significato di ogni grafico.
const drilldownTargetDefinitions: Partial<Record<SummaryDrilldownTarget, string>> = {
    createdQuotes: "Numero di quotazioni create nel periodo indicato, indipendentemente dal loro stato successivo.",
    closedQuotes: "Numero di quotazioni che hanno raggiunto un esito finale: OK, KO oppure annullata.",
    winRate: "Percentuale di esiti OK sul totale degli esiti commerciali, calcolata come OK diviso OK più KO.",
    closeRate: "Percentuale di quotazioni chiuse sul totale delle quotazioni create nello stesso intervallo.",
    quotedValue: "Somma del valore economico proposto nelle quotazioni considerate.",
    wonQuotedValue: "Somma del valore quotato relativo alle quotazioni concluse con esito OK.",
    linkedQuotedValue: "Valore delle quotazioni collegate a un ordine.",
};

/** Formatta un valore del drilldown secondo i metadati restituiti dal backend. */
export function formatAnalyticsDrilldownValue(
    value: unknown,
    format: SummaryDrilldownValueFormat = "text",
) {
    if (typeof value === "string") return value;
    const numeric = Number(value ?? 0);

    if (format === "currency") return analyticsFormatters.currency(numeric);
    if (format === "percent") return analyticsFormatters.percent(numeric);
    if (format === "integer") return analyticsFormatters.integer(numeric);
    return String(value ?? "");
}

/** Completa i periodi mancanti e prepara le etichette usate da grafico e lista. */
function buildSeriesRows(
    period: SummaryDrilldownResponse["period"],
    items: SummaryDrilldownSeriesItem[],
): LabeledSeriesItem[] {
    return fillSparseDrilldownSeries(period, items).map((item) => ({
        ...item,
        label: formatAnalyticsBucketLabel(item.bucket, period.granularity),
    }));
}

/** Avvicina la definizione della metrica al grafico che l'utente sta leggendo. */
function SeriesDefinition({ target, meta }: { target: SummaryDrilldownTarget; meta: SummaryDrilldownMeta }) {
    const primaryDefinition = drilldownTargetDefinitions[target]
        ?? `${meta.primaryLabel} rappresenta il valore principale registrato in ciascun periodo.`;
    const comparisonLabels = [meta.secondaryLabel, meta.tertiaryLabel].filter(Boolean).join(" e ");

    return (
        <aside className="rounded-2xl border border-sky-200/70 bg-sky-50/60 px-4 py-3 dark:border-sky-500/20 dark:bg-sky-950/15" aria-label="Definizione dei dati mostrati">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-sky-800 dark:text-sky-300">Come leggere il dato</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{primaryDefinition}</p>
            {comparisonLabels && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Il grafico include anche {comparisonLabels} come serie di confronto nello stesso periodo.
                </p>
            )}
        </aside>
    );
}

/** Mostra soltanto i periodi con dati e mantiene breve la prima apertura del pannello. */
function ActiveSeriesPeriods({
    items,
    meta,
    granularity,
}: {
    items: LabeledSeriesItem[];
    meta: SummaryDrilldownMeta;
    granularity: SummaryDrilldownResponse["period"]["granularity"];
}) {
    const activeItems = useMemo(() => items.filter(hasDrilldownSeriesActivity), [items]);
    const [visibleCount, setVisibleCount] = useState(ANALYTICS_INITIAL_VISIBLE_ITEMS);
    const periodName = granularity === "day" ? "Giorni" : granularity === "week" ? "Settimane" : "Mesi";
    const visibleItems = activeItems.slice(0, visibleCount);
    const remainingCount = Math.max(0, activeItems.length - visibleItems.length);
    const titleId = useId();

    useEffect(() => {
        // Un nuovo dataset non eredita l'espansione scelta per quello precedente.
        setVisibleCount(ANALYTICS_INITIAL_VISIBLE_ITEMS);
    }, [items]);

    if (activeItems.length === 0) return null;

    return (
        <section className="rounded-2xl border border-neutral-200/80 bg-white/85 p-4 dark:border-neutral-800 dark:bg-neutral-900/50" aria-labelledby={titleId}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h4 id={titleId} className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">{periodName} con attività</h4>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Sono esclusi i periodi in cui tutte le metriche valgono zero.</p>
                </div>
                <AnalyticsPill tone="neutral">{activeItems.length} totali</AnalyticsPill>
            </div>
            <dl className="mt-3 divide-y divide-neutral-200/80 overflow-hidden rounded-xl border border-neutral-200/80 dark:divide-neutral-800 dark:border-neutral-800">
                {visibleItems.map((item) => (
                    <div key={item.bucket} className="grid grid-cols-[minmax(90px,0.8fr)_minmax(0,1.2fr)] items-center gap-3 bg-neutral-50/70 px-3 py-2.5 dark:bg-neutral-950/45">
                        <dt className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">{item.label}</dt>
                        <dd className="flex min-w-0 flex-wrap justify-end gap-x-3 gap-y-1 text-xs">
                            <span className="font-bold text-neutral-950 dark:text-neutral-50">{meta.primaryLabel}: {formatAnalyticsDrilldownValue(item.value, meta.primaryFormat)}</span>
                            {meta.secondaryLabel && <span className="text-neutral-600 dark:text-neutral-300">{meta.secondaryLabel}: {formatAnalyticsDrilldownValue(item.secondaryValue, meta.secondaryFormat)}</span>}
                            {meta.tertiaryLabel && <span className="text-neutral-600 dark:text-neutral-300">{meta.tertiaryLabel}: {formatAnalyticsDrilldownValue(item.tertiaryValue, meta.tertiaryFormat)}</span>}
                        </dd>
                    </div>
                ))}
            </dl>
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400" aria-live="polite">Visualizzati {visibleItems.length} di {activeItems.length} periodi con attività.</p>
            <div className="mt-3 flex flex-wrap gap-2">
                {remainingCount > 0 && (
                    <FDButton size="small" radius="md" color="primary" variant="outline" onClick={() => setVisibleCount((current) => getNextProgressiveListCount(current, activeItems.length))}>
                        Mostra altri {Math.min(ANALYTICS_INITIAL_VISIBLE_ITEMS, remainingCount)}
                    </FDButton>
                )}
                {visibleCount > ANALYTICS_INITIAL_VISIBLE_ITEMS && (
                    <FDButton size="small" radius="md" color="neutral" variant="text" onClick={() => setVisibleCount(ANALYTICS_INITIAL_VISIBLE_ITEMS)}>Mostra meno</FDButton>
                )}
            </div>
        </section>
    );
}

/** Riassume la serie prima del dettaglio espandibile dei singoli periodi attivi. */
function SeriesInsights({ items, meta }: { items: LabeledSeriesItem[]; meta: SummaryDrilldownMeta }) {
    const insights = useMemo(() => buildAnalyticsDrilldownInsights(items), [items]);
    const titleId = useId();

    if (!insights.peak || !insights.latest) {
        return <AnalyticsNotice kind="empty" title="Nessuna attività nel periodo" message="Il dettaglio non contiene periodi con valori utili da confrontare." compact />;
    }

    const showLatest = insights.latest.bucket !== insights.peak.bucket;
    return (
        <section aria-labelledby={titleId}>
            <h4 id={titleId} className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">Indicatori di lettura</h4>
            <div className={`grid grid-cols-1 gap-3 ${showLatest ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                <AnalyticsMetricCard label="Periodi attivi" value={`${analyticsFormatters.integer(insights.activePeriods)} / ${analyticsFormatters.integer(insights.totalPeriods)}`} helper="Periodi con dati rispetto al totale; gli intervalli vuoti restano nel grafico" tone="neutral" wrapContent />
                <AnalyticsMetricCard label="Picco" value={formatAnalyticsDrilldownValue(insights.peak.value, meta.primaryFormat)} helper={`Valore massimo registrato · ${insights.peak.label}`} tone="info" wrapContent />
                {/* L'ultima card consente l'a-capo per mostrare sempre titolo, significato e periodo completo. */}
                {showLatest && <AnalyticsMetricCard label="Ultimo periodo attivo" value={formatAnalyticsDrilldownValue(insights.latest.value, meta.primaryFormat)} helper={`Periodo più recente con dati · ${insights.latest.label}`} tone="success" wrapContent />}
            </div>
        </section>
    );
}

/** Disegna il grafico temporale usando formato e serie definiti dalla risposta di dettaglio. */
function SeriesChart({ items, meta }: { items: LabeledSeriesItem[]; meta: SummaryDrilldownMeta }) {
    // Colore e spessore seguono la metrica dichiarata dal backend, non la posizione nella risposta.
    const primaryPresentation = getAnalyticsDrilldownSeriesPresentation(meta.primaryLabel, analyticsChartColors.info);
    const secondaryPresentation = getAnalyticsDrilldownSeriesPresentation(meta.secondaryLabel, analyticsChartColors.warning);
    const tertiaryPresentation = getAnalyticsDrilldownSeriesPresentation(meta.tertiaryLabel, analyticsChartColors.neutral);

    /** Applica etichette e formati del drilldown al modello tooltip condiviso. */
    const renderTooltip = (props: AnalyticsTooltipContentProps<LabeledSeriesItem>) => {
        const model = buildAnalyticsChartTooltipModel(props, (entry) => {
            const normalizedValue = Array.isArray(entry.value) ? entry.value[0] : entry.value;
            const normalizedName = String(entry.name ?? "");
            const format = normalizedName === "value"
                ? meta.primaryFormat
                : normalizedName === "secondaryValue" ? meta.secondaryFormat : meta.tertiaryFormat;
            const label = normalizedName === "value"
                ? meta.primaryLabel
                : normalizedName === "secondaryValue" ? meta.secondaryLabel ?? normalizedName : meta.tertiaryLabel ?? normalizedName;
            return { label, value: formatAnalyticsDrilldownValue(normalizedValue, format) };
        });
        return model ? <AnalyticsChartTooltip {...model} /> : null;
    };

    return (
        <div className="h-[240px] w-full" role="img" aria-label={`Grafico temporale: ${meta.primaryLabel}`}>
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={items} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={formatAnalyticsAxisValue} tickLine={false} axisLine={false} />
                    <Tooltip content={renderTooltip} isAnimationActive={false} />
                    <Line type="monotone" dataKey="value" name="value" stroke={primaryPresentation.color} strokeWidth={primaryPresentation.strokeWidth} dot={false} isAnimationActive={false} />
                    {meta.secondaryLabel && (
                        <Line type="monotone" dataKey="secondaryValue" name="secondaryValue" stroke={secondaryPresentation.color} strokeWidth={secondaryPresentation.strokeWidth} dot={false} isAnimationActive={false} />
                    )}
                    {meta.tertiaryLabel && (
                        <Line type="monotone" dataKey="tertiaryValue" name="tertiaryValue" stroke={tertiaryPresentation.color} strokeWidth={tertiaryPresentation.strokeWidth} dot={false} isAnimationActive={false} />
                    )}
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}

/** Condivide una sola trasformazione della serie tra grafico e indicatori sintetici. */
export function AnalyticsDrilldownTimeseries({
    target,
    period,
    items,
    meta,
}: {
    target: SummaryDrilldownTarget;
    period: SummaryDrilldownResponse["period"];
    items: SummaryDrilldownSeriesItem[];
    meta: SummaryDrilldownMeta;
}) {
    const rows = useMemo(() => buildSeriesRows(period, items), [items, period]);

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <SeriesDefinition target={target} meta={meta} />
            <section className="min-w-0 rounded-2xl border border-neutral-200/80 bg-white/85 p-4 dark:border-neutral-800 dark:bg-neutral-900/50" aria-label="Andamento nel tempo">
                <SeriesChart items={rows} meta={meta} />
            </section>
            <SeriesInsights items={rows} meta={meta} />
            <ActiveSeriesPeriods items={rows} meta={meta} granularity={period.granularity} />
        </div>
    );
}
