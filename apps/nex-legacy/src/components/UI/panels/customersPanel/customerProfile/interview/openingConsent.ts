import type { CustomerProfileInterviewAnswer } from "./types";

/** Only the two existing opening choices are valid, not a raw note. */
export function isValidOpeningConsent(value: unknown): value is "AVAILABLE_NOW" | "CALL_BACK" {
    return value === "AVAILABLE_NOW" || value === "CALL_BACK";
}

/** A new/unresolved opening cannot be bypassed with manual navigation.
 * Preserve read-only navigation and interviews already explicitly skipped.
 */
export function requiresOpeningResolution(
    questionId: string | undefined,
    editable: boolean,
    answer: CustomerProfileInterviewAnswer | null
): boolean {
    if (questionId !== "OPENING_CONSENT" || !editable || answer?.status === "SKIPPED") return false;
    return answer?.status !== "ANSWERED" || !isValidOpeningConsent(
        answer.fieldResponses?.find((field) => field.fieldKey === "INTERVIEW_AVAILABILITY")?.capturedValue
    );
}
