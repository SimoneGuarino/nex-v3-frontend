import { FDButton } from "@nex/fd-ui";
import { SidePanelShell } from "@nex/fd-ui";
import { useEffect } from "react";
import type {
    AnalyticsSectionError,
    SummaryDrilldownResponse,
    SummaryDrilldownTarget,
} from "../../types/analytics";
import { formatAnalyticsPeriodLabel } from "../../utils/analytics";
import type { AnalyticsPerformance } from "../../utils/analyticsPerformance";
import {
    AnalyticsErrorMessage,
    AnalyticsMetricCard,
    AnalyticsNotice,
    AnalyticsPill,
    analyticsFormatters,
} from "./shared";
import {
    AnalyticsEconomicSummary,
    isEconomicDrilldownTarget,
    type EconomicDrilldownTarget,
} from "./AnalyticsEconomicSummary";
import {
    AnalyticsDrilldownTimeseries,
    formatAnalyticsDrilldownValue,
} from "./AnalyticsDrilldownTimeseries";

type AnalyticsDrilldownTrayProps = {
    loading: boolean;
    error: AnalyticsSectionError | null;
    data: SummaryDrilldownResponse | null;
    requestedTarget: SummaryDrilldownTarget;
    economicPerformance: AnalyticsPerformance;
    onOpenEconomicMetric: (target: EconomicDrilldownTarget) => void;
    onRetry: () => void;
    onOpenQuotation: (quotationId: string) => void;
    onClose: () => void;
};

// Lo scroll appartiene al SidePanelShell: un secondo overflow interno renderebbe la rotella imprevedibile.
const drilldownTrayBodyClassName = "pr-1";

/** Dimensioni adattive usate per non comprimere grafici o schede articolate. */
type DrilldownPanelSize = "compact" | "wide" | "record";

/** Associa ogni contenuto alla larghezza minima realmente utile. */
const drilldownPanelWidthClasses: Record<DrilldownPanelSize, string> = {
    compact: "sm:max-w-[500px]",
    wide: "sm:max-w-[720px]",
    record: "sm:max-w-[820px]",
};

type DrilldownPanelPresentation = {
    title: string;
    size: DrilldownPanelSize;
};

// Ogni target conserva la stessa intestazione e larghezza dal caricamento fino alla risposta finale.
const drilldownPanelPresentations: Record<SummaryDrilldownTarget, DrilldownPanelPresentation> = {
    createdQuotes: { title: "Quotazioni create", size: "wide" },
    closedQuotes: { title: "Quotazioni chiuse", size: "wide" },
    winRate: { title: "Win rate", size: "wide" },
    closeRate: { title: "Tasso di chiusura", size: "wide" },
    quotedValue: { title: "Valore economico", size: "wide" },
    wonQuotedValue: { title: "Valore economico", size: "wide" },
    linkedQuotedValue: { title: "Valore economico", size: "wide" },
    topCustomer: { title: "Top cliente", size: "wide" },
    highestQuotation: { title: "Quotazione di maggior valore", size: "record" },
};

/** Restituisce la presentazione stabile della shell per il target richiesto. */
function getDrilldownPanelPresentation(target: SummaryDrilldownTarget): DrilldownPanelPresentation {
    return drilldownPanelPresentations[target];
}

/** Racchiude ogni stato del drilldown nello stesso pannello accessibile e richiudibile. */
function DrilldownSidePanel({
    title,
    size = "compact",
    onClose,
    children,
}: {
    title: string;
    size?: DrilldownPanelSize;
    onClose: () => void;
    children: React.ReactNode;
}) {
    return (
        <div
            className="fixed inset-0 z-[120] flex justify-end bg-neutral-950/50 p-2 backdrop-blur-[2px] sm:p-3"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className={`h-full w-full ${drilldownPanelWidthClasses[size]}`} role="dialog" aria-modal="true" aria-label={title}>
                <SidePanelShell title={title} onClose={onClose} bodyClassName="bg-neutral-50/95 dark:bg-neutral-950/80">
                    {children}
                </SidePanelShell>
            </div>
        </div>
    );
}

/** Mantiene stabile la shell del drilldown e orchestra i suoi stati e contenuti. */
export function AnalyticsDrilldownTray({
    loading,
    error,
    data,
    requestedTarget,
    economicPerformance,
    onOpenEconomicMetric,
    onRetry,
    onOpenQuotation,
    onClose,
}: AnalyticsDrilldownTrayProps) {
    useEffect(() => {
        // Escape offre una seconda modalità di chiusura oltre al pulsante e al backdrop.
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        // Il listener esiste soltanto mentre il pannello è montato.
        window.addEventListener("keydown", handleKeyDown);
        // La pulizia evita di accumulare listener dopo aperture ripetute.
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    // La presentazione segue la richiesta, quindi non cambia fra loading, errore e risposta disponibile.
    const panelPresentation = getDrilldownPanelPresentation(requestedTarget);

    if (loading && !data) {
        return (
            <DrilldownSidePanel title={panelPresentation.title} size={panelPresentation.size} onClose={onClose}>
                <AnalyticsNotice
                    kind="loading"
                    title="Caricamento dettaglio"
                    message="Sto preparando il dettaglio richiesto."
                    compact
                />
            </DrilldownSidePanel>
        );
    }

    if (error?.status === 403) {
        return (
            <DrilldownSidePanel title={panelPresentation.title} size={panelPresentation.size} onClose={onClose}>
                <AnalyticsNotice
                    kind="unauthorized"
                    title="Dettaglio non disponibile"
                    message="Questa vista di dettaglio non e disponibile con il tuo profilo."
                    compact
                />
            </DrilldownSidePanel>
        );
    }

    if (error) {
        return (
            <DrilldownSidePanel title={panelPresentation.title} size={panelPresentation.size} onClose={onClose}>
                <AnalyticsErrorMessage
                    error={error}
                    onRetry={onRetry}
                    retryTooltipContent="Riprova il caricamento del dettaglio analytics"
                />
            </DrilldownSidePanel>
        );
    }

    if (!data) return null;

    const periodLabel = formatAnalyticsPeriodLabel(data.period.from, data.period.to);
    const economicTarget = isEconomicDrilldownTarget(data.target) ? data.target : null;
    const highestQuotationRecord = data.detailType === "record" && data.record.recordType === "highestQuotation"
        ? data.record
        : null;
    return (
        <DrilldownSidePanel title={economicTarget ? panelPresentation.title : data.title} size={panelPresentation.size} onClose={onClose}>
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-white/70 p-4 lg:flex-row lg:items-start lg:justify-between dark:border-neutral-800 dark:bg-neutral-900/40">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <AnalyticsPill tone="neutral">{periodLabel || "Intervallo attuale"}</AnalyticsPill>
                        </div>
                        {data.summary.helper && (
                            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                                {data.summary.helper}
                            </p>
                        )}
                    </div>

                    {/* I record completi mostrano gia il valore principale e non necessitano di una seconda Sintesi. */}
                    {!economicTarget && data.detailType !== "record" && typeof data.summary.primaryValue !== "undefined" && (
                        <div className="min-w-[180px] rounded-2xl border border-neutral-200/80 bg-white/90 px-4 py-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
                            <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                                {"meta" in data && data.meta ? data.meta.primaryLabel : "Valore principale"}
                            </p>
                            <p className="mt-2 text-2xl font-extrabold text-neutral-950 dark:text-neutral-50">
                                {"meta" in data && data.meta
                                    ? formatAnalyticsDrilldownValue(data.summary.primaryValue, data.meta.primaryFormat)
                                    : String(data.summary.primaryValue)}
                            </p>
                        </div>
                    )}
                </div>

                <div className={drilldownTrayBodyClassName}>
                    <div className="flex flex-col gap-4">
                        {economicTarget && (
                            <AnalyticsEconomicSummary
                                performance={economicPerformance}
                                activeTarget={economicTarget}
                                onOpenMetric={onOpenEconomicMetric}
                            />
                        )}
                        {data.detailType === "timeseries" && (
                            <AnalyticsDrilldownTimeseries target={data.target} period={data.period} items={data.items} meta={data.meta} />
                        )}

                        {data.detailType === "record" && data.record.recordType === "topCustomer" && (
                            <>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                    <AnalyticsMetricCard
                                        label="Cliente"
                                        value={data.record.customerLabel}
                                        helper={data.record.customerCode}
                                        tone="info"
                                    />
                                    <AnalyticsMetricCard
                                        label="Quotazioni"
                                        value={analyticsFormatters.integer(data.record.quotations)}
                                        helper={`${analyticsFormatters.integer(data.record.okQuotes)} OK`}
                                        tone="neutral"
                                    />
                                    <AnalyticsMetricCard
                                        label="Win rate"
                                        value={analyticsFormatters.percent(data.record.winRate)}
                                        helper="Su tutte le quotazioni del cliente"
                                        tone="success"
                                    />
                                    <AnalyticsMetricCard
                                        label="Valore vinto"
                                        value={analyticsFormatters.currency(data.record.wonQuotedValue)}
                                        helper={analyticsFormatters.currency(data.record.quotedValue)}
                                        tone="warning"
                                    />
                                </div>

                                {data.items && data.meta && data.items.length > 0 && (
                                    <AnalyticsDrilldownTimeseries target={data.target} period={data.period} items={data.items} meta={data.meta} />
                                )}
                            </>
                        )}

                        {highestQuotationRecord && (
                            <div className="rounded-3xl border border-neutral-200/80 bg-white/90 p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950/70">
                                <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {highestQuotationRecord.progNum !== null && (
                                                <AnalyticsPill tone="info">ID {String(highestQuotationRecord.progNum).padStart(4, "0")}</AnalyticsPill>
                                            )}
                                            <AnalyticsPill tone="neutral">{highestQuotationRecord.tipologia.replaceAll("_", " ")}</AnalyticsPill>
                                        </div>
                                        <h5 className="mt-3 text-lg font-extrabold text-neutral-950 dark:text-neutral-50">
                                            {highestQuotationRecord.title || "Quotazione senza titolo"}
                                        </h5>
                                        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-neutral-600 dark:text-neutral-300">
                                            <p><span className="font-semibold text-neutral-950 dark:text-neutral-50">Cliente:</span> {highestQuotationRecord.customerLabel}</p>
                                            <p><span className="font-semibold text-neutral-950 dark:text-neutral-50">Agente:</span> {highestQuotationRecord.agentLabel}</p>
                                            {highestQuotationRecord.buyerLabel && (
                                                <p><span className="font-semibold text-neutral-950 dark:text-neutral-50">Buyer:</span> {highestQuotationRecord.buyerLabel}</p>
                                            )}
                                            <p><span className="font-semibold text-neutral-950 dark:text-neutral-50">Data:</span> {new Date(highestQuotationRecord.createdAt).toLocaleDateString("it-IT")}</p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-sky-200/70 bg-gradient-to-br from-white via-sky-50 to-sky-100/60 p-4 dark:border-sky-500/20 dark:from-neutral-950 dark:via-sky-950/20 dark:to-neutral-900">
                                        <div>
                                            <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                                                Valore quotato
                                            </p>
                                            <p className="mt-2 text-3xl font-extrabold text-sky-800 dark:text-sky-300">
                                                {analyticsFormatters.currency(highestQuotationRecord.quotedValue)}
                                            </p>
                                        </div>
                                        <FDButton
                                            size="small"
                                            radius="md"
                                            color="primary"
                                            onClick={() => onOpenQuotation(highestQuotationRecord.quotationId)}
                                            dataTooltipId="general-quotations-tooltip"
                                            dataTooltipContent="Apre il dettaglio completo della quotazione"
                                        >
                                            Apri quotazione
                                        </FDButton>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DrilldownSidePanel>
    );
}
