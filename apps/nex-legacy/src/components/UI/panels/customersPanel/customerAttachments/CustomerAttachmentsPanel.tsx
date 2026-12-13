/**
 * Container operativo del dominio Allegati Cliente per React NEX.
 * Orchestra ricerca e paginazione server-side, drag-and-drop, idempotenza upload,
 * sincronizzazione asincrona dei documenti, gestione categoria, anteprime e audit
 * indiretto via API Drive. Il backend è l'unica autorità sui permessi cliente.
 */

import React from "react";
import { Tooltip } from "react-tooltip";
import { MdFilterList } from "react-icons/md";
import { CustomerAttachmentPreviewDialog } from "./CustomerAttachmentPreviewDialog";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { CustomerAttachmentFiltersMenu } from "./CustomerAttachmentFiltersMenu";
import { defaultAttachmentFilters, activeFilterCount, type AttachmentFilters } from "./attachmentSearch";
import type { IconType } from "react-icons";
import { FaRegFileAlt, FaRegFileArchive, FaRegFileExcel, FaRegFileImage, FaRegFilePdf, FaRegFilePowerpoint, FaRegFileWord } from "react-icons/fa";
import { getCustomerAttachmentFileKind, type CustomerAttachmentFileKind } from "./attachmentFileVisual";
import {
    FiCheck, FiCheckCircle, FiChevronLeft, FiChevronRight, FiDownload, FiEdit2,
    FiEye, FiFile, FiFilter, FiGrid, FiInfo, FiList, FiPaperclip, FiRefreshCw, FiSearch, FiTrash2, FiUploadCloud, FiX,
} from "react-icons/fi";
import {
    listCustomerAttachments, uploadCustomerAttachment, downloadCustomerAttachment,
    deleteCustomerAttachment, updateCustomerAttachmentCategory,
    type AttachmentCategory, type CustomerAttachment, type CustomerAttachmentsPage,
} from "./api";
import { FDSwitch } from "@nex/fd-ui";
import { SectionPill } from "../components/sectionUi";



// ——————————————————————————————————————————————————————————
// ICONS & DESIGN SYSTEM ADAPTERS
// ——————————————————————————————————————————————————————————
// Adapter icon per componenti React tipizzati, senza modificare i pacchetti grafici.

const MdFilterListIcon = MdFilterList as React.FC<{ size?: number; className?: string }>;



// ——————————————————————————————————————————————————————————
// DOMAIN CONSTANTS & OPTIONS
// ——————————————————————————————————————————————————————————
// Categorie definite dal contratto Drive e valori consentiti in upload/edit.

/**
 * Elenco stabile di categorie: il ContextMenu usa lo stesso modello API.
 */
const categories: AttachmentCategory[] = ["ALTRO", "CONTRATTO", "COMMERCIALE", "AMMINISTRATIVO", "TECNICO"];
const categoryLabels: Record<AttachmentCategory, string> = {
    ALTRO: "Altro", CONTRATTO: "Contratto", COMMERCIALE: "Commerciale",
    AMMINISTRATIVO: "Amministrativo", TECNICO: "Tecnico",
};
// Stable options: FDSelect stays controlled and cannot be cleared to an invalid category.
/**
 * Opzioni memoizzabili e immutabili per FDSelect controllato.
 */
const categoryOptions: FDSelectOption<AttachmentCategory>[] = categories.map(value => ({
    value,
    label: categoryLabels[value],
}));
/**
 * Type guard che scarta valori vuoti/non previsti da FDSelect.
 */
const isCategoryValue = (value: unknown): value is AttachmentCategory =>
    typeof value === "string" && categories.some(category => category === value);



// ——————————————————————————————————————————————————————————
// UPLOAD LIMITS & PRESENTATION HELPERS
// ——————————————————————————————————————————————————————————
// La validazione FE fornisce feedback immediato; Drive rivalida il contenuto.

const maxBytes = 15 * 1024 * 1024;
const allowed = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.csv,.txt";
const validExtensions = new Set(allowed.split(","));
/**
 * Formatta solo a scopo UI; sizeBytes resta la metrica di ricerca server-side.
 */
const readableSize = (size: number) => size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`;

// Consistent with the file-type treatment already used in the Workplane attachments panel.


// ——————————————————————————————————————————————————————————
// FILE TYPE ICONOGRAPHY
// ——————————————————————————————————————————————————————————
// Icone e palette scelte per riconoscere i documenti senza leggere l’estensione.

const fileVisuals: Record<CustomerAttachmentFileKind, { icon: IconType; label: string; tone: string }> = {
    pdf: { icon: FaRegFilePdf, label: "PDF", tone: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" },
    word: { icon: FaRegFileWord, label: "Word", tone: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" },
    spreadsheet: { icon: FaRegFileExcel, label: "Excel/CSV", tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" },
    image: { icon: FaRegFileImage, label: "Immagine", tone: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300" },
    text: { icon: FaRegFileAlt, label: "Testo", tone: "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300" },
    presentation: { icon: FaRegFilePowerpoint, label: "Presentazione", tone: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300" },
    archive: { icon: FaRegFileArchive, label: "Archivio", tone: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
    other: { icon: FiFile, label: "File", tone: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300" },
};



// ——————————————————————————————————————————————————————————
// COMPACT ACTION STYLES
// ——————————————————————————————————————————————————————————
// Dimensioni uniformi per anteprima, download, modifica e cancellazione.

const actionClassName = "!h-7 !w-7 !min-w-0 !p-0 !text-xs";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Il record pending rappresenta una richiesta non ancora confermata dalla GET di Drive.

/**
 * Stato effimero della coda di upload, separato dai metadati persistiti.
 * serverId viene assegnato alla POST riuscita; syncing termina solo dopo rilettura.
 */
type PendingFile = {
    key: string;
    customerCode: string;
    name: string;
    serverId: string | null;
    status: "uploading" | "syncing";
};



// ——————————————————————————————————————————————————————————
// PRESENTATIONAL COMPONENTS
// ——————————————————————————————————————————————————————————
// Placeholder accessibile mentre i byte vengono caricati o la lista viene sincronizzata.

/**
 * Rende visibile il file immediatamente dopo la selezione e distingue upload/sync.
 */
const AttachmentRowSkeleton: React.FC<{ item: PendingFile }> = ({ item }) => (
    <li role="status" aria-live="polite" aria-label={`Caricamento allegato ${item.name}`}
        className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-3 dark:border-sky-900/60 dark:bg-sky-950/20">
        <span aria-hidden="true" className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-sky-100 dark:bg-sky-900/50" />
        <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate text-xs font-medium text-neutral-700 dark:text-neutral-200">{item.name}</p>
            <div aria-hidden="true" className="h-2 w-32 max-w-full animate-pulse rounded-full bg-sky-100 dark:bg-sky-900/50" />
            <p className="text-[11px] text-sky-700 dark:text-sky-300">
                {item.status === "uploading" ? "Caricamento in corso…" : "Aggiornamento dell'archivio…"}
            </p>
        </div>
        <span aria-hidden="true" className="h-5 w-5 animate-pulse rounded-md bg-sky-100 dark:bg-sky-900/50" />
    </li>
);

/**
 * Permissions always come from Drive. Hiding the upload UI is not an auth check:
 * the Drive endpoint rejects unauthorized uploads independently of the client.
 */


// ——————————————————————————————————————————————————————————
// MAIN PANEL & PUBLIC PROPS
// ——————————————————————————————————————————————————————————
// customerCode determina l’isolamento logico; onChanged aggiorna riepilogo/footer.

/**
 * Controller principale del pannello documentale per un singolo cliente.
 * Non assume che la POST determini subito visibilità nella lista: attende conferma GET.
 */
const CustomerAttachmentsPanelContent: React.FC<{
    customerCode: string;
    onChanged?: () => void;
}> = ({ customerCode, onChanged }) => {


// ——————————————————————————————————————————————————————————
// REACT STATE: QUERY, VIEW & FILTER DRAFT
// ——————————————————————————————————————————————————————————
// La paginazione si azzera quando si applicano nuovi filtri; lista/griglia è solo locale.

/**
 * Pagina corrente della query Drive, con indice da 1.
 */
    const [page, setPage] = React.useState(1);
/**
 * Preferenza UI locale: non altera la query né i documenti restituiti.
 */
    const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
/**
 * Testo immediato digitato nella barra di ricerca.
 */
    const [searchInput, setSearchInput] = React.useState("");
/**
 * Nome applicato alla GET dopo debounce, per ridurre chiamate a ogni tasto.
 */
    const [debouncedSearch, setDebouncedSearch] = React.useState("");
/**
 * Filtri effettivamente applicati all’API e alla chiave della richiesta.
 */
    const [filters, setFilters] = React.useState<AttachmentFilters>({ ...defaultAttachmentFilters });
/**
 * Filtri del ContextMenu non ancora confermati dall’utente.
 */
    const [draftFilters, setDraftFilters] = React.useState<AttachmentFilters>({ ...defaultAttachmentFilters });
/**
 * Visibilità del menu dei filtri.
 */
    const [filtersOpen, setFiltersOpen] = React.useState(false);


// ——————————————————————————————————————————————————————————
// REACT REFS & REQUEST IDENTITY
// ——————————————————————————————————————————————————————————
// Le refs non guidano il rendering, ma coordinano il ciclo di vita async.

/**
 * Elemento trigger per ancorare il ContextMenu dei filtri.
 */
    const filtersRef = React.useRef<HTMLButtonElement>(null);


// ——————————————————————————————————————————————————————————
// MEMOIZED QUERY & SERVER RESPONSE SNAPSHOT
// ——————————————————————————————————————————————————————————
// Una pagina è valida solo per la tripletta customerCode/page/queryKey.

/**
 * Identità deterministica delle condizioni server-side applicate.
 */
    const queryKey = React.useMemo(() => JSON.stringify({ name: debouncedSearch, ...filters }), [debouncedSearch, filters]);
/**
 * Ultima risposta nota: include codice, pagina e filtri che l’hanno generata.
 */
    const [loaded, setLoaded] = React.useState<{ code: string; page: number; queryKey: string; value: CustomerAttachmentsPage } | null>(null);
    // Data is scoped by customer + page + filters: stale results never flash between queries.
/**
 * Evita di visualizzare risultati di un cliente o filtro precedente durante il refetch.
 */
    const data = loaded?.code === customerCode && loaded.page === page && loaded.queryKey === queryKey ? loaded.value : null;
/**
 * Mantiene i permessi del cliente corrente per stabilizzare la toolbar durante il loading.
 */
    const knownPermissions = loaded?.code === customerCode ? loaded.value.permissions : null;
    const filterCount = activeFilterCount(filters);
    const isFiltered = Boolean(debouncedSearch.trim()) || filterCount > 0;


// ——————————————————————————————————————————————————————————
// SIDE EFFECTS: SEARCH DEBOUNCE
// ——————————————————————————————————————————————————————————
// Consolida l’input solo dopo 300 ms di inattività e annulla il timer precedente.

/**
 * Evita richieste HTTP ridondanti durante la digitazione veloce.
 */
    React.useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [searchInput]);


// ——————————————————————————————————————————————————————————
// REACT STATE: OPERATIONS & FEEDBACK
// ——————————————————————————————————————————————————————————
// Gestione esplicita di attesa, operazioni mutative, drag-drop e notifiche.

/**
 * Caricamento della pagina corrente, distinto da busy delle mutazioni.
 */
    const [loading, setLoading] = React.useState(true);
/**
 * Lock per impedire upload/modifiche concorrenti nel pannello.
 */
    const [busy, setBusy] = React.useState(false);
/**
 * Stato transitorio visivo della dropzone.
 */
    const [dragging, setDragging] = React.useState(false);
    const [error, setError] = React.useState("");
    const [notice, setNotice] = React.useState("");
/**
 * Avanzamento per file completati, non percentuale di byte trasmessi.
 */
    const [uploadProgress, setUploadProgress] = React.useState<{ current: number; total: number } | null>(null);
    // Evita il vuoto tra POST 201 e GET della lista: lo skeleton resta fino alla conferma.


// ——————————————————————————————————————————————————————————
// REACT STATE: OPTIMISTIC PLACEHOLDERS
// ——————————————————————————————————————————————————————————
// La UI non comunica successo prima che il file sia interrogabile nell’elenco.

/**
 * Righe skeleton delle richieste attive o in sincronizzazione con Drive.
 */
    const [pendingFiles, setPendingFiles] = React.useState<PendingFile[]>([]);


// ——————————————————————————————————————————————————————————
// REACT REFS: SYNCHRONIZATION & CLEANUP
// ——————————————————————————————————————————————————————————
// Conferme e retry persistono tra render senza causare render inutili.

/**
 * IDs ricevuti dalle POST: devono comparire nella GET prima della conferma UI.
 */
    const syncConfirmationRef = React.useRef<{ code: string; ids: string[]; count: number } | null>(null);
/**
 * Numero massimo di retry di lettura dopo upload, bounded per evitare polling infinito.
 */
    const syncRetriesRef = React.useRef(0);
/**
 * Timeout da eliminare su cambio cliente o unmount.
 */
    const retryTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
/**
 * Protegge dal completamento tardivo di upload di un cliente precedente.
 */
    const activeCustomerCodeRef = React.useRef(customerCode);
    activeCustomerCodeRef.current = customerCode;


// ——————————————————————————————————————————————————————————
// REACT STATE: PREVIEW, EDITING & REFRESH
// ——————————————————————————————————————————————————————————
// Stati locali di visualizzazione o modifica, indipendenti dalla lista persistita.

/**
 * Documento selezionato per il FDDialog di anteprima privata.
 */
    const [previewItem, setPreviewItem] = React.useState<CustomerAttachment | null>(null);
    const tooltipId = `customer-attachment-category-${React.useId().replace(/:/g, "")}`;
/**
 * Categoria predefinita per il prossimo batch di upload.
 */
    const [category, setCategory] = React.useState<AttachmentCategory>("ALTRO");
    // Una sola riga per volta in modifica: il selettore cambia solo il draft locale.
/**
 * Una sola categoria in bozza per volta; Salva effettua la PATCH, Annulla no.
 */
    const [editing, setEditing] = React.useState<{ id: string; category: AttachmentCategory } | null>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);
/**
 * Contatore di invalidazione per forzare una nuova GET senza cambiare filtri.
 */
    const [refresh, setRefresh] = React.useState(0);



// ——————————————————————————————————————————————————————————
// SIDE EFFECTS: CUSTOMER CHANGE RESET
// ——————————————————————————————————————————————————————————
// Il cambio cliente deve azzerare stati, pendenti, conferme, tooltip e preview.

/**
 * Rimuove qualsiasi dato operativo del cliente precedente.
 */
    React.useEffect(() => {
        setPage(1); setLoaded(null); setError(""); setNotice(""); setDragging(false); setEditing(null);
        setSearchInput(""); setDebouncedSearch(""); setFilters({ ...defaultAttachmentFilters });
        setDraftFilters({ ...defaultAttachmentFilters }); setFiltersOpen(false);
        setPreviewItem(null); setPendingFiles([]); setBusy(false); setUploadProgress(null); syncConfirmationRef.current = null;
        syncRetriesRef.current = 0;
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    }, [customerCode]);

/**
 * Cleanup finale dei timer al dismount del pannello.
 */
    React.useEffect(() => () => {
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    }, []);



// ——————————————————————————————————————————————————————————
// SIDE EFFECTS: PAGINATED API HYDRATION
// ——————————————————————————————————————————————————————————
// L’AbortController rende innocue le risposte obsolete di query precedenti.

/**
 * Legge la pagina filtrata, sincronizza le righe pendenti e notifica il successo confermato.
 * Il numero di retry è limitato per evitare skeleton permanenti.
 */
    React.useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        listCustomerAttachments(customerCode, page, controller.signal, 20, debouncedSearch, filters)
            .then(result => {
                if (controller.signal.aborted) return;
                setLoaded({ code: customerCode, page, queryKey, value: result });
                // Rimuove lo skeleton solo quando il documento e effettivamente apparso nella GET.
                const visibleIds = new Set(result.items.map(item => item.id));
                setPendingFiles(current => current.filter(pending =>
                    pending.customerCode !== customerCode || pending.status === "uploading" ||
                    (Boolean(pending.serverId) && !visibleIds.has(pending.serverId!))
                ));
                const confirmation = syncConfirmationRef.current;
                if (confirmation?.code === customerCode && page === 1) {
                    const allVisible = confirmation.ids.every(id => visibleIds.has(id));
                    // Se oltre 20 documenti sono stati caricati in blocco, la paginazione limita i visibili.
                    const beyondFirstPage = confirmation.ids.length > result.limit && result.total >= confirmation.ids.length;
                    if (allVisible || beyondFirstPage) {
                        setPendingFiles(current => current.filter(file => file.customerCode !== customerCode || file.status === "uploading"));
                        setNotice(`${confirmation.count} ${confirmation.count === 1 ? "file caricato" : "file caricati"} correttamente.`);
                        syncConfirmationRef.current = null;
                        syncRetriesRef.current = 0;
                    } else if (syncRetriesRef.current < 3) {
                        syncRetriesRef.current += 1;
                        retryTimerRef.current = setTimeout(() => setRefresh(v => v + 1), 450);
                    } else {
                        // Non mantenere un placeholder bloccante per sempre in caso di errore applicativo.
                        syncConfirmationRef.current = null;
                        setPendingFiles(current => current.filter(file => file.customerCode !== customerCode));
                        setError("Il file è stato caricato, ma non è ancora visibile nell'elenco. Premi Aggiorna per riprovare.");
                    }
                }
            })
            .catch(err => {
                if (!controller.signal.aborted) setError(err?.message ?? "Impossibile caricare gli allegati");
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [customerCode, page, refresh, queryKey, debouncedSearch, filters]);

/**
 * Chiude l’editor di categoria quando cambia la pagina per evitare draft su righe non visibili.
 */
    React.useEffect(() => { setEditing(null); }, [page]);



// ——————————————————————————————————————————————————————————
// DERIVED STATE & FILTER ACTIONS
// ——————————————————————————————————————————————————————————
// I permessi derivano dalla response Drive: il FE non può elevarli.

/**
 * Abilita la dropzone soltanto se Drive permette l’upload per il cliente corrente.
 */
    const canUpload = Boolean(knownPermissions?.canUpload);
/**
 * Ripristina la prima pagina non filtrata, utile dopo upload per rendere visibile il file.
 */
    const resetSearchAndFilters = React.useCallback(() => {
        setSearchInput(""); setDebouncedSearch(""); setFilters({ ...defaultAttachmentFilters });
        setDraftFilters({ ...defaultAttachmentFilters }); setPage(1);
    }, []);
/**
 * Promuove il draft a filtro applicato e chiude il ContextMenu.
 */
    const applyFilters = (next: AttachmentFilters) => {
        setFilters({ ...next }); setPage(1); setFiltersOpen(false); setError("");
    };
/**
 * Nasconde gli skeleton già sostituiti da documenti reali nella GET corrente.
 */
    const displayedPending = pendingFiles.filter(file => file.customerCode === customerCode &&
        (!file.serverId || !data?.items.some(item => item.id === file.serverId)));
    const synchronizing = displayedPending.length > 0;


// ——————————————————————————————————————————————————————————
// EVENT HANDLERS: UPLOAD & SYNCHRONIZATION
// ——————————————————————————————————————————————————————————
// Invio sequenziale, idempotenza in API e conferma tramite rilettura della lista.

/**
 * Gestisce un batch FileList/File: valida, accoda skeleton, esegue POST sequenziali e refetch.
 * Non aggiorna lo stato quando è intervenuto un cambio cliente.
 */
    const uploadFiles = React.useCallback(async (files: FileList | File[]) => {
        if (!canUpload || busy || pendingFiles.some(file => file.customerCode === customerCode)) return;
        const selected = Array.from(files);
        if (!selected.length) return;
        if (selected.some(f => !f.size || f.size > maxBytes)) {
            setError("Ogni file deve avere dimensione compresa tra 1 byte e 15 MB."); return;
        }
        if (selected.some(f => !validExtensions.has(`.${f.name.split(".").pop()?.toLowerCase() ?? ""}`))) {
            setError("Uno o più file non hanno un formato consentito."); return;
        }
        const queued = selected.map(file => ({
            key: crypto.randomUUID(), customerCode, name: file.name,
            serverId: null, status: "uploading" as const,
        }));
        setPendingFiles(current => [...current, ...queued]);
        setBusy(true); setError(""); setNotice("");
        let uploaded = 0;
        const confirmedIds: string[] = [];
        setUploadProgress({ current: 0, total: selected.length });
        try {
            // Upload in sequenza: niente caricamenti paralleli non controllati.
            for (let index = 0; index < selected.length; index++) {
                const result = await uploadCustomerAttachment(customerCode, selected[index], category);
                uploaded++;
                confirmedIds.push(result.item.id);
                if (activeCustomerCodeRef.current === customerCode) {
                    setPendingFiles(current => current.map(file => file.key === queued[index].key
                        ? { ...file, serverId: result.item.id, status: "syncing" } : file));
                    setUploadProgress({ current: uploaded, total: selected.length });
                }
            }
        } catch (err: any) {
            if (activeCustomerCodeRef.current === customerCode) {
                setError(`${uploaded ? `${uploaded} file caricati. ` : ""}${err?.message ?? "Caricamento non riuscito"}`);
            }
        } finally {
            if (activeCustomerCodeRef.current === customerCode) {
                // Le POST completate diventano righe nell'elenco solo alla conferma della GET.
                setPendingFiles(current => current.filter(file => !queued.some(q => q.key === file.key && file.status === "uploading")));
                if (uploaded > 0) {
                    syncConfirmationRef.current = { code: customerCode, ids: confirmedIds, count: uploaded };
                    syncRetriesRef.current = 0;
                    // Ensure freshly uploaded documents appear even when existing filters would hide them.
                    resetSearchAndFilters(); setRefresh(v => v + 1); onChanged?.();
                }
                setBusy(false); setUploadProgress(null);
            }
            if (inputRef.current) inputRef.current.value = "";
        }
    }, [busy, category, customerCode, canUpload, onChanged, pendingFiles, resetSearchAndFilters]);



// ——————————————————————————————————————————————————————————
// EVENT HANDLERS: FILE MUTATIONS
// ——————————————————————————————————————————————————————————
// Le mutazioni delegano permessi e persistenza al servizio Drive.

/**
 * Richiede conferma esplicita, effettua DELETE logica e aggiorna la paginazione.
 */
    const remove = async (item: CustomerAttachment) => {
        if (!window.confirm(`Eliminare l'allegato "${item.originalName}"?`)) return;
        setBusy(true); setError(""); setNotice("");
        try {
            await deleteCustomerAttachment(customerCode, item.id);
            setNotice("Allegato eliminato.");
            if (page > 1 && data?.items.length === 1) setPage(p => p - 1);
            else setRefresh(v => v + 1);
            onChanged?.();
        } catch (err: any) { setError(err?.message || "Eliminazione non riuscita"); }
        finally { setBusy(false); }
    };

/**
 * Apre la modifica della sola categoria per l’allegato selezionato.
 */
    const startEditing = (item: CustomerAttachment) => {
        if (busy) return;
        setEditing({ id: item.id, category: item.category });
        setError(""); setNotice("");
    };

/**
 * Salva la categoria modificata solo se differente dalla precedente; preserva il draft in errore.
 */
    const saveCategory = async (item: CustomerAttachment) => {
        if (busy || editing?.id !== item.id) return;
        const nextCategory = editing.category;
        if (nextCategory === item.category) { setEditing(null); return; }
        setBusy(true); setError(""); setNotice("");
        try {
            await updateCustomerAttachmentCategory(customerCode, item.id, nextCategory);
            setEditing(null);
            setRefresh(v => v + 1);
            onChanged?.();
            setNotice("Categoria aggiornata.");
        } catch (err: any) {
            // In caso di errore, resta in modifica per consentire un nuovo tentativo.
            setError(err?.message || "Modifica non riuscita");
        } finally { setBusy(false); }
    };

/**
 * Scarica il file originale usando l’endpoint protetto, con feedback di errore.
 */
    const download = async (item: CustomerAttachment) => {
        setBusy(true); setError("");
        try { await downloadCustomerAttachment(customerCode, item); }
        catch (err: any) { setError(err?.message || "Download non riuscito"); }
        finally { setBusy(false); }
    };

    // Drive grants full document management within the authorized customer scope.
    // Permissions are checked again for every write by the backend.


// ——————————————————————————————————————————————————————————
// ACCESS POLICY & PREVIEW HANDLERS
// ——————————————————————————————————————————————————————————
// La UI riflette il permesso del servizio ma non sostituisce l’authz sulla API.

/**
 * Mostra azioni mutative se il backend ha concesso canManageAll per il cliente.
 */
    const canManage = (_item: CustomerAttachment) => Boolean(knownPermissions?.canManageAll);
/**
 * Chiude l’anteprima e lascia alla preview la responsabilità del cleanup del blob.
 */
    const closePreview = React.useCallback(() => setPreviewItem(null), []);



// ——————————————————————————————————————————————————————————
// RENDER: PANEL LAYOUT & ACCESSIBILITY
// ——————————————————————————————————————————————————————————
// Macroaree visuali: header, upload, feedback, ricerca/filtri, lista/griglia, pager e viewer.

    return (
        <div className="w-full space-y-4 pb-5 text-neutral-900 dark:text-neutral-100">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">Allegati cliente</h2>
                        {!loading && data && (
                            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                {data.total} {isFiltered ? (data.total === 1 ? "risultato" : "risultati") : "file"}
                            </span>
                        )}
                        {!loading && data && canUpload && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                                Gestione documenti abilitata
                            </span>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Archivio documentale riservato · Cliente {customerCode}
                    </p>
                </div>
                <button type="button" disabled={loading || busy} onClick={() => { setError(""); setRefresh(v => v + 1); }}
                    aria-label="Aggiorna allegati" title="Aggiorna elenco"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800">
                    <FiRefreshCw size={14} aria-hidden="true" />
                </button>
            </div>

            {/* AUTHORIZATION HYDRATION: nessuna azione finché Drive non restituisce i permessi. */}
            {loading && !knownPermissions && (
                <div role="status" className="rounded-xl border border-neutral-200 bg-white/70 p-5 text-xs text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/50">
                    Caricamento documenti e verifica dei permessi…
                </div>
            )}

            {/* FILE UPLOAD: dropzone disponibile soltanto per chi può gestire il cliente. */}
            {knownPermissions && canUpload && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-2.5 dark:border-sky-900/70 dark:bg-sky-950/20">
                    <div
                        className={`rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${dragging
                            ? "border-sky-500 bg-sky-100 dark:bg-sky-950/50"
                            : "border-sky-200 bg-white/70 dark:border-sky-800 dark:bg-neutral-900/50"}`}
                        onDragOver={ev => { ev.preventDefault(); if (!busy) setDragging(true); }}
                        onDragLeave={ev => { if (!ev.currentTarget.contains(ev.relatedTarget as Node)) setDragging(false); }}
                        onDrop={ev => { ev.preventDefault(); setDragging(false); if (!busy) void uploadFiles(ev.dataTransfer.files); }}
                    >
                        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300">
                            <FiUploadCloud size={20} aria-hidden="true" />
                        </span>
                        <p className="mt-2 text-sm font-semibold">Aggiungi documenti a questo cliente</p>
                        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                            Trascina qui i file oppure selezionali dal dispositivo. Puoi caricare più documenti insieme.
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                            <div className="w-52 max-w-full text-left">
                                <FDSelect
                                    fullWidth
                                    options={categoryOptions}
                                    value={category}
                                    onChange={value => { if (isCategoryValue(value)) setCategory(value); }}
                                    label="Categoria"
                                    placeholder="Seleziona categoria"
                                    size="xs"
                                    radius="md"
                                    variant="outline"
                                    color="neutral"
                                    disabled={busy}
                                    clearable={false}
                                    menuMaxHeight={240}
                                />
                            </div>
                            <input aria-label="Seleziona documenti da allegare" ref={inputRef} type="file" className="sr-only"
                                accept={allowed} multiple disabled={busy}
                                onChange={ev => { const selected = ev.currentTarget.files; if (selected) void uploadFiles(selected); }} />
                            <FDButton asMotion={false} type="button" size="xs" radius="md" variant="solid" color="primary"
                                disabled={busy || loading || synchronizing} icon={<FiPaperclip size={13} aria-hidden="true" />}
                                className="!h-8 !px-3 !text-xs" onClick={() => inputRef.current?.click()}>
                                {busy ? "Caricamento…" : synchronizing ? "Aggiornamento…" : "Seleziona file"}
                            </FDButton>
                        </div>
                        <p className="mt-3 text-[11px] text-neutral-400">PDF, Word, Excel, immagini, CSV e TXT · massimo 15 MB per file</p>
                    </div>
                </div>
            )}

            {/* OPERATION FEEDBACK: progresso a file, senza dichiarare disponibilità prematura. */}
            {uploadProgress && (
                <div role="status" aria-live="polite" className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-800 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
                    <div className="mb-2 flex justify-between"><span>Caricamento documenti</span><span>{uploadProgress.current}/{uploadProgress.total}</span></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-sky-100 dark:bg-sky-900">
                        <div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }} />
                    </div>
                </div>
            )}

            {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"><FiInfo className="mr-2 inline" aria-hidden="true" />{error}</div>}
            {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"><FiCheckCircle aria-hidden="true" />{notice}</div>}

            {/* DOCUMENT LIBRARY: toolbar sempre montata durante i refetch e risultati server-side. */}
            {knownPermissions && (
                <section aria-label="Documenti del cliente" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div>
                            <h3 className="text-sm font-semibold">Documenti archiviati</h3>
                            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                                {loading && !data ? "Ricerca in corso…" : `${data?.total ?? 0} ${isFiltered ? (data?.total === 1 ? "risultato" : "risultati") : (data?.total === 1 ? "allegato disponibile" : "allegati disponibili")}`}
                                {displayedPending.length > 0 && <span className="ml-1 text-sky-700 dark:text-sky-300">· {displayedPending.length} in elaborazione</span>}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <label className="relative block w-40 sm:w-56">
                                <FiSearch size={13} aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                <input type="search" autoComplete="off" aria-label="Cerca allegati per nome" placeholder="Cerca per nome…"
                                    value={searchInput} onChange={event => { setSearchInput(event.target.value); setPage(1); }}
                                    className="h-8 w-full rounded-md border border-neutral-200 bg-white pl-8 pr-2 text-xs outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400/30 dark:border-neutral-700 dark:bg-neutral-900" />
                            </label>

                            <FDButton
                                size="small"
                                radius="lg"
                                color={filterCount ? "warning" : "neutral"}
                                variant="outline"
                                icon={<MdFilterListIcon size={16} />}
                                ref={filtersRef}
                                onClick={() => { setDraftFilters({ ...filters }); setFiltersOpen(current => !current); }}
                            >
                                <span className="flex items-center gap-2">
                                    <span>Filtri</span>

                                    {(filterCount ?? 0) > 0 && (
                                        <span
                                            className={
                                                filterCount
                                                    ? "mb-0.5 text-amber-700 dark:text-amber-300"
                                                    : "mb-0.5 text-sky-600 dark:text-sky-300"
                                            }
                                        >
                                            ({filterCount})
                                        </span>
                                    )}
                                </span>
                            </FDButton>

                            <div className="shrink-0 flex items-center">
                                <SectionPill tone="neutral">
                                    {viewMode === "list" ? "Lista" : "Griglia"}
                                </SectionPill>
                                <FDSwitch
                                    size="sm"
                                    color="primary"
                                    checked={viewMode === "list"}
                                    ariaLabel={`Mostra visualizzazione ${viewMode === "list" ? "a lista" : "a griglia"}`}
                                    onClick={(event) => event.stopPropagation()}
                                    onChange={(checked) => setViewMode(checked ? "list" : "grid")}
                                />
                            </div>

                            <ContextMenu openFor={filtersOpen} pos={filtersRef} placement="bottom-end" offset={5}
                                onClose={() => setFiltersOpen(false)} panel={
                                    <CustomerAttachmentFiltersMenu value={draftFilters} onChange={setDraftFilters} onApply={applyFilters} />
                                } />
                        </div>
                    </div>
                    {isFiltered && <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span>Ricerca e filtri applicati all'intero archivio del cliente</span>
                        <button type="button" onClick={resetSearchAndFilters} className="text-sky-700 underline-offset-2 hover:underline dark:text-sky-300">Azzera filtri</button>
                    </div>}
                    {!data && (
                        <div role="status" aria-live="polite" className="space-y-2" aria-label="Aggiornamento risultati documenti">
                            <p className="text-xs text-neutral-500">Aggiornamento risultati…</p>
                            {[1, 2, 3].map(n => <div key={n} className="flex animate-pulse items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                                <div className="h-9 w-9 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
                                <div className="flex-1 space-y-2"><div className="h-2.5 w-1/3 rounded bg-neutral-200 dark:bg-neutral-800" />
                                    <div className="h-2 w-1/5 rounded bg-neutral-100 dark:bg-neutral-800" /></div>
                            </div>)}
                        </div>
                    )}
                    {data && (data.items.length === 0 && displayedPending.length === 0 ? (
                        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/50 px-5 py-10 text-center dark:border-neutral-800 dark:bg-neutral-900/30">
                            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-neutral-400 dark:bg-neutral-800"><FiFile size={23} aria-hidden="true" /></span>
                            <p className="mt-3 text-sm font-semibold">{isFiltered ? "Nessun documento trovato" : "Nessun allegato presente"}</p>
                            <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                                {isFiltered ? "Modifica la ricerca o i filtri per visualizzare altri allegati." : canUpload ? "Inizia caricando il primo documento dalla sezione qui sopra." : "Non sono stati ancora caricati documenti per questo cliente."}
                            </p>
                            {isFiltered && <button type="button" onClick={resetSearchAndFilters} className="mt-3 text-xs font-medium text-sky-700 hover:underline dark:text-sky-300">Mostra tutti i file</button>}
                        </div>
                    ) : (
                        <ul className={viewMode === "grid" ? "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3" : "space-y-2"}>
                            {displayedPending.map(item => <AttachmentRowSkeleton key={item.key} item={item} />)}
                            {data.items.map(item => {
                                const visual = fileVisuals[getCustomerAttachmentFileKind(item.originalName)];
                                const FileIcon = visual.icon;
                                const isEditing = editing?.id === item.id;
                                return (
                                    <li key={item.id} className={`flex gap-2.5 rounded-xl border border-neutral-200 bg-white/80 px-3 py-2.5 transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:border-neutral-700 ${viewMode === "grid" ? "min-w-0 flex-col items-start" : "flex-wrap items-center"}`}>
                                        <span role="img" aria-label={`Tipo file: ${visual.label}`}
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${visual.tone}`}>
                                            <FileIcon size={18} aria-hidden="true" />
                                        </span>
                                        <div className={viewMode === "grid" ? "min-w-0 w-full flex-1" : "min-w-0 flex-1 basis-40"}>
                                            <button type="button" title={`Apri ${item.originalName}`} onClick={() => setPreviewItem(item)}
                                                className="block max-w-full break-all text-left text-xs font-semibold hover:text-sky-700 hover:underline dark:hover:text-sky-300">
                                                {item.originalName}
                                            </button>
                                            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                                                {readableSize(item.sizeBytes)} · {new Date(item.createdAt).toLocaleString("it-IT")}
                                            </p>
                                            {isEditing ? (
                                                <div className="mt-2 w-52 max-w-full">
                                                    <FDSelect
                                                        fullWidth
                                                        options={categoryOptions}
                                                        value={editing.category}
                                                        onChange={value => {
                                                            if (isCategoryValue(value)) setEditing(current => current?.id === item.id ? { ...current, category: value } : current);
                                                        }}
                                                        label="Categoria"
                                                        placeholder="Seleziona categoria"
                                                        size="xs"
                                                        radius="md"
                                                        variant="outline"
                                                        color="neutral"
                                                        disabled={busy}
                                                        clearable={false}
                                                        menuMaxHeight={240}
                                                    />
                                                </div>
                                            ) : (
                                                <span tabIndex={0} data-tooltip-id={tooltipId}
                                                    data-tooltip-content={`Categoria di classificazione del file: ${categoryLabels[item.category] ?? item.category}`}
                                                    aria-label={`Categoria di classificazione del file: ${categoryLabels[item.category] ?? item.category}`}
                                                    className="mt-1.5 inline-flex max-w-full cursor-help rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600 outline-offset-2 dark:bg-neutral-800 dark:text-neutral-300">
                                                    {categoryLabels[item.category] ?? item.category}
                                                </span>
                                            )}
                                        </div>
                                        <div className={`flex shrink-0 items-center gap-1.5 ${viewMode === "grid" ? "mt-1 self-end" : "self-start sm:self-center"}`}>
                                            {isEditing ? (
                                                <>
                                                    <FDButton asMotion={false} type="button" variant="solid" color="primary" size="xs" radius="md"
                                                        className="!h-7 !px-2 !text-[11px]" loading={busy}
                                                        aria-label={`Salva categoria di ${item.originalName}`} title="Salva categoria"
                                                        disabled={busy} onClick={() => void saveCategory(item)}>
                                                        <FiCheck size={13} aria-hidden="true" /><span>Salva</span>
                                                    </FDButton>
                                                    <FDButton asMotion={false} type="button" variant="outline" color="neutral" size="xs" radius="md"
                                                        className={actionClassName} disabled={busy}
                                                        aria-label={`Annulla modifica di ${item.originalName}`} title="Annulla modifica"
                                                        onClick={() => setEditing(null)}><FiX size={14} aria-hidden="true" /></FDButton>
                                                </>
                                            ) : (
                                                <>
                                                    <FDButton asMotion={false} type="button" variant="outline" color="neutral" size="xs" radius="md"
                                                        className={actionClassName} disabled={busy}
                                                        aria-label={`Apri anteprima di ${item.originalName}`} title="Apri nel gestionale"
                                                        onClick={() => setPreviewItem(item)}><FiEye size={14} aria-hidden="true" /></FDButton>
                                                    <FDButton asMotion={false} type="button" variant="outline" color="neutral" size="xs" radius="md"
                                                        className={actionClassName} disabled={busy}
                                                        aria-label={`Scarica ${item.originalName}`} title="Scarica file"
                                                        onClick={() => void download(item)}><FiDownload size={14} aria-hidden="true" /></FDButton>
                                                    {canManage(item) && (
                                                        <>
                                                            <FDButton asMotion={false} type="button" variant="outline" color="neutral" size="xs" radius="md"
                                                                className={actionClassName} disabled={busy}
                                                                aria-label={`Modifica categoria di ${item.originalName}`} title="Modifica categoria"
                                                                onClick={() => startEditing(item)}><FiEdit2 size={13} aria-hidden="true" /></FDButton>
                                                            <FDButton asMotion={false} type="button" variant="outline" color="error" size="xs" radius="md"
                                                                className={actionClassName} disabled={busy || loading}
                                                                aria-label={`Elimina ${item.originalName}`} title="Elimina file"
                                                                onClick={() => void remove(item)}><FiTrash2 size={13} aria-hidden="true" /></FDButton>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ))}
                    {/* PAGINATION: total e limit provengono dalla risposta della query Drive. */}
                    {data && data.total > data.limit && (
                        <nav aria-label="Paginazione allegati" className="flex items-center justify-between gap-3 text-xs">
                            <button type="button" disabled={busy || loading || page <= 1} onClick={() => setPage(v => Math.max(1, v - 1))}
                                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1.5 disabled:opacity-40 dark:border-neutral-700"><FiChevronLeft aria-hidden="true" /> Precedenti</button>
                            <span>Pagina {page} di {Math.ceil(data.total / data.limit)}</span>
                            <button type="button" disabled={busy || loading || page * data.limit >= data.total} onClick={() => setPage(v => v + 1)}
                                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1.5 disabled:opacity-40 dark:border-neutral-700">Successivi <FiChevronRight aria-hidden="true" /></button>
                        </nav>
                    )}
                </section>
            )}
            {/* CLASSIFICATION TOOLTIP & PRIVATE PREVIEW: risorse isolate dal record selezionato. */}
            <Tooltip id={tooltipId} place="top" className="!z-[60] !rounded-lg !px-2.5 !py-1.5 !text-xs" />
            {previewItem && <CustomerAttachmentPreviewDialog key={`${customerCode}:${previewItem.id}`}
                customerCode={customerCode} item={previewItem} onClose={closePreview} />}
        </div>
    );
};

/** Isolate pending operations and previews when switching customers. */
export const CustomerAttachmentsPanel: React.FC<React.ComponentProps<typeof CustomerAttachmentsPanelContent>> = (props) => (
    <CustomerAttachmentsPanelContent key={props.customerCode} {...props} />
);
