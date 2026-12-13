import type {
    MepaTenderDocument,
    MepaWorkspaceDocumentCategory,
    MepaWorkspaceDocumentScope,
} from "../types";

export const WORKSPACE_DOCUMENT_CATEGORIES: Array<{ value: MepaWorkspaceDocumentCategory; label: string }> = [
    { value: "TENDER_OFFICIAL", label: "Documento ufficiale gara" },
    { value: "TECHNICAL", label: "Tecnico" },
    { value: "ADMINISTRATIVE", label: "Amministrativo" },
    { value: "ECONOMIC", label: "Economico" },
    { value: "CONTRACTUAL", label: "Contrattuale" },
    { value: "COMMUNICATION", label: "Comunicazione" },
    { value: "SUPPLIER", label: "Fornitore" },
    { value: "INTERNAL", label: "Interno" },
    { value: "OTHER", label: "Altro" },
];

export type MepaWorkspaceDocumentUploadSelection = {
    file: File;
    scope: MepaWorkspaceDocumentScope;
    category: MepaWorkspaceDocumentCategory;
    note?: string | null;
    folderId?: string | null;
};

export function resolveWorkspaceDocumentScope(document: Pick<MepaTenderDocument, "workspacePolicy"> | null | undefined): MepaWorkspaceDocumentScope {
    return document?.workspacePolicy?.scope === "WORKSPACE_REFERENCE" ? "WORKSPACE_REFERENCE" : "TENDER_CORPUS";
}

export function isTenderCorpusWorkspaceDocument(document: Pick<MepaTenderDocument, "workspacePolicy"> | null | undefined): boolean {
    return resolveWorkspaceDocumentScope(document) === "TENDER_CORPUS";
}

export function isWorkspaceReferenceDocument(document: Pick<MepaTenderDocument, "workspacePolicy"> | null | undefined): boolean {
    return !isTenderCorpusWorkspaceDocument(document);
}

export function workspaceDocumentCategoryLabel(category?: string | null): string {
    return WORKSPACE_DOCUMENT_CATEGORIES.find((item) => item.value === category)?.label ?? "Altro";
}

export function defaultWorkspaceUploadSelections(files: File[]): MepaWorkspaceDocumentUploadSelection[] {
    return files.map((file) => ({
        file,
        scope: "TENDER_CORPUS",
        category: "TENDER_OFFICIAL",
        note: null,
    }));
}

export function countWorkspaceDocumentLanes(documents: MepaTenderDocument[]) {
    return documents.reduce((acc, document) => {
        if (["DELETED", "SUPERSEDED"].includes(String(document.processingStatus ?? "").toUpperCase())) return acc;
        if (isWorkspaceReferenceDocument(document)) acc.workspace += 1;
        else acc.corpus += 1;
        return acc;
    }, { corpus: 0, workspace: 0 });
}
