import React, { memo, useEffect, useMemo, useState } from "react";
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip as ReTooltip,
    XAxis,
    YAxis,
} from "recharts";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import { FiUsers } from "react-icons/fi";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface BreakdownItem {
    code: string;
    label: string;
    agentCode?: string | null;
    agentCodes?: string[];
    qta: number;
    revenue: number;
    profit?: number;
    marginPct?: number;
}

export interface BreakdownTotals {
    qta: number;
    revenue: number;
    profit?: number;
    marginPct?: number;
}

export interface BreakdownBarChartProps {
    items: any[];
    totals?: BreakdownTotals | any;
    title?: string;
    height?: number;
    maxItems?: number;
    canViewMargins: boolean;
}


const UsersIcon = FiUsers as React.FC<{ size?: number; className?: string }>;


type TopValue = 3 | 5 | 10 | 20 | 50 | "ALL";
type BreakdownSort = "-revenue" | "-qta" | "-profit" | "-marginPct";
type BreakdownSortKey = "revenue" | "qta" | "profit" | "marginPct";

type ChartBreakdownItem = BreakdownItem & {
    rank: number;
    chartLabel: string;
    displayName: string;
    revenueSharePct: number;
};

// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const MAX_RENDERED_ITEMS = 80;
const LABEL_MAX_LENGTH = 18;

const TOP_OPTIONS: FDSelectOption<TopValue>[] = [
    { value: 3, label: "Top 3" },
    { value: 5, label: "Top 5" },
    { value: 10, label: "Top 10" },
    { value: 20, label: "Top 20" },
    { value: 50, label: "Top 50" },
    { value: "ALL", label: "Tutti caricati" },
];

const SORT_OPTIONS_WITH_MARGINS: FDSelectOption<BreakdownSort>[] = [
    { value: "-revenue", label: "Ordina per fatturato" },
    { value: "-qta", label: "Ordina per quantità" },
    { value: "-profit", label: "Ordina per utile" },
    { value: "-marginPct", label: "Ordina per margine %" },
];
const SORT_OPTIONS_MASKED: FDSelectOption<BreakdownSort>[] = [
    { value: "-revenue", label: "Ordina per fatturato" },
    { value: "-qta", label: "Ordina per quantità" },
];


const nfEUR = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const nfEURAxis = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
});

const nfNUM = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 });

const nfPCT = new Intl.NumberFormat("it-IT", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
});

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function toFiniteNumber(value: unknown): number {
    const numberValue = Number(value ?? 0);
    return Number.isFinite(numberValue) ? numberValue : 0;
}

function truncateLabel(value: string, maxLength = LABEL_MAX_LENGTH): string {
    const normalized = String(value ?? "").trim();
    if (normalized.length <= maxLength) return normalized;
    return `${normalized.slice(0, Math.max(0, maxLength - 1)).trim()}…`;
}

function buildDisplayName(item: BreakdownItem): string {
    if (item.code && item.label && item.label !== item.code) return `${item.code} - ${item.label}`;
    return item.label || item.code || "Elemento senza descrizione";
}

function resolveInitialTopValue(maxItems?: number): TopValue {
    const allowed: TopValue[] = [3, 5, 10, 20, 50];
    if (maxItems && allowed.includes(maxItems as TopValue)) return maxItems as TopValue;
    return 10;
}

function resolveLimit(topValue: TopValue, loadedCount: number): number {
    if (topValue === "ALL") return Math.min(loadedCount, MAX_RENDERED_ITEMS);
    return topValue;
}

/**
 * Normalizza un item del breakdown nel formato del grafico.
 */
function normalizeItem(raw: any, canViewMargins: boolean): BreakdownItem {
    const code = String(raw?.code ?? raw?.CODE ?? "").trim();
    const label = String(raw?.label ?? raw?.LABEL ?? "").trim();
    const rawAgentCodes = raw?.agentCodes ?? raw?.AGENTCODES;
    const agentCodes: string[] = Array.isArray(rawAgentCodes)
        ? Array.from(
            new Set(rawAgentCodes.map((entry: unknown) => String(entry ?? "").trim()).filter(Boolean))
        )
        : [];
    const normalizedAgentCode = String(raw?.agentCode ?? raw?.AGENTCODE ?? "").trim();

    return {
        code,
        label,
        agentCode: normalizedAgentCode || agentCodes[0] || null,
        agentCodes,
        qta: toFiniteNumber(raw?.qta ?? raw?.QTA),
        revenue: toFiniteNumber(raw?.revenue ?? raw?.REVENUE),
        ...(canViewMargins
            ? {
                profit: toFiniteNumber(raw?.profit ?? raw?.PROFIT),
                marginPct: toFiniteNumber(raw?.marginPct ?? raw?.MARGINPCT),
            }
            : {}),
    };
}

/**
 * Estrae la chiave di sort dal valore (es. "-revenue" -> "revenue").
 */
function getSortKey(sortValue: BreakdownSort): BreakdownSortKey {
    return sortValue.slice(1) as BreakdownSortKey;
}

// ——————————————————————————————————————————————————————————
// PRESENTATIONAL HELPERS
// ——————————————————————————————————————————————————————————
interface MetricPillProps {
    label: string;
    value: string;
    tone?: "default" | "positive" | "muted";
}

const MetricPill = memo<MetricPillProps>(({ label, value, tone = "default" }) => {
    const toneClass =
        tone === "positive"
            ? "border-emerald-200/80 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100"
            : tone === "muted"
                ? "border-slate-200/70 bg-slate-50/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                : "border-slate-200/80 bg-white/80 text-slate-900 shadow-sm dark:border-white/10 dark:bg-neutral-950/35 dark:text-slate-100";

    return (
        <div className={`rounded-2xl border px-3 py-2 ${toneClass}`}>
            <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {label}
            </div>
            <div className="mt-1 whitespace-nowrap text-sm font-semibold">{value}</div>
        </div>
    );
});
MetricPill.displayName = "MetricPill";

const EmptyState = memo(() => (
    <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
        Nessun dato disponibile per il breakdown selezionato.
    </div>
));
EmptyState.displayName = "EmptyState";

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Grafico breakdown Fatturati: mantiene la visualizzazione combinata Recharts
 * barre + linea, ma la rende più leggibile e scalabile sui Top-N clienti.
 */
const BreakdownBarChartComponent: React.FC<BreakdownBarChartProps> = ({
    items,
    totals,
    title = "Breakdown",
    height = 300,
    maxItems,
    canViewMargins,
}) => {
    const [topValue, setTopValue] = useState<TopValue>(() => resolveInitialTopValue(maxItems));
    const [sortValue, setSortValue] = useState<BreakdownSort>("-revenue");
    const sortOptions = canViewMargins ? SORT_OPTIONS_WITH_MARGINS : SORT_OPTIONS_MASKED;

    useEffect(() => {
        if (!canViewMargins && (sortValue === "-profit" || sortValue === "-marginPct")) {
            setSortValue("-revenue");
        }
    }, [canViewMargins, sortValue]);

    const normalizedAll = useMemo<BreakdownItem[]>(
        () =>
            Array.isArray(items)
                ? items
                    .map((item) => normalizeItem(item, canViewMargins))
                    .filter(
                        (item) =>
                            (item.code || item.label) &&
                            (item.revenue || (canViewMargins && item.profit) || item.qta)
                    )
                : [],
        [canViewMargins, items]
    );

    const sortedAll = useMemo<BreakdownItem[]>(() => {
        const arr = [...normalizedAll];
        const sortKey = getSortKey(sortValue);

        arr.sort((a, b) => {
            const av = Number(a[sortKey] ?? 0);
            const bv = Number(b[sortKey] ?? 0);
            if (bv !== av) return bv - av;
            return buildDisplayName(a).localeCompare(buildDisplayName(b), "it");
        });

        return arr;
    }, [normalizedAll, sortValue]);

    const visibleLimit = useMemo(
        () => resolveLimit(topValue, sortedAll.length),
        [sortedAll.length, topValue]
    );

    const data = useMemo<ChartBreakdownItem[]>(() => {
        const visibleRows = sortedAll.slice(0, visibleLimit);
        const revenueBase = sortedAll.reduce((sum, item) => sum + Math.max(0, item.revenue), 0);

        return visibleRows.map((item, index) => {
            const displayName = buildDisplayName(item);
            const axisSource = item.code || item.label || `#${index + 1}`;

            return {
                ...item,
                rank: index + 1,
                chartLabel: truncateLabel(axisSource),
                displayName,
                revenueSharePct: revenueBase > 0 ? (item.revenue / revenueBase) * 100 : 0,
            };
        });
    }, [sortedAll, visibleLimit]);


    const showXAxisTicks = data.length <= 12;
    const chartHeight = Math.max(height, 280);

    return (
        <FDBox
            variant="gradient"
            border={true}
            radius="md"
            pad="sm"
            fullWidth
            className="flex flex-col overflow-hidden"
            data-tour="fatturati-charts-barChart"
        >
            <div className="mb-3 flex flex-col gap-3">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div className="flex items-center gap-2">
                        <span className="grid h-8 w-8 place-items-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10">
                            <UsersIcon size={16} />
                        </span>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{title}</h3>
                                <span className="rounded-full border border-slate-200 bg-white/70 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                                    {data.length ? `${data.length} / ${sortedAll.length}` : "0"} elementi
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {canViewMargins
                                    ? "Barre per fatturato e utile, linea per margine %. I valori sono ordinati localmente sul dataset caricato."
                                    : "Barre per fatturato. I valori sono ordinati localmente sul dataset caricato."}
                            </p>
                        </div>
                    </div>

                    <div className="grid min-w-[180px] grid-cols-1 gap-2 sm:grid-cols-2 xl:w-[380px]">
                        <FDSelect
                            options={TOP_OPTIONS}
                            value={topValue}
                            onChange={(v) => setTopValue(v as TopValue)}
                            size="xs"
                            fullWidth
                            clearable={false}
                            radius="md"
                        />

                        <FDSelect
                            options={sortOptions}
                            value={sortValue}
                            onChange={(v) => setSortValue(v as BreakdownSort)}
                            size="xs"
                            fullWidth
                            clearable={false}
                            radius="md"
                        />
                    </div>
                </div>
            </div>

            {data.length === 0 ? (
                <EmptyState />
            ) : (
                <div
                    className="pb-4 w-full flex-1 bg-white/55 dark:bg-neutral-950/20"
                    style={{ minHeight: chartHeight }}
                >
                    <ResponsiveContainer width="100%" height="100%" debounce={120}>
                        <ComposedChart
                            data={data}
                            margin={{ top: 12, right: 10, left: -10, bottom: showXAxisTicks ? 18 : 4 }}
                            barCategoryGap={data.length <= 10 ? "30%" : "22%"}
                            barGap={4}
                        >
                            <defs>
                                <linearGradient id="breakdownRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.95} />
                                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.9} />
                                </linearGradient>
                                <linearGradient id="breakdownProfitGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.9} />
                                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.9} />
                                </linearGradient>
                            </defs>

                            <CartesianGrid
                                yAxisId="left"
                                strokeDasharray="4 4"
                                vertical={false}
                                stroke="rgba(148, 163, 184, 0.34)"
                            />

                            <XAxis
                                type="category"
                                dataKey="chartLabel"
                                interval={0}
                                tickLine={false}
                                axisLine={false}
                                height={18}
                                tick={{ fontSize: 9, fill: "#64748b" }}
                            />

                            <YAxis
                                yAxisId="left"
                                tick={{ fontSize: 11, fill: "#64748b" }}
                                tickFormatter={(v: number) => nfEURAxis.format(v)}
                                axisLine={false}
                                tickLine={false}
                                tickCount={5}
                                width={76}
                            />

                            {canViewMargins && (
                                <YAxis
                                    type="number"
                                    yAxisId="right"
                                    orientation="right"
                                    tick={{ fontSize: 11, fill: "#64748b" }}
                                    tickFormatter={(v: number) => `${nfPCT.format(v)}%`}
                                    axisLine={false}
                                    tickLine={false}
                                    width={48}
                                />
                            )}


                            <ReTooltip
                                isAnimationActive={false}
                                cursor={{ fill: "rgba(15, 23, 42, 0.06)" }} offset={8}
                                content={({ active, payload }: any) => {
                                    if (!active || !payload?.length) return null;
                                    const row: ChartBreakdownItem = payload[0]?.payload || {};
                                    const agentCodes = Array.isArray(row.agentCodes)
                                        ? row.agentCodes
                                            .map((entry: unknown) => String(entry ?? "").trim())
                                            .filter(Boolean)
                                        : [];
                                    const agentCode = row.agentCode ? String(row.agentCode).trim() : "";

                                    return (
                                        <div className="w-[210px] rounded-xl border border-white/10 bg-slate-950/95 p-2 text-[11px] text-white shadow-2xl backdrop-blur-xl">
                                            <div className="mb-2 border-b border-white/10 pb-2">
                                                <div className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                                                    #{row.rank} cliente
                                                </div>
                                                <div className="mt-1 text-sm font-semibold leading-snug">
                                                    {row.displayName}
                                                </div>
                                            </div>

                                            {(agentCodes.length > 0 || agentCode) && (
                                                <div className="mb-2 flex justify-between gap-3 rounded-xl bg-white/5 px-2 py-1.5">
                                                    <span className="text-slate-300">
                                                        {agentCodes.length > 1 ? "Agenti" : "Agente"}
                                                    </span>
                                                    <span className="text-right font-semibold">
                                                        {agentCodes.length > 0 ? agentCodes.join(", ") : agentCode}
                                                    </span>
                                                </div>
                                            )}

                                            <div className="grid gap-1.5">
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-300">Fatturato</span>
                                                    <span className="font-semibold">{nfEUR.format(row.revenue || 0)}</span>
                                                </div>
                                                {canViewMargins && (
                                                    <>
                                                        <div className="flex justify-between gap-4">
                                                            <span className="text-slate-300">Utile</span>
                                                            <span className="font-semibold">{nfEUR.format(row.profit || 0)}</span>
                                                        </div>
                                                        <div className="flex justify-between gap-4">
                                                            <span className="text-slate-300">Margine %</span>
                                                            <span className="font-semibold">{nfPCT.format(row.marginPct || 0)}%</span>
                                                        </div>
                                                    </>
                                                )}
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-300">Quantità</span>
                                                    <span className="font-semibold">{nfNUM.format(row.qta || 0)}</span>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <span className="text-slate-300">Quota fatturato</span>
                                                    <span className="font-semibold">
                                                        {nfPCT.format(row.revenueSharePct || 0)}%
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }}
                            />

                            {/*<Legend
                                align="center"
                                verticalAlign="bottom"
                                iconType="circle"
                                wrapperStyle={{ fontSize: "11px", paddingTop: 6 }}
                            />*/}

                            <Bar
                                yAxisId="left"
                                dataKey="revenue"
                                name="Fatturato"
                                fill="url(#breakdownRevenueGradient)"
                                radius={[8, 8, 2, 2]}
                                maxBarSize={34}
                                isAnimationActive={data.length <= 30}
                            />
                            {canViewMargins && (
                                <>
                                    <Bar
                                        yAxisId="left"
                                        dataKey="profit"
                                        name="Utile"
                                        fill="url(#breakdownProfitGradient)"
                                        radius={[8, 8, 2, 2]}
                                        maxBarSize={34}
                                        isAnimationActive={data.length <= 30}
                                    />

                                    <Line
                                        yAxisId="right"
                                        type="monotone"
                                        dataKey="marginPct"
                                        name="Margine %"
                                        dot={false}
                                        activeDot={{ r: 5, strokeWidth: 2 }}
                                        stroke="#94a3b8"
                                        strokeWidth={2.5}
                                        isAnimationActive={data.length <= 30}
                                    />
                                </>
                            )}
                        </ComposedChart>
                    </ResponsiveContainer>
                    <footer className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-blue-500" />
                                Fatturato
                            </span>
                            {canViewMargins && (
                                <>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-teal-500" />
                                        Utile
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-slate-400" />
                                        Margine %
                                    </span>
                                </>
                            )}
                        </div>
                    </footer>
                </div>
            )}
        </FDBox>
    );
};

const BreakdownBarChart = memo(BreakdownBarChartComponent);

export default BreakdownBarChart;
