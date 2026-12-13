/**
 * Regole di eleggibilità per anteprime private nel browser.
 * NEX usa i metadati forniti da Drive per decidere il viewer: non invia documenti
 * a servizi esterni e non renderizza HTML/SVG eventualmente allegati.
 */

import type { CustomerAttachment } from "./api";

/** Formati gestibili localmente: niente viewer pubblici/esterni per file riservati. */


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Viewer disponibili: documento PDF, immagine, testo, foglio di calcolo.

export type CustomerAttachmentPreviewKind = "pdf" | "image" | "text" | "spreadsheet";



// ——————————————————————————————————————————————————————————
// NORMALIZATION HELPERS
// ——————————————————————————————————————————————————————————
// Separazione delle informazioni MIME e dell’estensione senza side effect.

/**
 * Rimuove eventuali parametri MIME (es. charset) e normalizza il valore.
 */
const normalizedMime = (value: string): string => String(value || "").split(";")[0].trim().toLowerCase();
/**
 * Estrae in modo difensivo l’estensione dall’originalName.
 */
const extensionOf = (name: string): string => String(name || "").split(".").pop()?.toLowerCase() ?? "";

/** Verifica congiuntamente estensione e MIME persistito. Non tentare di renderizzare HTML/SVG. */


// ——————————————————————————————————————————————————————————
// PREVIEW ELIGIBILITY
// ——————————————————————————————————————————————————————————
// Applica allowlist congiunta estensione/MIME prima di scegliere il renderer.

/**
 * Seleziona il tipo di anteprima o null quando non supportato.
 * La scelta non è una validazione dei byte: la sicurezza di upload resta server-side.
 */
export function getCustomerAttachmentPreviewKind(
    item: Pick<CustomerAttachment, "originalName" | "mimeType">,
): CustomerAttachmentPreviewKind | null {
    const ext = extensionOf(item.originalName);
    const mime = normalizedMime(item.mimeType);
    if (ext === "pdf" && mime === "application/pdf") return "pdf";
    if (ext === "png" && mime === "image/png") return "image";
    if (["jpg", "jpeg"].includes(ext) && mime === "image/jpeg") return "image";
    if (ext === "txt" && mime === "text/plain") return "text";
    if (ext === "csv" && ["text/csv", "text/plain", "application/vnd.ms-excel"].includes(mime)) return "text";
    if (ext === "xlsx" && mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") return "spreadsheet";
    if (ext === "xls" && mime === "application/vnd.ms-excel") return "spreadsheet";
    return null;
}

/** Consente il rendering sicuro nel browser: MIME fissato, mai derivato da HTML inviato dall'utente. */
/**
 * Restituisce il MIME consentito per la creazione di URL blob di PDF/immagini.
 * Non accetta tipi attivi o eseguibili come text/html e image/svg+xml.
 */
export function previewObjectMime(item: Pick<CustomerAttachment, "originalName" | "mimeType">): string | null {
    const kind = getCustomerAttachmentPreviewKind(item);
    if (kind === "pdf") return "application/pdf";
    if (kind === "image") return normalizedMime(item.mimeType);
    return null;
}
