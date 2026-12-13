import type { MepaTenderEconomicAmount, MepaTenderEconomicSummary } from "../types";
import { NumberToEuro } from "utils/numberToEuro";

export function normalizeTenderEconomicSummary(raw: any): MepaTenderEconomicSummary | null {
    if (!raw || typeof raw !== "object") return null;
    const normalize = (value: any): MepaTenderEconomicAmount => {
        const valid = value?.status === "CURRENT" && typeof value.numericValue === "number" && Number.isFinite(value.numericValue) && value.numericValue > 0 && value.currency === "EUR" && Boolean(raw.snapshotId && raw.publicationHash);
        return { status: valid ? "CURRENT" : value?.status === "REVIEW_REQUIRED" || value?.status === "CURRENT" ? "REVIEW_REQUIRED" : "UNAVAILABLE", numericValue: valid ? value.numericValue : null, currency: valid ? value.currency : null, resolutionId: valid ? value.resolutionId ?? null : null, sources: valid && Array.isArray(value.sources) ? value.sources : [] };
    };
    return { snapshotId: raw.snapshotId ?? null, publicationHash: raw.publicationHash ?? null, estimatedValue: normalize(raw.estimatedValue), baseAmount: normalize(raw.baseAmount) };
}

export function tenderEconomicSummaryLabels(summary: MepaTenderEconomicSummary | null | undefined): string[] {
    const labels: string[] = [];
    const estimated = summary?.estimatedValue;
    const base = summary?.baseAmount;
    if (estimated?.status === "CURRENT" && estimated.numericValue != null) labels.push(`Valore stimato: ${NumberToEuro({ convert: estimated.numericValue })}`);
    else if (estimated?.status === "REVIEW_REQUIRED") labels.push("Valore gara da verificare");
    if (base?.status === "CURRENT" && base.numericValue != null) labels.push(`Base d'asta: ${NumberToEuro({ convert: base.numericValue })}`);
    else if (base?.status === "REVIEW_REQUIRED") labels.push("Base d'asta da verificare");
    return labels.length ? labels : ["Valore gara non disponibile"];
}
