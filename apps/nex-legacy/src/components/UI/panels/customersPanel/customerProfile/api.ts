import { fetchRegistryJson as FetchData } from "./registryRequest";
import { ensureTrailingSlash } from "../helpers/panelUtils";
import type {
    CustomerProfileAssignmentResponse,
    CustomerProfileBatchAssignmentResponse,
    CustomerProfileCandidateSearchResult,
    CustomerProfileConflict,
    CustomerProfileExternalAssignmentContextResponse,
    CustomerProfileExternalContent,
    CustomerProfileExternalVisit,
    CustomerProfileExternalVisitContent,
    CustomerProfileExternalVisitsResponse,
    CustomerProfileExternalOptions,
    CustomerProfileExternalResponse,
    CustomerProfileInternalContent,
    CustomerProfileInternalLifecycleAction,
    CustomerProfileInternalOptions,
    CustomerProfileInternalResponse,
    CustomerProfileRegistrationPotentialConfirmation,
    CustomerProfileLinkedCustomerSearchResult,
    CustomerProfileHistoryResponse,
    CustomerProfileHistoryAuthorsResponse,
    CustomerProfileSummary,
    CustomerProfileSummariesResponse,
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

export async function getInternalCustomerProfile(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileInternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile?type=INTERNAL`;
    return unwrapData<CustomerProfileInternalResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getInternalCustomerProfileOptions(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileInternalOptions> {
    const qs = new URLSearchParams({ type: "INTERNAL", customerCode });
    const url = `${registryBase()}customers/profile/options?${qs.toString()}`;
    return unwrapData<CustomerProfileInternalOptions>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getExternalCustomerProfile(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileExternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile?type=EXTERNAL`;
    return unwrapData<CustomerProfileExternalResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getExternalCustomerProfileOptions(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileExternalOptions> {
    const qs = new URLSearchParams({ type: "EXTERNAL", customerCode });
    const url = `${registryBase()}customers/profile/options?${qs.toString()}`;
    return unwrapData<CustomerProfileExternalOptions>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getCustomerProfileSummary(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileSummary> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/summary`;
    return unwrapData<CustomerProfileSummary>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getCustomerProfileSummaries(
    customerCodes: string[],
    abortController?: AbortController
): Promise<CustomerProfileSummariesResponse> {
    const normalizedCodes = Array.from(
        new Set(customerCodes.map((code) => String(code ?? "").trim()).filter(Boolean))
    );
    if (!normalizedCodes.length) {
        return {
            items: [],
            meta: {
                requestedCount: 0,
                availableCount: 0,
                unavailableCount: 0,
                maxBatchSize: 50,
                calculatedAt: new Date(0).toISOString(),
            },
        };
    }

    const url = `${registryBase()}customers/profile/summaries`;
    return unwrapData<CustomerProfileSummariesResponse>(
        await FetchData(url, "POST", { customerCodes: normalizedCodes }, abortController)
    );
}


export async function searchInternalLinkedCustomerCandidates({
    customerCode,
    query = "",
    limit = 20,
    abortController,
}: {
    customerCode: string;
    query?: string;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileLinkedCustomerSearchResult> {
    const qs = new URLSearchParams({
        q: query,
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 50)),
    });
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/link-candidates?${qs.toString()}`;
    return unwrapData<CustomerProfileLinkedCustomerSearchResult>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function putInternalCustomerProfile({
    customerCode,
    expectedVersion,
    requestId,
    profile,
    registrationPotentialConfirmation,
    abortController,
}: {
    customerCode: string;
    expectedVersion: number;
    requestId: string;
    profile: CustomerProfileInternalContent;
    registrationPotentialConfirmation?: CustomerProfileRegistrationPotentialConfirmation | null;
    abortController?: AbortController;
}): Promise<CustomerProfileInternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile?type=INTERNAL`;
    const response = await FetchData(url, "PUT", { requestId, expectedVersion, profile, ...(registrationPotentialConfirmation ? { registrationPotentialConfirmation } : {}) }, abortController);
    return unwrapData<CustomerProfileInternalResponse>(response);
}

export async function getInterviewRegistrationPotential(customerCode: string, interviewId: string, abortController?: AbortController): Promise<{
    profile: CustomerProfileInternalResponse;
    interviewVersion: number;
    alreadyAssessed: boolean;
    assessedLevel: CustomerProfileRegistrationPotentialConfirmation["level"] | null;
}> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/registration-potential?${new URLSearchParams({ interviewId })}`;
    return unwrapData(await FetchData(url, "GET", undefined, abortController));
}

/** Dedicated PEX-protected assessment: no full profile draft is sent. */
export async function postInterviewRegistrationPotential({ customerCode, ...body }: {
    customerCode: string;
    requestId: string;
    expectedVersion: number;
    level: CustomerProfileRegistrationPotentialConfirmation["level"];
    confirmation?: CustomerProfileRegistrationPotentialConfirmation | null;
    interviewId: string;
    expectedInterviewVersion: number;
}): Promise<CustomerProfileInternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/interview/registration-potential`;
    return unwrapData<CustomerProfileInternalResponse>(await FetchData(url, "POST", body));
}

export async function postInternalCustomerProfileLifecycle({
    customerCode,
    expectedVersion,
    requestId,
    action,
    reason,
    abortController,
}: {
    customerCode: string;
    expectedVersion: number;
    requestId: string;
    action: CustomerProfileInternalLifecycleAction;
    reason?: string | null;
    abortController?: AbortController;
}): Promise<CustomerProfileInternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/internal/lifecycle`;
    const response = await FetchData(
        url,
        "POST",
        { requestId, expectedVersion, action, ...(reason ? { reason } : {}) },
        abortController
    );
    return unwrapData<CustomerProfileInternalResponse>(response);
}

export async function putExternalCustomerProfile({
    customerCode,
    expectedVersion,
    requestId,
    profile,
    abortController,
}: {
    customerCode: string;
    expectedVersion: number;
    requestId: string;
    profile: CustomerProfileExternalContent;
    abortController?: AbortController;
}): Promise<CustomerProfileExternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile?type=EXTERNAL`;
    const response = await FetchData(url, "PUT", { requestId, expectedVersion, profile }, abortController);
    return unwrapData<CustomerProfileExternalResponse>(response);
}

export async function getExternalAssignment(
    customerCode: string,
    abortController?: AbortController
): Promise<CustomerProfileAssignmentResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external-assignment`;
    return unwrapData<CustomerProfileAssignmentResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function searchExternalAssignmentCandidates({
    query = "",
    limit = 20,
    abortController,
}: {
    query?: string;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileCandidateSearchResult> {
    const qs = new URLSearchParams({
        q: query,
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 50)),
    });
    const url = `${registryBase()}customers/profile/external-assignment/candidates?${qs.toString()}`;
    return unwrapData<CustomerProfileCandidateSearchResult>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function putExternalAssignment({
    customerCode,
    expectedVersion,
    requestId,
    assigneeUserIds,
    abortController,
}: {
    customerCode: string;
    expectedVersion: number;
    requestId: string;
    assigneeUserIds: string[];
    abortController?: AbortController;
}): Promise<CustomerProfileAssignmentResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external-assignment`;
    const response = await FetchData(
        url,
        "PUT",
        { requestId, expectedVersion, assigneeUserIds },
        abortController
    );
    return unwrapData<CustomerProfileAssignmentResponse>(response);
}

export async function revokeExternalAssignment({
    customerCode,
    expectedVersion,
    requestId,
    abortController,
}: {
    customerCode: string;
    expectedVersion: number;
    requestId: string;
    abortController?: AbortController;
}): Promise<CustomerProfileAssignmentResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external-assignment`;
    const response = await FetchData(
        url,
        "DELETE",
        { requestId, expectedVersion },
        abortController
    );
    return unwrapData<CustomerProfileAssignmentResponse>(response);
}

export async function getExternalAssignmentsBatchContext(
    customerCodes: string[],
    abortController?: AbortController
): Promise<CustomerProfileExternalAssignmentContextResponse> {
    const normalizedCodes = Array.from(
        new Set(customerCodes.map((code) => String(code ?? "").trim()).filter(Boolean))
    );
    if (!normalizedCodes.length) {
        return {
            items: [],
            meta: {
                requestedCount: 0,
                availableCount: 0,
                unavailableCount: 0,
                maxBatchSize: 50,
                calculatedAt: new Date(0).toISOString(),
            },
        };
    }
    if (normalizedCodes.length > 50) {
        throw new Error("Il contesto assegnazioni supporta al massimo 50 clienti per richiesta");
    }

    const url = `${registryBase()}customers/profile/external-assignments/context`;
    return unwrapData<CustomerProfileExternalAssignmentContextResponse>(
        await FetchData(url, "POST", { customerCodes: normalizedCodes }, abortController)
    );
}

export async function putExternalAssignmentsBatch({
    requestId,
    assigneeUserIds,
    items,
    abortController,
}: {
    requestId: string;
    assigneeUserIds: string[];
    items: Array<{ customerCode: string; expectedVersion: number }>;
    abortController?: AbortController;
}): Promise<CustomerProfileBatchAssignmentResponse> {
    const url = `${registryBase()}customers/profile/external-assignments/batch`;
    return unwrapData<CustomerProfileBatchAssignmentResponse>(
        await FetchData(url, "POST", { requestId, assigneeUserIds, items }, abortController)
    );
}


export async function getCustomerProfileHistory({
    customerCode,
    type,
    offset = 0,
    limit = 20,
    actorId,
    abortController,
}: {
    customerCode: string;
    type: "INTERNAL" | "EXTERNAL";
    offset?: number;
    limit?: number;
    actorId?: string;
    abortController?: AbortController;
}): Promise<CustomerProfileHistoryResponse> {
    const qs = new URLSearchParams({
        type,
        ofs: String(Math.max(0, Math.floor(offset))),
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 100)),
    });
    if (actorId !== undefined) qs.set("actorId", actorId);
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/history?${qs.toString()}`;
    return unwrapData<CustomerProfileHistoryResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function getExternalAssignmentHistory({
    customerCode,
    offset = 0,
    limit = 20,
    actorId,
    abortController,
}: {
    customerCode: string;
    offset?: number;
    limit?: number;
    actorId?: string;
    abortController?: AbortController;
}): Promise<CustomerProfileHistoryResponse> {
    const qs = new URLSearchParams({
        ofs: String(Math.max(0, Math.floor(offset))),
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 100)),
    });
    if (actorId !== undefined) qs.set("actorId", actorId);
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external-assignment/history?${qs.toString()}`;
    return unwrapData<CustomerProfileHistoryResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

/** Server-side actor pagination; these calls never load the complete history. */
export async function getCustomerProfileHistoryAuthors({
    customerCode,
    type,
    offset = 0,
    limit = 5,
    abortController,
}: {
    customerCode: string;
    type: "INTERNAL" | "EXTERNAL";
    offset?: number;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileHistoryAuthorsResponse> {
    const qs = new URLSearchParams({
        type,
        view: "authors",
        ofs: String(Math.max(0, Math.floor(offset))),
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 100)),
    });
    return unwrapData<CustomerProfileHistoryAuthorsResponse>(
        await FetchData(`${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/history?${qs.toString()}`, "GET", undefined, abortController)
    );
}

export async function getExternalAssignmentHistoryAuthors({
    customerCode,
    offset = 0,
    limit = 5,
    abortController,
}: {
    customerCode: string;
    offset?: number;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileHistoryAuthorsResponse> {
    const qs = new URLSearchParams({
        view: "authors",
        ofs: String(Math.max(0, Math.floor(offset))),
        limit: String(Math.min(Math.max(Math.floor(limit), 1), 100)),
    });
    return unwrapData<CustomerProfileHistoryAuthorsResponse>(
        await FetchData(`${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external-assignment/history?${qs.toString()}`, "GET", undefined, abortController)
    );
}

export function extractProfileConflict(error: any): CustomerProfileConflict | null {
    if (Number(error?.status) !== 409) return null;
    const payload = error?.message;
    const detail = payload?.error ?? payload;
    const code = String(detail?.code ?? "").trim();
    if (!code) return null;
    return {
        code,
        expectedVersion: Number.isFinite(Number(detail?.expectedVersion))
            ? Number(detail.expectedVersion)
            : undefined,
        currentVersion: Number.isFinite(Number(detail?.currentVersion))
            ? Number(detail.currentVersion)
            : undefined,
        message: typeof detail?.message === "string" ? detail.message : undefined,
    };
}

export function extractProfileApiMessage(error: any, fallback: string): string {
    const payload = error?.message;
    const detail = payload?.error ?? payload;
    if (typeof detail?.message === "string" && detail.message.trim()) return detail.message;
    if (typeof payload === "string" && payload.trim()) return payload;
    if (typeof error?.message === "string" && error.message.trim()) return error.message;
    return fallback;
}

export async function getExternalVisits({
    customerCode,
    cursor,
    limit = 20,
    abortController,
}: {
    customerCode: string;
    cursor?: string | null;
    limit?: number;
    abortController?: AbortController;
}): Promise<CustomerProfileExternalVisitsResponse> {
    const qs = new URLSearchParams({ limit: String(Math.min(Math.max(Math.floor(limit), 1), 50)) });
    if (cursor) qs.set("cursor", cursor);
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external/visits?${qs.toString()}`;
    return unwrapData<CustomerProfileExternalVisitsResponse>(
        await FetchData(url, "GET", undefined, abortController)
    );
}

export async function createExternalVisit({
    customerCode,
    requestId,
    visit,
    abortController,
}: {
    customerCode: string;
    requestId: string;
    visit: CustomerProfileExternalVisitContent;
    abortController?: AbortController;
}): Promise<CustomerProfileExternalVisit> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external/visits`;
    const response = await FetchData(url, "POST", { requestId, visit }, abortController);
    return unwrapData<{ visit: CustomerProfileExternalVisit }>(response).visit;
}

export async function updateExternalVisit({
    customerCode,
    visitId,
    expectedVersion,
    requestId,
    visit,
    abortController,
}: {
    customerCode: string;
    visitId: string;
    expectedVersion: number;
    requestId: string;
    visit: CustomerProfileExternalVisitContent;
    abortController?: AbortController;
}): Promise<CustomerProfileExternalVisit> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/external/visits/${encodeURIComponent(visitId)}`;
    const response = await FetchData(url, "PUT", { requestId, expectedVersion, visit }, abortController);
    return unwrapData<{ visit: CustomerProfileExternalVisit }>(response).visit;
}

/** Explicit, auditable confirmation; the server stamps verifier and time. */
export async function verifyInternalCustomerPartnership({
    customerCode, expectedVersion, requestId, value,
}: { customerCode: string; expectedVersion: number; requestId: string; value: string }): Promise<CustomerProfileInternalResponse> {
    const url = `${registryBase()}customers/${encodeURIComponent(customerCode)}/profile/internal/partnerships/verify`;
    const response = await FetchData(url, "POST", { expectedVersion, requestId, value });
    return unwrapData<CustomerProfileInternalResponse>(response);
}
