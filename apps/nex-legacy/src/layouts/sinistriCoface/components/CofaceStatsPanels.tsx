import React from "react";
import { FDButton } from "@nex/fd-ui";
import { BiHide, BiShow } from "react-icons/bi";
import type { CofaceTotals } from "../types";
import { formatCurrency, formatNumber } from "../utils";
import { FDBox } from "@nex/fd-ui";
// tour system
import { useTour } from "tour/TourProvider";
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";


// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const BiHideIcon = BiHide as React.FC<{ size?: number; className?: string }>;
const BiShowIcon = BiShow as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type CofaceStatsPanelsProps = {
    totals: CofaceTotals | null;
    loading: boolean;
    yearsLabel: string;
    showCharts: boolean;
    onToggleCharts: () => void;
    dataTour?: string;
};


// ——————————————————————————————————————————————————————————
// SUB COMPONENTS
// ——————————————————————————————————————————————————————————
/**
 * Skeleton usato durante il caricamento dei KPI aggregati.
 * @returns
 */
function StatSkeleton() {
    return (
        <div className="h-[118px] animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900" />
    );
};

/**
 * Card singola KPI con accent color dedicato.
 * @param props
 * @returns
 */
function StatCard(props: { label: string; value: string; accentClassName: string; dataTour?: string }) {
    const { label, value, accentClassName, dataTour } = props;

    return (
        <FDBox variant="gradient-simple" border={true} radius="xl" pad="md" fullWidth shadow="sm">
            <div className={`mb-3 h-1.5 w-16 rounded-full ${accentClassName}`} />
            <div className="text-xs uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
                {label}
            </div>
            <div className="mt-3 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                {value}
            </div>
        </FDBox>
    );
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Pannello KPI compatto con toggle visibilita dei grafici trend.
 * @returns
 */
export function CofaceStatsPanels({
    totals,
    loading,
    yearsLabel,
    showCharts,
    onToggleCharts,
}: CofaceStatsPanelsProps) {
    const stats = [
        {
            label: "Pratiche",
            value: formatNumber(totals?.totalClaims),
            accentClassName: "bg-sky-500",
        },
        {
            label: "Allegati",
            value: formatNumber(totals?.totalAttachments),
            accentClassName: "bg-indigo-500",
        },
        {
            label: "Insoluti",
            value: formatCurrency(totals?.unpaidCredit),
            accentClassName: "bg-amber-500",
        },
        {
            label: "Insoluti assicurati",
            value: formatCurrency(totals?.insuredCredit),
            accentClassName: "bg-cyan-500",
        },
        {
            label: "Indennizzi lordi",
            value: formatCurrency(totals?.grossCompensationExpected),
            accentClassName: "bg-violet-500",
        },
        {
            label: "Indennizzi netti",
            value: formatCurrency(totals?.netCompensationReceived),
            accentClassName: "bg-emerald-500",
        },
        {
            label: "Perdite",
            value: formatCurrency(totals?.losses),
            accentClassName: "bg-rose-500",
        },
        {
            label: "Recuperi",
            value: formatCurrency(totals?.recoveries),
            accentClassName: "bg-lime-500",
        },
    ];

    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.boxes;

    return (
        <section className="mb-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                        KPI operativi
                    </h2>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Snapshot cumulativo sul periodo di competenza {yearsLabel}
                    </p>
                </div>

                <FDButton
                    variant="outline"
                    color="neutral"
                    size="small"
                    rightIcon={showCharts ? <BiHideIcon /> : <BiShowIcon />}
                    onClick={onToggleCharts}
                    disabled={lockInteractions}
                >
                    {showCharts ? "Nascondi grafici" : "Mostra grafici"}
                </FDButton>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {loading
                    ? Array.from({ length: 8 }).map((_, index) => <StatSkeleton key={index} />)
                    : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
            </div>
        </section>
    );
}

export default CofaceStatsPanels;
