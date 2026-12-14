import React, { useMemo, useRef, useState } from "react";
import { FDIconButton } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { IoMdMore } from "react-icons/io";
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from "recharts";
import type {
    CofaceClaimListItem,
    CofaceTotals,
    CofaceTrendBucket,
} from "../types";
import {
    buildCofaceYearsLabel,
    buildCofaceClaimBreakdownRows,
    formatCurrency,
    hasCompleteCofaceClaimsDataset,
    safeNumber,
    safeString,
} from "../utils";
import { FDBox } from "@nex/fd-ui";
//tour system
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";
import { useTour } from "tour/TourProvider";

const IoMdMoreIcon = IoMdMore as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type TrendMetricKey =
    | "unpaidCredit"
    | "insuredCredit"
    | "grossCompensationExpected"
    | "netCompensationReceived"
    | "losses"
    | "recoveries";

type CofaceTrendSeriesRow = {
    year: number;
    month?: number;
    label: string;
    tooltipLabel: string;
    claimsCount: number;
    unpaidCredit: number;
    insuredCredit: number;
    grossCompensationExpected: number;
    netCompensationReceived: number;
    losses: number;
    recoveries: number;
};

type CofaceTrendChartsProps = {
    data: CofaceTrendBucket[];
    totals: CofaceTotals | null;
    selectedYears: number[];
    claims: CofaceClaimListItem[];
    totalClaims: number;
    loading: boolean;
    claimsLoading: boolean;
    // Stato menu metriche controllato dal parent per permettere la regia del tour.
    metricsMenuOpen: boolean;
    // Apre il menu metriche sia da interazione utente sia da actions del tour.
    onOpenMetricsMenu: () => void;
    // Chiude il menu metriche quando il tour o la UI devono ripulire la scena.
    onCloseMetricsMenu: () => void;
};

const TREND_METRIC_OPTIONS: Array<{
    key: TrendMetricKey;
    label: string;
    color: string;
    switchColor: "primary" | "success" | "warning" | "error" | "neutral" | "purple";
}> = [
        {
            key: "unpaidCredit",
            label: "Insoluti",
            color: "var(--nex-color-warning)",
            switchColor: "warning",
        },
        {
            key: "insuredCredit",
            label: "Insoluti assicurati",
            color: "var(--nex-color-info)",
            switchColor: "primary",
        },
        {
            key: "grossCompensationExpected",
            label: "Indennizzi lordi",
            color: "var(--nex-color-evolution-ink)",
            switchColor: "purple",
        },
        {
            key: "netCompensationReceived",
            label: "Indennizzi netti",
            color: "var(--nex-color-success)",
            switchColor: "success",
        },
        {
            key: "losses",
            label: "Perdite",
            color: "var(--nex-color-danger)",
            switchColor: "error",
        },
        {
            key: "recoveries",
            label: "Recuperi",
            color: "var(--nex-color-core-ink)",
            switchColor: "success",
        },
    ];

const SHORT_MONTH_LABELS = [
    "Gen",
    "Feb",
    "Mar",
    "Apr",
    "Mag",
    "Giu",
    "Lug",
    "Ago",
    "Set",
    "Ott",
    "Nov",
    "Dic",
];


// ——————————————————————————————————————————————————————————
// SUB COMPONENTS
// ——————————————————————————————————————————————————————————
/**
 * Skeleton mostrato mentre KPI e trend sono ancora in caricamento.
 * @returns
 */
function ChartSkeleton() {
    return (
        <div className="h-[320px] animate-pulse rounded-2xl border nex-op-border nex-op-skeleton" />
    );
}

/**
 * Card contenitore riusabile per i grafici.
 * @param props
 * @returns
 */
function ChartCard(props: {
    title: string;
    subtitle: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    headerAction?: React.ReactNode;
    contentHeight?: number;
    dataTour?: string;

}) {
    const { title, subtitle, children, footer, headerAction, contentHeight = 260, dataTour } = props;
    return (
        <FDBox className="nex-op-analytics-card nex-op-analytics-chart" variant="gradient-simple" border={true} radius="xl" pad="md" fullWidth shadow="sm" data-tour={dataTour}>
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-base font-semibold nex-op-text">
                        {title}
                    </div>
                    <div className="text-sm nex-op-muted">{subtitle}</div>
                </div>
                {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
            </div>
            <div style={{ height: contentHeight }}>{children}</div>
            {footer ? <div className="mt-3">{footer}</div> : null}
        </FDBox>
    );
}

/**
 * Stato informativo/fallback per assenza dati o dataset incompleto.
 * @param props
 * @returns
 */
function ChartInfoState(props: { title: string; subtitle: string; message: React.ReactNode }) {
    const { title, subtitle, message } = props;
    return (
        <ChartCard title={title} subtitle={subtitle} contentHeight={260}>
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed nex-op-panel-border-strong nex-op-panel-subtle nex-op-muted p-6 text-center text-sm">
                {message}
            </div>
        </ChartCard>
    );
}

/**
 * Card tooltip custom per grafici ad alta densita informativa.
 * @param props
 * @returns
 */
function ChartTooltipCard(props: {
    eyebrow: string;
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    rows: Array<{ label: string; value: React.ReactNode }>;
    dataTour?: string;
}) {
    const { eyebrow, title, subtitle, rows, dataTour } = props;

    return (
        <div className="min-w-[240px] rounded-xl border nex-op-border nex-op-analytics-tooltip nex-op-text p-3 text-xs shadow-2xl backdrop-blur-xl" data-tour={dataTour}>
            <div className="mb-2 border-b nex-op-border pb-2">
                <div className="text-[11px] uppercase tracking-[0.14em] nex-op-muted">
                    {eyebrow}
                </div>
                <div className="mt-1 text-sm font-semibold">{title}</div>
                {subtitle ? <div className="mt-1 nex-op-secondary">{subtitle}</div> : null}
            </div>
            <div className="grid gap-1.5">
                {rows.map((row) => (
                    <div key={row.label} className="flex justify-between gap-3">
                        <span className="nex-op-secondary">{row.label}</span>
                        <span className="font-semibold">{row.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Formatter asse y per valori monetari compatti.
 * @param value
 * @returns
 */
function currencyTick(value: number) {
    if (!Number.isFinite(value)) return "EUR 0";
    if (Math.abs(value) >= 1_000_000) return `EUR ${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `EUR ${(value / 1_000).toFixed(0)}k`;
    return `EUR ${value.toFixed(0)}`;
}

function buildEmptyAnnualTrendRow(year: number): CofaceTrendSeriesRow {
    return {
        year,
        label: String(year),
        tooltipLabel: String(year),
        claimsCount: 0,
        unpaidCredit: 0,
        insuredCredit: 0,
        grossCompensationExpected: 0,
        netCompensationReceived: 0,
        losses: 0,
        recoveries: 0,
    };
}

function buildEmptyMonthlyTrendRow(year: number, month: number): CofaceTrendSeriesRow {
    const shortLabel = SHORT_MONTH_LABELS[month - 1] || `M${month}`;
    return {
        year,
        month,
        label: shortLabel,
        tooltipLabel: `${shortLabel} ${year}`,
        claimsCount: 0,
        unpaidCredit: 0,
        insuredCredit: 0,
        grossCompensationExpected: 0,
        netCompensationReceived: 0,
        losses: 0,
        recoveries: 0,
    };
}

function resolveTrendBucketYear(bucket: CofaceTrendBucket): number | null {
    const candidate = Number(bucket?.year ?? bucket?.competenceYear ?? safeString(bucket?.label));
    return Number.isFinite(candidate) ? candidate : null;
}

function resolveTrendBucketMonth(bucket: CofaceTrendBucket): number | null {
    const candidate = Number(bucket?.month);
    return Number.isFinite(candidate) && candidate >= 1 && candidate <= 12 ? candidate : null;
}

function buildMonthlyTooltipLabel(year: number, month: number, monthLabel?: unknown): string {
    const normalizedLabel = safeString(monthLabel);
    const fallbackLabel = `${SHORT_MONTH_LABELS[month - 1] || `M${month}`} ${year}`;

    if (!normalizedLabel) return fallbackLabel;

    const parsedYearMonth = /^(\d{4})-(\d{2})$/.exec(normalizedLabel);
    if (!parsedYearMonth) return normalizedLabel;

    const parsedMonth = Number(parsedYearMonth[2]);
    const parsedYear = Number(parsedYearMonth[1]);
    const parsedMonthLabel = SHORT_MONTH_LABELS[parsedMonth - 1];

    if (!parsedMonthLabel || !Number.isFinite(parsedYear)) return normalizedLabel;
    return `${parsedMonthLabel} ${parsedYear}`;
}

function accumulateTrendBucket(
    current: CofaceTrendSeriesRow,
    bucket: CofaceTrendBucket
): CofaceTrendSeriesRow {
    return {
        ...current,
        claimsCount: current.claimsCount + safeNumber(bucket?.claimsCount),
        unpaidCredit: current.unpaidCredit + safeNumber(bucket?.unpaidCredit),
        insuredCredit: current.insuredCredit + safeNumber(bucket?.insuredCredit),
        grossCompensationExpected:
            current.grossCompensationExpected + safeNumber(bucket?.grossCompensationExpected),
        netCompensationReceived:
            current.netCompensationReceived + safeNumber(bucket?.netCompensationReceived),
        losses: current.losses + safeNumber(bucket?.losses),
        recoveries: current.recoveries + safeNumber(bucket?.recoveries),
    };
}



// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Sezione grafici del layout COFACE.
 * @returns
 */
export function CofaceTrendCharts({
    data,
    selectedYears,
    claims,
    totalClaims,
    loading,
    claimsLoading,
    metricsMenuOpen,
    onOpenMetricsMenu,
    onCloseMetricsMenu,
}: CofaceTrendChartsProps) {
    const normalizedSelectedYears = useMemo(
        () =>
            Array.from(
                new Set(
                    (Array.isArray(selectedYears) ? selectedYears : [])
                        .map((year) => Number(year))
                        .filter((year) => Number.isFinite(year))
                )
            ).sort((a, b) => a - b),
        [selectedYears]
    );

    const visualizationMode = normalizedSelectedYears.length > 1 ? "multi-year" : "single-year";
    const activeYearLabel = useMemo(
        () => safeString(normalizedSelectedYears[0]) || "anno selezionato",
        [normalizedSelectedYears]
    );
    const selectedYearsLabel = useMemo(
        () => buildCofaceYearsLabel(normalizedSelectedYears),
        [normalizedSelectedYears]
    );

    // Anchor usato dal menu contestuale per posizionarsi accanto al bottone metriche.
    const metricMenuAnchorRef = useRef<HTMLDivElement | null>(null);
    const [activeMetricKey, setActiveMetricKey] = useState<TrendMetricKey>("unpaidCredit");

    const activeMetric = useMemo(
        () =>
            TREND_METRIC_OPTIONS.find((metric) => metric.key === activeMetricKey) ??
            TREND_METRIC_OPTIONS[0],
        [activeMetricKey]
    );

    const normalizedAnnualRows = useMemo(() => {
        const baseYears = normalizedSelectedYears.length > 0
            ? normalizedSelectedYears
            : Array.from(
                new Set(
                    (Array.isArray(data) ? data : [])
                        .map((bucket) => resolveTrendBucketYear(bucket))
                        .filter((year): year is number => year !== null)
                )
            ).sort((a, b) => a - b);

        const rowsByYear = new Map<number, CofaceTrendSeriesRow>();
        baseYears.forEach((year) => {
            rowsByYear.set(year, buildEmptyAnnualTrendRow(year));
        });

        (Array.isArray(data) ? data : []).forEach((bucket) => {
            const year = resolveTrendBucketYear(bucket);
            if (year === null) return;

            const current = rowsByYear.get(year) ?? buildEmptyAnnualTrendRow(year);
            rowsByYear.set(year, accumulateTrendBucket(current, bucket));
        });

        return Array.from(rowsByYear.values()).sort((a, b) => a.year - b.year);
    }, [data, normalizedSelectedYears]);

    const normalizedMonthlyRows = useMemo(() => {
        const fallbackYear =
            (Array.isArray(data)
                ? data
                    .map((bucket) => resolveTrendBucketYear(bucket))
                    .find((year): year is number => year !== null)
                : null) ?? new Date().getFullYear();
        const activeYear = normalizedSelectedYears[0] ?? fallbackYear;

        const rowsByMonth = new Map<number, CofaceTrendSeriesRow>();
        for (let month = 1; month <= 12; month += 1) {
            rowsByMonth.set(month, buildEmptyMonthlyTrendRow(activeYear, month));
        }

        (Array.isArray(data) ? data : []).forEach((bucket) => {
            const bucketYear = resolveTrendBucketYear(bucket);
            const bucketMonth = resolveTrendBucketMonth(bucket);
            if (bucketMonth === null) return;
            if (bucketYear !== null && bucketYear !== activeYear) return;

            const current =
                rowsByMonth.get(bucketMonth) ??
                buildEmptyMonthlyTrendRow(activeYear, bucketMonth);
            rowsByMonth.set(bucketMonth, {
                ...accumulateTrendBucket(current, bucket),
                tooltipLabel: buildMonthlyTooltipLabel(
                    bucketYear ?? activeYear,
                    bucketMonth,
                    bucket?.monthLabel
                ),
            });
        });

        return Array.from(rowsByMonth.values()).sort(
            (a, b) => safeNumber(a.month) - safeNumber(b.month)
        );
    }, [data, normalizedSelectedYears]);


    // ——————————————————————————————————————————————————————————
    // Utility tour
    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && (activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.trend || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.trendPanel);

    // ignora click fuori menu durante il tour
    type CloseReason = "clickAway" | "escapeKeyDown" | "backdropClick" | "itemClick";
    const shouldIgnoreClose = (reason?: CloseReason) => {
        if (!isOpen) return false;
        if (!reason) return false;
        return reason === "backdropClick" || reason === "clickAway" || reason === "escapeKeyDown";
    };
    // ——————————————————————————————————————————————————————————

    const trendChartRows =
        visualizationMode === "single-year" ? normalizedMonthlyRows : normalizedAnnualRows;
    const trendChartTitle =
        visualizationMode === "single-year"
            ? `Trend mensile ${activeYearLabel}`
            : "Trend annuale";
    const trendChartSubtitle =
        visualizationMode === "single-year"
            ? `${activeMetric.label} mese per mese`
            : `Confronto year over year per ${activeMetric.label.toLowerCase()}`;
    const trendTooltipEyebrow = visualizationMode === "single-year" ? "Periodo" : "Anno";

    const completeClaimsDataset = useMemo(
        () => hasCompleteCofaceClaimsDataset(claims, totalClaims),
        [claims, totalClaims]
    );
    const claimBreakdownRows = useMemo(
        () => (completeClaimsDataset ? buildCofaceClaimBreakdownRows(claims) : []),
        [claims, completeClaimsDataset]
    );

    if (loading) {
        return (
            <section className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                <ChartSkeleton />
                <ChartSkeleton />
            </section>
        );
    }

    if (normalizedSelectedYears.length === 0) {
        return (
            <section className="mb-5 rounded-2xl border border-dashed nex-op-panel-border-strong nex-op-panel-surface nex-op-muted p-6 text-sm">
                Nessun anno selezionato per i trend COFACE.
            </section>
        );
    }

    const breakdownChartHeight = 340;
    const breakdownChartMinWidth = Math.max(560, claimBreakdownRows.length * 128);


    return (
        <>
            <section className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                <ChartCard
                    dataTour="trend-charts"
                    title={trendChartTitle}
                    subtitle={trendChartSubtitle}
                    headerAction={
                        <div ref={metricMenuAnchorRef}>
                            <FDIconButton
                                dataTour="trend-button"
                                disabled={lockInteractions}
                                variant="text"
                                size="small"
                                icon={<IoMdMoreIcon size={18} />}
                                ariaLabel="Apri impostazioni metriche trend"
                                // Il menu viene aperto dal controller condiviso, non da stato locale.
                                onClick={onOpenMetricsMenu}
                            />
                        </div>
                    }
                    footer={
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-3 text-[10px] nex-op-muted">
                                <span className="inline-flex items-center gap-1.5">
                                    <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: activeMetric.color }}
                                    />
                                    {activeMetric.label}
                                </span>
                            </div>
                        </div>
                    }
                    contentHeight={breakdownChartHeight}
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendChartRows} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.18} />
                            <XAxis
                                dataKey="label"
                                tickLine={false}
                                axisLine={false}
                                interval={0}
                                tick={{ fontSize: 11 }}
                            />
                            <YAxis
                                tickFormatter={currencyTick}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 11 }}
                                width={80}
                            />
                            <RechartsTooltip
                                cursor={{ stroke: "var(--nex-color-border-strong)", strokeDasharray: "4 4" }}
                                content={({ active, payload }: any) => {
                                    if (!active || !payload?.length) return null;
                                    const row = payload[0]?.payload || {};

                                    return (
                                        <ChartTooltipCard
                                            eyebrow={trendTooltipEyebrow}
                                            title={row.tooltipLabel || row.label || "-"}
                                            subtitle={activeMetric.label}
                                            rows={[
                                                {
                                                    label: "Valore",
                                                    value: formatCurrency(row[activeMetric.key]),
                                                },
                                            ]}
                                        />
                                    );
                                }}
                            />
                            <Line
                                type="monotone"
                                dataKey={activeMetric.key}
                                name={activeMetric.label}
                                stroke={activeMetric.color}
                                strokeWidth={2.4}
                                dot={{ r: 4, fill: activeMetric.color, stroke: "var(--nex-color-surface)", strokeWidth: 1.5 }}
                                activeDot={{
                                    r: 5,
                                    fill: activeMetric.color,
                                    stroke: "var(--nex-color-surface)",
                                    strokeWidth: 2,
                                }}
                                isAnimationActive={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>

                {claimsLoading ? (
                    <ChartInfoState
                        title="Breakdown pratiche"
                        subtitle="Confronto per claim disponibile a dataset completato"
                        message="Caricamento pratiche in corso..."
                    />
                ) : !completeClaimsDataset ? (
                    <ChartInfoState
                        title="Breakdown pratiche"
                        subtitle="Confronto per claim disponibile solo a dataset completo"
                        message={
                            <>
                                Breakdown per pratica disponibile quando tutte le pratiche filtrate
                                sono caricate.
                                <br />
                                Attualmente {claims.length} di {totalClaims} pratiche.
                            </>
                        }
                    />
                ) : claimBreakdownRows.length === 0 ? (
                    <ChartInfoState
                        title="Breakdown pratiche"
                        subtitle="Confronto per claim disponibile a dataset completato"
                        message="Nessuna pratica disponibile per il breakdown corrente."
                    />
                ) : (
                    <ChartCard
                        dataTour="pratiche-bar-chart"
                        title={
                            visualizationMode === "single-year"
                                ? `Pratiche ${activeYearLabel}`
                                : `Pratiche ${selectedYearsLabel}`
                        }
                        subtitle="Credito insoluto, copertura assicurata e indennizzo netto per claim"
                        footer={
                            <div className="flex flex-col gap-3">
                                <div className="flex flex-wrap items-center gap-3 text-[10px] nex-op-muted">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full nex-op-status-bar-info" />
                                        Credito assicurato
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full nex-op-status-bar-warning" />
                                        Credito non coperto
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full nex-op-status-bar-success" />
                                        Indennizzo netto
                                    </span>
                                </div>
                            </div>
                        }
                        contentHeight={breakdownChartHeight}
                    >
                        <div className="h-full overflow-x-auto overflow-y-hidden pr-1">
                            <div style={{ height: "100%", minWidth: breakdownChartMinWidth }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart
                                        data={claimBreakdownRows}
                                        margin={{ top: 8, right: 16, left: 4, bottom: 24 }}
                                        barCategoryGap="14%"
                                        barGap={1}
                                    >
                                        <CartesianGrid
                                            vertical={false}
                                            strokeDasharray="3 3"
                                            strokeOpacity={0.18}
                                        />
                                        <XAxis
                                            type="category"
                                            dataKey="customerCodeLabel"
                                            tickLine={false}
                                            axisLine={false}
                                            interval={0}
                                            height={56}
                                            tickMargin={8}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <YAxis
                                            type="number"
                                            tickFormatter={currencyTick}
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <RechartsTooltip
                                            cursor={{ fill: "var(--nex-color-hover)" }}
                                            content={({ active, payload }: any) => {
                                                if (!active || !payload?.length) return null;
                                                const row = payload[0]?.payload || {};

                                                return (
                                                    <ChartTooltipCard
                                                        eyebrow="Cliente"
                                                        title={row.customerDisplayLabel}
                                                        subtitle={`Pratica ${row.claimCode}`}
                                                        rows={[
                                                            {
                                                                label: "Anno competenza",
                                                                value: row.competenceYearLabel || "-",
                                                            },
                                                            {
                                                                label: "Credito insoluto",
                                                                value: formatCurrency(row.unpaidCredit),
                                                            },
                                                            {
                                                                label: "Credito assicurato",
                                                                value: formatCurrency(row.insuredCredit),
                                                            },
                                                            {
                                                                label: "Non coperto",
                                                                value: formatCurrency(row.uncoveredCredit),
                                                            },
                                                            {
                                                                label: "Indennizzo netto",
                                                                value: formatCurrency(row.netIndemnity),
                                                            },
                                                        ]}
                                                    />
                                                );
                                            }}
                                        />
                                        <Bar
                                            dataKey="insuredCredit"
                                            stackId="credit"
                                            fill="var(--nex-color-info)"
                                            name="Credito assicurato"
                                            radius={[0, 0, 0, 0]}
                                            maxBarSize={56}
                                        />
                                        <Bar
                                            dataKey="uncoveredCredit"
                                            stackId="credit"
                                            fill="var(--nex-color-warning)"
                                            name="Credito non coperto"
                                            radius={[10, 10, 0, 0]}
                                            maxBarSize={56}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="netIndemnity"
                                            name="Indennizzo netto"
                                            stroke="var(--nex-color-success)"
                                            strokeWidth={2}
                                            dot={{
                                                r: 4,
                                                fill: "var(--nex-color-success)",
                                                stroke: "var(--nex-color-surface)",
                                                strokeWidth: 1.5,
                                            }}
                                            activeDot={{
                                                r: 5,
                                                fill: "var(--nex-color-success)",
                                                stroke: "var(--nex-color-surface)",
                                                strokeWidth: 2,
                                            }}
                                            isAnimationActive={false}
                                        />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </ChartCard>
                )}
            </section>

            <ContextMenu panelPresentation="adaptive"
                // Il tour e il componente condividono lo stesso stato di apertura del menu.
                openFor={metricsMenuOpen}
                pos={metricMenuAnchorRef}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    onCloseMetricsMenu();
                }}
                data-tour="trend-panel"
                placement="bottom-end"
                panel={
                    <div className="w-[280px] max-w-[80vw] space-y-3">
                        <div>
                            <div className="text-sm font-semibold nex-op-text">Metriche trend</div>
                            <p className="mt-1 text-xs nex-op-muted">
                                Attiva una sola metrica alla volta per aggiornare il line chart del trend.
                            </p>
                        </div>

                        <div className="space-y-2">
                            {TREND_METRIC_OPTIONS.map((metric) => (
                                <div
                                    key={metric.key}
                                    className="flex items-center justify-between gap-3 rounded-lg border nex-op-border px-3 py-2"
                                >
                                    <span className="inline-flex items-center gap-2 text-sm nex-op-text">
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{ backgroundColor: metric.color }}
                                        />
                                        {metric.label}
                                    </span>
                                    <FDSwitch
                                        disabled={lockInteractions}
                                        size="sm"
                                        color={metric.switchColor}
                                        checked={activeMetricKey === metric.key}
                                        onChange={(nextChecked) => {
                                            if (!nextChecked) return;
                                            setActiveMetricKey(metric.key);
                                        }}
                                        ariaLabel={`Attiva metrica ${metric.label}`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                }
            />
        </>
    );
}

export default CofaceTrendCharts;
