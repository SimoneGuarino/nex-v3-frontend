import type { MepaDocumentFolder, MepaTenderDocument } from "../../types";
import { resolveDocumentDropDestination, type DocumentUploadDestination } from "./documentDropPolicy";

export const DOCUMENT_MOVE_MIME = "application/x-nex-workspace-document";
export type DocumentMoveSource = { tenderId: string; documentId: string; revision: number; folderId: string | null };

export function storedWorkspaceFolderId(doc: MepaTenderDocument): string | null {
    const id = String(doc.workspaceMetadata?.folderId ?? "").trim();
    return id && id !== "system:workspace" ? id : null;
}

/** Only persisted workspace documents can be dragged. Legacy corpus is denied by default. */
export function createDocumentMoveSource(doc: MepaTenderDocument, tenderId: string): DocumentMoveSource | null {
    const revision = Number(doc.workspaceMetadata?.revision ?? 0);
    if (!tenderId || doc.tenderId !== tenderId || !doc.documentId || doc.clientUpload ||
        doc.workspacePolicy?.scope !== "WORKSPACE_REFERENCE" || doc.processingStatus !== "STORED" ||
        !Number.isSafeInteger(revision) || revision < 0) return null;
    return { tenderId, documentId: doc.documentId, revision, folderId: storedWorkspaceFolderId(doc) };
}

export function isDocumentMoveDrag(transfer: Pick<DataTransfer, "types">): boolean {
    return Array.from(transfer.types ?? []).includes(DOCUMENT_MOVE_MIME);
}

export function resolveDocumentMoveDestination(source: DocumentMoveSource, lane: string, folders: MepaDocumentFolder[]): DocumentUploadDestination | null {
    const destination = resolveDocumentDropDestination(lane, folders);
    if (!destination || destination.scope !== "WORKSPACE_REFERENCE" || destination.folderId === source.folderId) return null;
    return destination;
}

/** Revalidate source identity and revision against the current view, never trust a serialized drag payload. */
export function resolveCurrentMoveDocument(source: DocumentMoveSource, tenderId: string, docs: MepaTenderDocument[]): MepaTenderDocument | null {
    if (source.tenderId !== tenderId) return null;
    const doc = docs.find(item => item.documentId === source.documentId);
    if (!doc) return null;
    const current = createDocumentMoveSource(doc, tenderId);
    return current && current.revision === source.revision && current.folderId === source.folderId ? doc : null;
}

export function documentMoveExitLanes(source: DocumentMoveSource, folders: MepaDocumentFolder[]): string[] {
    if (!source.folderId) return [];
    const parentId = folders.find(folder => folder.folderId === source.folderId && folder.active !== false)?.parentFolderId;
    const parentLane = parentId ? `FOLDER:${parentId}` : null;
    return ["WORKSPACE_REFERENCE", ...(parentLane && resolveDocumentMoveDestination(source, parentLane, folders) ? [parentLane] : [])];
}
