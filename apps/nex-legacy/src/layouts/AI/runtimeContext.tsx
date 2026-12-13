import React, { createContext, useContext } from "react";
import type { Conversation } from "context/AIContext";
import type { AiControlledSessionCapabilities } from "layouts/mepaTools/components/shared/mepaEmbeddedAi.types";

type AiRuntimeValue = {
    conversation: Conversation | null;
    history: Conversation[];
    capabilities: AiControlledSessionCapabilities;
};

const DEFAULT_CAPABILITIES: AiControlledSessionCapabilities = {
    canCreateConversation: true,
    canRenameConversation: true,
    canDeleteConversation: true,
};

const AiRuntimeContext = createContext<AiRuntimeValue>({
    conversation: null,
    history: [],
    capabilities: DEFAULT_CAPABILITIES,
});

export function AiRuntimeProvider({
    value,
    children,
}: {
    value: AiRuntimeValue;
    children: React.ReactNode;
}) {
    return (
        <AiRuntimeContext.Provider value={value}>
            {children}
        </AiRuntimeContext.Provider>
    );
}

export function useAiRuntime() {
    return useContext(AiRuntimeContext);
}

export const AI_RUNTIME_DEFAULT_CAPABILITIES = DEFAULT_CAPABILITIES;
