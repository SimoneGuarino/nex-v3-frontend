import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    FiAlertTriangle,
    FiArrowUpLeft,
    FiFolder,
    FiMove,
    FiCheckCircle,
    FiFileText,
    FiInfo,
    FiRefreshCw,
    FiPlus,
    FiRotateCcw,
    FiTag,
    FiUploadCloud,
} from "react-icons/fi";
import { IoReload, IoSettingsOutline } from "react-icons/io5";
import { Panel } from "../../components/shared/Panel";
import { documentStatusBadgeClass } from "../../utils/status";
import { formatDate, formatFileSize } from "../../utils/formatters";
import type { MepaDocumentFolder, MepaDocumentPreview, MepaDocumentTag, MepaDocumentTagColor, MepaTenderDocument, MepaTenderDocumentsSummary } from "../../types";
import { FDButton } from "@nex/fd-ui";
import { WorkspaceProcessingLockNotice } from "../../components/shared/WorkspaceProcessingLockNotice";
import type { MepaWorkspaceInteractionLock } from "../../utils/workspaceInteractionLock";
import { TENDER_DOCUMENT_ACCEPT, splitValidTenderDocumentFiles } from "../../utils/tenderDocumentFiles";
import {
    isTenderCorpusWorkspaceDocument,
    isWorkspaceReferenceDocument,
    type MepaWorkspaceDocumentUploadSelection,
} from "../../utils/workspaceDocuments";
import { DocumentUploadClassificationDialog } from "./DocumentUploadClassificationDialog";
import { DocumentTagManagerDialog } from "./DocumentTagManagerDialog";
import { DocumentTagsDialog } from "./DocumentTagsDialog";
import { DocumentPreviewDialog } from "./DocumentPreviewDialog";
import { DocumentFolderDialog } from "./DocumentFolderDialog";
import { documentWorkspaceFolderId, WORKSPACE_FALLBACK_FOLDER_ID } from "./DocumentFolderMoveButton";
import { DocumentFolderNavigation, DocumentFolderTile, folderLaneId, type DocumentViewMode } from "./DocumentFolderNavigation";
import { folderChildren, folderPathLabel } from "./documentFolderTree";
import { DocumentRowActionsMenu } from "./DocumentRowActionsMenu";
import { isFileDrag, readDroppedDocuments, resolveDocumentDropDestination, type DocumentUploadDestination } from "./documentDropPolicy";
import { DOCUMENT_MOVE_MIME, createDocumentMoveSource, isDocumentMoveDrag } from "./documentMoveDropPolicy";
import { createDocumentMoveGroup, executeDocumentMoves, groupExitLanes, intersectsSelection, marqueeSelection, resolveGroupMove, selectionRect, toggleDocumentSelection, type DocumentMoveGroup, type SelectionRect } from "./documentMultiSelection";
import { documentTagColorClass, resolveDocumentTags } from "./documentTags";
import {
    archiveMepaTenderDocumentTag,
    createMepaTenderDocumentFolder,
    createMepaTenderDocumentTag,
    deleteMepaTenderDocumentFolder,
    fetchMepaTenderDocumentBlob,
    getMepaTenderDocumentPreview,
    getMepaTenderDocumentFolders,
    getMepaTenderDocumentTags,
    moveMepaTenderDocumentToFolder,
    renameMepaTenderDocumentFolder,
    updateMepaTenderDocumentTag,
    updateMepaTenderDocumentTags,
} from "../../fetchData/mepaAi";
import { enqueueSnackbar } from "components/MessageBox";
import { FDIconButton } from "@nex/fd-ui";

const IoReloadIcon = IoReload as React.FC<{ size?: number; className?: string }>;
const IoSettingsOutlineIcon = IoSettingsOutline as React.FC<{ size?: number; className?: string }>;

const DIRTY_STATUSES = new Set(["PENDING_ADD", "PENDING_DELETE", "CLIENT_QUEUED", "CLIENT_READING", "CLIENT_UPLOADING", "CLIENT_STAGING"]);
const CLIENT_UPLOAD_STATUSES = new Set(["CLIENT_QUEUED", "CLIENT_READING", "CLIENT_UPLOADING", "CLIENT_STAGING"]);

type DocumentLane = "ALL" | "ALL_FILES" | "TENDER_CORPUS" | "WORKSPACE_REFERENCE" | `FOLDER:${string}`;
type FolderDialogState = { mode: "CREATE" | "RENAME" | "DELETE"; folder?: MepaDocumentFolder | null; parentFolderId?: string | null } | null;

function documentStatusLabel(status: string, processed: boolean): string {
    if (status === "CLIENT_QUEUED") return "In coda upload";
    if (status === "CLIENT_READING") return "Preparazione";
    if (status === "CLIENT_UPLOADING") return "Upload in corso";
    if (status === "CLIENT_STAGING") return "Salvataggio";
    if (status === "PENDING_ADD") return "Da aggiungere";
    if (status === "PENDING_DELETE") return "Da eliminare";
    if (status === "STORED") return "Archiviato";
    if (processed) return "Elaborato";
    return status;
}

function documentRowTone(status: string): string {
    if (status === "PENDING_DELETE") return "bg-red-50/50 dark:bg-red-950/10";
    if (status === "PENDING_ADD") return "bg-amber-50/60 dark:bg-amber-950/10";
    if (CLIENT_UPLOAD_STATUSES.has(status)) return "bg-blue-50/50 dark:bg-blue-950/10";
    return "";
}

function formatRemainingTime(ms?: number | null): string | null {
    if (!Number.isFinite(Number(ms)) || Number(ms) <= 0) return null;
    const totalSeconds = Math.ceil(Number(ms) / 1000);
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

function ClientUploadProgress({ doc }: { doc: MepaTenderDocument }) {
    const upload = doc.clientUpload;
    if (!upload) return null;
    const progress = Math.max(1, Math.min(100, Math.round(Number(upload.progress ?? 0))));
    const eta = formatRemainingTime(upload.estimatedRemainingMs);
    return (
        <div className="mt-3 rounded-2xl border border-blue-100 bg-white/70 p-3 dark:border-blue-900/40 dark:bg-neutral-950/60">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-blue-700 dark:text-blue-200">{upload.phaseLabel ?? "Caricamento documento"}</span>
                <span className="font-bold text-slate-500 dark:text-neutral-400">{progress}%{eta ? ` · circa ${eta}` : ""}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950/60">
                <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
        </div>
    );
}

type DocumentsTabProps = {
    isDev: boolean;
    workspaceInteractionLock?: MepaWorkspaceInteractionLock | null;
    [key: string]: any;
};

export const DocumentsTab = React.memo(function DocumentsTab(props: DocumentsTabProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [uploadBatch, setUploadBatch] = useState<{ tenderId: string; files: File[]; destination: DocumentUploadDestination | null; fixed: boolean } | null>(null);
    const uploadSubmittingRef = useRef(false);
    const [uploadSubmitting, setUploadSubmitting] = useState(false);
    const [dragLane, setDragLane] = useState<string | null>(null);
    const dragDepth = useRef(0);
    const moveSourceRef = useRef<DocumentMoveGroup | null>(null);
    const [moveSource, setMoveSource] = useState<DocumentMoveGroup | null>(null);
    const moveSubmittingRef = useRef(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
    const [marquee, setMarquee] = useState<SelectionRect | null>(null);
    const marqueeRef = useRef<{ pointerId: number; x: number; y: number; baseline: Set<string>; additive: boolean; moved: boolean } | null>(null);
    const [moveProgress, setMoveProgress] = useState<{ done: number; total: number } | null>(null);
    const [documentLane, setDocumentLane] = useState<DocumentLane>("ALL");
    const [viewMode, setViewMode] = useState<DocumentViewMode>("GRID");
    const experienceAbortController = useRef<AbortController | null>(null);
    const [documentTags, setDocumentTags] = useState<MepaDocumentTag[]>([]);
    const [documentFolders, setDocumentFolders] = useState<MepaDocumentFolder[]>([]);
    const [folderDialog, setFolderDialog] = useState<FolderDialogState>(null);
    const [tagManagerOpen, setTagManagerOpen] = useState(false);
    const [tagDocument, setTagDocument] = useState<MepaTenderDocument | null>(null);
    const [previewDocument, setPreviewDocument] = useState<MepaTenderDocument | null>(null);
    const [documentPreview, setDocumentPreview] = useState<MepaDocumentPreview | null>(null);
    const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
    const [experienceBusy, setExperienceBusy] = useState<string | null>(null);
    const tenderId = String(props.selectedTender?._id ?? props.selectedTender?.id ?? "");
    const currentBatch = uploadBatch?.tenderId === tenderId ? uploadBatch : null;
    const mutationLocked = Boolean(props.workspaceInteractionLock?.locked);
    const documents: MepaTenderDocument[] = Array.isArray(props.tenderDocuments) ? props.tenderDocuments : [];
    const summary: MepaTenderDocumentsSummary = props.tenderDocumentsSummary ?? {
        total: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && !["DELETED", "SUPERSEDED", "PENDING_DELETE"].includes(doc.processingStatus)).length,
        processed: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && ["PROCESSED", "PENDING_ADD"].includes(doc.processingStatus)).length,
        processing: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && ["UPLOADED", "PROCESSING"].includes(doc.processingStatus)).length,
        failed: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && doc.processingStatus === "FAILED").length,
        deleted: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && doc.processingStatus === "DELETED").length,
        pendingAdd: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && doc.processingStatus === "PENDING_ADD").length,
        pendingDelete: documents.filter((doc) => isTenderCorpusWorkspaceDocument(doc) && doc.processingStatus === "PENDING_DELETE").length,
        dirty: documents.some((doc) => isTenderCorpusWorkspaceDocument(doc) && DIRTY_STATUSES.has(doc.processingStatus)),
        chunks: documents
            .filter((doc) => isTenderCorpusWorkspaceDocument(doc) && doc.processingStatus !== "PENDING_DELETE")
            .reduce((sum, doc) => sum + Number(doc.chunkCount ?? doc.extraction?.indexedChunks ?? doc.extraction?.chunkCount ?? 0), 0),
        stale: documents.some((doc) => isTenderCorpusWorkspaceDocument(doc) && ["UPLOADED", "PROCESSING", "FAILED", "PENDING_ADD", "PENDING_DELETE"].includes(doc.processingStatus)),
        workspace: {
            total: documents.filter((doc) => isWorkspaceReferenceDocument(doc) && !["DELETED", "SUPERSEDED"].includes(doc.processingStatus)).length,
        },
    };

    const clientCorpusUploadCount = documents.filter((doc) => CLIENT_UPLOAD_STATUSES.has(String(doc.processingStatus ?? "").toUpperCase()) && isTenderCorpusWorkspaceDocument(doc)).length;
    const clientWorkspaceUploadCount = documents.filter((doc) => CLIENT_UPLOAD_STATUSES.has(String(doc.processingStatus ?? "").toUpperCase()) && isWorkspaceReferenceDocument(doc)).length;
    const displayedSummary: MepaTenderDocumentsSummary = {
        ...summary,
        total: Number(summary.total ?? 0) + clientCorpusUploadCount,
        processing: Number(summary.processing ?? 0) + clientCorpusUploadCount,
        pendingAdd: Number(summary.pendingAdd ?? 0) + clientCorpusUploadCount,
        dirty: Boolean(summary.dirty || clientCorpusUploadCount),
        stale: Boolean(summary.stale || clientCorpusUploadCount),
        workspace: {
            ...(summary.workspace ?? { total: 0 }),
            total: Number(summary.workspace?.total ?? 0) + clientWorkspaceUploadCount,
        },
    };

    const documentSetDirty = Boolean(
        displayedSummary.dirty
        || displayedSummary.pendingAdd
        || displayedSummary.pendingDelete
        || documents.some((doc) => isTenderCorpusWorkspaceDocument(doc) && DIRTY_STATUSES.has(doc.processingStatus)),
    );
    const uploading = props.loading === "documents-upload" || clientCorpusUploadCount + clientWorkspaceUploadCount > 0;
    const confirming = props.loading === "documents-confirm-rebuild";
    const discarding = props.loading === "documents-discard";
    const moveBlocked = !tenderId || mutationLocked || uploading || confirming || discarding || uploadSubmitting || Boolean(currentBatch || folderDialog || tagManagerOpen || tagDocument || previewDocument || experienceBusy || props.loading?.startsWith?.("document-delete-"));
    const uploadBlocked = !tenderId || typeof props.onUploadDocuments !== "function" || mutationLocked || uploading || confirming || discarding || uploadSubmitting || Boolean(currentBatch || folderDialog || tagManagerOpen || tagDocument || previewDocument || experienceBusy);

    const activeCorpusDocuments = useMemo(
        () => documents.filter((doc) => !["DELETED", "SUPERSEDED"].includes(doc.processingStatus) && isTenderCorpusWorkspaceDocument(doc)),
        [documents],
    );
    const activeWorkspaceDocuments = useMemo(
        () => documents.filter((doc) => !["DELETED", "SUPERSEDED"].includes(doc.processingStatus) && isWorkspaceReferenceDocument(doc)),
        [documents],
    );
    const activeFolderIds = useMemo(() => new Set(documentFolders.map((folder) => folder.folderId)), [documentFolders]);
    const activeWorkspaceUnfiledDocuments = useMemo(
        () => activeWorkspaceDocuments.filter((doc) => {
            const folderId = documentWorkspaceFolderId(doc);
            return folderId === WORKSPACE_FALLBACK_FOLDER_ID || !activeFolderIds.has(folderId);
        }),
        [activeWorkspaceDocuments, activeFolderIds],
    );
    const folderDocuments = useMemo(() => {
        const grouped = new Map<string, MepaTenderDocument[]>();
        documentFolders.forEach((folder) => grouped.set(folder.folderId, []));
        activeWorkspaceDocuments.forEach((doc) => {
            const folderId = documentWorkspaceFolderId(doc);
            if (folderId !== WORKSPACE_FALLBACK_FOLDER_ID && grouped.has(folderId)) grouped.get(folderId)!.push(doc);
        });
        return grouped;
    }, [activeWorkspaceDocuments, documentFolders]);
    const folderViews = useMemo(
        () => documentFolders.map((folder) => ({ ...folder, documentCount: folderDocuments.get(folder.folderId)?.length ?? 0 })),
        [documentFolders, folderDocuments],
    );
    const selectedFolderId = documentLane.startsWith("FOLDER:") ? documentLane.slice("FOLDER:".length) : null;
    const activeDocuments = documentLane === "TENDER_CORPUS"
        ? activeCorpusDocuments
        : documentLane === "WORKSPACE_REFERENCE"
            ? activeWorkspaceUnfiledDocuments
            : selectedFolderId
                ? (folderDocuments.get(selectedFolderId) ?? [])
                : [...activeCorpusDocuments, ...activeWorkspaceDocuments];
    const visibleFolders = folderChildren(folderViews, selectedFolderId);
    const totalActiveDocuments = activeCorpusDocuments.length + activeWorkspaceDocuments.length;
    const selectionScope = `${tenderId}:${documentLane}`;
    const selectionScopeRef = useRef(selectionScope);
    selectionScopeRef.current = selectionScope;
    const moveContextRef = useRef({ tenderId, mutationLocked });
    moveContextRef.current = { tenderId, mutationLocked };
    const visibleSelectableIds = new Set(documentLane === "ALL" ? [] : activeDocuments.filter(doc => createDocumentMoveSource(doc, tenderId)).map(doc => doc.documentId));
    const selectedCount = [...selectedIds].filter(id => visibleSelectableIds.has(id)).length;

    useEffect(() => {
        setSelectedIds(new Set());
    }, [selectionScope]);
    useEffect(() => {
        marqueeRef.current = null;
        setMarquee(null);
    }, [selectionScope, viewMode, moveBlocked]);
    useEffect(() => {
        setSelectedIds(previous => {
            const next = new Set([...previous].filter(id => visibleSelectableIds.has(id)));
            return next.size === previous.size ? previous : next;
        });
        // The eligible set is derived from the latest visible documents, including revision/status changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeDocuments, tenderId, documentLane]);

    const loadDocumentFolders = async () => {
        if (!tenderId) return;
        try {
            const response = await getMepaTenderDocumentFolders({ abortController: experienceAbortController, tenderId });
            const folders = response?.data?.folders ?? [];
            setDocumentFolders(folders);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco a caricare le cartelle documentali.", { variant: "warning" } as any);
        }
    };

    const loadDocumentTags = async () => {
        if (!tenderId) return;
        try {
            const response = await getMepaTenderDocumentTags({ abortController: experienceAbortController, tenderId });
            setDocumentTags(response?.data?.tags ?? []);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco a caricare i tag documentali.", { variant: "warning" } as any);
        }
    };

    useEffect(() => {
        experienceAbortController.current?.abort();
        experienceAbortController.current = new AbortController();
        setDocumentLane("ALL");
        setUploadBatch(null);
        dragDepth.current = 0;
        moveSourceRef.current = null;
        setMoveSource(null);
        setDragLane(null);
        setDocumentFolders([]);
        void Promise.all([loadDocumentTags(), loadDocumentFolders()]);
        return () => {
            experienceAbortController.current?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tenderId]);

    useEffect(() => () => {
        if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    }, [previewBlobUrl]);

    useEffect(() => {
        if (!mutationLocked) return;
        setUploadBatch(null);
        setFolderDialog(null);
        setTagManagerOpen(false);
        setTagDocument(null);
    }, [mutationLocked]);

    useEffect(() => {
        if (selectedFolderId && !folderViews.some((folder) => folder.folderId === selectedFolderId)) {
            setDocumentLane("ALL");
        }
    }, [documentLane, activeWorkspaceUnfiledDocuments.length, selectedFolderId, folderViews]);

    const handleCreateFolder = async (name?: string) => {
        if (mutationLocked || !tenderId || !name?.trim()) return;
        try {
            setExperienceBusy("folder-create");
            const response = await createMepaTenderDocumentFolder({ abortController: experienceAbortController, tenderId, name: name.trim(), parentFolderId: folderDialog?.parentFolderId ?? null });
            setFolderDialog(null);
            await loadDocumentFolders();
            const folder = response?.data?.folder;
            if (folder?.folderId) setDocumentLane(folderLaneId(folder.folderId));
            enqueueSnackbar?.("Cartella creata.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            const message = (error as { payload?: { error?: string } })?.payload?.error;
            enqueueSnackbar?.(message || "Creazione cartella non riuscita. Verifica che il nome non sia già utilizzato.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleRenameFolder = async (name?: string) => {
        if (mutationLocked) return;
        const folder = folderDialog?.folder;
        if (!tenderId || folderDialog?.mode !== "RENAME" || !folder || !name?.trim()) return;
        try {
            setExperienceBusy(`folder-rename-${folder.folderId}`);
            await renameMepaTenderDocumentFolder({ abortController: experienceAbortController, tenderId, folderId: folder.folderId, expectedVersion: folder.version, name: name.trim() });
            setFolderDialog(null);
            await loadDocumentFolders();
            enqueueSnackbar?.("Cartella rinominata.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("La cartella è cambiata o il nome è già utilizzato. Aggiorna e riprova.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleDeleteFolder = async () => {
        if (mutationLocked) return;
        const folder = folderDialog?.folder;
        if (!tenderId || folderDialog?.mode !== "DELETE" || !folder) return;
        try {
            setExperienceBusy(`folder-delete-${folder.folderId}`);
            const response = await deleteMepaTenderDocumentFolder({ abortController: experienceAbortController, tenderId, folderId: folder.folderId, expectedVersion: folder.version });
            setFolderDialog(null);
            if (selectedFolderId === folder.folderId) setDocumentLane(folder.parentFolderId ? folderLaneId(folder.parentFolderId) : "WORKSPACE_REFERENCE");
            await Promise.all([loadDocumentFolders(), props.onLoadDocuments?.()]);
            const moved = Number(response?.data?.movedDocuments ?? 0);
            enqueueSnackbar?.(moved ? `Cartella eliminata. ${moved} file spostati in Documenti workspace.` : "Cartella eliminata.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            const message = (error as { payload?: { error?: string } })?.payload?.error;
            enqueueSnackbar?.(message || "Eliminazione cartella non riuscita. Aggiorna la vista e riprova.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleMoveDocument = async (doc: MepaTenderDocument, folderId: string | null) => {
        if (moveBlocked || moveSubmittingRef.current || uploadSubmittingRef.current) return;
        // Keep the existing menu operation available for persisted workspace documents.
        // Internal drag has already checked the stricter STORED/revision source policy.
        const revision = Number(doc.workspaceMetadata?.revision ?? 0);
        const current = documents.find(item => item.documentId === doc.documentId && item.tenderId === tenderId);
        const destination = resolveDocumentDropDestination(folderId ? folderLaneId(folderId) : "WORKSPACE_REFERENCE", folderViews);
        if (!current || doc.tenderId !== tenderId || !isWorkspaceReferenceDocument(current) || current.clientUpload ||
            ["PENDING_DELETE", "DELETED", "SUPERSEDED"].includes(current.processingStatus) || CLIENT_UPLOAD_STATUSES.has(current.processingStatus) ||
            !Number.isSafeInteger(revision) || revision < 0 || Number(current.workspaceMetadata?.revision ?? 0) !== revision ||
            !destination || destination.scope !== "WORKSPACE_REFERENCE" || documentWorkspaceFolderId(current) === (destination.folderId ?? WORKSPACE_FALLBACK_FOLDER_ID)) return;
        moveSubmittingRef.current = true;
        try {
            setExperienceBusy(`folder-move-${doc.documentId}`);
            await moveMepaTenderDocumentToFolder({
                abortController: experienceAbortController,
                tenderId,
                documentId: doc.documentId,
                expectedRevision: revision,
                folderId: destination.folderId,
            });
            await Promise.all([loadDocumentFolders(), props.onLoadDocuments?.()]);
            enqueueSnackbar?.("Documento spostato.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Il documento è cambiato o la cartella non è più disponibile. Aggiorna e riprova.", { variant: "warning" } as any);
        } finally { moveSubmittingRef.current = false; setExperienceBusy(null); }
    };

    const handleMoveGroup = async (groupDocuments: MepaTenderDocument[], folderId: string | null) => {
        if (!groupDocuments.length || moveBlocked || moveSubmittingRef.current || uploadSubmittingRef.current) return;
        const origin = selectionScope;
        const controller = experienceAbortController.current;
        const requestController = { current: controller };
        const stillHere = () => experienceAbortController.current === controller && !controller?.signal.aborted && moveContextRef.current.tenderId === tenderId;
        moveSubmittingRef.current = true;
        setExperienceBusy("folder-move-group");
        setMoveProgress({ done: 0, total: groupDocuments.length });
        try {
            const result = await executeDocumentMoves(groupDocuments, doc => moveMepaTenderDocumentToFolder({
                abortController: requestController,
                tenderId,
                documentId: doc.documentId,
                expectedRevision: Number(doc.workspaceMetadata?.revision ?? 0),
                folderId,
            }), () => stillHere() && !moveContextRef.current.mutationLocked, (done, total) => {
                if (stillHere()) setMoveProgress({ done, total });
            });
            if (!stillHere()) return;
            if (selectionScopeRef.current === origin) setSelectedIds(new Set([...result.failed, ...result.remaining]));
            // One refresh for the entire group, including ambiguous/partial outcomes.
            try {
                await Promise.all([loadDocumentFolders(), props.onLoadDocuments?.()]);
            } catch (error) {
                console.error(error);
                enqueueSnackbar?.("Aggiornamento documenti non riuscito. Aggiorna la vista prima di riprovare.", { variant: "warning" } as any);
            }
            if (!stillHere()) return;
            const unconfirmed = result.failed.length + result.remaining.length;
            enqueueSnackbar?.(unconfirmed
                ? `${result.moved.length}/${groupDocuments.length} documenti spostati. ${result.failed.length} non confermati, ${result.remaining.length} non inviati. Verifica la vista aggiornata prima di riprovare.`
                : groupDocuments.length === 1 ? "Documento spostato." : `${result.moved.length} documenti spostati.`,
                { variant: unconfirmed ? "warning" : "success" } as any);
        } finally {
            moveSubmittingRef.current = false;
            setMoveProgress(null);
            setExperienceBusy(null);
        }
    };

    const handleCreateTag = async (input: { label: string; color: MepaDocumentTagColor }) => {
        if (mutationLocked) return;
        if (!tenderId) return;
        try {
            setExperienceBusy("tag-create");
            await createMepaTenderDocumentTag({ abortController: experienceAbortController, tenderId, ...input });
            await loadDocumentTags();
            enqueueSnackbar?.("Tag creato.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Creazione tag non riuscita.", { variant: "error" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleUpdateTag = async (tag: MepaDocumentTag, input: { label: string; color: MepaDocumentTagColor }) => {
        if (mutationLocked) return;
        if (!tenderId) return;
        try {
            setExperienceBusy(`tag-update-${tag.tagId}`);
            await updateMepaTenderDocumentTag({ abortController: experienceAbortController, tenderId, tagId: tag.tagId, expectedVersion: tag.version, ...input });
            await loadDocumentTags();
            enqueueSnackbar?.("Tag aggiornato.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Il tag è cambiato o non può essere aggiornato. Ricarica e riprova.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleArchiveTag = async (tag: MepaDocumentTag) => {
        if (mutationLocked) return;
        if (!tenderId) return;
        try {
            setExperienceBusy(`tag-archive-${tag.tagId}`);
            await archiveMepaTenderDocumentTag({ abortController: experienceAbortController, tenderId, tagId: tag.tagId, expectedVersion: tag.version });
            await loadDocumentTags();
            enqueueSnackbar?.("Tag archiviato.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Archiviazione tag non riuscita.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleSaveDocumentTags = async (tagIds: string[]) => {
        if (mutationLocked) return;
        if (!tenderId || !tagDocument) return;
        try {
            setExperienceBusy(`document-tags-${tagDocument.documentId}`);
            await updateMepaTenderDocumentTags({
                abortController: experienceAbortController, tenderId, documentId: tagDocument.documentId,
                expectedRevision: Number(tagDocument.workspaceMetadata?.revision ?? 0), tagIds,
            });
            setTagDocument(null);
            await props.onLoadDocuments?.();
            enqueueSnackbar?.("Tag documento aggiornati.", { variant: "success" } as any);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("I tag del documento sono cambiati. Aggiorna la vista e riprova.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleDownloadDocument = async (doc: MepaTenderDocument) => {
        if (!tenderId) return;
        try {
            setExperienceBusy(`download-${doc.documentId}`);
            const result = await fetchMepaTenderDocumentBlob({ tenderId, documentId: doc.documentId, disposition: "attachment" });
            const url = URL.createObjectURL(result.blob);
            const anchor = document.createElement("a");
            anchor.href = url; anchor.download = result.fileName || doc.originalFileName || "document";
            document.body.appendChild(anchor); anchor.click(); anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Download documento non riuscito.", { variant: "error" } as any);
        } finally { setExperienceBusy(null); }
    };

    const handleOpenPreview = async (doc: MepaTenderDocument, sheet?: string | null) => {
        if (!tenderId) return;
        try {
            setPreviewDocument(doc);
            setExperienceBusy(`preview-${doc.documentId}`);
            if (previewBlobUrl) { URL.revokeObjectURL(previewBlobUrl); setPreviewBlobUrl(null); }
            const response = await getMepaTenderDocumentPreview({ abortController: experienceAbortController, tenderId, documentId: doc.documentId, sheet });
            const preview = response.data; setDocumentPreview(preview);
            if (preview.kind === "PDF") {
                const result = await fetchMepaTenderDocumentBlob({ tenderId, documentId: doc.documentId, disposition: "inline" });
                setPreviewBlobUrl(URL.createObjectURL(result.blob));
            }
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Anteprima documento non disponibile.", { variant: "warning" } as any);
        } finally { setExperienceBusy(null); }
    };

    const closePreview = () => {
        if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
        setPreviewBlobUrl(null); setDocumentPreview(null); setPreviewDocument(null);
    };

    const resetDrag = useCallback(() => {
        dragDepth.current = 0;
        moveSourceRef.current = null;
        setMoveSource(null);
        setDragLane(null);
    }, []);

    useEffect(() => {
        // Prevent the browser from navigating to a local file dropped outside the explorer.
        // No propagation is stopped, so existing drop handlers still receive their events.
        const preventFileNavigation = (event: DragEvent) => {
            if (!event.dataTransfer) return;
            const internal = Boolean(moveSourceRef.current || isDocumentMoveDrag(event.dataTransfer));
            if (internal || isFileDrag(event.dataTransfer)) event.preventDefault();
            if (internal && !(event.target instanceof Element && event.target.closest('[data-testid="mepa-documents-unified-view"]'))) {
                event.dataTransfer.dropEffect = "none";
                setDragLane(null);
            }
        };
        const finishDrag = (event: DragEvent) => {
            preventFileNavigation(event);
            resetDrag();
        };
        const clear = resetDrag;
        // Native HTML drag sessions can temporarily blur the window. Do not lose
        // the internal source until dragend/drop (or explicit workspace invalidation).
        const clearExternalOnBlur = () => {
            if (!moveSourceRef.current) resetDrag();
        };
        window.addEventListener("dragover", preventFileNavigation);
        window.addEventListener("drop", finishDrag);
        window.addEventListener("dragend", clear);
        window.addEventListener("blur", clearExternalOnBlur);
        return () => {
            window.removeEventListener("dragover", preventFileNavigation);
            window.removeEventListener("drop", finishDrag);
            window.removeEventListener("dragend", clear);
            window.removeEventListener("blur", clearExternalOnBlur);
        };
    }, [resetDrag]);

    useEffect(() => {
        resetDrag();
    }, [documentLane, viewMode, resetDrag]);

    useEffect(() => {
        if (moveBlocked && moveSourceRef.current) resetDrag();
        else if (uploadBlocked && !moveSourceRef.current) resetDrag();
    }, [uploadBlocked, moveBlocked, resetDrag]);

    const prepareUpload = (files: File[], lane: string, dropped: boolean) => {
        if (uploadBlocked || uploadSubmittingRef.current || moveSubmittingRef.current || !files.length) return;
        const destination = resolveDocumentDropDestination(lane, folderViews);
        if (lane.startsWith("FOLDER:") && !destination) {
            enqueueSnackbar?.("La cartella non è più disponibile. Aggiorna e riprova.", { variant: "warning" } as any);
            return;
        }
        const { validFiles, warnings } = splitValidTenderDocumentFiles(files);
        warnings.forEach(warning => enqueueSnackbar?.(warning, { variant: "warning" } as any));
        if (!validFiles.length) return;
        setUploadBatch({ tenderId, files: validFiles, destination, fixed: dropped && Boolean(destination) });
    };

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        prepareUpload(files, documentLane, false);
    };

    const dropTargetLane = (event: React.DragEvent<HTMLDivElement>): string => {
        const tile = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-document-drop-lane]") : null;
        return tile && event.currentTarget.contains(tile) ? tile.dataset.documentDropLane ?? documentLane : documentLane;
    };

    const canDragDocument = (doc: MepaTenderDocument) => !moveBlocked && !moveSubmittingRef.current && !uploadSubmittingRef.current && Boolean(createDocumentMoveSource(doc, tenderId));
    const startDocumentMove = (event: React.DragEvent<HTMLElement>, doc: MepaTenderDocument) => {
        const source = canDragDocument(doc) ? createDocumentMoveGroup(doc, new Set([...selectedIds].filter(id => visibleSelectableIds.has(id))), activeDocuments, tenderId) : null;
        if (!source) { event.preventDefault(); return; }
        // Only the in-memory group from this workspace is accepted on drop.
        event.dataTransfer.setData(DOCUMENT_MOVE_MIME, source.token);
        setSelectedIds(new Set(source.sources.map(item => item.documentId)));
        event.dataTransfer.effectAllowed = "move";
        dragDepth.current = 0;
        setDragLane(null);
        moveSourceRef.current = source;
        setMoveSource(source);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        const source = moveSourceRef.current;
        const internal = Boolean(source || isDocumentMoveDrag(event.dataTransfer));
        if (!internal && !isFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        const lane = dropTargetLane(event);
        if (internal) {
            const allowed = source && !moveBlocked && !moveSubmittingRef.current && !uploadSubmittingRef.current &&
                resolveGroupMove(source, tenderId, documents, lane, folderViews);
            event.dataTransfer.dropEffect = allowed ? "move" : "none";
            setDragLane(allowed ? lane : null);
            return;
        }
        event.dataTransfer.dropEffect = uploadBlocked ? "none" : "copy";
        setDragLane(uploadBlocked ? null : lane);
    };

    const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
        if (!moveSourceRef.current && !isDocumentMoveDrag(event.dataTransfer) && !isFileDrag(event.dataTransfer)) return;
        dragDepth.current += 1;
        handleDragOver(event);
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
        if (!dragDepth.current && !moveSourceRef.current && !isDocumentMoveDrag(event.dataTransfer) && !isFileDrag(event.dataTransfer)) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragLane(null);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        const source = moveSourceRef.current;
        const internal = Boolean(source || isDocumentMoveDrag(event.dataTransfer));
        if (!internal && !isFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        event.stopPropagation();
        const lane = dropTargetLane(event);
        resetDrag();
        if (internal) {
            if (!source || moveBlocked || moveSubmittingRef.current || uploadSubmittingRef.current || event.dataTransfer.getData(DOCUMENT_MOVE_MIME) !== source.token) return;
            const plan = resolveGroupMove(source, tenderId, documents, lane, folderViews);
            if (plan) void handleMoveGroup(plan.toMove, plan.destination.folderId);
            else if (source.sources.some(item => !documents.some(doc => doc.documentId === item.documentId && doc.tenderId === tenderId && Number(doc.workspaceMetadata?.revision ?? 0) === item.revision))) enqueueSnackbar?.("Uno o più documenti sono cambiati. Aggiorna la vista e riprova.", { variant: "warning" } as any);
            return;
        }
        if (uploadBlocked || uploadSubmittingRef.current) return;
        const { files, directoriesRejected } = readDroppedDocuments(event.dataTransfer);
        if (directoriesRejected) enqueueSnackbar?.("Il trascinamento di intere cartelle non è supportato. Seleziona i file al loro interno.", { variant: "warning" } as any);
        prepareUpload(files, lane, true);
    };

    const handleClassifiedUpload = async (selections: MepaWorkspaceDocumentUploadSelection[]) => {
        if (!currentBatch || uploadSubmittingRef.current || moveSubmittingRef.current || mutationLocked || uploading || confirming || discarding || !selections.length) return;
        if (selections.length !== currentBatch.files.length || new Set(selections.map(selection => selection.file)).size !== currentBatch.files.length || selections.some(selection => !currentBatch.files.includes(selection.file))) return;
        const destination = currentBatch.destination;
        if (destination?.folderId && !folderViews.some(folder => folder.folderId === destination.folderId && folder.active !== false)) {
            enqueueSnackbar?.("La cartella non è più disponibile. Seleziona nuovamente i file.", { variant: "warning" } as any);
            setUploadBatch(null);
            return;
        }
        if (currentBatch.fixed && selections.some(selection => selection.scope !== destination?.scope)) return;
        uploadSubmittingRef.current = true;
        setUploadSubmitting(true);
        setUploadBatch(null);
        try {
            await props.onUploadDocuments?.(selections.map(selection => ({ ...selection, folderId: selection.scope === "WORKSPACE_REFERENCE" ? destination?.folderId ?? null : null })));
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Caricamento non riuscito. Verifica i documenti presenti e riprova.", { variant: "warning" } as any);
        } finally {
            uploadSubmittingRef.current = false;
            setUploadSubmitting(false);
        }
    };

    const isDocumentControl = (target: EventTarget | null) => target instanceof Element && Boolean(target.closest('button, a, input, select, textarea, [role="button"], [role="menuitem"], [contenteditable="true"]'));
    const selectDocument = (event: React.MouseEvent<HTMLElement>, doc: MepaTenderDocument) => {
        if (!canDragDocument(doc) || !(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
        const additive = event.ctrlKey || event.metaKey;
        if (!additive && isDocumentControl(event.target)) return;
        if (additive) { event.preventDefault(); event.stopPropagation(); }
        setSelectedIds(previous => toggleDocumentSelection(previous, doc.documentId, additive));
    };
    const selectionKey = (event: React.KeyboardEvent<HTMLElement>, doc: MepaTenderDocument) => {
        if (event.target !== event.currentTarget || !canDragDocument(doc) || event.key !== " ") return;
        event.preventDefault();
        setSelectedIds(previous => toggleDocumentSelection(previous, doc.documentId, event.ctrlKey || event.metaKey));
    };
    const startMarquee = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 || event.pointerType !== "mouse" || moveBlocked || moveSubmittingRef.current || moveSourceRef.current || !visibleSelectableIds.size ||
            !(event.target instanceof Element) || !event.currentTarget.contains(event.target) || isDocumentControl(event.target) || event.target.closest('[data-document-id], [data-document-drop-lane]')) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        const additive = event.ctrlKey || event.metaKey;
        marqueeRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, baseline: new Set(selectedIds), additive, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        if (!additive) setSelectedIds(new Set());
    };
    const updateMarquee = (event: React.PointerEvent<HTMLDivElement>) => {
        const session = marqueeRef.current;
        if (!session || session.pointerId !== event.pointerId || moveBlocked) return;
        if (!session.moved && Math.hypot(event.clientX - session.x, event.clientY - session.y) < 4) return;
        session.moved = true;
        const bounds = event.currentTarget.getBoundingClientRect();
        const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
        const rect = selectionRect(clamp(session.x, bounds.left, bounds.right), clamp(session.y, bounds.top, bounds.bottom), clamp(event.clientX, bounds.left, bounds.right), clamp(event.clientY, bounds.top, bounds.bottom));
        const hits = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-document-id]")).filter(element => visibleSelectableIds.has(element.dataset.documentId ?? "") && intersectsSelection(rect, element.getBoundingClientRect())).map(element => element.dataset.documentId!);
        setSelectedIds(marqueeSelection(session.baseline, hits, session.additive));
        setMarquee({ left: rect.left - bounds.left, top: rect.top - bounds.top, right: rect.right - bounds.left, bottom: rect.bottom - bounds.top });
    };
    const finishMarquee = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
        const session = marqueeRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        marqueeRef.current = null;
        setMarquee(null);
        if (cancelled) setSelectedIds(session.baseline);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };
    const documentSelectionProps = (doc: MepaTenderDocument) => ({
        "data-document-id": doc.documentId,
        "data-document-selected": selectedIds.has(doc.documentId) ? "true" : "false",
        tabIndex: canDragDocument(doc) ? 0 : undefined,
        "aria-label": `${doc.documentTitle ?? doc.originalFileName ?? doc.documentId}${selectedIds.has(doc.documentId) ? " · Selezionato" : ""}`,
        onClickCapture: (event: React.MouseEvent<HTMLElement>) => { if (event.ctrlKey || event.metaKey) selectDocument(event, doc); },
        onClick: (event: React.MouseEvent<HTMLElement>) => { if (!event.ctrlKey && !event.metaKey) selectDocument(event, doc); },
        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => selectionKey(event, doc),
    });
    const selectedTone = (doc: MepaTenderDocument) => selectedIds.has(doc.documentId) ? "!border-sky-500 !bg-sky-50 ring-2 ring-inset ring-sky-500 dark:!bg-sky-950/50" : "";
    const movingTone = (doc: MepaTenderDocument) => moveSource?.sources.some(source => source.documentId === doc.documentId) ? "opacity-50" : "";

    const renderDocumentGrid = (laneDocuments: MepaTenderDocument[]) => (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))] gap-3">
            {laneDocuments.map(doc => {
                const status = String(doc.processingStatus ?? "UPLOADED").toUpperCase();
                const clientUploading = CLIENT_UPLOAD_STATUSES.has(status);
                const pendingDelete = status === "PENDING_DELETE";
                const workspaceReference = isWorkspaceReferenceDocument(doc);
                const processed = Boolean(!workspaceReference && (doc.processedByAgents || status === "PROCESSED" || status === "PENDING_ADD"));
                const name = doc.documentTitle ?? doc.originalFileName ?? doc.documentId;
                const extension = (doc.originalFileName ?? "").match(/\.([a-z0-9]+)$/i)?.[1]?.toUpperCase() ?? "FILE";
                const fileTone = extension === "PDF" ? "text-red-500" : ["XLS", "XLSX", "CSV"].includes(extension) ? "text-emerald-600" : ["DOC", "DOCX"].includes(extension) ? "text-blue-600" : ["ZIP", "P7M", "RAR"].includes(extension) ? "text-violet-500" : "text-slate-500";
                return <article key={doc.documentId} {...documentSelectionProps(doc)} draggable={canDragDocument(doc)} onDragStart={event => startDocumentMove(event, doc)} onDragEnd={resetDrag} className={`min-w-0 ${canDragDocument(doc) ? "select-none cursor-grab active:cursor-grabbing" : ""} ${movingTone(doc)} ${selectedTone(doc)} rounded-2xl border border-slate-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 ${documentRowTone(status)}`}>
                    <div className="flex items-start justify-between gap-2">
                        <FDButton variant="ghost" color="neutral" radius="xl"
                            icon={<FiFileText className={`!h-9 !w-9 ${fileTone}`} />}
                            aria-label={`Anteprima ${name}`}
                            data-tooltip-id="general-mepa-ai-tooltip"
                            data-tooltip-content={`Anteprima ${name}`}
                            disabled={clientUploading || pendingDelete}
                            onClick={() => handleOpenPreview(doc)}
                            className="!h-12 !w-12 !p-1"
                        />
                        <div className="flex items-center gap-2">
                            {canDragDocument(doc) && (selectedIds.has(doc.documentId) ?
                                <FiCheckCircle aria-hidden="true" className="pointer-events-none mt-2 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" data-tooltip-id="general-mepa-ai-tooltip" data-tooltip-content="Selezionato" />
                                : <></>)
                            }
                            <DocumentRowActionsMenu
                                document={doc}
                                folders={folderViews}
                                workspaceReference={workspaceReference}
                                disabled={clientUploading || pendingDelete}
                                moveBusy={moveBlocked}
                                downloadBusy={experienceBusy === `download-${doc.documentId}`}
                                deleteBusy={props.loading === `document-delete-${doc.documentId}` || confirming || uploading}
                                readOnly={mutationLocked}
                                onPreview={() => handleOpenPreview(doc)}
                                onDownload={() => handleDownloadDocument(doc)}
                                onMove={(folderId) => handleMoveDocument(doc, folderId)}
                                onDelete={() => props.onDeleteDocument?.(doc.documentId)}
                            />
                        </div>

                    </div>
                    <p className={`mt-2 break-words text-sm font-semibold [overflow-wrap:anywhere] ${pendingDelete ? "line-through text-red-600" : "text-slate-900 dark:text-neutral-100"}`} title={name}>{name}</p>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-neutral-400" title={doc.originalFileName ?? undefined}>{extension} · {doc.originalFileName ?? doc.documentId}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1 text-[11px]"><span className={`rounded-full px-2 py-1 font-semibold ${documentStatusBadgeClass(status)}`}>{documentStatusLabel(status, processed)}</span><span className="text-slate-500">{formatFileSize(doc.sizeBytes)}</span></div>
                    <p className="mt-2 text-xs font-medium text-slate-500 dark:text-neutral-400">{workspaceReference ? "Escluso dall’AI" : "Incluso nell’AI"}</p>
                    {documentLane === "ALL_FILES" && workspaceReference && <p className="mt-1 truncate text-xs text-slate-500" title={folderPathLabel(folderViews, documentWorkspaceFolderId(doc))}>{folderPathLabel(folderViews, documentWorkspaceFolderId(doc)) || "Workspace"}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                        {resolveDocumentTags(doc.workspaceMetadata?.tagIds, documentTags).map(tag => <span key={tag.tagId} className={`rounded-full border px-2 py-0.5 text-xs ${documentTagColorClass[tag.color]}`}>{tag.label}</span>)}
                        {!mutationLocked && <FDButton size="xs" radius="full" variant="outline" color="neutral" icon={<FiPlus />} title="Modifica tag" onClick={() => setTagDocument(doc)} />}
                    </div>
                    {doc.extraction?.error && <p className="mt-2 break-words text-xs text-red-600">{doc.extraction.error}</p>}
                    <ClientUploadProgress doc={doc} />
                </article>;
            })}
        </div>
    );

    const renderDocumentTable = (laneDocuments: MepaTenderDocument[]) => (
        <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-neutral-800">
            <div className="hidden bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-400 dark:bg-neutral-950 lg:grid lg:grid-cols-[minmax(0,1.55fr)_260px_140px_100px_140px_72px]">
                <span>Documento</span>
                <span className="text-center">Tag</span>
                <span className="text-center">Stato</span>
                <span className="text-center">Chunk</span>
                <span className="text-center">Upload</span>
                <span className="text-center">Opzioni</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                {laneDocuments.map((doc) => {
                    const status = String(doc.processingStatus ?? "UPLOADED").toUpperCase();
                    const clientUploading = CLIENT_UPLOAD_STATUSES.has(status);
                    const workspaceReference = isWorkspaceReferenceDocument(doc);
                    const processed = Boolean(!workspaceReference && (doc.processedByAgents || status === "PROCESSED" || status === "PENDING_ADD"));
                    const chunks = Number(doc.chunkCount ?? doc.extraction?.indexedChunks ?? doc.extraction?.chunkCount ?? 0);
                    const pendingDelete = status === "PENDING_DELETE";
                    return (
                        <div key={doc.documentId} {...documentSelectionProps(doc)} draggable={canDragDocument(doc)} onDragStart={event => startDocumentMove(event, doc)} onDragEnd={resetDrag} className={`grid gap-3 px-4 py-4 text-sm ${canDragDocument(doc) ? "select-none cursor-grab active:cursor-grabbing" : ""} ${movingTone(doc)} ${selectedTone(doc)} lg:grid-cols-[minmax(0,1.55fr)_260px_140px_100px_140px_72px] lg:items-center ${documentRowTone(status)}`}>
                            <div className="min-w-0">
                                <div className="flex min-w-0 items-center gap-2">
                                    {clientUploading
                                        ? <FiRefreshCw className="shrink-0 animate-spin text-blue-500" />
                                        : workspaceReference || (processed && !pendingDelete)
                                            ? <FiCheckCircle className="shrink-0 text-emerald-500" />
                                            : <FiAlertTriangle className="shrink-0 text-amber-500" />}
                                    {canDragDocument(doc) && (selectedIds.has(doc.documentId) ? <FiCheckCircle aria-hidden="true" className="pointer-events-none h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" title="Selezionato" /> : <FiMove aria-hidden="true" className="pointer-events-none h-4 w-4 shrink-0 text-slate-400" title="Trascina per spostare" />)}
                                    <p className={`truncate font-bold ${pendingDelete ? "text-red-700 line-through dark:text-red-300" : "text-slate-900 dark:text-neutral-100"}`}>{doc.documentTitle ?? doc.originalFileName ?? doc.documentId}</p>
                                </div>
                                <p className="mt-1 truncate text-xs text-slate-500 dark:text-neutral-400">{doc.originalFileName ?? doc.storageKey ?? doc.documentId}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                                    <span className={`rounded-full px-2 py-1 ${workspaceReference ? "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300" : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200"}`}>
                                        {workspaceReference ? "Escluso dall'AI" : "Incluso nell'AI"}
                                    </span>
                                    <span className="text-slate-400">{formatFileSize(doc.sizeBytes)} · v{doc.version ?? 1}</span>
                                </div>
                                {doc.extraction?.error && <p className="mt-2 text-xs text-red-600 dark:text-red-300">{doc.extraction.error}</p>}
                                {documentLane === "ALL_FILES" && workspaceReference && <p className="mt-1 text-xs text-slate-500">{folderPathLabel(folderViews, documentWorkspaceFolderId(doc)) || "Workspace"}</p>}
                                <ClientUploadProgress doc={doc} />
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                                {resolveDocumentTags(doc.workspaceMetadata?.tagIds, documentTags).map((tag) => (
                                    <span key={tag.tagId} className={`inline-flex max-w-[150px] truncate rounded-full border px-2.5 py-1 text-xs font-black ${documentTagColorClass[tag.color]}`}>{tag.label}</span>
                                ))}
                                {!mutationLocked ? <FDButton size="xs" radius="full" variant="outline" color="neutral" icon={<FiPlus />} onClick={() => setTagDocument(doc)} title="Modifica tag" className="!h-7 !w-7 !min-w-0 !border-dashed !p-0" /> : null}
                            </div>
                            <div className="flex justify-center">
                                <span className={`rounded-full px-2.5 py-1 text-center text-xs font-bold ring-1 ${documentStatusBadgeClass(status)}`}>{documentStatusLabel(status, processed)}</span>
                            </div>
                            <div className="text-center text-sm font-bold text-slate-700 dark:text-neutral-200">{pendingDelete || clientUploading || workspaceReference ? "—" : chunks}</div>
                            <div className="text-center text-xs text-slate-500 dark:text-neutral-400">{formatDate(doc.uploadedAt ?? doc.createdAt)}</div>
                            <div className="flex justify-end lg:justify-center">
                                <DocumentRowActionsMenu
                                    document={doc}
                                    folders={folderViews}
                                    workspaceReference={workspaceReference}
                                    disabled={clientUploading || pendingDelete}
                                    moveBusy={moveBlocked}
                                    downloadBusy={experienceBusy === `download-${doc.documentId}`}
                                    deleteBusy={props.loading === `document-delete-${doc.documentId}` || confirming || uploading}
                                    readOnly={mutationLocked}
                                    onPreview={() => handleOpenPreview(doc)}
                                    onDownload={() => handleDownloadDocument(doc)}
                                    onMove={(folderId) => handleMoveDocument(doc, folderId)}
                                    onDelete={() => props.onDeleteDocument?.(doc.documentId)}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    const exitLanes = moveSource && !moveBlocked ? groupExitLanes(moveSource, folderViews) : [];

    return (
        <div className="mb-8 flex flex-col gap-5 md:mb-10">
            {currentBatch && !mutationLocked && <DocumentUploadClassificationDialog
                files={currentBatch.files}
                workspaceDestination={currentBatch?.destination?.scope === "WORKSPACE_REFERENCE" ? currentBatch.destination.name : undefined}
                fixedScope={currentBatch?.fixed ? currentBatch.destination?.scope : undefined}
                fixedDestination={currentBatch?.fixed ? currentBatch.destination?.name : undefined}
                open={true}
                busy={uploading}
                onCancel={() => setUploadBatch(null)}
                onConfirm={handleClassifiedUpload}
            />}

            <DocumentFolderDialog
                open={Boolean(folderDialog)}
                mode={folderDialog?.mode ?? "CREATE"}
                folder={folderDialog?.folder ?? null}
                parentName={folderDialog?.parentFolderId ? folderPathLabel(folderViews, folderDialog.parentFolderId) : null}
                busy={Boolean(experienceBusy?.startsWith("folder-"))}
                onClose={() => setFolderDialog(null)}
                onConfirm={(name) => {
                    if (folderDialog?.mode === "CREATE") return handleCreateFolder(name);
                    if (folderDialog?.mode === "RENAME") return handleRenameFolder(name);
                    return handleDeleteFolder();
                }}
            />

            <DocumentTagManagerDialog
                open={tagManagerOpen}
                tags={documentTags}
                busy={Boolean(experienceBusy)}
                onClose={() => setTagManagerOpen(false)}
                onCreate={handleCreateTag}
                onUpdate={handleUpdateTag}
                onArchive={handleArchiveTag}
            />
            <DocumentTagsDialog
                open={Boolean(tagDocument)}
                document={tagDocument}
                tags={documentTags}
                busy={Boolean(experienceBusy?.startsWith("document-tags-"))}
                onClose={() => setTagDocument(null)}
                onSave={handleSaveDocumentTags}
            />
            <DocumentPreviewDialog
                open={Boolean(previewDocument)}
                document={previewDocument}
                preview={documentPreview}
                blobUrl={previewBlobUrl}
                loading={Boolean(previewDocument && experienceBusy === `preview-${previewDocument.documentId}`)}
                onClose={closePreview}
                onSelectSheet={(sheetName) => previewDocument && void handleOpenPreview(previewDocument, sheetName)}
                onDownload={() => previewDocument && void handleDownloadDocument(previewDocument)}
            />

            <Panel title="Documenti della gara" icon={<FiFileText className="text-blue-500" />}>
                {mutationLocked && props.workspaceInteractionLock ? (
                    <div className="mb-4">
                        <WorkspaceProcessingLockNotice lock={props.workspaceInteractionLock} surface="documenti" />
                    </div>
                ) : null}
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            Spazio documentale centralizzato della pratica. I documenti gara alimentano parsing, RAG e agenti AI; i documenti workspace restano ordinati e condivisi ma vengono esclusi esplicitamente dall&apos;analisi.
                        </p>
                        {documentSetDirty ? (
                            <div className="mt-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="max-w-3xl">
                                        <p className="font-bold">Documenti gara modificati: analisi AI da rigenerare</p>
                                        <p className="mt-1 text-xs leading-5 opacity-90">
                                            Hai aggiunto o eliminato documenti inclusi nel corpus AI rispetto all&apos;ultimo set confermato. I documenti workspace esclusi dall&apos;AI non partecipano a questa invalidazione.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <FDButton size="sm" radius="xl" variant="outline" color="warning" icon={<FiRotateCcw />} onClick={props.onDiscardDocumentChanges} disabled={mutationLocked || discarding || confirming || uploading}>
                                            Annulla modifiche
                                        </FDButton>
                                        <FDButton size="sm" radius="xl" variant="solid" color="warning" icon={<FiRefreshCw className={confirming ? "animate-spin" : ""} />} onClick={props.onConfirmDocumentChanges} disabled={mutationLocked || confirming || discarding || uploading}>
                                            {uploading ? "Upload in corso..." : "Conferma e rielabora gara"}
                                        </FDButton>
                                    </div>
                                </div>
                            </div>
                        ) : summary.stale && (
                            <p className="mt-2 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                                Il corpus AI contiene file non elaborati o in errore: il dossier potrebbe non essere pienamente aggiornato.
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <input ref={inputRef} type="file" multiple className="hidden" accept={TENDER_DOCUMENT_ACCEPT.join(",")} onChange={handleInputChange} />
                        <FDButton
                            radius="md"
                            size="sm"
                            variant="solid"
                            color="primary"
                            icon={<FiUploadCloud className={uploading ? "animate-pulse" : ""} />}
                            onClick={() => inputRef.current?.click()}
                            disabled={uploadBlocked}
                        >
                            {uploading || uploadSubmitting ? "Caricamento..." : "Carica documenti"}
                        </FDButton>
                        
                        <FDIconButton
                            variant="outline"
                            rounded="md"
                            data-tour="quotazioni-ricerca-mirata"
                            dataTooltipContent="Configura i tag associati ai documenti"
                            dataTooltipId="general-quotations-tooltip"
                            size="small"
                            onClick={() => setTagManagerOpen(true)}
                            disabled={mutationLocked || !tenderId}
                            icon={<IoSettingsOutlineIcon size={18} />}
                        />
                        <FDIconButton
                            variant="outline"
                            rounded="md"
                            data-tour="quotazioni-ricerca-mirata"
                            dataTooltipContent="Ricarica i documenti"
                            dataTooltipId="general-quotations-tooltip"
                            size="small"
                            onClick={() => { void Promise.all([loadDocumentFolders(), props.onLoadDocuments?.()]); }}
                            disabled={props.loading === "documents" || confirming}
                            icon={<IoReloadIcon size={18} />}
                        />
                    </div>
                </div>

                <DocumentFolderNavigation
                    selectedLane={documentLane}
                    folders={folderViews}
                    viewMode={viewMode}
                    onViewMode={setViewMode}
                    onSelect={(lane) => setDocumentLane(lane as DocumentLane)}
                    onCreateFolder={() => setFolderDialog({ mode: "CREATE", parentFolderId: selectedFolderId })}
                    readOnly={mutationLocked || uploading || Boolean(experienceBusy)}
                />
                {documentLane === "TENDER_CORPUS" && (
                    <div data-testid="mepa-tender-corpus-info" className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-100 mb-4">
                        <FiInfo aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">Documenti utilizzati dall&apos;intelligenza artificiale</p>
                            <p className="mt-0.5 text-xs leading-5 text-blue-800 dark:text-blue-200">
                                I file presenti in questa cartella, una volta confermati ed elaborati, vengono utilizzati dall&apos;AI per le analisi della gara. Per archiviare file da escludere dalle elaborazioni AI, utilizza Documenti workspace.
                            </p>
                        </div>
                    </div>
                )}
                <div data-testid="mepa-documents-unified-view"
                    onDragEnter={handleDragEnter} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                    className={`relative min-h-[120px] space-y-4 rounded-2xl transition ${dragLane === documentLane ? "ring-2 ring-sky-500 ring-offset-4 dark:ring-offset-neutral-900 bg-sky-50/60 dark:bg-sky-950/20" : ""}`}>
                    {/* Keep the drop strip and the document grid in stable DOM positions.
                        The native drag source must not jump when the exit targets appear. */}
                    <div data-testid="mepa-document-drop-strip" className="flex h-16 items-center gap-3 overflow-x-auto rounded-xl border border-dashed border-slate-200 px-2 dark:border-neutral-700">
                        <aside data-testid="mepa-document-move-exit" hidden={!exitLanes.length} className={exitLanes.length ? "flex shrink-0 items-center gap-2" : "hidden"} aria-label="Destinazioni di spostamento">
                            {exitLanes.map(lane => {
                                const root = lane === "WORKSPACE_REFERENCE";
                                const target = moveSource && resolveGroupMove(moveSource, tenderId, documents, lane, folderViews)?.destination;
                                if (!target) return null;
                                const highlighted = dragLane === lane;
                                return <div key={lane} data-document-drop-lane={lane} className={`flex h-12 min-w-[164px] shrink-0 items-center gap-2 rounded-lg border-2 border-dashed px-3 transition-colors ${highlighted ? "border-sky-500 bg-sky-100 text-sky-800 ring-2 ring-sky-300 dark:bg-sky-950/60 dark:text-sky-100" : "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200"}`}>
                                    {root ? <FiArrowUpLeft className="pointer-events-none h-5 w-5 shrink-0" aria-hidden /> : <FiFolder className="pointer-events-none h-5 w-5 shrink-0" aria-hidden />}
                                    <div className="pointer-events-none min-w-0">
                                        <span className="block whitespace-nowrap text-xs font-semibold">{root ? "Sposta in Workspace" : "Cartella superiore"}</span>
                                        <span className="block max-w-[200px] truncate text-[11px]">{root ? "Rilascia qui per uscire" : target.name.replace("Documenti workspace / ", "")}</span>
                                    </div>
                                </div>;
                            })}
                        </aside>
                        {moveProgress && <span role="status" className="shrink-0 text-xs font-medium text-sky-700 dark:text-sky-300">Spostamento {moveProgress.done}/{moveProgress.total}…</span>}
                        {!moveSource && !moveProgress && selectedCount > 0 && <div className="flex shrink-0 items-center gap-2 text-xs text-sky-700 dark:text-sky-300"><span role="status">{selectedCount} file selezionati</span><FDButton size="xs" color="neutral" variant="ghost" disabled={moveBlocked} onClick={() => setSelectedIds(new Set())}>Deseleziona</FDButton></div>}
                        {(!uploadBlocked || moveSource) && <div className="pointer-events-none flex min-w-0 flex-1 items-center gap-2 text-xs text-slate-500 dark:text-neutral-400" role="status" aria-live="polite">
                            {moveSource ? <FiMove aria-hidden className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" /> : <FiUploadCloud aria-hidden className={`h-4 w-4 shrink-0 ${dragLane ? "text-sky-600 dark:text-sky-400" : ""}`} />}
                            <span className="truncate">{moveSource ? (dragLane ? `Sposta ${moveSource.sources.length} file in ${resolveGroupMove(moveSource, tenderId, documents, dragLane, folderViews)?.destination.name ?? "Workspace"}` : `${moveSource.sources.length} file · Trascina su una cartella Workspace.`) : dragLane ? `Rilascia i file ${resolveDocumentDropDestination(dragLane, folderViews) ? `in ${resolveDocumentDropDestination(dragLane, folderViews)?.name}` : "per scegliere la destinazione"}` : "Trascina file per caricarli · Ctrl+click o rettangolo sullo spazio vuoto per selezionare più documenti."}</span>
                        </div>}
                    </div>
                    <div key="explorer-content" tabIndex={-1} data-testid="mepa-document-selection-surface" className="relative min-h-[140px] min-w-0 space-y-4 pb-8 outline-none"
                        onPointerDown={startMarquee} onPointerMove={updateMarquee} onPointerUp={event => { updateMarquee(event); finishMarquee(event); }} onPointerCancel={event => finishMarquee(event, true)} onLostPointerCapture={event => finishMarquee(event, true)}
                        onKeyDown={event => { if (event.key === "Escape" && !moveSubmittingRef.current) { marqueeRef.current = null; setMarquee(null); setSelectedIds(new Set()); } }}>
                        {documentLane === "ALL" ? (
                            <div className={viewMode === "GRID" ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-3" : "flex flex-col gap-2"}>
                                <DocumentFolderTile dropLane="TENDER_CORPUS" dropActive={dragLane === "TENDER_CORPUS"} name="Documenti gara" subtitle={`${activeCorpusDocuments.length} file · Corpus AI`} corpus viewMode={viewMode} onOpen={() => setDocumentLane("TENDER_CORPUS")} />
                                <DocumentFolderTile dropLane="WORKSPACE_REFERENCE" dropActive={dragLane === "WORKSPACE_REFERENCE"} name="Documenti workspace" subtitle={`${activeWorkspaceDocuments.length} file · ${folderViews.length} cartelle`} viewMode={viewMode} onOpen={() => setDocumentLane("WORKSPACE_REFERENCE")} />
                            </div>
                        ) : <>
                            {(documentLane === "WORKSPACE_REFERENCE" || selectedFolderId) && visibleFolders.length > 0 && (
                                <div className={viewMode === "GRID" ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-3" : "flex flex-col gap-2"}>
                                    {visibleFolders.map(folder => {
                                        const childCount = folderChildren(folderViews, folder.folderId).length;
                                        return <DocumentFolderTile key={folder.folderId} dropLane={folderLaneId(folder.folderId)} dropActive={dragLane === folderLaneId(folder.folderId)} folder={folder} name={folder.name} subtitle={`${folder.documentCount} file · ${childCount} sottocartelle`} viewMode={viewMode} readOnly={mutationLocked || uploading || Boolean(experienceBusy)} hasChildren={childCount > 0} onOpen={() => setDocumentLane(folderLaneId(folder.folderId))} onRename={() => setFolderDialog({ mode: "RENAME", folder })} onDelete={() => setFolderDialog({ mode: "DELETE", folder })} />;
                                    })}
                                </div>
                            )}
                            {activeDocuments.length > 0 ? (viewMode === "GRID" ? renderDocumentGrid(activeDocuments) : renderDocumentTable(activeDocuments)) : (!visibleFolders.length || documentLane === "TENDER_CORPUS" || documentLane === "ALL_FILES") && (
                                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-neutral-800 dark:text-neutral-400">{documentLane === "TENDER_CORPUS" ? "Nessun documento nel corpus AI." : "Nessun file in questa posizione."}</div>
                            )}
                        </>}
                        {documentLane === "ALL" && <p className="text-xs text-slate-500 dark:text-neutral-400">{totalActiveDocuments} file nella pratica. Apri una cartella oppure seleziona Tutti i file.</p>}
                        {marquee && <div aria-hidden="true" data-testid="mepa-document-selection-rectangle" className="pointer-events-none absolute z-10 !m-0 border border-sky-500 bg-sky-500/15" style={{ left: marquee.left, top: marquee.top, width: marquee.right - marquee.left, height: marquee.bottom - marquee.top }} />}
                    </div>
                </div>
            </Panel>
        </div>
    );
});
