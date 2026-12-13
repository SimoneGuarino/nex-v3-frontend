/**
 * Riepilogo completo dei valori economici mostrato nel pannello laterale Analytics.
 * Mantiene le metriche fuori dalla griglia principale e consente di cambiare il grafico senza perdere informazioni.
 */

import type { SummaryDrilldownTarget } from "../../types/analytics";
import type { AnalyticsPerformance } from "../../utils/analyticsPerformance";
import { AnalyticsMetricCard, analyticsFormatters } from "./shared";

export const ECONOMIC_DRILLDOWN_TARGETS = [
    "quotedValue",
    "wonQuotedValue",
    "linkedQuotedValue",
] as const satisfies readonly SummaryDrilldownTarget[];

export type EconomicDrilldownTarget = typeof ECONOMIC_DRILLDOWN_TARGETS[number];

/** Riconosce in un solo punto i target raccolti nel riepilogo economico. */
export function isEconomicDrilldownTarget(
    target: SummaryDrilldownTarget | null | undefined,
): target is EconomicDrilldownTarget {
    return ECONOMIC_DRILLDOWN_TARGETS.some((economicTarget) => economicTarget === target);
}

type AnalyticsEconomicSummaryProps = {
    performance: AnalyticsPerformance;
    activeTarget: EconomicDrilldownTarget;
    onOpenMetric: (target: EconomicDrilldownTarget) => void;
};

/** Mostra tutti i valori economici e permette di selezionare la serie temporale da approfondire. */
export function AnalyticsEconomicSummary({
    performance,
    activeTarget,
    onOpenMetric,
}: AnalyticsEconomicSummaryProps) {
    const metrics = [
        { target: "wonQuotedValue" as const, label: "Valore vinto", value: performance.wonQuotedValue, tone: "success" as const, helper: "Quotazioni concluse con esito OK" },
        { target: "quotedValue" as const, label: "Valore quotato", value: performance.quotedValue, tone: "info" as const, helper: "Valore economico complessivamente proposto" },
        { target: "linkedQuotedValue" as const, label: "Valore collegato", value: performance.linkedQuotedValue, tone: "warning" as const, helper: "Quotazioni collegate a un ordine" },
    ];

    return (
        <section aria-label="Riepilogo valori economici">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400">Composizione economica</h4>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Seleziona una metrica per aggiornare grafico e periodi.</p>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {metrics.map((metric) => {
                    const active = metric.target === activeTarget;
                    return (
                        <AnalyticsMetricCard
                            key={metric.target}
                            label={metric.label}
                            value={analyticsFormatters.currency(metric.value)}
                            helper={metric.helper}
                            tone={metric.tone}
                            interactive={!active}
                            expanded={active}
                            onClick={active ? undefined : () => onOpenMetric(metric.target)}
                            tooltipContent={active ? undefined : `Mostra l'andamento di ${metric.label.toLowerCase()}`}
                        />
                    );
                })}
            </div>
        </section>
    );
}
