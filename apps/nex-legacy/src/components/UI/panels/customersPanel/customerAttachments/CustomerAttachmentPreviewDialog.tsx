/**
 * FDDialog di anteprima per gli allegati cliente; contenuto sempre recuperato da Drive.
 * I documenti privati sono scaricati via Bearer token e mantenuti solo in memoria
 * del browser. Il viewer non richiede URL firmati o hosting pubblico.
 */

import React from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FiDownload, FiEye, FiX } from "react-icons/fi";
import type { CustomerAttachment } from "./api";
import { readCustomerAttachmentBlob, downloadCustomerAttachment } from "./api";
import { getCustomerAttachmentPreviewKind, previewObjectMime } from "./customerAttachmentPreview";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Input del dialog e discriminated union delle rappresentazioni in memoria.

/**
 * Il container gestisce l’apertura; questo componente gestisce caricamento e chiusura.
 */
type Props = {
    customerCode: string;
    item: CustomerAttachment;
    onClose: () => void;
};

/**
 * Stati esclusivi: URL temporaneo, testo limitato o griglie Excel parziali.
 */
type Preview =
    | { kind: "pdf" | "image"; url: string }
    | { kind: "text"; contents: string; truncated: boolean }
    | { kind: "spreadsheet"; sheets: string[]; tables: Record<string, string[][]> };

/** Anteprima privata: il file viene recuperato con la GET autenticata e non tramite una URL pubblica. */


// ——————————————————————————————————————————————————————————
// PREVIEW CONTROLLER
// ——————————————————————————————————————————————————————————
// Lifecycle locale indipendente dalla lista documenti.

/**
 * Renderizza l’anteprima più sicura disponibile; propone il download come fallback.
 * L’URL object viene revocato durante il cleanup del relativo effect.
 */
export function CustomerAttachmentPreviewDialog({ customerCode, item, onClose }: Props) {


// ——————————————————————————————————————————————————————————
// REACT STATE
// ——————————————————————————————————————————————————————————
// Separazione tra loading/error anteprima, foglio attivo e download originale.

/**
 * Payload renderizzabile; null se formato non supportato, in loading o in errore.
 */
    const [preview, setPreview] = React.useState<Preview | null>(null);
/**
 * Inizialmente true per evitare flash di contenuti della preview precedente.
 */
    const [loading, setLoading] = React.useState(true);
/**
 * Errore del recupero binario o della decodifica dell’anteprima.
 */
    const [error, setError] = React.useState("");
/**
 * Foglio Excel selezionato, resettato alla variazione del documento.
 */
    const [sheet, setSheet] = React.useState("");
/**
 * Stato indipendente della richiesta di download originale.
 */
    const [downloading, setDownloading] = React.useState(false);
    const [downloadError, setDownloadError] = React.useState("");


// ——————————————————————————————————————————————————————————
// EVENT HANDLERS
// ——————————————————————————————————————————————————————————
// Il download non chiude il dialog né rimpiazza la preview esistente.

/**
 * Avvia il download del file originale e gestisce il relativo feedback.
 */
    const downloadOriginal = async () => {
        setDownloading(true); setDownloadError("");
        try { await downloadCustomerAttachment(customerCode, item); }
        catch (reason: any) { setDownloadError(reason?.message ?? "Download non riuscito"); }
        finally { setDownloading(false); }
    };


// ——————————————————————————————————————————————————————————
// DERIVED PREVIEW KIND
// ——————————————————————————————————————————————————————————
// La allowlist estensione/MIME decide se richiedere i byte per visualizzazione.

    const kind = getCustomerAttachmentPreviewKind(item);



// ——————————————————————————————————————————————————————————
// ASYNC PREVIEW EFFECT & RESOURCE CLEANUP
// ——————————————————————————————————————————————————————————
// AbortController interrompe richieste obsolete; URL.revokeObjectURL libera i blob locali.

/**
 * Ricarica la preview per documento/cliente e ripulisce la risorsa all’unmount.
 */
    React.useEffect(() => {
        const controller = new AbortController();
        let objectUrl: string | null = null;
        setPreview(null); setError(""); setLoading(true); setSheet("");

        if (!kind) { setLoading(false); return () => controller.abort(); }
        (async () => {
            try {
                const blob = await readCustomerAttachmentBlob(customerCode, item.id, controller.signal);
                if (controller.signal.aborted) return;
                if (kind === "pdf" || kind === "image") {
                    const safeMime = previewObjectMime(item);
                    if (!safeMime) throw new Error("Formato non supportato");
                    objectUrl = URL.createObjectURL(blob.slice(0, blob.size, safeMime));
                    if (controller.signal.aborted) return;
                    setPreview({ kind, url: objectUrl });
                } else if (kind === "text") {
                    // Limite visivo: il file originale resta scaricabile senza troncamenti.
                    const limit = 512 * 1024;
                    const truncated = blob.size > limit;
                    const contents = await blob.slice(0, limit).text();
                    if (!controller.signal.aborted) setPreview({ kind: "text", contents, truncated });
                } else {
                    // La dipendenza XLSX e gia presente in NEX. Caricarla solo quando si apre Excel.
                    const XLSX = await import("xlsx");
                    if (controller.signal.aborted) return;
                    const workbook = XLSX.read(await blob.arrayBuffer(), {
                        type: "array", sheetRows: 101, cellHTML: false, bookVBA: false,
                    });
                    if (controller.signal.aborted) return;
                    const sheets = workbook.SheetNames.slice(0, 12);
                    const tables: Record<string, string[][]> = {};
                    sheets.forEach(name => {
                        const rows: unknown[][] = XLSX.utils.sheet_to_json(workbook.Sheets[name], {
                            header: 1, defval: "", raw: false, blankrows: false,
                        });
                        // I contenuti delle celle vengono renderizzati come testo React, mai HTML.
                        tables[name] = rows.slice(0, 100).map(row => row.slice(0, 16).map(value => String(value ?? "")));
                    });
                    setSheet(sheets[0] ?? "");
                    setPreview({ kind: "spreadsheet", sheets, tables });
                }
            } catch (reason: any) {
                if (!controller.signal.aborted) setError(reason?.message ?? "Impossibile aprire l'anteprima");
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        })();
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [customerCode, item.id, item.mimeType, item.originalName, kind]);



// ——————————————————————————————————————————————————————————
// KEYBOARD & DIALOG LIFECYCLE
// ——————————————————————————————————————————————————————————
// Escape chiude solo il viewer attivo, evitando che la Scheda Cliente intercetti l’evento.

    // Il pannello Cliente intercetta anch'esso Escape: la preview deve chiudersi da sola.
    React.useEffect(() => {
        const onEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault(); event.stopImmediatePropagation(); onClose();
        };
        document.addEventListener("keydown", onEscape, true);
        return () => document.removeEventListener("keydown", onEscape, true);
    }, [onClose]);



// ——————————————————————————————————————————————————————————
// DERIVED SHEET DATA & RENDER
// ——————————————————————————————————————————————————————————
// Massimi del viewer: porzione di testo e fogli Excel, senza alterare il file originale.

    const rows = preview?.kind === "spreadsheet" ? preview.tables[sheet] ?? [] : [];
    return (
        <FDDialog open onClose={onClose} size="full" className="!max-w-[1050px]" hideActions
            title={<span className="break-all text-base">Anteprima · {item.originalName}</span>} titleIcon={<FiEye size={16} />}>
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{item.originalName} · {(item.sizeBytes / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 })} KB</span>
                    <div className="flex gap-2">
                        <FDButton asMotion={false} size="xs" variant="outline" color="primary" radius="md"
                            className="!h-8 !px-2.5 !text-xs" icon={<FiDownload size={13} />}
                            disabled={downloading} loading={downloading} onClick={() => void downloadOriginal()}>Scarica originale</FDButton>
                        <FDButton asMotion={false} size="xs" variant="outline" color="neutral" radius="md"
                            className="!h-8 !px-2.5 !text-xs" icon={<FiX size={13} />}
                            onClick={onClose}>Chiudi</FDButton>
                    </div>
                </div>
                {/* ERROR STATES: download originale e caricamento preview sono operazioni indipendenti. */}
                {downloadError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-200">{downloadError}</p>}
                {loading && <div role="status" aria-live="polite" className="flex h-[45vh] items-center justify-center gap-3 text-sm text-neutral-500">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-sky-300 border-t-sky-600" /> Preparazione anteprima…
                </div>}
                {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
                {!loading && !error && !preview && (
                    <div className="rounded-xl border border-neutral-200 p-8 text-center text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                        L'anteprima di questo formato non è disponibile in NEX. Puoi scaricare il documento originale.
                    </div>
                )}
                {/* CONTENT RENDERERS: un solo viewer selezionato in base alla allowlist MIME/estensione. */}
                {preview?.kind === "pdf" && <iframe title={`Anteprima PDF · ${item.originalName}`} src={preview.url}
                    className="h-[65vh] min-h-[320px] w-full rounded-xl border border-neutral-200 bg-white dark:border-neutral-700" />}
                {preview?.kind === "image" && <div className="flex min-h-[280px] max-h-[65vh] items-center justify-center overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-950">
                    <img src={preview.url} alt={`Anteprima ${item.originalName}`} className="max-h-[60vh] max-w-full object-contain" />
                </div>}
                {preview?.kind === "text" && <div className="max-h-[65vh] overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-950">
                    {preview.truncated && <p className="mb-3 text-xs text-amber-700 dark:text-amber-300">Anteprima limitata ai primi 512 KB. Scarica l'originale per il documento completo.</p>}
                    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-5">{preview.contents}</pre>
                </div>}
                {preview?.kind === "spreadsheet" && <div className="space-y-2">
                    <div className="flex flex-wrap gap-1" aria-label="Fogli Excel">
                        {preview.sheets.map(name => <button key={name} type="button" onClick={() => setSheet(name)}
                            className={`rounded-md border px-2.5 py-1 text-xs ${sheet === name ? "border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-200" : "border-neutral-200 dark:border-neutral-700"}`}>{name}</button>)}
                    </div>
                    <p className="text-[11px] text-neutral-500">Anteprima parziale: massimo 100 righe e 16 colonne per foglio.</p>
                    <div className="max-h-[59vh] overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-700">
                        <table className="min-w-full border-collapse text-left text-xs">
                            <tbody>{rows.map((row, index) => <tr key={index} className="border-b border-neutral-100 dark:border-neutral-800">
                                <th scope="row" className="sticky left-0 bg-neutral-100 px-2 py-1.5 text-[10px] font-medium text-neutral-500 dark:bg-neutral-800">{index + 1}</th>
                                {row.map((cell, col) => <td key={col} className="max-w-64 border-l border-neutral-100 px-2 py-1.5 align-top dark:border-neutral-800">{cell}</td>)}
                            </tr>)}</tbody>
                        </table>
                        {rows.length === 0 && <p className="p-4 text-xs text-neutral-500">Nessun dato nel foglio.</p>}
                    </div>
                </div>}
            </div>
        </FDDialog>
    );
}
