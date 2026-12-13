import { enqueueSnackbar } from "components/MessageBox";
import { useUserContext } from "context/UserContext";
// I tipi React descrivono reference e setter passati al runner condiviso dei download.
import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { downloadXlsxFromRows } from "utils/exportXlsx";
import { getCostiPerAgenteData, type CostiPerAgenteItem } from "../fetchdata/costiPerAgente";
import {
    buildShipmentCostsExportFallbackFilename,
    downloadShippingCostsExportFile,
    exportShipmentCostsTable,
    type ShipmentCostsTableExportKind,
} from "../fetchdata/exportMatchedData";
import { type ShipmentCostsFilters, toShippingCostsQuery } from "../filters";
import { toFiniteNumber } from "../fetchdata/kpiShared";

const AGENT_EXPORT_COLUMNS = [
    "Codice Agente",
    "Nome Agente",
    "Totale Fatturato",
    // "Totale Costo Stimato",
    "Totale Costo",
    "Totale Differenza",
] as const;

type AgentExportColumn = (typeof AGENT_EXPORT_COLUMNS)[number];
type AgentExportRow = Record<AgentExportColumn, string | number>;


/**
 * costruisce le righe per l'export in xlsx dei costi per agente
 * @param items 
 * @returns 
 */
function buildAgentExportRows(items: CostiPerAgenteItem[]): AgentExportRow[] {
    const rows: AgentExportRow[] = items.map((item) => ({
        "Codice Agente": String(item?.cod_agente ?? "").trim() || "-",
        "Nome Agente": String(item?.nome_agente ?? "").trim() || "-",
        "Totale Fatturato": toFiniteNumber(item?.totale_fatturato),
        // "Totale Costo Stimato": toFiniteNumber(item?.totale_costo_stimato),
        "Totale Costo": toFiniteNumber(item?.totale_costo_effettivo),
        "Totale Differenza": toFiniteNumber(item?.totale_differenza),
    }));

    const totals = rows.reduce(
        (acc, row) => ({
            totaleFatturato: acc.totaleFatturato + toFiniteNumber(row["Totale Fatturato"]),
            // totaleCostoStimato: acc.totaleCostoStimato + toFiniteNumber(row["Totale Costo Stimato"]),
            totaleCostoEffettivo: acc.totaleCostoEffettivo + toFiniteNumber(row["Totale Costo"]),
            totaleDifferenza: acc.totaleDifferenza + toFiniteNumber(row["Totale Differenza"]),
        }),
        {
            totaleFatturato: 0,
            // totaleCostoStimato: 0,
            totaleCostoEffettivo: 0,
            totaleDifferenza: 0,
        }
    );

    rows.push({
        "Codice Agente": "TOTALE",
        "Nome Agente": "",
        "Totale Fatturato": totals.totaleFatturato,
        // "Totale Costo Stimato": totals.totaleCostoStimato,
        "Totale Costo": totals.totaleCostoEffettivo,
        "Totale Differenza": totals.totaleDifferenza,
    });

    return rows;
}

interface UseShipmentCostsDownloadsArgs {
    appliedFilters: ShipmentCostsFilters;
    canAccessAgentResume: boolean;
}

interface UseShipmentCostsDownloadsResult {
    downloadingMatchedTable: boolean;
    // downloadingInternalUnmatchedTable controlla esclusivamente il download degli ordini AS400.
    downloadingInternalUnmatchedTable: boolean;
    // downloadingOrphanUnmatchedTable controlla la vista tecnica Righe fornitore.
    downloadingOrphanUnmatchedTable: boolean;
    downloadingAgentList: boolean;
    handleDownloadMatchedTable: () => Promise<void>;
    // handleDownloadInternalUnmatchedTable scarica l'intero risultato filtrato, non la pagina visibile.
    handleDownloadInternalUnmatchedTable: () => Promise<void>;
    // handleDownloadOrphanUnmatchedTable usa l'endpoint protetto dalla capability avanzata.
    handleDownloadOrphanUnmatchedTable: () => Promise<void>;
    handleDownloadAgentList: () => Promise<void>;
}

/**
 * hook usato per gestire il download in xlsx.
 * @param param0 
 * @returns 
 */
export function useShipmentCostsDownloads({
    appliedFilters,
    canAccessAgentResume,
}: UseShipmentCostsDownloadsArgs): UseShipmentCostsDownloadsResult {
    const [userContext] = useUserContext();
    const [downloadingMatchedTable, setDownloadingMatchedTable] = useState(false);//state di loading del download della lista dei matched
    // Lo stato separato evita che il download AS400 blocchi le altre opzioni del menu.
    const [downloadingInternalUnmatchedTable, setDownloadingInternalUnmatchedTable] = useState(false);
    // Lo stato orphan rende visibile il caricamento della sola azione Righe fornitore.
    const [downloadingOrphanUnmatchedTable, setDownloadingOrphanUnmatchedTable] = useState(false);
    const [downloadingAgentList, setDownloadingAgentList] = useState(false);//state di loading del download dei costi per agente
    const downloadMatchedTableAbortRef = useRef<AbortController | null>(null);
    // La reference interna protegge doppio click e unmount per l'export AS400.
    const downloadInternalUnmatchedAbortRef = useRef<AbortController | null>(null);
    // La reference orphan mantiene indipendente la richiesta della vista tecnica.
    const downloadOrphanUnmatchedAbortRef = useRef<AbortController | null>(null);
    const downloadAgentListAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        // Le reference vengono fotografate come oggetti stabili per consentire alla cleanup di leggere il controller corrente.
        const matchedAbortRef = downloadMatchedTableAbortRef;
        // La reference AS400 resta la stessa per tutta la vita dell'hook.
        const internalAbortRef = downloadInternalUnmatchedAbortRef;
        // La reference orphan resta la stessa anche quando cambia il suo valore current.
        const orphanAbortRef = downloadOrphanUnmatchedAbortRef;
        // La reference agenti completa l'annullamento di tutti i download disponibili.
        const agentAbortRef = downloadAgentListAbortRef;
        return () => {
            // Un download Matched pendente viene interrotto durante lo smontaggio.
            matchedAbortRef.current?.abort();
            // Una richiesta AS400 pendente viene annullata quando la pagina viene smontata.
            internalAbortRef.current?.abort();
            // Anche il download orphan non deve proseguire dopo l'uscita dalla pagina.
            orphanAbortRef.current?.abort();
            // La Lista agenti conserva il medesimo comportamento di cleanup.
            agentAbortRef.current?.abort();
        };
    }, []);

    // runTableDownload centralizza autenticazione, filtri, blob ed errori dei tre export tabellari.
    const runTableDownload = useCallback(async (
        // kind seleziona uno dei soli endpoint ammessi.
        kind: ShipmentCostsTableExportKind,
        // abortRef identifica la richiesta specifica e impedisce doppi click concorrenti.
        abortRef: MutableRefObject<AbortController | null>,
        // setDownloading aggiorna esclusivamente la voce corrispondente nel menu.
        setDownloading: Dispatch<SetStateAction<boolean>>,
        // errorLabel produce un messaggio comprensibile in base al dataset.
        errorLabel: string,
    ) => {
        // Una reference già valorizzata indica che lo stesso download è ancora in corso.
        if (abortRef.current) return;
        // Il token deve essere disponibile prima di contattare il backend.
        if (!userContext?.token) {
            // Il messaggio invita ad attendere senza simulare un errore dei dati.
            enqueueSnackbar("Attendere il completamento dell'autenticazione e riprovare.", {
                // Il titolo resta coerente con gli altri feedback della pagina.
                title: "Ops..",
                // warning distingue l'attesa da un fallimento server.
                type: "warning",
            });
            // Senza autenticazione il flusso termina prima di impostare il loading.
            return;
        }
        // Il loading viene mostrato soltanto dopo aver superato i controlli preliminari.
        setDownloading(true);
        try {
            // I filtri applicati vengono fotografati al momento del click.
            const query = toShippingCostsQuery(appliedFilters);
            // Il backend produce l'intero XLSX filtrato, senza dipendere dalle righe già caricate.
            const response = await exportShipmentCostsTable({
                // kind determina path e applicabilità del filtro commerciale.
                kind,
                // query mantiene anno, mese, ordine, fornitore e commerciale quando applicabile.
                query,
                // abortRef riceve il controller creato dalla funzione fetch condivisa.
                abortRef,
            });
            // Il fallback viene usato soltanto se il proxy rimuove il nome file backend.
            const fallbackFilename = buildShipmentCostsExportFallbackFilename(kind, query);
            // Il downloader restituisce false se il server non ha prodotto un blob.
            const downloaded = downloadShippingCostsExportFile(response, fallbackFilename);
            // Una risposta non scaricabile viene comunicata esplicitamente.
            if (!downloaded) {
                // Il messaggio non attribuisce erroneamente il problema a uno specifico filtro.
                enqueueSnackbar("Non e stato possibile generare il file di export.", {
                    // Il titolo resta coerente con il resto del modulo.
                    title: "Ops..",
                    // error indica che l'utente deve riprovare o contattare assistenza.
                    type: "error",
                });
            }
        } catch (error: any) {
            // Un abort intenzionale non deve apparire come errore all'utente.
            if (error?.name === "AbortError") return;
            // Il fallback nomina il dataset realmente richiesto.
            const fallbackMessage = `Sembra che ci sia stato un problema nel download di ${errorLabel}. Per favore contatta un tecnico.`;
            // Un messaggio backend leggibile ha precedenza sul fallback.
            const backendMessage = error?.message?.msg || error?.message || error?.msg || fallbackMessage;
            // Valori non testuali non devono raggiungere la snackbar.
            const message = typeof backendMessage === "string" ? backendMessage : fallbackMessage;
            // Il feedback resta visibile anche se il menu viene chiuso.
            enqueueSnackbar(message, {
                // Il titolo breve è quello già usato dagli altri download.
                title: "Ops..",
                // Il tipo error applica la semantica corretta.
                type: "error",
            });
        } finally {
            // La reference viene liberata anche in caso di risposta non valida.
            abortRef.current = null;
            // Il menu torna allo stato interattivo al termine del tentativo.
            setDownloading(false);
        }
    }, [appliedFilters, userContext?.token]);

    // Il callback Matched conserva la firma già usata dalla TopBar.
    const handleDownloadMatchedTable = useCallback(async () => {
        // Il runner riceve stato, reference e descrizione specifici.
        await runTableDownload("MATCHED", downloadMatchedTableAbortRef, setDownloadingMatchedTable, "della tabella Matched");
    }, [runTableDownload]);

    // Il callback interno scarica configurati e non configurati nello stesso foglio AS400.
    const handleDownloadInternalUnmatchedTable = useCallback(async () => {
        // Il runner applica tutti i filtri della tabella Ordini interni.
        await runTableDownload("INTERNAL_UNMATCHED", downloadInternalUnmatchedAbortRef, setDownloadingInternalUnmatchedTable, "degli Ordini interni AS400");
    }, [runTableDownload]);

    // Il callback orphan viene esposto soltanto agli utenti avanzati dalla TopBar.
    const handleDownloadOrphanUnmatchedTable = useCallback(async () => {
        // Il backend ripete comunque il controllo capability prima di leggere i dati.
        await runTableDownload("ORPHAN_UNMATCHED", downloadOrphanUnmatchedAbortRef, setDownloadingOrphanUnmatchedTable, "delle Righe fornitore");
    }, [runTableDownload]);

    const handleDownloadAgentList = useCallback(async () => {
        if (!canAccessAgentResume || downloadingAgentList) return;
        if (!userContext?.token) {
            enqueueSnackbar("Attendere il completamento dell'autenticazione e riprovare.", {
                title: "Ops..",
                type: "warning",
            });
            return;
        }

        downloadAgentListAbortRef.current?.abort();
        const abortController = new AbortController();
        downloadAgentListAbortRef.current = abortController;
        setDownloadingAgentList(true);

        try {
            const query = toShippingCostsQuery(appliedFilters);
            const response = await getCostiPerAgenteData({ query, abortController });
            if (abortController.signal.aborted) return;

            const items = Array.isArray(response?.items) ? response.items : [];
            if (items.length === 0) {
                enqueueSnackbar("Nessun dato disponibile per la lista agenti con i filtri correnti.", {
                    title: "Ops..",
                    type: "warning",
                });
                return;
            }

            const exportRows = buildAgentExportRows(items);
            const filenameBase = ["shipment-costs", "lista-agenti", query.year, query.month]
                .filter(Boolean)
                .join("-");

            downloadXlsxFromRows(exportRows, {
                columns: [...AGENT_EXPORT_COLUMNS],
                filenameBase,
                sheetName: "Lista Agenti",
                forcedTextCols: ["Codice Agente", "Nome Agente"],
            });
        } catch (error: any) {
            if (abortController.signal.aborted || error?.name === "AbortError") return;

            const fallbackMessage =
                "Sembra che ci sia stato un problema nel download della lista agenti. Per favore contatta un tecnico.";
            const backendMessage = error?.message?.msg || error?.message || error?.msg || fallbackMessage;
            const message = typeof backendMessage === "string" ? backendMessage : fallbackMessage;

            enqueueSnackbar(message, {
                title: "Ops..",
                type: "error",
            });
        } finally {
            if (downloadAgentListAbortRef.current === abortController) {
                downloadAgentListAbortRef.current = null;
                setDownloadingAgentList(false);
            }
        }
    }, [appliedFilters, canAccessAgentResume, downloadingAgentList, userContext?.token]);

    return {
        downloadingMatchedTable,
        // Lo stato AS400 aggiorna la relativa label nel menu.
        downloadingInternalUnmatchedTable,
        // Lo stato orphan aggiorna la relativa label nel menu.
        downloadingOrphanUnmatchedTable,
        downloadingAgentList,
        handleDownloadMatchedTable,
        // Il nuovo handler viene consumato dalla TopBar senza conoscere l'endpoint.
        handleDownloadInternalUnmatchedTable,
        // Il nuovo handler resta distinto per mantenere autorizzazione e messaggi corretti.
        handleDownloadOrphanUnmatchedTable,
        handleDownloadAgentList,
    };
}

