import { FDBox } from "@nex/fd-ui";
import { useUserContext } from "context/UserContext";
import React, { memo, useCallback, useMemo, type ReactNode } from "react";
import { getCostiPerAgenteData, type CostiPerAgenteItem } from "../../fetchdata/costiPerAgente";
import { FDButton } from "@nex/fd-ui";
import {
    RiArrowDownSLine,
    RiArrowUpSLine,
    RiBillLine,
    RiListCheck,
    RiMoneyEuroCircleLine,
    RiScales3Line,
    RiUserStarLine,
} from "react-icons/ri";
import { PiSquaresFour } from "react-icons/pi";
import { FDSkeleton } from "@nex/fd-ui";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { useShipmentAbortableLoader } from "../../hooks/useShipmentAbortableLoader";
import { toFiniteNumber } from "layouts/shipmentCosts/fetchdata/kpiShared";
import { areShipmentKpiPropsEqual } from "../../helpers/performance";
import AgentCommercialsDialog, { type AgentCommercialRow } from "../dialogs/AgentCommercialsDialog";

const SquareIcon = PiSquaresFour as React.FC<{ size?: number; className?: string }>;
const ListIcon = RiListCheck as React.FC<{ size?: number; className?: string }>;
const EuroIcon = RiMoneyEuroCircleLine as React.FC<{ size?: number; className?: string }>;
const BillIcon = RiBillLine as React.FC<{ size?: number; className?: string }>;
const ScaleIcon = RiScales3Line as React.FC<{ size?: number; className?: string }>;
const AgentIcon = RiUserStarLine as React.FC<{ size?: number; className?: string }>;
const ArrowUpIcon = RiArrowUpSLine as React.FC<{ size?: number; className?: string }>;
const ArrowDownIcon = RiArrowDownSLine as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface FirstCardProps {
    extended: boolean;
    filters: ShipmentCostsFilters;
    refreshRevision: number;
    hasCap: boolean;
    commercialsOpen: boolean
    setCommercialsOpen: (commercialsOpen: boolean) => void
}

interface Totals {
    totaleFatturato: number;
    totaleCostoEffettivo: number;
    totaleDifferenza: number;
}

type Tone = "neutral" | "blue" | "emerald" | "amber" | "rose";

const eur = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("it-IT", {
    style: "percent",
    maximumFractionDigits: 1,
});

const toneClasses: Record<Tone, {
    icon: string;
    pill: string;
    border: string;
    soft: string;
    value: string;
}> = {
    neutral: {
        icon: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
        pill: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
        border: "border-neutral-200 dark:border-neutral-800",
        soft: "from-neutral-50 to-white dark:from-neutral-900/80 dark:to-neutral-900/40",
        value: "text-neutral-950 dark:text-neutral-50",
    },
    blue: {
        icon: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
        pill: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
        border: "border-blue-100 dark:border-blue-500/20",
        soft: "from-blue-50/90 to-white dark:from-blue-500/10 dark:to-neutral-900/40",
        value: "text-blue-800 dark:text-blue-200",
    },
    emerald: {
        icon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        border: "border-emerald-100 dark:border-emerald-500/20",
        soft: "from-emerald-50/90 to-white dark:from-emerald-500/10 dark:to-neutral-900/40",
        value: "text-emerald-800 dark:text-emerald-200",
    },
    amber: {
        icon: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        pill: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        border: "border-amber-100 dark:border-amber-500/20",
        soft: "from-amber-50/90 to-white dark:from-amber-500/10 dark:to-neutral-900/40",
        value: "text-amber-800 dark:text-amber-200",
    },
    rose: {
        icon: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        pill: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        border: "border-rose-100 dark:border-rose-500/20",
        soft: "from-rose-50/90 to-white dark:from-rose-500/10 dark:to-neutral-900/40",
        value: "text-rose-800 dark:text-rose-200",
    },
};

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function getTotals(items: CostiPerAgenteItem[]): Totals {
    return items.reduce<Totals>(
        (acc, item) => ({
            totaleFatturato: acc.totaleFatturato + toFiniteNumber(item?.totale_fatturato),
            totaleCostoEffettivo: acc.totaleCostoEffettivo + toFiniteNumber(item?.totale_costo_effettivo),
            totaleDifferenza: acc.totaleDifferenza + toFiniteNumber(item?.totale_differenza),
        }),
        {
            totaleFatturato: 0,
            totaleCostoEffettivo: 0,
            totaleDifferenza: 0,
        }
    );
}

function getDifferenceTone(value: number): Tone {
    if (value > 0) return "emerald";
    if (value < 0) return "rose";
    return "neutral";
}

function compactCurrency(value: number): string {
    const safeValue = toFiniteNumber(value);
    const absoluteValue = Math.abs(safeValue);

    if (absoluteValue >= 1_000_000) return `${eur.format(safeValue / 1_000_000)} mln`;
    if (absoluteValue >= 1_000) return `${eur.format(safeValue / 1_000)} k`;
    return eur.format(safeValue);
}

function safeRatio(value: number, base: number): number {
    if (!Number.isFinite(value) || !Number.isFinite(base) || base === 0) return 0;
    return value / base;
}

function trimText(value: unknown): string {
    return String(value ?? "").trim();
}

function firstFiniteNumberOrNull(...values: unknown[]): number | null {
    for (const value of values) {
        const numericValue = Number(value);
        if (Number.isFinite(numericValue)) return numericValue;
    }
    return null;
}

function normalizePercentValue(value: unknown): number | null {
    const numericValue = firstFiniteNumberOrNull(value);
    if (numericValue === null) return null;

    return Math.abs(numericValue) > 1 ? numericValue / 100 : numericValue;
}

function getBusinessRevenue(item: CostiPerAgenteItem): number | null {
    return firstFiniteNumberOrNull(
        item?.fatturato,
        item?.totale_fatturato_business,
        item?.totale_fatturato_commerciale,
        item?.totale_venduto
    );
}

function getBusinessProfit(item: CostiPerAgenteItem): number | null {
    return firstFiniteNumberOrNull(
        item?.utile,
        item?.totale_utile,
        item?.utile_commerciale,
        item?.gross_profit
    );
}

function getBusinessMargin(item: CostiPerAgenteItem, revenue: number | null, profit: number | null): number | null {
    const margin = normalizePercentValue(
        item?.margine_percentuale ?? item?.marginePercentuale ?? item?.margine
    );

    if (margin !== null) return margin;
    if (revenue !== null && revenue !== 0 && profit !== null) return profit / revenue;
    return null;
}

function getAgentKey(item: CostiPerAgenteItem, index: number): string {
    return `${trimText(item?.cod_agente) || "agent"}-${index}`;
}

// ——————————————————————————————————————————————————————————
// SIDE COMPONENTS
// ——————————————————————————————————————————————————————————
interface MetricTileProps {
    title: string;
    value: string;
    helper: string;
    explanation?: string;
    icon: ReactNode;
    tone?: Tone;
    compact?: boolean;
}

const MetricTile = memo(function MetricTile({
    title,
    value,
    helper,
    explanation,
    icon,
    tone = "neutral",
    compact = false,
}: MetricTileProps) {
    const classes = toneClasses[tone];

    return (
        <div
            className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${classes.border} ${classes.soft}`}
            tabIndex={explanation ? 0 : undefined}
            aria-label={explanation ? `${title}: ${value}. ${explanation}` : undefined}
        >
            <div className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-white/60 blur-2xl dark:bg-white/5" />
            <div className={`relative transition-all duration-200 ${explanation ? "group-hover:-translate-y-2 group-hover:opacity-0 group-focus:-translate-y-2 group-focus:opacity-0" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                            {title}
                        </p>
                        <p className={`mt-1 truncate font-semibold leading-tight ${compact ? "text-lg" : "text-xl"} ${classes.value}`}>
                            {value}
                        </p>
                    </div>
                    <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${classes.icon}`}>
                        {icon}
                    </div>
                </div>
                <p className="relative mt-2 truncate text-[11px] text-neutral-500 dark:text-neutral-400">{helper}</p>
            </div>
            {explanation && (
                <div className="pointer-events-none absolute inset-0 flex translate-y-2 flex-col justify-center p-3 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus:translate-y-0 group-focus:opacity-100">
                    <p className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${classes.value}`}>
                        {title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-200">
                        {explanation}
                    </p>
                </div>
            )}
        </div>
    );
});

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function FirstCard({ extended, filters, refreshRevision, hasCap, commercialsOpen, setCommercialsOpen }: FirstCardProps) {
    const [userContext] = useUserContext();


    const query = useMemo(() => toShippingCostsQuery(filters), [filters]);

    const fetchAgentData = useCallback(
        async (abortController: AbortController) => {
            const response = await getCostiPerAgenteData({
                query,
                abortController,
            });
            return Array.isArray(response?.items) ? response.items : [];
        },
        [query]
    );

    const { data: items, loading } = useShipmentAbortableLoader<CostiPerAgenteItem[]>({
        enabled: Boolean(userContext?.token),
        initialData: [],
        fetcher: fetchAgentData,
        refreshKey: refreshRevision,
        keepDataOnRefresh: true,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei KPI costi per agente. Per favore contatta un tecnico.",
    });

    const totals = useMemo(() => getTotals(items), [items]);

    const agentRows = useMemo<AgentCommercialRow[]>(
        () =>
            items
                .map((item, index) => {
                    const fatturato = getBusinessRevenue(item);
                    const utile = getBusinessProfit(item);

                    return {
                        key: getAgentKey(item, index),
                        codAgente: trimText(item?.cod_agente) || "-",
                        nomeAgente: trimText(item?.nome_agente) || "-",
                        totaleDifferenza: toFiniteNumber(item?.totale_differenza),
                        fatturato,
                        utile,
                        marginePercentuale: getBusinessMargin(item, fatturato, utile),
                    };
                })
                .sort((left, right) => Math.abs(right.totaleDifferenza) - Math.abs(left.totaleDifferenza)),
        [items]
    );

    const maxAbsDifference = useMemo(
        () => Math.max(1, ...agentRows.map((agent) => Math.abs(agent.totaleDifferenza))),
        [agentRows]
    );

    const differenceTone = getDifferenceTone(totals.totaleDifferenza);
    const coverageRatio = safeRatio(totals.totaleCostoEffettivo, totals.totaleFatturato);


    if (loading) {
        return <FDSkeleton className={extended ? "min-h-[360px]" : "min-h-[150px]"} />;
    }

    return (
        <>
            <FDBox
                pad="sm"
                radius="2xl"
                border
                shadow="sm"
                data-tour="shipment-reportAgente"
                className={`overflow-clip col-span-1 border-neutral-200/80 bg-gradient-to-br from-white via-white to-neutral-50/80
                    dark:border-neutral-800 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-900/70 ${extended ? "min-h-[360px]" : "min-h-[150px]"}`}
            >
                <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-emerald-500/20 blur-3xl" />

                <div className="relative flex h-full min-h-0 flex-col gap-3">
                    <header className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/20">
                                <AgentIcon size={21} />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="truncate text-base font-semibold text-neutral-950 dark:text-neutral-50">
                                        Costi per agente
                                    </h3>
                                    <span className="hidden rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 sm:inline-flex">
                                        {agentRows.length} commerciali
                                    </span>
                                </div>
                                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                                    Sintesi REAL, stimato, fatturato e scostamento logistico
                                </p>
                            </div>
                        </div>

                        {extended && hasCap && (
                            <FDBox
                                color="neutral"
                                radius="2xl"
                                className="grid shrink-0 grid-cols-2 gap-1 bg-neutral-100/80 p-1 dark:bg-neutral-900/80"
                            >
                                <FDButton
                                    size="small"
                                    className="!m-0 !h-8 !w-8 !p-0"
                                    color="primary"
                                    radius="xl"
                                    dataTooltipId="shipment-costs-tooltip"
                                    dataTooltipContent="Vista riepilogo KPI"
                                    aria-label="Vista riepilogo KPI"
                                >
                                    <SquareIcon size={17} />
                                </FDButton>
                                <FDButton
                                    size="small"
                                    className="!m-0 !h-8 !w-8 !p-0"
                                    color="neutral"
                                    onClick={() => setCommercialsOpen(true)}
                                    radius="xl"
                                    dataTooltipId="shipment-costs-tooltip"
                                    dataTooltipContent="Apri vista commerciali"
                                    aria-label="Apri vista commerciali"
                                    dataTour="shipment-reportAgente-select"
                                >
                                    <ListIcon size={17} />
                                </FDButton>
                            </FDBox>
                        )}
                    </header>

                    {!extended ? (
                        <div className="relative grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <MetricTile
                                compact
                                title="REAL"
                                value={compactCurrency(totals.totaleCostoEffettivo)}
                                helper="Costo effettivo"
                                icon={<EuroIcon size={18} />}
                                tone="blue"
                            />
                            <MetricTile
                                compact
                                title="Diff."
                                value={compactCurrency(totals.totaleDifferenza)}
                                helper="Scostamento"
                                icon={totals.totaleDifferenza >= 0 ? <ArrowUpIcon size={18} /> : <ArrowDownIcon size={18} />}
                                tone={differenceTone}
                            />
                        </div>
                    ) : (
                        <div className="relative grid min-h-0 flex-1 grid-cols-2 gap-2">
                            <MetricTile
                                title="Fatturato"
                                value={eur.format(totals.totaleFatturato)}
                                helper="Totale TTRAS / addebiti cliente"
                                explanation="Rappresenta gli addebiti di trasporto applicati ai clienti. Calcolo: somma dei valori TTRAS degli ordini riconciliati."
                                icon={<BillIcon size={18} />}
                                tone="blue"
                            />
                            <MetricTile
                                title="Costo effettivo"
                                value={eur.format(totals.totaleCostoEffettivo)}
                                helper={`Incidenza REAL ${percentFormatter.format(coverageRatio)}`}
                                explanation="Rappresenta il costo realmente fatturato dai corrieri. Calcolo: somma dei valori REAL degli ordini riconciliati. Incidenza: costo effettivo ÷ fatturato × 100."
                                icon={<EuroIcon size={18} />}
                                tone="amber"
                            />
                            <MetricTile
                                title="Differenza"
                                value={eur.format(totals.totaleDifferenza)}
                                helper={totals.totaleDifferenza >= 0 ? "Margine logistico positivo" : "Scostamento da verificare"}
                                explanation="Rappresenta il margine logistico tra addebiti al cliente e costi del corriere. Calcolo: fatturato (TTRAS) − costo effettivo (REAL). Un valore positivo indica margine; uno negativo indica perdita."
                                icon={<ScaleIcon size={18} />}
                                tone={differenceTone}
                            />
                        </div>
                    )}
                </div>
            </FDBox>

            <AgentCommercialsDialog
                open={commercialsOpen}
                onClose={() => setCommercialsOpen(false)}
                rows={agentRows}
                maxAbsDifference={maxAbsDifference}
            />
        </>
    );
}

export default memo(FirstCard, areShipmentKpiPropsEqual);
