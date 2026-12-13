import type { MepaTemporalPlanSubmission, MepaTemporalReviewBatch, MepaManualTimelineEventInput, MepaTimelineExperienceEvent, MepaTimelineExperienceReadModel } from "../domain/timeline.types";
import { MutableRefObject } from "react";
import { v4 as uuidv4 } from "uuid";
import { getAuthToken } from "utils/auth/authToken";
import {
    CreateMepaQuotationFromTenderResponse,
    MepaChatMessage,
    MepaEvidenceDetail,
    MepaManualDescriptiveItem,
    MepaProductIndexBootstrapMode,
    MepaProductIndexBootstrapResult,
    MepaProductIndexOverview,
    MepaProductIndexRunNextResult,
    MepaProductIndexRunResult,
    MepaProductRagControlPlane,
    MepaProductSearchResponseData,
    MepaProductMatchingBatchResult,
    MepaProductAgentsPipelineResult,
    MepaProductSearchStats,
    MepaRagResponseData,
    MepaRagStats,
    MepaDossierOperationalReport,
    MepaTenderChatResponseData,
    MepaTenderChatMode,
    MepaChatTurnEnvelope,
    MepaChatTurn,
    MepaTenderReadiness,
    MepaTenderDocument,
    MepaTenderDocumentsSummary,
    MepaWorkspaceDocumentCategory,
    MepaWorkspaceDocumentScope,
    MepaDocumentTag,
    MepaDocumentTagColor,
    MepaDocumentFolder,
    MepaDocumentFolderCatalog,
    MepaDocumentPreview,
    MepaTenderDecision,
    MepaTenderParticipationAssessment,
    MepaParticipationApiMeta,
    MepaParticipationAuditEvent,
    MepaParticipationPortfolioReadModel,
    MepaParticipationPortfolioQualification,
    MepaParticipationFinalAcceptanceReport,
    MepaParticipationEconomicInputSet,
    MepaParticipationRequirementStatus,
    MepaTenderDecisionChecklist,
    MepaTenderScreeningItem,
    MepaTenderAdminDossier,
    MepaAdminDossierExport,
    MepaAdminDossierItemStatus,
    MepaSubmissionWorkspace,
    MepaEnterpriseReadiness,
    MepaCompanyProfileVersion,
    MepaQuotationLink,
    MepaQuotationLinkInput,
    MepaQuotationDraftExtra,
    MepaTenderQuotationBridge,
    TenderQuoteHandoff,
    TenderQuoteCreateOverrides,
} from "../types";
import { validateMepaParticipationApiResponse } from "../features/participation/participation.contract";

const AI_BASE = import.meta.env.VITE_API_AI;
const ORDER_BASE = import.meta.env.VITE_API_ORDERS ?? import.meta.env.VITE_API_ORDER ?? "";

export type MepaAiHttpError = {
    status: number;
    payload: unknown;
    retryAfterMs?: number;
    rateLimit?: {
        limit?: number;
        remaining?: number;
        reset?: number;
    };
};

export function parseMepaRetryAfterMs(value: string | null, nowMs = Date.now()): number | undefined {
    const raw = String(value ?? "").trim();
    if (!raw) return undefined;
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.max(0, Math.ceil(seconds * 1000));
    const timestamp = Date.parse(raw);
    if (!Number.isFinite(timestamp)) return undefined;
    return Math.max(0, timestamp - nowMs);
}

function numberHeader(headers: Headers, name: string): number | undefined {
    const value = Number(headers.get(name));
    return Number.isFinite(value) ? value : undefined;
}

function timeBucketedMepaOperationKey(scope: string, windowMs = 10_000): string {
    const bucket = Math.floor(Date.now() / Math.max(1_000, windowMs));
    return `${scope}-${bucket}`;
}

/**
 * Low-level HTTP adapter for the MEPA AI service.
 *
 * Responsibilities are intentionally limited to transport concerns:
 * attaching the auth token, serializing JSON bodies, wiring AbortController
 * and surfacing a normalized error payload. Domain-specific mapping must stay
 * inside feature hooks/selectors, not in this transport layer.
 */
function buildAbortSignal(signal: AbortSignal, timeoutMs?: number): { signal: AbortSignal; cleanup: () => void } {
    if (!timeoutMs || timeoutMs <= 0) return { signal, cleanup: () => undefined };
    const timeoutController = new AbortController();
    const timeoutId = window.setTimeout(() => timeoutController.abort(), timeoutMs);
    const forwardAbort = () => timeoutController.abort();
    if (typeof AbortSignal !== "undefined" && typeof (AbortSignal as any).any === "function") {
        return {
            signal: (AbortSignal as any).any([signal, timeoutController.signal]),
            cleanup: () => window.clearTimeout(timeoutId),
        };
    }
    if (signal.aborted) timeoutController.abort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
    return {
        signal: timeoutController.signal,
        cleanup: () => {
            window.clearTimeout(timeoutId);
            signal.removeEventListener("abort", forwardAbort);
        },
    };
}

async function fetchAI<T>(
    url: string,
    method: string,
    body: unknown,
    abortController: MutableRefObject<AbortController | null>,
    options?: { timeoutMs?: number; cache?: RequestCache }
): Promise<T> {
    if (!abortController.current) abortController.current = new AbortController();

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body != null) headers["Content-Type"] = "application/json";

    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const requestSignal = buildAbortSignal(abortController.current.signal, options?.timeoutMs);
    try {
        const res = await fetch(url, {
            method,
            headers,
            body: body == null ? undefined : JSON.stringify(body),
            signal: requestSignal.signal,
            ...(options?.cache ? { cache: options.cache } : {}),
        });

        if (!res.ok) {
            let payload: unknown = null;
            try {
                payload = await res.json();
            } catch {
                payload = await res.text();
            }
            const error: MepaAiHttpError = {
                status: res.status,
                payload,
                retryAfterMs: parseMepaRetryAfterMs(res.headers.get("retry-after")),
                rateLimit: {
                    limit: numberHeader(res.headers, "x-ratelimit-limit"),
                    remaining: numberHeader(res.headers, "x-ratelimit-remaining"),
                    reset: numberHeader(res.headers, "x-ratelimit-reset"),
                },
            };
            throw error;
        }

        return (await res.json()) as T;
    } finally {
        requestSignal.cleanup();
    }
}

/**
 * Adapter HTTP minimo verso il modulo Orders.
 *
 * Il bridge finale crea davvero la quotazione in service-orders, quindi questa
 * funzione riusa lo stesso token bearer ma punta al base URL del modulo
 * Quotazioni invece che a service-ai.
 */
async function fetchOrders<T>(
    url: string,
    method: string,
    body: unknown,
    abortController: MutableRefObject<AbortController | null>,
): Promise<T> {
    if (!abortController.current) abortController.current = new AbortController();

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body != null) headers["Content-Type"] = "application/json";

    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(url, {
        method,
        headers,
        body: body == null ? undefined : JSON.stringify(body),
        signal: abortController.current.signal,
    });

    const contentType = String(res.headers.get("content-type") ?? "").toLowerCase();
    const payload = contentType.includes("application/json")
        ? await res.json().catch(() => null)
        : await res.text().catch(() => null);

    if (!res.ok) {
        throw { status: res.status, payload };
    }

    return payload as T;
}

/**
 * Creates or schedules the full MEPA analysis job for a tender workspace.
 *
 * The caller controls rebuild/immediate execution, while the backend owns the
 * orchestration. The generated idempotency key protects the service from quick
 * repeated clicks while still allowing explicit new runs when requested.
 */
export async function startMepaAnalysis(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentIds?: string[];
    forceRebuild?: boolean;
    runImmediately?: boolean;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/analysis-jobs`,
        "POST",
        {
            documentIds: params.documentIds ?? [],
            forceRebuild: params.forceRebuild ?? false,
            runImmediately: params.runImmediately ?? false,
            idempotencyKey: timeBucketedMepaOperationKey(`analysis-${params.tenderId}`),
        },
        params.abortController
    );
}

/**
 * Runs an on-demand catalog search for a single product description.
 *
 * Used by manual review flows, not by the full batch pipeline. Keeping it as a
 * dedicated endpoint wrapper prevents UI code from rebuilding product-search
 * URLs and default options in multiple places.
 */
export async function matchMepaProducts(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    description: string;
    includeIcecat?: boolean;
    limit?: number;
}): Promise<{ success: boolean; data: MepaProductSearchResponseData }> {
    return fetchAI<{ success: boolean; data: MepaProductSearchResponseData }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/product-matches`,
        "POST",
        {
            description: params.description,
            includeIcecat: params.includeIcecat ?? true,
            limit: params.limit ?? 8,
        },
        params.abortController
    );
}

/**
 * Starts the agentic product extraction + catalog matching pipeline.
 *
 * This is the heavy product workflow. Defaults are intentionally conservative
 * enough for large tenders but still caller-overridable for diagnostics.
 */
export async function runMepaProductAgentsPipeline(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    forceRebuild?: boolean;
    includeIcecat?: boolean;
    limitPerItem?: number;
    maxItems?: number;
}): Promise<{ success: boolean; data: MepaProductAgentsPipelineResult }> {
    return fetchAI<{ success: boolean; data: MepaProductAgentsPipelineResult }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/agents/product-pipeline/run`,
        "POST",
        {
            forceRebuild: params.forceRebuild ?? true,
            includeIcecat: params.includeIcecat ?? true,
            limitPerItem: params.limitPerItem ?? 12,
            maxItems: params.maxItems ?? 160,
        },
        params.abortController
    );
}

/**
 * Executes Vespa/catalog matching for many extracted items in one backend job.
 *
 * The UI sends validation status filters instead of raw item arrays so the
 * backend remains the source of truth for which rows are eligible.
 */
export async function runMepaProductMatchingBatch(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    validationStatuses?: Array<"VALIDATED" | "CORRECTED" | "PENDING_REVIEW">;
    includeIcecat?: boolean;
    limitPerItem?: number;
    maxItems?: number;
    onlyWithEvidence?: boolean;
    minFinalScore?: number;
}): Promise<{ success: boolean; data: MepaProductMatchingBatchResult }> {
    return fetchAI<{ success: boolean; data: MepaProductMatchingBatchResult }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/product-matches/run-batch`,
        "POST",
        {
            validationStatuses: params.validationStatuses ?? ["VALIDATED", "CORRECTED", "PENDING_REVIEW"],
            includeIcecat: params.includeIcecat ?? true,
            limitPerItem: params.limitPerItem ?? 8,
            maxItems: params.maxItems ?? 100,
            onlyWithEvidence: params.onlyWithEvidence ?? true,
            minFinalScore: params.minFinalScore ?? 0.5,
        },
        params.abortController
    );
}

/**
 * Sends a user question to the tender chat endpoint.
 *
 * The request defaults to FULL_CONTEXT with dossier and validated data enabled,
 * because the MEPA chat is intended to answer from governed workspace evidence,
 * not from a generic LLM conversation.
 */
export async function askMepaAi(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    question: string;
    threadId?: string;
    mode?: MepaTenderChatMode;
    includeDossier?: boolean;
    includeValidatedData?: boolean;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderChatResponseData }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/messages`,
        "POST",
        {
            question: params.question,
            threadId: params.threadId,
            mode: params.mode ?? "FULL_CONTEXT",
            includeDossier: params.includeDossier ?? true,
            includeValidatedData: params.includeValidatedData ?? true,
        },
        params.abortController
    );
}

export function createMepaChatClientTurnId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return uuidv4();
}

/**
 * Creates an idempotent durable chat turn. The request returns as soon as the
 * turn is accepted; generation continues server-side and is observed through
 * the realtime channel or durable GET fallback.
 */
export async function createMepaChatTurn(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    clientTurnId: string;
    question: string;
    threadId?: string;
    mode?: MepaTenderChatMode;
    includeDossier?: boolean;
    includeValidatedData?: boolean;
}) {
    return fetchAI<{ success: boolean; data: MepaChatTurnEnvelope }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/turns`,
        "POST",
        {
            clientTurnId: params.clientTurnId,
            question: params.question,
            threadId: params.threadId,
            mode: params.mode ?? "FULL_CONTEXT",
            includeDossier: params.includeDossier ?? true,
            includeValidatedData: params.includeValidatedData ?? true,
        },
        params.abortController,
        { timeoutMs: 20_000 },
    );
}

export async function getMepaChatTurn(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    turnId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaChatTurnEnvelope }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/turns/${encodeURIComponent(params.turnId)}`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 15_000 },
    );
}

export async function listMepaChatTurns(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    threadId?: string;
    activeOnly?: boolean;
    limit?: number;
}) {
    const qs = new URLSearchParams();
    if (params.threadId) qs.set("threadId", params.threadId);
    qs.set("activeOnly", String(params.activeOnly ?? false));
    qs.set("limit", String(params.limit ?? 20));
    return fetchAI<{ success: boolean; data: { threadId: string; turns: MepaChatTurn[]; runtime?: Record<string, any> } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/turns?${qs.toString()}`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 15_000 },
    );
}

export async function cancelMepaChatTurn(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    turnId: string;
}) {
    return fetchAI<{ success: boolean; data: { turn: MepaChatTurn; cancelled: boolean } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/turns/${encodeURIComponent(params.turnId)}/cancel`,
        "POST",
        null,
        params.abortController,
        { timeoutMs: 15_000 },
    );
}

/**
 * Loads persisted chat memory for the current tender/thread.
 *
 * The controller uses this to rehydrate the chat tab and avoid losing context
 * when the user switches between workspace tabs.
 */
export async function getMepaChatMessages(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    threadId?: string;
    limit?: number;
}) {
    const qs = new URLSearchParams();
    if (params.threadId) qs.set("threadId", params.threadId);
    qs.set("limit", String(params.limit ?? 50));
    return fetchAI<{
        success: boolean;
        data: { threadId: string; thread?: any; memory?: any; messages: MepaChatMessage[] };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/messages?${qs.toString()}`,
        "GET",
        null,
        params.abortController
    );
}

export async function resetMepaChatThread(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    threadId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: { threadId: string; archivedMessages: number; resetAt: string; structuredMemory?: any; reasonCode?: string };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/chat/threads/${encodeURIComponent(params.threadId)}/reset`,
        "POST",
        null,
        params.abortController,
    );
}

export type MepaTenderUploadDocumentPayload = {
    documentId?: string;
    documentTitle?: string;
    documentType?: string;
    fileName?: string;
    mimeType?: string;
    rawFileBase64?: string;
    text?: string;
    workspacePolicy?: {
        scope: MepaWorkspaceDocumentScope;
        category: MepaWorkspaceDocumentCategory;
        note?: string | null;
    };
};

/**
 * Uploads raw or text-only tender documents to service-ai.
 *
 * Current contract supports Base64 payloads. Browser controllers therefore
 * sequence conversions to reduce memory spikes before calling this transport.
 */
export async function uploadMepaTenderDocuments(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documents: MepaTenderUploadDocumentPayload[];
    forceRebuild?: boolean;
    stageOnly?: boolean;
    idempotencyKey?: string;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/upload`,
        "POST",
        {
            documents: params.documents,
            forceRebuild: params.forceRebuild ?? true,
            stageOnly: params.stageOnly ?? false,
            idempotencyKey: params.idempotencyKey,
        },
        params.abortController
    );
}

/**
 * Reads the document list and summary for a tender workspace.
 *
 * The summary powers dashboard counters while the document list powers both the
 * document tab and overview preview.
 */
export async function getMepaTenderDocumentReadiness(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/readiness`,
        "GET",
        null,
        params.abortController
    );
}

export async function getMepaDocumentIngestionJob(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    jobId: string;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/ingestion-jobs/${encodeURIComponent(params.jobId)}`,
        "GET",
        null,
        params.abortController
    );
}

export async function getMepaTenderDocuments(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{
    success: boolean;
    data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
}> {
    return fetchAI<{
        success: boolean;
        data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents`,
        "GET",
        null,
        params.abortController
    );
}

export async function getMepaTenderDocumentFolders(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{ success: boolean; data: MepaDocumentFolderCatalog }> {
    return fetchAI(`${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-folders`, "GET", null, params.abortController);
}

export async function createMepaTenderDocumentFolder(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    name: string;
    parentFolderId?: string | null;
}): Promise<{ success: boolean; data: { folder: MepaDocumentFolder } }> {
    return fetchAI(`${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-folders`, "POST", { name: params.name, parentFolderId: params.parentFolderId ?? null }, params.abortController);
}

export async function renameMepaTenderDocumentFolder(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    folderId: string;
    expectedVersion: number;
    name: string;
}): Promise<{ success: boolean; data: { folder: MepaDocumentFolder } }> {
    return fetchAI(`${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-folders/${encodeURIComponent(params.folderId)}`, "PATCH", { expectedVersion: params.expectedVersion, name: params.name }, params.abortController);
}

export async function deleteMepaTenderDocumentFolder(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    folderId: string;
    expectedVersion: number;
}): Promise<{ success: boolean; data: { archived: true; folderId: string; movedDocuments: number } }> {
    return fetchAI(`${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-folders/${encodeURIComponent(params.folderId)}`, "DELETE", { expectedVersion: params.expectedVersion }, params.abortController);
}

export async function moveMepaTenderDocumentToFolder(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentId: string;
    expectedRevision: number;
    folderId: string | null;
}) {
    return fetchAI(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/${encodeURIComponent(params.documentId)}/folder`,
        "PATCH",
        { expectedRevision: params.expectedRevision, folderId: params.folderId },
        params.abortController,
    );
}

export async function getMepaTenderDocumentTags(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{ success: boolean; data: { version: string; tags: MepaDocumentTag[] } }> {
    return fetchAI(`${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-tags`, "GET", null, params.abortController);
}

export async function createMepaTenderDocumentTag(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    label: string;
    color: MepaDocumentTagColor;
}) {
    return fetchAI<{ success: boolean; data: { tag: MepaDocumentTag } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-tags`,
        "POST",
        { label: params.label, color: params.color },
        params.abortController,
    );
}

export async function updateMepaTenderDocumentTag(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    tagId: string;
    expectedVersion: number;
    label: string;
    color: MepaDocumentTagColor;
}) {
    return fetchAI<{ success: boolean; data: { tag: MepaDocumentTag } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-tags/${encodeURIComponent(params.tagId)}`,
        "PATCH",
        { expectedVersion: params.expectedVersion, label: params.label, color: params.color },
        params.abortController,
    );
}

export async function archiveMepaTenderDocumentTag(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    tagId: string;
    expectedVersion: number;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/document-tags/${encodeURIComponent(params.tagId)}`,
        "DELETE",
        { expectedVersion: params.expectedVersion },
        params.abortController,
    );
}

export async function updateMepaTenderDocumentTags(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentId: string;
    expectedRevision: number;
    tagIds: string[];
}): Promise<{ success: boolean; data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary } }> {
    return fetchAI(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/${encodeURIComponent(params.documentId)}/tags`,
        "PATCH",
        { expectedRevision: params.expectedRevision, tagIds: params.tagIds },
        params.abortController,
    );
}

export async function getMepaTenderDocumentPreview(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentId: string;
    sheet?: string | null;
}): Promise<{ success: boolean; data: MepaDocumentPreview }> {
    const query = params.sheet ? `?sheet=${encodeURIComponent(params.sheet)}` : "";
    return fetchAI(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/${encodeURIComponent(params.documentId)}/preview${query}`,
        "GET",
        null,
        params.abortController,
    );
}

export async function fetchMepaTenderDocumentBlob(params: {
    tenderId: string;
    documentId: string;
    disposition?: "inline" | "attachment";
    signal?: AbortSignal;
}): Promise<{ blob: Blob; fileName: string }> {
    const token = getAuthToken();
    const headers: Record<string, string> = { Accept: "*/*" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/${encodeURIComponent(params.documentId)}/content?disposition=${params.disposition ?? "inline"}`,
        { method: "GET", headers, signal: params.signal },
    );
    if (!response.ok) throw new Error(`Download documento non riuscito (${response.status})`);
    const disposition = response.headers.get("content-disposition") ?? "";
    const utfName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    const plainName = disposition.match(/filename="([^"]+)"/i)?.[1];
    return { blob: await response.blob(), fileName: utfName ? decodeURIComponent(utfName) : plainName ?? "document" };
}

/**
 * Removes one uploaded tender document from the workspace.
 *
 * The reason is always explicit so audit logs can explain whether a deletion was
 * user-driven, cleanup-driven or part of a future governance flow.
 */
export async function deleteMepaTenderDocument(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentId: string;
    reason?: string;
    applyImmediately?: boolean;
}): Promise<{
    success: boolean;
    data: { deleted: MepaTenderDocument; documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
}> {
    return fetchAI<{
        success: boolean;
        data: { deleted: MepaTenderDocument; documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/${encodeURIComponent(params.documentId)}`,
        "DELETE",
        {
            reason: params.reason ?? "Documento rimosso dal workspace MEPA",
            applyImmediately: params.applyImmediately ?? false,
        },
        params.abortController
    );
}

/** Cancels staged document changes and restores the last confirmed document set. */
export async function discardMepaTenderDocumentChanges(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{
    success: boolean;
    data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
}> {
    return fetchAI<{
        success: boolean;
        data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/edit-session/discard`,
        "POST",
        { idempotencyKey: timeBucketedMepaOperationKey(`decision-evaluate-${params.tenderId}`) },
        params.abortController
    );
}

/** Applies staged document changes and rebuilds the tender AI/RAG outputs. */
export async function confirmAndRebuildMepaTenderDocuments(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{
    success: boolean;
    data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary; result?: any };
}> {
    return fetchAI<{
        success: boolean;
        data: { documents: MepaTenderDocument[]; summary: MepaTenderDocumentsSummary; result?: any };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/confirm-and-rebuild`,
        "POST",
        { runImmediately: true },
        params.abortController
    );
}

/**
 * Runs the AI form-prefill agent against the indexed tender context.
 *
 * Documents can be passed for legacy compatibility, but the optimized flow
 * uploads/indexes documents first and invokes this agent with an empty payload.
 */
export async function runMepaTenderFormPrefillAgent(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documents?: MepaTenderUploadDocumentPayload[];
    forceRebuild?: boolean;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/agents/form-prefill/run`,
        "POST",
        {
            documents: params.documents ?? [],
            forceRebuild: params.forceRebuild ?? true,
            debugMode: true,
            writeDebugLog: true,
            debugLogLabel: "gara-test-1",
        },
        params.abortController
    );
}

/**
 * Indexes plain text for a tender document.
 *
 * Useful for fallback/manual ingestion paths where text is already available and
 * the client does not need to send the original binary payload.
 */
export async function indexMepaDocumentText(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    documentId: string;
    documentTitle?: string;
    documentType?: string;
    text: string;
    forceRebuild?: boolean;
    runImmediately?: boolean;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/documents/index`,
        "POST",
        {
            documentId: params.documentId,
            documentTitle: params.documentTitle,
            documentType: params.documentType,
            text: params.text,
            forceRebuild: params.forceRebuild ?? false,
        },
        params.abortController
    );
}

/**
 * Executes a direct RAG search inside the tender document corpus.
 *
 * This powers diagnostics and evidence-oriented features. User-facing chat goes
 * through askMepaAi so reasoning and answer formatting remain server-governed.
 */
export async function searchMepaRag(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    q: string;
    limit?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaRagResponseData; meta?: Record<string, unknown> }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/rag/search?q=${encodeURIComponent(params.q)}&limit=${params.limit ?? 8}`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Fetches one evidence chunk by id for the explainability modal.
 */
export async function getMepaEvidence(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    chunkId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaEvidenceDetail }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/evidence/${encodeURIComponent(params.chunkId)}`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Reads RAG corpus statistics for the tender workspace.
 */
export async function getMepaRagStats(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaRagStats }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/rag/stats`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 }
    );
}

/**
 * Loads backend readiness checks for the selected tender.
 */
export async function getMepaTenderReadiness(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderReadiness }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/readiness`,
        "GET",
        null,
        params.abortController
    );
}

/** Loads the persisted pre-GO/NO-GO participation assessment. */
export async function getMepaTenderParticipationAssessment(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: MepaTenderParticipationAssessment;
        meta: MepaParticipationApiMeta;
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/participation-screening`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 },
    ).then(validateMepaParticipationApiResponse);
}

/** Explicit governed re-evaluation. Initial participation materialization is owned by the workspace DAG. */
export async function evaluateMepaTenderParticipationAssessment(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    expectedRevision: number;
    idempotencyKey: string;
}) {
    return fetchAI<{
        success: boolean;
        data: MepaTenderParticipationAssessment;
        meta: MepaParticipationApiMeta;
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/participation-screening/evaluate`,
        "POST",
        {
            command: {
                expectedRevision: params.expectedRevision,
                idempotencyKey: params.idempotencyKey,
            },
        },
        params.abortController,
        { timeoutMs: 45_000 },
    ).then(validateMepaParticipationApiResponse);
}

/** Applies human review to dynamically extracted participation requirements. */
export async function updateMepaTenderParticipationRequirements(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    expectedRevision: number;
    idempotencyKey: string;
    requirements: Array<{
        requirementId: string;
        status: MepaParticipationRequirementStatus | null;
        note?: string | null;
    }>;
}) {
    return fetchAI<{
        success: boolean;
        data: MepaTenderParticipationAssessment;
        meta: MepaParticipationApiMeta;
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/participation-screening/requirements`,
        "PATCH",
        {
            command: {
                expectedRevision: params.expectedRevision,
                idempotencyKey: params.idempotencyKey,
            },
            requirements: params.requirements,
        },
        params.abortController,
        { timeoutMs: 20_000 },
    ).then(validateMepaParticipationApiResponse);
}

/** Persists and recalculates the preliminary economic feasibility bridge. */
export async function updateMepaTenderParticipationEconomicInputs(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    expectedRevision: number;
    idempotencyKey: string;
    inputs: Partial<MepaParticipationEconomicInputSet>;
}) {
    return fetchAI<{
        success: boolean;
        data: MepaTenderParticipationAssessment;
        meta: MepaParticipationApiMeta;
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/participation-screening/economic-inputs`,
        "PATCH",
        {
            command: {
                expectedRevision: params.expectedRevision,
                idempotencyKey: params.idempotencyKey,
            },
            inputs: params.inputs,
        },
        params.abortController,
        { timeoutMs: 20_000 },
    ).then(validateMepaParticipationApiResponse);
}

/** Loads immutable participation governance events for a tender. */
export async function getMepaTenderParticipationAudit(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    limit?: number;
}) {
    const query = new URLSearchParams({
        limit: String(params.limit ?? 30),
    });
    return fetchAI<{ success: boolean; data: MepaParticipationAuditEvent[] }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/participation-screening/audit?${query.toString()}`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 },
    );
}

/** Loads the governed preliminary-decision portfolio projection. */
export async function getMepaParticipationPortfolio(params: {
    abortController: MutableRefObject<AbortController | null>;
    limit?: number;
}) {
    const query = new URLSearchParams({
        limit: String(params.limit ?? 100),
    });
    return fetchAI<{ success: boolean; data: MepaParticipationPortfolioReadModel }>(
        `${AI_BASE}v1/mepa/participation-screening/portfolio?${query.toString()}`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 },
    );
}

/** Runs multi-tender preliminary-decision qualification. */
export async function qualifyMepaParticipationPortfolio(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderIds: string[];
}) {
    return fetchAI<{
        success: boolean;
        data: MepaParticipationPortfolioQualification;
    }>(
        `${AI_BASE}v1/mepa/participation-screening/portfolio/qualify`,
        "POST",
        { tenderIds: params.tenderIds },
        params.abortController,
        { timeoutMs: 30_000 },
    );
}

/** Loads the latest persisted M2.6.7 final acceptance report. */
export async function getLatestMepaParticipationFinalAcceptance(params: {
    abortController: MutableRefObject<AbortController | null>;
}) {
    return fetchAI<{
        success: boolean;
        data: MepaParticipationFinalAcceptanceReport | null;
    }>(
        `${AI_BASE}v1/mepa/participation-screening/final-qualification/latest`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 },
    );
}

/** Runs and persists the final M2.6.7 multi-tender acceptance. */
export async function runMepaParticipationFinalAcceptance(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderIds: string[];
}) {
    return fetchAI<{
        success: boolean;
        data: MepaParticipationFinalAcceptanceReport;
    }>(
        `${AI_BASE}v1/mepa/participation-screening/final-qualification`,
        "POST",
        { tenderIds: params.tenderIds },
        params.abortController,
        { timeoutMs: 45_000 },
    );
}

/** Loads the governed GO/NO-GO decision read model for the selected tender. */
export async function getMepaTenderDecision(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderDecision }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/decision`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Loads the Milestone 1 diagnostic quality gate for the selected tender.
 */
export async function getMepaAnalysisDiagnostics(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: import("../types").MepaAnalysisDiagnostics }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/analysis-diagnostics`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 }
    );
}


/**
 * Loads the Milestone 7 enterprise readiness gate for the selected tender.
 */
export async function getMepaEnterpriseReadiness(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaEnterpriseReadiness }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/enterprise-readiness`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000 }
    );
}

/** Read-only assessment diagnostics; never reruns a component or agent. */
export async function getMepaDeepDiveDiagnostics(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: import("../features/observability/observabilityRefreshPolicy").DeepDiveDiagnosticSummary }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/deep-dive`,
        "GET", null, params.abortController, { timeoutMs: 20_000, cache: "no-store" },
    );
}

/** Recomputes the decision quality gate from the latest AI/readiness outputs. */
export async function evaluateMepaTenderDecision(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderDecision }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/decision/evaluate`,
        "POST",
        {},
        params.abortController
    );
}

/** Applies user checklist governance without overwriting AI outputs. */
export async function updateMepaTenderDecisionChecklist(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    checklist: Partial<MepaTenderDecisionChecklist> & {
        screeningChecklist?: Array<Partial<MepaTenderScreeningItem> & { key: string }>;
    };
    notes?: string | null;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderDecision }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/decision/checklist`,
        "PATCH",
        { ...params.checklist, notes: params.notes ?? undefined },
        params.abortController
    );
}

/** Stores the formal operational decision for the tender. */
export async function setMepaTenderDecision(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    decision: "GO" | "NO_GO";
    reason: string;
    confirmedBlockingReasons?: string[];
    overrideAcknowledged?: boolean;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderDecision }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/decision`,
        "POST",
        {
            decision: params.decision,
            reason: params.reason,
            confirmedBlockingReasons: params.confirmedBlockingReasons ?? [],
            overrideAcknowledged: params.overrideAcknowledged ?? false,
        },
        params.abortController
    );
}

/** Loads the TFC.7 Submission Workspace projection from the Canonical Workplan. */
export async function getMepaTenderSubmissionWorkspace(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaSubmissionWorkspace }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/submission-workspace`,
        "GET",
        null,
        params.abortController
    );
}

/** Updates one SUBMISSION_ONLY Canonical Work Item using optimistic concurrency. */
export async function updateMepaTenderSubmissionWorkspaceItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    patch: {
        expectedRevision: number;
        status?: "TO_PREPARE" | "IN_PROGRESS" | "TO_VERIFY" | "READY" | "NOT_APPLICABLE" | "BLOCKED";
        notes?: string | null;
        ownerRole?: string | null;
        applicability?: "APPLICABLE" | "TO_VERIFY" | "NOT_APPLICABLE";
        linkedFiles?: string[];
    };
}) {
    return fetchAI<{ success: boolean; data: MepaSubmissionWorkspace }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/submission-workspace/items/${encodeURIComponent(params.itemId)}`,
        "PATCH",
        params.patch,
        params.abortController
    );
}

/** Loads the AI-generated administrative dossier/readiness for submission. */
export async function getMepaTenderAdminDossier(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier | null }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier`,
        "GET",
        null,
        params.abortController
    );
}

/** Regenerates Renato-style administrative synthesis and checklist from document RAG. */
export async function generateMepaTenderAdminDossier(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    forceRebuild?: boolean;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/generate`,
        "POST",
        { forceRebuild: params.forceRebuild ?? true },
        params.abortController
    );
}

/** Adds a human-governed activity to the canonical administrative checklist. */
export async function createMepaTenderAdminDossierItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    item: {
        title: string;
        description?: string | null;
        domain: "GENERAL" | "ADMINISTRATIVE" | "TECHNICAL" | "PRODUCT" | "SOURCING" | "ECONOMIC" | "SERVICE_DELIVERY" | "SLA_KPI";
        mandatoryLevel: "MANDATORY" | "CONDITIONAL" | "OPTIONAL";
        decisionRelevance: "GO_NO_GO_INPUT" | "OPERATIONAL_ONLY";
        ownerRole?: string | null;
        notes?: string | null;
    };
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/items`,
        "POST",
        params.item,
        params.abortController
    );
}

/** Updates a single administrative checklist/final-check item. */
export async function updateMepaTenderAdminDossierItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    patch: {
        expectedRevision?: number;
        title?: string | null;
        description?: string | null;
        status?: MepaAdminDossierItemStatus;
        notes?: string | null;
        ownerRole?: string | null;
        applicability?: string;
        dueAt?: string | null;
        linkedFiles?: Array<Record<string, any>>;
    };
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/items/${encodeURIComponent(params.itemId)}`,
        "PATCH",
        params.patch,
        params.abortController
    );
}


/** Removes a manually-added activity from the canonical administrative checklist. */
export async function deleteMepaTenderAdminDossierItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    expectedRevision?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/items/${encodeURIComponent(params.itemId)}`,
        "DELETE",
        typeof params.expectedRevision === "number"
            ? { expectedRevision: params.expectedRevision }
            : {},
        params.abortController
    );
}

/** Runs the final administrative readiness check before validation/submission. */
export async function runMepaTenderAdminFinalCheck(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTenderAdminDossier }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/final-check`,
        "POST",
        {},
        params.abortController
    );
}

/** Exports the generated administrative synthesis/checklist as Markdown content. */
export async function exportMepaTenderAdminDossier(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaAdminDossierExport }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/admin-dossier/export`,
        "POST",
        { format: "MARKDOWN" },
        params.abortController
    );
}


/** Loads the active company profile used by the administrative compliance agent. */
export async function getMepaCompanyProfileActive(params: {
    abortController: MutableRefObject<AbortController | null>;
    companyKey: string;
}) {
    return fetchAI<{ success: boolean; data: MepaCompanyProfileVersion | null }>(
        `${AI_BASE}v1/mepa/company-profiles/${encodeURIComponent(params.companyKey)}/active`,
        "GET",
        null,
        params.abortController
    );
}

/** Lists company profile versions so Amministrazione can inspect active/draft/archive history. */
export async function listMepaCompanyProfileVersions(params: {
    abortController: MutableRefObject<AbortController | null>;
    companyKey: string;
    includeArchived?: boolean;
    limit?: number;
}) {
    const query = new URLSearchParams({
        includeArchived: String(params.includeArchived ?? false),
        limit: String(params.limit ?? 20),
    });
    return fetchAI<{ success: boolean; data: MepaCompanyProfileVersion[] }>(
        `${AI_BASE}v1/mepa/company-profiles/${encodeURIComponent(params.companyKey)}/versions?${query.toString()}`,
        "GET",
        null,
        params.abortController
    );
}

/** Creates a new version of the company profile used by the administrative dossier. */
export async function createMepaCompanyProfileVersion(params: {
    abortController: MutableRefObject<AbortController | null>;
    companyKey: string;
    profile: Record<string, any>;
    changeReason?: string | null;
    activate?: boolean;
    source?: "ADMIN_MANUAL" | "AI_IMPORT" | "DOCUMENT_IMPORT" | "SEEDED_DEFAULT";
}) {
    return fetchAI<{ success: boolean; data: MepaCompanyProfileVersion }>(
        `${AI_BASE}v1/mepa/company-profiles/${encodeURIComponent(params.companyKey)}/versions`,
        "POST",
        {
            profile: params.profile,
            changeReason: params.changeReason ?? null,
            activate: params.activate ?? false,
            source: params.source ?? "ADMIN_MANUAL",
        },
        params.abortController
    );
}

/** Activates a company profile version and makes it the source of truth for new analyses. */
export async function activateMepaCompanyProfileVersion(params: {
    abortController: MutableRefObject<AbortController | null>;
    companyKey: string;
    profileId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaCompanyProfileVersion }>(
        `${AI_BASE}v1/mepa/company-profiles/${encodeURIComponent(params.companyKey)}/versions/${encodeURIComponent(params.profileId)}/activate`,
        "POST",
        {},
        params.abortController
    );
}

/**
 * Loads the raw/structured AI dossier for the tender.
 */
export async function getMepaDossier(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/dossier`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Loads the operational dossier report used by the Dossier tab and Overview.
 */
export async function getMepaDossierReport(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaDossierOperationalReport }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/dossier/report`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Reads extracted tender product rows from the backend read model.
 */
export async function getMepaExtractedItems(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Persists a human validation decision for an AI-generated output.
 *
 * The wrapper stays generic because the same governance endpoint validates
 * products, criticalities, actions and future AI sections via target metadata.
 */
export async function validateMepaAiOutput(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    targetType:
    | "TENDER_FIELD"
    | "DOSSIER"
    | "DOSSIER_SECTION"
    | "CRITICALITY"
    | "SUGGESTED_ACTION"
    | "EXTRACTED_ITEM"
    | "PRODUCT_MATCH";
    targetId: string;
    sectionKey?: string | null;
    fieldKey?: string | null;
    decision: "VALIDATED" | "CORRECTED" | "REJECTED" | "NEEDS_REVIEW";
    correctedValue?: unknown;
    note?: string | null;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/validations`,
        "POST",
        {
            targetType: params.targetType,
            targetId: params.targetId,
            sectionKey: params.sectionKey ?? null,
            fieldKey: params.fieldKey ?? null,
            decision: params.decision,
            correctedValue: params.correctedValue,
            note: params.note ?? null,
        },
        params.abortController
    );
}

/**
 * Persists buyer validation for a product match/proposal.
 */
export async function updateMepaProductMatchValidation(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    action:
    | "VALIDATE_BEST_MATCH"
    | "VALIDATE_SUBSTITUTE"
    | "REJECT"
    | "NEEDS_REVIEW"
    // Conferma la riga come richiesta descrittiva e rimuove l'eventuale prodotto scelto.
    | "USE_TEXT_REQUEST"
    | "MANUAL_OVERRIDE";
    selectedCandidateRef?: string | null;
    manualProduct?: Record<string, unknown> | null;
    reason?: string | null;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items/${encodeURIComponent(params.itemId)}/product-match`,
        "PATCH",
        {
            action: params.action,
            selectedCandidateRef: params.selectedCandidateRef ?? null,
            manualProduct: params.manualProduct ?? null,
            reason: params.reason ?? null,
        },
        params.abortController
    );
}

/**
 * Reads Vespa health from service-ai observability endpoints.
 */
export async function getMepaVespaHealth(params: {
    abortController: MutableRefObject<AbortController | null>;
}) {
    return fetchAI<any>(`${AI_BASE}v1/mepa/vespa/health`, "GET", null, params.abortController, { timeoutMs: 15_000 });
}

/**
 * Reads embedding service health from service-ai observability endpoints.
 */
export async function getMepaEmbeddingHealth(params: {
    abortController: MutableRefObject<AbortController | null>;
}) {
    return fetchAI<any>(`${AI_BASE}v1/mepa/embeddings/health`, "GET", null, params.abortController, { timeoutMs: 15_000 });
}

/**
 * Triggers synchronization of tender document chunks into Vespa.
 */
export async function syncMepaTenderChunksToVespa(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    limit?: number;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/rag/sync-vespa`,
        "POST",
        { limit: params.limit ?? 500 },
        params.abortController
    );
}

/**
 * Triggers product catalog synchronization into Vespa for product RAG.
 */
export async function syncMepaProductsToVespa(params: {
    abortController: MutableRefObject<AbortController | null>;
    limit?: number;
    includeIcecat?: boolean;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/products/sync-vespa`,
        "POST",
        { limit: params.limit ?? 1000, includeIcecat: params.includeIcecat ?? false },
        params.abortController
    );
}

/**
 * Reads product RAG indexing control-plane status and queue information.
 */
export async function getMepaProductRagControlPlane(params: {
    abortController: MutableRefObject<AbortController | null>;
    limit?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaProductRagControlPlane }>(
        `${AI_BASE}v1/mepa/products/index-control-plane?limit=${params.limit ?? 8}`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Creates product RAG index jobs according to the requested bootstrap mode.
 */
export async function bootstrapMepaProductRagIndex(params: {
    abortController: MutableRefObject<AbortController | null>;
    mode?: MepaProductIndexBootstrapMode;
    runImmediately?: boolean;
    maxBatchesPerJob?: number;
    batchSize?: number;
    productsMaxItems?: number;
    icecatMaxItems?: number;
    includeEmbeddings?: boolean;
    icecatFilters?: {
        categories?: string[];
        brands?: string[];
        textQuery?: string | null;
        allowUnfilteredIcecat?: boolean;
    };
}) {
    return fetchAI<{ success: boolean; data: MepaProductIndexBootstrapResult }>(
        `${AI_BASE}v1/mepa/products/index-jobs/bootstrap`,
        "POST",
        {
            mode: params.mode ?? "PRODUCTS_FIRST",
            runImmediately: params.runImmediately ?? false,
            maxBatchesPerJob: params.maxBatchesPerJob ?? 1,
            batchSize: params.batchSize,
            productsMaxItems: params.productsMaxItems,
            icecatMaxItems: params.icecatMaxItems,
            includeEmbeddings: params.includeEmbeddings,
            icecatFilters: params.icecatFilters,
        },
        params.abortController
    );
}

/**
 * Executes the next pending product index jobs from the control plane.
 */
export async function runNextMepaProductIndexJobs(params: {
    abortController: MutableRefObject<AbortController | null>;
    maxJobs?: number;
    maxBatchesPerJob?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaProductIndexRunNextResult }>(
        `${AI_BASE}v1/mepa/products/index-jobs/run-next`,
        "POST",
        { maxJobs: params.maxJobs ?? 1, maxBatchesPerJob: params.maxBatchesPerJob ?? 1 },
        params.abortController
    );
}

/**
 * Reads product search/indexing statistics used by observability panels.
 */
export async function getMepaProductSearchStats(params: {
    abortController: MutableRefObject<AbortController | null>;
}) {
    return fetchAI<{ success: boolean; data: MepaProductSearchStats }>(
        `${AI_BASE}v1/mepa/products/search/stats`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Reads product indexing overview counters and freshness metadata.
 */
export async function getMepaProductIndexOverview(params: {
    abortController: MutableRefObject<AbortController | null>;
    limit?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaProductIndexOverview }>(
        `${AI_BASE}v1/mepa/products/index-jobs?limit=${params.limit ?? 5}`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Creates a targeted product index job for diagnostics or manual reindexing.
 */
export async function createMepaProductIndexJob(params: {
    abortController: MutableRefObject<AbortController | null>;
    source?: "products" | "icecats" | "both";
    batchSize?: number;
    maxItems?: number;
    includeEmbeddings?: boolean;
    filters?: {
        categories?: string[];
        brands?: string[];
        textQuery?: string | null;
        sourcePriorities?: Array<"FOCELDA_CODED" | "SUPPLIER_UNCODED" | "ICECAT" | "UNKNOWN">;
        allowUnfilteredIcecat?: boolean;
    };
    runImmediately?: boolean;
    maxBatches?: number;
}) {
    return fetchAI<{
        success: boolean;
        data: { job: unknown; runResult: MepaProductIndexRunResult | null };
    }>(
        `${AI_BASE}v1/mepa/products/index-jobs`,
        "POST",
        {
            source: params.source ?? "products",
            batchSize: params.batchSize ?? 100,
            maxItems: params.maxItems ?? 1000,
            includeEmbeddings: params.includeEmbeddings,
            filters: params.filters,
            runImmediately: params.runImmediately ?? true,
            maxBatches: params.maxBatches ?? 1,
            idempotencyKey: `product-index-${Date.now()}`,
        },
        params.abortController
    );
}

/**
 * Runs one specific product index job immediately.
 */
export async function runMepaProductIndexJobOnce(params: {
    abortController: MutableRefObject<AbortController | null>;
    jobId: string;
    maxBatches?: number;
}) {
    return fetchAI<{ success: boolean; data: MepaProductIndexRunResult }>(
        `${AI_BASE}v1/mepa/products/index-jobs/${encodeURIComponent(params.jobId)}/run-once`,
        "POST",
        { maxBatches: params.maxBatches ?? 1 },
        params.abortController
    );
}

/**
 * Reads the latest MEPA agent run trace for overview/observability diagnostics.
 */
export async function getLatestMepaAgentRun(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: import("../types").MepaAgentRunTrace }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/agent-runs/latest`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Creates a draft tender workspace before document ingestion starts.
 */
export async function createMepaTenderDraft(params: {
    abortController: MutableRefObject<AbortController | null>;
    title?: string;
}) {
    return fetchAI<{ success: boolean; data: import("../types").MepaTenderDraft }>(
        `${AI_BASE}v1/mepa/tenders/drafts`,
        "POST",
        { title: params.title, idempotencyKey: `mepa-draft-${Date.now()}` },
        params.abortController
    );
}

/**
 * Legacy/simple prefill endpoint wrapper kept for compatibility.
 */
export async function prefillMepaTenderForm(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: { prefill: import("../types").MepaTenderPrefill } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/form-prefill`,
        "POST",
        { forceRebuild: true },
        params.abortController
    );
}

/**
 * Finalizes a draft tender into an operational workspace and optionally starts analysis.
 */
export async function finalizeMepaTenderWorkspace(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    input: {
        title?: string | null;
        ente?: string | null;
        cig?: string | null;
        cup?: string | null;
        rdo?: string | null;
        isAccordoQuadro?: boolean | null;
        accordoQuadro?: string | null;
        deadlineAt?: string | null;
        procedureType?: string | null;
        runAnalysis?: boolean;
    };
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/finalize`,
        "POST",
        { ...params.input, idempotencyKey: `mepa-finalize-${params.tenderId}` },
        params.abortController
    );
}

/**
 * Lists MEPA tender workspaces using server-side query parameters.
 */
export async function listMepaTenders(params: {
    abortController: MutableRefObject<AbortController | null>;
    q?: string;
    status?: string;
    limit?: number;
}) {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.status) qs.set("status", params.status);
    qs.set("limit", String(params.limit ?? 50));
    return fetchAI<{ success: boolean; data: { tenders: import("../types").MepaTenderListItem[] } }>(
        `${AI_BASE}v1/mepa/tenders?${qs.toString()}`,
        "GET",
        null,
        params.abortController
    );
}

export type MepaTenderMetadataInput = {
    expectedRevision: number;
    title: string;
    ente: string | null;
    cig: string | null;
    rdo: string | null;
    deadlineAt: string | null;
};

export function updateMepaTenderMetadata(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    input: MepaTenderMetadataInput;
}) {
    return fetchAI<{ success: boolean; data: import("../types").MepaTenderListItem }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/metadata`,
        "PATCH",
        params.input,
        params.abortController,
    );
}

/**
 * Loads the complete workspace snapshot for one tender.
 */
export async function getMepaTenderWorkspace(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: {
            tender: import("../types").MepaTenderListItem;
            execution?: import("../domain/workspace.types").MepaWorkspaceExecution | null;
            statusSummary?: Record<string, unknown>;
            prequalification?: import("../domain/workspace.types").MepaTenderPrequalificationProjection | null;
            opportunityQualification?: import("../domain/workspace.types").MepaWorkspaceOpportunityQualificationProjection | null;
            participation?: import("../domain/workspace.types").MepaWorkspaceParticipationProjection | null;
            dossier?: any;
            latestAgentRun?: import("../types").MepaAgentRunTrace | null;
            latestAnalysisJob?: any;
            extractedItemsPreview?: any[];
            quotationBridge?: TenderQuoteHandoff | MepaTenderQuotationBridge | null;
            documents?: MepaTenderDocument[];
            documentsSummary?: MepaTenderDocumentsSummary;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Loads only the canonical workspace execution read model.
 * Used by lightweight consumers and future SSE reconciliation paths.
 */
export async function getMepaTenderExecution(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: import("../domain/workspace.types").MepaWorkspaceExecution;
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/execution`,
        "GET",
        null,
        params.abortController
    );
}

/**
 * Updates one extracted product row after buyer correction/review.
 */
export async function updateMepaExtractedItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    patch: Record<string, unknown>;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items/${encodeURIComponent(params.itemId)}`,
        "PATCH",
        params.patch,
        params.abortController
    );
}

/**
 * Deletes an extracted/manual product-service row from the tender workspace.
 */
export async function deleteMepaExtractedItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    reason?: string | null;
}) {
    const reason = String(params.reason ?? "").trim();
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : "";
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items/${encodeURIComponent(params.itemId)}${qs}`,
        "DELETE",
        null,
        params.abortController
    );
}

/**
 * Creates a manually-entered extracted product row inside the tender workspace.
 */
export async function createManualMepaExtractedItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    item: Record<string, unknown>;
}) {
    return fetchAI<any>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items/manual`,
        "POST",
        params.item,
        params.abortController
    );
}


/**
 * Loads the governed UI-ready tender timeline projection.
 *
 * The endpoint already owns semantic precedence, supersession, coverage and
 * Europe/Rome temporal classification. The frontend must render this read model
 * without rebuilding domain rules from documents or raw MongoDB entities.
 */
export async function getMepaTenderTimelineExperience(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: MepaTimelineExperienceReadModel; meta?: Record<string, unknown> }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/experience`,
        "GET",
        null,
        params.abortController,
        { timeoutMs: 20_000, cache: "no-store" }
    );
}

export async function submitMepaTemporalReviews(params: { abortController: MutableRefObject<AbortController | null>; tenderId: string; input: MepaTemporalReviewBatch }) {
    return fetchAI<{ success: boolean; data: { accepted: boolean; applied?: boolean; components: string[]; queued?: string[]; dependentArtifactsRequireRefresh?: boolean } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/reviews`,
        "POST", params.input, params.abortController,
    );
}

export async function submitMepaTemporalPlan(params: { abortController: MutableRefObject<AbortController | null>; tenderId: string; input: MepaTemporalPlanSubmission }) {
    return fetchAI<{ success: boolean; data: { accepted: boolean; applied: boolean; queued: string[]; revision: number } }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/planning`,
        "POST", params.input, params.abortController,
    );
}

export async function createMepaTenderManualTimelineEvent(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    input: MepaManualTimelineEventInput;
}) {
    return fetchAI<{ success: boolean; data: MepaTimelineExperienceEvent; meta?: Record<string, unknown> }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/manual-events`,
        "POST",
        params.input,
        params.abortController,
    );
}

export async function updateMepaTenderManualTimelineEvent(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    eventId: string;
    expectedRevision: number;
    input: Partial<MepaManualTimelineEventInput>;
}) {
    return fetchAI<{ success: boolean; data: MepaTimelineExperienceEvent; meta?: Record<string, unknown> }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/manual-events/${encodeURIComponent(params.eventId)}`,
        "PATCH",
        { ...params.input, expectedRevision: params.expectedRevision },
        params.abortController,
    );
}

export async function deleteMepaTenderManualTimelineEvent(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    eventId: string;
    expectedRevision: number;
}) {
    return fetchAI<{ success: boolean; data: { eventId: string; archived: boolean }; meta?: Record<string, unknown> }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/timeline/manual-events/${encodeURIComponent(params.eventId)}?expectedRevision=${encodeURIComponent(String(params.expectedRevision))}`,
        "DELETE",
        null,
        params.abortController,
    );
}


/**
 * Carica la preview ufficiale del bridge MEPA -> Quotazioni.
 *
 * Questo endpoint non blocca mai la lettura dello snapshot: anche quando la
 * creazione non è possibile, il frontend riceve comunque avvisi, conteggi e
 * motivi del pulsante disabilitato.
 */
export async function getMepaTenderQuotationHandoffPreview(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{ success: boolean; data: TenderQuoteHandoff }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/quotation-handoff-preview`,
        "GET",
        null,
        params.abortController,
    );
}

/**
 * Chiede al backend AI di costruire lo snapshot definitivo del bridge.
 *
 * Il backend può rispondere 422 ma restituire comunque `data: handoff`. La UI
 * deve quindi leggere sempre il payload, anche quando la create resta bloccata.
 */
export async function createMepaTenderQuotationHandoff(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}): Promise<{
    ok: boolean;
    status: number;
    data: TenderQuoteHandoff | null;
    error?: string | null;
    code?: string | null;
    details?: unknown;
}> {
    const url = `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/quotation-handoff`;
    try {
        const res = await fetchAI<{ success: boolean; data: TenderQuoteHandoff }>(
            url,
            "POST",
            null,
            params.abortController,
        );
        return {
            ok: true,
            status: 200,
            data: res?.data ?? null,
            error: null,
            code: null,
            details: null,
        };
    } catch (error: any) {
        const payload = error?.payload && typeof error.payload === "object" ? error.payload : null;
        return {
            ok: false,
            status: typeof error?.status === "number" ? error.status : 500,
            data: (payload?.data ?? null) as TenderQuoteHandoff | null,
            error: typeof payload?.error === "string" ? payload.error : null,
            code: typeof payload?.code === "string" ? payload.code : null,
            details: payload?.details ?? null,
        };
    }
}

/**
 * Create finale della quotazione nel modulo Orders a partire dallo snapshot handoff.
 *
 * Qui il frontend inoltra il payload governato senza ricostruire logiche locali:
 * service-orders resta responsabile della creazione effettiva e del numero progressivo.
 * Gli override MEPA servono solo a passare i campi modificabili dall'utente
 * senza alterare il contratto dell'handoff generato dal Tender Assistant.
 */
export async function createMepaQuotationFromTender(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    handoffKey: string;
    overrides: TenderQuoteCreateOverrides;
}) {
    return fetchOrders<CreateMepaQuotationFromTenderResponse>(
        `${ORDER_BASE.replace(/\/+$/, "")}/quotations/mepa/from-tender`,
        "POST",
        {
            // Orders risolve server-side la snapshot immutabile: il browser invia solo l'intenzione.
            tenderId: params.tenderId,
            handoffKey: params.handoffKey,
            mepaQuotationOverrides: params.overrides,
        },
        params.abortController,
    );
}

/** Legge le richieste descrittive manuali della versione dossier corrente. */
export async function getMepaManualDescriptiveItems(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: {
            tenderId: string;
            dossierVersion: number;
            items: MepaManualDescriptiveItem[];
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/manual-descriptive-items`,
        "GET",
        null,
        params.abortController,
    );
}

/** Crea una nuova richiesta descrittiva manuale riutilizzabile dal bridge finale. */
export async function createMepaManualDescriptiveItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    descrizione: string;
    note?: string | null;
    buyerCode?: string | null;
}) {
    return fetchAI<{
        success: boolean;
        data: {
            tenderId: string;
            dossierVersion: number;
            item: MepaManualDescriptiveItem;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/manual-descriptive-items`,
        "POST",
        {
            descrizione: params.descrizione,
            note: params.note ?? null,
            buyerCode: params.buyerCode ?? null,
        },
        params.abortController,
    );
}

/** Aggiorna una richiesta descrittiva manuale gia' esistente. */
export async function updateMepaManualDescriptiveItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    patch: {
        descrizione?: string;
        note?: string | null;
        buyerCode?: string | null;
    };
}) {
    return fetchAI<{
        success: boolean;
        data: {
            tenderId: string;
            dossierVersion: number;
            item: MepaManualDescriptiveItem;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/manual-descriptive-items/${encodeURIComponent(params.itemId)}`,
        "PATCH",
        params.patch,
        params.abortController,
    );
}

/** Elimina una richiesta descrittiva manuale riferita alla snapshot dossier corrente. */
export async function deleteMepaManualDescriptiveItem(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
}) {
    return fetchAI<{
        success: boolean;
        data: {
            tenderId: string;
            dossierVersion: number;
            deletedId: string;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/manual-descriptive-items/${encodeURIComponent(params.itemId)}`,
        "DELETE",
        null,
        params.abortController,
    );
}

export async function updateMepaTenderItemQuotationLinks(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    itemId: string;
    links: MepaQuotationLinkInput[];
}) {
    return fetchAI<{
        success: boolean;
        data: {
            item: { _id?: string; quotationLinks?: MepaQuotationLink[] };
            quotationLinks: MepaQuotationLink[];
            bridge?: MepaTenderQuotationBridge | null;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/items/${encodeURIComponent(params.itemId)}/quotation-links`,
        "PATCH",
        { links: params.links },
        params.abortController,
    );
}

export async function createMepaTenderQuotationDraft(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    titolo: string;
    note?: string | null;
    dateTo?: string | null;
    extra: MepaQuotationDraftExtra;
}) {
    return fetchAI<{
        success: boolean;
        data: {
            quotationId: string;
            quotation?: {
                _id?: string;
                titolo?: string;
                tipologia?: string;
                stato?: string;
                cliente?: string | null;
                mepaBridge?: Record<string, any> | null;
            };
            bridge?: MepaTenderQuotationBridge | null;
        };
    }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/quotation-draft`,
        "POST",
        {
            titolo: params.titolo,
            note: params.note ?? undefined,
            dateTo: params.dateTo ?? undefined,
            extra: params.extra,
        },
        params.abortController,
    );
}
/** Sprint 17.1: local-only temporary operator diagnostics. Reuses the NEX auth token. */
export type M32BenchmarkAccessResult={
    success:true;contract:'m32-s171-local-access-v1';allowed:boolean;reason:string;
};
export type M32BenchmarkExportResult={
    contract:'nta-s16-predictions-v1';source:'STAGING_EXPORT';syntheticExample:false;
    cases:Array<{gara:'G11'|'G12'|'G13';fields:Record<string,{status:'PUBLISHED';value:string;evidence:unknown[]}>}>;
};
export async function checkM32BenchmarkAccess(params:{
    abortController:MutableRefObject<AbortController|null>;tenderId:string;gara:'G11'|'G12'|'G13';
}):Promise<M32BenchmarkAccessResult>{
    return fetchAI<M32BenchmarkAccessResult>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/agents/form-prefill/benchmark/access-check`,
        'POST',{gara:params.gara},params.abortController,{timeoutMs:15_000});
}
export async function exportM32BenchmarkD4(params:{
    abortController:MutableRefObject<AbortController|null>;tenderId:string;
    runId:string;gara:'G11'|'G12'|'G13';
}):Promise<M32BenchmarkExportResult>{
    return fetchAI<M32BenchmarkExportResult>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(params.tenderId)}/agents/form-prefill/benchmark/export`,
        'POST',{gara:params.gara,runId:params.runId},params.abortController,{timeoutMs:30_000});
}

export type MepaComponentRestartPlan = {
    executionId: string;
    snapshotId: string;
    assessmentId: string;
    component: string;
    mode: "SINGLE" | "CASCADE";
    components: string[];
    preserved: string[];
    queued: string[];
    confirmationToken: string;
    accepted: boolean;
};

/** Preview without writes; confirm only the previously reviewed DAG plan. */
export function restartMepaComponents(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string;
    executionId: string;
    component: string;
    mode: "SINGLE" | "CASCADE";
    confirmationToken?: string;
}) {
    const { abortController, tenderId, ...body } = params;
    return fetchAI<{ success: boolean; data: MepaComponentRestartPlan }>(
        `${AI_BASE}v1/mepa/tenders/${encodeURIComponent(tenderId)}/analysis-restart`,
        "POST", body, abortController, { timeoutMs: 30_000 },
    );
}
