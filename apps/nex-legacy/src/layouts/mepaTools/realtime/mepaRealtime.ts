import { getAuthToken } from "utils/auth/authToken";
import type { MepaWorkspaceExecution } from "../domain/workspace.types";
import type {
    MepaWorkspaceExecutionSequence,
    MepaWorkspaceRealtimeStatus,
} from "./workspaceExecutionRealtime";
import {
    shouldAcceptWorkspaceExecutionSnapshot,
    workspaceExecutionSequence,
} from "./workspaceExecutionRealtime";

const AI_BASE = import.meta.env.VITE_API_AI;

type RealtimeMessage = {
    type: string;
    payload?: any;
    meta?: Record<string, any>;
};

type WaitParams = {
    tenderId: string;
    jobId?: string | null;
    timeoutMs?: number;
    onOpen?: () => void;
    onClose?: () => void;
    onUpdate?: (payload: any) => void;
};

type ChatTurnWaitParams = {
    tenderId: string;
    turnId: string;
    timeoutMs?: number;
    signal?: AbortSignal;
    onOpen?: () => void;
    onClose?: () => void;
    onEvent?: (message: RealtimeMessage) => void;
};

function normalizedHttpBase(): string {
    const base = AI_BASE || window.location.origin;
    return base.endsWith("/") ? base : `${base}/`;
}

function buildRealtimeStreamUrl(params: { tenderId: string; jobId?: string | null; turnId?: string | null; ticket?: string | null; channels?: string[] }): string {
    const url = new URL("v1/mepa/realtime/stream", normalizedHttpBase());
    url.searchParams.set("tenderId", params.tenderId);
    if (params.jobId) url.searchParams.set("jobId", params.jobId);
    if (params.turnId) url.searchParams.set("turnId", params.turnId);
    if (params.ticket) url.searchParams.set("ticket", params.ticket);
    if (params.channels?.length) url.searchParams.set("channels", params.channels.join(","));
    return url.toString();
}

async function createRealtimeTicket(params: { tenderId: string; jobId?: string | null; turnId?: string | null }): Promise<string> {
    const url = new URL("v1/mepa/realtime-ticket", normalizedHttpBase());
    url.searchParams.set("tenderId", params.tenderId);
    if (params.jobId) url.searchParams.set("jobId", params.jobId);
    if (params.turnId) url.searchParams.set("turnId", params.turnId);
    const token = getAuthToken();
    const res = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });
    if (!res.ok) throw new Error(`Realtime ticket non disponibile (${res.status})`);
    const payload = await res.json();
    const ticket = payload?.data?.ticket;
    if (!ticket || typeof ticket !== "string") throw new Error("Realtime ticket non valido o assente.");
    return ticket;
}

/**
 * Observes a durable chat turn through SSE.
 *
 * The stream carries immediate phase updates from the executing instance and
 * durable snapshots polled by the connected instance, so it remains correct
 * behind a load balancer without requiring sticky sessions. The caller owns
 * the GET polling fallback after this function reports a persistent SSE error.
 */
export function waitForMepaChatTurn(params: ChatTurnWaitParams): Promise<RealtimeMessage> {
    const timeoutMs = params.timeoutMs ?? 12 * 60 * 1000;
    let settled = false;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let timeoutTimer: number | null = null;
    let reconnectAttempts = 0;

    const close = () => {
        if (reconnectTimer != null) window.clearTimeout(reconnectTimer);
        if (timeoutTimer != null) window.clearTimeout(timeoutTimer);
        reconnectTimer = null;
        timeoutTimer = null;
        try { source?.close(); } catch { /* no-op */ }
        source = null;
    };

    return new Promise((resolve, reject) => {
        const settle = (fn: () => void) => {
            if (settled) return;
            settled = true;
            close();
            fn();
        };
        const abort = () => settle(() => reject(Object.assign(new Error("Chat turn observation aborted"), { name: "AbortError" })));
        if (params.signal?.aborted) return abort();
        params.signal?.addEventListener("abort", abort, { once: true });

        const handleMessage = (message: RealtimeMessage) => {
            const payload = message?.payload ?? {};
            if (payload?.turnId && payload.turnId !== params.turnId) return;
            if (!message?.type?.startsWith("mepa.chat.turn.")) return;
            params.onEvent?.(message);
            const status = payload?.status;
            if (message.type === "mepa.chat.turn.failed" || status === "FAILED") {
                const error = Object.assign(new Error(payload?.error?.message ?? "Elaborazione della risposta non riuscita."), {
                    code: payload?.error?.code ?? "MEPA_CHAT_TURN_FAILED",
                    turnStatus: "FAILED",
                });
                settle(() => reject(error));
                return;
            }
            if (message.type === "mepa.chat.turn.cancelled" || status === "CANCELLED") {
                settle(() => resolve(message));
                return;
            }
            if (message.type === "mepa.chat.turn.completed" || status === "COMPLETED") {
                settle(() => resolve(message));
            }
        };

        const scheduleReconnect = (error?: unknown) => {
            params.onClose?.();
            try { source?.close(); } catch { /* no-op */ }
            source = null;
            if (settled) return;
            reconnectAttempts += 1;
            if (reconnectAttempts > 5) {
                const failure = Object.assign(
                    error instanceof Error ? error : new Error("Realtime chat non disponibile."),
                    { code: "MEPA_CHAT_REALTIME_UNAVAILABLE" },
                );
                settle(() => reject(failure));
                return;
            }
            const delay = Math.min(8_000, 500 * 2 ** (reconnectAttempts - 1));
            reconnectTimer = window.setTimeout(connect, delay);
        };

        const connect = async () => {
            if (settled || params.signal?.aborted) return;
            try {
                const ticket = await createRealtimeTicket({ tenderId: params.tenderId, turnId: params.turnId });
                source = new EventSource(buildRealtimeStreamUrl({ tenderId: params.tenderId, turnId: params.turnId, ticket, channels: ["chat-turn"] }));
                source.onopen = () => {
                    reconnectAttempts = 0;
                    params.onOpen?.();
                };
                source.onmessage = (event) => {
                    if (settled || !event?.data) return;
                    try {
                        const message = JSON.parse(event.data) as RealtimeMessage;
                        if (isRealtimeHeartbeat(message)) return;
                        handleMessage(message);
                    } catch (error) {
                        // A malformed diagnostic frame must not terminate the turn.
                        // eslint-disable-next-line no-console
                        console.warn("MEPA chat realtime frame non interpretabile", error);
                    }
                };
                source.onerror = () => scheduleReconnect(new Error("Realtime chat stream interrotto."));
            } catch (error) {
                scheduleReconnect(error);
            }
        };

        timeoutTimer = window.setTimeout(() => {
            settle(() => reject(Object.assign(new Error("Timeout osservazione turno chat."), { code: "MEPA_CHAT_TURN_OBSERVATION_TIMEOUT" })));
        }, timeoutMs);
        void connect();
    });
}



function isReady(payload: any): boolean {
    const readiness = payload?.readiness ?? payload?.documentReadiness ?? payload;
    const job = payload?.job ?? null;
    return Boolean(
        readiness?.ready === true ||
        readiness?.status === "RAG_READY" ||
        job?.status === "RAG_READY" ||
        job?.status === "COMPLETED_WITH_WARNINGS"
    );
}

function isFailed(payload: any): boolean {
    const readiness = payload?.readiness ?? payload?.documentReadiness ?? payload;
    const job = payload?.job ?? null;
    return Boolean(job?.status === "FAILED" || readiness?.status === "FAILED");
}

function failureMessage(payload: any): string {
    const readiness = payload?.readiness ?? payload?.documentReadiness ?? payload;
    const job = payload?.job ?? null;
    return job?.error?.message ?? readiness?.reason ?? "Ingestion documentale fallita.";
}

function enrichRealtimePayload(message: RealtimeMessage): any {
    const payload = message?.payload ?? {};
    return {
        ...(payload && typeof payload === "object" ? payload : { value: payload }),
        realtimeType: message?.type ?? "unknown",
        realtimeMeta: message?.meta ?? {},
        realtimeReceivedAt: new Date().toISOString(),
    };
}

function isDocumentIngestionMessage(message: RealtimeMessage): boolean {
    return (
        message?.type === "mepa.document_ingestion.snapshot" ||
        message?.type === "mepa.document_ingestion.progress"
    );
}

function isRealtimeHeartbeat(message: RealtimeMessage): boolean {
    return message?.type === "heartbeat" || message?.type === "connected";
}

/**
 * Waits for document ingestion using one server-sent event stream.
 *
 * This version intentionally uses native EventSource instead of a manually read
 * fetch body. Chrome DevTools was showing the event-stream frames, but the
 * wizard state could still remain stale because the custom stream parser did
 * not always drive React updates reliably in the current dev/proxy setup.
 * EventSource gives us browser-native SSE framing, one open request and no HTTP polling.
 * Cross-process worker progress is delivered by the backend realtime stream, which reads
 * the durable job snapshot server-side and pushes it over the same SSE channel.
 */
export function waitForMepaDocumentIngestionReady(params: WaitParams): Promise<any> {
    const timeoutMs = params.timeoutMs ?? 20 * 60 * 1000;
    let settled = false;
    let reconnectAttempts = 0;
    let reconnectTimer: number | null = null;
    let timeoutTimer: number | null = null;
    let source: EventSource | null = null;
    let lastPayload: any = null;

    const closeStream = () => {
        if (reconnectTimer != null) window.clearTimeout(reconnectTimer);
        if (timeoutTimer != null) window.clearTimeout(timeoutTimer);
        reconnectTimer = null;
        timeoutTimer = null;
        try {
            source?.close();
        } catch {
            // no-op
        }
        source = null;
    };

    return new Promise((resolve, reject) => {
        const settle = (fn: () => void) => {
            if (settled) return;
            settled = true;
            closeStream();
            fn();
        };

        const handlePayload = (payload: any) => {
            lastPayload = payload;
            params.onUpdate?.(payload);
            if (isReady(payload)) settle(() => resolve(payload));
            if (isFailed(payload)) settle(() => reject(new Error(failureMessage(payload))));
        };

        const scheduleReconnect = (error?: unknown) => {
            params.onClose?.();
            try {
                source?.close();
            } catch {
                // no-op
            }
            source = null;
            if (settled) return;
            reconnectAttempts += 1;
            if (reconnectAttempts > 8) {
                const message = error instanceof Error ? error.message : "Connessione realtime ingestion interrotta.";
                settle(() => reject(new Error(message)));
                return;
            }
            const delay = Math.min(10_000, 750 * reconnectAttempts);
            reconnectTimer = window.setTimeout(connect, delay);
        };


        const connect = async () => {
            if (settled) return;
            try {
                const ticket = await createRealtimeTicket({ tenderId: params.tenderId, jobId: params.jobId });
                source = new EventSource(buildRealtimeStreamUrl({ tenderId: params.tenderId, jobId: params.jobId, ticket, channels: ["document-ingestion"] }));

                source.onopen = () => {
                    reconnectAttempts = 0;
                    params.onOpen?.();
                };

                source.onmessage = (event) => {
                    if (settled || !event?.data) return;
                    try {
                        const message = JSON.parse(event.data) as RealtimeMessage;
                        if (isRealtimeHeartbeat(message)) {
                            params.onUpdate?.({
                                realtimeType: message.type,
                                realtimeMeta: message.meta ?? {},
                                realtimeReceivedAt: new Date().toISOString(),
                            });
                            return;
                        }
                        if (!isDocumentIngestionMessage(message)) return;
                        handlePayload(enrichRealtimePayload(message));
                    } catch (error) {
                        // Diagnostic frames must never break the ingestion wait.
                        // Keep the stream alive and wait for the next valid JSON frame.
                        // eslint-disable-next-line no-console
                        console.warn("MEPA realtime frame non interpretabile", error);
                    }
                };

                source.onerror = () => {
                    if (settled) return;
                    scheduleReconnect(new Error("Realtime stream non disponibile o chiuso dal server."));
                };
            } catch (error) {
                if (settled) return;
                scheduleReconnect(error);
            }
        };

        timeoutTimer = window.setTimeout(() => {
            const fallbackReason = lastPayload?.readiness?.reason ?? lastPayload?.job?.status ?? "timeout realtime ingestion";
            settle(() => reject(new Error(`Ingestion documentale ancora in corso o non aggiornata via realtime: ${fallbackReason}`)));
        }, timeoutMs);

        connect();
    });
}

type WorkspaceExecutionSubscriptionParams = {
    tenderId: string;
    initialExecution?: MepaWorkspaceExecution | null;
    onSnapshot: (execution: MepaWorkspaceExecution, message: RealtimeMessage) => void;
    onStatusChange?: (status: MepaWorkspaceRealtimeStatus) => void;
    onError?: (error: unknown) => void;
};

function isWorkspaceExecutionMessage(message: RealtimeMessage): boolean {
    return (
        message?.type === "mepa.workspace.execution.snapshot"
        || message?.type === "mepa.workspace.execution.ready"
        || message?.type === "mepa.workspace.execution.failed"
    );
}

/**
 * Subscribes to the durable workspace execution snapshot. The backend reads the
 * MongoDB-backed execution model on every instance, so correctness does not
 * depend on the process that currently owns the component worker. HTTP polling
 * remains the controller-owned fallback and watchdog.
 */
export function subscribeToMepaWorkspaceExecution(
    params: WorkspaceExecutionSubscriptionParams,
): () => void {
    let disposed = false;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let reconnectAttempts = 0;
    let lastSequence: MepaWorkspaceExecutionSequence | null = params.initialExecution
        ? workspaceExecutionSequence(params.initialExecution)
        : null;

    const setStatus = (status: MepaWorkspaceRealtimeStatus) => {
        if (!disposed) params.onStatusChange?.(status);
    };

    const closeSource = () => {
        try { source?.close(); } catch { /* no-op */ }
        source = null;
    };

    const scheduleReconnect = (error?: unknown) => {
        closeSource();
        if (reconnectTimer != null) window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
        if (disposed) return;
        reconnectAttempts += 1;
        params.onError?.(error);
        setStatus(reconnectAttempts >= 3 ? "FALLBACK_POLLING" : "CONNECTING");
        const delay = reconnectAttempts >= 3
            ? 30_000
            : Math.min(8_000, 750 * 2 ** (reconnectAttempts - 1));
        reconnectTimer = window.setTimeout(connect, delay);
    };

    const connect = async () => {
        if (disposed) return;
        setStatus(reconnectAttempts >= 3 ? "FALLBACK_POLLING" : "CONNECTING");
        try {
            const ticket = await createRealtimeTicket({ tenderId: params.tenderId });
            if (disposed) return;
            source = new EventSource(buildRealtimeStreamUrl({
                tenderId: params.tenderId,
                ticket,
                channels: ["workspace-execution"],
            }));
            source.onopen = () => {
                reconnectAttempts = 0;
                setStatus("CONNECTED");
            };
            source.onmessage = (event) => {
                if (disposed || !event?.data) return;
                try {
                    const message = JSON.parse(event.data) as RealtimeMessage;
                    if (isRealtimeHeartbeat(message) || !isWorkspaceExecutionMessage(message)) return;
                    const payload = message.payload ?? {};
                    const execution = payload.execution as MepaWorkspaceExecution | undefined;
                    if (!execution || execution.tenderId !== params.tenderId) return;
                    if (!shouldAcceptWorkspaceExecutionSnapshot({ current: lastSequence, incoming: execution })) return;
                    lastSequence = workspaceExecutionSequence(execution);
                    params.onSnapshot(execution, message);
                } catch (error) {
                    params.onError?.(error);
                }
            };
            source.onerror = () => scheduleReconnect(new Error("Workspace realtime stream interrotto."));
        } catch (error) {
            scheduleReconnect(error);
        }
    };

    void connect();

    return () => {
        disposed = true;
        if (reconnectTimer != null) window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
        closeSource();
        params.onStatusChange?.("CLOSED");
    };
}

