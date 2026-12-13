import React from "react";
import type { WorkspaceTab } from "../../domain/workspace.types";
import { TimelineWorkspaceHero, WorkspaceStatusStrip } from "../shell";
import {
    getVisibleWorkspaceTabs,
    isWorkspaceTabVisible,
} from "./workspaceTabs";
import { preloadWorkspaceTab, scheduleWorkspaceTabPreload } from "./workspaceTabLoader";
import { FDButton } from "@nex/fd-ui";

/**
 * Public contract of the MEPA workspace shell.
 *
 * The screen deliberately receives a large `featureProps` bag from the page
 * container instead of importing feature controllers directly. This keeps the
 * workspace shell framework-level only: it controls tab navigation, ARIA wiring,
 * lazy-tab preloading and panel boundaries, while domain hooks remain owned by
 * `index.tsx`. In a future migration this contract can be typed more strictly
 * per tab without changing the rendering strategy.
 */
type WorkspaceScreenProps = {
    isDev: boolean;
    canViewObservability: boolean;
    selectedTender: any;
    snapshot: any;
    activeTab: WorkspaceTab;
    setActiveTab: (tab: WorkspaceTab) => void;
    renderActiveTab: (
        tab: WorkspaceTab,
        props: Record<string, unknown> & { isDev: boolean },
    ) => React.ReactNode;
    [key: string]: unknown;
};

/**
 * Workspace-level shell and tab router for the selected MEPA tender.
 *
 * This component owns only navigation chrome. Feature state and business logic
 * remain outside the shell and are rendered through `renderActiveTab`, allowing
 * each tab to be extracted/lazy-loaded incrementally without changing the
 * public workspace contract.
 */
function WorkspaceScreenComponent({
    selectedTender,
    snapshot,
    activeTab,
    setActiveTab,
    renderActiveTab,
    isDev,
    canViewObservability,
    ...featureProps
}: WorkspaceScreenProps) {
    const resolvedActiveTab = isWorkspaceTabVisible(activeTab, canViewObservability)
        ? activeTab
        : "overview";
    const visibleTabs = React.useMemo(() => getVisibleWorkspaceTabs(canViewObservability), [canViewObservability]);
    // La snapshot del workspace contiene il conteggio completo; le righe preview
    // possono essere parziali e non vanno usate per il badge di navigazione.
    const extractedProductCountValue = snapshot?.statusSummary?.extractedItemsCount
        ?? selectedTender?.extractedItemsCount
        ?? 0;
    const extractedProductCount = Number(extractedProductCountValue);
    const productTabCount = Number.isFinite(extractedProductCount) && extractedProductCount >= 0
        ? Math.trunc(extractedProductCount)
        : 0;


    // Render is delegated to the workspace tab loader so this shell never imports
    // heavyweight tab implementations. This is the key separation that allows
    // code-splitting and feature-by-feature scalability.
    const activeContent = renderActiveTab(resolvedActiveTab, {
        selectedTender,
        snapshot,
        activeTab: resolvedActiveTab,
        setActiveTab,
        isDev,
        canViewObservability,
        ...featureProps,
    });

    // After the active tab is mounted, warm the most likely neighbour chunks during
    // browser idle time. The cleanup returned by the scheduler prevents obsolete
    // preloads from continuing after a fast tab change.
    React.useEffect(
        () => scheduleWorkspaceTabPreload(resolvedActiveTab, canViewObservability),
        [canViewObservability, resolvedActiveTab],
    );

    // User intent preloading: hover/focus/touch signals that the next click is
    // likely. We download only the code chunk, never the tab data, so backend
    // traffic and business side effects remain unchanged.
    const handleTabIntent = React.useCallback((tab: WorkspaceTab) => {
        if (!isWorkspaceTabVisible(tab, canViewObservability)) return;
        preloadWorkspaceTab(tab);
    }, [canViewObservability]);

    return (
        <div className="flex flex-col gap-5">
            <WorkspaceStatusStrip
                isDev={isDev}
                selectedTender={selectedTender}
                snapshot={snapshot}
            />
            <TimelineWorkspaceHero
                activeTab={resolvedActiveTab}
                selectedTender={selectedTender}
                timeline={(featureProps.timeline as any) ?? null}
                timelineLoading={Boolean(featureProps.timelineLoading)}
                timelineError={(featureProps.timelineError as any) ?? null}
                onLoadTimeline={featureProps.onLoadTimeline as (() => void) | undefined}
                onOpenTimeline={() => setActiveTab("timeline")}
            />
            <div
                role="tablist"
                aria-label="Sezioni workspace MEPA"
                className="flex snap-x gap-1 overflow-x-auto rounded-[24px] border border-white/70 bg-white p-2 shadow-sm scrollbar-thin scrollbar-thumb-slate-200 dark:border-neutral-800 dark:bg-neutral-900 dark:scrollbar-thumb-neutral-700 sm:flex-wrap"
            >
                {visibleTabs.map(({ key, label, icon: Icon }) => (
                    <FDButton
                        key={key}
                        aria-selected={resolvedActiveTab === key}
                        aria-controls={`mepa-workspace-panel-${key}`}
                        id={`mepa-workspace-tab-${key}`}
                        onClick={() => setActiveTab(key)}
                        onMouseEnter={() => handleTabIntent(key)}
                        onFocus={() => handleTabIntent(key)}
                        variant={resolvedActiveTab === key ? "solid" : "ghost"}
                        color={resolvedActiveTab === key ? "primary" : "neutral"}
                        radius="2xl"
                        icon={<Icon className="h-4 w-4" aria-hidden="true" />}
                    >
                        {key === "products" ? `${label} (${productTabCount})` : label}
                    </FDButton>
                ))}
            </div>
            <section
                id={`mepa-workspace-panel-${resolvedActiveTab}`}
                role="tabpanel"
                aria-labelledby={resolvedActiveTab === "timeline"
                    ? "mepa-workspace-calendar-entry"
                    : `mepa-workspace-tab-${resolvedActiveTab}`}
                className="min-w-0"
            >
                {activeContent}
            </section>
        </div>
    );
}

export const WorkspaceScreen = React.memo(WorkspaceScreenComponent);
