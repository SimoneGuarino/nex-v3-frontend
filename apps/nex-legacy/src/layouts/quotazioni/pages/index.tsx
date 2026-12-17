/**
 * Pagina lista Quotazioni e orchestratore delle azioni rapide.
 *
 * Oltre a ricerca/filtri/analisi, espone le recovery action del lifecycle direttamente dal ContextMenu:
 * - Proroga validità: APERTA + scaduta + work Buyer non completamente terminale;
 * - Riapri Quotazione: KO + non-MEPA + nessuna revisione successiva.
 *
 * La UI calcola la raggiungibilità per non proporre azioni inutili, ma Orders rivalida sempre documento, actor,
 * capability, ownership/delega e concorrenza. Lo stesso principio vale per il pulsante Sostituzioni manager.
 */

import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ContextMenu } from "@nex/fd-ui";
import { useQuotation } from "../hook/useQuotation";
import { Tooltip } from "react-tooltip";
import Filters, { type QuotationFilterValues } from "../components/main/filters";
import TopBar from "../components/main/topBar";
import DelegationManagerDialog from "../components/main/DelegationManagerDialog";
import type { DelegationPrincipalType } from "../types/delegations";
import AnalyticsFiltersDrawer from "../components/analytics/AnalyticsFiltersDrawer";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import { type FilterChip } from "@nex/fd-ui";
import type { FDSelectOption } from "@nex/fd-ui";
import { useGeneralDataContext } from "context/GeneralDataContext";

import { TfiTime } from "react-icons/tfi";
import { FcApproval } from "react-icons/fc";
import { IoIosCloseCircleOutline } from "react-icons/io";
import { CiSquarePlus } from "react-icons/ci";
import { IoEyeOutline } from "react-icons/io5";
import { MdOutlineDelete } from "react-icons/md";
import { PiInvoiceLight } from "react-icons/pi";
import { FiClock, FiRotateCcw } from "react-icons/fi";

import EmptyState from "layouts/documentiPDF/components/EmptyState";
import LoadingState from "layouts/documentiPDF/components/LoadingState";
import TableSubObj from "../components/main/TableSubObj";
import { enqueueSnackbar } from "components/MessageBox";
import { deleteQuotationData } from "../fetchdata/destroy/deleteQuotationData";
import { createQuotationData } from "../fetchdata/create/createQuotationData";
import CreateQuotationModal from "../components/createQuotation";
import StatsPanel from "../components/StatsPanel";
import { OkLinksSidePanel } from "../components/OkLinksSidePanel";
import { buildQuotazioniTourActions, isTourMockQuotation } from "../tour/actions";
import { buildTourMockOkLinksForViewer } from "../tour/mockQuotation";
import { useQuotazioniListTourRuntime } from "../tour/useQuotazioniListTourRuntime";
import { useQuotazioniListTourLifecycle } from "../tour/useQuotazioniListTourLifecycle";
import type { TourContextMenuCloseReason } from "../tour/runtime";
import { useQuotationWorkflowExit } from "../hook/useQuotationWorkflowExit";

//tour
import { useSectionTour } from "tour/useSectionTour";
import { resolveQuotationTourPersona } from "../tour/viewerPersona";
import { useUserContext } from "context/UserContext";
import { useContextCommands } from "runtime/navigation/useContextCommands";
import type { ContextCommand } from "@nex/shared-platform";
import Analytics from "./analytics";
import { useQuotationAnalytics } from "../hook/useQuotationAnalytics";
import {
    getQuotationsAnalyticsAgents,
    getQuotationsAnalyticsBrands,
    getQuotationsAnalyticsBuyers,
    getQuotationsAnalyticsSummary,
} from "../fetchdata/analytics";
import {
    downloadQuotationAnalyticsExport,
    type AnalyticsExportBundle,
    type AnalyticsExportScope,
} from "../utils/analyticsExport";
import {
    fillSparseSummarySeries,
    formatAnalyticsUiPeriodLabel,
    getAppliedAnalyticsFiltersCount,
} from "../utils/analytics";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { ExtendValidityDialog } from "../components/details/closure/ExtendValidityDialog";
import { ReopenQuotationDialog } from "../components/details/revision/ReopenQuotationDialog";
import { EditQuotationValidityAPI } from "../fetchdata/post/editQuotationWindowValidity";
import { ReopenQuotationAPI } from "../fetchdata/post/reopenQuotation";
import { buildQuotationWorkspaceKey } from "../utils/quotationListState";
import { downloadQuotationsList } from "../fetchdata/get/downloadQuotationsList";


// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const MdOutlineDeleteIcon = MdOutlineDelete as React.FC<{ size?: number; className?: string }>;
const IoEyeOutlineIcon = IoEyeOutline as React.FC<{ size?: number; className?: string }>;

const TfiTimerIcon = TfiTime as React.FC<{ size?: number; className?: string }>;
const FcApprovalIcon = FcApproval as React.FC<{ size?: number; className?: string }>;
const IoCloseCircleOutlineIcon = IoIosCloseCircleOutline as React.FC<{
    size?: number;
    className?: string;
}>;
const CiSquarePlusIcon = CiSquarePlus as React.FC<{ size?: number; className?: string }>;
const PiInvoiceLightIcon = PiInvoiceLight as React.FC<{ size?: number; className?: string }>;
const FiClockIcon = FiClock as React.FC<{ size?: number; className?: string }>;
const FiRotateCcwIcon = FiRotateCcw as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
export const q_state = [
    { value: "APERTA", icon: <TfiTimerIcon className="nex-op-warning size-5" /> },
    { value: "KO", icon: <IoCloseCircleOutlineIcon className="nex-op-danger size-6" /> },
    { value: "ANNULLATA", icon: <IoCloseCircleOutlineIcon className="nex-op-danger size-6" /> },
    { value: "OK", icon: <FcApprovalIcon className="size-6" /> },
];

export interface QuotationType {
    value: string;
    icon: React.ReactNode;
    description: string;
    onlyForBuyers?: boolean;
}

export const mepaTypes = {
    value: "MEPA",
    icon: <CiSquarePlusIcon />,
    description:
        "È una richiesta per una gara con CIG o RDO o una fornitura per cui il cliente finale può essere individuato come un ente o, comunque, non come un rivenditore o una azienda provata/libero professionista",
};
export const quotationTypes: QuotationType[] = [
    {
        value: "STANDARD",
        icon: <CiSquarePlusIcon />,
        description:
            "Richiesta di quotazione per uno special price, per quantità o per esigenze commerciali, ricorda di valutare il prezzo trattaiva banco",
    },
    {
        value: "BID ATTIVO",
        icon: <CiSquarePlusIcon />,
        description:
            "Il commerciale richiede per conto del proprio cliente un BID. Per BID si intende una quotazione speciale, autorizzabile esclusivamente dal vendor. È necessario inserire nelle note i dati COMPLETI dell’utente finale",
    },
    {
        value: "BID PASSIVO",
        icon: <CiSquarePlusIcon />,
        onlyForBuyers: true,
        description:
            "IL Vendor comunica al buyer/commerciale una quotazione speciale dedicata ad un cliente – passivo perché è il vendor che ha gestito la quotazione direttamente con cliente",
    },
    {
        value: "CTO",
        icon: <CiSquarePlusIcon />,
        description:
            "È una richiesta di quotazione che prevede una configurazione ad hoc (dividere CTO nostri da brand)",
    },
    { value: "LICENZE", icon: <CiSquarePlusIcon />, description: "Licenze Software" },
];

export type OnCreateRequestType = {
    titolo: string;
    note?: string;
    type: string;
    // Opzionale per supportare BID_PASSIVO senza cliente selezionato.
    // In quel caso il FE non invia il campo e il BE applica il placeholder.
    customer?: string; //CustomerQuickDetailsDTO;
    delegationId?: string;
    dateFrom?: string;
    dateTo?: string;
    extraForm?: Record<string, any>; // campi dinamici extra da form di creazione (es. data scadenza, configurazione CTO, ecc.)
};

export type view = "main" | "analisi";

/**
 * Calcola i giorni mancanti alla scadenza della quotazione.
 * Fonti supportate (in ordine): finestraValidita.fine -> scadenza -> dateTo.
 * Ritorna:
 * - numero < 0: quotazione gia scaduta
 * - numero 0..5: quotazione in scadenza
 * - numero > 5: quotazione ancora valida
 * - null: data assente o non valida
 * Il confronto e fatto a livello giorno (non ora) per evitare mismatch da timezone.
 */
function getDaysToExpiry(row: any): number | null {
    const raw = row?.finestraValidita?.fine ?? row?.scadenza ?? row?.dateTo;
    if (!raw) return null;

    const expiry = new Date(raw);
    if (Number.isNaN(expiry.getTime())) return null;

    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endExpiry = new Date(
        expiry.getFullYear(),
        expiry.getMonth(),
        expiry.getDate(),
        23,
        59,
        59,
        999
    );
    const msPerDay = 24 * 60 * 60 * 1000;

    return Math.ceil((endExpiry.getTime() - startToday.getTime()) / msPerDay);
}

/** Guard UX per mostrare la proroga solo dopo la scadenza effettiva della finestra generale. */
function isQuotationValidityExpired(row: any): boolean {
    const raw = row?.finestraValidita?.fine;
    if (!raw) return false;
    const expiry = new Date(raw);
    return Number.isFinite(expiry.getTime()) && expiry.getTime() < Date.now();
}

/**
 * Evita di proporre una proroga quando il work Buyer è già completamente terminale.
 * È un pre-check UI: Orders rivalida comunque la condizione sul documento corrente.
 */
function areBuyerWorkItemsCompleted(row: any): boolean {
    const progress = Array.isArray(row?.buyersProgress) ? row.buyersProgress : [];
    return (
        progress.length > 0 &&
        progress.every((item: any) => Number(item?.toDo ?? 0) <= 0 && Number(item?.waiting ?? 0) <= 0)
    );
}

function extractActionError(error: unknown, fallback: string): string {
    const e = error as any;
    if (typeof e?.message === "string" && e.message.trim()) return e.message;
    if (typeof e?.message?.msg === "string" && e.message.msg.trim()) return e.message.msg;
    return fallback;
}


// ——————————————————————————————————————————————————————————
// MAIN FUNCTION
// ——————————————————————————————————————————————————————————
function QuotazioniWorkspace() {
    const {
        userState,
        items,
        setRaw,

        openTableRowSettings,
        setOpenTableRowSettings,
        openFilters,
        setOpenFilters,
        openSearch,
        setOpenSearch,
        contextMenuRef,

        openOkLinksPanel,
        setOpenOkLinksPanel,
        okLinks,
        setOkLinks,
        fetchQuotationOkLinks,

        dateFrom,
        setDateFrom,
        dateTo,
        setDateTo,
        filterType,
        setFilterType,
        filterState,
        setFilterState,
        filterId,
        setFilterId,
        priceFrom,
        setPriceFrom,
        priceTo,
        setPriceTo,
        filterBuyerCode,
        setFilterBuyerCode,
        filterAgenteId,
        setFilterAgenteId,
        areFiltersAtDefault,
        draftFilters,
        discardDraftFilters,
        setDraftFilters,
        filtersDirty,
        resetFilters,

        counts,
        isSelected,
        toggleSelect,
        // dati e metodi per il fetching
        runFetch,
        runAdvancedSearch,
        stopAdvancedSearch,

        loading,
        infiniteScroll,
        buildApiFilters,
        inpagination,
        advancedSearchQuery,
        advancedSearchRows,
        advancedSearchLoading,
        visibilityMode,
        setVisibilityMode,
    } = useQuotation();
    const { globalData } = useGeneralDataContext();
    const navigate = useNavigate();
    const { hasCap, isReady: isAuthzReady } = useAuthz();

    const [view, setView] = useState<view>("main");
    const [analyticsFiltersPanelOpen, setAnalyticsFiltersPanelOpen] = useState(false);

    const analytics = useQuotationAnalytics({
        active: view === "analisi",
        filtersOpen: analyticsFiltersPanelOpen,
    });

    const [analyticsExportingScope, setAnalyticsExportingScope] =
        useState<AnalyticsExportScope | null>(null);
    const analyticsExportAbortRef = useRef<AbortController | null>(null);
    const [analyticsCustomerPanelCode, setAnalyticsCustomerPanelCode] = useState<string | null>(null);
    const [delegationsOpen, setDelegationsOpen] = useState(false);

    const userDetails = userState?.details ?? null;
    const isAdminDevLifecycle = isAuthzReady && hasCap(CAPS.QUOTAZIONI_ADMIN_MODE);
    const isCommercialRole = isAuthzReady && hasCap(CAPS.QUOTAZIONI_AGENT_MODE);
    const isBuyerMode = isAuthzReady && hasCap(CAPS.QUOTAZIONI_BUYER_MODE);
    const isAgent = isAdminDevLifecycle || isCommercialRole;
    const kpiMode = isAdminDevLifecycle ? "ADMIN" : isCommercialRole ? "AGENT" : isBuyerMode ? "BUYER" : null;
    const tourPersona = resolveQuotationTourPersona(hasCap);
    const isAgentManager = isCommercialRole && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);

    useEffect(() => {
        if (!isAuthzReady) {
            return;
        }

        if (visibilityMode === "SUPERVISION" && !isAgentManager) {
            setVisibilityMode("OPERATIONAL");
        }
    }, [isAuthzReady, isAgentManager, visibilityMode, setVisibilityMode]);

    const isBuyerManager = Boolean(
        isBuyerMode && hasCap(CAPS.QUOTAZIONI_MANAGER_BUYER)
    );

    // La stessa UI gestisce entrambi i principalType, ma il perimetro dipende
    // dalle capability effettive dell'utente:
    // - Admin/Dev: Commerciali + Buyer
    // - Responsabile Commerciale: solo Commerciali
    // - Responsabile Buyer: solo Buyer
    const delegationPrincipalTypes = useMemo<DelegationPrincipalType[]>(() => {
        if (isAdminDevLifecycle) return ["AGENT", "BUYER"];
        if (isAgentManager) return ["AGENT"];
        if (isBuyerManager) return ["BUYER"];
        return [];
    }, [isAdminDevLifecycle, isAgentManager, isBuyerManager]);
    /**
     * La disponibilità del pulsante Sostituzioni deriva dalle capability manager, non dal solo ruolo.
     * Admin/Dev vedono entrambi i principal type; i Responsabili vedono esclusivamente il proprio perimetro.
     */
    const canManageDelegations = delegationPrincipalTypes.length > 0;
    const actorId = String(userDetails?._id ?? "").trim();

    const canCommercialOperateOnRow = (row: any): boolean => {
        if (!isCommercialRole || !actorId || !row) return false;
        if (String(row?.agenteId ?? "") === actorId) return true;
        return String(row?.delegationContext?.delegateUserId ?? "") === actorId;
    };

    /** Calcola la raggiungibilità del quick action “Riapri” senza sostituire l'enforcement backend. */
    const canQuickReopenRow = (row: any): boolean =>
        Boolean(
            row &&
            row.stato === "KO" &&
            row.tipologia !== "MEPA" &&
            !row?.revision?.nextRevisionId &&
            (isAdminDevLifecycle || isAgentManager || canCommercialOperateOnRow(row))
        );

    /** Calcola la raggiungibilità del quick action “Proroga validità” sulla singola riga lista. */
    const canQuickExtendRow = (row: any): boolean =>
        Boolean(
            row &&
            row.stato === "APERTA" &&
            isQuotationValidityExpired(row) &&
            !areBuyerWorkItemsCompleted(row) &&
            (isAdminDevLifecycle || isAgentManager || isBuyerManager || canCommercialOperateOnRow(row))
        );

    const buyerLabelByCode = useMemo(() => {
        const out = new Map<string, string>();
        for (const buyer of globalData?.buyers ?? []) {
            const code = String(buyer?.codici?.buyer ?? "").trim();
            if (!code) continue;
            const fullName = [buyer?.nome, buyer?.cognome].filter(Boolean).join(" ").trim();
            out.set(code, fullName ? `${code} - ${fullName}` : code);
        }
        return out;
    }, [globalData?.buyers]);

    const agentLabelById = useMemo(() => {
        const out = new Map<string, string>();
        for (const agent of globalData?.agents ?? []) {
            const rawId = agent?._id ?? agent?.id;
            if (!rawId) continue;
            const id = String(rawId).trim();
            if (!id) continue;
            const fullName = [agent?.nome, agent?.cognome].filter(Boolean).join(" ").trim();
            const agentCode = String(agent?.codici?.agente ?? "").trim();
            const label = fullName || agentCode ? [agentCode, fullName].filter(Boolean).join(" - ") : id;
            out.set(id, label);
        }
        return out;
    }, [globalData?.agents]);

    const buyerOptions = useMemo<FDSelectOption<string>[]>(() => {
        const options = Array.from(buyerLabelByCode.entries())
            .sort((a, b) => a[1].localeCompare(b[1], "it"))
            .map(([value, label]) => ({ value, label }));

        return [{ value: "", label: "Tutti" }, ...options];
    }, [buyerLabelByCode]);

    const agentOptions = useMemo<FDSelectOption<string>[]>(() => {
        const options = Array.from(agentLabelById.entries())
            .sort((a, b) => a[1].localeCompare(b[1], "it"))
            .map(([value, label]) => ({ value, label }));

        return [{ value: "", label: "Tutti" }, ...options];
    }, [agentLabelById]);

    const abortRef = useRef<AbortController | null>(null);
    const delAbortRef = useRef<AbortController | null>(null);
    const createAbortRef = useRef<AbortController | null>(null);
    const quickExtendAbortRef = useRef<AbortController | null>(null);
    const quickReopenAbortRef = useRef<AbortController | null>(null);
    const lastExpiryAlertKeyRef = useRef<string>("");

    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [creating, setCreating] = useState<boolean>(false);
    const [createOpen, setCreateOpen] = useState<boolean>(false);
    const [quickExtendTarget, setQuickExtendTarget] = useState<any | null>(null);
    const [quickReopenTarget, setQuickReopenTarget] = useState<any | null>(null);
    const [quickExtending, setQuickExtending] = useState(false);
    const [quickReopening, setQuickReopening] = useState(false);
    const analyticsFiltersCount = useMemo(
        () => getAppliedAnalyticsFiltersCount(analytics.appliedFilters),
        [analytics.appliedFilters]
    );
    const analyticsFiltersTooltip = useMemo(() => {
        const periodLabel =
            analytics.appliedFilters.from && analytics.appliedFilters.to
                ? formatAnalyticsUiPeriodLabel(analytics.appliedFilters.from, analytics.appliedFilters.to)
                : "mese corrente";
        const statusLine = analytics.filtersDirty ? "\nModifiche non applicate" : "";

        return `Periodo: ${periodLabel}\n${analyticsFiltersCount} filtr${analyticsFiltersCount === 1 ? "o attivo" : "i attivi"}${statusLine}`;
    }, [
        analytics.appliedFilters.from,
        analytics.appliedFilters.to,
        analytics.filtersDirty,
        analyticsFiltersCount,
    ]);
    const analyticsExportOptions = useMemo(() => {
        const options: Array<{ key: AnalyticsExportScope; label: string }> = [
            { key: "all", label: "Report completo (.xlsx)" },
            { key: "summary", label: "Panoramica (.xlsx)" },
        ];
        if (analytics.capability.canAgent)
            options.push({ key: "agents", label: "Commerciale (.xlsx)" });
        if (analytics.capability.canBuyer) options.push({ key: "buyers", label: "Buyer (.xlsx)" });
        if (analytics.capability.canViewBrands) options.push({ key: "brands", label: "Brand (.xlsx)" });
        return options;
    }, [
        analytics.capability.canAgent,
        analytics.capability.canBuyer,
        analytics.capability.canViewBrands,
    ]);

    const handleAnalyticsExport = useCallback(
        async (scope: AnalyticsExportScope) => {
            if (analyticsExportingScope) return;

            try {
                analyticsExportAbortRef.current?.abort();
            } catch {
                // ignore abort races
            }

            const controller = new AbortController();
            analyticsExportAbortRef.current = controller;
            setAnalyticsExportingScope(scope);

            try {
                const wants = (section: "summary" | "agents" | "buyers" | "brands") =>
                    scope === "all" || scope === section;
                const bundle: AnalyticsExportBundle = { filters: analytics.appliedFilters };
                const tasks: Promise<void>[] = [];

                if (wants("summary")) {
                    tasks.push(
                        (async () => {
                            bundle.summary =
                                analytics.summary.data ??
                                fillSparseSummarySeries(
                                    await getQuotationsAnalyticsSummary(analytics.appliedFilters, controller, {
                                        includeMinRequestedRows: analytics.capability.canConfigureMinRequestedRows,
                                    })
                                );
                        })()
                    );
                }

                if (wants("agents") && analytics.capability.canAgent) {
                    tasks.push(
                        (async () => {
                            bundle.agents =
                                analytics.agents.data ??
                                (await getQuotationsAnalyticsAgents(analytics.appliedFilters, controller));
                        })()
                    );
                }

                if (wants("buyers") && analytics.capability.canBuyer) {
                    tasks.push(
                        (async () => {
                            bundle.buyers =
                                analytics.buyers.data ??
                                (await getQuotationsAnalyticsBuyers(analytics.appliedFilters, controller));
                        })()
                    );
                }

                if (wants("brands") && analytics.capability.canViewBrands) {
                    tasks.push(
                        (async () => {
                            bundle.brands =
                                analytics.brands.data ??
                                (await getQuotationsAnalyticsBrands(analytics.appliedFilters, controller, {
                                    includeMinRequestedRows: analytics.capability.canConfigureMinRequestedRows,
                                }));
                        })()
                    );
                }

                await Promise.all(tasks);
                if (controller.signal.aborted) return;

                await downloadQuotationAnalyticsExport(scope, bundle);
                enqueueSnackbar("File Analytics generato correttamente.", {
                    title: "Download pronto",
                    type: "success",
                });
            } catch (error) {
                if ((error as { name?: string })?.name === "AbortError") return;
                console.error("[quotazioni/analytics] export error", error);
                enqueueSnackbar("Impossibile generare il file Analytics. Riprova.", {
                    title: "Export Analytics",
                    type: "error",
                });
            } finally {
                if (analyticsExportAbortRef.current === controller) analyticsExportAbortRef.current = null;
                setAnalyticsExportingScope(null);
            }
        },
        [analytics, analyticsExportingScope]
    );
    const handleApplyAnalyticsFilters = async () => {
        const applied = await analytics.applyFilters();
        if (applied) {
            setAnalyticsFiltersPanelOpen(false);
        }
    };
    // Il reset effettivo chiude il pannello soltanto dopo aver applicato e ricaricato i valori predefiniti.
    const handleResetAnalyticsFilters = async () => {
        // Lo stesso esito booleano usato da Applica evita di nascondere il pannello se il reset non termina correttamente.
        const reset = await analytics.resetFilters();
        if (reset) {
            setAnalyticsFiltersPanelOpen(false);
        }
    };

    /**
     * Actions tour quotazioni centralizzate in file separato.
     * Questo evita di appesantire la index con logiche dedicate al tour.
     */
    const quotationTourActions = useMemo(
        () =>
            buildQuotazioniTourActions({
                role: tourPersona,
                setRaw,
                setCreateOpen,
                setOpenFilters,
                setOpenSearch,
                // Callback centralizzata usata dalle actions tour cross-page
                // per rientrare in modo controllato alla lista quotazioni.
                navigateToList: () => navigate("/commerciale/quotazioni"),
            }),
        [tourPersona, setRaw, setCreateOpen, setOpenFilters, setOpenSearch, navigate]
    );

    const formatFilterDate = (value: string) => {
        if (!value) return "";

        const [year, month, day] = value.split("-");
        return year && month && day ? `${day}/${month}/${year}` : value;
    };

    const formatPeriod = (from: string, to: string) => {
        if (from && to) {
            return `${formatFilterDate(from)} → ${formatFilterDate(to)}`;
        }

        if (from) {
            return `Dal ${formatFilterDate(from)}`;
        }

        if (to) {
            return `Fino al ${formatFilterDate(to)}`;
        }

        return "";
    };

    // chips per i filtri attivi derivati dai filtri controllati usati sia in TopBar che in DocumentsSearch
    const chips: FilterChip[] = [
        ...(filterState !== ""
            ? [
                {
                    key: "filterState",
                    label: "Stato",
                    value: filterState,
                    onRemove: () => {
                        setFilterState("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            filterState: "",
                        }));
                    },
                },
            ]
            : []),
        ...(filterType !== ""
            ? [
                {
                    key: "filterType",
                    label: "Tipologia",
                    value: filterType,
                    onRemove: () => {
                        setFilterType("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            filterType: "",
                        }));
                    },
                },
            ]
            : []),
        ...(dateFrom || dateTo
            ? [
                {
                    key: "daterange",
                    label: "Periodo",
                    value: formatPeriod(dateFrom, dateTo),

                    onRemove: () => {
                        setDateFrom("");
                        setDateTo("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            dateFrom: "",
                            dateTo: "",
                        }));
                    },
                },
            ]
            : []),
        ...(priceFrom || priceTo
            ? [
                {
                    key: "priceRange",
                    label: "Valore",
                    value: `${priceFrom || "…"}€ → ${priceTo || "…"}€`,
                    onRemove: () => {
                        setPriceFrom("");
                        setPriceTo("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            priceFrom: "",
                            priceTo: "",
                        }));
                    },
                },
            ]
            : []),
        ...(filterId
            ? [
                {
                    key: "filterId",
                    label: "ID",
                    value: filterId,
                    onRemove: () => {
                        setFilterId("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            filterId: "",
                        }));
                    },
                },
            ]
            : []),
        ...(filterBuyerCode
            ? [
                {
                    key: "filterBuyerCode",
                    label: "Buyer",
                    value: buyerLabelByCode.get(filterBuyerCode) ?? filterBuyerCode,
                    onRemove: () => {
                        setFilterBuyerCode("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            filterBuyerCode: "",
                        }));
                    },
                },
            ]
            : []),
        ...(filterAgenteId
            ? [
                {
                    key: "filterAgenteId",
                    label: "Agente",
                    value: agentLabelById.get(filterAgenteId) ?? filterAgenteId,
                    onRemove: () => {
                        setFilterAgenteId("");
                        setDraftFilters((previous) => ({
                            ...previous,
                            filterAgenteId: "",
                        }));
                    },
                },
            ]
            : []),
    ];

    // Elabora l'elenco ricevuto dal BE e mostra un avviso solo per quotazioni "in scadenza".
    // Le quotazioni gia scadute non generano popup: sono gia evidenziate in rosso in tabella.
    // Questa funzione viene chiamata dal callback onComplete di runFetch.
    const notifyExpirySummary = (rows: any[]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;

        const summary = rows.reduce(
            (acc, row: any) => {
                const daysToExpiry = getDaysToExpiry(row);
                if (daysToExpiry === null) return acc;

                const progNumLabel = (() => {
                    const n = row?.prog_num;
                    if (typeof n !== "number" || !Number.isFinite(n)) return null;
                    return String(n).padStart(4, "0");
                })();

                if (daysToExpiry >= 0 && daysToExpiry <= 5) {
                    acc.expiringSoon += 1;
                    if (progNumLabel) acc.expiringIds.push(progNumLabel);
                }
                return acc;
            },
            { expiringSoon: 0, expiringIds: [] as string[] }
        );

        // Deduplica: se lo stesso riepilogo "in scadenza" e gia stato mostrato, non notifichiamo di nuovo.
        if (summary.expiringSoon === 0) return;
        const alertKey = `${summary.expiringSoon}-${summary.expiringIds.join("|")}`;
        if (lastExpiryAlertKeyRef.current === alertKey) return;
        lastExpiryAlertKeyRef.current = alertKey;

        const formatIds = (ids: string[]) => {
            const MAX_IDS_IN_MESSAGE = 5;
            if (!ids.length) return "N/D";
            if (ids.length <= MAX_IDS_IN_MESSAGE) return ids.join(", ");
            // Limitiamo il testo popup per leggibilita: prime 5 quotazioni + conteggio residue.
            return `${ids.slice(0, MAX_IDS_IN_MESSAGE).join(", ")} +${ids.length - MAX_IDS_IN_MESSAGE} altre`;
        };

        enqueueSnackbar(
            <span>
                Quotazioni in scadenza: <strong>{formatIds(summary.expiringIds)}</strong>
            </span>,
            { title: "Scadenze quotazioni", type: "warning" }
        );
    };

    const onDelete = (quotationId: string, currentStato?: string) => {
        try {
            delAbortRef.current?.abort();
        } catch { }
        delAbortRef.current = new AbortController();
        setDeletingId(quotationId);

        deleteQuotationData({
            abortController: delAbortRef.current,
            user: userState,
            quotationId,
            currentStato, // guard FE
            HandleComplete: () => {
                setDeletingId(null);
                // Dopo delete, ricarichiamo la lista e rivalutiamo il riepilogo scadenze.
                // Usiamo force=true per bypassare la cache e riflettere subito la delete in tabella.
                runFetch(buildApiFilters(), {
                    force: true,
                    onComplete: (res) => notifyExpirySummary(res.data),
                });
            },
            HandleError: (msg) => {
                setDeletingId(null);
                enqueueSnackbar(msg ?? "Errore durante l’eliminazione della quotazione.", {
                    title: "Ops..",
                    type: "error",
                });
            },
        }).catch((e) => {
            if (e?.name !== "AbortError") {
                setDeletingId(null);
                enqueueSnackbar("Errore durante l’eliminazione della quotazione.", {
                    title: "Ops..",
                    type: "error",
                });
            }
        });
    };

    const onCreate = ({
        titolo,
        note,
        type,
        customer,
        dateTo,
        extraForm,
        resetStates,
    }: OnCreateRequestType & { resetStates: () => void }) => {
        createAbortRef.current?.abort();
        createAbortRef.current = new AbortController();
        setCreating(true);

        // elimina i campi strighe vuote o nulle in extraForm per evitare confusione con i filtri lato BE (es. dateTo: "" viene interpretato come "tutte le date", mentre dateTo: null viene interpretato come "date senza valore")
        // anche per gli elementi negli oggetti annidati in extraForm (es. configurazione CTO)
        const cleanedExtraForm = Object.entries(extraForm ?? {}).reduce(
            (acc, [key, value]) => {
                if (typeof value === "string") {
                    const trimmed = value.trim();
                    if (trimmed !== "") {
                        acc[key] = trimmed;
                    }
                } else if (typeof value === "object" && value !== null) {
                    const cleanedNested = Object.entries(value).reduce(
                        (nestedAcc, [nestedKey, nestedValue]) => {
                            if (typeof nestedValue === "string") {
                                const trimmedNested = nestedValue.trim();
                                if (trimmedNested !== "") {
                                    nestedAcc[nestedKey] = trimmedNested;
                                }
                            } else if (nestedValue !== null && nestedValue !== undefined) {
                                nestedAcc[nestedKey] = nestedValue;
                            }
                            return nestedAcc;
                        },
                        {} as Record<string, any>
                    );
                    if (Object.keys(cleanedNested).length > 0) {
                        acc[key] = cleanedNested;
                    }
                } else if (value !== null && value !== undefined) {
                    acc[key] = value;
                }
                return acc;
            },
            {} as Record<string, any>
        );

        createQuotationData({
            abortController: createAbortRef.current,
            user: userState,
            payload: { titolo, note, type, customer, dateTo, extraForm: cleanedExtraForm },
            HandleComplete: () => {
                setCreating(false);
                setCreateOpen(false);
                // Dopo create, ricarichiamo la lista e aggiorniamo l'avviso scadenze.
                // Usiamo force=true per bypassare la cache e mostrare subito la nuova quotazione.
                runFetch(buildApiFilters(), {
                    force: true,
                    onComplete: (res) => notifyExpirySummary(res.data),
                });
                resetStates();
            },
            HandleError: (msg) => {
                setCreating(false);
                enqueueSnackbar(msg ?? "Errore durante la creazione della quotazione.", {
                    title: "Ops..",
                    type: "error",
                });
            },
        }).catch((e) => {
            if (e?.name !== "AbortError") {
                setCreating(false);
                enqueueSnackbar("Errore durante la creazione della quotazione.", {
                    title: "Ops..",
                    type: "error",
                });
            }
        });
    };

    const openQuotationDetails = (quotationId: string) => {
        const scopeQuery = visibilityMode === "SUPERVISION" ? "?scopeMode=SUPERVISION" : "";
        navigate(`/quotazioni/${quotationId}${scopeQuery}`);
    };

    // Cambia lo stato del overview data del pannello in base all'elemento cliccato nella tabella
    const viewItem = () => {
        if (!openTableRowSettings) return;
        const item: any = openTableRowSettings.allData[openTableRowSettings.indexRow];
        openQuotationDetails(item._id);
    };
    const deleteItem = () => {
        if (!openTableRowSettings) return;
        const item: any = openTableRowSettings.allData[openTableRowSettings.indexRow];
        onDelete(item._id, item.stato);
    };

    const selectedContextQuotation: any | null = openTableRowSettings
        ? openTableRowSettings.allData[openTableRowSettings.indexRow]
        : null;

    const openQuickExtend = () => {
        if (!selectedContextQuotation || !canQuickExtendRow(selectedContextQuotation)) return;
        setQuickExtendTarget(selectedContextQuotation);
        setOpenTableRowSettings(null);
    };

    const openQuickReopen = () => {
        if (!selectedContextQuotation || !canQuickReopenRow(selectedContextQuotation)) return;
        setQuickReopenTarget(selectedContextQuotation);
        setOpenTableRowSettings(null);
    };

    /**
     * Esegue la proroga rapida dalla lista e patcha localmente la riga solo con la response canonica del server.
     * Il ContextMenu non introduce un endpoint alternativo: riusa lo stesso contratto del dettaglio.
     */
    const handleQuickExtend = (payload: { fine: string; reason?: string }) => {
        if (!quickExtendTarget?._id || quickExtending) return Promise.resolve();

        try {
            quickExtendAbortRef.current?.abort();
        } catch { }
        const controller = new AbortController();
        quickExtendAbortRef.current = controller;
        setQuickExtending(true);

        return new Promise<void>((resolve, reject) => {
            void EditQuotationValidityAPI({
                abortController: controller,
                user: userState,
                quotationId: String(quickExtendTarget._id),
                payload,
                HandleComplete: () => {
                    enqueueSnackbar("Validità della quotazione prorogata correttamente.", {
                        title: "Quotazioni",
                        type: "success",
                    });
                    setQuickExtendTarget(null);
                    runFetch(buildApiFilters(), {
                        force: true,
                        onComplete: (res) => notifyExpirySummary(res.data),
                    });
                    resolve();
                },
                HandleError: (msg) => {
                    enqueueSnackbar(msg || "Errore durante la proroga della validità.", {
                        title: "Ops..",
                        type: "error",
                    });
                    reject(new Error(msg || "Errore durante la proroga della validità."));
                },
            }).finally(() => {
                setQuickExtending(false);
                if (quickExtendAbortRef.current === controller) quickExtendAbortRef.current = null;
            });
        });
    };

    /**
     * Crea una revisione dal ContextMenu e naviga alla nuova pratica restituita da Orders.
     * La riga KO originale resta invariata nella lista salvo il collegamento `nextRevisionId` aggiornato dal backend.
     */
    const handleQuickReopen = async (payload: { reason: string; fine: string }) => {
        if (!quickReopenTarget?._id || quickReopening) return;

        try {
            quickReopenAbortRef.current?.abort();
        } catch { }
        const controller = new AbortController();
        quickReopenAbortRef.current = controller;
        setQuickReopening(true);

        try {
            const response = await ReopenQuotationAPI({
                quotationId: String(quickReopenTarget._id),
                payload,
                abortController: controller,
            });
            const newQuotationId = String(response?.quotation?._id ?? "").trim();
            enqueueSnackbar("Quotazione riaperta come nuova revisione.", {
                title: "Quotazioni",
                type: "success",
            });
            setQuickReopenTarget(null);

            if (newQuotationId) {
                openQuotationDetails(newQuotationId);
            } else {
                runFetch(buildApiFilters(), { force: true });
            }
        } catch (error) {
            if ((error as any)?.name !== "AbortError") {
                enqueueSnackbar(
                    extractActionError(error, "Errore durante la riapertura della quotazione."),
                    {
                        title: "Ops..",
                        type: "error",
                    }
                );
            }
        } finally {
            setQuickReopening(false);
            if (quickReopenAbortRef.current === controller) quickReopenAbortRef.current = null;
        }
    };

    const handleResetFilters = () => {
        resetFilters();
        setOpenFilters(false);
    };

    const handleApplyFilters = (filters: QuotationFilterValues) => {
        setDateFrom(filters.dateFrom);
        setDateTo(filters.dateTo);
        setFilterType(filters.filterType);
        setFilterState(filters.filterState);
        setFilterId(filters.filterId);
        setPriceFrom(filters.priceFrom);
        setPriceTo(filters.priceTo);
        setFilterBuyerCode(filters.filterBuyerCode);
        setFilterAgenteId(filters.filterAgenteId);
        setOpenFilters(false);
    };

    const handleViewChange = (nextView: view) => {
        if (nextView === view) return;

        if (view === "main") {
            discardDraftFilters();
        }

        if (view === "analisi") {
            analytics.discardDraftFilters();
        }

        setView(nextView);
    };

    const handleRefreshList = () => {
        runFetch(buildApiFilters(), {
            force: true,
            onComplete: (response) => notifyExpirySummary(response.data),
        });
    };

    useEffect(() => {
        if (!userState?.token || !userDetails) return;

        // Fetch principale lista quotazioni con filtri correnti.
        // La callback onComplete usa i dati appena ricevuti per notificare eventuali scadenze.
        // Forziamo il primo fetch della pagina per evitare dati stantii da cache
        // quando si rientra dai dettagli dopo modifiche (es. cambio cliente placeholder).
        runFetch(buildApiFilters(), {
            force: true,
            onComplete: (res) => notifyExpirySummary(res.data),
        });

        return () => {
            // Leggiamo i controller correnti durante lo smontaggio per annullare anche le azioni avviate dopo il primo render.
            // eslint-disable-next-line react-hooks/exhaustive-deps
            try {
                abortRef.current?.abort();
            } catch { }
            try {
                delAbortRef.current?.abort();
            } catch { }
            try {
                createAbortRef.current?.abort();
            } catch { }
            try {
                quickExtendAbortRef.current?.abort();
            } catch { }
            try {
                quickReopenAbortRef.current?.abort();
            } catch { }
            try {
                analyticsExportAbortRef.current?.abort();
            } catch { }
        };
        // Le dipendenze elencate sono le sorgenti di buildApiFilters; runFetch viene esclusa perché cambia con raw.length
        // e includerla provocherebbe un secondo caricamento automatico dopo ogni risposta ricevuta.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        userState?.token,
        userDetails,
        filterState,
        filterType,
        filterId,
        dateFrom,
        dateTo,
        priceFrom,
        priceTo,
        filterBuyerCode,
        filterAgenteId,
        visibilityMode,
    ]);

    useEffect(() => {
        if (view === "main") {
            setAnalyticsFiltersPanelOpen(false);
            setAnalyticsCustomerPanelCode(null);
            return;
        }

        setOpenFilters(false);
        setOpenSearch(false);
        setOpenTableRowSettings(null);
    }, [setOpenFilters, setOpenSearch, setOpenTableRowSettings, view]);

    // ——————————————————————————————————————————————————————————
    // TOUR SYSTEM - QUOTAZIONI
    // ——————————————————————————————————————————————————————————

    const tour = useSectionTour({
        id: "nex_v2_quotazioni",
        version: "2.0.0",
        user: {
            id: userState?.details?._id ?? "",
            role: tourPersona,
        },
        keys: "quotazioni",
        actions: quotationTourActions.actions,
    });
    // Runtime tour lista quotazioni centralizzato in `tour/`.
    useQuotazioniListTourRuntime({
        setOpenOkLinksPanel,
        setOkLinks,
        viewerRole: tourPersona,
        viewerBuyerCode: userState?.details?.buyerCode ?? userState?.details?.codici?.buyer,
        ensureTourMockRowActionsMenuOpen: () => {
            if (openTableRowSettings) return;
            const trigger = document.querySelector(
                '[data-tour="quotazione-details"]'
            ) as HTMLElement | null;
            trigger?.click();
        },
    });
    const { shouldIgnoreListContextMenuClose } = useQuotazioniListTourLifecycle({
        isTourOpen: tour.isOpen,
        items,
        injectMockQuotation: quotationTourActions.injectMockQuotation,
        removeMockQuotation: quotationTourActions.removeMockQuotation,
    });

    // Il menu di riga usa coordinate fisse calcolate all'apertura: se la lista scrolla (o Virtuoso smonta la riga) resterebbe staccato dalla riga. Lo chiudiamo, tranne durante il tour.
    useEffect(() => {
        if (!openTableRowSettings || tour.isOpen) return;

        const openedAt = Date.now();
        const close = () => setOpenTableRowSettings(null);

        const handleScroll = (e: Event) => {
            // ignora gli scroll generati subito dopo l'apertura (focus/scrollIntoView)
            if (Date.now() - openedAt < 150) return;
            // ignora lo scroll interno al menu stesso
            const target = e.target as Element | null;
            if (target?.closest?.('[role="menu"]')) return;
            close();
        };

        // capture: true serve perché lo scroll dello scroller di Virtuoso non risale fino a window
        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", close);
        return () => {
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", close);
        };
    }, [openTableRowSettings, tour.isOpen, setOpenTableRowSettings]);

    const [exportingList, setExportingList] = useState(false);
    const exportingListRef = useRef(false);
    const onExportList = useCallback(async (format: "CSV" | "XLSX") => {
        if (exportingListRef.current) return;
        const token = userState?.token;
        if (!token) return;
        exportingListRef.current = true;
        setExportingList(true);
        try {
            await downloadQuotationsList(buildApiFilters(), token, format);
        } catch (error) {
            enqueueSnackbar(error instanceof Error ? error.message : "Errore esportazione quotazioni", { title: "Esportazione", type: "error" });
        } finally {
            exportingListRef.current = false;
            setExportingList(false);
        }
    }, [buildApiFilters, userState?.token]);


    const statsFilters = useMemo(() => {
        /*
         * buildApiFilters usa esclusivamente i filtri realmente
         * applicati alla lista e normalizza numeri e codici.
         */
        const apiFilters = buildApiFilters();

        /*
         * Passiamo al pannello soltanto i filtri di dominio.
         * Paginazione e ordinamento non hanno significato per le KPI.
         */
        return {
            scopeMode: apiFilters.scopeMode,
            stato: apiFilters.stato,
            tipologia: apiFilters.tipologia,
            prog_num: apiFilters.prog_num,
            dateFrom: apiFilters.dateFrom,
            dateTo: apiFilters.dateTo,
            valoreMin: apiFilters.valoreMin,
            valoreMax: apiFilters.valoreMax,
            buyerCode: apiFilters.buyerCode,
            agenteId: apiFilters.agenteId,
        };
    }, [buildApiFilters]);

    const commandItems = useMemo<ContextCommand[]>(() => {
        if (!isAuthzReady || view !== "main" || tour.isOpen || openFilters || openSearch || createOpen || delegationsOpen || quickExtendTarget || quickReopenTarget || openOkLinksPanel || openTableRowSettings || loading.general_data || deletingId || creating) return [];
        return [
            { id: "context:quotations:search", label: "Cerca quotazioni", context: "Quotazioni · Ricerca mirata", kind: "action", queryPrefix: "quotazione", run: (query: string) => { setOpenSearch(true); runAdvancedSearch(query, buildApiFilters()); } },
            { id: "context:quotations:open-search", label: "Apri ricerca quotazioni", context: "Quotazioni · Ricerca mirata", kind: "action", run: () => setOpenSearch(true) },
            { id: "context:quotations:refresh", label: "Aggiorna quotazioni", context: "Quotazioni · Lista", kind: "action", run: () => { void handleRefreshList(); } },
            ...(isAgent && visibilityMode === "OPERATIONAL" ? [{ id: "context:quotations:create", label: "Nuova quotazione", context: "Quotazioni · Apri modulo", kind: "action" as const, run: () => setCreateOpen(true) }] : []),
            ...(canManageDelegations ? [{ id: "context:quotations:delegations", label: "Sostituzioni quotazioni", context: "Quotazioni · Gestione", kind: "action" as const, run: () => setDelegationsOpen(true) }] : []),
        ];
    }, [isAuthzReady, view, tour.isOpen, openFilters, openSearch, createOpen, delegationsOpen, quickExtendTarget, quickReopenTarget, openOkLinksPanel, openTableRowSettings, loading.general_data, deletingId, creating, setOpenSearch, runAdvancedSearch, buildApiFilters, handleRefreshList, isAgent, visibilityMode, canManageDelegations]);
    useContextCommands("quotations", "/legacy/commerciale/quotazioni", userState?.token, userState?.details, commandItems);

    return (
        // Nella vista Analytics lo scroll viene gestito dal suo contenitore, evitando due barre verticali.
        <DashboardLayout>
            {/* Header */}
            {/* merge eseguito con combinazione. potrebbero essere presenti cose inutili */}
            <TopBar
                loading={loading.general_data}
                deletingId={deletingId}
                creating={creating}
                setCreateOpen={setCreateOpen}
                menuRef={contextMenuRef}
                setOpenFilters={setOpenFilters}
                setOpenSearch={setOpenSearch}
                openSearch={openSearch}
                advancedSearchQuery={advancedSearchQuery}
                advancedSearchRows={advancedSearchRows}
                advancedSearchLoading={advancedSearchLoading}
                onAdvancedSearchQueryChange={(query: string) => runAdvancedSearch(query, buildApiFilters())}
                onStopAdvancedSearch={stopAdvancedSearch}
                onSelectAdvancedQuotation={(progNum: number) => {
                    const formattedId = String(progNum).padStart(4, "0");
                    setFilterId(formattedId);
                    setDraftFilters((previous) => ({
                        ...previous,
                        filterId: formattedId,
                    }));
                    runFetch({
                        ...buildApiFilters(),
                        prog_num: progNum,
                    });
                }}
                onOpenQuotationDetails={openQuotationDetails}
                chips={chips}
                isAgents={isAgent && visibilityMode === "OPERATIONAL"}
                canUseCommercialSupervision={isAgentManager}
                visibilityMode={visibilityMode}
                onVisibilityModeChange={(mode) => {
                    discardDraftFilters();
                    setOpenFilters(false);
                    setVisibilityMode(mode);
                }}
                canManageDelegations={canManageDelegations}
                onOpenDelegations={() => setDelegationsOpen(true)}
                view={view}
                setView={handleViewChange}
                analyticsControls={
                    view === "analisi"
                        ? {
                            anyLoading: analytics.anyLoading,
                            filtersActiveCount: analyticsFiltersCount,
                            filtersDirty: analytics.filtersDirty,
                            filtersTooltip: analyticsFiltersTooltip,
                            onOpenFilters: () => setAnalyticsFiltersPanelOpen(true),
                            onRefresh: () => {
                                void analytics.refresh(true);
                            },
                            exportOptions: analyticsExportOptions,
                            exporting: Boolean(analyticsExportingScope),
                            onExport: handleAnalyticsExport,
                        }
                        : undefined
                }
                sticky={false}
                filtersDirty={filtersDirty}
                onRefreshList={handleRefreshList}
                exportingList={exportingList}
                onExportList={onExportList}
            />

            {view === "analisi" ? (
                <Analytics
                    analytics={analytics}
                    periodLabel={formatAnalyticsUiPeriodLabel(
                        analytics.appliedFilters.from,
                        analytics.appliedFilters.to
                    )}
                    onOpenCustomerPanel={(customerCode: string) =>
                        setAnalyticsCustomerPanelCode(customerCode)
                    }
                />
            ) : (
                <main className="flex flex-col flex-1 w-full overflow-hidden">
                    {view === "main" && visibilityMode === "SUPERVISION" && isAgentManager && (
                        <div
                            role="status"
                            className="mb-2 flex items-center gap-3 rounded-lg border nex-op-status-warning px-4 py-2 text-sm"
                        >
                            <div>
                                <span className="font-semibold">Supervisione Commerciali attiva.</span> Stai
                                consultando il perimetro manageriale esplicito; BOZZE e MEPA restano escluse.
                            </div>
                        </div>
                    )}
                    <DelegationManagerDialog
                        open={delegationsOpen}
                        onClose={() => setDelegationsOpen(false)}
                        allowedPrincipalTypes={delegationPrincipalTypes}
                    />
                    <div className={view === "main" ? "contents" : "hidden"}>
                        <>
                            {visibilityMode === "OPERATIONAL" && kpiMode && userDetails?.authz?.activeGroupId && (
                                <StatsPanel
                                    key={JSON.stringify([actorId, userDetails.authz.activeGroupId, kpiMode, userDetails.authz.version, userDetails.authz.caps])}
                                    userId={actorId}
                                    mode={kpiMode}
                                    filters={statsFilters}
                                />
                            )}

                            {!loading.general_data ? (
                                counts.raw === 0 ? (
                                    // non è arrivato proprio nulla
                                    <EmptyState text="Nessuna quotazione trovata." />
                                ) : !loading.general_data && counts.flat === 0 ? (
                                    // ci sono dati 'raw', ma i filtri/ambito li hanno esclusi
                                    <EmptyState text="Nessuna quotazione trovata. Prova a cambiare i filtri." />
                                ) : (
                                    !loading.general_data &&
                                    items.length !== 0 && (
                                        <div className="flex-1 min-h-0 w-full min-w-0">
                                            <TableSubObj
                                                data={items}
                                                loading={loading}
                                                isBuyer={isBuyerMode && !isAgent}
                                                contextMenuRef={contextMenuRef}
                                                handleOpenSettings={({ indexRow, allData }) =>
                                                    setOpenTableRowSettings({ indexRow, allData })
                                                }
                                                setData={setRaw}
                                                isSelected={isSelected}
                                                onSelect={toggleSelect}
                                                onOpenDetails={(quotation) => openQuotationDetails(quotation._id)}
                                                inpagination={inpagination as any}
                                                onLoadMore={infiniteScroll}
                                            />
                                        </div>
                                    )
                                )
                            ) : (
                                <LoadingState />
                            )}
                        </>
                    </div>
                </main>
            )}

            {isAgent && visibilityMode === "OPERATIONAL" && (
                <CreateQuotationModal
                    open={createOpen}
                    loading={creating}
                    onClose={() => !creating && setCreateOpen(false)}
                    onCreate={onCreate}
                    isMEPAUser={userDetails?.isMEPA}
                />
            )}

            <ExtendValidityDialog
                open={Boolean(quickExtendTarget)}
                currentEnd={quickExtendTarget?.finestraValidita?.fine ?? null}
                loading={quickExtending}
                onClose={() => {
                    if (!quickExtending) setQuickExtendTarget(null);
                }}
                onSubmit={handleQuickExtend}
            />

            <ReopenQuotationDialog
                open={Boolean(quickReopenTarget)}
                quotation={quickReopenTarget}
                rowsCount={
                    typeof quickReopenTarget?.products_count === "number"
                        ? quickReopenTarget.products_count
                        : null
                }
                previousConditionsCount={null}
                expiredPreviousConditionsCount={null}
                loading={quickReopening}
                onClose={() => {
                    if (!quickReopening) setQuickReopenTarget(null);
                }}
                onSubmit={handleQuickReopen}
            />

            {/* Lo stesso menu contestuale ospita filtri generali, impostazioni riga e filtri analytics. */}
            <ContextMenu panelPresentation="adaptive"
                data-tour={openFilters ? "quotazioni-filter-2" : undefined}
                openFor={openFilters || Boolean(openTableRowSettings) || analyticsFiltersPanelOpen}
                pos={contextMenuRef}
                onClose={(_e?: any, reason?: TourContextMenuCloseReason) => {
                    if (shouldIgnoreListContextMenuClose(reason)) return; // non chiudere per clickAway/ESC durante lo step lockato
                    setOpenFilters(false);
                    setOpenTableRowSettings(null);
                    setAnalyticsFiltersPanelOpen(false);
                }}
                menuButtons={[
                    {
                        title: "Apri Dettagli",
                        icon: <IoEyeOutlineIcon size={20} />,
                        onClick: viewItem,
                        "data-tour": "quotazione-details-2",
                    },
                    ...(canQuickExtendRow(selectedContextQuotation)
                        ? [
                            {
                                title: "Proroga validità",
                                icon: <FiClockIcon size={20} />,
                                onClick: openQuickExtend,
                            },
                        ]
                        : []),
                    ...(canQuickReopenRow(selectedContextQuotation)
                        ? [
                            {
                                title: "Riapri quotazione",
                                icon: <FiRotateCcwIcon size={20} />,
                                onClick: openQuickReopen,
                            },
                        ]
                        : []),
                    ...(openTableRowSettings?.allData[openTableRowSettings.indexRow]?.final_outcome &&
                        openTableRowSettings?.allData[openTableRowSettings.indexRow]?.final_outcome
                            .ok_links_stats &&
                        openTableRowSettings?.allData[openTableRowSettings.indexRow]?.final_outcome.ok_links_stats
                            .links_count > 0
                        ? [
                            {
                                title: "Visualizza FB & OC collegati",
                                icon: <PiInvoiceLightIcon size={20} />,
                                "data-tour": "quotazione-ok-links-open",
                                onClick: () => {
                                    const item: any = openTableRowSettings.allData[openTableRowSettings.indexRow];
                                    if (isTourMockQuotation(item)) {
                                        /**
                                         * Tour-only:
                                         * la quotazione fake non esiste a backend, quindi qui
                                         * usiamo i risultati mock OC/FB preparati nella cartella tour.
                                         */
                                        setOkLinks(
                                            buildTourMockOkLinksForViewer(
                                                tourPersona,
                                                userState?.details?.buyerCode ?? userState?.details?.codici?.buyer
                                            )
                                        );
                                        setOpenOkLinksPanel(true);
                                        return;
                                    }
                                    fetchQuotationOkLinks(item._id);
                                    setOpenOkLinksPanel(true);
                                },
                            },
                        ]
                        : []),

                    ...(openTableRowSettings?.allData[openTableRowSettings.indexRow]?.stato === "BOZZA"
                        ? [
                            {
                                title: "Elimina Quotazione",
                                icon: <MdOutlineDeleteIcon size={20} />,
                                onClick: deleteItem,
                            },
                        ]
                        : []),
                ]}
                panel={
                    openTableRowSettings ? null : analyticsFiltersPanelOpen ? ( // I filtri analytics restano nel menu: i SidePanelShell sono dedicati agli approfondimenti.
                        <AnalyticsFiltersDrawer
                            open={analyticsFiltersPanelOpen}
                            onClose={() => setAnalyticsFiltersPanelOpen(false)}
                            filterSupport={analytics.filterSupport}
                            draftFilters={analytics.draftFilters}
                            setDraftFilters={analytics.setDraftFilters}
                            validationMessage={analytics.validationMessage}
                            agentOptions={analytics.agentOptions}
                            buyerOptions={analytics.buyerOptions}
                            brandOptions={analytics.brandOptions}
                            brandOptionsLoading={analytics.brandOptionsLoading}
                            customerOptions={analytics.customerOptions}
                            customerLoading={analytics.customerLoading}
                            anyLoading={analytics.anyLoading}
                            onCustomerSearchChange={analytics.setCustomerSearch}
                            onApply={() => {
                                void handleApplyAnalyticsFilters();
                            }}
                            onReset={() => {
                                // L'azione asincrona viene avviata dal pulsante senza lasciare una Promise al gestore React.
                                void handleResetAnalyticsFilters();
                            }}
                        />
                    ) : (
                        <Filters
                            dateFrom={dateFrom}
                            dateTo={dateTo}
                            filterType={filterType}
                            filterState={filterState}
                            filterId={filterId}
                            priceFrom={priceFrom}
                            priceTo={priceTo}
                            filterBuyerCode={filterBuyerCode}
                            filterAgenteId={filterAgenteId}
                            buyerOptions={buyerOptions}
                            agentOptions={agentOptions}
                            draftFilters={draftFilters}
                            setDraftFilters={setDraftFilters}
                            filtersDirty={filtersDirty}
                            resetDisabled={areFiltersAtDefault}
                            onApply={handleApplyFilters}
                            onReset={handleResetFilters}
                            setOpenSearch={setOpenSearch}
                            closeFilters={() => setOpenFilters(false)}
                        />
                    )
                }
            />

            <CustomersPanel
                cliente={analyticsCustomerPanelCode ?? ""}
                openFor={analyticsCustomerPanelCode}
                onClose={() => setAnalyticsCustomerPanelCode(null)}
            />

            <OkLinksSidePanel
                open={openOkLinksPanel}
                onClose={() => setOpenOkLinksPanel(false)}
                onRefresh={() => {
                    if (!openTableRowSettings) return;
                    const item: any = openTableRowSettings.allData[openTableRowSettings.indexRow];
                    if (isTourMockQuotation(item)) {
                        setOkLinks(
                            buildTourMockOkLinksForViewer(
                                tourPersona,
                                userState?.details?.buyerCode ?? userState?.details?.codici?.buyer
                            )
                        );
                        return;
                    }
                    fetchQuotationOkLinks(item._id);
                }}
                loading={Boolean(loading.get_quotation_ok_links)}
                items={okLinks}
            />
            <Tooltip
                id="general-quotations-tooltip"
                place="bottom"
                style={{ zIndex: 2000 }}
                className="w-max max-w-[min(90vw,420px)] min-w-[150px] whitespace-pre-line break-words !text-xs text-center !rounded-md"
            />
        </DashboardLayout>
    );
}

export function Quotazioni() {
    const [userState] = useUserContext();

    useQuotationWorkflowExit();

    const workspaceKey = buildQuotationWorkspaceKey(userState);

    return <QuotazioniWorkspace key={workspaceKey} />;
}

export default Quotazioni;