import type { MepaDocumentFolder, MepaWorkspaceDocumentScope } from "../../types";
import { folderPathLabel } from "./documentFolderTree";

export type DocumentUploadDestination = {
    folderId: string | null;
    name: string;
    scope: MepaWorkspaceDocumentScope;
};

/** null means a mixed view: the existing classification dialog chooses the scope. */
export function resolveDocumentDropDestination(lane: string, folders: MepaDocumentFolder[]): DocumentUploadDestination | null {
    if (lane === "TENDER_CORPUS") return { folderId: null, name: "Documenti gara", scope: "TENDER_CORPUS" };
    if (lane === "WORKSPACE_REFERENCE") return { folderId: null, name: "Documenti workspace", scope: "WORKSPACE_REFERENCE" };
    if (!lane.startsWith("FOLDER:")) return null;
    const folderId = lane.slice(7);
    const folder = folders.find(item => item.folderId === folderId);
    if (!folder || folder.active === false) return null;
    return { folderId, name: `Documenti workspace / ${folderPathLabel(folders, folderId)}`, scope: "WORKSPACE_REFERENCE" };
}

export function isFileDrag(transfer: Pick<DataTransfer, "types" | "files">): boolean {
    return Array.from(transfer.types ?? []).includes("Files") || Boolean(transfer.files?.length);
}

/** Never read file contents or start an upload during dragover. Only inspect entries on drop. */
export function readDroppedDocuments(transfer: Pick<DataTransfer, "files" | "items">): { files: File[]; directoriesRejected: boolean } {
    const items = Array.from(transfer.items ?? []).filter(item => item.kind === "file");
    if (!items.length) return { files: Array.from(transfer.files ?? []), directoriesRejected: false };
    let directoriesRejected = false;
    const files: File[] = [];
    for (const item of items) {
        let entry: FileSystemEntry | null = null;
        try { entry = item.webkitGetAsEntry?.() ?? null; } catch { /* browser does not expose entries */ }
        if (entry?.isDirectory) { directoriesRejected = true; continue; }
        const file = item.getAsFile();
        if (file) files.push(file);
    }
    // Some browsers expose an empty item projection but a populated FileList.
    return { files: files.length || directoriesRejected ? files : Array.from(transfer.files ?? []), directoriesRejected };
}
