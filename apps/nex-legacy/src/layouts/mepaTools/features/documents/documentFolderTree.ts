import type { MepaDocumentFolder } from "../../types";

export function folderChildren(folders: MepaDocumentFolder[], parentId: string | null): MepaDocumentFolder[] {
    const ids = new Set(folders.map(folder => folder.folderId));
    return folders.filter(folder => (folder.parentFolderId && ids.has(folder.parentFolderId) ? folder.parentFolderId : null) === parentId)
        .sort((a, b) => a.name.localeCompare(b.name, "it", { sensitivity: "base", numeric: true }));
}

export function folderBreadcrumb(folders: MepaDocumentFolder[], folderId: string | null): MepaDocumentFolder[] {
    const byId = new Map(folders.map(folder => [folder.folderId, folder]));
    const seen = new Set<string>();
    const path: MepaDocumentFolder[] = [];
    let id = folderId;
    while (id && !seen.has(id)) {
        const folder = byId.get(id);
        if (!folder) break;
        seen.add(id);
        path.unshift(folder);
        id = folder.parentFolderId ?? null;
    }
    return path;
}

export function folderPathLabel(folders: MepaDocumentFolder[], folderId: string): string {
    return folderBreadcrumb(folders, folderId).map(folder => folder.name).join(" / ");
}
