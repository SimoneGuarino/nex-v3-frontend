import { fetchRegistryJson as FetchData } from "../registryRequest";
import { ensureTrailingSlash } from "../../helpers/panelUtils";
import type {
    CustomerProfileInterview,
    CustomerProfileInterviewAnswerInput,
    CustomerProfileInterviewLifecycleAction,
    CustomerProfileInterviewResponse,
    CustomerProfileInterviewTemplateResponse,
} from "./types";

function registryBase(): string {
    const base = ensureTrailingSlash(import.meta.env.VITE_API_REGISTRY, "");
    if (!base) throw new Error("VITE_API_REGISTRY non configurato");
    return base;
}

function unwrapData<T>(response: any): T {
    if (!response || response.success !== true || response.data == null) {
        throw new Error("Risposta Registry non valida");
    }
    return response.data as T;
}

export async function getCustomerProfileInterviewTemplate(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileInterviewTemplateResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/template`;
    return unwrapData<CustomerProfileInterviewTemplateResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getActiveCustomerProfileInterview(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileInterview | null> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/active`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
    return data.interview ?? null;
}

export async function getCustomerProfileInterview({
    customerCode,
    interviewId,
    abortController,
}: {
    customerCode: string;
    interviewId: string;
    abortController?: AbortController;
}): Promise<CustomerProfileInterview | null> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews/${encodeURIComponent(interviewId)}`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
    return data.interview ?? null;
}

export async function startCustomerProfileInterview({
    customerCode,
    requestId,
    resetInternalProfile,
    expectedProfileVersion,
    expectedCompletedInterviewId,
    expectedCompletedInterviewVersion,
    abortController,
}: {
    customerCode: string;
    requestId: string;
    /** Destructive restart, explicitly confirmed by the operator. */
    resetInternalProfile?: true;
    expectedProfileVersion?: number;
    expectedCompletedInterviewId?: string;
    expectedCompletedInterviewVersion?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileInterview> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews`;
    const payload = resetInternalProfile ? {
        requestId,
        resetInternalProfile,
        expectedProfileVersion,
        expectedCompletedInterviewId,
        expectedCompletedInterviewVersion,
    } : { requestId };
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "POST", payload, abortController)
    );
    if (!data.interview) throw new Error("Intervista non restituita dal Registry");
    return data.interview;
}

export async function saveCustomerProfileInterviewAnswer({
    customerCode,
    interviewId,
    questionId,
    expectedVersion,
    requestId,
    answer,
    abortController,
}: {
    customerCode: string;
    interviewId: string;
    questionId: string;
    expectedVersion: number;
    requestId: string;
    answer: CustomerProfileInterviewAnswerInput;
    abortController?: AbortController;
}): Promise<CustomerProfileInterview> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews/${encodeURIComponent(interviewId)}/answers/${encodeURIComponent(questionId)}`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "PUT", { requestId, expectedVersion, answer }, abortController)
    );
    if (!data.interview) throw new Error("Intervista non restituita dal Registry");
    return data.interview;
}

/** Explicitly acknowledges a reviewed INTERNAL revision, without rewriting profile data. */
export async function reconcileCustomerProfileInterviewProfile({
    customerCode,
    interviewId,
    expectedVersion,
    expectedProfileVersion,
    requestId,
    abortController,
}: {
    customerCode: string;
    interviewId: string;
    expectedVersion: number;
    expectedProfileVersion: number;
    requestId: string;
    abortController?: AbortController;
}): Promise<CustomerProfileInterview> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews/${encodeURIComponent(interviewId)}/reconcile-profile`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "POST", { requestId, expectedVersion, expectedProfileVersion }, abortController)
    );
    if (!data.interview) throw new Error("Intervista riconciliata non restituita dal Registry");
    return data.interview;
}

export async function applyCustomerProfileInterviewLifecycle({
    customerCode,
    interviewId,
    expectedVersion,
    requestId,
    action,
    reason,
    abortController,
}: {
    customerCode: string;
    interviewId: string;
    expectedVersion: number;
    requestId: string;
    action: CustomerProfileInterviewLifecycleAction;
    reason?: string | null;
    abortController?: AbortController;
}): Promise<CustomerProfileInterview> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews/${encodeURIComponent(interviewId)}/lifecycle`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(
            url,
            "POST",
            { requestId, expectedVersion, action, ...(reason ? { reason } : {}) },
            abortController
        )
    );
    if (!data.interview) throw new Error("Intervista non restituita dal Registry");
    return data.interview;
}

export async function getCustomerProfileCashDivisions(customerCode: string, abortController?: AbortController): Promise<{items: {value:string; label:string}[];source:string}> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/cash-divisions`;
    return unwrapData<{items: {value:string; label:string}[];source:string}>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getInterviewPaymentMethods(customerCode: string, abortController?: AbortController): Promise<{ items: Array<{value:string;label:string}>; source: string }> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/payment-methods`;
    return unwrapData<{ items: Array<{value:string;label:string}>; source: string }>(await FetchData(url, "GET", undefined, abortController));
}

/** Update an active questionnaire, or create an auditable revision of a completed one. */
export async function syncCustomerProfileInterviewTemplate({
    customerCode, interviewId, expectedVersion, requestId, abortController,
}: {
    customerCode: string; interviewId: string; expectedVersion: number;
    requestId: string; abortController?: AbortController;
}): Promise<CustomerProfileInterview> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interviews/${encodeURIComponent(interviewId)}/sync-template`;
    const data = unwrapData<CustomerProfileInterviewResponse>(
        await FetchData(url, "POST", { requestId, expectedVersion }, abortController)
    );
    if (!data.interview) throw new Error("Revisione intervista non restituita dal Registry");
    return data.interview;
}
