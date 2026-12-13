import type { CustomerProfileInterviewValue } from "./types";

/** Empty lists are explicit negative answers ONLY for these interview fields. */
const LIST_FIELDS = new Set(["CERTIFICAZIONE_BRAND_CLIENTE", "PARTNERSHIP", "BU_AREAS"]);
export const isExplicitNoneListField = (key: string): boolean => LIST_FIELDS.has(key);
export const supportsExplicitNone = (key: string): boolean => key === "NUMERO_TECNICI" || isExplicitNoneListField(key);

export function isExplicitNone(key: string, value: CustomerProfileInterviewValue | undefined): boolean {
    return key === "NUMERO_TECNICI" ? value === 0
        : isExplicitNoneListField(key) && Array.isArray(value) && value.length === 0;
}

export function explicitNoneValue(key: string, checked: boolean): CustomerProfileInterviewValue {
    return checked ? (key === "NUMERO_TECNICI" ? 0 : []) : null;
}

/** Clearing a selector is not the same operation as checking Nessuna. */
export function selectionDraftValue(key: string, values: string[]): CustomerProfileInterviewValue {
    return isExplicitNoneListField(key) && values.length === 0 ? null : values;
}

/** Empty lists from INTERNAL defaults are not evidence of a negative answer. */
export function initialExplicitNoneValue(key: string, value: CustomerProfileInterviewValue, savedAnswered: boolean): CustomerProfileInterviewValue {
    if (isExplicitNoneListField(key) && Array.isArray(value) && value.length === 0 && !savedAnswered) return null;
    return value;
}

export function hasValidExplicitNoneAnswer(key: string, value: CustomerProfileInterviewValue | undefined): boolean {
    if (key === "NUMERO_TECNICI") return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
    if (!isExplicitNoneListField(key)) return true;
    return Array.isArray(value) && value.every((item) => typeof item === "string" && item.trim().length > 0);
}
