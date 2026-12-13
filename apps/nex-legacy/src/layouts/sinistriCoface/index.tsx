import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { enqueueSnackbar } from "components/MessageBox";
import { FDDialog } from "@nex/fd-ui";
import { Tooltip } from "react-tooltip";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import { CAPS } from "authz/caps";
import { useAuthz } from "authz/useAuthz";
import { useGeneralDataContext } from "context/GeneralDataContext";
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
import { buildAgentLookupOptions } from "./selectHelpers";
//tour
import { useSectionTour } from 'tour/useSectionTour';
import { Role } from 'tour/types';
import { useUserContext } from "context/UserContext";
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
    const { hasCap, isReady } = useAuthz();
    const { globalData } = useGeneralDataContext();
    const defaultYear = COFACE_DEFAULT_YEAR;

    // capability FE derivate dal sistema authz
    const canView = true; // hasCap(CAPS.SINISTRI_COFACE_VIEW);
    const canCreate = hasCap(CAPS.SINISTRI_COFACE_CREATE);
    const canUpdate = hasCap(CAPS.SINISTRI_COFACE_UPDATE);
    const canDelete = hasCap(CAPS.SINISTRI_COFACE_DELETE);
    const canManageAttachments = hasCap(CAPS.SINISTRI_COFACE_UPDATE);
    const canImport = hasCap(CAPS.SINISTRI_COFACE_IMPORT);
    const canExport = true; // hasCap(CAPS.SINISTRI_COFACE_EXPORT);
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
    // evita snackbar duplicate su sequenze ravvicinate di 403
    const forbiddenToastShownRef = useRef(false);


    // ——————————————————————————————————————————————————————————
    // TOUR SYSTEM
    // —————————————————————————————————————————————————————————— 
    const [userContext] = useUserContext() as any;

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
            id: userContext?.details?._id ?? '',
            role: (userContext?.details?.ruolo as Role) ?? 'Tester',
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
     * Intercetta `403` per mostrare il guard render dedicato e deduplica le snackbar.
     * @param error
     * @param fallbackMessage
     */
    const handleApiError = useCallback((error: unknown, fallbackMessage: string) => {
        if (isAbortError(error)) return;

        const apiError = error as CofaceApiError;
        if (apiError?.status === 403) {
            setForbidden(true);
            if (!forbiddenToastShownRef.current) {
                enqueueSnackbar("Non sei autorizzato ad accedere a Sinistri COFACE.", {
                    title: "Accesso negato",
                    type: "warning",
                });
                forbiddenToastShownRef.current = true;
            }
            return;
        }

        enqueueSnackbar(apiError?.message || fallbackMessage, {
            title: "Ops..",
            type: apiError?.status === 409 ? "warning" : "error",
        });
    }, []);

    /**
     * Carica la pagina pratiche applicando filtri correnti o override esplicito.
     * Aborta eventuali richieste precedenti per evitare race condition.
     * @param filtersOverride
     * @returns
     */
    const loadClaimsPage = useCallback(
        async (filtersOverride?: CofaceFiltersApplied) => {
            if (!canView) return false;

            const filters = filtersOverride ?? appliedFilters;
            setLoadingList(true);

            try {
                listAbortRef.current?.abort();
                const controller = new AbortController();
                listAbortRef.current = controller;

                const response = await getClaims({
                    page: 1,
                    pageSize: PAGE_SIZE,
                    filters,
                    sortState: DEFAULT_SORT,
                    abortController: controller,
                });

                forbiddenToastShownRef.current = false;
                setForbidden(false);
                setClaims(response.items);
                setTotalClaims(response.total);
                return true;
            } catch (error) {
                if ((error as CofaceApiError)?.status === 403) {
                    setClaims([]);
                    setTotalClaims(0);
                }
                handleApiError(error, "Errore nel recupero delle pratiche COFACE.");
                return false;
            } finally {
                setLoadingList(false);
            }
        },
        [appliedFilters, canView, handleApiError]
    );

    /**
     * Ricarica KPI e trend in parallelo con error handling indipendente.
     * @param filtersOverride
     */
    const refreshAggregates = useCallback(
        async (filtersOverride?: CofaceFiltersApplied) => {
            if (!canView) return;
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
        [appliedFilters, canView, handleApiError]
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
        if (!isReady || !canView) return;
        void reloadAll();
    }, [canView, isReady, reloadAll]);

    // debounce lookup clienti del menu filtri top bar
    useEffect(() => {
        const query = filterCustomerSearch.trim();

        if (query.length < 2) {
            setFilterCustomerOptions([]);
            setFilterCustomerLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            setFilterCustomerLoading(true);
            searchCustomersLookup({
                query,
                abortController: controller,
            })
                .then((items) => setFilterCustomerOptions(items))
                .catch((error) =>
                    handleApiError(error, "Errore durante la ricerca clienti.")
                )
                .finally(() => setFilterCustomerLoading(false));
        }, CUSTOMER_LOOKUP_DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [filterCustomerSearch, handleApiError]);

    // debounce lookup clienti dedicata al dialog create/edit pratica
    useEffect(() => {
        const query = dialogCustomerSearch.trim();

        if (query.length < 2) {
            setDialogCustomerOptions([]);
            setDialogCustomerLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            setDialogCustomerLoading(true);
            searchCustomersLookup({
                query,
                abortController: controller,
            })
                .then((items) => setDialogCustomerOptions(items))
                .catch((error) =>
                    handleApiError(error, "Errore durante la ricerca clienti.")
                )
                .finally(() => setDialogCustomerLoading(false));
        }, CUSTOMER_LOOKUP_DEBOUNCE_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [dialogCustomerSearch, handleApiError]);

    // polling del job import fino a stato terminale o chiusura dialog
    useEffect(() => {
        if (
            !importDialogOpen ||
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
            importPollingAbortRef.current?.abort();
            const controller = new AbortController();
            importPollingAbortRef.current = controller;

            try {
                const nextJob = await getImportJob({
                    jobId: importJobPollingState.jobId,
                    abortController: controller,
                });
                if (cancelled) return;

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
                if (isAbortError(error) || cancelled) return;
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
        if (!canCreate) return;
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
    }, [canCreate, defaultYear, draftFilters.competenceYears, sinistriTourUi]);

    /**
     * Carica il dettaglio pratica e apre il dialog in modalita edit.
     * Inietta il cliente nel lookup locale se manca tra le option correnti.
     * @param claim
     */
    const handleOpenEdit = useCallback(
        async (claim: CofaceClaimListItem) => {
            if (!canUpdate) return;

            detailAbortRef.current?.abort();
            const controller = new AbortController();
            detailAbortRef.current = controller;
            setLoadingClaimDetails(true);
            try {
                const detail = await getClaim({
                    claimId: claim._id,
                    abortController: controller,
                });
                if (detailAbortRef.current !== controller) return;

                setSelectedClaim(detail);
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
                if (isAbortError(error) || detailAbortRef.current !== controller) return;
                handleApiError(error, "Errore nel recupero del dettaglio pratica.");
            } finally {
                if (detailAbortRef.current === controller) {
                    detailAbortRef.current = null;
                    setLoadingClaimDetails(false);
                }
            }
        },
        [canUpdate, handleApiError]
    );

    /**
     * Carica in sequenza i nuovi allegati staged dopo create/update pratica.
     * @param claimId
     * @param files
     */
    const uploadStagedFiles = useCallback(async (claimId: string, files: File[]) => {
        for (const file of files) {
            await uploadClaimFile({ claimId, file });
        }
    }, []);

    /**
     * Salva il draft pratica gestendo validazione FE, create/update e conflitto `409`.
     * @param values
     */
    const handleSubmitClaim = useCallback(
        async (values: CofaceFormValues) => {
            const validationErrors = validateCofaceForm(values, claimDialogMode);
            if (hasCofaceFormValidationErrors(validationErrors)) {
                enqueueSnackbar(getFirstCofaceFormValidationMessage(validationErrors), {
                    title: "Validazione",
                    type: "warning",
                });
                return;
            }

            setLoadingClaimDialog(true);
            try {
                if (claimDialogMode === "create") {
                    const created = await createClaim({ values });
                    if (values.stagedFiles.length > 0 && created?._id) {
                        await uploadStagedFiles(created._id, values.stagedFiles);
                    }
                    enqueueSnackbar("Pratica COFACE creata correttamente.", {
                        title: "Salvata",
                        type: "success",
                    });
                } else if (selectedClaim?._id) {
                    const updated = await updateClaim({
                        claimId: selectedClaim._id,
                        values,
                        expectedVersion: selectedClaim.version ?? values.expectedVersion,
                    });
                    if (values.stagedFiles.length > 0 && updated?._id) {
                        await uploadStagedFiles(updated._id, values.stagedFiles);
                    }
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
                const apiError = error as CofaceApiError;
                if (apiError?.status === 409 && selectedClaim?._id) {
                    handleApiError(
                        error,
                        "La pratica e stata aggiornata da un altro utente."
                    );
                    try {
                        const latest = await getClaim({ claimId: selectedClaim._id });
                        setSelectedClaim(latest);
                    } catch {
                    }
                    return;
                }
                handleApiError(error, "Errore durante il salvataggio della pratica.");
            } finally {
                setLoadingClaimDialog(false);
            }
        },
        [claimDialogMode, handleApiError, reloadAll, selectedClaim?._id, selectedClaim?.version, sinistriTourUi, uploadStagedFiles]
    );

    /**
     * Conferma eliminazione pratica e chiude il dialog se punta alla stessa voce.
     */
    const handleConfirmDelete = useCallback(async () => {
        if (!deleteCandidate?._id || !canDelete) return;

        setLoadingDelete(true);
        try {
            await deleteClaim({ claimId: deleteCandidate._id });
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
            setLoadingDelete(false);
        }
    }, [canDelete, deleteCandidate?._id, handleApiError, reloadAll, selectedClaim?._id, sinistriTourUi]);

    /**
     * Scarica un allegato della pratica selezionata.
     * @param file
     */
    const handleDownloadAttachment = useCallback(
        async (file: CofaceClaimFile) => {
            if (!selectedClaim?._id) return;

            try {
                const result = await downloadClaimFile({
                    claimId: selectedClaim._id,
                    fileId: file._id,
                });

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
        [handleApiError, selectedClaim?._id]
    );

    /**
     * Elimina un allegato, ricarica il dettaglio e riallinea lista/KPI.
     * @param file
     */
    const handleDeleteAttachment = useCallback(
        async (file: CofaceClaimFile) => {
            if (!selectedClaim?._id || !canManageAttachments) return;

            setAttachmentDeletingId(file._id);
            try {
                await deleteClaimFile({
                    claimId: selectedClaim._id,
                    fileId: file._id,
                });
                const refreshed = await getClaim({ claimId: selectedClaim._id });
                setSelectedClaim(refreshed);
                enqueueSnackbar("Allegato eliminato.", {
                    title: "Aggiornato",
                    type: "success",
                });
                await reloadAll();
            } catch (error) {
                handleApiError(error, "Errore durante l'eliminazione dell'allegato.");
            } finally {
                setAttachmentDeletingId(null);
            }
        },
        [canManageAttachments, handleApiError, reloadAll, selectedClaim?._id]
    );

    /**
     * Esegue l'export del dataset filtrato nel formato richiesto.
     * @param format
     */
    const handleExport = useCallback(
        async (format: "csv" | "xlsx") => {
            if (!canExport) return;

            try {
                const result = await exportClaims({
                    filters: appliedFilters,
                    sortState: DEFAULT_SORT,
                    format,
                });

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
        [appliedFilters, canExport, handleApiError]
    );

    /**
     * Genera la preview import del file excel selezionato.
     * @param file
     */
    const handlePreviewImport = useCallback(
        async (file: File) => {
            if (!canImport) return;

            setLoadingImportPreview(true);
            try {
                const preview = await previewClaimsImport({ file });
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
                setLoadingImportPreview(false);
            }
        },
        [canImport, handleApiError]
    );

    /**
     * Conferma l'import reale.
     * Se il backend risponde `RUNNING`, inizializza il polling del job.
     * @param file
     */
    const handleConfirmImport = useCallback(
        async (file: File) => {
            if (!canImport) return;
            if (!importPreview || previewFileKey !== buildImportFileKey(file)) {
                enqueueSnackbar("Genera prima la preview del file selezionato.", {
                    title: "Preview richiesta",
                    type: "warning",
                });
                return;
            }

            setLoadingImportConfirm(true);
            try {
                const result = await confirmClaimsImport({ file });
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
                setLoadingImportConfirm(false);
            }
        },
        [canImport, handleApiError, importPreview, previewFileKey, reloadAll]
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

    // opzioni agente globali con fallback sulla pratica attualmente aperta
    const dialogAgentOptions = useMemo(
        () =>
            buildAgentLookupOptions({
                agents: globalData?.agents ?? [],
                fallback: selectedClaim?.agent ?? null,
            }),
        [globalData?.agents, selectedClaim?.agent]
    );


    // ——————————————————————————————————————————————————————————
    // GUARD RENDER
    // ——————————————————————————————————————————————————————————
    if (!isReady) {
        return (
            <DashboardLayout>
                <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                    Caricamento autorizzazioni Sinistri COFACE...
                </div>
            </DashboardLayout>
        );
    }

    if (!canView) {
        return (
            <DashboardLayout>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                    Accesso negato. Manca la capability <code>legacy.sinistri_coface.view</code>.
                </div>
            </DashboardLayout>
        );
    }

    if (forbidden) {
        return (
            <DashboardLayout>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                    Il backend ha risposto <code>403</code> su Sinistri COFACE. Verifica che la capability
                    <code> legacy.sinistri_coface.view </code> sia allineata anche lato API.
                </div>
            </DashboardLayout>
        );
    }


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <DashboardLayout>
            <div className="pb-6">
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
                    onOpenImport={() => setImportDialogOpen(true)}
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
                        if (!canDelete) return;
                        setDeleteCandidate(claim);
                    }}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    tourActiveTab={sinistriTourUi.practiceInfoTab}
                    onTourActiveTabChange={sinistriTourUi.setPracticeInfoTab}
                />
            </div>

            <CofaceClaimDialog
                open={sinistriTourUi.modPanelOpen}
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
                agentLookupOptions={dialogAgentOptions}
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

            <CofaceImportDialog
                open={importDialogOpen}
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
                open={Boolean(deleteCandidate)}
                onClose={() => (loadingDelete ? undefined : setDeleteCandidate(null))}
                title="Conferma eliminazione"
                confirmText="Elimina"
                color="error"
                loading={loadingDelete}
                onConfirm={handleConfirmDelete}
            >
                <div className="text-sm text-neutral-600 dark:text-neutral-300">
                    Vuoi eliminare la pratica{" "}
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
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
