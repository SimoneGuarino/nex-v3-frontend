import { v4 as uuidv4 } from "uuid";
import type { Conversation, Message } from "context/AIContext";
import type {
    MepaChatMessage,
    MepaTenderChatResponseData,
} from "../../types";
import type {
    MepaEmbeddedAiSessionMessage,
    MepaEmbeddedAiSidebarState,
} from "./mepaEmbeddedAi.types";

export const getMepaThreadId = (tenderId: string) => `thread-${tenderId}`;

export const compactMepaText = (value: unknown, max = 140): string => {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    return text.length > max ? `${text.slice(0, max - 3)}...` : text;
};

export const toTimestamp = (value: unknown): number => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const parsed = value ? new Date(String(value)).getTime() : NaN;
    return Number.isFinite(parsed) ? parsed : Date.now();
};

export const sortMepaRowsByCreatedAt = (rows: MepaChatMessage[]): MepaChatMessage[] => {
    return [...(Array.isArray(rows) ? rows : [])].sort(
        (a, b) => toTimestamp(a?.createdAt) - toTimestamp(b?.createdAt),
    );
};

const normalizeMepaAnswerForUi = (value: unknown): string => {
    const raw = String(value ?? "Risposta AI ricevuta.")
        .replace(/\r\n/g, "\n")
        .trim();
    if (!raw) return "Risposta AI ricevuta.";

    const lines = raw
        .split("\n")
        .map((line) => line.trimEnd())
        .filter((line) => {
            const lower = line.toLowerCase();
            if (/\b(documentid|documenttitle|chunkid|sectiontitle|raw excerpt|score|excerpt:)\b/i.test(line)) {
                return false;
            }
            if (/^fonti\s*\(/i.test(line)) return false;
            if (/^fonti rilevanti/i.test(line)) return false;
            if (/^citazioni\s*:/i.test(line)) return false;
            if (/^evidenze\s*:/i.test(line)) return false;
            return !lower.includes("documentid:") && !lower.includes("chunkid:");
        });

    let cleaned = lines.join("\n").trim();
    cleaned = cleaned
        .replace(
            /\n+\s*(?:Fonti|Citazioni|Evidenze)\s*(?:rilevanti|consultate|recuperate)?\s*[:\-][\s\S]*$/i,
            "",
        )
        .trim();
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");
    return cleaned || "Risposta AI ricevuta.";
};

const makeMepaEvidenceHref = (item: any): string | null => {
    const chunkId = item?.chunkId;
    return chunkId
        ? `nex-mepa-evidence:${encodeURIComponent(String(chunkId))}`
        : null;
};

const withClickableMepaCitations = (text: string, sources: any[]): string => {
    if (!Array.isArray(sources) || !sources.length) return text;
    return text.replace(/\[(\d{1,2})\]/g, (full, value) => {
        const idx = Number(value) - 1;
        const href = makeMepaEvidenceHref(sources[idx]);
        return href ? `[${value}](${href})` : full;
    });
};

const SOURCE_LABELS: Record<string, string> = {
    DOCUMENT_BLOCK: "Documento di gara",
    TENDER_FACTS: "Dati canonici della gara",
    ANALYSIS_JOB: "Stato analisi AI",
    DOSSIER: "Dossier AI",
    EXTRACTED_ITEMS: "Prodotti e servizi estratti",
    PRODUCT_MATCH_RUNS: "Matching catalogo",
    ADMIN_DOSSIER: "Fascicolo amministrativo",
    TENDER_DECISION: "Decisione di gara",
    HUMAN_VALIDATION: "Validazione umana",
    COMPANY_PROFILE_BLOCK: "Profilo aziendale Focelda",
};

const formatMepaSourceLine = (item: any, index: number): string => {
    const n = index + 1;
    const sourceType = String(item?.sourceType ?? (item?.chunkId ? "DOCUMENT_BLOCK" : "SOURCE"));
    const sourceLabel = SOURCE_LABELS[sourceType] ?? "Fonte del workspace";
    const title = compactMepaText(item?.title ?? item?.documentTitle ?? item?.documentId ?? sourceLabel, 90);
    const location = item?.chunkId
        ? [item?.page ? `pag. ${item.page}` : null, item?.sectionTitle ? `sezione ${compactMepaText(item.sectionTitle, 70)}` : null]
            .filter(Boolean)
            .join(", ")
        : item?.path
            ? compactMepaText(item.path, 80)
            : null;
    const excerpt = compactMepaText(item?.excerpt ?? item?.text ?? "", 180);
    const version = item?.sourceVersion != null ? ` · versione ${String(item.sourceVersion)}` : "";
    const base = `- [${n}] **${sourceLabel} — ${title}**${location ? ` · ${location}` : ""}${version}`;
    return excerpt ? `${base}
  > ${excerpt}` : base;
};

const formatMepaSourcesBlock = (items: any[] = []): string => {
    const sources = items.slice(0, 12);
    if (!sources.length) return "";
    return ["### Fonti utilizzate", ...sources.map(formatMepaSourceLine)].join(
        "\n",
    );
};

const formatMepaActionsBlock = (items: any[] = []): string => {
    const actions = items
        .slice(0, 5)
        .map(
            (action: any) =>
                `- ${String(action?.label ?? action?.type ?? "Azione suggerita")}`,
        );
    return actions.length ? ["### Azioni suggerite", ...actions].join("\n") : "";
};

const formatMepaLimitationsBlock = (items: any[] = []): string => {
    const limitations = items
        .slice(0, 4)
        .map((item: any) => `- ${String(item)}`);
    return limitations.length
        ? ["### Limiti / verifiche", ...limitations].join("\n")
        : "";
};

export const formatMepaAiBlocks = (data: any): Message["blocks"] => {
    const rawAnswer = normalizeMepaAnswerForUi(
        data?.answer ?? data?.message?.content ?? "Risposta AI ricevuta.",
    );
    const citations = Array.isArray(data?.citations) ? data.citations : [];
    const chunks = Array.isArray(data?.chunks) ? data.chunks : [];
    const sources = citations.length ? citations : chunks;
    const answer = withClickableMepaCitations(rawAnswer, sources);

    // La conversazione mostra soltanto la risposta effettiva. Fonti, claim, limiti,
    // azioni e diagnostica restano disponibili nello stato laterale e nel drawer tecnico.
    return [{ kind: "text", text: answer }];
};

export const buildMepaAiRawContent = (data: any): string => {
    const payload = { blocks: formatMepaAiBlocks(data) };
    try {
        return JSON.stringify(payload);
    } catch {
        return String(
            data?.answer ?? data?.message?.content ?? "Risposta AI ricevuta.",
        );
    }
};

const toNullableNumber = (value: unknown): number | null => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
};

const normalizeMepaSidebarSources = (
    items: any[] = [],
): MepaEmbeddedAiSidebarState["sources"] => {
    return items.map((item: any) => {
        const score =
            typeof item?.relevance === "number"
                ? item.relevance
                : typeof item?.score === "number"
                    ? item.score
                    : null;

        return {
            evidenceId: item?.evidenceId ?? null,
            sourceType: item?.sourceType ?? null,
            sourceId: item?.sourceId ?? null,
            sourceVersion: item?.sourceVersion ?? null,
            snapshotId: item?.snapshotId ?? null,
            title: item?.title ?? null,
            path: item?.path ?? null,
            documentId: item?.documentId ?? null,
            documentTitle: item?.documentTitle ?? null,
            chunkId: item?.chunkId ?? null,
            page: toNullableNumber(item?.page),
            sectionTitle: item?.sectionTitle ?? null,
            excerpt: item?.excerpt ?? null,
            text: item?.text ?? null,
            score,
            retrievalProvider: item?.retrievalProvider ?? null,
        };
    });
};

export const createEmptyMepaSidebarState = (
    loading = false,
): MepaEmbeddedAiSidebarState => ({
    loading,
    retrievalProvider: undefined,
    fallbackUsed: false,
    ragElapsedMs: null,
    retrievalMode: undefined,
    vespaQueryStrategy: undefined,
    documentProvider: null,
    retrievalPath: null,
    retrievalQualityTier: "NO_HITS",
    rescueUsed: false,
    rescueRatio: null,
    primaryQuerySuccessRate: null,
    embeddingsEnabled: false,
    vectorSearchEnabled: false,
    embeddingProvider: null,
    embeddingModel: null,
    embeddingDimensions: null,
    lexicalHits: 0,
    vectorHits: 0,
    hybridHits: 0,
    rerankedHits: 0,
    answerGenerationRounds: 1,
    answerRepairFacetKeys: [],
    answerRepairImprovedCoverage: false,
    retrievalExecuted: false,
    chatMode: undefined,
    sourcePlan: undefined,
    workspaceSnapshot: undefined,
    followUpResolution: undefined,
    structuredMemory: undefined,
    originalQuestion: null,
    standaloneQuestion: null,
    fallbackReason: null,
    embeddingError: null,
    vespaHitsBeforeScope: null,
    vespaScopedHits: null,
    vespaSelfHealAttempted: false,
    vespaSelfHealFed: null,
    vespaSelfHealFailed: null,
    vespaSelfHealEmbeddingFailed: null,
    vespaSelfHealError: null,
    chatConfidence: null,
    chatIntent: null,
    chatLimitations: [],
    chatSuggestedActions: [],
    typedEvidence: [],
    claims: [],
    claimValidation: undefined,
    answerType: null,
    answerSynthesis: undefined,
    answerPolicyTrace: undefined,
    qualityPolicyTrace: undefined,
    questionUnderstanding: undefined,
    coverageReport: undefined,
    structuredRetrieval: undefined,
    sources: [],
});

export const buildMepaSidebarState = (
    data: any,
    loading = false,
): MepaEmbeddedAiSidebarState => {
    const citations = Array.isArray(data?.citations)
        ? data.citations
        : Array.isArray(data?.evidenceRefs)
            ? data.evidenceRefs
            : [];
    const chunks = Array.isArray(data?.chunks) ? data.chunks : [];
    const sources = citations.length ? citations : chunks;

    return {
        ...createEmptyMepaSidebarState(loading),
        retrievalProvider:
            data?.retrievalProvider ?? data?.message?.retrievalProvider ?? undefined,
        fallbackUsed: Boolean(data?.fallbackUsed),
        ragElapsedMs: toNullableNumber(data?.elapsedMs),
        retrievalMode: data?.retrievalMode,
        vespaQueryStrategy: data?.vespaQueryStrategy,
        documentProvider: data?.documentProvider ?? null,
        retrievalPath: data?.retrievalPath ?? null,
        retrievalQualityTier: data?.retrievalQualityTier ?? "NO_HITS",
        rescueUsed: Boolean(data?.rescueUsed),
        rescueRatio: toNullableNumber(data?.rescueRatio),
        primaryQuerySuccessRate: toNullableNumber(data?.primaryQuerySuccessRate),
        embeddingsEnabled: Boolean(data?.embeddingsEnabled),
        vectorSearchEnabled: Boolean(data?.vectorSearchEnabled),
        embeddingProvider: data?.embeddingProvider ?? null,
        embeddingModel: data?.embeddingModel ?? null,
        embeddingDimensions: toNullableNumber(data?.embeddingDimensions),
        lexicalHits: Math.max(0, Number(data?.lexicalHits ?? 0) || 0),
        vectorHits: Math.max(0, Number(data?.vectorHits ?? 0) || 0),
        hybridHits: Math.max(0, Number(data?.hybridHits ?? 0) || 0),
        rerankedHits: Math.max(0, Number(data?.rerankedHits ?? 0) || 0),
        answerGenerationRounds: Math.max(1, Number(data?.answerGenerationRounds ?? 1) || 1),
        answerRepairFacetKeys: Array.isArray(data?.answerRepairFacetKeys) ? data.answerRepairFacetKeys.map(String) : [],
        answerRepairImprovedCoverage: Boolean(data?.answerRepairImprovedCoverage),
        retrievalExecuted: typeof data?.retrievalExecuted === "boolean"
            ? data.retrievalExecuted
            : Boolean(data?.retrievalProvider || data?.retrievalPath || (Array.isArray(data?.chunks) && data.chunks.length)),
        chatMode: data?.mode,
        sourcePlan: data?.sourcePlan,
        workspaceSnapshot: data?.workspaceSnapshot,
        followUpResolution: data?.followUpResolution,
        structuredMemory: data?.structuredMemory,
        originalQuestion: data?.originalQuestion ?? data?.followUpResolution?.originalQuestion ?? null,
        standaloneQuestion: data?.standaloneQuestion ?? data?.followUpResolution?.standaloneQuestion ?? null,
        fallbackReason: data?.fallbackReason ?? null,
        embeddingError: data?.embeddingError ?? null,
        vespaHitsBeforeScope: toNullableNumber(data?.vespaHitsBeforeScope),
        vespaScopedHits: toNullableNumber(data?.vespaScopedHits),
        vespaSelfHealAttempted: Boolean(data?.vespaSelfHealAttempted),
        vespaSelfHealFed: toNullableNumber(data?.vespaSelfHealFed),
        vespaSelfHealFailed: toNullableNumber(data?.vespaSelfHealFailed),
        vespaSelfHealEmbeddingFailed: toNullableNumber(
            data?.vespaSelfHealEmbeddingFailed,
        ),
        vespaSelfHealError: data?.vespaSelfHealError ?? null,
        chatConfidence:
            typeof data?.confidence === "number" ? data.confidence : null,
        chatIntent: typeof data?.intent === "string" ? data.intent : null,
        chatLimitations: Array.isArray(data?.limitations)
            ? data.limitations
                  .map((item: any) => String(item))
                  .filter(Boolean)
            : [],
        chatSuggestedActions: Array.isArray(data?.suggestedActions)
            ? data.suggestedActions.filter(Boolean)
            : [],
        typedEvidence: Array.isArray(data?.typedEvidence) ? data.typedEvidence : [],
        claims: Array.isArray(data?.claims) ? data.claims : [],
        claimValidation: data?.claimValidation,
        answerType: data?.answerType ?? data?.answerSynthesis?.renderedAnswerType ?? null,
        answerSynthesis: data?.answerSynthesis,
        answerPolicyTrace: data?.answerPolicyTrace,
        qualityPolicyTrace: data?.qualityPolicyTrace,
        questionUnderstanding: data?.questionUnderstanding,
        coverageReport: data?.coverageReport,
        structuredRetrieval: data?.structuredRetrieval,
        sources: normalizeMepaSidebarSources(sources),
    };
};

const buildPersistedAssistantData = (row: MepaChatMessage) => {
    const retrievalMeta = row?.retrievalMeta ?? {};
    return {
        answer: row?.content ?? "",
        citations: Array.isArray(row?.evidenceRefs) ? row.evidenceRefs : [],
        evidenceRefs: Array.isArray(row?.evidenceRefs) ? row.evidenceRefs : [],
        typedEvidence: Array.isArray(row?.typedEvidence) ? row.typedEvidence : [],
        claims: Array.isArray(row?.claims) ? row.claims : [],
        claimValidation: row?.claimValidation ?? retrievalMeta?.claimValidation,
        answerType: row?.answerType ?? retrievalMeta?.answerType ?? null,
        answerSynthesis: row?.answerSynthesis ?? retrievalMeta?.answerSynthesis,
        answerPolicyTrace: row?.answerPolicyTrace ?? retrievalMeta?.answerPolicyTrace,
        qualityPolicyTrace: row?.qualityPolicyTrace ?? retrievalMeta?.qualityPolicyTrace,
        questionUnderstanding: row?.questionUnderstanding ?? retrievalMeta?.questionUnderstanding,
        coverageReport: row?.coverageReport ?? retrievalMeta?.coverageReport,
        structuredRetrieval: row?.structuredRetrieval ?? retrievalMeta?.structuredRetrieval,
        suggestedActions: Array.isArray(row?.suggestedActions)
            ? row.suggestedActions
            : [],
        limitations: Array.isArray(retrievalMeta?.limitations)
            ? retrievalMeta.limitations
            : [],
        retrievalProvider:
            row?.retrievalProvider ?? retrievalMeta?.retrievalProvider,
        fallbackUsed: retrievalMeta?.fallbackUsed,
        elapsedMs: retrievalMeta?.elapsedMs,
        retrievalMode: retrievalMeta?.retrievalMode,
        vespaQueryStrategy: retrievalMeta?.vespaQueryStrategy,
        documentProvider: retrievalMeta?.documentProvider,
        retrievalPath: retrievalMeta?.retrievalPath,
        retrievalQualityTier: retrievalMeta?.retrievalQualityTier,
        rescueUsed: retrievalMeta?.rescueUsed,
        rescueRatio: retrievalMeta?.rescueRatio,
        primaryQuerySuccessRate: retrievalMeta?.primaryQuerySuccessRate,
        embeddingsEnabled: retrievalMeta?.embeddingsEnabled,
        vectorSearchEnabled: retrievalMeta?.vectorSearchEnabled,
        embeddingProvider: retrievalMeta?.embeddingProvider,
        embeddingModel: retrievalMeta?.embeddingModel,
        embeddingDimensions: retrievalMeta?.embeddingDimensions,
        lexicalHits: retrievalMeta?.lexicalHits,
        vectorHits: retrievalMeta?.vectorHits,
        hybridHits: retrievalMeta?.hybridHits,
        rerankedHits: retrievalMeta?.rerankedHits,
        answerGenerationRounds: retrievalMeta?.answerGenerationRounds,
        answerRepairFacetKeys: retrievalMeta?.answerRepairFacetKeys,
        answerRepairImprovedCoverage: retrievalMeta?.answerRepairImprovedCoverage,
        retrievalExecuted: retrievalMeta?.retrievalExecuted,
        mode: retrievalMeta?.mode,
        sourcePlan: retrievalMeta?.sourcePlan,
        workspaceSnapshot: retrievalMeta?.workspaceSnapshot,
        followUpResolution: retrievalMeta?.followUpResolution ?? row?.conversationMeta?.followUpResolution,
        structuredMemory: retrievalMeta?.structuredMemory,
        originalQuestion: retrievalMeta?.originalQuestion ?? row?.conversationMeta?.originalQuestion,
        standaloneQuestion: retrievalMeta?.standaloneQuestion ?? row?.conversationMeta?.standaloneQuestion,
        fallbackReason: retrievalMeta?.fallbackReason,
        embeddingError: retrievalMeta?.embeddingError,
        vespaHitsBeforeScope: retrievalMeta?.vespaHitsBeforeScope,
        vespaScopedHits: retrievalMeta?.vespaScopedHits,
        vespaSelfHealAttempted: retrievalMeta?.vespaSelfHealAttempted,
        vespaSelfHealFed: retrievalMeta?.vespaSelfHealFed,
        vespaSelfHealFailed: retrievalMeta?.vespaSelfHealFailed,
        vespaSelfHealEmbeddingFailed:
            retrievalMeta?.vespaSelfHealEmbeddingFailed,
        vespaSelfHealError: retrievalMeta?.vespaSelfHealError,
        intent: retrievalMeta?.intent,
        confidence: retrievalMeta?.confidence,
        message: row,
    };
};

export const buildMepaSidebarStateFromRow = (row: MepaChatMessage) => {
    return buildMepaSidebarState(buildPersistedAssistantData(row));
};

export const getLatestAssistantMepaSidebarState = (
    rows: MepaChatMessage[],
): MepaEmbeddedAiSidebarState | null => {
    const assistantRow = [...sortMepaRowsByCreatedAt(rows)]
        .reverse()
        .find((row) => row?.role === "assistant");
    return assistantRow ? buildMepaSidebarStateFromRow(assistantRow) : null;
};

const buildAssistantConversationMessage = (
    id: string,
    createdAt: number,
    data: any,
): Message => {
    return {
        _id: id,
        type: "ai",
        version: `MEPA-RAG - ${data?.retrievalProvider ?? "provider n.d."}`,
        title: data?.intent
            ? String(data.intent).replace(/_/g, " ")
            : "Talk with documents",
        content: buildMepaAiRawContent(data),
        blocks: formatMepaAiBlocks(data),
        createdAt,
    };
};

export const buildMepaConversationFromRows = (
    threadId: string,
    tenderTitle: string | undefined,
    rows: MepaChatMessage[],
): Conversation => {
    const messages: Message[] = sortMepaRowsByCreatedAt(rows).map((row) => {
        const id = String(row?._id ?? uuidv4());
        const createdAt = toTimestamp(row?.createdAt);

        if (row?.role !== "assistant") {
            return {
                _id: id,
                type: "user",
                content: String(row?.content ?? ""),
                createdAt,
            };
        }

        return buildAssistantConversationMessage(
            id,
            createdAt,
            buildPersistedAssistantData(row),
        );
    });

    return {
        id: threadId || uuidv4(),
        title: tenderTitle
            ? `MEPA - ${compactMepaText(tenderTitle, 34)}`
            : "MEPA - Talk with documents",
        messages,
        createdAt: messages[0]?.createdAt ?? Date.now(),
    };
};

export const buildMepaConversationFromTimeline = (
    threadId: string,
    tenderTitle: string | undefined,
    timeline: MepaEmbeddedAiSessionMessage[],
): Conversation => {
    const messages: Message[] = [...timeline]
        .sort((a, b) => a.createdAt - b.createdAt)
        .map((entry) => {
            if (entry.role === "user") {
                return {
                    _id: entry.id,
                    type: "user",
                    content: entry.content,
                    createdAt: entry.createdAt,
                };
            }

            if (entry.state === "error") {
                return {
                    _id: entry.id,
                    type: "ai",
                    content: entry.content,
                    createdAt: entry.createdAt,
                    isError: true,
                };
            }

            if (entry.responseData) {
                return buildAssistantConversationMessage(
                    entry.id,
                    entry.createdAt,
                    entry.responseData,
                );
            }

            if (entry.row?.role === "assistant") {
                return buildAssistantConversationMessage(
                    entry.id,
                    entry.createdAt,
                    buildPersistedAssistantData(entry.row),
                );
            }

            return {
                _id: entry.id,
                type: "ai",
                content: entry.content,
                createdAt: entry.createdAt,
            };
        });

    return {
        id: threadId,
        title: tenderTitle
            ? `MEPA - ${compactMepaText(tenderTitle, 34)}`
            : "MEPA - Talk with documents",
        messages,
        createdAt: messages[0]?.createdAt ?? Date.now(),
    };
};

export const buildSessionMessageFromRow = (
    row: MepaChatMessage,
): MepaEmbeddedAiSessionMessage => ({
    id: String(row?._id ?? uuidv4()),
    turnId: row?.turnId ?? null,
    clientTurnId: row?.clientTurnId ?? null,
    role: row?.role ?? "assistant",
    content: String(row?.content ?? ""),
    createdAt: toTimestamp(row?.createdAt),
    state: "persisted",
    row,
});

export const buildSessionAssistantMessageFromResponse = (
    data: MepaTenderChatResponseData,
): MepaEmbeddedAiSessionMessage => ({
    id: String(data?.message?._id ?? uuidv4()),
    turnId: data?.message?.turnId ?? null,
    clientTurnId: data?.message?.clientTurnId ?? null,
    role: "assistant",
    content: String(data?.answer ?? data?.message?.content ?? ""),
    createdAt: toTimestamp(data?.message?.createdAt),
    state: "persisted",
    row: data?.message,
    responseData: data,
});
