import { AbortRef } from "examples/Fetch/FetchFileData";
import { getAuthToken } from "utils/auth/authToken";

export type CartImportRejectedRow = { rowIndex: number; codice?: string; reason?: string };
export type CartImportPreviewItem = {
    productId: string;
    codice: string;
    descrizione: string;
    quantita: number;
    codice_buyer: string | null;
    matchedBy: "CodicePulito" | "CodiceProduttore" | "CodiceEAN";
    currentQuantity?: number;
    resultingQuantity?: number;
    operation?: "NEW" | "INCREMENT";
};

export type ImportFromFileSummary = {
    msg: string;
    isPreview?: boolean;
    alreadyImported?: boolean;
    reimported?: boolean;
    reimportAttemptId?: string;
    previewHash?: string;
    previewItems?: CartImportPreviewItem[];
    previewTruncated?: boolean;
    summary: {
        totalRows: number;
        validRows: number;
        importedCount: number;
        distinctProducts?: number;
        newProducts?: number;
        updatedProducts?: number;
        totalUnitsToAdd?: number;
        invalidRows: CartImportRejectedRow[];
        notFound: CartImportRejectedRow[];
        ambiguous?: CartImportRejectedRow[];
        missingBuyer?: Array<{ productId: string; codice: string }>;
        matchedBy?: { CodicePulito: number; CodiceProduttore: number; CodiceEAN: number };
        importedProductIds?: string[];
        bulkResult: { matched: number; modified: number; upserted: number };
    };
};

type Params = {
    quotationId: string;
    file: File;
    mode?: "preview" | "commit";
    expectedPreviewHash?: string;
    confirmReimport?: boolean;
    reimportAttemptId?: string;
    abortController: AbortRef;
    onComplete: (res: ImportFromFileSummary) => void;
    onError: (msg: string, code?: string) => void;
};

export async function UploadCartFromFileAPI({ quotationId, file, mode = "commit", expectedPreviewHash, confirmReimport, reimportAttemptId, abortController, onComplete, onError }: Params) {
    try {
        if (file.size > 2 * 1024 * 1024) {
            throw new Error("Il file supera il limite di 2 MB.");
        }
        if (!/\.(csv|xlsx|xls)$/i.test(file.name)) {
            throw new Error("Formato non supportato: scegliere CSV, XLS o XLSX.");
        }
        const formData = new FormData();
        formData.append("file", file);
        if (mode === "commit" && expectedPreviewHash) formData.append("expectedPreviewHash", expectedPreviewHash);
        if (mode === "commit" && confirmReimport) {
            if (!reimportAttemptId) throw new Error("Token di reimportazione mancante. Ripeti l'anteprima.");
            formData.append("confirmReimport", "true");
            formData.append("reimportAttemptId", reimportAttemptId);
        }

        const base = import.meta.env.VITE_API_ORDER ?? "";
        const url = new URL(`${base}quotations/${encodeURIComponent(quotationId)}/import/cart`);
        if (mode === "preview") url.searchParams.set("mode", "preview");
        const controller = new AbortController();
        abortController.current = controller;
        const token = getAuthToken();
        const response = await fetch(url.toString(), {
            method: "POST",
            body: formData,
            signal: controller.signal,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        const payload = await response.json().catch(() => null) as Partial<ImportFromFileSummary> | null;
        if (!response.ok) {
            const detail = (payload as any)?.msg;
            const failure = new Error(typeof detail === "string" && detail ? detail : `Importazione fallita (HTTP ${response.status}).`) as Error & { code?: string };
            const code = (payload as any)?.code;
            if (typeof code === "string") failure.code = code;
            throw failure;
        }
        if (!payload?.summary) throw new Error("Risposta importazione incompleta.");
        if (mode === "preview" && (!payload.isPreview || !payload.previewHash || (payload.alreadyImported && !payload.reimportAttemptId && (payload.summary?.distinctProducts ?? payload.summary?.importedCount ?? 0) > 0))) {
            throw new Error("Anteprima non supportata dal servizio Orders. Aggiornare il backend prima del frontend.");
        }
        onComplete(payload as ImportFromFileSummary);
    } catch (error: any) {
        onError(error?.name === "AbortError"
            ? "Operazione interrotta: l'anteprima non salva dati; dopo la conferma verificare il carrello."
            : error?.message || "Errore durante l'importazione.", error?.code);
    }
}

/** Esportazione locale delle righe scartate, senza esporre endpoint aggiuntivi. */
export function downloadCartImportRejectedRows(result: ImportFromFileSummary, filename = "scarti_importazione_quotazione.csv"): void {
    const rows = [
        ...(result.summary.invalidRows ?? []).map((row) => ({ ...row, esito: "NON_VALIDA", reason: row.reason ?? "Riga non valida" })),
        ...(result.summary.notFound ?? []).map((row) => ({ ...row, esito: "NON_TROVATO", reason: "Codice non trovato nel catalogo" })),
        ...(result.summary.ambiguous ?? []).map((row) => ({ ...row, esito: "AMBIGUO", reason: "Piu prodotti per lo stesso codice" })),
    ].sort((a, b) => a.rowIndex - b.rowIndex);
    // Neutralizza CSV formula injection in Excel per codici e descrizioni provenienti da file non fidati.
    const cell = (value: unknown) => {
        let text = String(value ?? "");
        if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
    };
    const lines = ["riga;codice;esito;motivo", ...rows.map((row) =>
        [row.rowIndex, row.codice ?? "", row.esito, row.reason].map(cell).join(";"))];
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}
