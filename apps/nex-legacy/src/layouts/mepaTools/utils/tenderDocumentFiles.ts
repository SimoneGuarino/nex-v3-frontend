export const TENDER_DOCUMENT_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

/**
 * File types supported by the current MEPA ingestion pipeline.
 *
 * The list intentionally excludes legacy binary .doc files: they are not safely
 * parseable with the deterministic server-side adapter used by service-ai.
 * Users should convert those documents to PDF or DOCX before upload.
 */
export const TENDER_DOCUMENT_ALLOWED_EXTENSIONS = ["pdf", "docx", "xlsx", "xls", "csv", "txt", "xml", "json", "zip"] as const;

export const TENDER_DOCUMENT_ACCEPT = [
    ".pdf",
    ".docx",
    ".xlsx",
    ".xls",
    ".csv",
    ".txt",
    ".xml",
    ".json",
    ".zip",
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "text/csv",
    "text/plain",
    "application/xml",
    "text/xml",
    "application/json",
    "application/zip",
] as const;

export function getTenderDocumentExtension(fileName: string): string {
    const match = String(fileName ?? "").toLowerCase().match(/\.([a-z0-9]+)$/);
    return match?.[1] ?? "";
}

export function isSupportedTenderDocumentFile(file: File): boolean {
    const extension = getTenderDocumentExtension(file.name);
    return (TENDER_DOCUMENT_ALLOWED_EXTENSIONS as readonly string[]).includes(extension);
}

export function validateTenderDocumentFile(file: File): string | null {
    if (!isSupportedTenderDocumentFile(file)) {
        const extension = getTenderDocumentExtension(file.name);
        if (extension === "doc") return `${file.name}: formato DOC legacy non supportato. Converti il file in PDF o DOCX.`;
        return `${file.name}: formato non supportato. Formati ammessi: ${TENDER_DOCUMENT_ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(", ")}.`;
    }
    if (file.size > TENDER_DOCUMENT_MAX_FILE_SIZE_BYTES) {
        return `${file.name}: supera il limite temporaneo di 25MB/file.`;
    }
    return null;
}

export function splitValidTenderDocumentFiles(files: File[]): { validFiles: File[]; warnings: string[] } {
    const validFiles: File[] = [];
    const warnings: string[] = [];
    for (const file of files) {
        const warning = validateTenderDocumentFile(file);
        if (warning) warnings.push(warning);
        else validFiles.push(file);
    }
    return { validFiles, warnings };
}
