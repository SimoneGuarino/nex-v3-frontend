import {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FDSharePanel, type ShareResult } from "@nex/fd-ui";
import { directoryScopeKey } from "utils/auth/directoryScope";
import { enqueueSnackbar } from "components/MessageBox";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { SearchUsersAPI } from "examples/Navbars/components/chat/fetchData/search";
import { Tooltip } from "react-tooltip";
import { useAuthz } from "authz/useAuthz";
import { CAPS, resolveMepaDeveloperAccess, resolveMepaObservabilityAccess } from "authz/caps";
import { PageNotFound } from "layouts/404";
import { AIContext } from "context/AIContext";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { useUserContext } from "context/UserContext";
import { getChatSocket } from "@nex/realtime-core";
import { EvidenceViewer } from "../components/evidence/EvidenceViewer";
import { EmptyState } from "../components/shared/EmptyState";
import type { MepaWorkspaceArtifactName, WorkspaceTab } from "../domain/workspace.types";
import { MepaPageHeader } from "../features/shell";
import { TenderTeamHeader } from "../features/collaboration/TenderTeamPanel";
import type { MepaQuotationStatusCard } from "../features/shell/MepaPageHeader";
import { MepaQuotationBridgeDialog } from "../features/quotation/MepaQuotationBridgeDialog";
import {
    calculateLinkedQuotationProgress,
    clampQuotationProgress,
    createEmptyLinkedQuotationSyncState,
    getLinkedQuotationStatusPresentation,
    loadLinkedQuotationCart,
    loadLinkedQuotationDetails,
    type LinkedQuotationSyncState,
} from "../features/quotation/quotationBridgeStatus";
import { WorkspaceScreen, renderWorkspaceTab } from "../features/workspace";
import { updateMepaTenderMetadata, validateMepaAiOutput, type MepaTenderMetadataInput } from "../fetchData/mepaAi";
import { TenderMetadataEditDialog } from "../features/shell/TenderMetadataEditDialog";
import { useMepaQuotationBridgeController } from "../hooks/useMepaQuotationBridgeController";
import { useMepaDocumentsController } from "../hooks/useMepaDocumentsController";
import { useMepaDossierController } from "../hooks/useMepaDossierController";
import { useMepaEvidenceController } from "../hooks/useMepaEvidenceController";
import { observabilityRefreshKey, shouldReadDeepDiveWarnings } from "../features/observability/observabilityRefreshPolicy";
import { useMepaObservabilityController } from "../hooks/useMepaObservabilityController";
import { useMepaProductsController } from "../hooks/useMepaProductsController";
import { MepaEmbeddedAiSessionProvider } from "../hooks/useMepaEmbeddedAiSession";
import { useMepaWorkspaceController } from "../hooks/useMepaWorkspaceController";
import { useMepaVisibleWindowResume } from "../hooks/useMepaVisibleWindowResume";
import { readActions, readCriticalities, readSummary } from "../utils/dossier";
import { resolveProductsValidated } from "../utils/tender";
import { resolveMepaWorkspaceInteractionLock } from "../utils/workspaceInteractionLock";
// Questo selettore legge tutte le righe caricate e viene usato esclusivamente per la label della gara.
import { areAllProductReviewItemsComplete } from "../features/products/products.selectors";

import { useMepaDecisionController } from "../hooks/useMepaDecisionController";
import { useMepaAdminDossierController } from "../hooks/useMepaAdminDossierController";
import { useMepaSubmissionWorkspaceController } from "../hooks/useMepaSubmissionWorkspaceController";
import { useMepaTimelineController } from "../hooks/useMepaTimelineController";
import { MepaTenderListItem, TenderQuoteCreateOverrides } from "../types";


type DetailsLocationState = {
    initialTender: MepaTenderListItem | null;
};

function getBridgeCreateHint(params: {
    linkedQuotationLabel?: string | null;
    canCreateQuotation?: boolean;
    blockingReasons?: string[];
    warnings?: string[];
}) {
    if (params.linkedQuotationLabel) {
        return `Apri la quotazione ${params.linkedQuotationLabel} già collegata a questa gara.`;
    }
    if (params.canCreateQuotation === false && params.blockingReasons?.length) {
        return params.blockingReasons[0];
    }
    if (params.warnings?.length) {
        return params.warnings[0];
    }
    return null;
}

/**
 * Restituisce un identificativo leggibile della quotazione collegata.
 *
 * Diamo priorita' al progressivo business; se manca, ripieghiamo sull'id
 * tecnico cosi il buyer ha comunque un riferimento utile a schermo.
 */
function formatLinkedQuotationLabel(params: {
    progNum?: number | null;
    quotationId?: string | null;
}) {
    const progNum = Number(params.progNum ?? 0);
    if (Number.isInteger(progNum) && progNum > 0) {
        return String(progNum);
    }

    const quotationId = String(params.quotationId ?? "").trim();
    return quotationId || null;
}

function escapeShareHtml(value: string) {
    return value.replace(/[&<>"']/g, (char) => {
        switch (char) {
            case "&":
                return "&amp;";
            case "<":
                return "&lt;";
            case ">":
                return "&gt;";
            case '"':
                return "&quot;";
            case "'":
                return "&#039;";
            default:
                return char;
        }
    });
}

function richTextHtmlToPlainText(value: string) {
    const normalized = value
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>\s*<p>/gi, "\n\n")
        .replace(/<\/div>\s*<div>/gi, "\n")
        .replace(/<li>/gi, "- ")
        .replace(/<\/li>/gi, "\n")
        .replace(/<\/(p|div|h1|h2|blockquote|pre|ul|ol)>/gi, "\n");

    const parsed = new DOMParser().parseFromString(normalized, "text/html");
    return (parsed.body.textContent ?? "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

/**
 * MEPA tender details route.
 *
 * The page is driven exclusively by `:id`: it bootstraps the selected
 * workspace, keeps tab state local to the details route and renders 404 when
 * the requested tender cannot produce an operational workspace.
 */
export function MepaTenderDetailsPage() {
    const [userContext] = useUserContext();
    const { hasCap, isReady } = useAuthz();
    const isDev = resolveMepaDeveloperAccess({
        isReady,
        hasCap,
        runtimeMode: import.meta.env.MODE,
    });
    const canViewObservability = resolveMepaObservabilityAccess({ isReady, hasCap });
    const navigate = useNavigate();
    const { id } = useParams();
    const location = useLocation();
    const routeTenderId = String(id ?? "");
    const detailsLocationState = (location.state ?? null) as | DetailsLocationState;

    const [shareOpen, setShareOpen] = useState(false);
    const actorUserId = String(userContext?.details?._id ?? "").trim().toLowerCase();
    // Object-level edit access: actual team assignment takes precedence over creator.
    // PEX editAll is the only cross-tender override; create is NOT an edit grant.
    const canEditTenderMetadata = (tender: MepaTenderListItem | null | undefined): boolean => {
        if (!tender || !isReady) return false;
        if (hasCap(CAPS.MEPA_TENDERS_EDIT_ALL)) return true;
        if (!/^[a-f0-9]{24}$/.test(actorUserId)) return false;
        const hasCanonicalAssignment = tender.responsibleUserId !== undefined
            || tender.participantUserIds !== undefined || tender.assignmentRevision !== undefined;
        if (!hasCanonicalAssignment) {
            return String(tender.createdBy ?? "").toLowerCase() === actorUserId;
        }
        return String(tender.responsibleUserId ?? "").toLowerCase() === actorUserId
            || (Array.isArray(tender.participantUserIds)
                && tender.participantUserIds.some((id) => String(id).toLowerCase() === actorUserId));
    };
    const [metadataEditOpen, setMetadataEditOpen] = useState(false);
    const [metadataSaving, setMetadataSaving] = useState(false);
    const [bridgeDialogOpen, setBridgeDialogOpen] = useState(false);
    const [bridgeDialogError, setBridgeDialogError] = useState<string | null>(null);
    const { createPrivateChat } = useGeneralDataContext();

    // Global AI shell integration.
    // The MEPA workspace can switch the shared AI layout between floating mode
    // and page-docked mode without duplicating AI state inside this route.
    const {
        open: globalAiOpen,
        setOpen: setGlobalAiOpen,
        setAiScope,
        setAiPresentationMode,
        setConversation,
    } = useContext(AIContext);
    // Shared abort channel passed to API helpers.
    // Keeping a single ref allows every controller to join the same cancellation
    // model without forcing this component to recreate callbacks on each render.
    const abortController = useRef<AbortController | null>(null);

    // Human-in-the-loop validation is a cross-tab operation.
    // This set prevents duplicate writes caused by double-clicks, touch retries or
    // repeated keyboard activation while the same validation request is in flight.
    const validationInFlightRef = useRef<Set<string>>(new Set());
    const lastArtifactInvalidationSequenceRef = useRef(0);
    const artifactRefreshEligibilityRef = useRef<Set<MepaWorkspaceArtifactName>>(new Set());

    // Shared loading token consumed by the current UI.
    // IMPORTANT: keep string tokens stable because several tabs compare specific
    // values such as "documents-upload", "product-batch" or "chat".
    const [loading, setLoading] = useState<string | null>(null);

    // Stato locale della quotazione reale collegata.
    // Serve solo al riepilogo compatto in testata, quindi resta separato dal
    // resto del workspace e si sincronizza in sola lettura.
    const [linkedQuotationSyncState, setLinkedQuotationSyncState] = useState<LinkedQuotationSyncState>(
        createEmptyLinkedQuotationSyncState,
    );
    const linkedQuotationSyncRequestIdRef = useRef(0);
    const linkedQuotationSyncAbortRef = useRef<{ details: AbortController; cart: AbortController } | null>(null);

    // Reserved extension point used by the workspace controller when switching
    // tender. Feature controllers already reset themselves from tenderId changes;
    // this no-op keeps the lifecycle contract explicit for future controllers.
    const resetFeatureState = useCallback(() => undefined, []);

    const {
        activeTab,
        setActiveTab,
        isWorkspaceLoading,
        selectedTender,
        workspaceSnapshot,
        tenderReadiness,
        tenderDocuments,
        setTenderDocuments,
        tenderDocumentsSummary,
        setTenderDocumentsSummary,
        newTenderOpen,
        setNewTenderOpen,
        selectedTenderIdRef,
        refreshWorkspaceData,
        workspaceArtifactInvalidation,
        workspaceRateLimitRetryAt,
    } = useMepaWorkspaceController({
        abortController,
        routeTenderId,
        initialTender: detailsLocationState?.initialTender ?? null,
        onResetFeatureState: resetFeatureState,
    });

    const handleSaveTenderMetadata = useCallback(async (input: MepaTenderMetadataInput) => {
        if (!selectedTender?._id) return;
        setMetadataSaving(true);
        try {
            await updateMepaTenderMetadata({ abortController, tenderId: selectedTender._id, input });
            await refreshWorkspaceData(selectedTender._id, { force: true, includeReadiness: true });
            setMetadataEditOpen(false);
            enqueueSnackbar?.("Informazioni gara aggiornate.", { variant: "success" } as any);
        } catch (error: any) {
            if (error?.status === 409) {
                await refreshWorkspaceData(selectedTender._id, { force: true, includeReadiness: true });
            }
            throw error;
        } finally {
            setMetadataSaving(false);
        }
    }, [abortController, refreshWorkspaceData, selectedTender?._id]);

    // One durable authority governs all mutable workspace surfaces while the
    // component DAG is running. Realtime execution snapshots automatically
    // remove the lock when the pipeline becomes terminal.
    const workspaceInteractionLock = useMemo(
        () => resolveMepaWorkspaceInteractionLock(workspaceSnapshot),
        [workspaceSnapshot],
    );

    // Derived read-models from the workspace snapshot.
    // They are memoized because the same dossier data feeds Overview, Dossier,
    // validation controls and readiness cards.
    const dossier = workspaceSnapshot?.dossier ?? null;
    const latestAgentRun = workspaceSnapshot?.latestAgentRun ?? null;
    const latestAnalysisJob = workspaceSnapshot?.latestAnalysisJob ?? null;
    const selectedCriticalities = useMemo(
        () => readCriticalities(dossier, latestAgentRun),
        [dossier, latestAgentRun]
    );
    const selectedActions = useMemo(
        () => readActions(dossier, latestAgentRun),
        [dossier, latestAgentRun]
    );
    const dossierSummary = useMemo(
        () => readSummary(dossier, latestAgentRun),
        [dossier, latestAgentRun]
    );


    const {
        loadDocuments: handleLoadDocuments,
        uploadWorkspaceDocuments: handleUploadWorkspaceDocuments,
        deleteWorkspaceDocument: handleDeleteWorkspaceDocument,
        discardDocumentChanges: handleDiscardDocumentChanges,
        confirmAndRebuildDocuments: handleConfirmAndRebuildDocuments,
    } = useMepaDocumentsController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        setTenderDocuments,
        setTenderDocumentsSummary,
        refreshWorkspaceData,
    });

    const {
        dossierReport,
        loadDossierReport: handleLoadDossierReport,
        resetDossierState: handleResetDossierState,
    } = useMepaDossierController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
    });

    const {
        timeline,
        timelineLoading,
        timelineError,
        timelineMutationLoading,
        timelineMutationError,
        loadTimeline: handleLoadTimeline,
        resetTimeline: handleResetTimeline,
        createManualEvent: handleCreateManualTimelineEvent,
        submitTemporalReviews: handleSubmitTemporalReviews,
        submitTemporalPlan: handleSubmitTemporalPlan,
        updateManualEvent: handleUpdateManualTimelineEvent,
        deleteManualEvent: handleDeleteManualTimelineEvent,
    } = useMepaTimelineController({
        abortController,
        tenderId: selectedTender?._id,
    });

    const { selectedEvidence, evidenceLoading, closeEvidence } = useMepaEvidenceController({
        abortController,
        selectedTenderIdRef,
    });

    const observabilityKey = canViewObservability
        ? observabilityRefreshKey(selectedTender?._id, workspaceSnapshot?.execution)
        : null;
    const includeDeepDiveWarnings = shouldReadDeepDiveWarnings(workspaceSnapshot?.execution);
    const {
        ragStats,
        vespaStatus,
        embeddingStatus,
        productRagControlPlane,
        analysisDiagnostics,
        enterpriseReadiness,
        observabilityReadCurrent,
        observabilityReadError,
        deepDiveDiagnostics,
        loadObservability: handleLoadObservability,
        syncTenderVespa: handleSyncTenderVespa,
        bootstrapProductRag: handleBootstrapProductRag,
        runNextProductIndexJobs: handleRunNextProductIndexJobs,
    } = useMepaObservabilityController({
        abortController,
        tenderId: selectedTender?._id,
        refreshKey: observabilityKey,
        enabled: canViewObservability,
        canMaintain: canViewObservability && isDev,
        includeDeepDiveWarnings,
        setLoading,
    });

    const {
        extractedItems,
        productQuery,
        setProductQuery,
        candidates,
        productSearchMeta,
        productBatchResult,
        productAgentsPipelineResult,
        searchCatalogCandidates,
        loadProducts: handleLoadProducts,
        matchProducts: handleMatchProducts,
        runProductMatchingBatch: runProductMatchingBatch,
        runProductAgentsPipeline: runProductAgentsPipeline,
        updateExtractedItem: updateExtractedItem,
        validateProductMatch: validateProductMatch,
        createManualExtractedItem: createManualExtractedItem,
        deleteExtractedItem: deleteExtractedItem,
    } = useMepaProductsController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        refreshWorkspaceData,
    });

    /**
     * Carica subito le righe complete necessarie alla label del dettaglio gara.
     *
     * In precedenza questo caricamento partiva soltanto aprendo la tab Prodotti:
     * fino a quel momento il dettaglio disponeva dei soli conteggi aggregati e
     * poteva quindi restare erroneamente su READY FOR REVIEW.
     */
    useEffect(() => {
        // Senza una gara selezionata non esiste alcun elenco prodotti da richiedere.
        if (!selectedTender?._id) return;
        // Il caricamento è soltanto read-only e non modifica il flusso di creazione quotazione.
        void handleLoadProducts();
    }, [
        // La callback cambia quando cambia la gara gestita dal controller prodotti.
        handleLoadProducts,
        // L'identificativo impedisce di riutilizzare le righe appartenenti alla gara precedente.
        selectedTender?._id,
    ]);

    /**
     * Il bridge quotazione ora governa solo preview/create della pratica e sync read-only.
     *
     * Le richieste descrittive restano nel modulo Quotazioni e non vengono più
     * caricate né mutate dal workspace MEPA.
     */
    const {
        handoffPreview,
        hasLoadedHandoffPreview,
        loadHandoffPreview,
        refreshBridgeState,
        createLinkedQuotation,
    } = useMepaQuotationBridgeController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        refreshWorkspaceData,
    });

    /** Aggiorna silenziosamente la preview dopo una modifica locale ai prodotti. */
    const refreshHandoffAfterProductMutation = useCallback(
        () => loadHandoffPreview({ silent: true }),
        [loadHandoffPreview],
    );

    /** Esegue il matching batch e riallinea subito CTA, conteggi e modale. */
    const handleRunProductMatchingBatch = useCallback(async () => {
        await runProductMatchingBatch();
        await refreshHandoffAfterProductMutation();
    }, [refreshHandoffAfterProductMutation, runProductMatchingBatch]);

    /** Esegue la pipeline AI e ricarica l'handoff prodotto dalla nuova elaborazione. */
    const handleRunProductAgentsPipeline = useCallback(async () => {
        await runProductAgentsPipeline();
        await refreshHandoffAfterProductMutation();
    }, [refreshHandoffAfterProductMutation, runProductAgentsPipeline]);

    /** Salva una riga e aggiorna l'handoff soltanto se il salvataggio è riuscito. */
    const handleUpdateExtractedItem = useCallback(async (
        itemId: string,
        patch: Record<string, unknown>,
        options?: { successMessage?: string },
    ) => {
        const updated = await updateExtractedItem(itemId, patch, options);
        if (updated !== false) await refreshHandoffAfterProductMutation();
        return updated;
    }, [refreshHandoffAfterProductMutation, updateExtractedItem]);

    /**
     * Salva la governance del match e aggiorna insieme workspace e preview,
     * così stato gara e tipo della riga restano coerenti nello stesso momento.
     */
    const handleValidateProductMatch = useCallback(async (params: Parameters<typeof validateProductMatch>[0]) => {
        const updated = await validateProductMatch(params);
        if (updated !== false) {
            await Promise.all([
                refreshWorkspaceData(selectedTender?._id, { force: true, includeReadiness: true }),
                refreshHandoffAfterProductMutation(),
            ]);
        }
        return updated;
    }, [refreshHandoffAfterProductMutation, refreshWorkspaceData, selectedTender?._id, validateProductMatch]);

    /** Crea una riga manuale e la rende immediatamente disponibile nell'handoff. */
    const handleCreateManualExtractedItem = useCallback(async (item: Record<string, unknown>) => {
        await createManualExtractedItem(item);
        await refreshHandoffAfterProductMutation();
    }, [createManualExtractedItem, refreshHandoffAfterProductMutation]);

    /** Elimina una riga e la rimuove immediatamente anche dalla preview della quotazione. */
    const handleDeleteExtractedItem = useCallback(async (itemId: string) => {
        await deleteExtractedItem(itemId);
        await refreshHandoffAfterProductMutation();
    }, [deleteExtractedItem, refreshHandoffAfterProductMutation]);

    const {
        decision: tenderDecision,
        loadDecision: handleLoadDecision,
        evaluateDecision: handleEvaluateDecision,
        updateChecklist: handleUpdateDecisionChecklist,
        submitDecision: handleSubmitDecision,
        resetDecision: handleResetDecision,
    } = useMepaDecisionController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        refreshWorkspaceData,
    });

    const {
        adminDossier,
        loadAdminDossier: handleLoadAdminDossier,
        generateAdminDossier: handleGenerateAdminDossier,
        createAdminDossierItem: handleCreateAdminDossierItem,
        updateAdminDossierItem: handleUpdateAdminDossierItem,
        deleteAdminDossierItem: handleDeleteAdminDossierItem,
        runAdminFinalCheck: handleRunAdminFinalCheck,
        exportAdminDossier: handleExportAdminDossier,
        resetAdminDossier: handleResetAdminDossier,
    } = useMepaAdminDossierController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        refreshWorkspaceData,
    });

    const {
        submissionWorkspace,
        loadSubmissionWorkspace: handleLoadSubmissionWorkspace,
        updateSubmissionWorkspaceItem: handleUpdateSubmissionWorkspaceItem,
        resetSubmissionWorkspace: handleResetSubmissionWorkspace,
    } = useMepaSubmissionWorkspaceController({
        abortController,
        tenderId: selectedTender?._id,
        setLoading,
        refreshWorkspaceData,
        onCanonicalWorkplanChanged: handleLoadAdminDossier,
    });

    useEffect(() => {
        artifactRefreshEligibilityRef.current.clear();
        lastArtifactInvalidationSequenceRef.current = 0;
    }, [selectedTender?._id]);

    useEffect(() => {
        const event = workspaceArtifactInvalidation;
        if (
            !event
            || event.sequence <= lastArtifactInvalidationSequenceRef.current
            || event.tenderId !== selectedTender?._id
        ) return;
        lastArtifactInvalidationSequenceRef.current = event.sequence;

        const wasObserved = (artifact: MepaWorkspaceArtifactName) => {
            if (artifact === "TIMELINE") return true;
            if (artifact === "ADMIN_DOSSIER") return activeTab === "adminDossier" || adminDossier !== null;
            if (artifact === "DOSSIER") return activeTab === "dossier" || dossierReport !== null;
            if (artifact === "GO_NO_GO") return tenderDecision !== null;
            return false;
        };

        for (const action of event.actions) {
            if (action.kind === "INVALIDATE") {
                if (wasObserved(action.artifact)) artifactRefreshEligibilityRef.current.add(action.artifact);
                if (action.artifact === "TIMELINE") handleResetTimeline();
                if (action.artifact === "ADMIN_DOSSIER") {
                    handleResetAdminDossier();
                    handleResetSubmissionWorkspace();
                }
                if (action.artifact === "DOSSIER") handleResetDossierState();
                if (action.artifact === "GO_NO_GO") {
                    handleResetDecision();
                    handleResetSubmissionWorkspace();
                }
                continue;
            }

            const shouldRefresh = wasObserved(action.artifact)
                || artifactRefreshEligibilityRef.current.has(action.artifact);
            artifactRefreshEligibilityRef.current.delete(action.artifact);
            if (!shouldRefresh) continue;

            if (action.artifact === "TIMELINE") void handleLoadTimeline({ force: true });
            if (action.artifact === "ADMIN_DOSSIER") {
                void handleLoadAdminDossier();
            }
            if (action.artifact === "DOSSIER") void handleLoadDossierReport();
        }
    }, [
        activeTab,
        adminDossier,
        dossierReport,
        handleLoadAdminDossier,
        handleLoadSubmissionWorkspace,
        handleLoadDecision,
        handleLoadDossierReport,
        handleLoadTimeline,
        handleResetAdminDossier,
        handleResetSubmissionWorkspace,
        handleResetDecision,
        handleResetDossierState,
        handleResetTimeline,
        refreshWorkspaceData,
        selectedTender?._id,
        submissionWorkspace,
        tenderDecision,
        workspaceArtifactInvalidation,
    ]);

    // Lightweight preview for the Overview. The Products tab owns the full list,
    // while the dashboard only needs a bounded subset to avoid layout and render
    // pressure on first paint.
    const previewItems = (
        workspaceSnapshot?.extractedItemsPreview ?? extractedItems
    ).slice(0, 12);
    const quotationBridge = useMemo(
        () => {
            // Finché l'anteprima dedicata non ha risposto, usiamo temporaneamente
            // il riepilogo leggero del dettaglio gara per il primo caricamento.
            if (!hasLoadedHandoffPreview) {
                return workspaceSnapshot?.quotationBridge ?? tenderReadiness?.quotationHandoff ?? null;
            }

            // Dopo il primo caricamento usiamo soltanto l'handoff ufficiale: è questo
            // che ci permette di togliere subito label e CTA stale dopo una delete
            // eseguita nel modulo Quotazioni.
            return handoffPreview;
        },
        [handoffPreview, hasLoadedHandoffPreview, tenderReadiness?.quotationHandoff, workspaceSnapshot?.quotationBridge],
    );
    const linkedQuotation = quotationBridge?.existingLinkedQuotation ?? null;
    const linkedQuotationId = useMemo(
        () => {
            // Prima che arrivi l'anteprima ufficiale manteniamo il collegamento storico
            // tecnico per non far "sparire" la CTA al primo paint.
            if (hasLoadedHandoffPreview) {
                return String(
                    linkedQuotation?.quotationId ?? "",
                ).trim() || null;
            }

            // Dopo la sync del bridge usiamo solo il collegamento ufficiale.
            return String(
                linkedQuotation?.quotationId ??
                selectedTender?.quotationId ??
                "",
            ).trim() || null;
        }, [
        hasLoadedHandoffPreview,
        linkedQuotation?.quotationId,
        selectedTender?.quotationId,
    ]);
    const linkedQuotationLabel = useMemo(() => {
        if (!linkedQuotationId) return null;

        return formatLinkedQuotationLabel({
            progNum: linkedQuotation?.quotationProgNum ?? null,
            quotationId: linkedQuotationId,
        });
    }, [
        linkedQuotation?.quotationProgNum,
        linkedQuotationId,
    ]);
    /**
     * Il bridge controlla se la pratica è tecnicamente creabile, mentre il
     * riepilogo prodotti controlla se l'utente ha finito la revisione. La CTA
     * si abilita soltanto quando entrambe le risposte sono positive.
     */
    const productsReviewComplete = useMemo(
        () => resolveProductsValidated({
            statusSummary: workspaceSnapshot?.statusSummary,
        }) === true,
        [workspaceSnapshot?.statusSummary],
    );
    /**
     * Questa condizione governa soltanto la label READY FOR QUOTATION.
     *
     * Il riepilogo backend può diventare temporaneamente 1/1 dopo la prima validazione;
     * l'elenco completo della tab Prodotti permette invece di controllare tutte le righe
     * quotabili, escludendo le sole specifiche tecniche collegate.
     */
    const productsReviewCompleteForLabel = useMemo(
        // Quando le righe sono presenti, il selettore richiede che siano tutte VALIDATED oppure CORRECTED.
        () => extractedItems.length > 0
            ? areAllProductReviewItemsComplete(extractedItems)
            // Prima del caricamento manteniamo la label già verificata sulle righe reali nella pagina riepilogativa.
            : detailsLocationState?.initialTender?.status === "READY_FOR_QUOTATION",
        // La label viene ricalcolata quando arrivano le righe o cambia la gara ricevuta dalla lista.
        [detailsLocationState?.initialTender?.status, extractedItems],
    );
    // Il controllo storico resta invariato perché continua a governare esclusivamente la creazione quotazione.
    const canCreateQuotation =
        quotationBridge?.canCreateQuotation === true && productsReviewComplete;
    const quotationActionLabel = linkedQuotationId ? `Vai alla quotazione ${linkedQuotationLabel}` : "Crea quotazione da gara";
    const quotationActionDisabled = !linkedQuotationId && !canCreateQuotation;
    const quotationActionHint = !linkedQuotationId && !productsReviewComplete
        ? "Completa la correzione o la validazione di tutte le righe prima di creare la quotazione."
        : getBridgeCreateHint({
            linkedQuotationLabel,
            canCreateQuotation,
            blockingReasons: quotationBridge?.blockingReasons,
            warnings: quotationBridge?.warnings,
        });

    /**
     * Il workspace e l'handoff vengono caricati da endpoint diversi. Dopo il
     * caricamento dell'handoff usiamo il suo collegamento ufficiale per la label:
     * così una cancellazione non resta bloccata sul vecchio QUOTATION_CREATED.
     */
    const selectedTenderForDisplay = useMemo(() => {
        if (!selectedTender || !hasLoadedHandoffPreview) return selectedTender;

        const currentStatus = String(selectedTender.status ?? "").toUpperCase();
        const belongsToQuotationFlow = [
            "READY_FOR_REVIEW",
            "READY_FOR_QUOTATION",
            "QUOTATION_CREATED",
        ].includes(currentStatus);

        // Gli stati di analisi/documenti appartengono a una fase precedente e
        // non devono essere modificati dalla presenza o assenza della quotazione.
        if (!belongsToQuotationFlow) return selectedTender;

        const status: MepaTenderListItem["status"] = linkedQuotationId
            ? "QUOTATION_CREATED"
            // In assenza di quotazione, soltanto l'insieme completo delle righe può attivare la label READY.
            : productsReviewCompleteForLabel
                ? "READY_FOR_QUOTATION"
                : "READY_FOR_REVIEW";

        return {
            ...selectedTender,
            status,
            // `undefined` elimina anche un quotationId legacy rimasto nel
            // workspace quando l'handoff ufficiale conferma la cancellazione.
            quotationId: linkedQuotationId ?? undefined,
        };
    }, [
        hasLoadedHandoffPreview,
        linkedQuotationId,
        // La dipendenza riguarda soltanto lo stato visualizzato e non modifica il flusso di creazione.
        productsReviewCompleteForLabel,
        selectedTender,
    ]);

    const quotationStatusCard = useMemo<MepaQuotationStatusCard>(() => {
        // Il riepilogo deve sempre essere visibile: quando la quotazione non esiste ancora,
        // l'handoff spiega se la gara è pronta oppure quali righe devono essere completate.
        if (!linkedQuotationId) {
            const statusPresentation = getLinkedQuotationStatusPresentation(
                canCreateQuotation ? "Da creare" : "Non disponibile",
            );
            return {
                statusPresentation,
                progressPercentage: 0,
                helperText: quotationActionHint ?? "Nessuna quotazione collegata a questa gara.",
                syncing: loading === "quotation-handoff-preview",
            };
        }

        const liveQuotation = linkedQuotationSyncState.quotation;
        const liveStatus = String(liveQuotation?.stato ?? linkedQuotation?.status ?? "CREATA").trim() || "CREATA";
        const progress = calculateLinkedQuotationProgress({
            cart: linkedQuotationSyncState.cart,
            quotationStatus: liveStatus,
        });

        return {
            statusPresentation: getLinkedQuotationStatusPresentation(liveStatus),
            progressPercentage: clampQuotationProgress(progress.percentage),
            quotationLabel: formatLinkedQuotationLabel({
                progNum: liveQuotation?.prog_num ?? linkedQuotation?.quotationProgNum ?? null,
                quotationId: linkedQuotationId,
            }),
            helperText:
                linkedQuotationSyncState.error ??
                (progress.totalRows > 0
                    ? `${progress.completedRows}/${progress.totalRows} righe completate nella pratica collegata.`
                    : "La pratica è collegata: apro i dettagli reali da Quotazioni appena disponibili."),
            syncing: linkedQuotationSyncState.loading,
        };
    }, [
        canCreateQuotation,
        linkedQuotation?.quotationProgNum,
        linkedQuotation?.status,
        linkedQuotationId,
        linkedQuotationSyncState.cart,
        linkedQuotationSyncState.error,
        linkedQuotationSyncState.loading,
        linkedQuotationSyncState.quotation,
        loading,
        quotationActionHint,
    ]);

    /**
     * Rilegge testata e carrello della quotazione reale collegata.
     *
     * Il riepilogo alto deve seguire lo stato reale del modulo Quotazioni:
     * per questo facciamo sync diretta della pratica e non ci fermiamo al solo
     * snapshot bridge della gara MEPA.
     */
    const loadLinkedQuotationSummary = useCallback(async (options?: { silent?: boolean }) => {
        const currentQuotationId = String(linkedQuotationId ?? "").trim();

        if (!currentQuotationId) {
            linkedQuotationSyncAbortRef.current?.details.abort();
            linkedQuotationSyncAbortRef.current?.cart.abort();
            setLinkedQuotationSyncState(createEmptyLinkedQuotationSyncState());
            return;
        }

        linkedQuotationSyncAbortRef.current?.details.abort();
        linkedQuotationSyncAbortRef.current?.cart.abort();

        const detailsAbort = new AbortController();
        const cartAbort = new AbortController();
        linkedQuotationSyncAbortRef.current = { details: detailsAbort, cart: cartAbort };

        const requestId = linkedQuotationSyncRequestIdRef.current + 1;
        linkedQuotationSyncRequestIdRef.current = requestId;

        setLinkedQuotationSyncState((current) => ({
            ...current,
            loading: options?.silent ? !current.quotation : true,
            error: options?.silent ? current.error : null,
        }));

        try {
            const [quotation, cart] = await Promise.all([
                loadLinkedQuotationDetails(currentQuotationId, detailsAbort),
                loadLinkedQuotationCart(currentQuotationId, cartAbort),
            ]);

            if (linkedQuotationSyncRequestIdRef.current !== requestId) {
                return;
            }

            setLinkedQuotationSyncState({
                quotation,
                cart,
                loading: false,
                error: null,
                syncedAt: new Date().toISOString(),
            });
        } catch (error) {
            if (detailsAbort.signal.aborted || cartAbort.signal.aborted) {
                return;
            }

            if (linkedQuotationSyncRequestIdRef.current !== requestId) {
                return;
            }

            setLinkedQuotationSyncState((current) => ({
                ...current,
                loading: false,
                error: error instanceof Error ? error.message : "Non riesco a sincronizzare la quotazione collegata.",
            }));
        }
    }, [linkedQuotationId]);


    // ——————————————————————————————————————————————————————————
    // SHARE SYSTEM
    // ——————————————————————————————————————————————————————————
    const shareUrl = useMemo(() => {
        if (!selectedTender?._id) return "";
        return `${window.location.origin}/commerciale/gare_mepa_ai/${encodeURIComponent(selectedTender._id)}`;
    }, [selectedTender?._id]);

    const shareTenderAttachment = useMemo(() => {
        if (!selectedTender?._id || !shareUrl) return [];
        return [
            {
                kind: "resource" as const,
                fileType: "mepa_tender" as const,
                fileID: selectedTender._id,
                fileName: selectedTender.title,
                displayName: selectedTender.title,
                fileUrl: shareUrl,
            },
        ];
    }, [selectedTender?._id, selectedTender?.title, shareUrl]);

    /**
     * Fetch degli utenti per la condivisione della gara in chat. 
     * Viene utilizzata la funzione `SearchUsersAPI` per ottenere gli utenti corrispondenti alla query di ricerca. 
     * La funzione restituisce un oggetto contenente gli utenti trovati e un flag `hasMore` che indica se ci sono altri utenti da caricare.
     * @param q La query di ricerca per filtrare gli utenti.
     * @param _page Il numero di pagina per la paginazione (non utilizzato in questa implementazione).
     * @returns Un oggetto contenente gli utenti trovati e un flag `hasMore`.
     */
    const fetchUsers = useCallback(
        async (q: string, _page: number, controller?: AbortController) => {
            if (!userContext?.details || !userContext?.token) {
                return { users: [], hasMore: false };
            }

            const data = await SearchUsersAPI({
                userContext: { token: userContext.token, details: userContext.details },
                abortController: controller ?? abortController,
                sstr: q,
            });

            if (!Array.isArray(data)) {
                return { users: [], hasMore: false };
            }

            return {
                users: data
                    .map((user: any) => ({
                        _id: String(user?._id ?? ""),
                        nome: String(user?.nome ?? ""),
                        cognome: String(user?.cognome ?? ""),
                        username: String(user?.username ?? ""),
                        email: String(user?.email ?? user?.username ?? ""),
                        idBlock: user?.idBlock ?? null,
                        stato: user?.stato ?? { codice: "Offline" as const },
                        immagini: user?.immagini ?? {},
                        biografia: user?.biografia ?? "",
                    }))
                    .filter((user) => user._id),
                hasMore: false,
            };
        },
        [userContext],
    );

    /**
     * Condivisione della gara in chat con uno o più utenti. 
     * Viene creato un messaggio con allegato il link alla gara e viene inviato a ciascun utente selezionato.
     */
    const handleShareTender = useCallback(
        async ({ targets, message }: ShareResult) => {
            if (!selectedTender?._id || !userContext?.details?._id) return;
            if (!targets || targets.length === 0) return;

            const plainMessage = richTextHtmlToPlainText(message ?? "");

            for (const target of targets) {
                const { idBlock } = await createPrivateChat({
                    data: {
                        idBlock: target.idBlock,
                        userID: target._id,
                        nome: target.nome,
                        cognome: target.cognome,
                        disabilitato: false,
                        path: "privata",
                        message: {
                            user: {
                                _id: userContext.details._id,
                                nome: userContext.details.nome,
                                cognome: userContext.details.cognome,
                            },
                            msg: plainMessage,
                            attachments: shareTenderAttachment,
                            viewed: false,
                            date: new Date(),
                        },
                    },
                    settings: {
                        loadFromRemote: true,
                        createRemoteBlock: true,
                        avoidToFocus: true,
                    },
                    openAfter: false,
                });

                if (!idBlock) continue;

                await new Promise<void>((resolve) => {
                    getChatSocket().emit(
                        "privateMessage",
                        {
                            idBlock,
                            user: {
                                _id: userContext.details!._id,
                                nome: userContext.details!.nome,
                                cognome: userContext.details!.cognome,
                            },
                            msg: plainMessage,
                            attachments: shareTenderAttachment,
                            viewed: false,
                            date: new Date(),
                        },
                        () => resolve(),
                    );
                });
            }

            enqueueSnackbar?.(
                `Gara condivisa con ${targets.length} utente${targets.length > 1 ? "i" : ""} in chat.`,
                {
                    variant: "success",
                } as any,
            );
        },
        [createPrivateChat, selectedTender?._id, shareTenderAttachment, userContext],
    );

    useEffect(() => {
        if (!selectedTender && shareOpen) {
            setShareOpen(false);
        }
    }, [selectedTender, shareOpen]);


    // ——————————————————————————————————————————————————————————
    // LOGIC
    // ——————————————————————————————————————————————————————————
    useEffect(() => {
        if (selectedTender?._id) {
            void handleLoadTimeline();
        }
    }, [selectedTender?._id, handleLoadTimeline]);

    useEffect(() => {
        if (!selectedTender?._id || workspaceInteractionLock.locked) return;
        // La quotazione appartiene alla fase operativa successiva: durante la
        // pipeline evitiamo anche il fetch della preview, oltre a non mostrarla.
        void loadHandoffPreview();
    }, [loadHandoffPreview, selectedTender?._id, workspaceInteractionLock.locked]);

    useEffect(() => {
        // Il bridge Quotazioni non è una superficie utile mentre la pipeline è
        // attiva; rinviamo la sync per ridurre traffico e rumore visivo.
        if (!workspaceInteractionLock.locked) void loadLinkedQuotationSummary();

        return () => {
            linkedQuotationSyncAbortRef.current?.details.abort();
            linkedQuotationSyncAbortRef.current?.cart.abort();
        };
    }, [loadLinkedQuotationSummary, workspaceInteractionLock.locked]);

    const refreshQuotationBridgeOnResume = useCallback(() => {
        if (workspaceInteractionLock.locked) return;
        void loadHandoffPreview({ silent: true });
        void loadLinkedQuotationSummary({ silent: true });
    }, [loadHandoffPreview, loadLinkedQuotationSummary, workspaceInteractionLock.locked]);

    // Chrome commonly emits visibilitychange + focus for the same tab return.
    // Coalescing them prevents duplicate bridge requests while preserving the
    // immediate cross-module reconciliation users expect after Quotazioni.
    useMepaVisibleWindowResume(refreshQuotationBridgeOnResume, {
        enabled: Boolean(selectedTender?._id),
        debounceMs: 250,
    });

    useEffect(() => {
        if (selectedTender?._id) {
            setAiScope({
                kind: "MEPA_TENDER",
                tenderId: selectedTender._id,
                title: selectedTender.title,
                subtitle: [
                    selectedTender.ente,
                    selectedTender.cig ? `CIG ${selectedTender.cig}` : null,
                    selectedTender.rdo ? `RDO ${selectedTender.rdo}` : null,
                ]
                    .filter(Boolean)
                    .join(" | "),
            });

            if (activeTab === "overview" || activeTab === "chat") {
                setAiPresentationMode("PAGE_DOCKED");
                setGlobalAiOpen(true);
            } else {
                setAiPresentationMode("FLOATING");
                setGlobalAiOpen(false);
            }
            return;
        }

        setAiScope({ kind: "GENERAL" });
        setAiPresentationMode("FLOATING");
        setConversation(null);
        setGlobalAiOpen(false);
    }, [
        activeTab,
        selectedTender?._id,
        selectedTender?.title,
        selectedTender?.ente,
        selectedTender?.cig,
        selectedTender?.rdo,
        setAiScope,
        setAiPresentationMode,
        setConversation,
        setGlobalAiOpen,
    ]);

    useEffect(() => {
        return () => {
            setAiScope({ kind: "GENERAL" });
            setAiPresentationMode("FLOATING");
            setConversation(null);
            setGlobalAiOpen(false);
        };
    }, [setAiScope, setAiPresentationMode, setConversation, setGlobalAiOpen]);

    const handleValidateAiOutput = useCallback(
        async (params: any) => {
            if (!selectedTender?._id || !params?.targetType || !params?.targetId) {
                // La UI mantiene aperto il pannello quando mancano i dati necessari alla validazione.
                return false;
            }

            const validationKey = [
                selectedTender._id,
                params.targetType,
                params.targetId,
                params.sectionKey ?? "",
                params.fieldKey ?? "",
                params.decision ?? "",
            ].join(":");

            // Un doppio invio non viene considerato una nuova validazione riuscita.
            if (validationInFlightRef.current.has(validationKey)) return false;
            validationInFlightRef.current.add(validationKey);

            try {
                setLoading("validation");
                await validateMepaAiOutput({
                    abortController,
                    tenderId: selectedTender._id,
                    targetType: params.targetType,
                    targetId: params.targetId,
                    sectionKey: params.sectionKey ?? null,
                    fieldKey: params.fieldKey ?? null,
                    decision: params.decision,
                    correctedValue: params.correctedValue,
                    note: params.note ?? null,
                });

                enqueueSnackbar?.("Validazione AI salvata.", {
                    variant: "success",
                } as any);

                if (params.targetType === "EXTRACTED_ITEM") {
                    await handleLoadProducts();
                }

                if (
                    params.targetType === "DOSSIER" ||
                    params.targetType === "DOSSIER_SECTION" ||
                    params.targetType === "CRITICALITY" ||
                    params.targetType === "SUGGESTED_ACTION"
                ) {
                    await handleLoadDossierReport();
                }

                await refreshWorkspaceData(selectedTender._id, { force: true });
                if (params.targetType === "EXTRACTED_ITEM") {
                    // La validazione di una riga può cambiarne la classificazione PRODUCT/TEXT_REQUEST.
                    await refreshHandoffAfterProductMutation();
                }
                // L'esito positivo consente al dettaglio prodotto di chiudersi automaticamente.
                return true;
            } catch (error) {
                console.error(error);
                enqueueSnackbar?.("Non riesco a salvare la validazione AI.", {
                    variant: "error",
                } as any);
                // Il fallimento esplicito mantiene aperto il pannello per permettere un nuovo tentativo.
                return false;
            } finally {
                validationInFlightRef.current.delete(validationKey);
                setLoading(null);
            }
        },
        [
            abortController,
            handleLoadDossierReport,
            handleLoadProducts,
            refreshHandoffAfterProductMutation,
            refreshWorkspaceData,
            selectedTender?._id,
        ],
    );

    const renderActiveWorkspaceTab = useCallback(
        (
            tab: WorkspaceTab,
            workspaceProps: Record<string, any> & { isDev: boolean },
        ) => renderWorkspaceTab(tab, workspaceProps),
        [],
    );

    const closeBridgeDialog = useCallback(() => {
        if (loading === "quotation-handoff-create") return;
        setBridgeDialogError(null);
        setBridgeDialogOpen(false);
    }, [loading]);

    /**
     * Apre la quotazione già collegata oppure carica la preview mancante e apre la modale.
     * L'attesa evita che l'utente debba premere una seconda volta dopo il caricamento.
     */
    const handleOpenQuotationBridgeAction = useCallback(async () => {
        if (workspaceInteractionLock.locked) return;
        if (linkedQuotationId) {
            navigate(`/quotazioni/${linkedQuotationId}`);
            return;
        }

        if (!quotationBridge) {
            const preview = await loadHandoffPreview();
            if (preview) {
                setBridgeDialogError(null);
                setBridgeDialogOpen(true);
            }
            return;
        }
        setBridgeDialogError(null);
        setBridgeDialogOpen(true);
    }, [linkedQuotationId, loadHandoffPreview, navigate, quotationBridge, workspaceInteractionLock.locked]);

    /**
     * Conferma la creazione passando al backend sia l'handoff sia le correzioni MEPA.
     *
     * La modale raccoglie solo i dati modificabili dall'utente: il contenuto
     * tecnico della gara continua invece ad arrivare dalla preview governata.
     */
    const handleCreateBridgeQuotation = useCallback(async (overrides: TenderQuoteCreateOverrides) => {
        /**
         * Questa verifica ripete intenzionalmente il controllo della CTA.
         * Protegge il flusso anche se la modale era già aperta mentre una riga
         * è tornata da revisionare oppure il riepilogo si è aggiornato.
         */
        if (!productsReviewComplete) {
            enqueueSnackbar?.(
                "Completa la correzione o la validazione di tutte le righe prima di creare la quotazione.",
                { variant: "warning" } as any,
            );
            return;
        }

        /**
         * Una gara può avere una sola quotazione collegata alla volta. Se il
         * collegamento esiste la riapriamo; se viene eliminato, il link sparisce
         * e le righe già revisionate permettono nuovamente la creazione.
         */
        if (linkedQuotationId) {
            setBridgeDialogOpen(false);
            navigate(`/quotazioni/${linkedQuotationId}`);
            return;
        }

        setBridgeDialogError(null);
        const result = await createLinkedQuotation(overrides);

        if (result && "ok" in result && result.ok && result.result?.quotationId) {
            setBridgeDialogOpen(false);
            navigate(`/quotazioni/${result.result.quotationId}`);
            return;
        }

        if (result && "handoff" in result && result.handoff?.blockingReasons?.length) {
            setBridgeDialogError(result.handoff.blockingReasons[0]);
            return;
        }

        setBridgeDialogError("Non riesco a completare la creazione della quotazione.");
    }, [createLinkedQuotation, linkedQuotationId, navigate, productsReviewComplete]);


    // ——————————————————————————————————————————————————————————
    // AUTHZ GUARD
    // ——————————————————————————————————————————————————————————
    /**
     * Guard the observability route independently of developer access.
     */
    useEffect(() => {
        if (!canViewObservability && activeTab === "observability") {
            setActiveTab("overview");
        }
    }, [activeTab, canViewObservability, setActiveTab]);


    // Entry and terminal revision changes refresh read models independently of SSE progress.
    // The active key is stable across component ticks, avoiding a request storm.
    useEffect(() => {
        if (canViewObservability && activeTab === "observability" && observabilityKey) {
            void handleLoadObservability();
        }
    }, [activeTab, canViewObservability, observabilityKey, handleLoadObservability]);

    const handleRefreshWorkspaceSurface = useCallback(() => {
        void (async () => {
            // Il bridge ricarica gia il workspace: evitiamo una seconda fetch duplicata.
            await refreshBridgeState();
            // Le righe prodotto sono un read-model separato e vengono aggiornate solo
            // quando l'utente sta effettivamente lavorando nella tab Prodotti.
            if (activeTab === "products") await handleLoadProducts();
        })();
    }, [activeTab, handleLoadProducts, refreshBridgeState]);

    if (!routeTenderId) {
        return <PageNotFound />;
    }


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <DashboardLayout>
            <div className="min-h-screen px-3 py-4 text-slate-900 sm:px-4 sm:py-5 lg:px-6 lg:py-6 bg:transparent dark:text-white">
                <div className="mx-auto flex max-w-[1500px] flex-col gap-6">
                    {metadataEditOpen && selectedTender && (
                        <TenderMetadataEditDialog
                            tender={selectedTender}
                            saving={metadataSaving}
                            onClose={() => setMetadataEditOpen(false)}
                            onSave={handleSaveTenderMetadata}
                        />
                    )}
                    <MepaPageHeader
                        isDev={isDev}
                        pageMode="details"
                        selectedTender={selectedTenderForDisplay}
                        snapshot={workspaceSnapshot}
                        loading={loading}
                        onBackToList={() => {
                            navigate("/commerciale/gare_mepa_ai")
                        }}
                        onCreateTender={() => setNewTenderOpen(true)}
                        canCreateTender={hasCap(CAPS.MEPA_TENDERS_CREATE)}
                        onRefreshWorkspace={handleRefreshWorkspaceSurface}
                        onOpenQuotation={handleOpenQuotationBridgeAction}
                        onOpenShare={() => setShareOpen(true)}
                        onEditMetadata={canEditTenderMetadata(selectedTender) && !workspaceInteractionLock.locked ? () => setMetadataEditOpen(true) : undefined}
                        quotationActionLabel={quotationActionLabel}
                        quotationActionDisabled={workspaceInteractionLock.locked || quotationActionDisabled || loading === "quotation-handoff-create"}
                        quotationActionHint={quotationActionHint}
                        quotationStatusCard={workspaceInteractionLock.locked ? null : quotationStatusCard}
                        teamMembersSlot={selectedTender?._id
                            ? <TenderTeamHeader key={selectedTender._id} tenderId={selectedTender._id} />
                            : undefined}
                    />

                    {selectedTender && workspaceSnapshot ?
                        (
                            <MepaEmbeddedAiSessionProvider
                                key={selectedTender._id}
                                tenderId={selectedTender._id}
                                tenderTitle={selectedTender.title}
                            >
                                <WorkspaceScreen
                                    isDev={isDev}
                                    canViewObservability={canViewObservability}
                                    selectedTender={selectedTender}
                                    snapshot={workspaceSnapshot}
                                    workspaceInteractionLock={workspaceInteractionLock}
                                    timeline={timeline}
                                    timelineLoading={timelineLoading}
                                    timelineError={timelineError}
                                    timelineMutationLoading={timelineMutationLoading}
                                    timelineMutationError={timelineMutationError}
                                    canManageTimeline={!workspaceInteractionLock.locked}
                                    onSubmitTemporalReviews={async (input: Parameters<typeof handleSubmitTemporalReviews>[0]) => { const ok = await handleSubmitTemporalReviews(input); if (ok) handleRefreshWorkspaceSurface(); return ok; }}
                                    onSubmitTemporalPlan={handleSubmitTemporalPlan}
                                    onLoadTimeline={handleLoadTimeline}
                                    onCreateManualTimelineEvent={handleCreateManualTimelineEvent}
                                    onUpdateManualTimelineEvent={handleUpdateManualTimelineEvent}
                                    onDeleteManualTimelineEvent={handleDeleteManualTimelineEvent}
                                    readiness={tenderReadiness}
                                    adminDossier={adminDossier}
                                    onLoadAdminDossier={handleLoadAdminDossier}
                                    onGenerateAdminDossier={handleGenerateAdminDossier}
                                    canManageAdminChecklist={true}
                                    onCreateAdminDossierItem={handleCreateAdminDossierItem}
                                    onUpdateAdminDossierItem={handleUpdateAdminDossierItem}
                                    onDeleteAdminDossierItem={handleDeleteAdminDossierItem}
                                    onRunAdminFinalCheck={handleRunAdminFinalCheck}
                                    onExportAdminDossier={handleExportAdminDossier}
                                    activeTab={activeTab}
                                    setActiveTab={(tab: WorkspaceTab) => {
                                        if (tab === "observability" && !canViewObservability) return;
                                        setActiveTab(tab);
                                        if (tab === "timeline") void handleLoadTimeline();
                                        if (tab === "adminDossier") void handleLoadAdminDossier();
                                        if (tab === "documents") void handleLoadDocuments();
                                        if (tab === "dossier") void handleLoadDossierReport();
                                        if (tab === "products") void handleLoadProducts();
                                    }}
                                    dossier={dossier}
                                    dossierSummary={dossierSummary}
                                    dossierReport={dossierReport}
                                    onLoadDossierReport={handleLoadDossierReport}
                                    criticalities={selectedCriticalities}
                                    actions={selectedActions}
                                    latestAgentRun={latestAgentRun}
                                    latestAnalysisJob={latestAnalysisJob}
                                    tenderDocuments={tenderDocuments}
                                    tenderDocumentsSummary={tenderDocumentsSummary}
                                    onLoadDocuments={handleLoadDocuments}
                                    onUploadDocuments={handleUploadWorkspaceDocuments}
                                    onDeleteDocument={handleDeleteWorkspaceDocument}
                                    onDiscardDocumentChanges={handleDiscardDocumentChanges}
                                    onConfirmDocumentChanges={handleConfirmAndRebuildDocuments}
                                    extractedItems={activeTab === "products" ? extractedItems : previewItems}
                                    productsReadOnly={Boolean(linkedQuotationId)}
                                    ragStats={ragStats}
                                    vespaStatus={vespaStatus}
                                    embeddingStatus={embeddingStatus}
                                    loading={loading}
                                    onRefresh={handleRefreshWorkspaceSurface}
                                    onLoadProducts={handleLoadProducts}
                                    onLoadObservability={handleLoadObservability}
                                    onSyncTenderVespa={handleSyncTenderVespa}
                                    productRagControlPlane={productRagControlPlane}
                                    analysisDiagnostics={analysisDiagnostics}
                                    enterpriseReadiness={enterpriseReadiness}
                                    observabilityReadCurrent={observabilityReadCurrent}
                                    observabilityReadError={observabilityReadError}
                                    deepDiveDiagnostics={deepDiveDiagnostics}
                                    onBootstrapProductRag={handleBootstrapProductRag}
                                    onRunNextProductIndexJobs={handleRunNextProductIndexJobs}
                                    productQuery={productQuery}
                                    setProductQuery={setProductQuery}
                                    candidates={candidates}
                                    productSearchMeta={productSearchMeta}
                                    onMatchProducts={handleMatchProducts}
                                    searchCatalogCandidates={searchCatalogCandidates}
                                    onRunProductMatchingBatch={handleRunProductMatchingBatch}
                                    onRunProductAgentsPipeline={handleRunProductAgentsPipeline}
                                    productAgentsPipelineResult={productAgentsPipelineResult}
                                    productBatchResult={productBatchResult}
                                    onValidate={handleValidateAiOutput}
                                    onUpdateItem={handleUpdateExtractedItem}
                                    onCreateManualItem={handleCreateManualExtractedItem}
                                    onDeleteItem={handleDeleteExtractedItem}
                                    onValidateProductMatch={handleValidateProductMatch}
                                    handoffPreview={quotationBridge}
                                    renderActiveTab={renderActiveWorkspaceTab}
                                    globalAiOpen={globalAiOpen}
                                    onOpenGlobalAi={() => setGlobalAiOpen(true)}
                                />
                            </MepaEmbeddedAiSessionProvider>
                        ) : isWorkspaceLoading ? (
                            <section className="rounded-[28px] border border-white/70 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/80 md:p-6">
                                <div className="space-y-4">
                                    <div className="h-4 w-40 animate-pulse rounded-full bg-slate-200 dark:bg-neutral-800" />
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div className="h-28 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800" />
                                        <div className="h-28 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800" />
                                        <div className="h-28 animate-pulse rounded-3xl bg-slate-100 dark:bg-neutral-800" />
                                    </div>
                                </div>
                            </section>
                        ) : workspaceRateLimitRetryAt && workspaceRateLimitRetryAt > Date.now() ? (
                            <EmptyState text="Il servizio sta proteggendo temporaneamente il traffico. Il workspace verrà ricaricato automaticamente al termine del limite richieste; evita refresh ripetuti." />
                        ) : (
                            <EmptyState text="Il workspace della gara non è al momento disponibile. Riprova con un refresh o torna alla lista gare." />
                        )}
                </div>

                <EvidenceViewer
                    evidence={selectedEvidence}
                    loading={evidenceLoading}
                    onClose={closeEvidence}
                />
                <MepaQuotationBridgeDialog
                    open={bridgeDialogOpen}
                    handoffPreview={quotationBridge}
                    loading={loading === "quotation-handoff-create"}
                    error={bridgeDialogError}
                    onClose={closeBridgeDialog}
                    onSubmit={handleCreateBridgeQuotation}
                />
                {selectedTender ? (
                    <FDSharePanel
                        open={shareOpen && Boolean(directoryScopeKey(userContext))}
                        scopeKey={directoryScopeKey(userContext)}
                        args={{ API_USERS: import.meta.env.VITE_API_USERS }}
                        onClose={() => setShareOpen(false)}
                        docs={[]}
                        fetchUsers={fetchUsers}
                        onShare={handleShareTender}
                        title="Condividi gara in chat"
                        summaryText={`Link dettaglio gara MEPA: ${selectedTender.title}`}
                        // defaultMessageHtml={shareDefaultMessageHtml}
                        allowEmptyDocs
                    />
                ) : null}
                <Tooltip
                    id="general-mepa-ai-tooltip"
                    place="bottom"
                    className="z-50 max-w-[15vw] min-w-[150px] !rounded-md !text-xs text-center"
                />
            </div>
        </DashboardLayout>
    );
}

export default MepaTenderDetailsPage;
