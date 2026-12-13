import { workplaneApi } from "./api";
import type { WorkplaneAttachment } from "./types";

export type WorkplanePreviewKind = "pdf" | "image";
export type OpenedAttachmentPreview = { kind: WorkplanePreviewKind; url: string };

/** Only MIME values verified and persisted by Logistics may be displayed inline. */
export function getAttachmentPreviewFormat(mime: string): { kind: WorkplanePreviewKind; mime: string } | null {
    switch (mime.trim().toLowerCase()) {
        case "application/pdf": return { kind: "pdf", mime: "application/pdf" };
        case "image/png": return { kind: "image", mime: "image/png" };
        case "image/jpeg": return { kind: "image", mime: "image/jpeg" };
        default: return null;
    }
}

/** Use the normal authenticated download route; never expose storage keys or static paths. */
export async function openAttachmentPreview(
    attachment: Pick<WorkplaneAttachment, "id" | "mime">,
    signal: AbortSignal,
): Promise<OpenedAttachmentPreview | null> {
    const format = getAttachmentPreviewFormat(attachment.mime);
    if (!format) throw new Error("Anteprima non disponibile per questo formato. Scarica il file originale.");

    // The API intentionally returns application/octet-stream + Content-Disposition: attachment.
    // Re-type the temporary in-memory Blob using the server-verified MIME, not the filename.
    const downloaded = await workplaneApi.downloadAttachment(attachment.id, signal);
    if (signal.aborted) return null;
    const url = URL.createObjectURL(downloaded.slice(0, downloaded.size, format.mime));
    if (signal.aborted) {
        URL.revokeObjectURL(url);
        return null;
    }
    return { kind: format.kind, url };
}
