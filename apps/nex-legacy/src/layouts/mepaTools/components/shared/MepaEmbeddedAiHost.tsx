import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AIContext } from "context/AIContext";
import { buildMepaConversationFromTimeline } from "./mepaEmbeddedAi.adapters";
import { useMepaEmbeddedAiSession } from "../../hooks/useMepaEmbeddedAiSession";
import type {
    AiControlledSession,
    AiControlledSessionCapabilities,
} from "./mepaEmbeddedAi.types";
import type { MepaWorkspaceInteractionLock } from "../../utils/workspaceInteractionLock";
import { WorkspaceProcessingLockNotice } from "./WorkspaceProcessingLockNotice";

type EmbeddedAiLayoutProps = {
    variant?: "global" | "embedded";
    controlledSession?: AiControlledSession;
};

type MepaEmbeddedAiHostProps = {
    tenderId: string;
    lazyMount?: boolean;
    interactionLock?: MepaWorkspaceInteractionLock | null;
};

const FIXED_THREAD_CAPABILITIES: AiControlledSessionCapabilities = {
    canCreateConversation: true,
    canRenameConversation: false,
    canDeleteConversation: false,
};

/**
 * Lazy reference to the global AI layout.
 *
 * `layouts/AI` is intentionally not imported statically by MEPA tabs. The AI
 * surface is rich and heavy enough that we keep it behind a lazy boundary both
 * for the Overview preview and the dedicated chat workspace.
 */
const EmbeddedAiLayout = React.lazy(async () => {
    const module = await import("../../../AI");
    return {
        default:
            module.default as unknown as React.ComponentType<EmbeddedAiLayoutProps>,
    };
});

/**
 * Stable placeholder for the deferred AI card.
 *
 * It mirrors the final card proportions so workspace layouts do not jump while
 * the AI bundle is still downloading or waiting for viewport intersection.
 */
function EmbeddedAiSkeleton() {
    return (
        <div className="flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-[28px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mx-auto mb-auto mt-16 flex w-full max-w-sm flex-col items-center text-center">
                <div className="h-16 w-16 animate-pulse rounded-full bg-slate-100 dark:bg-neutral-800" />
                <div className="mt-5 h-3 w-40 animate-pulse rounded-full bg-slate-100 dark:bg-neutral-800" />
                <div className="mt-3 h-8 w-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800" />
            </div>
            <div className="mt-8 h-11 animate-pulse rounded-2xl bg-slate-100 dark:bg-neutral-800" />
        </div>
    );
}

/**
 * Shared page-docked MEPA AI host.
 *
 * Overview keeps lazy viewport mounting, while the dedicated Chat tab mounts
 * eagerly and can push prompt shortcuts into the shared AI surface.
 */
export function MepaEmbeddedAiHost({
    tenderId,
    lazyMount = true,
    interactionLock = null,
}: MepaEmbeddedAiHostProps) {
    const { aiAttentionPulse } = useContext(AIContext);
    const {
        phase,
        threadId,
        timeline,
        tenderTitle,
        ensureHydrated,
        sendPrompt,
        abortActiveMessage,
        resetConversation,
    } = useMepaEmbeddedAiSession();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [shouldMount, setShouldMount] = useState(!lazyMount);
    const [attentionActive, setAttentionActive] = useState(false);

    useEffect(() => {
        setShouldMount(!lazyMount);
    }, [lazyMount, tenderId]);

    useEffect(() => {
        if (!lazyMount) return;

        const element = containerRef.current;
        if (!element || shouldMount) return;

        if (!("IntersectionObserver" in window)) {
            setShouldMount(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setShouldMount(true);
                    observer.disconnect();
                }
            },
            { root: null, rootMargin: "240px 0px", threshold: 0.01 },
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, [lazyMount, shouldMount, tenderId]);

    useEffect(() => {
        if (!shouldMount || interactionLock?.locked) return;
        void ensureHydrated();
    }, [ensureHydrated, interactionLock?.locked, shouldMount]);

    useEffect(() => {
        if (!aiAttentionPulse) return;

        setShouldMount(true);
        setAttentionActive(true);
        containerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        const timer = window.setTimeout(() => setAttentionActive(false), 1200);
        return () => window.clearTimeout(timer);
    }, [aiAttentionPulse]);

    const controlledSession = useMemo<AiControlledSession>(() => {
        const conversation = buildMepaConversationFromTimeline(
            threadId,
            tenderTitle,
            timeline,
        );
        return {
            conversation,
            history: [conversation],
            showHero: conversation.messages.length === 0,
            isMessageLoading: [
                "accepting",
                "resolving",
                "planning",
                "retrieving",
                "answering",
                "validating",
                "cancelling",
            ].includes(phase),
            onSend: ({ input, retry }) =>
                sendPrompt({
                    input,
                    retry,
                    source: retry ? "retry" : "input",
                }),
            onAbort: abortActiveMessage,
            onLoadConversation: () => undefined,
            onResetConversation: () => { void resetConversation(); },
            capabilities: FIXED_THREAD_CAPABILITIES,
        };
    }, [abortActiveMessage, phase, resetConversation, sendPrompt, tenderTitle, threadId, timeline]);

    const showSessionSkeleton = shouldMount && (phase === "idle" || phase === "hydrating");

    return (
        <div
            ref={containerRef}
            className={`h-full min-h-0 rounded-[32px] transition-all duration-500 ${attentionActive
                    ? "ring-4 ring-violet-400/55 shadow-[0_0_0_8px_rgba(139,92,246,0.12),0_24px_70px_rgba(139,92,246,0.28)]"
                    : "ring-0 ring-transparent"
                }`}
        >
            {interactionLock?.locked ? (
                <div className="flex h-full min-h-[320px] items-center justify-center rounded-[28px] border border-slate-100 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="w-full max-w-xl">
                        <WorkspaceProcessingLockNotice lock={interactionLock} surface="chat" />
                    </div>
                </div>
            ) : !shouldMount || showSessionSkeleton ? (
                <EmbeddedAiSkeleton />
            ) : (
                <React.Suspense fallback={<EmbeddedAiSkeleton />}>
                    <EmbeddedAiLayout
                        key={`mepa-embedded-ai-${tenderId}`}
                        variant="embedded"
                        controlledSession={controlledSession}
                    />
                </React.Suspense>
            )}
        </div>
    );
}
