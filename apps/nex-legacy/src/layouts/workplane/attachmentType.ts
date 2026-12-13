export type WorkplaneAttachmentType = "pdf" | "image" | "document" | "spreadsheet" | "archive" | "other";

/** Display hint only. Does not change server-side content validation or preview eligibility. */
export function getWorkplaneAttachmentType(name: string, mime: string): WorkplaneAttachmentType {
    const contentType = (mime || "").toLowerCase().split(";")[0].trim();
    if (contentType === "application/pdf") return "pdf";
    if (contentType.startsWith("image/")) return "image";
    if (/^(application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.|application\/vnd\.oasis\.opendocument\.text|text\/plain)/.test(contentType)) return "document";
    if (/^(text\/csv|application\/(vnd\.ms-excel|vnd\.openxmlformats-officedocument\.spreadsheetml\.|vnd\.oasis\.opendocument\.spreadsheet))/.test(contentType)) return "spreadsheet";
    if (/^(application\/(zip|x-zip-compressed|x-rar-compressed|vnd\.rar|x-7z-compressed))/.test(contentType)) return "archive";
    const extension = (name || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
    if (extension === "pdf") return "pdf";
    if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(extension || "")) return "image";
    if (["doc", "docx", "odt", "txt", "rtf"].includes(extension || "")) return "document";
    if (["xls", "xlsx", "ods", "csv"].includes(extension || "")) return "spreadsheet";
    if (["zip", "rar", "7z", "tar", "gz"].includes(extension || "")) return "archive";
    return "other";
}