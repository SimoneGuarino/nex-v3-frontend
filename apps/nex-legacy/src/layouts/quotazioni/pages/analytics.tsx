import { FDSkeletonSwitch } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { AnalyticsAgentsSection } from "../components/analytics/AnalyticsAgentsSection";
import AnalyticsBrandsSection, {
    selectRankedBrands,
} from "../components/analytics/AnalyticsBrandsSection";
import AnalyticsBuyersSection from "../components/analytics/AnalyticsBuyersSection";
import AnalyticsOverview from "../components/analytics/AnalyticsOverview";
import {
    AnalyticsEntityCollectionSkeleton,
    AnalyticsOverviewSkeleton,
} from "../components/analytics/AnalyticsSectionSkeletons";
import {
    AnalyticsWorkspaceTabs,
    type AnalyticsWorkspaceTab,
} from "../components/analytics/AnalyticsWorkspaceTabs";
import { AnalyticsNotice, AnalyticsPanel, AnalyticsPill } from "../components/analytics/shared";
import type { UseQuotationAnalyticsResult } from "../hook/useQuotationAnalytics";
import type { AnalyticsSectionKey, AnalyticsSectionState } from "../types/analytics";
import { getAvailableAnalyticsSections } from "../utils/analyticsSectionState";

interface AnalyticsProps {
    analytics: UseQuotationAnalyticsResult;
    periodLabel: string;
    onOpenCustomerPanel: (customerCode: string) => void;
}

/** Restituisce lo skeleton coerente con il contenuto della sezione. */
function getSectionSkeleton(section: AnalyticsSectionKey) {
    return section === "summary" ? (
        <AnalyticsOverviewSkeleton />
    ) : (
        <AnalyticsEntityCollectionSkeleton />
    );
}

/** Decide se mostrare lo skeleton solo durante il primo caricamento utile della sezione. */
function isSectionWaiting(
    sectionState: AnalyticsSectionState<unknown>,
    interactionLoading: boolean
) {
    return (
        interactionLoading ||
        sectionState.loading ||
        (!sectionState.loaded &&
            !sectionState.data &&
            !sectionState.error &&
            !sectionState.unauthorized)
    );
}

/**
 * Workspace Analytics a navigazione orizzontale.
 * Una sola sezione rimane visibile per volta: il dato continua a essere caricato lazy
 * e viene mantenuto nella cache dell'hook, mentre il DOM resta leggero.
 */
export function Analytics({ analytics, periodLabel, onOpenCustomerPanel }: AnalyticsProps) {
    const [activeSection, setActiveSection] = useState<AnalyticsSectionKey>("summary");
    const [overviewBreakdownExpanded, setOverviewBreakdownExpanded] = useState(true);
    const prefersReducedMotion = useReducedMotion();

    const availableSectionKeys = useMemo<AnalyticsSectionKey[]>(
        () =>
            getAvailableAnalyticsSections({
                canAgent: analytics.capability.canAgent,
                canBuyer: analytics.capability.canBuyer,
                canViewBrands: analytics.capability.canViewBrands,
            }),
        [
            analytics.capability.canAgent,
            analytics.capability.canBuyer,
            analytics.capability.canViewBrands,
        ]
    );

    const tabs = useMemo<AnalyticsWorkspaceTab[]>(
        () =>
            availableSectionKeys.map((section) => {
                if (section === "agents") {
                    return {
                        key: section,
                        label: "Commerciale",
                        helper: "Agenti e tempi operativi",
                        count: analytics.agents.data?.items.length,
                    };
                }
                if (section === "buyers") {
                    return {
                        key: section,
                        label: "Buyer",
                        helper: "Completamento e conversione",
                        count: analytics.buyers.data?.items.length,
                    };
                }
                if (section === "brands") {
                    const totalBrands = analytics.brands.data?.items.length;
                    const rankedBrands = analytics.brands.data
                        ? selectRankedBrands(analytics.brands.data).length
                        : undefined;
                    return {
                        key: section,
                        label: "Brand",
                        helper:
                            typeof rankedBrands === "number" && typeof totalBrands === "number"
                                ? `${rankedBrands} classificati su ${totalBrands} · soglia ${analytics.appliedFilters.minRequestedRows}`
                                : `Conversione · soglia ${analytics.appliedFilters.minRequestedRows}`,
                        count: rankedBrands,
                    };
                }
                return {
                    key: section,
                    label: "Panoramica",
                    helper: "KPI, trend e pipeline",
                };
            }),
        [
            analytics.agents.data?.items.length,
            analytics.appliedFilters.minRequestedRows,
            analytics.brands.data,
            analytics.buyers.data?.items.length,
            availableSectionKeys,
        ]
    );

    const ensureSectionLoaded = analytics.ensureSectionLoaded;

    useEffect(() => {
        if (!availableSectionKeys.includes(activeSection)) {
            setActiveSection("summary");
            return;
        }
        void ensureSectionLoaded(activeSection);
    }, [activeSection, availableSectionKeys, ensureSectionLoaded]);

    if (!analytics.canRenderAnalytics) {
        return (
            <AnalyticsPanel
                title="Analisi Quotazioni"
                subtitle="Questa vista è disponibile solo per i profili abilitati."
            >
                <AnalyticsNotice
                    kind="unauthorized"
                    title="Accesso non disponibile"
                    message="Il tuo profilo non ha accesso al report quotazioni dedicato ai responsabili."
                />
            </AnalyticsPanel>
        );
    }

    const sectionState =
        activeSection === "summary"
            ? analytics.summary
            : activeSection === "agents"
                ? analytics.agents
                : activeSection === "buyers"
                    ? analytics.buyers
                    : analytics.brands;

    return (
        <div className="flex h-full min-h-0 flex-col pr-1 text-neutral-900 dark:text-gray-200">
            <AnalyticsWorkspaceTabs
                tabs={tabs}
                active={activeSection}
                periodLabel={periodLabel}
                onChange={setActiveSection}
            />

            {analytics.focusChips.length > 0 && (
                <FDBox
                    variant="soft"
                    color="warning"
                    radius="xl"
                    className="mb-3 flex flex-wrap items-center gap-2 border border-amber-200/70 px-4 py-2.5 dark:border-amber-500/20"
                >
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">Focus attivi</span>
                    {analytics.focusChips.map((chip) => (
                        <AnalyticsPill
                            key={chip.key}
                            tone="warning"
                            active
                            onClick={() => {
                                void analytics.removeFocusFilter(chip);
                            }}
                            tooltipContent={`Rimuove il focus ${chip.label}`}
                        >
                            {chip.label}
                        </AnalyticsPill>
                    ))}
                </FDBox>
            )}

            <AnimatePresence mode="wait" initial={false}>
                <motion.section
                    key={activeSection}
                    id={`analytics-panel-${activeSection}`}
                    role="tabpanel"
                    aria-labelledby={`analytics-tab-${activeSection}`}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: "easeOut" }}
                    className="min-h-0 min-w-0"
                >
                    <FDSkeletonSwitch
                        loading={isSectionWaiting(
                            sectionState as AnalyticsSectionState<unknown>,
                            analytics.interactionLoading
                        )}
                        skeleton={getSectionSkeleton(activeSection)}
                        keepMounted
                    >
                        {activeSection === "summary" && (
                            <AnalyticsOverview
                                state={analytics.summary}
                                appliedFilters={analytics.appliedFilters}
                                includeMinRequestedRows={analytics.capability.canConfigureMinRequestedRows}
                                focusChips={analytics.focusChips}
                                breakdownExpanded={overviewBreakdownExpanded}
                                onToggleBreakdown={() => setOverviewBreakdownExpanded((current) => !current)}
                                onToggleFocus={analytics.toggleFocusFilter}
                                isFocusActive={analytics.isFocusActive}
                                onOpenCustomerPanel={onOpenCustomerPanel}
                                onRetry={() => {
                                    void analytics.retrySection("summary");
                                }}
                                embedded
                                hideHeader
                            />
                        )}

                        {activeSection === "agents" && analytics.capability.canAgent && (
                            <AnalyticsAgentsSection
                                state={analytics.agents}
                                appliedFilters={analytics.appliedFilters}
                                includeMinRequestedRows={analytics.capability.canConfigureMinRequestedRows}
                                onRetry={() => {
                                    void analytics.retrySection("agents");
                                }}
                            />
                        )}

                        {activeSection === "buyers" && analytics.capability.canBuyer && (
                            <AnalyticsBuyersSection
                                state={analytics.buyers}
                                appliedFilters={analytics.appliedFilters}
                                includeMinRequestedRows={analytics.capability.canConfigureMinRequestedRows}
                                onRetry={() => {
                                    void analytics.retrySection("buyers");
                                }}
                            />
                        )}

                        {activeSection === "brands" && analytics.capability.canViewBrands && (
                            <AnalyticsBrandsSection
                                state={analytics.brands}
                                onRetry={() => {
                                    void analytics.retrySection("brands");
                                }}
                            />
                        )}
                    </FDSkeletonSwitch>
                </motion.section>
            </AnimatePresence>
        </div>
    );
}

export default Analytics;