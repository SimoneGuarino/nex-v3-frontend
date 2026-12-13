import type {
    CustomerProfileInterviewAnswerStatus,
    CustomerProfileInterviewTargetField,
    CustomerProfileInterviewTemplateEntry,
    CustomerProfileInterviewValue,
} from "./types";

import { isExplicitNoneListField } from "./explicitNone";

export type InterviewDraftValues = Record<string, CustomerProfileInterviewValue>;
export type InterviewDraftBaseline = { key: string; signature: string };

const MULTI_FIELDS = new Set([
    "MICROSETTORI", "LINEE", "BRAND_FOCUS_FOCELDA", "BRAND_TRATTATI",
    "BRAND_NON_FOCELDA", "CERTIFICAZIONE_BRAND_CLIENTE", "PARTNERSHIP", "CLIENTE_COLLEGATO",
]);

export function fieldUsesMultiValue(entry: CustomerProfileInterviewTemplateEntry, field: CustomerProfileInterviewTargetField): boolean {
    return entry.responseKind === "MULTI_SELECT" || MULTI_FIELDS.has(field.fieldKey);
}

// These two selectors explicitly expose selection order as commercial priority.
const PRIORITY_FIELDS = new Set(["MICROSETTORI", "BRAND_TRATTATI"]);
const CONTACT_FIELDS = new Set(["CRM_ORDER_CONTACTS", "CRM_ADMIN_CONTACTS"]);
const text = (value: unknown): string => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
const money = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? Math.round(value * 100) / 100 : null;

function normalizedValue(entry: CustomerProfileInterviewTemplateEntry, field: CustomerProfileInterviewTargetField, value: CustomerProfileInterviewValue | undefined): unknown {
    const key = field.fieldKey;
    if (CONTACT_FIELDS.has(key) || key === "OTHER_DISTRIBUTOR_ROWS") {
        // Fixed property order and the same empty/legacy representations as the editors.
        return (Array.isArray(value) ? value : []).map((item) => {
            if (!item || typeof item !== "object") return item;
            if ("supplierName" in item) return {
                supplierName: text(item.supplierName),
                estimatedAnnualVolume: money(item.estimatedAnnualVolume),
                creditLimit: money(item.creditLimit),
                paymentTerms: text(item.paymentTerms ?? item.paymentMethodCode) || null,
            };
            return { firstName: text(item.firstName), lastName: text(item.lastName), email: text(item.email).toLowerCase() };
        });
    }
    if (fieldUsesMultiValue(entry, field)) {
        if (isExplicitNoneListField(key) && (value == null || (typeof value === "string" && !text(value)))) return null;
        const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
        const list = values.filter((item) => item != null && typeof item !== "object")
            .map((item) => text(String(item))).filter(Boolean);
        // Do not deduplicate: duplicates are still subject to the existing validation.
        return PRIORITY_FIELDS.has(key) ? list : list.sort();
    }
    if (value == null || (typeof value === "string" && !text(value))) return null;
    if ((entry.responseKind === "NUMBER" || key === "NUMERO_DIPENDENTI" || key === "NUMERO_TECNICI") && typeof value === "string") {
        const parsed = Number(value.trim().replace(",", "."));
        if (Number.isFinite(parsed)) return parsed;
    }
    return typeof value === "string" ? text(value) : value;
}

/** Compare the editable question content, not reference identity or source metadata. */
export function interviewDraftSignature(entry: CustomerProfileInterviewTemplateEntry, values: InterviewDraftValues, rawResponse: string): string {
    return JSON.stringify([
        entry.targetFields.filter((field) => field.domain !== "SYSTEM")
            .map((field) => [field.fieldKey, normalizedValue(entry, field, values[field.fieldKey])]),
        text(rawResponse),
    ]);
}

/** Prefilled answers must be explicitly confirmable without inventing a change. */
export function hasInterviewDraftContent(entry: CustomerProfileInterviewTemplateEntry, values: InterviewDraftValues, rawResponse: string): boolean {
    return text(rawResponse) !== "" || entry.targetFields.some((field) => {
        if (field.domain === "SYSTEM") return false;
        const value = normalizedValue(entry, field, values[field.fieldKey]);
        return value != null && (Array.isArray(value) ? value.length > 0 || isExplicitNoneListField(field.fieldKey) : value !== "");
    });
}

export function interviewDraftActions({ baseline, key, signature, hasContent, answerStatus, needsReview }: {
    baseline: InterviewDraftBaseline | null;
    key: string | null;
    signature: string | null;
    hasContent: boolean;
    answerStatus?: CustomerProfileInterviewAnswerStatus;
    needsReview: boolean;
}) {
    const ready = Boolean(baseline && key !== null && baseline.key === key && signature !== null);
    const dirty = ready && baseline?.signature !== signature;
    return {
        ready,
        dirty,
        canConfirm: ready && !dirty && ((answerStatus !== "ANSWERED" && hasContent) || (needsReview && answerStatus === "ANSWERED")),
    };
}
