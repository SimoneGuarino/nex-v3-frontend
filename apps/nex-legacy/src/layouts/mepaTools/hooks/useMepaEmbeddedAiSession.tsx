import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import {
    cancelMepaChatTurn,
    createMepaChatClientTurnId,
    createMepaChatTurn,
    getMepaChatMessages,
    getMepaChatTurn,
    listMepaChatTurns,
    resetMepaChatThread,
} from "../fetchData/mepaAi";
import { waitForMepaChatTurn } from "../realtime/mepaRealtime";
import type {
    MepaChatMessage,
    MepaChatTurn,
    MepaChatTurnEnvelope,
    MepaChatTurnStatus,
    MepaTenderChatResponseData,
} from "../types";
import {
    buildMepaSidebarState,
    buildSessionAssistantMessageFromResponse,
    buildSessionMessageFromRow,
    createEmptyMepaSidebarState,
    getLatestAssistantMepaSidebarState,
    getMepaThreadId,
} from "../components/shared/mepaEmbeddedAi.adapters";
import type {
    MepaEmbeddedAiActiveTurn,
    MepaEmbeddedAiSendPromptParams,
    MepaEmbeddedAiSessionMessage,
    MepaEmbeddedAiSessionPhase,
    MepaEmbeddedAiSidebarState,
} from "../components/shared/mepaEmbeddedAi.types";

type MepaEmbeddedAiSessionValue = {
    tenderId: string;
    tenderTitle?: string;
    threadId: string;
    phase: MepaEmbeddedAiSessionPhase;
    phaseLabel: string | null;
    activeTurn: MepaEmbeddedAiActiveTurn | null;
    timeline: MepaEmbeddedAiSessionMessage[];
    sidebarState: MepaEmbeddedAiSidebarState | null;
    errorMessage: string | null;
    ensureHydrated: () => Promise<void>;
    sendPrompt: (params: MepaEmbeddedAiSendPromptParams) => void;
    abortActiveMessage: () => void;
    resetConversation: () => Promise<void>;
};

const MepaEmbeddedAiSessionContext = createContext<MepaEmbeddedAiSessionValue | null>(null);

type ProviderProps = {
    tenderId: string;
    tenderTitle?: string;
    children: React.ReactNode;
};

type ActiveTurnRuntime = {
    turnId: string | null;
    clientTurnId: string;
    question: string;
    cancellationRequested: boolean;
    requestToken: number;
};

const SEND_ERROR_MESSAGE =
    "Non riesco a completare l'analisi della gara. Verifica lo stato del servizio AI e riprova.";

const ACTIVE_TURN_STATUSES = new Set<MepaChatTurnStatus>([
    "RECEIVED",
    "RESOLVING_CONTEXT",
    "PLANNING",
    "RETRIEVING",
    "ANSWERING",
    "VALIDATING",
]);

const PHASE_LABELS: Record<MepaEmbeddedAiSessionPhase, string | null> = {
    idle: null,
    hydrating: "Caricamento conversazione",
    ready: null,
    accepting: "Avvio dell'elaborazione",
    resolving: "Analisi del contesto conversazionale",
    planning: "Pianificazione della ricerca",
    retrieving: "Ricerca nelle fonti della gara",
    answering: "Preparazione della risposta",
    validating: "Verifica delle evidenze",
    cancelling: "Annullamento in corso",
    cancelled: "Elaborazione annullata",
    error: "Elaborazione non riuscita",
};

const phaseFromTurnStatus = (status?: MepaChatTurnStatus | string | null): MepaEmbeddedAiSessionPhase => {
    switch (status) {
        case "RECEIVED": return "accepting";
        case "RESOLVING_CONTEXT": return "resolving";
        case "PLANNING": return "planning";
        case "RETRIEVING": return "retrieving";
        case "ANSWERING": return "answering";
        case "VALIDATING": return "validating";
        case "CANCELLED": return "cancelled";
        case "FAILED": return "error";
        case "COMPLETED": return "ready";
        default: return "accepting";
    }
};

const buildUserOptimisticMessage = (
    content: string,
    clientTurnId: string,
): MepaEmbeddedAiSessionMessage => ({
    id: `optimistic-${clientTurnId}`,
    clientTurnId,
    role: "user",
    content,
    createdAt: Date.now(),
    state: "optimistic",
});

const buildErrorAssistantMessage = (
    content: string,
    turnId?: string | null,
    clientTurnId?: string | null,
): MepaEmbeddedAiSessionMessage => ({
    id: `error-${turnId ?? clientTurnId ?? uuidv4()}`,
    turnId: turnId ?? null,
    clientTurnId: clientTurnId ?? null,
    role: "assistant",
    content,
    createdAt: Date.now(),
    state: "error",
});

const findLastUserPrompt = (timeline: MepaEmbeddedAiSessionMessage[]): string | null => {
    const lastUser = [...timeline].reverse().find((entry) => entry.role === "user");
    return lastUser?.content?.trim() ? lastUser.content.trim() : null;
};

const trimRetryTail = (timeline: MepaEmbeddedAiSessionMessage[]) => {
    const next = [...timeline];
    while (next.length && next[next.length - 1]?.role === "assistant") next.pop();
    return next;
};

const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    const abort = () => {
        window.clearTimeout(timer);
        reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
    };
    if (signal?.aborted) return abort();
    signal?.addEventListener("abort", abort, { once: true });
});

const isAbortError = (error: any) => error?.name === "AbortError" || error?.code === "ABORT_ERR";

const isRetryableCreateError = (error: any) => {
    const status = Number(error?.status ?? error?.payload?.statusCode ?? 0);
    return !status || status === 408 || status === 425 || status === 429 || status >= 500;
};

export function MepaEmbeddedAiSessionProvider({ tenderId, tenderTitle, children }: ProviderProps) {
    const threadId = useMemo(() => getMepaThreadId(tenderId), [tenderId]);
    const [phase, setPhase] = useState<MepaEmbeddedAiSessionPhase>("idle");
    const [activeTurn, setActiveTurn] = useState<MepaEmbeddedAiActiveTurn | null>(null);
    const [timeline, setTimeline] = useState<MepaEmbeddedAiSessionMessage[]>([]);
    const [sidebarState, setSidebarState] = useState<MepaEmbeddedAiSidebarState | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const timelineRef = useRef<MepaEmbeddedAiSessionMessage[]>([]);
    const hydratedRef = useRef(false);
    const hydrationPromiseRef = useRef<Promise<void> | null>(null);
    const queuedPromptRef = useRef<MepaEmbeddedAiSendPromptParams | null>(null);
    const hydrationAbortRef = useRef<AbortController | null>(null);
    const createAbortRef = useRef<AbortController | null>(null);
    const observationAbortRef = useRef<AbortController | null>(null);
    const activeRuntimeRef = useRef<ActiveTurnRuntime | null>(null);
    const requestTokenRef = useRef(0);
    const streamBufferRef = useRef<Record<string, string>>({});

    useEffect(() => { timelineRef.current = timeline; }, [timeline]);

    const applyTurnState = useCallback((turn: MepaChatTurn) => {
        setActiveTurn({
            turnId: turn.turnId,
            clientTurnId: turn.clientTurnId,
            status: turn.status,
            attempt: turn.attempt,
            createdAt: turn.createdAt,
            updatedAt: turn.updatedAt,
            question: turn.request?.question ?? activeRuntimeRef.current?.question ?? "",
        });
        setPhase(phaseFromTurnStatus(turn.status));
    }, []);

    const updateValidatedStream = useCallback((turnId: string, clientTurnId: string, delta: string) => {
        const previous = streamBufferRef.current[turnId] ?? "";
        const separator = previous && !/\s$/.test(previous) && !/^\s/.test(delta) ? " " : "";
        const content = `${previous}${separator}${delta}`;
        streamBufferRef.current[turnId] = content;
        const next = timelineRef.current.filter((entry) => !(entry.turnId === turnId && entry.state === "streaming"));
        next.push({
            id: `stream-${turnId}`,
            turnId,
            clientTurnId,
            role: "assistant",
            content,
            createdAt: Date.now(),
            state: "streaming",
        });
        timelineRef.current = next;
        setTimeline(next);
    }, []);

    const finalizeCompletedTurn = useCallback(async (params: {
        turnId: string;
        clientTurnId: string;
        requestToken: number;
        signal: AbortSignal;
    }) => {
        const controllerRef = { current: new AbortController() };
        params.signal.addEventListener("abort", () => controllerRef.current?.abort(), { once: true });
        const payload = await getMepaChatTurn({
            abortController: controllerRef,
            tenderId,
            turnId: params.turnId,
        });
        if (params.signal.aborted || requestTokenRef.current !== params.requestToken) return;
        const envelope = payload?.data as MepaChatTurnEnvelope;
        if (!envelope?.result || envelope.turn.status !== "COMPLETED") {
            throw new Error("Il turno risulta completato ma la risposta persistita non è disponibile.");
        }
        const data = envelope.result as MepaTenderChatResponseData;
        const withoutCurrentTurn = timelineRef.current.filter((entry) =>
            entry.turnId !== params.turnId && entry.clientTurnId !== params.clientTurnId,
        );
        const persistedUser = data.userMessage ? buildSessionMessageFromRow(data.userMessage) : null;
        const assistant = buildSessionAssistantMessageFromResponse(data);
        const resolvedTimeline = [
            ...withoutCurrentTurn,
            ...(persistedUser ? [persistedUser] : []),
            assistant,
        ].sort((a, b) => a.createdAt - b.createdAt);
        delete streamBufferRef.current[params.turnId];
        timelineRef.current = resolvedTimeline;
        setTimeline(resolvedTimeline);
        setSidebarState(buildMepaSidebarState(data, false));
        setActiveTurn(null);
        activeRuntimeRef.current = null;
        setPhase("ready");
        setErrorMessage(null);
    }, [tenderId]);

    const pollTurnUntilTerminal = useCallback(async (params: {
        turnId: string;
        requestToken: number;
        signal: AbortSignal;
    }): Promise<MepaChatTurn> => {
        let delayMs = 1_000;
        const deadline = Date.now() + 12 * 60 * 1000;
        while (!params.signal.aborted && Date.now() < deadline) {
            const controllerRef = { current: new AbortController() };
            params.signal.addEventListener("abort", () => controllerRef.current?.abort(), { once: true });
            const res = await getMepaChatTurn({
                abortController: controllerRef,
                tenderId,
                turnId: params.turnId,
            });
            const turn = res?.data?.turn;
            if (!turn) throw new Error("Turno chat non disponibile.");
            if (requestTokenRef.current !== params.requestToken) throw Object.assign(new Error("Stale request"), { name: "AbortError" });
            applyTurnState(turn);
            if (!ACTIVE_TURN_STATUSES.has(turn.status)) return turn;
            await sleep(delayMs, params.signal);
            delayMs = Math.min(3_000, Math.round(delayMs * 1.35));
        }
        throw Object.assign(new Error("Timeout attesa risposta chat."), { code: "MEPA_CHAT_TURN_TIMEOUT" });
    }, [applyTurnState, tenderId]);

    const monitorTurn = useCallback(async (params: {
        turn: MepaChatTurn;
        question: string;
        requestToken: number;
    }) => {
        observationAbortRef.current?.abort();
        const controller = new AbortController();
        observationAbortRef.current = controller;
        activeRuntimeRef.current = {
            turnId: params.turn.turnId,
            clientTurnId: params.turn.clientTurnId,
            question: params.question,
            cancellationRequested: false,
            requestToken: params.requestToken,
        };
        applyTurnState(params.turn);

        let terminalTurn = params.turn;
        try {
            if (ACTIVE_TURN_STATUSES.has(params.turn.status)) {
                try {
                    await waitForMepaChatTurn({
                        tenderId,
                        turnId: params.turn.turnId,
                        signal: controller.signal,
                        onEvent: (message) => {
                            const payload = message?.payload ?? {};
                            const status = payload?.status as MepaChatTurnStatus | undefined;
                            if (status && (status !== "VALIDATED" && status !== "COMPLETED")) {
                                setPhase(phaseFromTurnStatus(status));
                                setActiveTurn((prev) => prev ? { ...prev, status, updatedAt: new Date().toISOString() } : prev);
                            }
                            if (message.type === "mepa.chat.turn.answer_delta" && typeof payload.delta === "string") {
                                updateValidatedStream(params.turn.turnId, params.turn.clientTurnId, payload.delta);
                            }
                        },
                    });
                    if (controller.signal.aborted) return;
                    const terminalRes = await getMepaChatTurn({
                        abortController: { current: controller },
                        tenderId,
                        turnId: params.turn.turnId,
                    });
                    terminalTurn = terminalRes.data.turn;
                } catch (error: any) {
                    if (isAbortError(error) || controller.signal.aborted) return;
                    if (error?.code !== "MEPA_CHAT_REALTIME_UNAVAILABLE" && error?.code !== "MEPA_CHAT_TURN_OBSERVATION_TIMEOUT") {
                        // A terminal failure event may reject the SSE promise. Read the
                        // durable source of truth before deciding how to present it.
                        console.warn("MEPA chat realtime terminated", error);
                    }
                    terminalTurn = await pollTurnUntilTerminal({
                        turnId: params.turn.turnId,
                        requestToken: params.requestToken,
                        signal: controller.signal,
                    });
                }
            }

            if (controller.signal.aborted || requestTokenRef.current !== params.requestToken) return;
            applyTurnState(terminalTurn);
            if (terminalTurn.status === "COMPLETED") {
                await finalizeCompletedTurn({
                    turnId: terminalTurn.turnId,
                    clientTurnId: terminalTurn.clientTurnId,
                    requestToken: params.requestToken,
                    signal: controller.signal,
                });
                return;
            }
            if (terminalTurn.status === "CANCELLED") {
                const next = timelineRef.current
                    .filter((entry) => !(entry.turnId === terminalTurn.turnId && entry.role === "assistant"))
                    .map((entry) => entry.clientTurnId === terminalTurn.clientTurnId
                        ? { ...entry, state: "cancelled" as const }
                        : entry);
                timelineRef.current = next;
                setTimeline(next);
                setSidebarState((prev) => prev ? { ...prev, loading: false } : createEmptyMepaSidebarState(false));
                setActiveTurn(null);
                activeRuntimeRef.current = null;
                setPhase("cancelled");
                setErrorMessage(null);
                return;
            }
            if (terminalTurn.status === "FAILED") {
                throw Object.assign(new Error(terminalTurn.error?.message ?? SEND_ERROR_MESSAGE), {
                    code: terminalTurn.error?.code,
                });
            }
        } catch (error: any) {
            if (isAbortError(error) || controller.signal.aborted) return;
            if (requestTokenRef.current !== params.requestToken) return;
            console.error(error);
            const errorAssistant = buildErrorAssistantMessage(
                error?.message || SEND_ERROR_MESSAGE,
                params.turn.turnId,
                params.turn.clientTurnId,
            );
            const next = [
                ...timelineRef.current.filter((entry) => !(entry.turnId === params.turn.turnId && entry.role === "assistant")),
                errorAssistant,
            ];
            timelineRef.current = next;
            setTimeline(next);
            setSidebarState((prev) => prev ? { ...prev, loading: false } : createEmptyMepaSidebarState(false));
            setActiveTurn(null);
            activeRuntimeRef.current = null;
            setPhase("error");
            setErrorMessage(error?.message || SEND_ERROR_MESSAGE);
        } finally {
            if (observationAbortRef.current === controller) observationAbortRef.current = null;
        }
    }, [applyTurnState, finalizeCompletedTurn, pollTurnUntilTerminal, tenderId, updateValidatedStream]);

    const createTurnWithTransportRetry = useCallback(async (params: {
        clientTurnId: string;
        question: string;
        controller: AbortController;
    }): Promise<MepaChatTurnEnvelope> => {
        let lastError: any = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
            if (params.controller.signal.aborted) throw Object.assign(new Error("Aborted"), { name: "AbortError" });
            try {
                const response = await createMepaChatTurn({
                    abortController: { current: params.controller },
                    tenderId,
                    threadId,
                    clientTurnId: params.clientTurnId,
                    question: params.question,
                    includeDossier: true,
                    includeValidatedData: true,
                });
                return response.data;
            } catch (error: any) {
                lastError = error;
                if (!isRetryableCreateError(error) || attempt >= 2) throw error;
                await sleep(350 * 2 ** attempt, params.controller.signal);
            }
        }
        throw lastError;
    }, [tenderId, threadId]);

    const abortActiveMessage = useCallback(() => {
        const runtime = activeRuntimeRef.current;
        if (!runtime) return;
        runtime.cancellationRequested = true;
        setPhase("cancelling");
        setErrorMessage(null);
        if (!runtime.turnId) return;
        const controller = new AbortController();
        void cancelMepaChatTurn({
            abortController: { current: controller },
            tenderId,
            turnId: runtime.turnId,
        }).catch((error) => {
            if (!isAbortError(error)) console.error("MEPA chat cancellation failed", error);
        }).finally(() => {
            observationAbortRef.current?.abort();
        });
    }, [tenderId]);

    const sendPrompt = useCallback((params: MepaEmbeddedAiSendPromptParams) => {
        if (activeRuntimeRef.current) return;
        if (!hydratedRef.current) return;

        const retry = Boolean(params.retry);
        const explicitInput = String(params.input ?? "").trim();
        let nextTimeline = timelineRef.current;
        let question = explicitInput;
        if (retry) {
            nextTimeline = trimRetryTail(timelineRef.current);
            question = findLastUserPrompt(nextTimeline) ?? "";
            if (!question) return;
            timelineRef.current = nextTimeline;
            setTimeline(nextTimeline);
        } else if (!question) {
            return;
        }

        const clientTurnId = createMepaChatClientTurnId();
        if (!retry) {
            const optimisticUser = buildUserOptimisticMessage(question, clientTurnId);
            nextTimeline = [...nextTimeline, optimisticUser];
            timelineRef.current = nextTimeline;
            setTimeline(nextTimeline);
        }

        const requestToken = ++requestTokenRef.current;
        const controller = new AbortController();
        createAbortRef.current = controller;
        activeRuntimeRef.current = {
            turnId: null,
            clientTurnId,
            question,
            cancellationRequested: false,
            requestToken,
        };
        setPhase("accepting");
        setErrorMessage(null);
        setSidebarState((prev) => prev ? { ...prev, loading: true } : createEmptyMepaSidebarState(true));

        void createTurnWithTransportRetry({ clientTurnId, question, controller })
            .then(async (envelope) => {
                if (controller.signal.aborted || requestTokenRef.current !== requestToken) return;
                const runtime = activeRuntimeRef.current;
                if (!runtime || runtime.clientTurnId !== clientTurnId) return;
                runtime.turnId = envelope.turn.turnId;
                applyTurnState(envelope.turn);
                setTimeline((current) => {
                    const next = current.map((entry) => entry.clientTurnId === clientTurnId
                        ? { ...entry, turnId: envelope.turn.turnId }
                        : entry);
                    timelineRef.current = next;
                    return next;
                });
                if (runtime.cancellationRequested) {
                    const cancelController = new AbortController();
                    await cancelMepaChatTurn({
                        abortController: { current: cancelController },
                        tenderId,
                        turnId: envelope.turn.turnId,
                    });
                    observationAbortRef.current?.abort();
                    setPhase("cancelled");
                    setActiveTurn(null);
                    activeRuntimeRef.current = null;
                    return;
                }
                if (envelope.turn.status === "COMPLETED" && envelope.result) {
                    await finalizeCompletedTurn({
                        turnId: envelope.turn.turnId,
                        clientTurnId,
                        requestToken,
                        signal: controller.signal,
                    });
                    return;
                }
                await monitorTurn({ turn: envelope.turn, question, requestToken });
            })
            .catch((error: any) => {
                if (isAbortError(error) || controller.signal.aborted) return;
                if (requestTokenRef.current !== requestToken) return;
                console.error(error);
                const errorAssistant = buildErrorAssistantMessage(SEND_ERROR_MESSAGE, null, clientTurnId);
                const resolvedTimeline = [...timelineRef.current, errorAssistant];
                timelineRef.current = resolvedTimeline;
                setTimeline(resolvedTimeline);
                setSidebarState((prev) => prev ? { ...prev, loading: false } : createEmptyMepaSidebarState(false));
                setActiveTurn(null);
                activeRuntimeRef.current = null;
                setPhase("error");
                setErrorMessage(SEND_ERROR_MESSAGE);
            })
            .finally(() => {
                if (createAbortRef.current === controller) createAbortRef.current = null;
            });
    }, [applyTurnState, createTurnWithTransportRetry, finalizeCompletedTurn, monitorTurn, tenderId]);

    const resetConversation = useCallback(async () => {
        hydrationAbortRef.current?.abort();
        observationAbortRef.current?.abort();
        activeRuntimeRef.current = null;
        setActiveTurn(null);
        const controller = new AbortController();
        createAbortRef.current = controller;
        setPhase("hydrating");
        setErrorMessage(null);
        try {
            await resetMepaChatThread({
                abortController: { current: controller },
                tenderId,
                threadId,
            });
            requestTokenRef.current += 1;
            hydratedRef.current = true;
            timelineRef.current = [];
            setTimeline([]);
            setSidebarState(null);
            setPhase("ready");
        } catch (error: any) {
            if (isAbortError(error) || controller.signal.aborted) return;
            console.error("MEPA AI chat reset failed", error);
            setPhase("error");
            setErrorMessage("Non è stato possibile creare una nuova conversazione MEPA.");
            throw error;
        } finally {
            if (createAbortRef.current === controller) createAbortRef.current = null;
        }
    }, [tenderId, threadId]);

    const flushQueuedPrompt = useCallback(() => {
        const queued = queuedPromptRef.current;
        if (!queued) return;
        queuedPromptRef.current = null;
        sendPrompt(queued);
    }, [sendPrompt]);

    const ensureHydrated = useCallback(() => {
        if (hydratedRef.current) return Promise.resolve();
        if (hydrationPromiseRef.current) return hydrationPromiseRef.current;

        setPhase("hydrating");
        setErrorMessage(null);
        hydrationAbortRef.current?.abort();
        const controller = new AbortController();
        const requestToken = ++requestTokenRef.current;
        hydrationAbortRef.current = controller;

        const promise = Promise.all([
            getMepaChatMessages({
                abortController: { current: controller },
                tenderId,
                limit: 80,
            }),
            listMepaChatTurns({
                abortController: { current: controller },
                tenderId,
                threadId,
                activeOnly: true,
                limit: 3,
            }).catch(() => null),
        ])
            .then(([history, activeResponse]) => {
                if (controller.signal.aborted || requestTokenRef.current !== requestToken) return;
                const rows = Array.isArray(history?.data?.messages)
                    ? (history.data.messages as MepaChatMessage[])
                    : [];
                let nextTimeline = rows.map(buildSessionMessageFromRow);
                const active = activeResponse?.data?.turns?.[0] as MepaChatTurn | undefined;
                if (active && !nextTimeline.some((entry) => entry.turnId === active.turnId || entry.clientTurnId === active.clientTurnId)) {
                    nextTimeline = [...nextTimeline, {
                        ...buildUserOptimisticMessage(active.request.question, active.clientTurnId),
                        turnId: active.turnId,
                    }];
                }
                hydratedRef.current = true;
                timelineRef.current = nextTimeline;
                setTimeline(nextTimeline);
                setSidebarState(rows.length ? getLatestAssistantMepaSidebarState(rows) : null);
                setErrorMessage(null);
                if (active) {
                    void monitorTurn({
                        turn: active,
                        question: active.request.question,
                        requestToken,
                    });
                } else {
                    setPhase("ready");
                }
            })
            .catch((error: any) => {
                if (isAbortError(error) || controller.signal.aborted) return;
                if (requestTokenRef.current !== requestToken) return;
                console.warn("MEPA AI chat history unavailable", error);
                hydratedRef.current = true;
                timelineRef.current = [];
                setTimeline([]);
                setSidebarState(null);
                setPhase("error");
                setErrorMessage("Cronologia MEPA AI non disponibile.");
            })
            .finally(() => {
                if (hydrationAbortRef.current === controller) hydrationAbortRef.current = null;
                if (hydrationPromiseRef.current === promise) hydrationPromiseRef.current = null;
                if (!controller.signal.aborted) flushQueuedPrompt();
            });

        hydrationPromiseRef.current = promise;
        return promise;
    }, [flushQueuedPrompt, monitorTurn, tenderId, threadId]);

    useEffect(() => {
        hydratedRef.current = false;
        hydrationPromiseRef.current = null;
        queuedPromptRef.current = null;
        requestTokenRef.current = 0;
        activeRuntimeRef.current = null;
        streamBufferRef.current = {};
        timelineRef.current = [];
        setTimeline([]);
        setSidebarState(null);
        setActiveTurn(null);
        setErrorMessage(null);
        setPhase("idle");
        return () => {
            hydrationAbortRef.current?.abort();
            createAbortRef.current?.abort();
            observationAbortRef.current?.abort();
            hydrationAbortRef.current = null;
            createAbortRef.current = null;
            observationAbortRef.current = null;
        };
    }, [threadId]);

    const value = useMemo<MepaEmbeddedAiSessionValue>(() => ({
        tenderId,
        tenderTitle,
        threadId,
        phase,
        phaseLabel: PHASE_LABELS[phase],
        activeTurn,
        timeline,
        sidebarState,
        errorMessage,
        ensureHydrated,
        sendPrompt: (params) => {
            if (!hydratedRef.current) {
                queuedPromptRef.current = params;
                void ensureHydrated();
                return;
            }
            sendPrompt(params);
        },
        abortActiveMessage,
        resetConversation,
    }), [
        abortActiveMessage,
        activeTurn,
        ensureHydrated,
        errorMessage,
        phase,
        resetConversation,
        sendPrompt,
        sidebarState,
        tenderId,
        tenderTitle,
        threadId,
        timeline,
    ]);

    return (
        <MepaEmbeddedAiSessionContext.Provider value={value}>
            {children}
        </MepaEmbeddedAiSessionContext.Provider>
    );
}

export function useMepaEmbeddedAiSession() {
    const context = useContext(MepaEmbeddedAiSessionContext);
    if (!context) {
        throw new Error("useMepaEmbeddedAiSession must be used inside MepaEmbeddedAiSessionProvider.");
    }
    return context;
}
