import type { MepaWorkspaceExecution } from "../../domain/workspace.types";

/** Active progress updates are noisy. Refresh once on entry/active transition,
 * then once per terminal revision (including an in-place publication change). */
export function observabilityRefreshKey(tenderId: string | null | undefined, execution?: MepaWorkspaceExecution | null): string | null {
    if (!tenderId) return null;
    if (!execution || execution.tenderId !== tenderId) return `${tenderId}:unknown`;
    if (!execution.terminal) return `${tenderId}:active:${execution.executionId ?? "pending"}`;
    return `${tenderId}:terminal:${execution.executionId ?? "unknown"}:${execution.workspaceRevision}`;
}

export function shouldReadDeepDiveWarnings(execution?: MepaWorkspaceExecution | null): boolean {
    return Boolean(execution?.terminal && execution.components?.some(
        component => component.component === "DEEP_DIVE_ASSESSMENT" && component.status === "COMPLETED_WITH_WARNINGS",
    ));
}

export function isObservabilityReadCurrent(expectedKey: string | null, completedKey: string | null): boolean {
    return expectedKey !== null && expectedKey === completedKey;
}

export type DeepDiveDiagnosticSummary = {
    tenderId: string;
    status: string;
    generatedAt: string;
    technicalAssessment: { status: string; summary: { total: number; supported: number; partial: number; notSupported: number; unknown: number; reviewRequired: number } };
    slaKpiAssessment: { status: string; summary: { total: number; supported: number; partial: number; notSupported: number; unknown: number; reviewRequired: number }; coverage?: { reasonCodes?: string[] } };
    openGaps: Array<{ code: string; area: string; count: number }>;
    validity: { status: string; reasonCodes: string[] };
};
