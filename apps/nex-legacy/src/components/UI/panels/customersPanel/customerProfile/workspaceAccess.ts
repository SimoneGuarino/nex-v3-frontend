import type { CustomerAccessContext } from "../types";
import type { CustomerProfileAccessProjection, CustomerProfileHistoryKind } from "./types";

export type CustomerProfileWorkspaceTab = "INTERNAL" | "INTERVIEW" | "EXTERNAL" | "HISTORY";

export function resolveProfileWorkspaceAccess(
    context: CustomerAccessContext | null | undefined,
    internal?: CustomerProfileAccessProjection | null,
    external?: CustomerProfileAccessProjection | null,
) {
    const externalOnly = context !== "OWN";
    const canReadInternal = internal?.canRead === true;
    const canReadExternal = external?.canRead === true;
    const canReadInterview = !externalOnly && canReadInternal;
    const historyScopes: CustomerProfileHistoryKind[] = [];
    if (canReadInternal && internal?.canReadHistory === true) historyScopes.push("INTERNAL");
    if (canReadExternal && external?.canReadHistory === true) historyScopes.push("EXTERNAL");
    if (canReadExternal && external?.canReadHistory === true && external?.canManageExternalAssignments === true) historyScopes.push("ASSIGNMENT");
    const tabs: CustomerProfileWorkspaceTab[] = [];
    if (canReadInternal) tabs.push("INTERNAL");
    if (canReadInterview) tabs.push("INTERVIEW");
    if (canReadExternal) tabs.push("EXTERNAL");
    if (historyScopes.length) tabs.push("HISTORY");
    return { externalOnly, tabs, historyScopes };
}

export function resolveProfileWorkspaceTab(
    tabs: readonly CustomerProfileWorkspaceTab[],
    requested: CustomerProfileWorkspaceTab,
    externalOnly: boolean,
): CustomerProfileWorkspaceTab | null {
    if (tabs.includes(requested)) return requested;
    if (externalOnly && tabs.includes("EXTERNAL")) return "EXTERNAL";
    return tabs[0] ?? null;
}

/** An explicit false must not be overridden by general external write access. */
export function canWriteExternalVisits(access?: CustomerProfileAccessProjection | null): boolean {
    return access?.canRead === true && (access.canWriteExternalVisits === undefined ? access.canWriteExternal : access.canWriteExternalVisits) === true;
}
