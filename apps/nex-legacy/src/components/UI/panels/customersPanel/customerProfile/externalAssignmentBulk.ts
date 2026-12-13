import type {
    CustomerProfileBatchAssignmentItemResult,
    CustomerProfileExternalAssignmentContextItem,
} from "./types";

export type ExternalAssignmentRow = Record<string, any>;

export const MAX_EXTERNAL_ASSIGNMENT_BATCH_SIZE = 50;

export type ExternalAssignmentPlanSummary = {
    withoutActiveAssignment: number;
    reassignments: number;
    unchanged: number;
    unavailable: number;
};

export function customerCodeFromRow(row: ExternalAssignmentRow | null | undefined): string {
    return String(row?.CODICE_CLIENTE ?? row?.customerCode ?? "").trim();
}

export function customerNameFromRow(row: ExternalAssignmentRow | null | undefined): string {
    return String(row?.RAGIONE_SOCIALE ?? row?.ragioneSociale ?? "").trim();
}

/**
 * Keep only the fields required by the bulk-selection workflow. The Anagrafica row
 * can be large; retaining the complete row across many loaded pages would waste
 * browser memory and couple the assignment flow to unrelated customer data.
 */
export function externalAssignmentSelectionFromRow(
    row: ExternalAssignmentRow | null | undefined
): ExternalAssignmentRow | null {
    const customerCode = customerCodeFromRow(row);
    if (!customerCode) return null;
    return {
        customerCode,
        ragioneSociale: customerNameFromRow(row) || null,
    };
}

/**
 * Legacy fallback used only when a caller already owns a profiling summary.
 * M7.20 does not rely on this value for writes: current versions are hydrated
 * through the dedicated Registry assignment-context endpoint before confirmation.
 */
export function assignmentVersionFromRow(row: ExternalAssignmentRow | null | undefined): number {
    const value = Number(row?.profilingSummary?.assignment?.version ?? 0);
    return Number.isInteger(value) && value >= 0 ? value : 0;
}

export function uniqueExternalAssignmentCustomerCodes(rows: ExternalAssignmentRow[]): string[] {
    const seen = new Set<string>();
    const codes: string[] = [];
    for (const row of rows) {
        const code = customerCodeFromRow(row);
        if (!code || seen.has(code)) continue;
        seen.add(code);
        codes.push(code);
    }
    return codes;
}

export function updateLoadedExternalAssignmentSelection(
    previous: ReadonlyMap<string, ExternalAssignmentRow>,
    loadedRows: readonly ExternalAssignmentRow[],
    select: boolean
): Map<string, ExternalAssignmentRow> {
    const next = new Map(previous);
    for (const row of loadedRows) {
        const customerCode = customerCodeFromRow(row);
        if (!customerCode) continue;
        if (select) next.set(customerCode, row);
        else next.delete(customerCode);
    }
    return next;
}

export function chunkExternalAssignmentItems<T>(
    items: readonly T[],
    chunkSize = MAX_EXTERNAL_ASSIGNMENT_BATCH_SIZE
): T[][] {
    const size = Number.isInteger(chunkSize) && chunkSize > 0
        ? Math.min(chunkSize, MAX_EXTERNAL_ASSIGNMENT_BATCH_SIZE)
        : MAX_EXTERNAL_ASSIGNMENT_BATCH_SIZE;
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
        chunks.push(items.slice(index, index + size));
    }
    return chunks;
}

export function buildExternalAssignmentBatchItemsFromContext(
    contexts: CustomerProfileExternalAssignmentContextItem[]
): Array<{ customerCode: string; expectedVersion: number }> {
    return contexts
        .filter((item) => item.available)
        .map((item) => ({
            customerCode: String(item.customerCode ?? "").trim(),
            expectedVersion: Number.isInteger(Number(item.assignment?.version))
                && Number(item.assignment?.version) >= 0
                ? Number(item.assignment?.version)
                : 0,
        }))
        .filter((item) => Boolean(item.customerCode));
}

export function summarizeExternalAssignmentPlan(
    contexts: CustomerProfileExternalAssignmentContextItem[],
    assigneeUserId: string | null | undefined
): ExternalAssignmentPlanSummary {
    const requestedAssignee = String(assigneeUserId ?? "").trim();
    return contexts.reduce<ExternalAssignmentPlanSummary>((acc, item) => {
        if (!item.available) {
            acc.unavailable += 1;
            return acc;
        }

        const assignment = item.assignment;
        const active = assignment?.status === "ACTIVE";
        const currentIds = active
            ? (assignment?.assignees ?? [])
                .map((entry) => String(entry?.userId ?? "").trim())
                .filter(Boolean)
                .sort()
            : [];

        if (!active || currentIds.length === 0) {
            acc.withoutActiveAssignment += 1;
        } else if (
            requestedAssignee
            && currentIds.length === 1
            && currentIds[0] === requestedAssignee
        ) {
            acc.unchanged += 1;
        } else {
            acc.reassignments += 1;
        }
        return acc;
    }, {
        withoutActiveAssignment: 0,
        reassignments: 0,
        unchanged: 0,
        unavailable: 0,
    });
}

export function mergeExternalAssignmentResults(
    previous: CustomerProfileBatchAssignmentItemResult[],
    incoming: CustomerProfileBatchAssignmentItemResult[]
): CustomerProfileBatchAssignmentItemResult[] {
    const byCode = new Map<string, CustomerProfileBatchAssignmentItemResult>();
    for (const item of previous) byCode.set(item.customerCode, item);
    for (const item of incoming) byCode.set(item.customerCode, item);
    return Array.from(byCode.values());
}

export function buildExternalAssignmentRetryItems(
    contexts: CustomerProfileExternalAssignmentContextItem[],
    results: CustomerProfileBatchAssignmentItemResult[]
): Array<{ customerCode: string; expectedVersion: number }> {
    const contextByCode = new Map(
        contexts.map((item) => [String(item.customerCode).trim(), item] as const)
    );

    return results
        .filter((result) => result.status === "CONFLICT" || result.status === "ERROR")
        .map((result) => {
            const currentVersion = Number(result.error?.details?.currentVersion);
            const contextVersion = Number(contextByCode.get(result.customerCode)?.assignment?.version ?? 0);
            return {
                customerCode: result.customerCode,
                expectedVersion: Number.isInteger(currentVersion) && currentVersion >= 0
                    ? currentVersion
                    : Number.isInteger(contextVersion) && contextVersion >= 0
                        ? contextVersion
                        : 0,
            };
        });
}
