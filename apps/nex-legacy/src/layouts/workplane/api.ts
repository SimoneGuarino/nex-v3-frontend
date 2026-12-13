import { getAuthToken } from "utils/auth/authToken";
import { normalizeWorkplaneError } from "./query";
import type {
    WorkplaneAttachment, WorkplaneComment, WorkplaneCursorPage, WorkplaneEvent,
    WorkplaneOptions, WorkplanePage, WorkplaneProject, WorkplanePartyType, WorkplaneProjectAudience, WorkplaneTask, WorkplaneTaskCreate,
    WorkplaneTaskDetail, WorkplaneTaskPatch,
} from "./types";

/** Matches the M2d Logistics router mounted at /workplane. No client-side ACL decisions. */
const base = `${(import.meta.env.VITE_API_LOGISTICS ?? "").replace(/\/?$/, "/")}workplane`;

type ResponseEnvelope<T> = { success: boolean; data?: T; error?: { message?: string; code?: string } };
type Method = "GET" | "POST" | "PATCH" | "DELETE";
type RequestOptions = { signal?: AbortSignal; idempotencyKey?: string };

export class WorkplaneApiError extends Error {
    constructor(readonly status: number, readonly code: string | undefined, message: string) {
        super(message);
        this.name = "WorkplaneApiError";
    }
}

function authentication(): Record<string, string> {
    if (!import.meta.env.VITE_API_LOGISTICS) {
        throw new WorkplaneApiError(503, "WORKPLANE_API_UNCONFIGURED", "API Logistics non configurata");
    }
    const token = getAuthToken();
    if (!token) throw new WorkplaneApiError(401, "WORKPLANE_AUTH_REQUIRED", "Sessione non disponibile");
    return { Authorization: `Bearer ${token}` };
}

/** Centralized bearer transport: raw file bodies bypass JSON serialization, never bypass authentication. */
async function transport(path: string, method: Method, body?: unknown, options: RequestOptions = {}, fileName?: string, accept = "application/json"): Promise<Response> {
    const headers: Record<string, string> = { ...authentication(), Accept: accept };
    if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
    if (fileName !== undefined) {
        headers["Content-Type"] = "application/octet-stream";
        headers["X-Workplane-Filename"] = encodeURIComponent(fileName);
    } else if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }
    return fetch(`${base}${path}`, {
        method, headers, signal: options.signal,
        body: fileName === undefined ? (body === undefined ? undefined : JSON.stringify(body)) : body as BodyInit,
    });
}

async function readError(response: Response): Promise<WorkplaneApiError> {
    const parsed: ResponseEnvelope<unknown> | null = await response.json().catch(() => null);
    return new WorkplaneApiError(
        response.status, parsed?.error?.code,
        normalizeWorkplaneError({ message: parsed?.error?.message, status: response.status }),
    );
}

async function request<T>(path: string, method: Method = "GET", body?: unknown, options: RequestOptions = {}, fileName?: string): Promise<T> {
    const response = await transport(path, method, body, options, fileName);
    if (!response.ok) throw await readError(response);
    const parsed: ResponseEnvelope<T> | null = await response.json().catch(() => null);
    if (!parsed?.success || parsed.data === undefined) {
        throw new WorkplaneApiError(response.status, parsed?.error?.code, normalizeWorkplaneError({ message: parsed?.error?.message, status: response.status }));
    }
    return parsed.data;
}

/** Browser Blob download remains private: never build a static/public URL for attachment files. */
async function download(path: string, signal?: AbortSignal): Promise<Blob> {
    const response = await transport(path, "GET", undefined, { signal }, undefined, "application/octet-stream");
    if (!response.ok) throw await readError(response);
    return response.blob();
}

const idPath = (id: string) => encodeURIComponent(id);
const cursorPath = (path: string, before?: string | null) => `${path}?limit=25${before ? `&before=${encodeURIComponent(before)}` : ""}`;

export const workplaneApi = {
    options: (signal?: AbortSignal) => request<WorkplaneOptions>("/options", "GET", undefined, { signal }),
    projects: (page = 1, signal?: AbortSignal) => request<WorkplanePage<WorkplaneProject>>(`/projects?page=${page}&limit=50`, "GET", undefined, { signal }),
    // Management PEX authorizes inventory access; never use this endpoint for operational selectors.
    managedProjects: (page = 1, signal?: AbortSignal) => request<WorkplanePage<WorkplaneProject>>(`/projects/manage?page=${page}&limit=50`, "GET", undefined, { signal }),
    tasks: (query: URLSearchParams, signal?: AbortSignal) => request<WorkplanePage<WorkplaneTask>>(`/tasks?${query.toString()}`, "GET", undefined, { signal }),
    task: (id: string, signal?: AbortSignal) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}`, "GET", undefined, { signal }),
    /** v1/v2 share the server endpoint; v2 drafts must be built with the operational allowlist. */
    createTask: (input: WorkplaneTaskCreate, idempotencyKey: string) => request<WorkplaneTaskDetail>("/tasks", "POST", input, { idempotencyKey }),
    projectAudienceUsers: (ids: string[], signal?: AbortSignal) => request<{ items: Array<{ id: string; nome: string; cognome: string; email: string | null }> }>(`/projects/audience-users?ids=${ids.map(encodeURIComponent).join(",")}`, "GET", undefined, { signal }),
    createProject: (input: { name: string; description: string; partyType?: WorkplanePartyType } & WorkplaneProjectAudience, idempotencyKey: string) => request<WorkplaneProject>("/projects", "POST", input, { idempotencyKey }),
    updateProject: (id: string, input: { name?: string; description?: string | null; partyType?: WorkplanePartyType; expectedVersion: number } & WorkplaneProjectAudience) =>
        request<WorkplaneProject>(`/projects/${idPath(id)}`, "PATCH", input),
    deleteProject: (id: string, expectedVersion: number) =>
        request<WorkplaneProject>(`/projects/${idPath(id)}`, "DELETE", { expectedVersion }),
    updateTask: (id: string, input: WorkplaneTaskPatch) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}`, "PATCH", input),
    assignTask: (id: string, input: { ownerId: string; expectedVersion: number }) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}/assign`, "POST", input),
    addParticipant: (id: string, input: { participantId: string; expectedVersion: number }) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}/participants`, "POST", input),
    closeTask: (id: string, expectedVersion: number) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}/close`, "POST", { expectedVersion }),
    reopenTask: (id: string, expectedVersion: number) => request<WorkplaneTaskDetail>(`/tasks/${idPath(id)}/reopen`, "POST", { expectedVersion }),
    /** Deletion is accepted asynchronously; the routine subsequently removes files and records. */
    deleteTask: (id: string, expectedVersion: number, idempotencyKey: string) =>
        request<{ id: string; deletion: "ACCEPTED" }>(`/tasks/${idPath(id)}`, "DELETE", { expectedVersion }, { idempotencyKey }),
    comments: (id: string, before?: string | null, signal?: AbortSignal) => request<WorkplaneCursorPage<WorkplaneComment>>(cursorPath(`/tasks/${idPath(id)}/comments`, before), "GET", undefined, { signal }),
    createComment: (id: string, input: { body: string; parentId: string | null }, idempotencyKey: string) => request<WorkplaneComment>(`/tasks/${idPath(id)}/comments`, "POST", input, { idempotencyKey }),
    attachments: (id: string, before?: string | null, signal?: AbortSignal) => request<WorkplaneCursorPage<WorkplaneAttachment>>(cursorPath(`/tasks/${idPath(id)}/attachments`, before), "GET", undefined, { signal }),
    uploadAttachment: (id: string, file: File, idempotencyKey: string, signal?: AbortSignal) => request<WorkplaneAttachment>(`/tasks/${idPath(id)}/attachments`, "POST", file, { idempotencyKey, signal }, file.name),
    downloadAttachment: (id: string, signal?: AbortSignal) => download(`/attachments/${idPath(id)}/download`, signal),
    events: (id: string, page = 1, signal?: AbortSignal) => request<WorkplanePage<WorkplaneEvent>>(`/tasks/${idPath(id)}/events?page=${page}`, "GET", undefined, { signal }),
};
