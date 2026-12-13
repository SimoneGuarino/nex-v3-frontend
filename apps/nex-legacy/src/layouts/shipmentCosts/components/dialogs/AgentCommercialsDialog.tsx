import { FDDialog } from "@nex/fd-ui";
import React, {
    memo,
    useDeferredValue,
    useEffect,
    useMemo,
    useState,
    type CSSProperties,
} from "react";
import { FixedSizeList as List, type ListChildComponentProps } from "react-window";
import {
    RiArrowDownSLine,
    RiArrowUpSLine,
    RiBarChartGroupedLine,
    RiCloseLine,
    RiInformationLine,
    RiMoneyEuroCircleLine,
    RiSearchLine,
    RiScales3Line,
    RiUserStarLine,
} from "react-icons/ri";
import { toFiniteNumber } from "layouts/shipmentCosts/fetchdata/kpiShared";

const AgentIcon = RiUserStarLine as React.FC<{ size?: number; className?: string }>;
const SearchIcon = RiSearchLine as React.FC<{ size?: number; className?: string }>;
const CloseIcon = RiCloseLine as React.FC<{ size?: number; className?: string }>;
const EuroIcon = RiMoneyEuroCircleLine as React.FC<{ size?: number; className?: string }>;
const ScaleIcon = RiScales3Line as React.FC<{ size?: number; className?: string }>;
const ChartIcon = RiBarChartGroupedLine as React.FC<{ size?: number; className?: string }>;
const InfoIcon = RiInformationLine as React.FC<{ size?: number; className?: string }>;
const ArrowUpIcon = RiArrowUpSLine as React.FC<{ size?: number; className?: string }>;
const ArrowDownIcon = RiArrowDownSLine as React.FC<{ size?: number; className?: string }>;

export interface AgentCommercialRow {
    key: string;
    codAgente: string;
    nomeAgente: string;
    totaleDifferenza: number;
    fatturato: number | null;
    utile: number | null;
    marginePercentuale: number | null;
}

interface AgentCommercialsDialogProps {
    open: boolean;
    onClose: () => void;
    rows: AgentCommercialRow[];
    maxAbsDifference: number;
}

type Tone = "neutral" | "blue" | "emerald" | "rose" | "amber";
type SortKey = "DIFFERENZA" | "FATTURATO" | "UTILE" | "MARGINE";

const eur = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const compactEur = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat("it-IT", {
    style: "percent",
    maximumFractionDigits: 1,
});

const toneClasses: Record<Tone, { pill: string; icon: string; bar: string; value: string; card: string }> = {
    neutral: {
        pill: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
        icon: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
        bar: "bg-neutral-400",
        value: "text-neutral-950 dark:text-neutral-50",
        card: "border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900/70",
    },
    blue: {
        pill: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
        icon: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
        bar: "bg-blue-500",
        value: "text-blue-800 dark:text-blue-200",
        card: "border-blue-100 bg-blue-50/70 dark:border-blue-500/20 dark:bg-blue-500/10",
    },
    emerald: {
        pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        icon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        bar: "bg-emerald-500",
        value: "text-emerald-800 dark:text-emerald-200",
        card: "border-emerald-100 bg-emerald-50/70 dark:border-emerald-500/20 dark:bg-emerald-500/10",
    },
    rose: {
        pill: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        icon: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        bar: "bg-rose-500",
        value: "text-rose-800 dark:text-rose-200",
        card: "border-rose-100 bg-rose-50/70 dark:border-rose-500/20 dark:bg-rose-500/10",
    },
    amber: {
        pill: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        icon: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        bar: "bg-amber-500",
        value: "text-amber-800 dark:text-amber-200",
        card: "border-amber-100 bg-amber-50/70 dark:border-amber-500/20 dark:bg-amber-500/10",
    },
};

function getDifferenceTone(value: number): Tone {
    if (value > 0) return "emerald";
    if (value < 0) return "rose";
    return "neutral";
}

function getValueTone(value: number | null): Tone {
    if (value === null) return "neutral";
    if (value > 0) return "emerald";
    if (value < 0) return "rose";
    return "neutral";
}

function getAgentDisplayName(agent: AgentCommercialRow): string {
    if (agent.nomeAgente && agent.nomeAgente !== "-") return agent.nomeAgente;
    return agent.codAgente || "-";
}

function getInitials(value: string): string {
    const chunks = value
        .split(" ")
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .slice(0, 2);

    if (chunks.length === 0) return "--";
    return chunks.map((chunk) => chunk[0]?.toUpperCase()).join("");
}

function formatCurrency(value: number | null, compact = false): string {
    if (value === null || !Number.isFinite(value)) return "N.D.";
    return compact ? compactEur.format(value) : eur.format(value);
}

function formatPercent(value: number | null): string {
    if (value === null || !Number.isFinite(value)) return "N.D.";
    return percentFormatter.format(value);
}

function hasValue(value: number | null): value is number {
    return value !== null && Number.isFinite(value);
}

function getMetricSum(rows: AgentCommercialRow[], selector: (row: AgentCommercialRow) => number | null): number | null {
    let hasAtLeastOneValue = false;
    const total = rows.reduce((acc, row) => {
        const value = selector(row);
        if (!hasValue(value)) return acc;
        hasAtLeastOneValue = true;
        return acc + value;
    }, 0);

    return hasAtLeastOneValue ? total : null;
}

function getWeightedMargin(rows: AgentCommercialRow[]): number | null {
    const revenue = getMetricSum(rows, (row) => row.fatturato);
    const profit = getMetricSum(rows, (row) => row.utile);

    if (hasValue(revenue) && revenue !== 0 && hasValue(profit)) {
        return profit / revenue;
    }

    const margins = rows.map((row) => row.marginePercentuale).filter(hasValue);
    if (margins.length === 0) return null;
    return margins.reduce((acc, value) => acc + value, 0) / margins.length;
}

function getDifferenceTooltip(agent?: AgentCommercialRow): string {
    const suffix = agent
        ? `\nCommerciale: ${getAgentDisplayName(agent)} (${agent.codAgente})`
        : "";

    return [
        "Somma differenza = Σ(totale_differenza) sulle righe riconciliate del periodo filtrato.",
        "Formula applicativa: Σ(addebito cliente / totale_fatturato - costo reale / totale_costo_effettivo).",
        "Campi attesi dal BE: totale_differenza, totale_fatturato, totale_costo_effettivo.",
        suffix,
    ]
        .filter(Boolean)
        .join("\n");
}

function sortRows(rows: AgentCommercialRow[], sortKey: SortKey): AgentCommercialRow[] {
    const sorted = [...rows];

    sorted.sort((left, right) => {
        if (sortKey === "FATTURATO") {
            return toFiniteNumber(right.fatturato) - toFiniteNumber(left.fatturato);
        }
        if (sortKey === "UTILE") {
            return toFiniteNumber(right.utile) - toFiniteNumber(left.utile);
        }
        if (sortKey === "MARGINE") {
            return toFiniteNumber(right.marginePercentuale) - toFiniteNumber(left.marginePercentuale);
        }
        return Math.abs(right.totaleDifferenza) - Math.abs(left.totaleDifferenza);
    });

    return sorted;
}

function filterRows(rows: AgentCommercialRow[], query: string): AgentCommercialRow[] {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return rows;

    return rows.filter((row) => {
        const name = getAgentDisplayName(row).toLowerCase();
        const code = row.codAgente.toLowerCase();
        return name.includes(normalizedQuery) || code.includes(normalizedQuery);
    });
}

function useCompactViewport(): boolean {
    const [compact, setCompact] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return undefined;
        const mediaQuery = window.matchMedia("(max-width: 680px)");
        const update = () => setCompact(mediaQuery.matches);
        update();

        if (typeof mediaQuery.addEventListener === "function") {
            mediaQuery.addEventListener("change", update);
            return () => mediaQuery.removeEventListener("change", update);
        }

        mediaQuery.addListener(update);
        return () => mediaQuery.removeListener(update);
    }, []);

    return compact;
}

function SummaryTile({
    label,
    value,
    helper,
    icon,
    tone = "neutral",
    tooltip,
}: {
    label: string;
    value: string;
    helper: string;
    icon: React.ReactNode;
    tone?: Tone;
    tooltip?: string;
}) {
    const classes = toneClasses[tone];

    return (
        <article
            className={`rounded-2xl border p-3 shadow-sm ${classes.card}`}
            data-tooltip-id={tooltip ? "shipment-costs-tooltip" : undefined}
            data-tooltip-content={tooltip}
        >
            <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate text-[0.65rem] font-bold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
                        {label}
                    </p>
                    <p className={`mt-1 truncate text-base font-extrabold leading-none ${classes.value}`}>
                        {value}
                    </p>
                </div>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${classes.icon}`}>
                    {icon}
                </span>
            </div>
            <p className="mt-2 truncate text-[0.72rem] font-medium text-neutral-500 dark:text-neutral-400">
                {helper}
            </p>
        </article>
    );
}

function SortButton({
    active,
    children,
    onClick,
}: {
    active: boolean;
    children: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-xl px-3 py-2 text-[0.72rem] font-bold transition-colors ${active
                ? "bg-neutral-950 text-white shadow-sm dark:bg-white dark:text-neutral-950"
                : "text-neutral-500 hover:bg-white hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                }`}
        >
            {children}
        </button>
    );
}

function MetricValue({
    label,
    value,
    tone = "neutral",
    compact = false,
    tooltip,
}: {
    label: string;
    value: string;
    tone?: Tone;
    compact?: boolean;
    tooltip?: string;
}) {
    const classes = toneClasses[tone];

    return (
        <div
            className="min-w-0"
            data-tooltip-id={tooltip ? "shipment-costs-tooltip" : undefined}
            data-tooltip-content={tooltip}
        >
            <p className="truncate text-[0.62rem] font-bold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                {label}
            </p>
            <p className={`mt-1 truncate font-extrabold leading-none ${compact ? "text-sm" : "text-[0.94rem]"} ${classes.value}`}>
                {value}
            </p>
        </div>
    );
}

function EmptyState() {
    return (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/80 px-5 text-center dark:border-neutral-700 dark:bg-neutral-900/60">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300">
                <AgentIcon size={24} />
            </div>
            <p className="mt-3 text-sm font-extrabold text-neutral-900 dark:text-neutral-100">
                Nessun commerciale trovato
            </p>
            <p className="mt-1 max-w-[360px] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Modifica la ricerca o allarga i filtri del pannello per visualizzare altri risultati.
            </p>
        </div>
    );
}

function CommercialRow({
    agent,
    maxAbsDifference,
    compact,
}: {
    agent: AgentCommercialRow;
    maxAbsDifference: number;
    compact: boolean;
}) {
    const differenceTone = getDifferenceTone(agent.totaleDifferenza);
    const differenceClasses = toneClasses[differenceTone];
    const profitTone = getValueTone(agent.utile);
    const marginTone = getValueTone(agent.marginePercentuale);
    const barWidth = Math.max(4, Math.round((Math.abs(agent.totaleDifferenza) / Math.max(1, maxAbsDifference)) * 100));
    const displayName = getAgentDisplayName(agent);
    const trendIcon = agent.totaleDifferenza >= 0 ? <ArrowUpIcon size={15} /> : <ArrowDownIcon size={15} />;

    return (
        <article className="h-full rounded-2xl border border-neutral-200/80 bg-white/90 p-3 shadow-sm transition-colors hover:bg-white dark:border-neutral-800 dark:bg-neutral-900/80 dark:hover:bg-neutral-900">
            <div className={`grid h-full min-w-0 items-center gap-3 ${compact ? "grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(180px,1.25fr)_repeat(4,minmax(96px,1fr))]"}`}>
                <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-xs font-extrabold ${differenceClasses.icon}`}>
                            {getInitials(displayName)}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-neutral-950 dark:text-neutral-50">
                                {displayName}
                            </p>
                            <p className="text-[0.7rem] font-semibold text-neutral-500 dark:text-neutral-400">
                                Cod. {agent.codAgente || "N.D."}
                            </p>
                        </div>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                        <div
                            className={`h-full rounded-full ${differenceClasses.bar}`}
                            style={{ width: `${barWidth}%` }}
                        />
                    </div>
                </div>

                <MetricValue
                    label="Differenza"
                    value={formatCurrency(agent.totaleDifferenza, true)}
                    tone={differenceTone}
                    tooltip={getDifferenceTooltip(agent)}
                />
                <MetricValue label="Fatturato" value={formatCurrency(agent.fatturato, true)} tone="blue" />
                <MetricValue label="Utile" value={formatCurrency(agent.utile, true)} tone={profitTone} />
                <MetricValue label="Margine" value={formatPercent(agent.marginePercentuale)} tone={marginTone} />
            </div>
        </article>
    );
}

interface VirtualizedRowData {
    rows: AgentCommercialRow[];
    maxAbsDifference: number;
    compact: boolean;
}

const VirtualizedCommercialRow = memo(function VirtualizedCommercialRow({
    index,
    style,
    data,
}: ListChildComponentProps<VirtualizedRowData>) {
    const rowStyle: CSSProperties = {
        ...style,
        paddingRight: 8,
        paddingBottom: 8,
    };

    return (
        <div style={rowStyle}>
            <CommercialRow
                agent={data.rows[index]}
                maxAbsDifference={data.maxAbsDifference}
                compact={data.compact}
            />
        </div>
    );
});

function DialogHeader({ visibleRows, totalRows, onClose }: { visibleRows: number; totalRows: number; onClose: () => void; }) {
    return (
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
            <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 text-base font-extrabold text-neutral-950 dark:text-neutral-50">
                        <AgentIcon className="text-blue-500" size={18} />
                        Commerciali
                    </span>
                    <span className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[0.66rem] font-extrabold uppercase tracking-[0.12em] text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        {visibleRows} / {totalRows}
                    </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Vista aggregata per commerciale con differenza logistica, fatturato, utile e margine.
                </p>
            </div>

            <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-rose-500 hover:text-white dark:bg-neutral-800 dark:text-neutral-300"
                aria-label="Chiudi vista commerciali"
                data-tour="shipment-reportAgente-close"
            >
                <CloseIcon size={18} />
            </button>
        </div>
    );
}

export function AgentCommercialsDialog({
    open,
    onClose,
    rows,
    maxAbsDifference,
}: AgentCommercialsDialogProps) {
    const [search, setSearch] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("DIFFERENZA");
    const deferredSearch = useDeferredValue(search);
    const compact = useCompactViewport();

    useEffect(() => {
        if (!open) {
            setSearch("");
            setSortKey("DIFFERENZA");
        }
    }, [open]);

    const visibleRows = useMemo(
        () => sortRows(filterRows(rows, deferredSearch), sortKey),
        [rows, deferredSearch, sortKey]
    );

    const totals = useMemo(() => {
        const difference = rows.reduce((acc, row) => acc + toFiniteNumber(row.totaleDifferenza), 0);
        const revenue = getMetricSum(rows, (row) => row.fatturato);
        const profit = getMetricSum(rows, (row) => row.utile);
        const margin = getWeightedMargin(rows);

        return { difference, revenue, profit, margin };
    }, [rows]);

    const itemData = useMemo<VirtualizedRowData>(
        () => ({ rows: visibleRows, maxAbsDifference, compact }),
        [visibleRows, maxAbsDifference, compact]
    );

    const itemSize = compact ? 146 : 94;
    const listHeight = compact ? 420 : 486;

    return (
        <>
            <FDDialog
                open={open}
                onClose={onClose}
                hideActions
                size="3xl"
                overflow={false}
                className="md:!max-w-[1040px] overflow-hidden"
                dataTour="shipment-reportAgente-dialog"
                title={<DialogHeader visibleRows={visibleRows.length} totalRows={rows.length} onClose={onClose} />}
            >
                <div className="flex max-h-[calc(90vh-88px)] min-h-0 flex-col gap-4 overflow-hidden">
                    <section className="rounded-3xl border border-neutral-200 bg-gradient-to-br from-white via-slate-50 to-blue-50/70 p-4 shadow-sm dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-blue-950/20">
                        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" data-tour="shipment-reportAgente-overview">
                            <SummaryTile
                                label="Differenza totale"
                                value={formatCurrency(totals.difference)}
                                helper="Somma scostamenti"
                                icon={<ScaleIcon size={18} />}
                                tone={getDifferenceTone(totals.difference)}
                                tooltip={getDifferenceTooltip()}
                            />
                            <SummaryTile
                                label="Fatturato"
                                value={formatCurrency(totals.revenue)}
                                helper="Nuovo campo BE"
                                icon={<EuroIcon size={18} />}
                                tone="blue"
                            />
                            <SummaryTile
                                label="Utile"
                                value={formatCurrency(totals.profit)}
                                helper="Nuovo campo BE"
                                icon={<ChartIcon size={18} />}
                                tone={getValueTone(totals.profit)}
                            />
                            <SummaryTile
                                label="Margine"
                                value={formatPercent(totals.margin)}
                                helper="Utile / fatturato"
                                icon={<InfoIcon size={18} />}
                                tone={getValueTone(totals.margin)}
                            />
                        </div>
                    </section>

                    <section data-tour="shipment-reportAgente-lista" className="flex min-w-0 flex-col gap-3 rounded-3xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-700 dark:bg-neutral-950/50">
                        <div className="flex min-w-0 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                            <label className="relative min-w-0 flex-1">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                                    <SearchIcon size={17} />
                                </span>
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Cerca commerciale o codice agente..."
                                    className="h-10 w-full rounded-2xl border border-neutral-200 bg-white pl-10 pr-3 text-sm font-semibold text-neutral-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                />
                            </label>

                            <div className="flex shrink-0 flex-wrap gap-1 rounded-2xl bg-white p-1 shadow-sm dark:bg-neutral-900">
                                <SortButton active={sortKey === "DIFFERENZA"} onClick={() => setSortKey("DIFFERENZA")}>
                                    Differenza
                                </SortButton>
                                <SortButton active={sortKey === "FATTURATO"} onClick={() => setSortKey("FATTURATO")}>
                                    Fatturato
                                </SortButton>
                                <SortButton active={sortKey === "UTILE"} onClick={() => setSortKey("UTILE")}>
                                    Utile
                                </SortButton>
                                <SortButton active={sortKey === "MARGINE"} onClick={() => setSortKey("MARGINE")}>
                                    Margine
                                </SortButton>
                            </div>
                        </div>

                        {!compact && visibleRows.length > 0 && (
                            <div className="grid grid-cols-[minmax(180px,1.25fr)_repeat(4,minmax(96px,1fr))] gap-3 px-3 text-[0.62rem] font-extrabold uppercase tracking-[0.16em] text-neutral-400 dark:text-neutral-500">
                                <span>Commerciale</span>
                                <span>Differenza</span>
                                <span>Fatturato</span>
                                <span>Utile</span>
                                <span>Margine</span>
                            </div>
                        )}

                        {visibleRows.length === 0 ? (
                            <EmptyState />
                        ) : (
                            <div className="min-h-0 overflow-hidden rounded-2xl">
                                <List
                                    height={Math.min(listHeight, Math.max(itemSize, visibleRows.length * itemSize))}
                                    width="100%"
                                    itemCount={visibleRows.length}
                                    itemSize={itemSize}
                                    itemData={itemData}
                                    overscanCount={6}
                                    className="[scrollbar-gutter:stable]"
                                >
                                    {VirtualizedCommercialRow}
                                </List>
                            </div>
                        )}
                    </section>
                </div>
            </FDDialog>
        </>
    );
}

export default memo(AgentCommercialsDialog);
