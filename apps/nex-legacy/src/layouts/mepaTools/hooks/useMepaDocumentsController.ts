import { MutableRefObject, useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import {
    confirmAndRebuildMepaTenderDocuments,
    deleteMepaTenderDocument,
    discardMepaTenderDocumentChanges,
    getMepaTenderDocuments,
    moveMepaTenderDocumentToFolder,
    uploadMepaTenderDocuments,
    type MepaTenderUploadDocumentPayload,
} from "../fetchData/mepaAi";
import type { MepaTenderDocument, MepaTenderDocumentsSummary, MepaTenderDocumentStatus } from "../types";
import { splitValidTenderDocumentFiles } from "../utils/tenderDocumentFiles";
import {
    isWorkspaceReferenceDocument,
    type MepaWorkspaceDocumentUploadSelection,
} from "../utils/workspaceDocuments";

/**
 * Creates a client-side document id for uploads.
 *
 * The backend still owns persistence, but a stable local id lets the upload
 * payload stay deterministic and traceable before the document is processed.
 */
function createDocumentId(): string {
    const randomId = typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    return `doc-${randomId}`;
}

/** Reads one browser File as DataURL for the current service-ai base64 contract. */
function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

type UploadDraft = {
    documentId: string;
    file: File;
    startedAt: number;
    selection: MepaWorkspaceDocumentUploadSelection;
};

type UploadPhase = "QUEUED" | "READING" | "UPLOADING" | "STAGING" | "FAILED";

function phaseToProcessingStatus(phase: UploadPhase): MepaTenderDocumentStatus {
    if (phase === "QUEUED") return "CLIENT_QUEUED";
    if (phase === "READING") return "CLIENT_READING";
    if (phase === "UPLOADING") return "CLIENT_UPLOADING";
    if (phase === "STAGING") return "CLIENT_STAGING";
    return "FAILED";
}

function phaseLabel(phase: UploadPhase): string {
    if (phase === "QUEUED") return "In coda upload";
    if (phase === "READING") return "Preparazione file";
    if (phase === "UPLOADING") return "Upload ed elaborazione service-ai";
    if (phase === "STAGING") return "Salvataggio nel set documentale";
    return "Upload non riuscito";
}

function buildOptimisticDocument(tenderId: string, draft: UploadDraft): MepaTenderDocument {
    const now = new Date(draft.startedAt).toISOString();
    return {
        tenderId,
        documentId: draft.documentId,
        documentTitle: draft.file.name,
        originalFileName: draft.file.name,
        documentType: "GARA_UPLOAD",
        mimeType: draft.file.type || "application/octet-stream",
        sizeBytes: draft.file.size,
        version: 1,
        processingStatus: "CLIENT_QUEUED",
        workspacePolicy: {
            version: "mepa-workspace-document-policy-v1",
            scope: draft.selection.scope,
            category: draft.selection.category,
            classifiedAt: now,
            note: draft.selection.note ?? null,
        },
        workspaceMetadata: draft.selection.scope === "WORKSPACE_REFERENCE" && draft.selection.folderId ? { folderId: draft.selection.folderId, revision: 0 } : null,
        aiIncluded: draft.selection.scope === "TENDER_CORPUS",
        chunkCount: 0,
        processedByAgents: false,
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
        clientUpload: {
            phase: "QUEUED",
            progress: 1,
            phaseLabel: phaseLabel("QUEUED"),
            startedAt: now,
            updatedAt: now,
            totalBytes: draft.file.size,
            elapsedMs: 0,
            estimatedRemainingMs: estimateUploadDurationMs([draft.file]),
        },
    };
}

function estimateUploadDurationMs(files: File[]): number {
    const totalBytes = files.reduce((sum, file) => sum + Number(file.size ?? 0), 0);
    const totalMb = totalBytes / (1024 * 1024);
    // The current backend receives base64 JSON and performs parsing/indexing before answering.
    // Use a conservative cap so the UI communicates progress without pretending to know exact
    // network throughput or Docling runtime.
    const seconds = Math.max(25, Math.min(240, 30 + totalMb * 28));
    return seconds * 1000;
}

function clampProgress(value: number): number {
    return Math.max(1, Math.min(99, Math.round(value)));
}

function updateOptimisticDocuments(
    setTenderDocuments: Dispatch<SetStateAction<MepaTenderDocument[]>>,
    documentIds: string[],
    phase: UploadPhase,
    progress: number,
    options?: { elapsedMs?: number; estimatedRemainingMs?: number; error?: string | null }
) {
    const ids = new Set(documentIds);
    const updatedAt = new Date().toISOString();
    setTenderDocuments((current) => current.map((doc) => {
        if (!ids.has(String(doc.documentId))) return doc;
        return {
            ...doc,
            processingStatus: phaseToProcessingStatus(phase),
            updatedAt,
            extraction: options?.error ? { ...(doc.extraction ?? {}), error: options.error } : doc.extraction,
            clientUpload: {
                ...(doc.clientUpload ?? {
                    startedAt: updatedAt,
                    totalBytes: Number(doc.sizeBytes ?? 0),
                }),
                phase,
                progress: clampProgress(progress),
                phaseLabel: phaseLabel(phase),
                updatedAt,
                elapsedMs: options?.elapsedMs,
                estimatedRemainingMs: options?.estimatedRemainingMs,
            },
        } as MepaTenderDocument;
    }));
}

/**
 * Builds the upload payload expected by service-ai.
 *
 * This function intentionally performs heavy file conversion outside the React
 * component tree, making the controller easier to test and keeping the route
 * container free from low-level browser FileReader details.
 */
async function buildUploadDocumentsPayload(
    drafts: UploadDraft[],
    onProgress?: (documentId: string, phase: UploadPhase, progress: number) => void,
): Promise<MepaTenderUploadDocumentPayload[]> {
    const payload: MepaTenderUploadDocumentPayload[] = [];
    const total = Math.max(1, drafts.length);

    /**
     * Files are intentionally processed sequentially.
     *
     * The current service-ai contract still expects base64 payloads. Reading all selected
     * files in parallel would multiply browser memory usage because every file exists as
     * File, DataURL and JSON string at the same time. Sequential conversion keeps the UI
     * much safer on laptops and mobile devices until the backend supports multipart or
     * signed uploads.
     */
    for (let index = 0; index < drafts.length; index += 1) {
        const draft = drafts[index];
        onProgress?.(draft.documentId, "READING", 4 + (index / total) * 12);
        const rawFileBase64 = await readFileAsDataUrl(draft.file);
        payload.push({
            documentId: draft.documentId,
            documentTitle: draft.file.name,
            documentType: "GARA_UPLOAD",
            fileName: draft.file.name,
            mimeType: draft.file.type || "application/octet-stream",
            rawFileBase64,
            workspacePolicy: {
                scope: draft.selection.scope,
                category: draft.selection.category,
                note: draft.selection.note ?? null,
            },
        });
        onProgress?.(draft.documentId, "READING", 8 + ((index + 1) / total) * 12);
    }

    return payload;
}

/**
 * Owns the document list/upload/delete lifecycle for the selected MEPA tender.
 *
 * The controller receives setters for the shared workspace document read model
 * because the same state is consumed by Overview and Documents tab.
 */
export function useMepaDocumentsController(params: {
    abortController: MutableRefObject<AbortController | null>;
    tenderId: string | undefined;
    setLoading: (loading: string | null) => void;
    setTenderDocuments: Dispatch<SetStateAction<MepaTenderDocument[]>>;
    setTenderDocumentsSummary: Dispatch<SetStateAction<MepaTenderDocumentsSummary | null>>;
    refreshWorkspaceData: (tenderId?: string, options?: { force?: boolean }) => Promise<void> | void;
}) {
    const {
        abortController,
        tenderId,
        setLoading,
        setTenderDocuments,
        setTenderDocumentsSummary,
        refreshWorkspaceData,
    } = params;

    /** Loads documents and their summary counters for the active tender. */
    const loadDocuments = useCallback(async () => {
        if (!tenderId) return;
        try {
            setLoading("documents");
            const res = await getMepaTenderDocuments({ abortController, tenderId });
            setTenderDocuments(res?.data?.documents ?? []);
            setTenderDocumentsSummary(res?.data?.summary ?? null);
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco a caricare i documenti della gara.", { variant: "warning" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, setLoading, setTenderDocuments, setTenderDocumentsSummary, tenderId]);

    /**
     * Uploads user-selected files and forces workspace re-hydration afterwards.
     *
     * The forced refresh is required because upload processing can update not
     * only the document list, but also readiness, chunks and agent status.
     */
    const uploadWorkspaceDocuments = useCallback(async (selections: MepaWorkspaceDocumentUploadSelection[]) => {
        if (!tenderId || !selections.length) return;
        const { validFiles, warnings } = splitValidTenderDocumentFiles(selections.map((selection) => selection.file));
        warnings.forEach((warning) => enqueueSnackbar?.(warning, { variant: "warning" } as any));
        if (!validFiles.length) return;

        const validSet = new Set(validFiles);
        const validSelections = selections.filter((selection) => validSet.has(selection.file));
        const startedAt = Date.now();
        const drafts: UploadDraft[] = validSelections.map((selection) => ({
            documentId: createDocumentId(),
            file: selection.file,
            startedAt,
            selection,
        }));
        const documentIds = drafts.map((draft) => draft.documentId);
        const corpusCount = drafts.filter((draft) => draft.selection.scope === "TENDER_CORPUS").length;
        const workspaceCount = drafts.length - corpusCount;
        const estimatedDurationMs = estimateUploadDurationMs(validFiles);
        let progressTimer: ReturnType<typeof setInterval> | null = null;

        try {
            setLoading("documents-upload");
            setTenderDocuments((current) => [
                ...current.filter((doc) => !documentIds.includes(String(doc.documentId))),
                ...drafts.map((draft) => buildOptimisticDocument(tenderId, draft)),
            ]);
            setTenderDocumentsSummary((current) => current ? {
                ...current,
                processing: Number(current.processing ?? 0) + corpusCount,
                stale: Boolean(current.stale || corpusCount > 0),
                dirty: Boolean(current.dirty || corpusCount > 0),
                workspace: {
                    ...(current.workspace ?? { total: 0 }),
                    total: Number(current.workspace?.total ?? 0) + workspaceCount,
                },
            } : current);

            const documents = await buildUploadDocumentsPayload(drafts, (documentId, phase, progress) => {
                updateOptimisticDocuments(setTenderDocuments, [documentId], phase, progress);
            });

            progressTimer = setInterval(() => {
                const elapsedMs = Date.now() - startedAt;
                const progress = 20 + Math.min(74, (elapsedMs / estimatedDurationMs) * 74);
                const estimatedRemainingMs = Math.max(0, estimatedDurationMs - elapsedMs);
                updateOptimisticDocuments(setTenderDocuments, documentIds, "UPLOADING", progress, {
                    elapsedMs,
                    estimatedRemainingMs,
                });
            }, 750);

            updateOptimisticDocuments(setTenderDocuments, documentIds, "UPLOADING", 20, { elapsedMs: Date.now() - startedAt, estimatedRemainingMs: estimatedDurationMs });
            const res = await uploadMepaTenderDocuments({ abortController, tenderId, documents, forceRebuild: true, stageOnly: true });
            if (progressTimer) clearInterval(progressTimer);
            progressTimer = null;
            updateOptimisticDocuments(setTenderDocuments, documentIds, "STAGING", 98, { elapsedMs: Date.now() - startedAt, estimatedRemainingMs: 0 });
            setTenderDocuments(res?.data?.documents ?? []);
            setTenderDocumentsSummary(res?.data?.summary ?? null);

            const folderDrafts = drafts.filter(draft => draft.selection.scope === "WORKSPACE_REFERENCE" && draft.selection.folderId);
            if (folderDrafts.length) {
                let failedMoves = 0;
                // Upload is already durable. A folder-assignment failure must not mark the upload itself failed.
                for (const draft of folderDrafts) {
                    try {
                        const saved = (res?.data?.documents as MepaTenderDocument[] | undefined)?.find(doc => doc.documentId === draft.documentId);
                        if (!saved || !isWorkspaceReferenceDocument(saved)) throw new Error("Documento caricato non identificato");
                        await moveMepaTenderDocumentToFolder({ abortController, tenderId, documentId: saved.documentId, folderId: draft.selection.folderId ?? null, expectedRevision: Number(saved.workspaceMetadata?.revision ?? 0) });
                    } catch (error) { console.error(error); failedMoves += 1; }
                }
                try {
                    const refreshed = await getMepaTenderDocuments({ abortController, tenderId });
                    setTenderDocuments(refreshed.data.documents);
                    setTenderDocumentsSummary(refreshed.data.summary);
                } catch (error) {
                    console.error(error);
                    enqueueSnackbar?.("File caricati. Aggiorna la vista per verificare le assegnazioni alle cartelle.", { variant: "warning" } as any);
                }
                if (failedMoves) enqueueSnackbar?.(`${failedMoves} file caricati ma non assegnati alla cartella scelta. Verifica Documenti workspace e riprova lo spostamento.`, { variant: "warning" } as any);
            }

            if (corpusCount > 0 && workspaceCount > 0) {
                enqueueSnackbar?.(`${corpusCount} documento/i aggiunti al corpus AI e ${workspaceCount} archiviati nel workspace. Conferma per rielaborare la gara.`, { variant: "info" } as any);
            } else if (corpusCount > 0) {
                enqueueSnackbar?.(`${corpusCount} documento/i aggiunti al set documentale. Conferma per rielaborare la gara.`, { variant: "info" } as any);
            } else {
                enqueueSnackbar?.(`${workspaceCount} documento/i archiviati nel workspace senza modificare l'analisi AI.`, { variant: "success" } as any);
            }

            if (corpusCount > 0) await refreshWorkspaceData(tenderId, { force: true });
        } catch (error: any) {
            if (progressTimer) clearInterval(progressTimer);
            console.error(error);
            updateOptimisticDocuments(setTenderDocuments, documentIds, "FAILED", 100, {
                elapsedMs: Date.now() - startedAt,
                estimatedRemainingMs: 0,
                error: error?.message ?? "Upload documenti non riuscito.",
            });
            enqueueSnackbar?.("Upload documenti non riuscito. Verifica dimensione file e service-ai.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, refreshWorkspaceData, setLoading, setTenderDocuments, setTenderDocumentsSummary, tenderId]);

    /** Deletes a document and reconciles both local document state and workspace status. */
    const deleteWorkspaceDocument = useCallback(async (documentId: string) => {
        if (!tenderId || !documentId) return;
        try {
            setLoading(`document-delete-${documentId}`);
            const res = await deleteMepaTenderDocument({ abortController, tenderId, documentId });
            setTenderDocuments(res?.data?.documents ?? []);
            setTenderDocumentsSummary(res?.data?.summary ?? null);
            const deletedDocument = res?.data?.deleted;
            if (isWorkspaceReferenceDocument(deletedDocument)) {
                enqueueSnackbar?.("Documento workspace eliminato. L'analisi AI non è stata modificata.", { variant: "success" } as any);
            } else {
                enqueueSnackbar?.("Documento marcato per eliminazione. Conferma le modifiche per rielaborare la gara.", { variant: "info" } as any);
                await refreshWorkspaceData(tenderId, { force: true });
            }
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco a eliminare il documento selezionato.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, refreshWorkspaceData, setLoading, setTenderDocuments, setTenderDocumentsSummary, tenderId]);

    /** Discards staged upload/delete operations and restores the last confirmed set. */
    const discardDocumentChanges = useCallback(async () => {
        if (!tenderId) return;
        try {
            setLoading("documents-discard");
            const res = await discardMepaTenderDocumentChanges({ abortController, tenderId });
            setTenderDocuments(res?.data?.documents ?? []);
            setTenderDocumentsSummary(res?.data?.summary ?? null);
            enqueueSnackbar?.("Modifiche ai documenti annullate.", { variant: "success" } as any);
            await refreshWorkspaceData(tenderId, { force: true });
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Non riesco ad annullare le modifiche documentali.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, refreshWorkspaceData, setLoading, setTenderDocuments, setTenderDocumentsSummary, tenderId]);

    /** Applies staged changes and triggers the controlled full AI/RAG rebuild. */
    const confirmAndRebuildDocuments = useCallback(async () => {
        if (!tenderId) return;
        try {
            setLoading("documents-confirm-rebuild");
            const res = await confirmAndRebuildMepaTenderDocuments({ abortController, tenderId });
            setTenderDocuments(res?.data?.documents ?? []);
            setTenderDocumentsSummary(res?.data?.summary ?? null);
            enqueueSnackbar?.("Set documentale confermato. La gara è stata rielaborata dagli agent.", { variant: "success" } as any);
            await refreshWorkspaceData(tenderId, { force: true });
        } catch (error) {
            console.error(error);
            enqueueSnackbar?.("Rielaborazione documentale non riuscita. Verifica i log del service-ai.", { variant: "error" } as any);
        } finally {
            setLoading(null);
        }
    }, [abortController, refreshWorkspaceData, setLoading, setTenderDocuments, setTenderDocumentsSummary, tenderId]);

    return {
        loadDocuments,
        uploadWorkspaceDocuments,
        deleteWorkspaceDocument,
        discardDocumentChanges,
        confirmAndRebuildDocuments,
    };
}
