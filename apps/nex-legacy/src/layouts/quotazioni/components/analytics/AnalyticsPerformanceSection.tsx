/**
 * KPI principali delle Analytics Quotazioni.
 * La gerarchia privilegia il valore e usa colore/icone solo come supporto semantico.
 */
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import {
    FiCheckCircle,
    FiChevronDown,
    FiChevronUp,
    FiDollarSign,
    FiFileText,
    FiTrendingUp,
} from "react-icons/fi";
import type { SummaryDrilldownTarget } from "../../types/analytics";
import type { AnalyticsPerformance } from "../../utils/analyticsPerformance";
import { AnalyticsPill, analyticsFormatters } from "./shared";

const DetailClosedIcon = FiChevronDown as React.FC<{ size?: number }>;
const DetailOpenIcon = FiChevronUp as React.FC<{ size?: number }>;
const FileIcon = FiFileText as React.FC<{ size?: number; className?: string }>;
const ClosedIcon = FiCheckCircle as React.FC<{ size?: number; className?: string }>;
const TrendIcon = FiTrendingUp as React.FC<{ size?: number; className?: string }>;
const ValueIcon = FiDollarSign as React.FC<{ size?: number; className?: string }>;

type PerformanceTarget = Extract<
    SummaryDrilldownTarget,
    | "createdQuotes"
    | "closedQuotes"
    | "winRate"
    | "closeRate"
    | "quotedValue"
    | "wonQuotedValue"
    | "linkedQuotedValue"
>;

type AnalyticsPerformanceSectionProps = {
    performance: AnalyticsPerformance;
    periodLabel: string;
    loading: boolean;
    activeTarget: SummaryDrilldownTarget | null;
    onOpenMetric: (target: PerformanceTarget) => void;
};

const performanceCardClassName =
    "group relative min-h-[154px] overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md";

function MetricAction({
    label,
    active,
    onClick,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
}) {
    return (
        <FDIconButton
            icon={active ? <DetailOpenIcon size={17} /> : <DetailClosedIcon size={17} />}
            size="small"
            rounded="lg"
            variant={active ? "primary" : "outline"}
            onClick={onClick}
            ariaLabel={`${active ? "Chiudi" : "Apri"} il dettaglio ${label.toLowerCase()}`}
            dataTooltipId="general-quotations-tooltip"
            dataTooltipContent={`${active ? "Chiude" : "Apre"} il dettaglio ${label.toLowerCase()}`}
        />
    );
}

function OutcomeValue({ label, value, tone }: { label: string; value: string; tone: string }) {
    return (
        <div className="min-w-0 px-2 first:pl-0 last:pr-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400 dark:text-neutral-500">
                {label}
            </p>
            <p className={`mt-1 text-sm font-extrabold ${tone}`}>{value}</p>
        </div>
    );
}

function MetricIcon({
    children,
    tone,
}: {
    children: React.ReactNode;
    tone: "info" | "success" | "purple";
}) {
    const classes =
        tone === "success"
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
            : tone === "purple"
                ? "bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                : "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300";
    return (
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${classes}`}>
            {children}
        </span>
    );
}

export function AnalyticsPerformanceSection({
    performance,
    periodLabel,
    loading,
    activeTarget,
    onOpenMetric,
}: AnalyticsPerformanceSectionProps) {
    return (
        <section className="min-w-0" aria-labelledby="analytics-performance-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2
                            id="analytics-performance-title"
                            className="text-lg font-extrabold tracking-tight text-neutral-950 dark:text-neutral-50"
                        >
                            Performance complessiva
                        </h2>
                        {loading && <AnalyticsPill tone="neutral">Aggiornamento</AnalyticsPill>}
                    </div>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                        Volume, risultati commerciali e valore economico nello stesso colpo d'occhio.
                    </p>
                </div>
                {/* <AnalyticsPill tone="neutral">{periodLabel || "Intervallo attuale"}</AnalyticsPill> */}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
                <article
                    className={`${performanceCardClassName} border-sky-200/80 bg-white dark:border-sky-500/20 dark:bg-neutral-950/70`}
                >
                    <FDBox
                        variant="ghost"
                        asMotion
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16 }}
                        className="flex h-full flex-col p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <MetricIcon tone="info">
                                <FileIcon size={20} />
                            </MetricIcon>
                            <MetricAction
                                label="Quotazioni create"
                                active={activeTarget === "createdQuotes"}
                                onClick={() => onOpenMetric("createdQuotes")}
                            />
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400">
                            Quotazioni create
                        </p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-sky-800 dark:text-sky-300">
                            {analyticsFormatters.integer(performance.createdQuotes)}
                        </p>
                        <p className="mt-auto pt-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                            {analyticsFormatters.integer(performance.pendingQuotes)} ancora pendenti
                        </p>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} border-emerald-200/80 bg-white dark:border-emerald-500/20 dark:bg-neutral-950/70`}
                >
                    <FDBox
                        variant="ghost"
                        asMotion
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16 }}
                        className="flex h-full flex-col p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <MetricIcon tone="success">
                                <ClosedIcon size={20} />
                            </MetricIcon>
                            <MetricAction
                                label="Quotazioni chiuse"
                                active={activeTarget === "closedQuotes"}
                                onClick={() => onOpenMetric("closedQuotes")}
                            />
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400">
                            Quotazioni chiuse
                        </p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-800 dark:text-emerald-300">
                            {analyticsFormatters.integer(performance.closedQuotes)}
                        </p>
                        <div className="mt-auto grid grid-cols-3 divide-x divide-neutral-200/80 pt-3 dark:divide-neutral-800">
                            <OutcomeValue
                                label="OK"
                                value={analyticsFormatters.integer(performance.okQuotes)}
                                tone="text-emerald-700 dark:text-emerald-300"
                            />
                            <OutcomeValue
                                label="KO"
                                value={analyticsFormatters.integer(performance.koQuotes)}
                                tone="text-rose-700 dark:text-rose-300"
                            />
                            <OutcomeValue
                                label="Annullate"
                                value={analyticsFormatters.integer(performance.cancelledQuotes)}
                                tone="text-neutral-700 dark:text-neutral-300"
                            />
                        </div>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} border-violet-200/70 bg-white dark:border-violet-500/20 dark:bg-neutral-950/70`}
                >
                    <FDBox
                        variant="ghost"
                        asMotion
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16 }}
                        className="flex h-full flex-col p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <MetricIcon tone="purple">
                                <TrendIcon size={20} />
                            </MetricIcon>
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400">
                            Efficacia commerciale
                        </p>
                        <div className="mt-2 grid grid-cols-2 divide-x divide-neutral-200 dark:divide-neutral-800">
                            <div className="pr-3">
                                <div className="flex items-center justify-between gap-1">
                                    <p className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                                        {analyticsFormatters.percent(performance.winRate)}
                                    </p>
                                    <MetricAction
                                        label="Win rate"
                                        active={activeTarget === "winRate"}
                                        onClick={() => onOpenMetric("winRate")}
                                    />
                                </div>
                                <p className="mt-1 text-[11px] font-medium text-neutral-500">Win rate</p>
                            </div>
                            <div className="pl-3">
                                <div className="flex items-center justify-between gap-1">
                                    <p className="text-xl font-extrabold text-amber-700 dark:text-amber-300">
                                        {analyticsFormatters.percent(performance.closeRate)}
                                    </p>
                                    <MetricAction
                                        label="Tasso di chiusura"
                                        active={activeTarget === "closeRate"}
                                        onClick={() => onOpenMetric("closeRate")}
                                    />
                                </div>
                                <p className="mt-1 text-[11px] font-medium text-neutral-500">Tasso di chiusura</p>
                            </div>
                        </div>
                        <p className="mt-auto pt-3 text-[11px] text-neutral-400 dark:text-neutral-500">
                            OK sugli esiti · chiuse sulle create
                        </p>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} border-emerald-200/80 bg-white dark:border-emerald-500/20 dark:bg-neutral-950/70`}
                >
                    <FDBox
                        variant="ghost"
                        asMotion
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16 }}
                        className="flex h-full flex-col p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <MetricIcon tone="success">
                                <ValueIcon size={20} />
                            </MetricIcon>
                            <MetricAction
                                label="Valore economico"
                                active={
                                    activeTarget !== null &&
                                    ["quotedValue", "wonQuotedValue", "linkedQuotedValue"].includes(activeTarget)
                                }
                                onClick={() => onOpenMetric("wonQuotedValue")}
                            />
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500 dark:text-neutral-400">
                            Valore economico
                        </p>
                        <p className="mt-1 truncate text-2xl font-extrabold tracking-tight text-emerald-800 dark:text-emerald-300">
                            {analyticsFormatters.currency(performance.wonQuotedValue)}
                        </p>
                        <p className="mt-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                            Valore vinto
                        </p>
                        <p className="mt-auto pt-3 text-[11px] text-neutral-400 dark:text-neutral-500">
                            Valore quotato e collegato nel dettaglio
                        </p>
                    </FDBox>
                </article>
            </div>
        </section>
    );
}
