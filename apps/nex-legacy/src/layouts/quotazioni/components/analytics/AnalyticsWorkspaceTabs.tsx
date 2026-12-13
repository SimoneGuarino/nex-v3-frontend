import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import { FiBarChart2, FiCalendar, FiTag, FiUsers } from "react-icons/fi";
import { IoAnalytics, IoGridOutline } from "react-icons/io5";
import type { AnalyticsSectionKey } from "../../types/analytics";

const SummaryIcon = IoGridOutline as IconType;
const AgentsIcon = FiBarChart2 as IconType;
const BuyersIcon = FiUsers as IconType;
const BrandsIcon = FiTag as IconType;
const AnalyticsIcon = IoAnalytics as IconType;
const CalendarIcon = FiCalendar as IconType;

export type AnalyticsWorkspaceTab = {
    key: AnalyticsSectionKey;
    label: string;
    helper: string;
    count?: number;
};

type AnalyticsWorkspaceTabsProps = {
    tabs: AnalyticsWorkspaceTab[];
    active: AnalyticsSectionKey;
    periodLabel: string;
    onChange: (section: AnalyticsSectionKey) => void;
};

const tabIcons: Record<AnalyticsSectionKey, IconType> = {
    summary: SummaryIcon,
    agents: AgentsIcon,
    buyers: BuyersIcon,
    brands: BrandsIcon,
};

/**
 * Navigazione principale delle Analytics Quotazioni.
 * E l'unico elemento sticky del workspace: contiene soltanto la navigazione, mentre le azioni globali restano nella top-bar.
 */
export function AnalyticsWorkspaceTabs({
    tabs,
    active,
    periodLabel,
    onChange,
}: AnalyticsWorkspaceTabsProps) {
    const prefersReducedMotion = useReducedMotion();

    return (
        <FDBox
            variant="gradient-simple"
            border
            radius="xl"
            className="sticky top-0 z-30 mb-3 shrink-0 overflow-hidden border-neutral-200/90 bg-white/95 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-neutral-800 dark:bg-neutral-950/92"
        >
            {/* Intestazione Analytics */}
            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-neutral-400 dark:text-neutral-500">
                        Analytics
                    </p>

                    <div className="mt-1 flex items-center gap-2">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                            <AnalyticsIcon size={20} />
                        </span>

                        <div className="min-w-0 py-2">
                            <h1 className="truncate text-xl font-extrabold tracking-tight text-neutral-950 dark:text-neutral-50">
                                Quotazioni
                            </h1>

                            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 sm:text-sm">
                                Analizza performance commerciali, tempi e valore economico delle quotazioni.
                            </p>
                        </div>
                    </div>
                </div>

                {/* <div className="flex min-h-9 shrink-0 items-center gap-2 self-start px-3 text-sm font-semibold text-neutral-800 dark:text-neutral-100 sm:self-auto">
          <span className="inline-flex p-2 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CalendarIcon size={18} />
          </span>

  
          <span className="leading-none">{periodLabel}</span>
        </div> */}
                <div className="flex shrink-0 self-stretch items-start gap-2 px-3 font-semibold text-neutral-800 dark:text-neutral-100">
                    <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center justify-center rounded-md bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                <CalendarIcon size={20} />
                            </span>
                            <div>
                                <p className="leading-none mb-1 text-xs text-neutral-500 dark:text-neutral-400">
                                    Periodo interrogato
                                </p>
                                <p className="leading-none text-sm text-neutral-950 dark:text-neutral-50">
                                    {periodLabel}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Separatore e navigazione tab */}
            <div className="border-t border-neutral-200/90 px-1.5 pb-1.5 dark:border-neutral-800">
                <div className="flex min-w-0 items-stretch">
                    <div
                        role="tablist"
                        aria-label="Sezioni analytics quotazioni"
                        className="flex min-w-0 flex-1 items-stretch gap-1 overflow-x-auto"
                    >
                        {tabs.map((tab) => {
                            const selected = tab.key === active;
                            const Icon = tabIcons[tab.key];

                            return (
                                <div key={tab.key} className="relative min-w-[150px] shrink-0 sm:min-w-[170px]">
                                    {selected && (
                                        <motion.div
                                            layoutId="analytics-workspace-active-tab"
                                            className="absolute inset-x-3 top-0 z-20 h-0.5 rounded-full bg-emerald-500"
                                            transition={
                                                prefersReducedMotion
                                                    ? { duration: 0 }
                                                    : {
                                                        type: "spring",
                                                        stiffness: 420,
                                                        damping: 34,
                                                    }
                                            }
                                        />
                                    )}

                                    <FDButton
                                        asMotion={false}
                                        variant="text"
                                        color="transparent"
                                        radius="lg"
                                        role="tab"
                                        id={`analytics-tab-${tab.key}`}
                                        aria-selected={selected}
                                        aria-controls={`analytics-panel-${tab.key}`}
                                        onClick={() => onChange(tab.key)}
                                        className={`relative z-10 h-full w-full !justify-start !px-4 !pb-2.5 !pt-4  text-left transition-colors ${selected
                                                ? "text-neutral-950 dark:text-white"
                                                : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                            }`}
                                    >
                                        <span
                                            className={`mr-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${selected
                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                                                    : "bg-neutral-100 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400"
                                                }`}
                                        >
                                            <Icon size={17} />
                                        </span>

                                        <span className="min-w-0">
                                            <span className="flex items-center gap-2 text-sm font-bold">
                                                {tab.label}

                                                {typeof tab.count === "number" && tab.key !== "summary" && (
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${selected
                                                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                                                                : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300"
                                                            }`}
                                                    >
                                                        {tab.count}
                                                    </span>
                                                )}
                                            </span>

                                            <span className="mt-0.5 block max-w-[175px] truncate text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
                                                {tab.helper}
                                            </span>
                                        </span>
                                    </FDButton>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </FDBox>
    );
}

export default AnalyticsWorkspaceTabs;
