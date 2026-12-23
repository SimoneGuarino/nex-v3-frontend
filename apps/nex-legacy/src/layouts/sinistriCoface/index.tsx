import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { enqueueSnackbar } from "components/MessageBox";
import { FDButton, FDDialog } from "@nex/fd-ui";
import { Tooltip } from "react-tooltip";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import { CofaceSessionGate } from "./CofaceSessionGate";
import type { CofaceAccess } from "./authority";
import type { UserState } from "types/UserContext";
import { isCofaceSessionCurrent } from "./api/session";
import { useTour } from "tour/TourProvider";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import type {
    CofaceClaimDetail,
    CofaceClaimFile,
    CofaceClaimListItem,
    CofaceFiltersApplied,
    CofaceFormValues,
    CofaceImportConfirmResult,
    CofaceImportJob,
    CofaceImportPreview,
    CofaceSortState,
    CofaceTotals,
    CofaceTrendBucket,
} from "./types";
import {
    type CofaceApiError,
    confirmClaimsImport,
    createClaim,
    deleteClaim,
    deleteClaimFile,
    downloadClaimFile,
    exportClaims,
    getClaim,
    getClaims,
    getImportJob,
    getTotals,
    getTrends,
    previewClaimsImport,
    searchCustomersLookup,
    updateClaim,
    uploadClaimFile,
} from "./api/cofaceApi";
import CofaceClaimDialog from "./components/CofaceClaimDialog";
import CofaceClaimsBoard from "./components/CofaceClaimsBoard";
import CofaceImportDialog from "./components/CofaceImportDialog";
import CofaceStatsPanels from "./components/CofaceStatsPanels";
import CofaceTopBar from "./components/CofaceTopBar";
import CofaceTrendCharts from "./components/CofaceTrendCharts";
import {
    buildCofaceYearsLabel,
    buildImportFileKey,
    buildEffectiveCofaceTotals,
    COFACE_DEFAULT_YEAR,
    EMPTY_COFACE_FILTERS,
    getFirstCofaceFormValidationMessage,
    hasCofaceFormValidationErrors,
    normalizeCofaceCompetenceYears,
    TERMINAL_IMPORT_STATUSES,
    safeString,
    validateCofaceForm,
} from "./utils";
//tour
import { useSectionTour } from 'tour/useSectionTour';
import {
    buildSinistriCofaceTourActions,
    buildSinistriCofaceTourSteps,
    sinistriCustomerPanelInteractionLockConfig,
    type SinistriCofaceTourPermissions,
    useSinistriCofaceTourUi,
} from "./tour";


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const PAGE_SIZE = 50;
const CUSTOMER_LOOKUP_DEBOUNCE_MS = 250;
const DEFAULT_SORT: CofaceSortState = {
    columnKey: "updatedAt",
    sortDirection: 2,
};


// ——————————————————————————————————————————————————————————
// HELPERS
// ——————————————————————————————————————————————————————————
/**
 * Avvia il download di un blob locale.
 * @param blob
 * @param filename
 */
function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Riconosce gli abort intenzionali delle richieste fetch.
 * @param error
 * @returns
 */
function isAbortError(error: unknown) {
    return (error as any)?.name === "AbortError";
}

/**
 * Converte l'esito sync del confirm import nello shape usato dal polling.
 * @param result
 * @returns
 */
function toPollingState(result: CofaceImportConfirmResult): CofaceImportJob {
    return {
        jobId: result.jobId,
        status: result.status,
        fileName: result.fileName,
        fileChecksum: result.fileChecksum,
        report: result.report,
        counters: result.counters,
        errorMessage: result.errorMessage,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
        raw: result.raw,
    };
}

/**
 * Merge incrementale tra primo risultato confirm e successivi step del job.
 * @param previous
 * @param job
 * @returns
 */
function mergePolledJob(
    previous: CofaceImportConfirmResult | null,
    job: CofaceImportJob
): CofaceImportConfirmResult {
    return {
        jobId: job.jobId || previous?.jobId || "",
        status: job.status || previous?.status || "",
        fileName: job.fileName ?? previous?.fileName ?? null,
        fileChecksum: job.fileChecksum ?? previous?.fileChecksum ?? null,
        report: job.report ?? previous?.report ?? null,
        counters: job.counters ?? previous?.counters ?? previous?.report?.summary ?? null,
        errorMessage: job.errorMessage ?? previous?.errorMessage ?? null,
        createdAt: job.createdAt ?? previous?.createdAt ?? null,
        updatedAt: job.updatedAt ?? previous?.updatedAt ?? null,
        raw: job.raw ?? previous?.raw ?? null,
    };
}

/**
 * Estrae il numero errori da qualunque shape import disponibile.
 * @param result
 * @returns
 */
function getImportErrorCount(result: CofaceImportConfirmResult | CofaceImportJob | null): number {
    if (!result) return 0;
    return Number(result.counters?.errorCount ?? result.report?.summary?.errorCount ?? 0);
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Layout principale Sinistri COFACE.
 * Coordina permessi, filtri, lista pratiche, KPI, trend, dialog pratica,
 * allegati, export e import excel con polling del job.
 * @returns
 */
export default function SinistriCoface() {
    return <CofaceSessionGate>{(access, user, key) =>
        <CofaceWorkspace key={key} access={access} scopeUser={user} />
    }</CofaceSessionGate>;
}

function CofaceWorkspace({ access, scopeUser }: { access: CofaceAccess; scopeUser: UserState }) {
    const { canView, canCreate, canUpdate, canDelete, canManageAttachments, canImport, canExport } = access;
    const defaultYear = COFACE_DEFAULT_YEAR;
    const lifetime = useRef<AbortController | null>(null);
    const current = useCallback(() => Boolean(lifetime.current && !lifetime.current.signal.aborted && isCofaceSessionCurrent(scopeUser)), [scopeUser]);
    const { close: closeTour, activeKey, activeKeys } = useTour();
    const cofaceTourOpen = useRef(false);
    cofaceTourOpen.current = activeKey === "sinistri" || Boolean(activeKeys?.includes("sinistri"));
    useLayoutEffect(() => {
        const controller = new AbortController();
        lifetime.current = controller;
        return () => { controller.abort(); if (cofaceTourOpen.current) closeTour(); };
    }, [closeTour]);
    /**
     * Config permessi dedicata al tour.
     *
     * La passiamo sia al builder degli step sia a quello delle actions:
     * in questo modo il percorso visibile e la regia del tour nascono
     * dalla stessa sorgente di verità e restano sempre allineati.
     */
    const sinistriTourPermissions = useMemo<SinistriCofaceTourPermissions>(
        () => ({
            canCreate,
            canUpdate,
            canDelete,
        }),
        [canCreate, canUpdate, canDelete]
    );


    // ——————————————————————————————————————————————————————————
    // STATE
    // ——————————————————————————————————————————————————————————
    // draft editabile e filtri effettivamente applicati alle richieste API
    const [draftFilters, setDraftFilters] = useState(() => EMPTY_COFACE_FILTERS(defaultYear));
    const [appliedFilters, setAppliedFilters] = useState<CofaceFiltersApplied>(() =>
        EMPTY_COFACE_FILTERS(defaultYear)
    );

    // dataset principali del layout
    const [claims, setClaims] = useState<CofaceClaimListItem[]>([]);
    const [totalClaims, setTotalClaims] = useState(0);
    const [totals, setTotals] = useState<CofaceTotals | null>(null);
    const [trends, setTrends] = useState<CofaceTrendBucket[]>([]);
    const [showCharts, setShowCharts] = useState(true);
    const [forbidden, setForbidden] = useState(false);

    // loading separati per lista, KPI, dialog pratica e import
    const [loadingList, setLoadingList] = useState(false);
    const [loadingTotals, setLoadingTotals] = useState(false);
    const [loadingTrends, setLoadingTrends] = useState(false);
    const [loadingClaimDialog, setLoadingClaimDialog] = useState(false);
    const [loadingClaimDetails, setLoadingClaimDetails] = useState(false);
    const [loadingDelete, setLoadingDelete] = useState(false);
    const [loadingImportPreview, setLoadingImportPreview] = useState(false);
    const [loadingImportConfirm, setLoadingImportConfirm] = useState(false);
    const [pollingImport, setPollingImport] = useState(false);

    // stato UI dei dialog legacy
    const [claimDialogMode, setClaimDialogMode] = useState<"create" | "edit">("create");
    const [selectedClaim, setSelectedClaim] = useState<CofaceClaimDetail | null>(null);
    const [readOnlyFilesOpen, setReadOnlyFilesOpen] = useState(false);
    const [deleteCandidate, setDeleteCandidate] = useState<CofaceClaimListItem | null>(null);
    const [attachmentDeletingId, setAttachmentDeletingId] = useState<string | null>(null);
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [importSelectedFile, setImportSelectedFile] = useState<File | null>(null);
    const [importPreview, setImportPreview] = useState<CofaceImportPreview | null>(null);
    const [importConfirmResult, setImportConfirmResult] = useState<CofaceImportConfirmResult | null>(null);
    const [importJobPollingState, setImportJobPollingState] = useState<CofaceImportJob | null>(null);
    const [previewFileKey, setPreviewFileKey] = useState("");

    // lookup cliente separate per filtri top bar e dialog pratica
    const [filterCustomerSearch, setFilterCustomerSearch] = useState("");
    const [filterCustomerLoading, setFilterCustomerLoading] = useState(false);
    const [filterCustomerOptions, setFilterCustomerOptions] = useState<CustomerQuickDetailsDTO[]>([]);

    const [dialogCustomerSearch, setDialogCustomerSearch] = useState("");
    const [dialogCustomerLoading, setDialogCustomerLoading] = useState(false);
    const [dialogCustomerOptions, setDialogCustomerOptions] = useState<CustomerQuickDetailsDTO[]>([]);

    // abort controller dedicati ai vari flussi asincroni
    const listAbortRef = useRef<AbortController | null>(null);
    const totalsAbortRef = useRef<AbortController | null>(null);
    const trendsAbortRef = useRef<AbortController | null>(null);
    const detailAbortRef = useRef<AbortController | null>(null);
    const importPollingAbortRef = useRef<AbortController | null>(null);


    // ——————————————————————————————————————————————————————————
    // TOUR SYSTEM
    // —————————————————————————————————————————————————————————— 


    /**
     * Fallback usato dal tour per riaprire la scheda cliente.
     *
     * Caso tipico:
     * il tour torna indietro su uno step che richiede la scheda aperta,
     * ma in quel momento non abbiamo appena cliccato il bottone cliente.
     *
     * In quel caso proviamo a riaprire la prima pratica che ha un cliente valido.
     * Se non esiste nessun cliente valido, il pannello semplicemente non si apre.
     */
    const getFallbackCustomerCodeForTour = useCallback(() => {
        const firstClaimWithCustomer = claims.find((claim) =>
            Boolean(String(claim?.customer?.code ?? "").trim())
        );
        return String(firstClaimWithCustomer?.customer?.code ?? "").trim();
    }, [claims]);

    /**
     * Controller UI del tour Sinistri COFACE.
     *
     * Qui centralizziamo anche la scheda cliente:
     * il layout non usa più uno state locale separato per aprire/chiudere
     * la CustomersPanel, ma delega tutto a questo hook.
     *
     * Risultato:
     * - wiring più semplice nel layout;
     * - apertura/chiusura coerente tra UI reale e tour;
     * - nessun impatto sul comportamento fuori dal tour.
     */
    const sinistriTourUi = useSinistriCofaceTourUi({
        getFallbackCustomerCode: getFallbackCustomerCodeForTour,
    });

    /**
     * Step runtime del tour Sinistri COFACE.
     *
     * Qui applichiamo i permessi reali dell'utente:
     * il tour può quindi saltare i blocchi non disponibili senza toccare
     * il comportamento dei componenti fuori dal percorso guidato.
     */
    const sinistriTourSteps = useMemo(
        () => buildSinistriCofaceTourSteps(sinistriTourPermissions),
        [sinistriTourPermissions]
    );

    /**
     * Mappa actions del tour Sinistri COFACE.
     *
     * `sinistriTourActions` collega le funzioni esposte dal controller UI
     * agli step definiti nella cartella `tour`.
     *
     * Nota importante:
     * non usiamo più indici fissi della sequenza completa.
     * Passiamo gli step runtime già filtrati, così le actions vengono agganciate
     * esattamente al percorso che l'utente vedrà davvero.
     */
    const sinistriTourActions = useMemo(
        () => buildSinistriCofaceTourActions({
            openFilters: sinistriTourUi.openFilters,
            closeFilters: sinistriTourUi.closeFilters,
            openExport: sinistriTourUi.openExport,
            closeExport: sinistriTourUi.closeExport,
            openMetricsMenu: sinistriTourUi.openMetricsMenu,
            closeMetricsMenu: sinistriTourUi.closeMetricsMenu,
            setPracticeInfoTab: sinistriTourUi.setPracticeInfoTab,
            openCustomerPanelForTour: sinistriTourUi.reopenCustomerPanelForTour,
            closeCustomerPanel: sinistriTourUi.closeCustomerPanel,
            openModPanel: sinistriTourUi.openModPanel,
            closeModPanel: sinistriTourUi.closeModPanel,
            resetTourScene: sinistriTourUi.resetTourScene,
            steps: sinistriTourSteps,
        }),
        [
            sinistriTourUi.openFilters,
            sinistriTourUi.closeFilters,
            sinistriTourUi.openExport,
            sinistriTourUi.closeExport,
            sinistriTourUi.openMetricsMenu,
            sinistriTourUi.closeMetricsMenu,
            sinistriTourUi.setPracticeInfoTab,
            sinistriTourUi.reopenCustomerPanelForTour,
            sinistriTourUi.closeCustomerPanel,
            sinistriTourUi.resetTourScene,
            sinistriTourUi.openModPanel,
            sinistriTourUi.closeModPanel,
            sinistriTourSteps,
        ]
    );

    const tour = useSectionTour({
        id: 'nex_v2_sinistri',
        version: '2.19.2',
        user: {
            id: scopeUser.details?._id ?? '',
            role: canCreate || canUpdate || canDelete ? 'Amministrativo' : 'Commerciale',
        },
        keys: 'sinistri',
        // La pagina passa il proprio percorso runtime per adattare il tour
        // ai permessi correnti senza modificare il registry globale.
        steps: sinistriTourSteps,
        actions: sinistriTourActions
    });


    // ——————————————————————————————————————————————————————————
    // EFFECTS
    // ——————————————————————————————————————————————————————————
    // cleanup globale in unmount per tutte le richieste ancora aperte
    useEffect(
        () => () => {
            listAbortRef.current?.abort();
            totalsAbortRef.current?.abort();
            trendsAbortRef.current?.abort();
            detailAbortRef.current?.abort();
            importPollingAbortRef.current?.abort();
        },
        []
    );


    // ——————————————————————————————————————————————————————————
    // CALLBACKS
    // ——————————————————————————————————————————————————————————
    /**
     * Reset del flow import preview/confirm/polling.
     * Puo mantenere il file selezionato quando il reset nasce da una nuova preview.
     * @param keepSelectedFile
     */
    const resetImportFlow = useCallback((keepSelectedFile = false) => {
        importPollingAbortRef.current?.abort();
        setPollingImport(false);
        setImportPreview(null);
        setImportConfirmResult(null);
        setImportJobPollingState(null);
        setPreviewFileKey("");
        if (!keepSelectedFile) {
            setImportSelectedFile(null);
        }
    }, []);

    /**
     * Adatta `AttachmentsForm` al formato interno basato su file singolo.
     * Se cambia il file, invalida automaticamente preview e stato import precedente.
     * @param next
     */
    const setImportSelectedFiles = useCallback((next: React.SetStateAction<File[]>) => {
        setImportSelectedFile((current) => {
            const currentFiles = current ? [current] : [];
            const nextFiles = typeof next === "function" ? next(currentFiles) : next;
            const nextFile = Array.isArray(nextFiles) ? nextFiles.at(-1) ?? null : null;

            if (buildImportFileKey(nextFile) !== buildImportFileKey(current)) {
                resetImportFlow(true);
            }

            return nextFile;
        });
    }, [resetImportFlow]);

    /**
     * Gestore centralizzato errori API.
     * Un errore operativo non equivale a revoca del permesso di consultazione.
     * @param error
     * @param fallbackMessage
     */
    const handleApiError = useCallback((error: unknown, fallbackMessage: string) => {
        if (!current() || isAbortError(error)) return;

        const apiError = error as CofaceApiError;
        if (apiError?.status === 403) {
            enqueueSnackbar(fallbackMessage + " Operazione non autorizzata.", {
                title: "Accesso negato",
                type: "warning",
            });
            return;
        }

        enqueueSnackbar(apiError?.message || fallbackMessage, {
            title: "Ops..",
            type: apiError?.status === 409 ? "warning" : "error",
        });
    }, [current]);

    /**
     * Carica la pagina pratiche applicando filtri correnti o override esplicito.
     * Aborta eventuali richieste precedenti per evitare race condition.
     * @param filtersOverride
     * @returns
     */
    const loadClaimsPage = useCallback(
        async (filtersOverride?: CofaceFiltersApplied) => {
            if (!canView || !current()) return false;

            const filters = filtersOverride ?? appliedFilters;
            setLoadingList(true);

            listAbortRef.current?.abort();
            const controller = new AbortController();
            listAbortRef.current = controller;
            try {

                const response = await getClaims({
                    page: 1,
                    pageSize: PAGE_SIZE,
                    filters,
                    sortState: DEFAULT_SORT,
                    abortController: controller,
                });

                if (!current() || controller.signal.aborted || listAbortRef.current !== controller) return false;
                setForbidden(false);
                setClaims(response.items);
                setTotalClaims(response.total);
                return true;
            } catch (error) {
                if (!current() || controller.signal.aborted || listAbortRef.current !== controller || isAbortError(error)) return false;
                if ((error as CofaceApiError)?.status === 403) {
                    setForbidden(true);
                    setClaims([]);
                    setTotalClaims(0);
                }
                handleApiError(error, "Errore nel recupero delle pratiche COFACE.");
                return false;
            } finally {
                if (current() && listAbortRef.current === controller) setLoadingList(false);
            }
        },
        [appliedFilters, canView, handleApiError, current]
    );

    /**
     * Ricarica KPI e trend in parallelo con error handling indipendente.
     * @param filtersOverride
     */
    const refreshAggregates = useCallback(
        async (filtersOverride?: CofaceFiltersApplied) => {
            if (!canView || !current()) return;
            const filters = filtersOverride ?? appliedFilters;

            totalsAbortRef.current?.abort();
            trendsAbortRef.current?.abort();

            const totalsController = new AbortController();
            const trendsController = new AbortController();
            totalsAbortRef.current = totalsController;
            trendsAbortRef.current = trendsController;

            setLoadingTotals(true);
            setLoadingTrends(true);

            const [totalsResult, trendsResult] = await Promise.allSettled([
                getTotals({ filters, abortController: totalsController }),
                getTrends({ filters, abortController: trendsController }),
            ]);

            if (!current() || totalsController.signal.aborted || trendsController.signal.aborted) return;
            if (totalsResult.status === "fulfilled") {
                setTotals(totalsResult.value);
            } else if (!isAbortError(totalsResult.reason)) {
                handleApiError(totalsResult.reason, "Errore nel calcolo KPI Sinistri COFACE.");
                setTotals(null);
            }

            if (trendsResult.status === "fulfilled") {
                setTrends(trendsResult.value);
            } else if (!isAbortError(trendsResult.reason)) {
                handleApiError(trendsResult.reason, "Errore nel caricamento dei trend COFACE.");
                setTrends([]);
            }

            setLoadingTotals(false);
            setLoadingTrends(false);
        },
        [appliedFilters, canView, handleApiError, current]
    );

    /**
     * Refresh completo del layout: lista pratiche e aggregati.
     */
    const reloadAll = useCallback(async () => {
        await Promise.all([
            loadClaimsPage(appliedFilters),
            refreshAggregates(appliedFilters),
        ]);
    }, [appliedFilters, loadClaimsPage, refreshAggregates]);

    // primo caricamento quando authz e capability sono disponibili
    useEffect(() => {
        if (!canView || !current()) return;
        void reloadAll();
    }, [canView, current, reloadAll]);

    // debounce lookup clienti del menu filtri top bar
    useEffect(() => {
        const query = filterCustomerSearch.trim();

        if (!canView || !current() || query.length < 2) {
            setFilterCustomerOptions([]);
            setFilterCustomerLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            if (!current() || controller.signal.aborted) return;
            setFilterCustomerLoading(true);
            searchCustomersLookup({
                query,
                abortController: controller,
            })
                .then((items) => { if (current() && !controller.signal.aborted) setFilterCustomerOptions(items); })
                .catch((error) => {
                    if (!current() || controller.signal.aborted) return;
                    setFilterCustomerOptions([]);
                    handleApiError(error, "Errore durante la ricerca clienti.");
                })
                .finally(() => { if (current() && !controller.signal.aborted) setFilterCustomerLoading(false); });
        }, CUSTOMER_LOOKUP_DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [canView, filterCustomerSearch, handleApiError, current]);

    // debounce lookup clienti dedicata al dialog create/edit pratica
    useEffect(() => {
        const query = dialogCustomerSearch.trim();

        if (!canView || !current() || query.length < 2) {
            setDialogCustomerOptions([]);
            setDialogCustomerLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            if (!current() || controller.signal.aborted) return;
            setDialogCustomerLoading(true);
            searchCustomersLookup({
                query,
                abortController: controller,
            })
                .then((items) => { if (current() && !controller.signal.aborted) setDialogCustomerOptions(items); })
                .catch((error) => {
                    if (!current() || controller.signal.aborted) return;
                    setDialogCustomerOptions([]);
                    handleApiError(error, "Errore durante la ricerca clienti.");
                })
                .finally(() => { if (current() && !controller.signal.aborted) setDialogCustomerLoading(false); });
        }, CUSTOMER_LOOKUP_DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [canView, dialogCustomerSearch, handleApiError, current]);

    // polling del job import fino a stato terminale o chiusura dialog
    useEffect(() => {
        if (
            !current() || !canImport || !importDialogOpen ||
            !importJobPollingState?.jobId ||
            importJobPollingState.status !== "RUNNING"
        ) {
            setPollingImport(false);
            importPollingAbortRef.current?.abort();
            return;
        }

        let cancelled = false;
        let timer: number | null = null;
        setPollingImport(true);

        const tick = async () => {
            if (!current() || cancelled) return;
            importPollingAbortRef.current?.abort();
            const controller = new AbortController();
            importPollingAbortRef.current = controller;

            try {
                const nextJob = await getImportJob({
                    jobId: importJobPollingState.jobId,
                    abortController: controller,
                });
                if (!current() || cancelled || controller.signal.aborted) return;

                setImportJobPollingState(nextJob);
                setImportConfirmResult((prev) => mergePolledJob(prev, nextJob));

                if (TERMINAL_IMPORT_STATUSES.has(nextJob.status)) {
                    setPollingImport(false);

                    if (nextJob.status === "COMPLETED") {
                        const errorCount = getImportErrorCount(nextJob);
                        enqueueSnackbar(
                            errorCount > 0
                                ? "Import Sinistri COFACE completato con righe non importate."
                                : "Import Sinistri COFACE completato.",
                            {
                                title: errorCount > 0 ? "Import parziale" : "Import completato",
                                type: errorCount > 0 ? "warning" : "success",
                            }
                        );
                        void reloadAll();
                    }

                    if (nextJob.status === "FAILED") {
                        enqueueSnackbar(
                            nextJob.errorMessage || "Il job di import e terminato con errore.",
                            {
                                title: "Import fallito",
                                type: "error",
                            }
                        );
                    }

                    return;
                }

                timer = window.setTimeout(tick, 1500);
            } catch (error) {
                if (!current() || isAbortError(error) || cancelled) return;
                setPollingImport(false);
                handleApiError(error, "Errore nel polling del job di import.");
            }
        };

        timer = window.setTimeout(tick, 1200);

        return () => {
            cancelled = true;
            importPollingAbortRef.current?.abort();
            if (timer) window.clearTimeout(timer);
        };
    }, [
        handleApiError,
        current, canImport,
        importDialogOpen,
        importJobPollingState?.jobId,
        importJobPollingState?.status,
        reloadAll,
    ]);

    /**
     * Applica il draft filtri garantendo sempre un anno valorizzato.
     */
    const handleApplyFilters = useCallback(() => {
        setAppliedFilters({
            ...draftFilters,
            competenceYears: normalizeCofaceCompetenceYears(
                draftFilters.competenceYears,
                defaultYear
            ),
        });
    }, [defaultYear, draftFilters]);

    /**
     * Ripristina i filtri default sia nel draft che nello stato applicato.
     */
    const handleResetFilters = useCallback(() => {
        const nextFilters = EMPTY_COFACE_FILTERS(defaultYear);
        setDraftFilters(nextFilters);
        setAppliedFilters(nextFilters);
    }, [defaultYear]);

    /**
     * Apre il dialog in modalita creazione con pratica minima gia inizializzata.
     */
    const handleOpenCreate = useCallback(() => {
        if (!canCreate || !current()) return;
        const selectedYears = normalizeCofaceCompetenceYears(
            draftFilters.competenceYears,
            defaultYear
        );
        const selectedYear = Math.max(
            ...selectedYears.map((value) => Number(value)).filter((value) => Number.isFinite(value)),
            defaultYear
        );

        detailAbortRef.current?.abort();
        detailAbortRef.current = null;
        setLoadingClaimDetails(false);
        setClaimDialogMode("create");
        setSelectedClaim({
            _id: "",
            competenceYear: selectedYear,
            source: { kind: "MANUAL" },
        } as CofaceClaimDetail);
        /**
         * Il dialog create/edit oggi è controllato dal controller UI condiviso
         * con il tour. Apriamo quindi la stessa modale usata anche in modifica,
         * partendo in modo esplicito dalla tab iniziale "Dati pratica".
         */
        sinistriTourUi.openModPanel("practice");
    }, [canCreate, current, defaultYear, draftFilters.competenceYears, sinistriTourUi]);

    /**
     * Carica il dettaglio pratica e apre il dialog in modalita edit.
     * Inietta il cliente nel lookup locale se manca tra le option correnti.
     * @param claim
     */
    const handleOpenEdit = useCallback(
        async (claim: CofaceClaimListItem) => {
            if (!canView || !current()) return;

            detailAbortRef.current?.abort();
            const controller = new AbortController();
            detailAbortRef.current = controller;
            setLoadingClaimDetails(true);
            try {
                const detail = await getClaim({
                    claimId: claim._id,
                    abortController: controller,
                });
                if (!current() || controller.signal.aborted || detailAbortRef.current !== controller) return;

                setSelectedClaim(detail);
                if (!canUpdate) { setReadOnlyFilesOpen(true); return; }
                setDialogCustomerOptions((prev) => {
                    const code = safeString(detail.customer?.code);
                    const name = safeString(detail.customer?.name);
                    if (!code || !name) return prev;
                    const exists = prev.some((item) => safeString(item.codiceCliente) === code);
                    if (exists) return prev;
                    return [
                        ...prev,
                        {
                            id: safeString(detail.customer?.mongoCustomerId) || `coface-${code}`,
                            codiceCliente: code,
                            ragioneSociale: name,
                        },
                    ];
                });
                setClaimDialogMode("edit");
                // Apertura normale da UI utente:
                // qui non passiamo nessuna tab, quindi `openModPanel()`
                // usa il comportamento di default e apre la modale
                // partendo da "Dati pratica".
                sinistriTourUi.openModPanel();
            } catch (error) {
                if (!current() || isAbortError(error) || detailAbortRef.current !== controller) return;
                handleApiError(error, "Errore nel recupero del dettaglio pratica.");
            } finally {
                if (current() && detailAbortRef.current === controller) {
                    detailAbortRef.current = null;
                    setLoadingClaimDetails(false);
                }
            }
        },
        [canView, canUpdate, handleApiError, current, sinistriTourUi]
    );

    /**
     * Carica in sequenza i nuovi allegati staged dopo create/update pratica.
     * @param claimId
     * @param files
     */
    const uploadStagedFiles = useCallback(async (claimId: string, files: File[]) => {
        for (const file of files) {
            if (!current() || !canManageAttachments) throw new DOMException("Operazione annullata", "AbortError");
            await uploadClaimFile({ claimId, file, abortController: lifetime.current! });
        }
    }, [current, canManageAttachments]);

    /**
     * Salva il draft pratica gestendo validazione FE, create/update e conflitto `409`.
     * @param values
     */
    const handleSubmitClaim = useCallback(
        async (values: CofaceFormValues) => {
            if (!current() || (claimDialogMode === "create" ? !canCreate : !canUpdate)) return;
            if (claimDialogMode === "edit" && !selectedClaim?._id) return;
            if (values.stagedFiles.length && !canManageAttachments) {
                enqueueSnackbar("Il gruppo attivo non è autorizzato a caricare allegati.", { title: "Accesso negato", type: "warning" });
                return;
            }
            const validationErrors = validateCofaceForm(values, claimDialogMode);
            if (hasCofaceFormValidationErrors(validationErrors)) {
                enqueueSnackbar(getFirstCofaceFormValidationMessage(validationErrors), {
                    title: "Validazione",
                    type: "warning",
                });
                return;
            }

            setLoadingClaimDialog(true);
            let saved = false;
            try {
                if (claimDialogMode === "create") {
                    const created = await createClaim({ values, abortController: lifetime.current! });
                    saved = true;
                    if (!current()) return;
                    if (values.stagedFiles.length > 0 && created?._id) {
                        await uploadStagedFiles(created._id, values.stagedFiles);
                    }
                    if (!current()) return;
                    enqueueSnackbar("Pratica COFACE creata correttamente.", {
                        title: "Salvata",
                        type: "success",
                    });
                } else if (selectedClaim?._id) {
                    const updated = await updateClaim({
                        claimId: selectedClaim._id,
                        values,
                        expectedVersion: selectedClaim.version ?? values.expectedVersion,
                        abortController: lifetime.current!,
                    });
                    saved = true;
                    if (!current()) return;
                    if (values.stagedFiles.length > 0 && updated?._id) {
                        await uploadStagedFiles(updated._id, values.stagedFiles);
                    }
                    if (!current()) return;
                    enqueueSnackbar("Pratica COFACE aggiornata correttamente.", {
                        title: "Salvata",
                        type: "success",
                    });
                }

                // Chiudiamo tramite il controller condiviso per tenere allineati
                // flusso utente normale e flusso guidato del tour.
                sinistriTourUi.closeModPanel();
                setSelectedClaim(null);
                await reloadAll();
            } catch (error) {
                if (!current() || isAbortError(error)) return;
                if (saved) {
                    enqueueSnackbar("Pratica salvata; il caricamento degli allegati non è stato completato. Verifica gli allegati prima di riprovare.", { title: "Salvataggio parziale", type: "warning" });
                    sinistriTourUi.closeModPanel();
                    setSelectedClaim(null);
                    await reloadAll();
                    return;
                }
                const apiError = error as CofaceApiError;
                if (apiError?.status === 409 && selectedClaim?._id) {
                    handleApiError(
                        error,
                        "La pratica e stata aggiornata da un altro utente."
                    );
                    try {
                        const latest = await getClaim({ claimId: selectedClaim._id, abortController: lifetime.current! });
                        if (!current()) return;
                        setSelectedClaim(latest);
                    } catch {
                    }
                    return;
                }
                handleApiError(error, "Errore durante il salvataggio della pratica.");
            } finally {
                if (current()) setLoadingClaimDialog(false);
            }
        },
        [claimDialogMode, canCreate, canUpdate, canManageAttachments, current, handleApiError, reloadAll, selectedClaim?._id, selectedClaim?.version, sinistriTourUi, uploadStagedFiles]
    );

    /**
     * Conferma eliminazione pratica e chiude il dialog se punta alla stessa voce.
     */
    const handleConfirmDelete = useCallback(async () => {
        if (!current() || !deleteCandidate?._id || !canDelete) return;

        setLoadingDelete(true);
        try {
            await deleteClaim({ claimId: deleteCandidate._id, abortController: lifetime.current! });
            if (!current()) return;
            enqueueSnackbar("Pratica eliminata correttamente.", {
                title: "Eliminata",
                type: "success",
            });
            setDeleteCandidate(null);
            if (selectedClaim?._id === deleteCandidate._id) {
                // Se eliminiamo proprio la pratica aperta, usiamo lo stesso
                // controller della modale per evitare stati disallineati.
                sinistriTourUi.closeModPanel();
                setSelectedClaim(null);
            }
            await reloadAll();
        } catch (error) {
            handleApiError(error, "Errore durante l'eliminazione della pratica.");
        } finally {
            if (current()) setLoadingDelete(false);
        }
    }, [canDelete, current, deleteCandidate?._id, handleApiError, reloadAll, selectedClaim?._id, sinistriTourUi]);

    /**
     * Scarica un allegato della pratica selezionata.
     * @param file
     */
    const handleDownloadAttachment = useCallback(
        async (file: CofaceClaimFile) => {
            if (!current() || !canView || !selectedClaim?._id) return;

            try {
                const result = await downloadClaimFile({
                    claimId: selectedClaim._id,
                    fileId: file._id,
                    abortController: lifetime.current!,
                });

                if (!current()) return;
                if (result.kind !== "blob") {
                    throw new Error("Download allegato non disponibile.");
                }

                triggerBlobDownload(
                    result.blob,
                    result.filename || safeString(file.originalName || file.fileName) || "allegato"
                );
            } catch (error) {
                handleApiError(error, "Errore durante il download dell'allegato.");
            }
        },
        [handleApiError, selectedClaim?._id, canView, current]
    );

    /**
     * Elimina un allegato, ricarica il dettaglio e riallinea lista/KPI.
     * @param file
     */
    const handleDeleteAttachment = useCallback(
        async (file: CofaceClaimFile) => {
            if (!current() || !selectedClaim?._id || !canManageAttachments) return;

            setAttachmentDeletingId(file._id);
            try {
                await deleteClaimFile({
                    claimId: selectedClaim._id,
                    fileId: file._id,
                    abortController: lifetime.current!,
                });
                if (!current()) return;
                const refreshed = await getClaim({ claimId: selectedClaim._id, abortController: lifetime.current! });
                if (!current()) return;
                setSelectedClaim(refreshed);
                enqueueSnackbar("Allegato eliminato.", {
                    title: "Aggiornato",
                    type: "success",
                });
                await reloadAll();
            } catch (error) {
                handleApiError(error, "Errore durante l'eliminazione dell'allegato.");
            } finally {
                if (current()) setAttachmentDeletingId(null);
            }
        },
        [canManageAttachments, current, handleApiError, reloadAll, selectedClaim?._id]
    );

    /**
     * Esegue l'export del dataset filtrato nel formato richiesto.
     * @param format
     */
    const handleExport = useCallback(
        async (format: "csv" | "xlsx") => {
            if (!canExport || !current()) return;

            try {
                const result = await exportClaims({
                    filters: appliedFilters,
                    sortState: DEFAULT_SORT,
                    format,
                    abortController: lifetime.current!,
                });

                if (!current()) return;
                if (result.kind !== "blob") {
                    throw new Error("Export non disponibile.");
                }

                triggerBlobDownload(
                    result.blob,
                    result.filename || `sinistri-coface.${format}`
                );
            } catch (error) {
                handleApiError(error, "Errore durante l'export dei sinistri COFACE.");
            }
        },
        [appliedFilters, canExport, handleApiError, current]
    );

    /**
     * Genera la preview import del file excel selezionato.
     * @param file
     */
    const handlePreviewImport = useCallback(
        async (file: File) => {
            if (!canImport || !current()) return;

            setLoadingImportPreview(true);
            try {
                const preview = await previewClaimsImport({ file, abortController: lifetime.current! });
                if (!current()) return;
                setImportPreview(preview);
                setImportConfirmResult(null);
                setImportJobPollingState(null);
                setPreviewFileKey(buildImportFileKey(file));

                enqueueSnackbar("Preview import pronta. Controlla il riepilogo e conferma.", {
                    title: "Preview pronta",
                    type: "success",
                });
            } catch (error) {
                handleApiError(error, "Errore durante la preview dell'import.");
            } finally {
                if (current()) setLoadingImportPreview(false);
            }
        },
        [canImport, current, handleApiError]
    );

    /**
     * Conferma l'import reale.
     * Se il backend risponde `RUNNING`, inizializza il polling del job.
     * @param file
     */
    const handleConfirmImport = useCallback(
        async (file: File) => {
            if (!canImport || !current()) return;
            if (!importPreview || previewFileKey !== buildImportFileKey(file)) {
                enqueueSnackbar("Genera prima la preview del file selezionato.", {
                    title: "Preview richiesta",
                    type: "warning",
                });
                return;
            }

            setLoadingImportConfirm(true);
            try {
                const result = await confirmClaimsImport({ file, abortController: lifetime.current! });
                if (!current()) return;
                setImportConfirmResult(result);

                if (result.status === "RUNNING") {
                    setImportJobPollingState(toPollingState(result));
                    enqueueSnackbar("Import avviato. Attendo il report finale.", {
                        title: "Import in corso",
                        type: "info",
                    });
                    return;
                }

                setImportJobPollingState(null);

                if (result.status === "COMPLETED") {
                    const errorCount = getImportErrorCount(result);
                    enqueueSnackbar(
                        errorCount > 0
                            ? "Import completato con righe non importate."
                            : "Import completato.",
                        {
                            title: errorCount > 0 ? "Import parziale" : "Import",
                            type: errorCount > 0 ? "warning" : "success",
                        }
                    );
                    await reloadAll();
                }

                if (result.status === "FAILED") {
                    enqueueSnackbar(
                        result.errorMessage || "Il backend ha terminato l'import con errore.",
                        {
                            title: "Import fallito",
                            type: "error",
                        }
                    );
                }
            } catch (error) {
                handleApiError(error, "Errore durante l'import reale.");
            } finally {
                if (current()) setLoadingImportConfirm(false);
            }
        },
        [canImport, current, handleApiError, importPreview, previewFileKey, reloadAll]
    );


    // ——————————————————————————————————————————————————————————
    // MEMO
    // ——————————————————————————————————————————————————————————
    // count filtri e tooltip esposti dal top bar
    const filtersCount = useMemo(() => {
        let count = 0;
        const labels: string[] = [];
        count += 1;
        labels.push(`Anni ${buildCofaceYearsLabel(draftFilters.competenceYears)}`);

        const add = (condition: boolean, label: string) => {
            if (!condition) return;
            count += 1;
            labels.push(label);
        };

        add(Boolean(safeString(draftFilters.customerCode)), `Cliente ${draftFilters.customerCode}`);
        add(Boolean(safeString(draftFilters.agentName)), `Agente ${draftFilters.agentName}`);

        return {
            count,
            tooltip: labels.join(" · "),
        };
    }, [draftFilters]);

    // adapter richiesto dal dialog import basato su array file
    const selectedImportFiles = useMemo(
        () => (importSelectedFile ? [importSelectedFile] : []),
        [importSelectedFile]
    );

    // totals con recuperi eventualmente ricalcolati sul dataset locale completo
    const effectiveTotals = useMemo(
        () => buildEffectiveCofaceTotals(totals, claims, totalClaims),
        [claims, totalClaims, totals]
    );

    const appliedCompetenceYears = useMemo(
        () => normalizeCofaceCompetenceYears(appliedFilters.competenceYears, defaultYear),
        [appliedFilters.competenceYears, defaultYear]
    );

    const appliedYearsLabel = useMemo(
        () => buildCofaceYearsLabel(appliedCompetenceYears),
        [appliedCompetenceYears]
    );

    const appliedYearsNumbers = useMemo(
        () =>
            appliedCompetenceYears
                .map((value) => Number(value))
                .filter((value) => Number.isFinite(value)),
        [appliedCompetenceYears]
    );

    // ——————————————————————————————————————————————————————————
    // GUARD RENDER
    // ——————————————————————————————————————————————————————————
    if (forbidden) {
        return (
            <DashboardLayout>
                <div className="rounded-2xl border nex-op-status-warning p-6 text-sm shadow-sm">
                    Consultazione delle pratiche non autorizzata per il gruppo attivo.
                </div>
            </DashboardLayout>
        );
    }


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <DashboardLayout>
            <div className="isolate shrink-0 pb-6">
                <CofaceTopBar
                    draftFilters={draftFilters}
                    setDraftFilters={setDraftFilters}
                    filtersOpen={sinistriTourUi.filtersOpen}
                    exportOpen={sinistriTourUi.exportOpen}
                    loading={loadingList || loadingClaimDetails}
                    filtersCount={filtersCount.count}
                    filtersTooltip={filtersCount.tooltip}
                    customerLookupOptions={filterCustomerOptions}
                    customerLookupLoading={filterCustomerLoading}
                    onCustomerLookupSearch={setFilterCustomerSearch}
                    onApplyFilters={handleApplyFilters}
                    onResetFilters={handleResetFilters}
                    // Colleghiamo il menu filtri al controller UI del tour,
                    // così le actions possono aprirlo e chiuderlo.
                    onOpenFilters={sinistriTourUi.openFilters}
                    onCloseFilters={sinistriTourUi.closeFilters}
                    onOpenCreate={handleOpenCreate}
                    onOpenImport={() => { if (canImport && current()) setImportDialogOpen(true); }}
                    // Colleghiamo il menu export al controller UI del tour,
                    // così le actions possono aprirlo e chiuderlo.
                    onOpenExport={sinistriTourUi.openExport}
                    onCloseExport={sinistriTourUi.closeExport}
                    onExport={handleExport}
                    canCreate={canCreate}
                    canImport={canImport}
                    canExport={canExport}
                />
                <span data-tour="box-sinistri">
                    <CofaceStatsPanels
                        totals={effectiveTotals}
                        loading={loadingTotals}
                        yearsLabel={appliedYearsLabel}
                        showCharts={showCharts}
                        onToggleCharts={() => setShowCharts((prev) => !prev)}
                    /></span>

                {showCharts && (
                    <CofaceTrendCharts
                        data={trends}
                        totals={effectiveTotals}
                        selectedYears={appliedYearsNumbers}
                        claims={claims}
                        totalClaims={totalClaims}
                        loading={loadingTotals || loadingTrends}
                        claimsLoading={loadingList}
                        // Colleghiamo il menu metriche al controller UI del tour,
                        // così le actions possono aprirlo e chiuderlo.
                        metricsMenuOpen={sinistriTourUi.metricsMenuOpen}
                        onOpenMetricsMenu={sinistriTourUi.openMetricsMenu}
                        onCloseMetricsMenu={sinistriTourUi.closeMetricsMenu}
                    />
                )}

                <CofaceClaimsBoard
                    items={claims}
                    loading={loadingList}
                    onOpenCustomer={sinistriTourUi.openCustomerPanel}
                    onEdit={handleOpenEdit}
                    onDelete={(claim) => {
                        if (!canDelete || !current()) return;
                        setDeleteCandidate(claim);
                    }}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    tourActiveTab={sinistriTourUi.practiceInfoTab}
                    onTourActiveTabChange={sinistriTourUi.setPracticeInfoTab}
                />
            </div>

            <CofaceClaimDialog
                scopeUser={scopeUser}
                open={sinistriTourUi.modPanelOpen && (claimDialogMode === "create" ? canCreate : canUpdate)}
                mode={claimDialogMode}
                claim={selectedClaim}
                loading={loadingClaimDialog}
                canManageAttachments={canManageAttachments}
                customerLookupOptions={dialogCustomerOptions}
                // Colleghiamo il pannello di modifica al controller UI del tour,
                // così le actions possono aprirlo e chiuderlo.
                // Il dialog ora non decide da solo quale tab mostrare:
                // legge lo stato dal controller UI condiviso con il tour.
                //
                // Risultato pratico:
                // - se l'utente clicca un tab, aggiorniamo questo stato centrale;
                // - se il tour entra o torna indietro su uno step, può riaprire
                //   la modale direttamente sulla tab giusta.
                activeTab={sinistriTourUi.modPanelTab}
                onActiveTabChange={sinistriTourUi.setModPanelTab}
                customerLookupLoading={dialogCustomerLoading}
                onCustomerLookupSearch={setDialogCustomerSearch}
                onClose={() => {
                    if (loadingClaimDialog) return;
                    sinistriTourUi.closeModPanel();
                    // Durante il tour teniamo il dettaglio in memoria:
                    // gli step "indietro" riaprono la modale senza rifetch,
                    // quindi perdere `selectedClaim` qui romperebbe il contesto.
                    if (!tour.isOpen) {
                        setSelectedClaim(null);
                    }
                }}
                onSubmit={handleSubmitClaim}
                onDownloadFile={handleDownloadAttachment}
                onDeleteFile={handleDeleteAttachment}
                deletingFileId={attachmentDeletingId}
            />

            <FDDialog
                open={readOnlyFilesOpen && !canUpdate}
                title="Allegati pratica COFACE"
                onClose={() => { setReadOnlyFilesOpen(false); setSelectedClaim(null); }}
                customActions={<FDButton onClick={() => { setReadOnlyFilesOpen(false); setSelectedClaim(null); }}>Chiudi</FDButton>}
            >
                <div className="space-y-2">
                    {(selectedClaim?.files ?? []).filter(file => !safeString(file.deletedAt)).map(file =>
                        <div key={file._id} className="flex items-center justify-between gap-3">
                            <span>{safeString(file.originalName || file.fileName) || "Allegato"}</span>
                            <FDButton onClick={() => void handleDownloadAttachment(file)}>Scarica</FDButton>
                        </div>
                    )}
                    {!(selectedClaim?.files ?? []).some(file => !safeString(file.deletedAt)) && <span>Nessun allegato disponibile.</span>}
                </div>
            </FDDialog>

            <CofaceImportDialog
                open={canImport && importDialogOpen}
                selectedFiles={selectedImportFiles}
                setSelectedFiles={setImportSelectedFiles}
                preview={importPreview}
                confirmResult={importConfirmResult}
                jobPollingState={importJobPollingState}
                previewReady={Boolean(
                    importPreview &&
                    previewFileKey &&
                    previewFileKey === buildImportFileKey(importSelectedFile)
                )}
                loadingPreview={loadingImportPreview}
                loadingConfirm={loadingImportConfirm}
                polling={pollingImport}
                onClose={() => {
                    if (
                        loadingImportPreview ||
                        loadingImportConfirm ||
                        pollingImport ||
                        importJobPollingState?.status === "RUNNING"
                    ) {
                        return;
                    }
                    setImportDialogOpen(false);
                    resetImportFlow();
                }}
                onPreviewImport={handlePreviewImport}
                onConfirmImport={handleConfirmImport}
            />

            <FDDialog
                open={canDelete && Boolean(deleteCandidate)}
                onClose={() => (loadingDelete ? undefined : setDeleteCandidate(null))}
                title="Conferma eliminazione"
                confirmText="Elimina"
                color="error"
                loading={loadingDelete}
                onConfirm={handleConfirmDelete}
            >
                <div className="text-sm nex-op-secondary">
                    Vuoi eliminare la pratica{" "}
                    <span className="font-semibold nex-op-text">
                        {safeString(deleteCandidate?.claimCode) || safeString(deleteCandidate?._id)}
                    </span>
                    ?
                </div>
            </FDDialog>

            {/* Il pannello cliente usa lo stesso stato centrale del tour/UI:
                - stringa vuota => pannello chiuso
                - codice cliente valorizzato => pannello aperto su quel cliente */}
            <CustomersPanel
                cliente={sinistriTourUi.customersPanelCode}
                openFor={sinistriTourUi.customersPanelCode}
                // Anche la chiusura manuale passa dallo stesso controller centrale.
                onClose={sinistriTourUi.closeCustomerPanel}
                // Lock tour-specifico della scheda cliente per il flusso Sinistri COFACE.
                interactionLockConfig={sinistriCustomerPanelInteractionLockConfig}
            />

            <Tooltip
                id="coface-general-tooltip"
                place="bottom"
                style={{
                    maxWidth: "18vw",
                    minWidth: 140,
                    fontSize: "0.85rem",
                    textAlign: "center",
                    zIndex: 9999,
                }}
            />
        </DashboardLayout>
    );
}
