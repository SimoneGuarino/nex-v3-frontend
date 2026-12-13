/**
 * Download client dell'export “richiesta fornitore”.
 *
 * Il FE si limita ad avviare il download e gestire il nome file; scope Buyer e campi esportabili sono decisi
 * esclusivamente da Orders. Non aggiungere qui filtri economici o buyerCode provenienti dalla UI: diventerebbero
 * un secondo modello autorizzativo non affidabile.
 */

import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";
import { downloadFile } from "utils/dwdFile";

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export interface DownloadSupplierRequestProps {
    abortController: AbortLike;
    user?: UserState | null;
    quotationId: string;
}

export interface DownloadSupplierRequestResult {
    filename: string;
}

const isObjectId = (value: unknown): value is string =>
    typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value.trim());

function getSignal(abortLike: AbortLike): AbortSignal | undefined {
    if (abortLike instanceof AbortController) return abortLike.signal;
    return abortLike.current?.signal;
}

function parseFilename(contentDisposition: string | null): string | null {
    if (!contentDisposition) return null;

    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1].trim());
        } catch {
            return utf8Match[1].trim();
        }
    }

    const quotedMatch = contentDisposition.match(/filename="([^"]+)"/i);
    if (quotedMatch?.[1]) return quotedMatch[1].trim();

    const plainMatch = contentDisposition.match(/filename=([^;]+)/i);
    return plainMatch?.[1]?.trim() ?? null;
}

async function readErrorMessage(response: Response): Promise<string> {
    const contentType = response.headers.get("content-type") ?? "";

    try {
        if (contentType.includes("application/json")) {
            const payload = await response.json() as { msg?: unknown; message?: unknown };
            if (typeof payload?.msg === "string" && payload.msg.trim()) return payload.msg.trim();
            if (typeof payload?.message === "string" && payload.message.trim()) return payload.message.trim();
        }

        const text = await response.text();
        if (text.trim()) return text.trim();
    } catch {
        // Il fallback generico sottostante evita di esporre dettagli tecnici non affidabili.
    }

    return "Errore durante la generazione della richiesta fornitore.";
}

/**
 * Scarica l'export XLSX supplier-facing della quotazione.
 *
 * Lo scope dei prodotti NON viene mai inviato dal client: il servizio Orders
 * determina lato server se applicare il codice buyer o il perimetro completo
 * Admin/Dev. In questo modo la UI non può ampliare il proprio perimetro dati.
 */
/**
 * Richiede il file binario supplier-facing e delega a `downloadFile` la materializzazione browser.
 * Non invia alcun buyer scope perché l'identità effettiva viene derivata dal token in Orders.
 */
export async function DownloadSupplierRequestAPI({
    abortController,
    user,
    quotationId,
}: DownloadSupplierRequestProps): Promise<DownloadSupplierRequestResult> {
    if (!user?.token) {
        throw new Error("Utente non autenticato.");
    }
    if (!isObjectId(quotationId)) {
        throw new Error("Id quotazione non valido.");
    }

    const base = import.meta.env.VITE_API_ORDER ?? "";
    const url = new URL(`${base}quotations/${quotationId}/export/supplier-request`);

    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Authorization: `Bearer ${user.token}`,
            Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json",
        },
        signal: getSignal(abortController),
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error(await readErrorMessage(response));
    }

    const blob = await response.blob();
    const filename = parseFilename(response.headers.get("Content-Disposition"))
        ?? `richiesta_fornitore_${quotationId}.xlsx`;

    await downloadFile(blob, filename);
    return { filename };
}
