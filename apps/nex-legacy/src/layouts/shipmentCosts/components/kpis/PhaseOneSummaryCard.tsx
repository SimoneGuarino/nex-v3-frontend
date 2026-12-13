/**
 * Riepiloga copertura AS400 e qualità del matching con lo stile dei KPI Costi.
 */
import { FDBox } from "@nex/fd-ui";
import { FDSkeleton } from "@nex/fd-ui";
import { useUserContext } from "context/UserContext";
import { memo, ReactNode, useCallback } from "react";
import {
    FiAlertCircle,
    FiBarChart2,
    FiCheckCircle,
    FiChevronDown,
    FiDatabase,
    FiEdit3,
    FiLink,
    FiPackage,
    FiPieChart,
    FiSlash,
} from "react-icons/fi";
import { ShipmentCostsFilters } from "../../filters";
import { getShipmentCostsSummary, ShipmentCostsSummary } from "../../fetchdata/summaryData";
import { useShipmentAbortableLoader } from "../../hooks/useShipmentAbortableLoader";

// Il valore iniziale mantiene stabile il contratto durante il primo rendering.
const EMPTY_SUMMARY: ShipmentCostsSummary = {
    totalInternalOrders: 0,
    matchedAutomaticOrders: 0,
    matchedManualOrders: 0,
    missingSupplierMatchOrders: 0,
    unconfiguredCarrierOrders: 0,
    supplierOrphanRows: 0,
    realCoverageRate: 0,
    integratedCarrierCoverageRate: 0,
};

const integer = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });

type MetricTone = "neutral" | "blue" | "emerald" | "amber" | "violet";

const METRIC_TONES: Record<MetricTone, { icon: string; value: string; surface: string }> = {
    neutral: {
        icon: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300",
        value: "text-slate-950 dark:text-white",
        surface: "border-slate-200/80 bg-white/75 dark:border-white/10 dark:bg-white/[0.04]",
    },
    blue: {
        icon: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
        value: "text-blue-800 dark:text-blue-200",
        surface: "border-blue-100 bg-blue-50/55 dark:border-blue-500/20 dark:bg-blue-500/[0.06]",
    },
    emerald: {
        icon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        value: "text-emerald-800 dark:text-emerald-200",
        surface: "border-emerald-100 bg-emerald-50/55 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]",
    },
    amber: {
        icon: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
        value: "text-amber-800 dark:text-amber-200",
        surface: "border-amber-100 bg-amber-50/55 dark:border-amber-500/20 dark:bg-amber-500/[0.06]",
    },
    violet: {
        icon: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
        value: "text-violet-800 dark:text-violet-200",
        surface: "border-violet-100 bg-violet-50/55 dark:border-violet-500/20 dark:bg-violet-500/[0.06]",
    },
};

/**
 * Mostra una singola misura con etichetta e icona, così il colore non è l'unico segnale.
 */
function SummaryMetric({
    label,
    value,
    // details permette al totale AS400 di mostrare la ripartizione senza creare nuove card indipendenti.
    details,
    helper,
    icon,
    tone,
}: {
    label: string;
    value: string;
    // Le altre misure omettono questo contenuto opzionale e mantengono il layout attuale.
    details?: ReactNode;
    helper: string;
    icon: ReactNode;
    tone: MetricTone;
}) {
    const classes = METRIC_TONES[tone];
    return (
        <div className={`rounded-2xl border p-3 ${classes.surface}`}>
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="min-h-8 text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-slate-500 dark:text-slate-400">
                        {label}
                    </p>
                    <div className="mt-1 flex flex-nowrap items-center gap-2">
                        <p className={`shrink-0 text-xl font-bold tabular-nums ${classes.value}`}>
                            {value}
                        </p>
                        {/* Il dettaglio condivide la riga del valore principale a cui si riferisce. */}
                        {details}
                    </div>
                </div>
                <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${classes.icon}`}>
                    {icon}
                </div>
            </div>
            <p className="mt-2 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
                {helper}
            </p>
        </div>
    );
}

/**
 * Carica e presenta tutte le misure additive previste dalla Fase 1.
 */
export function PhaseOneSummaryCard({
    filters,
    refreshRevision,
    isExpanded,
    setIsExpanded,
}: {
    filters: ShipmentCostsFilters;
    refreshRevision: number;
    isExpanded: boolean;
    setIsExpanded: (isExpanded: boolean) => void;
}) {
    const [userContext] = useUserContext();
    const fetcher = useCallback(
        (abortController: AbortController) =>
            getShipmentCostsSummary(filters, abortController),
        [filters]
    );
    const { data, loading, error } = useShipmentAbortableLoader<ShipmentCostsSummary>({
        enabled: Boolean(userContext?.token),
        initialData: EMPTY_SUMMARY,
        fetcher,
        refreshKey: refreshRevision,
        keepDataOnRefresh: true,
        fallbackErrorMessage:
            "Impossibile recuperare il riepilogo degli ordini interni. Contatta un tecnico.",
    });

    // Il totale Matched riunisce gli esiti automatici e quelli conclusi manualmente.
    const matchedOrders = data.matchedAutomaticOrders + data.matchedManualOrders;
    // Il totale Unmatched riunisce gli ordini senza riga corriere e quelli di vettori non configurati.
    const unmatchedOrders = data.missingSupplierMatchOrders + data.unconfiguredCarrierOrders;

    return (
        <FDBox
            radius="xl"
            border
            className="relative w-full overflow-hidden border-slate-200/80 bg-gradient-to-br from-white via-white to-blue-50/60 p-3 dark:border-white/10 dark:from-neutral-950 dark:via-neutral-950 dark:to-blue-950/25 lg:col-span-2"
            data-tour="shipment-phase-one-summary"
        >
            <div className="pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-24 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="relative flex flex-col gap-4">
                <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-950"
                    aria-expanded={isExpanded}
                    aria-controls="shipment-as400-statistics"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/20">
                        {FiPieChart({ "aria-hidden": true })}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                                Stato riconciliazione ordini AS400
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-500/15 dark:text-blue-200">
                                {FiBarChart2({ "aria-hidden": true })}
                                Statistiche del periodo
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Ordini riconciliati, ancora aperti e copertura dei corrieri nel periodo selezionato.
                        </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-300">
                        <span className="hidden sm:inline">{isExpanded ? "Nascondi" : "Mostra"}</span>
                        {FiChevronDown({
                            className: `text-lg transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`,
                            "aria-hidden": true,
                        })}
                    </span>
                </button>

                {isExpanded && (
                    <div id="shipment-as400-statistics">
                        {loading ? (
                            <FDSkeleton className="min-h-[290px] w-full" />
                        ) : error ? (
                            <div
                                role="status"
                                className="flex min-h-[190px] items-center justify-center rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-5 text-center dark:border-amber-500/30 dark:bg-amber-500/[0.06]"
                            >
                                <div>
                                    {FiAlertCircle({
                                        className: "mx-auto text-2xl text-amber-600 dark:text-amber-300",
                                        "aria-hidden": true,
                                    })}
                                    <p className="mt-2 text-sm font-bold text-amber-900 dark:text-amber-100">
                                        Riepilogo non disponibile
                                    </p>
                                    <p className="mt-1 text-xs text-amber-800/80 dark:text-amber-200/80">
                                        {error}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <section className="grid gap-2 md:grid-cols-3" aria-label="Indicatori principali">
                                    <SummaryMetric
                                        label="Ordini AS400 del periodo"
                                        value={integer.format(data.totalInternalOrders)}
                                        // I due badge rendono immediata la quadratura del totale mostrato sopra.
                                        details={(
                                            // Totale, Matched e Unmatched restano sulla stessa riga, nell'ordine richiesto.
                                            <div className="flex min-w-0 flex-nowrap items-center gap-1" aria-label="Ripartizione degli ordini AS400">
                                                {/* Matched somma riconciliazioni automatiche e manuali. */}
                                                <span className="whitespace-nowrap rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold tabular-nums text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
                                                    Matched {integer.format(matchedOrders)}
                                                </span>
                                                {/* Unmatched somma le due anomalie riferite agli ordini interni. */}
                                                <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold tabular-nums text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                                                    Unmatched {integer.format(unmatchedOrders)}
                                                </span>
                                            </div>
                                        )}
                                        helper="Comprende tutti gli ordini AS400 del periodo, riconciliati e non; esclude le righe corriere senza un ordine AS400."
                                        icon={FiPackage({ "aria-hidden": true })}
                                        tone="neutral"
                                    />
                                    <SummaryMetric
                                        label="Ordini riconciliati"
                                        value={`${percentage.format(data.realCoverageRate)}%`}
                                        helper="Ordini riconciliati ÷ ordini dei corrieri integrati × 100. Esclude i corrieri non configurati."
                                        icon={FiCheckCircle({ "aria-hidden": true })}
                                        tone="emerald"
                                    />
                                    <SummaryMetric
                                        label="Ordini confrontabili"
                                        value={`${percentage.format(data.integratedCarrierCoverageRate)}%`}
                                        helper="Ordini dei corrieri integrati ÷ totale ordini AS400 × 100."
                                        icon={FiLink({ "aria-hidden": true })}
                                        tone="neutral"
                                    />
                                </section>
                                <section className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5 pt-2" aria-label="Dettaglio esiti">
                                    <SummaryMetric
                                        label="Riconciliati automaticamente"
                                        value={integer.format(data.matchedAutomaticOrders)}
                                        helper="Ordini associati automaticamente alla relativa riga corriere."
                                        icon={FiCheckCircle({ "aria-hidden": true })}
                                        tone="emerald"
                                    />
                                    <SummaryMetric
                                        label="Riconciliati manualmente"
                                        value={integer.format(data.matchedManualOrders)}
                                        // Il testo include sia le associazioni a righe reali sia le compilazioni monetarie di Fase 2.
                                        helper="Ordini chiusi tramite associazione manuale o compilazione del costo REAL."
                                        icon={FiEdit3({ "aria-hidden": true })}
                                        tone="emerald"
                                    />
                                    <SummaryMetric
                                        label="Ordini senza riga corriere"
                                        value={integer.format(data.missingSupplierMatchOrders)}
                                        helper="Il corriere è integrato, ma non è stata trovata una riga compatibile."
                                        icon={FiAlertCircle({ "aria-hidden": true })}
                                        tone="amber"
                                    />
                                    <SummaryMetric
                                        label="Ordini non confrontabili"
                                        value={integer.format(data.unconfiguredCarrierOrders)}
                                        helper="Ordini di corrieri non configurati, per cui il matching non può essere eseguito."
                                        icon={FiSlash({ "aria-hidden": true })}
                                        tone="amber"
                                    />
                                    <SummaryMetric
                                        label="Righe corriere non abbinate"
                                        value={integer.format(data.supplierOrphanRows)}
                                        helper="Righe presenti nei file corriere senza un ordine AS400 corrispondente."
                                        icon={FiDatabase({ "aria-hidden": true })}
                                        tone="neutral"
                                    />
                                </section>
                            </>
                        )}
                    </div>
                )}
            </div>
        </FDBox>
    );
}

export default memo(PhaseOneSummaryCard);
