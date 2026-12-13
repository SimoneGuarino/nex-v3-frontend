import { FetchFileData, type AbortRef, type FetchFileResult } from "examples/Fetch/FetchFileDataV2";
// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————

type CreatePdfJobResponse = {
    jobId: string;
    status: "QUEUED";
};

type PdfJobStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";

type PdfJobResponse = {
    jobId: string;
    filename: string | null;
    status: PdfJobStatus;
    downloadPath: string | null;
};


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————

/**
 * Unisce una base URL e un percorso evitando slash doppi o mancanti.
 */
function joinUrl(base: string, path: string): string {
    return `${base.replace(/\/+$/, "")}/` + path.replace(/^\/+/, "");
}

/**
 * Attende prima di interrogare nuovamente lo stato del job.
 * L'attesa viene interrotta anche quando l'utente annulla la richiesta tramite l'AbortController già usato dalla pagina.
 */
function waitForNextPoll(milliseconds: number, abortRef?: AbortRef): Promise<void> {
    return new Promise((resolve, reject) => {
        const signal = abortRef?.current?.signal;

        if (signal?.aborted) {
            reject(new DOMException("Richiesta annullata", "AbortError"));
            return;
        }

        const onAbort = () => {
            clearTimeout(timer);

            reject(new DOMException("Richiesta annullata", "AbortError"));
        };

        const timer = window.setTimeout(() => {
            signal?.removeEventListener("abort", onAbort);

            resolve();
        }, milliseconds);

        signal?.addEventListener("abort", onAbort, { once: true });
    });
}


// ——————————————————————————————————————————————————————————
// MAIN FUNCTION
// ——————————————————————————————————————————————————————————

/**
 * Funzione condivisa dagli export PDF Promo/Listini e Magazzino per il download del PDF.
 *
 * 1. crea il job su Products;
 * 2. interroga Drive fino al completamento;
 * 3. scarica il PDF da Drive.
 */
export async function createAndDownloadPdfJob(createJobUrl: string, abortRef?: AbortRef): Promise<FetchFileResult> {
    const driveBase = import.meta.env.VITE_API_PDF_READER ?? "";

    /**
    * PRIMO PASSAGGIO
    * Products costruisce l'HTML e pubblica la richiesta.
    */
    const createResult = await FetchFileData<CreatePdfJobResponse>(createJobUrl, {
        method: "POST",
        abortRef,
        responseType: "json",
    });

    if (createResult.kind !== "json" || !createResult.json?.jobId) throw new Error("Il backend non ha restituito il job PDF");

    const jobId = createResult.json.jobId;

    /**
     * SECONDO PASSAGGIO
     * Il frontend interroga Drive, che restituisce:
     * - QUEUED finché non ha consumato l'evento;
     * - RUNNING durante la generazione con Puppeteer;
     * - COMPLETED quando il PDF è pronto;
     * - FAILED in caso di errore.
     */
    const maximumAttempts = 120;

    for (let attempt = 0; attempt < maximumAttempts; attempt += 1) {
        const statusUrl = joinUrl(driveBase, `pdf/generated/${encodeURIComponent(jobId)}/status`);

        const statusResult = await FetchFileData<PdfJobResponse>(statusUrl, {
            method: "GET",
            abortRef,
            responseType: "json",
        });

        if (statusResult.kind !== "json") throw new Error("Risposta dello stato PDF non valida");

        const job = statusResult.json;

        if (job.status === "FAILED") throw new Error("Generazione PDF non riuscita");

        if (job.status === "COMPLETED") {
            if (!job.downloadPath) throw new Error("Percorso del PDF non disponibile");

            const downloadUrl = joinUrl(driveBase, job.downloadPath);

            /**
            * La risposta finale è un Blob.
            * runPdfExport gestisce:
            * - Content-Type;
            * - nome del file;
            * - download;
            * - snackbar di errore.
            */
            return FetchFileData(downloadUrl, {
                method: "GET",
                abortRef,
                responseType: "blob",
            });
        }

        await waitForNextPoll(1_000, abortRef); // QUEUED e RUNNING continuano il polling.
    }

    throw new Error("Tempo massimo di generazione PDF superato");
}
