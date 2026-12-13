import { FDBox } from "@nex/fd-ui";
import { FDSkeleton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { useUserContext } from "context/UserContext";
import { memo, useCallback, useMemo, useState } from "react";
import { BiHide, BiShow } from "react-icons/bi";
import { FiActivity, FiBarChart2, FiTrendingDown, FiTrendingUp, FiUsers } from "react-icons/fi";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    CostiPerClienteItem,
    getCostiPerClienteData,
} from "../../fetchdata/costiPerCliente";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { SHIPMENT_COSTS_TOP_N_OPTIONS } from "../../constants";
import { useShipmentAbortableLoader } from "../../hooks/useShipmentAbortableLoader";
import { toFiniteNumber } from "layouts/shipmentCosts/fetchdata/kpiShared";
import { areShipmentKpiPropsEqual } from "../../helpers/performance";

const HideIcon = BiHide as React.FC<{ size?: number; className?: string }>;
const ShowIcon = BiShow as React.FC<{ size?: number; className?: string }>;
const UsersIcon = FiUsers as React.FC<{ size?: number; className?: string }>;
const ChartIcon = FiBarChart2 as React.FC<{ size?: number; className?: string }>;
const ActivityIcon = FiActivity as React.FC<{ size?: number; className?: string }>;
const TrendingUpIcon = FiTrendingUp as React.FC<{ size?: number; className?: string }>;
const TrendingDownIcon = FiTrendingDown as React.FC<{ size?: number; className?: string }>;

interface ThirdCardProps {
    extended: boolean;
    setExtended: (extended: boolean) => void;
    filters: ShipmentCostsFilters;
    refreshRevision: number;
}

interface CustomerChartItem {
    key: string;
    label: string;
    codiceCliente: string;
    ragioneSociale: string;
    totaleReal: number;
    totaleFatturato: number;
    totaleOrdini: number;
    totaleDifferenza: number;
    differenceRate: number;
}

interface CustomerSummary {
    totalReal: number;
    totalFatturato: number;
    totalDifferenza: number;
    totalOrdini: number;
    clientiAnalizzati: number;
    maxReal: number;
}

const eur = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const eurCompact = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 0,
});

// I testi condivisi spiegano il perimetro Top N e le formule usate da riepilogo e grafico.
const CUSTOMER_KPI_HELP = {
    real: "Somma dei valori REAL validi degli ordini riconciliati dei clienti inclusi nella Top N selezionata.",
    revenue: "Somma dei valori TTRAS, cioè gli addebiti di trasporto ai clienti inclusi nella Top N.",
    difference: "Costo reale − fatturato trasporto. Un valore positivo indica costi superiori agli addebiti; uno negativo indica copertura favorevole.",
    average: "Costo reale totale della Top N ÷ numero di clienti inclusi nella vista.",
    orders: "Numero complessivo degli ordini riconciliati dei clienti inclusi nella Top N.",
    ranking: "I clienti sono ordinati per costo REAL decrescente; il selettore Top N limita grafico e riepiloghi.",
} as const;

function trimText(value: unknown): string {
    return String(value ?? "").trim();
}

function getCustomerLabel(code: string, companyName: string): string {
    const normalizedCode = trimText(code);
    const normalizedCompany = trimText(companyName);

    if (normalizedCode) return normalizedCode;
    if (normalizedCompany.length <= 18) return normalizedCompany;
    return `${normalizedCompany.slice(0, 15)}...`;
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

function getDifferenceTone(value: number): string {
    if (value > 0) return "text-rose-600 dark:text-rose-300";
    if (value < 0) return "text-emerald-600 dark:text-emerald-300";
    return "text-slate-600 dark:text-slate-300";
}

function getDifferenceBadgeTone(value: number): string {
    if (value > 0) {
        return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200";
    }

    if (value < 0) {
        return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200";
    }

    return "border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300";
}

function getBarColor(value: number): string {
    if (value > 0) return "#3b82f6";
    return "#14b8a6";
}

function CompactTooltip({ active, payload }: any) {
    if (!active || !Array.isArray(payload) || payload.length === 0) return null;

    const row = payload[0]?.payload as CustomerChartItem | undefined;
    if (!row) return null;

    const diffPrefix = row.totaleDifferenza > 0 ? "+" : "";

    return (
        <div className="w-[260px] rounded-xl border border-white/10 bg-slate-950/95 p-2 text-[11px] text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-1.5">
                <div className="min-w-0">
                    <div className="truncate text-xs font-semibold leading-tight">{row.codiceCliente}</div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-300">
                        {row.ragioneSociale}
                    </div>
                </div>

                <span
                    className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${row.totaleDifferenza < 0
                        ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                        : row.totaleDifferenza > 0
                            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                            : "border-white/10 bg-white/5 text-slate-200"
                        }`}
                >
                    {diffPrefix}{eurCompact.format(row.totaleDifferenza)}
                </span>
            </div>

            <div className="mt-1.5 space-y-1">
                <TooltipRow label="Costo reale" value={eur.format(row.totaleReal)} tone="bg-blue-400" />
                <TooltipRow label="Fatturato" value={eur.format(row.totaleFatturato)} tone="bg-slate-400" />
                <TooltipRow label="Differenza" value={`${diffPrefix}${eur.format(row.totaleDifferenza)}`} tone={row.totaleDifferenza > 0 ? "bg-rose-400" : "bg-emerald-400"} />
                <TooltipRow label="Ordini" value={integer.format(row.totaleOrdini)} tone="bg-amber-400" />
            </div>
            <p className="mt-2 border-t border-white/10 pt-2 leading-relaxed text-slate-300">
                Barre: costo REAL e fatturato TTRAS. Scostamento = REAL − TTRAS.
            </p>
        </div>
    );
}


function TooltipRow({
    label,
    value,
    tone,
}: {
    label: string;
    value: string;
    tone: string;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-300">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} />
                <span className="truncate">{label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-white">{value}</span>
        </div>
    );
}


function SummaryPill({
    icon,
    label,
    value,
    subValue,
    explanation,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    subValue?: string;
    explanation: string;
}) {
    return (
        <div
            className="min-w-0 rounded-xl border border-slate-200/70 bg-white/75 px-2.5 py-1.5 shadow-sm outline-none ring-1 ring-white/60 focus:ring-2 focus:ring-blue-500/40 dark:border-white/10 dark:bg-white/[0.06] dark:ring-white/5"
            data-tooltip-id="shipment-costs-tooltip"
            data-tooltip-content={explanation}
            tabIndex={0}
            aria-label={`${label}: ${value}. ${explanation}`}
        >
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                <span className="grid h-5 w-5 place-items-center rounded-lg bg-slate-900 text-white shadow-sm dark:bg-white/10">
                    {icon}
                </span>
                <span className="truncate">{label}</span>
            </div>
            <div className="mt-1 truncate text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                {value}
            </div>
            {subValue && (
                <div className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {subValue}
                </div>
            )}
        </div>
    );
}

function EmptyChartState() {
    return (
        <div className="flex h-full min-h-[150px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/50 px-4 text-center dark:border-white/10 dark:bg-white/[0.03]">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-900 text-white shadow-sm dark:bg-white/10">
                <ChartIcon size={18} />
            </div>
            <div className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                Nessun cliente disponibile
            </div>
            <div className="mt-1 max-w-[320px] text-xs text-slate-500 dark:text-slate-400">
                Non sono presenti dati compatibili con i filtri selezionati.
            </div>
        </div>
    );
}

function CompactCustomerList({ items }: { items: CustomerChartItem[] }) {
    const preview = items.slice(0, 4);

    if (preview.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-3 py-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                Nessun cliente da mostrare nella vista compatta.
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
            {preview.map((item) => (
                <div
                    key={item.key}
                    className="min-w-0 rounded-2xl border border-slate-200/70 bg-white/75 px-3 py-2 shadow-sm outline-none focus:ring-2 focus:ring-blue-500/40 dark:border-white/10 dark:bg-white/[0.05]"
                    data-tooltip-id="shipment-costs-tooltip"
                    data-tooltip-content={`${CUSTOMER_KPI_HELP.real} ${CUSTOMER_KPI_HELP.difference}`}
                    tabIndex={0}
                    aria-label={`${item.codiceCliente}, ${item.ragioneSociale}. Costo reale: ${eur.format(item.totaleReal)}. Scostamento: ${eur.format(item.totaleDifferenza)}. ${CUSTOMER_KPI_HELP.real} ${CUSTOMER_KPI_HELP.difference}`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                {item.codiceCliente}
                            </div>
                            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {item.ragioneSociale}
                            </div>
                        </div>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getDifferenceBadgeTone(item.totaleDifferenza)}`}>
                            {item.totaleDifferenza > 0 ? "+" : ""}
                            {eurCompact.format(item.totaleDifferenza)}
                        </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>REAL</span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                            {eurCompact.format(item.totaleReal)}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function ThirdCard({ extended, setExtended, filters, refreshRevision }: ThirdCardProps) {
    const [userContext] = useUserContext();
    const [topN, setTopN] = useState("10");

    const query = useMemo(() => toShippingCostsQuery(filters), [filters]);

    const fetchCustomersData = useCallback(
        async (abortController: AbortController) => {
            const response = await getCostiPerClienteData({
                query,
                abortController,
            });
            return Array.isArray(response?.items) ? response.items : [];
        },
        [query]
    );

    const { data: items, loading } = useShipmentAbortableLoader<CostiPerClienteItem[]>({
        enabled: Boolean(userContext?.token),
        initialData: [],
        fetcher: fetchCustomersData,
        refreshKey: refreshRevision,
        keepDataOnRefresh: true,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei KPI costi per cliente. Per favore contatta un tecnico.",
    });

    const chartData = useMemo<CustomerChartItem[]>(() => {
        const limit = Number.parseInt(topN, 10);
        const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 20;

        return items
            .map((item, index) => {
                const codiceCliente = trimText(item?.codice_cliente) || "-";
                const ragioneSociale = trimText(item?.ragione_sociale) || "-";
                const totaleReal = toFiniteNumber(item?.totale_real);
                const totaleFatturato = toFiniteNumber(item?.totale_ttras);
                const totaleDifferenza = toFiniteNumber(item?.totale_diff);

                return {
                    key: `${codiceCliente}-${index}`,
                    label: getCustomerLabel(codiceCliente, ragioneSociale),
                    codiceCliente,
                    ragioneSociale,
                    totaleReal,
                    totaleFatturato,
                    totaleOrdini: toFiniteNumber(item?.numero_ordini),
                    totaleDifferenza,
                    differenceRate: totaleFatturato !== 0 ? (totaleDifferenza / Math.abs(totaleFatturato)) * 100 : 0,
                };
            })
            .sort((left, right) => right.totaleReal - left.totaleReal)
            .slice(0, safeLimit);
    }, [items, topN]);

    const summary = useMemo<CustomerSummary>(() => {
        return chartData.reduce<CustomerSummary>(
            (acc, item) => ({
                totalReal: acc.totalReal + item.totaleReal,
                totalFatturato: acc.totalFatturato + item.totaleFatturato,
                totalDifferenza: acc.totalDifferenza + item.totaleDifferenza,
                totalOrdini: acc.totalOrdini + item.totaleOrdini,
                clientiAnalizzati: acc.clientiAnalizzati + 1,
                maxReal: Math.max(acc.maxReal, item.totaleReal),
            }),
            {
                totalReal: 0,
                totalFatturato: 0,
                totalDifferenza: 0,
                totalOrdini: 0,
                clientiAnalizzati: 0,
                maxReal: 0,
            }
        );
    }, [chartData]);

    const chartMinWidth = useMemo(() => {
        return Math.max(620, chartData.length * 36);
    }, [chartData.length]);

    const positiveDiff = summary.totalDifferenza > 0;
    const DifferenceIcon = positiveDiff ? TrendingUpIcon : TrendingDownIcon;

    return (
        <>
            {loading ? (
                <FDSkeleton className="min-h-[360px]" />
            ) : (
                <FDBox
                    pad="sm"
                    radius="2xl"
                    border
                    className={`overflow-hidden col-span-1 relative ${extended ? "min-h-[360px]" : "min-h-[150px]"}
                    border-neutral-200/80 bg-gradient-to-br from-white via-white to-neutral-50/80 dark:border-neutral-800 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-900/70`}
                    data-tour="shipment-reportClienti"
                >
                    <div className="pointer-events-none absolute inset-0 
                    bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_32%),radial-gradient(circle_at_top_right,rgba(20,184,166,0.12),transparent_28%)]" />

                    <div className="relative flex h-full flex-col gap-2.5">
                        <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="grid h-8 w-8 place-items-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10">
                                        <UsersIcon size={16} />
                                    </span>
                                    <div>
                                        <h3 className="text-lg font-semibold leading-tight text-slate-950 dark:text-white">
                                            Costi per cliente
                                        </h3>
                                        <p
                                            className="mt-0.5 hidden text-xs text-slate-500 outline-none dark:text-slate-400 xl:block"
                                            data-tooltip-id="shipment-costs-tooltip"
                                            data-tooltip-content={CUSTOMER_KPI_HELP.ranking}
                                            tabIndex={0}
                                        >
                                            Ranking clienti per costo logistico reale e confronto con fatturato trasporto.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                                {extended && (
                                    <FDSelect
                                        options={[...SHIPMENT_COSTS_TOP_N_OPTIONS]}
                                        value={topN}
                                        onChange={(value) => {
                                            const nextValue = typeof value === "string" ? value : "20";
                                            setTopN(nextValue || "20");
                                        }}
                                        clearable={false}
                                        size="sm"
                                        radius="md"
                                        className="!w-[86px]"
                                        placeholder="Top"
                                        dataTour="shipment-reportClienti-select"
                                    />
                                )}

                                <FDIconButton
                                    icon={extended ? <HideIcon /> : <ShowIcon />}
                                    onClick={() => setExtended(!extended)}
                                    variant="secondary"
                                    size="small"
                                    dataTooltipId="shipment-costs-tooltip"
                                    dataTooltipContent={extended ? "Nascondi grafico clienti" : "Mostra grafico clienti"}
                                    dataTour="shipment-reportClienti-hide"
                                />
                            </div>
                        </header>

                        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4" data-tour="shipment-reportClienti-overview">
                            <SummaryPill
                                icon={<ActivityIcon size={13} />}
                                label="Costo reale"
                                value={eurCompact.format(summary.totalReal)}
                                subValue={`${summary.clientiAnalizzati} clienti in vista`}
                                explanation={CUSTOMER_KPI_HELP.real}
                            />
                            <SummaryPill
                                icon={<ChartIcon size={13} />}
                                label="Fatturato"
                                value={eurCompact.format(summary.totalFatturato)}
                                subValue={`${integer.format(summary.totalOrdini)} ordini`}
                                explanation={`${CUSTOMER_KPI_HELP.revenue} ${CUSTOMER_KPI_HELP.orders}`}
                            />
                            <SummaryPill
                                icon={<DifferenceIcon size={13} />}
                                label="Scostamento"
                                value={`${summary.totalDifferenza > 0 ? "+" : ""}${eurCompact.format(summary.totalDifferenza)}`}
                                subValue={positiveDiff ? "costo sopra fatturato" : "fatturato in copertura"}
                                explanation={CUSTOMER_KPI_HELP.difference}
                            />
                            <SummaryPill
                                icon={<UsersIcon size={13} />}
                                label="Media cliente"
                                value={eurCompact.format(summary.clientiAnalizzati > 0 ? summary.totalReal / summary.clientiAnalizzati : 0)}
                                subValue="sul perimetro Top N"
                                explanation={CUSTOMER_KPI_HELP.average}
                            />
                        </section>

                        {extended ? (
                            <FDBox
                                color="neutral"
                                radius="lg"
                                className="min-h-[130px] flex-1 overflow-visible border border-slate-200/70 bg-slate-50/70 p-2 dark:border-white/10 dark:bg-white/[0.03]"
                                data-tour="shipment-reportClienti-chart"
                            >
                                {chartData.length === 0 ? (
                                    <EmptyChartState />
                                ) : (
                                    <div className="h-full overflow-x-auto overflow-y-hidden pr-1">
                                        <div style={{ height: "100%", minWidth: chartMinWidth }}>
                                            <ResponsiveContainer width="100%" height="100%" debounce={120}>
                                                <BarChart
                                                    data={chartData}
                                                    margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                                                    barCategoryGap={8}
                                                >
                                                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(148, 163, 184, 0.32)" />
                                                    <XAxis
                                                        type="category"
                                                        dataKey="label"
                                                        tickLine={false}
                                                        axisLine={false}
                                                        interval={0}
                                                        height={18}
                                                        tick={{ fontSize: 9, fill: "currentColor" }}
                                                        className="text-slate-500 dark:text-slate-400"
                                                    />
                                                    <YAxis
                                                        type="number"
                                                        tickLine={false}
                                                        axisLine={false}
                                                        tick={{ fontSize: 9, fill: "currentColor" }}
                                                        tickFormatter={(value) => eurCompact.format(toFiniteNumber(value))}
                                                        width={44}
                                                        className="text-slate-500 dark:text-slate-400"
                                                    />
                                                    <Tooltip content={CompactTooltip} isAnimationActive={false}
                                                        cursor={{ fill: "rgba(15, 23, 42, 0.06)" }} offset={8} />
                                                    <Bar
                                                        isAnimationActive={false}
                                                        dataKey="totaleReal"
                                                        name="Costo reale"
                                                        radius={[8, 8, 2, 2]}
                                                        maxBarSize={20}
                                                    >
                                                        {chartData.map((entry) => (
                                                            <Cell key={`real-${entry.key}`} fill={getBarColor(entry.totaleDifferenza)} />
                                                        ))}
                                                    </Bar>
                                                    <Bar
                                                        isAnimationActive={false}
                                                        dataKey="totaleFatturato"
                                                        name="Fatturato"
                                                        radius={[8, 8, 2, 2]}
                                                        fill="#94a3b8"
                                                        maxBarSize={20}
                                                    />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                )}
                            </FDBox>
                        ) : (
                            <CompactCustomerList items={chartData} />
                        )}

                        {extended && chartData.length > 0 && (
                            <footer className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                                        Costo reale
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-teal-500" />
                                        Costo con scostamento favorevole
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-slate-400" />
                                        Fatturato trasporto
                                    </span>
                                </div>

                                <span
                                    className={`font-semibold tabular-nums outline-none ${getDifferenceTone(summary.totalDifferenza)}`}
                                    data-tooltip-id="shipment-costs-tooltip"
                                    data-tooltip-content={CUSTOMER_KPI_HELP.difference}
                                    tabIndex={0}
                                    aria-label={`Differenza Top N: ${eur.format(summary.totalDifferenza)}. ${CUSTOMER_KPI_HELP.difference}`}
                                >
                                    Differenza Top N: {summary.totalDifferenza > 0 ? "+" : ""}
                                    {eur.format(summary.totalDifferenza)}
                                </span>
                            </footer>
                        )}
                    </div>
                </FDBox>
            )}
        </>
    );
}

export default memo(ThirdCard, areShipmentKpiPropsEqual);
