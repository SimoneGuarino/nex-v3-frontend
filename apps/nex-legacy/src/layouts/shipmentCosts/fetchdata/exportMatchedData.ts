import {
    FetchFileData,
    type AbortRef,
    type FetchFileResult,
} from "examples/Fetch/FetchFileDataV2";
import { buildShippingCostsListParams, type ShippingCostsListQueryBase } from "./listShared";

interface ExportMatchedDataArgs {
    query?: ShippingCostsListQueryBase;
    abortRef?: AbortRef;
}

// I tre valori corrispondono ai soli dataset tabellari esportabili dal menu Download.
export type ShipmentCostsTableExportKind = "MATCHED" | "INTERNAL_UNMATCHED" | "ORPHAN_UNMATCHED";

// La mappa mantiene i path API espliciti e impedisce di costruirli da testo libero.
const SHIPMENT_COSTS_EXPORT_PATHS: Record<ShipmentCostsTableExportKind, string> = {
    // MATCHED conserva l'endpoint già disponibile prima dell'estensione.
    MATCHED: "shipping-costs/matched/export",
    // INTERNAL_UNMATCHED esporta esclusivamente gli ordini interni AS400.
    INTERNAL_UNMATCHED: "shipping-costs/internal-unmatched/export",
    // ORPHAN_UNMATCHED esporta esclusivamente le righe provenienti dai file fornitore.
    ORPHAN_UNMATCHED: "shipping-costs/orphan-unmatched/export",
};

// I segmenti producono fallback coerenti quando il proxy non espone Content-Disposition.
const SHIPMENT_COSTS_EXPORT_FILENAMES: Record<ShipmentCostsTableExportKind, string> = {
    // Il nome Matched resta compatibile con i download storici.
    MATCHED: "matched",
    // Il nome interno evita l'ambiguo supplier-unmatched legacy.
    INTERNAL_UNMATCHED: "ordini-interni-as400",
    // Il nome orphan coincide con la sezione Righe fornitore.
    ORPHAN_UNMATCHED: "righe-fornitore",
};

/** Costruisce l'URL verificabile di uno dei tre export tabellari. */
export function buildShipmentCostsExportUrl(
    // kind sceglie esclusivamente un path noto.
    kind: ShipmentCostsTableExportKind,
    // query contiene i filtri già applicati dalla pagina.
    query: ShippingCostsListQueryBase = {},
    // apiBase è iniettabile nei test e usa normalmente la configurazione React.
    apiBase = import.meta.env.VITE_API_LOGISTICS ?? ""
): string {
    // Le righe fornitore non possiedono il commerciale AS400 e replicano la lista escludendo quel filtro.
    const params = buildShippingCostsListParams(query, { allowAgentCode: kind !== "ORPHAN_UNMATCHED" });
    // Il path esplicito e i parametri normalizzati producono la chiamata finale.
    return `${apiBase}${SHIPMENT_COSTS_EXPORT_PATHS[kind]}?${params.toString()}`;
}

/** Costruisce il nome fallback senza sostituire quello autorevole restituito dal server. */
export function buildShipmentCostsExportFallbackFilename(
    // kind distingue chiaramente i tre file.
    kind: ShipmentCostsTableExportKind,
    // query aggiunge anno e mese soltanto quando disponibili.
    query: ShippingCostsListQueryBase = {}
): string {
    // I segmenti vuoti vengono rimossi per evitare doppi separatori.
    return ["shipping-costs", SHIPMENT_COSTS_EXPORT_FILENAMES[kind], query.year, query.month]
        // Boolean conserva anche valori numerici validi e rimuove null/stringhe vuote.
        .filter(Boolean)
        // Il trattino produce un nome leggibile su tutti i sistemi supportati.
        .join("-") + ".xlsx";
}

/** Richiede al backend il file completo relativo al dataset scelto. */
export function exportShipmentCostsTable({
    // kind seleziona endpoint e regole dei filtri applicabili.
    kind,
    // query mantiene il perimetro scelto dall'utente.
    query,
    // abortRef permette di annullare richieste obsolete o componenti smontati.
    abortRef,
}: ExportMatchedDataArgs & { kind: ShipmentCostsTableExportKind }): Promise<FetchFileResult> {
    // La costruzione dell'URL è condivisa con i test di contratto.
    const url = buildShipmentCostsExportUrl(kind, query);
    // FetchFileData gestisce autenticazione, errori JSON e risposta blob.
    return FetchFileData(url, {
        // Gli endpoint di export sono read-only.
        method: "GET",
        // La reference riceve il controller creato dalla funzione condivisa.
        abortRef,
        // Il risultato deve essere interpretato come file anche con proxy non standard.
        responseType: "blob",
    });
}

export function exportMatchedData({
    query,
    abortRef,
}: ExportMatchedDataArgs = {}): Promise<FetchFileResult> {
    // Il wrapper mantiene compatibilità con eventuali chiamanti storici.
    return exportShipmentCostsTable({ kind: "MATCHED", query, abortRef });
}

export function downloadExportMatchedFile(
    result: FetchFileResult,
    fallbackFilename: string = "shipping-costs-matched.xlsx"
): boolean {
    // Il wrapper storico delega al downloader condiviso senza cambiare il comportamento pubblico.
    return downloadShippingCostsExportFile(result, fallbackFilename);
}

/** Scarica un blob XLSX usando il filename backend o il fallback del dataset. */
export function downloadShippingCostsExportFile(
    // result distingue in modo sicuro una risposta file da un errore JSON.
    result: FetchFileResult,
    // fallbackFilename viene usato soltanto se Content-Disposition è assente.
    fallbackFilename: string
): boolean {
    // Una risposta non-blob non può essere scaricata come XLSX.
    if (result.kind !== "blob") return false;
    // L'URL temporaneo consente al browser di scaricare il buffer ricevuto.
    const blobUrl = window.URL.createObjectURL(result.blob);
    // L'anchor viene creato soltanto per il tempo necessario al click programmato.
    const link = document.createElement("a");
    // href collega l'anchor al blob locale.
    link.href = blobUrl;
    // Il filename server ha precedenza perché include il timestamp autorevole.
    link.download = result.filename || fallbackFilename;
    // Alcuni browser richiedono che l'elemento appartenga al documento.
    document.body.appendChild(link);
    // Il click avvia il download richiesto dall'utente.
    link.click();
    // L'elemento temporaneo non deve restare nel DOM.
    link.remove();
    // L'URL viene revocato dopo l'avvio per liberare memoria.
    window.URL.revokeObjectURL(blobUrl);
    // true conferma al chiamante che la risposta era effettivamente scaricabile.
    return true;
}
