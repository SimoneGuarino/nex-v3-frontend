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
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] nex-op-muted">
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
            ? "nex-op-panel-success-bg nex-op-panel-success-text"
            : tone === "purple"
                ? "nex-op-profile-evolution-bg nex-op-profile-evolution-text"
                : "nex-op-panel-info-bg nex-op-info";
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
                            className="text-lg font-extrabold tracking-tight nex-op-text"
                        >
                            Performance complessiva
                        </h2>
                        {loading && <AnalyticsPill tone="neutral">Aggiornamento</AnalyticsPill>}
                    </div>
                    <p className="mt-1 text-sm nex-op-muted">
                        Volume, risultati commerciali e valore economico nello stesso colpo d'occhio.
                    </p>
                </div>
                {/* <AnalyticsPill tone="neutral">{periodLabel || "Intervallo attuale"}</AnalyticsPill> */}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
                <article
                    className={`${performanceCardClassName} nex-op-panel-info-border nex-op-panel-surface`}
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
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] nex-op-muted">
                            Quotazioni create
                        </p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight nex-op-info">
                            {analyticsFormatters.integer(performance.createdQuotes)}
                        </p>
                        <p className="mt-auto pt-3 text-xs font-medium nex-op-muted">
                            {analyticsFormatters.integer(performance.pendingQuotes)} ancora pendenti
                        </p>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} nex-op-panel-success-border nex-op-panel-surface`}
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
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] nex-op-muted">
                            Quotazioni chiuse
                        </p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight nex-op-panel-success-text">
                            {analyticsFormatters.integer(performance.closedQuotes)}
                        </p>
                        <div className="mt-auto grid grid-cols-3 divide-x nex-op-analytics-divider pt-3">
                            <OutcomeValue
                                label="OK"
                                value={analyticsFormatters.integer(performance.okQuotes)}
                                tone="nex-op-panel-success-text"
                            />
                            <OutcomeValue
                                label="KO"
                                value={analyticsFormatters.integer(performance.koQuotes)}
                                tone="nex-op-danger"
                            />
                            <OutcomeValue
                                label="Annullate"
                                value={analyticsFormatters.integer(performance.cancelledQuotes)}
                                tone="nex-op-secondary"
                            />
                        </div>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} nex-op-profile-evolution-border nex-op-panel-surface`}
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
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] nex-op-muted">
                            Efficacia commerciale
                        </p>
                        <div className="mt-2 grid grid-cols-2 divide-x nex-op-analytics-divider">
                            <div className="pr-3">
                                <div className="flex items-center justify-between gap-1">
                                    <p className="text-xl font-extrabold nex-op-panel-success-text">
                                        {analyticsFormatters.percent(performance.winRate)}
                                    </p>
                                    <MetricAction
                                        label="Win rate"
                                        active={activeTarget === "winRate"}
                                        onClick={() => onOpenMetric("winRate")}
                                    />
                                </div>
                                <p className="mt-1 text-[11px] font-medium nex-op-muted">Win rate</p>
                            </div>
                            <div className="pl-3">
                                <div className="flex items-center justify-between gap-1">
                                    <p className="text-xl font-extrabold nex-op-warning">
                                        {analyticsFormatters.percent(performance.closeRate)}
                                    </p>
                                    <MetricAction
                                        label="Tasso di chiusura"
                                        active={activeTarget === "closeRate"}
                                        onClick={() => onOpenMetric("closeRate")}
                                    />
                                </div>
                                <p className="mt-1 text-[11px] font-medium nex-op-muted">Tasso di chiusura</p>
                            </div>
                        </div>
                        <p className="mt-auto pt-3 text-[11px] nex-op-muted">
                            OK sugli esiti · chiuse sulle create
                        </p>
                    </FDBox>
                </article>

                <article
                    className={`${performanceCardClassName} nex-op-panel-success-border nex-op-panel-surface`}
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
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] nex-op-muted">
                            Valore economico
                        </p>
                        <p className="mt-1 truncate text-2xl font-extrabold tracking-tight nex-op-panel-success-text">
                            {analyticsFormatters.currency(performance.wonQuotedValue)}
                        </p>
                        <p className="mt-1 text-xs font-medium nex-op-muted">
                            Valore vinto
                        </p>
                        <p className="mt-auto pt-3 text-[11px] nex-op-muted">
                            Valore quotato e collegato nel dettaglio
                        </p>
                    </FDBox>
                </article>
            </div>
        </section>
    );
}
