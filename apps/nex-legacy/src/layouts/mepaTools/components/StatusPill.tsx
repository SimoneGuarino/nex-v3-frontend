const STYLES: Record<string, string> = {
    DRAFT: "nex-op-status-neutral",
    DOCUMENTS_UPLOADED: "nex-op-status-info",
    ANALYSIS_RUNNING: "nex-op-status-evolution",
    READY_FOR_REVIEW: "nex-op-status-warning",
    READY_FOR_QUOTATION: "nex-op-status-success",
    QUOTATION_CREATED: "nex-op-status-accent",
    CLOSED: "nex-op-status-neutral",
};

/**
 * Normalized tender status badge.
 *
 * Unknown statuses intentionally fall back to a neutral style. This allows the
 * backend to introduce new workflow states without breaking older front-end
 * bundles during a rolling deployment.
 */
export function StatusPill({ value }: { value: string }) {
    return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${STYLES[value] ?? STYLES.DRAFT}`}>
            {value.replaceAll("_", " ")}
        </span>
    );
}
