import type { IconType } from "react-icons";
import {
    FiActivity,
    FiBookOpen,
    FiBox,
    FiCalendar,
    FiClipboard,
    FiFileText,
    FiHome,
    FiMessageSquare,
    FiSearch,
} from "react-icons/fi";
import type { WorkspaceTab } from "../../domain/workspace.types";

/**
 * Metadata needed by the workspace tab bar.
 *
 * The object deliberately contains only stable navigation data. Loading,
 * permissions, rendering and prefetching live in the workspace loader/screen so
 * this config can remain a simple source of truth.
 */
export type WorkspaceTabConfig = {
    /** Stable tab id used by routing, aria attributes and lazy-loader maps. */
    key: WorkspaceTab;
    /** User-facing label rendered in the tab bar. */
    label: string;
    /** Icon rendered next to the label in the workspace tab bar. */
    icon: IconType;
    /** Whether the tab requires the dedicated observability grant. */
    observabilityOnly?: boolean;
    /**
     * Keeps the route/feature addressable while removing the direct tab-bar entry.
     * Timeline uses this because its canonical entry point is the persistent
     * "Apri calendario" surface rather than a duplicated navigation button.
     */
    hideFromTabBar?: boolean;
};

/**
 * Single source of truth for the MEPA workspace navigation.
 *
 * Keeping tab metadata outside the page component prevents duplicated labels,
 * makes future feature-flagging easier and keeps the workspace shell purely
 * declarative.
 */
export const MEPA_WORKSPACE_TABS: WorkspaceTabConfig[] = [
    // Ordering is a UX decision: overview first for situational awareness, then
    // operational tabs from source documents to products, chat and diagnostics.
    { key: "overview", label: "Overview", icon: FiHome },
    { key: "documents", label: "Documenti", icon: FiFileText },
    { key: "dossier", label: "Dossier AI", icon: FiBookOpen },
    { key: "timeline", label: "Timeline", icon: FiCalendar, hideFromTabBar: true },
    { key: "adminDossier", label: "Checklist gara", icon: FiClipboard },
    { key: "products", label: "Prodotti estratti", icon: FiBox },
    { key: "observability", label: "Osservabilità", icon: FiActivity, observabilityOnly: true },
    //{ key: "quotation", label: "Quotazione collegata", icon: FiTag },
];

/**
 * Feature visibility answers whether a tab route may be rendered at all.
 * A tab hidden only from the tab bar (Timeline) remains reachable from its
 * dedicated product-level entry point.
 */
export function isWorkspaceTabVisible(tab: WorkspaceTab, canViewObservability: boolean) {
    const config = MEPA_WORKSPACE_TABS.find((item) => item.key === tab);
    if (!config) return false;
    return !config.observabilityOnly || canViewObservability;
}

/** Direct entries rendered in the workspace navigation strip. */
export function getVisibleWorkspaceTabs(canViewObservability: boolean) {
    return MEPA_WORKSPACE_TABS.filter(
        (item) => (!item.observabilityOnly || canViewObservability) && !item.hideFromTabBar,
    );
}

export function filterVisibleWorkspaceTabs<T extends WorkspaceTab>(
    tabs: T[],
    canViewObservability: boolean,
) {
    return tabs.filter((tab) => isWorkspaceTabVisible(tab, canViewObservability));
}
