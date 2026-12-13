import type {
    MepaChatAnswerSynthesis,
    MepaChatAnswerType,
    MepaChatFollowUpResolution,
    MepaChatMessage,
    MepaChatSuggestedAction,
    MepaChatTypedEvidence,
    MepaChatValidatedClaim,
    MepaChatClaimValidationReport,
    MepaChatQuestionUnderstanding,
    MepaChatCoverageReport,
    MepaChatStructuredRetrievalSummary,
    MepaStructuredConversationMemory,
    MepaDocumentRetrievalPath,
    MepaRetrievalProvider,
    MepaRetrievalQualityTier,
    MepaTenderChatMode,
    MepaTenderChatResponseData,
    MepaTenderChatSourcePlan,
    MepaTenderChatWorkspaceSnapshot,
    MepaVespaQueryStrategy,
    MepaChatTurn,
} from "../../types";
import type { Conversation } from "context/AIContext";

export type MepaEmbeddedAiSource = {
    evidenceId?: string | null;
    sourceType?: string | null;
    sourceId?: string | null;
    sourceVersion?: string | number | null;
    snapshotId?: string | null;
    title?: string | null;
    path?: string | null;
    documentId?: string | null;
    documentTitle?: string | null;
    chunkId?: string | null;
    page?: number | null;
    sectionTitle?: string | null;
    excerpt?: string | null;
    text?: string | null;
    score?: number | null;
    retrievalProvider?: MepaRetrievalProvider | null;
};

export type MepaEmbeddedAiSidebarState = {
    loading: boolean;
    retrievalProvider?: MepaRetrievalProvider;
    fallbackUsed: boolean;
    ragElapsedMs: number | null;
    retrievalMode?: "LEXICAL" | "HYBRID_VECTOR" | "DOCUMENT_BLOCKS";
    vespaQueryStrategy?: MepaVespaQueryStrategy;
    documentProvider?: string | null;
    retrievalPath?: MepaDocumentRetrievalPath | null;
    retrievalQualityTier?: MepaRetrievalQualityTier;
    rescueUsed: boolean;
    rescueRatio: number | null;
    primaryQuerySuccessRate: number | null;
    embeddingsEnabled: boolean;
    vectorSearchEnabled: boolean;
    embeddingProvider?: string | null;
    embeddingModel?: string | null;
    embeddingDimensions: number | null;
    lexicalHits: number;
    vectorHits: number;
    hybridHits: number;
    rerankedHits: number;
    answerGenerationRounds: number;
    answerRepairFacetKeys: string[];
    answerRepairImprovedCoverage: boolean;
    retrievalExecuted: boolean;
    chatMode?: MepaTenderChatMode;
    sourcePlan?: MepaTenderChatSourcePlan;
    workspaceSnapshot?: MepaTenderChatWorkspaceSnapshot;
    followUpResolution?: MepaChatFollowUpResolution;
    structuredMemory?: MepaStructuredConversationMemory;
    originalQuestion?: string | null;
    standaloneQuestion?: string | null;
    fallbackReason?: string | null;
    embeddingError?: string | null;
    vespaHitsBeforeScope: number | null;
    vespaScopedHits: number | null;
    vespaSelfHealAttempted: boolean;
    vespaSelfHealFed: number | null;
    vespaSelfHealFailed: number | null;
    vespaSelfHealEmbeddingFailed: number | null;
    vespaSelfHealError?: string | null;
    chatConfidence: number | null;
    chatIntent?: string | null;
    chatLimitations: string[];
    chatSuggestedActions: MepaChatSuggestedAction[];
    typedEvidence: MepaChatTypedEvidence[];
    claims: MepaChatValidatedClaim[];
    claimValidation?: MepaChatClaimValidationReport;
    answerType?: MepaChatAnswerType | null;
    answerSynthesis?: MepaChatAnswerSynthesis;
    answerPolicyTrace?: Record<string, any>;
    qualityPolicyTrace?: Record<string, any>;
    questionUnderstanding?: MepaChatQuestionUnderstanding;
    coverageReport?: MepaChatCoverageReport;
    structuredRetrieval?: MepaChatStructuredRetrievalSummary;
    sources: MepaEmbeddedAiSource[];
};

export type MepaEmbeddedAiSessionPhase =
    | "idle"
    | "hydrating"
    | "ready"
    | "accepting"
    | "resolving"
    | "planning"
    | "retrieving"
    | "answering"
    | "validating"
    | "cancelling"
    | "cancelled"
    | "error";

export type MepaEmbeddedAiSessionMessage = {
    id: string;
    turnId?: string | null;
    clientTurnId?: string | null;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: number;
    state: "persisted" | "optimistic" | "streaming" | "cancelled" | "error";
    row?: MepaChatMessage;
    responseData?: MepaTenderChatResponseData;
};

export type MepaEmbeddedAiActiveTurn = Pick<
    MepaChatTurn,
    "turnId" | "clientTurnId" | "status" | "attempt" | "createdAt" | "updatedAt"
> & {
    question: string;
};

export type MepaEmbeddedAiSendPromptParams = {
    input: string;
    retry?: boolean;
    source?: "input" | "quick_prompt" | "hero" | "retry";
};

export type AiControlledSessionCapabilities = {
    canCreateConversation: boolean;
    canRenameConversation: boolean;
    canDeleteConversation: boolean;
};

export type AiControlledSession = {
    conversation: Conversation | null;
    history: Conversation[];
    showHero: boolean;
    isMessageLoading: boolean;
    onSend: (params: { input: string; retry?: boolean }) => void;
    onAbort: () => void;
    onLoadConversation: (conversationId: string) => void;
    onResetConversation: () => void;
    capabilities: AiControlledSessionCapabilities;
};
