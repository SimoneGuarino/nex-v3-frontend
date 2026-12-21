import type { CustomerProfileSummary } from "./types";

export type ProfileOverview =
    | { status: "loading" | "denied" | "error" }
    | { status: "ready"; summary: CustomerProfileSummary };

type SummaryReader = (code: string, controller: AbortController) => Promise<CustomerProfileSummary>;

export function summaryPercentage(value: unknown): number | null {
    return typeof value === "number" && Number.isFinite(value)
        ? Math.max(0, Math.min(100, Math.round(value))) : null;
}

/** Registry is authoritative. Never present an unavailable summary as zero completion. */
export async function readProfileOverview(code: string, controller: AbortController, read: SummaryReader): Promise<ProfileOverview> {
    if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
    try {
        const summary = await read(code, controller);
        if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
        if (!summary?.overall || !summary.internal) return { status: "error" };
        return { status: "ready", summary };
    } catch (error: unknown) {
        if (controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
        const status = (error as { status?: number } | null)?.status;
        return status === 401 || status === 403 ? { status: "denied" } : { status: "error" };
    }
}
