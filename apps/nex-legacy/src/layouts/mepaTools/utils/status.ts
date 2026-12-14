import type { MepaRetrievalProvider } from "../types";

/**
 * Maps retrieval provider enum values to short labels used in diagnostics.
 */
export function providerLabel(provider?: MepaRetrievalProvider) {
    if (provider === "VESPA") return "VESPA";
    if (provider === "MONGO_FALLBACK") return "Mongo fallback";
    if (provider === "MONGO_ONLY") return "Mongo only";
    if (provider === "DOCUMENT_BLOCKS") return "Document RAG";
    return "In attesa";
}

/**
 * Maps retrieval provider enum values to badge styles.
 */
export function providerBadgeClass(provider?: MepaRetrievalProvider) {
    if (provider === "VESPA") return "nex-op-status-success";
    if (provider === "MONGO_FALLBACK") return "nex-op-status-warning";
    return "nex-op-status-neutral";
}

/**
 * Maps criticality severity to a badge style.
 */
export function severityClass(value?: string) {
    const normalized = String(value ?? "").toUpperCase();
    if (normalized === "HIGH") return "nex-op-status-danger";
    if (normalized === "MEDIUM") return "nex-op-status-warning";
    return "nex-op-status-neutral";
}

/**
 * Maps overall readiness status to a badge style.
 */
export function readinessBadgeClass(status?: string) {
    if (status === "READY") return "nex-op-status-success";
    if (status === "READY_WITH_WARNINGS") return "nex-op-status-warning";
    return "nex-op-status-danger";
}

/**
 * Maps individual readiness check status to a card style.
 */
export function readinessChecklistClass(status?: string) {
    if (status === "OK") return "nex-op-status-success";
    if (status === "WARNING") return "nex-op-status-warning";
    return "nex-op-status-danger";
}

/**
 * Maps individual readiness check status to a short label.
 */
export function readinessChecklistLabel(status?: string) {
    if (status === "OK") return "OK";
    if (status === "WARNING") return "Warning";
    return "Blocco";
}

/**
 * Maps document ingestion/indexing status to a badge style.
 */
export function documentStatusBadgeClass(status?: string) {
    const normalized = String(status ?? "").toUpperCase();
    if (["PROCESSED", "READY", "COMPLETED", "STORED"].includes(normalized)) return "nex-op-status-success";
    if (["PENDING_ADD", "PENDING_DELETE"].includes(normalized)) return "nex-op-status-warning";
    if (["CLIENT_QUEUED", "CLIENT_READING", "CLIENT_UPLOADING", "CLIENT_STAGING"].includes(normalized)) return "nex-op-status-info";
    if (["PROCESSING", "INDEXING", "UPLOADED"].includes(normalized)) return "nex-op-status-info";
    if (["FAILED", "ERROR"].includes(normalized)) return "nex-op-status-danger";
    return "nex-op-status-neutral";
}

/**
 * Maps agent execution status to a badge style.
 */
export function agentStatusClass(status?: string) {
    const normalized = String(status ?? "").toUpperCase();
    if (["COMPLETED", "SUCCESS"].includes(normalized)) return "nex-op-status-success";
    if (["RUNNING", "QUEUED", "PENDING"].includes(normalized)) return "nex-op-status-info";
    if (["FAILED", "ERROR"].includes(normalized)) return "nex-op-status-danger";
    return "nex-op-status-neutral";
}
