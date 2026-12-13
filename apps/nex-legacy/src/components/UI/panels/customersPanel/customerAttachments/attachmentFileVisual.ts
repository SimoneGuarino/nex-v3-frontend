/**
 * Classificazione puramente estetica del tipo di documento per icona e colore.
 * Non sostituisce i controlli MIME/magic bytes del backend e non autorizza alcun formato.
 */

/** Classificazione puramente visuale: il backend resta la fonte dei formati consentiti. */


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Famiglie visuali mostrate nel riepilogo e nei filtri.

export type CustomerAttachmentFileKind =
    | "pdf" | "word" | "spreadsheet" | "image" | "text"
    | "presentation" | "archive" | "other";



// ——————————————————————————————————————————————————————————
// FILE EXTENSION RESOLUTION
// ——————————————————————————————————————————————————————————
// La logica resta deterministica e indipendente dalla formattazione del nome.

/**
 * Associa un nome file a una famiglia grafica tramite estensione normalizzata.
 * Per estensioni sconosciute restituisce other, senza dedurre il MIME reale.
 */
export function getCustomerAttachmentFileKind(filename: string): CustomerAttachmentFileKind {
    const extension = String(filename ?? "").split(".").pop()?.trim().toLowerCase() ?? "";
    if (extension === "pdf") return "pdf";
    if (extension === "doc" || extension === "docx") return "word";
    if (extension === "xls" || extension === "xlsx" || extension === "csv") return "spreadsheet";
    if (["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(extension)) return "image";
    if (["txt", "md", "log"].includes(extension)) return "text";
    if (extension === "ppt" || extension === "pptx") return "presentation";
    if (["zip", "rar", "7z"].includes(extension)) return "archive";
    return "other";
}
