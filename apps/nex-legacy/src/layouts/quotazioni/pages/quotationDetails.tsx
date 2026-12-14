/**
 * Orchestratore della pagina dettaglio Quotazione.
 *
 * Responsabilità
 * - compone testata, carrello, pannelli prodotto, chiusura, revisioni e azioni contestuali;
 * - collega i controller di dominio ai componenti presentazionali senza duplicare le policy backend;
 * - rende visibile il contesto di una azione Buyer delegata vicino all'azione/prezzo a cui si riferisce.
 *
 * Buyer delegation visibility
 * `buyerWorkContext` spiega al Buyer sostituto che sta operando per conto del titolare; lo snapshot
 * `source_meta.buyerDelegationLastAction` informa il Commerciale su chi ha materialmente eseguito l'ultima azione.
 * Ownership (`codice_buyer`) resta separata dall'actor reale.
 *
 * Invariante React Hooks
 * Questo componente contiene molti hook. Tutti devono essere eseguiti prima di qualsiasi early return; per le
 * superfici condizionali usare sotto-componenti/portal puri invece di inserire hook dopo guard di loading/error.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { deleteQuotationData } from "../fetchdata/destroy/deleteQuotationData";

import type {
    CartProductDTO,
    FiltersType,
    ProductDoc,
    TextRequestCartDTO,
} from "../types/qts_product";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import HeaderBar from "../components/details/headerBar";
import { Tooltip } from "react-tooltip";
import { FDBox } from "@nex/fd-ui";
import QuoteProgressCard from "../components/details/cards/quoteProgress";
import CustomersCard from "../components/details/cards/customers";
import QuotationDetailsCard from "../components/details/cards/quotation";
import InternalBar from "../components/details/internalBar";
import { CartImportPreviewDialog } from "../components/details/CartImportPreviewDialog";
import { CartImportFileGuideDialog } from "../components/details/CartImportFileGuideDialog";
import { DONE_QUOTATION_STATES, useDetailsQuotation } from "../hook/useDetailsQuotation";
import { FDSearchPanel, type FilterChip, type SearchItem } from "@nex/fd-ui";
import DocumentsVirtualView from "../components/details/tables/DocumentsVirtualView";
import ProductCard from "../components/details/tables/ProductCard";
import CartPanel from "../components/details/cards/cart";

import cartEmpty from "assets/images/emptyCart/shopping-cart-with-boxes-concept-illustration_114360-18772-noBg.png";

import { ProductsDetails } from "layouts/quotazioni/sidePanel/productsDetails";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { TextRequestForm } from "../components/details/TextRequestForm";
import { isMepaAiBridgeQuotation } from "../utils/mepaBridge";
import TextRequestCard from "../components/details/tables/TextRequestCard";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import { ContextMenu } from "@nex/fd-ui";
import Filters from "../components/details/filters";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import QuotazioneLock from "../components/details/lock";
import { ClosureDraft, QuotazioneDTOExtended } from "../types/closure";
import { useQuotationClosureGate } from "../hook/useQuotationClosureGate";
import { ClosureWizard } from "../components/details/closure/ClosureWizard";
import { ValidityBanner } from "../components/details/closure/ValidityBanner";
import { ExtendValidityDialog } from "../components/details/closure/ExtendValidityDialog";
import { RevisionContextBanner } from "../components/details/revision/RevisionContextBanner";
import { ReopenQuotationDialog } from "../components/details/revision/ReopenQuotationDialog";
import { PreviousRevisionConditionsDialog } from "../components/details/revision/PreviousRevisionConditionsDialog";
import { ReopenQuotationAPI } from "../fetchdata/post/reopenQuotation";
import { FDDialog } from "@nex/fd-ui";

//icons
import { MdDone } from "react-icons/md";
import { TbAlertTriangle } from "react-icons/tb";
import { BsCartPlus } from "react-icons/bs";
import { IoEyeOutline } from "react-icons/io5";

import { DuplicateQuotationModal } from "../components/details/DuplicateQuotationModal";
import QuotationCard from "../components/details/tables/QuotationCard";
import { enqueueSnackbar } from "components/MessageBox";
import placeholder from "assets/images/placeholder/av5c8336583e291842624.webp";
import { CheckRole } from "utils/checkRole";
import { OkLinksSidePanel } from "../components/OkLinksSidePanel";
import { FDSkeletonLayout, FDSkeletonPresets, FDSkeletonSwitch } from "@nex/fd-ui";
import { useExitTourMockDetails } from "../tour/useExitTourMockDetails";
import {
    computeQuotazioniDetailsTourUiFlags,
    getTourCustomerPanelMockPayload,
    resetTourBuyerSubstitutionSelection,
    runTourCadAsPanelSeedSearchRuntime,
    shouldIgnoreTourFiltersClose,
    TourContextMenuCloseReason,
} from "../tour/runtime";
import { quotazioniCustomerPanelInteractionLockConfig } from "../tour/customerPanelInteractionLockConfig";
import { useQuotazioniDetailsTourRuntime } from "../tour/useQuotazioniDetailsTourRuntime";

//tour
import { useTour } from "tour/TourProvider";
import type { Role } from "tour/types";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";

import { useQuotationWorkflowExit } from "../hook/useQuotationWorkflowExit";

const MdDoneIcon = MdDone as React.FC<{ size?: number; className?: string }>;
const TbAlertTriangleIcon = TbAlertTriangle as React.FC<{ size?: number; className?: string }>;
const BsCartPlusIcon = BsCartPlus as React.FC<{ size?: number; className?: string }>;
const IoEyeOutlineIcon = IoEyeOutline as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// SUB COMPONENTS
// ——————————————————————————————————————————————————————————
const RenderError = ({ error }: { error: string }) => (
    <div
        className="rounded-2xl border border-red-200 bg-red-50 
                dark:border-red-500/40 dark:bg-red-900/10 px-4 py-3 text-sm mt-2"
    >
        <TbAlertTriangleIcon size={20} className="inline-block mr-2 text-red-500" />
        <span className="text-red-700 dark:text-red-400">{error}</span>
    </div>
);

const EMPTY_DETAILS_FILTERS: FiltersType = {
    marca: null,
    linea: null,
    gruppo: null,
    famiglia: null,
    raggruppamento: null,
};

function normalizeFilterValue(value: unknown): string {
    return String(value ?? "")
        .trim()
        .toLowerCase();
}

function extractSelectedFilterValues(selected: any, key: string): string[] {
    if (!selected) return [];

    const values = Array.isArray(selected) ? selected : [selected];

    return values.map((item) => normalizeFilterValue(item?.[key])).filter(Boolean);
}

function hasMatchingFilter(itemValue: unknown, selectedValues: string[]): boolean {
    if (selectedValues.length === 0) return true;

    const normalizedItemValue = normalizeFilterValue(itemValue);
    return normalizedItemValue !== "" && selectedValues.includes(normalizedItemValue);
}

function buildAppliedQuotationFilters(filters: FiltersType): FiltersType | null {
    const nextFilters: FiltersType = {
        ...EMPTY_DETAILS_FILTERS,
        marca: filters.marca,
        linea: filters.linea,
        gruppo: filters.gruppo,
        famiglia: filters.famiglia,
        raggruppamento: null,
    };

    const hasSupportedFilters =
        extractSelectedFilterValues(nextFilters.marca, "Marca").length > 0 ||
        extractSelectedFilterValues(nextFilters.linea, "Linea").length > 0 ||
        extractSelectedFilterValues(nextFilters.gruppo, "Gruppo").length > 0 ||
        extractSelectedFilterValues(nextFilters.famiglia, "famiglia").length > 0;

    return hasSupportedFilters ? nextFilters : null;
}

function filterQuotationCartItems(
    sourceCart: Array<CartProductDTO | TextRequestCartDTO>,
    activeFilters: FiltersType
): CartProductDTO[] {
    const selectedBrands = extractSelectedFilterValues(activeFilters.marca, "Marca");
    const selectedLines = extractSelectedFilterValues(activeFilters.linea, "Linea");
    const selectedGroups = extractSelectedFilterValues(activeFilters.gruppo, "Gruppo");
    const selectedFamilies = extractSelectedFilterValues(activeFilters.famiglia, "famiglia");

    return sourceCart
        .filter((item): item is CartProductDTO => (item?.kind ?? "PRODUCT") === "PRODUCT")
        .filter((item) => {
            const details = item?.dettagli_prodotto;

            return (
                hasMatchingFilter(details?.marca, selectedBrands) &&
                hasMatchingFilter(details?.linea, selectedLines) &&
                hasMatchingFilter(details?.gruppo, selectedGroups) &&
                hasMatchingFilter(details?.famiglia, selectedFamilies)
            );
        });
}

function getRevisionPreviousCondition(row: any): any | null {
    return row?.source_meta?.revision?.previousCondition ?? null;
}

function getConditionExpiry(condition: any): string | null {
    return condition?.quotazione?.scadenza ?? condition?.quotazione?.validita_offerta ?? null;
}

function isPastDate(value: unknown): boolean {
    if (!value) return false;
    const date = new Date(value as any);
    return Number.isFinite(date.getTime()) && date.getTime() <= Date.now();
}

function getCurrentRowHistoricalCondition(row: any): any | null {
    const accepted = Array.isArray(row?.controproposte)
        ? row.controproposte.find((proposal: any) => proposal?.stato === "CONTROPROPOSTA_ACCETTATA")
        : null;

    if (row?.quotazione?.stato === "CONTROPROPOSTA_ACCETTATA" && accepted?.quotazione) {
        return accepted.quotazione;
    }
    return row?.quotazione?.prezzo_finale != null ? row.quotazione : null;
}

/** Legge lo snapshot audit dell'ultima azione Buyer delegata senza inferirlo dal messaggio testuale dell'evento. */
function getBuyerDelegationLastAction(row: any): any | null {
    const snapshot = row?.source_meta?.buyerDelegationLastAction;
    return snapshot?.executionContext?.mode === "BUYER_DELEGATION" ? snapshot : null;
}

function formatBuyerDelegationPerson(
    displayName: unknown,
    buyerCode: unknown,
    fallback = "Buyer"
): string {
    const name = String(displayName ?? "").trim();
    const code = String(buyerCode ?? "")
        .trim()
        .toUpperCase();
    if (name && code) return `${name} (${code})`;
    return name || code || fallback;
}

/**
 * Presenta il contesto di sostituzione Buyer vicino alla sezione operativa a cui si riferisce.
 *
 * Il componente è volutamente separato dall'orchestratore `QuotationDetails`: contiene i propri hook
 * (`useState`/`useEffect`) e quindi non altera l'ordine degli hook del parent. Un portal aggancia il messaggio
 * alla card Azioni Buyer/Commerciale già montata, evitando banner globali e coordinate CSS hard-coded.
 *
 * - Buyer sostituto: spiega che sta operando per conto del titolare ma che `codice_buyer` non cambia;
 * - Commerciale: mostra actor reale + titolare usando lo snapshot audit dell'ultima azione delegata.
 *
 * Il componente è solo presentazionale: la presenza del notice non concede alcuna autorizzazione.
 */
const BuyerDelegationNotice: React.FC<{ row: any; userState: any }> = ({ row, userState }) => {
    const isBuyerActor = userState?.details?.ruolo === CheckRole(2);
    const activeContext = row?.buyerWorkContext;
    const delegatedAction = getBuyerDelegationLastAction(row);
    const isActiveBuyerDelegation = Boolean(
        isBuyerActor && activeContext?.mode === "DELEGATED" && activeContext?.delegation
    );

    const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

    useEffect(() => {
        if (!row) {
            setPortalTarget(null);
            return;
        }

        // La comunicazione vive vicino all'azione che sta contestualizzando,
        // non come banner globale del pannello.
        const primarySelector = isActiveBuyerDelegation
            ? '[data-tour="quotazioni-product-buyer-ac"]'
            : '[data-tour="quotazioni-product-agent-ac"]';
        const fallbackSelector = '[data-tour="quotazioni-product-panel-open-sheet"]';

        const resolveTarget = () => {
            const target =
                document.querySelector(primarySelector) ?? document.querySelector(fallbackSelector);
            setPortalTarget(target instanceof HTMLElement ? target : null);
        };

        // useEffect gira dopo il commit di ProductsDetails; RAF rende robusto
        // anche il caso in cui la sezione azioni venga montata nello stesso frame.
        const frameId = window.requestAnimationFrame(resolveTarget);
        return () => window.cancelAnimationFrame(frameId);
    }, [row, isActiveBuyerDelegation]);

    if (!row || !portalTarget) return null;

    if (isActiveBuyerDelegation) {
        const delegation = activeContext.delegation;
        const principalLabel = formatBuyerDelegationPerson(
            delegation?.principalDisplayName,
            delegation?.principalBuyerCode ?? activeContext?.assignedBuyerCode
        );

        return createPortal(
            <div className="flex items-start gap-2 rounded-xl border border-sky-200/80 bg-sky-50/55 px-3 py-2 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/20 dark:text-sky-100">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                <div className="min-w-0">
                    <p className="text-[10px] font-semibold">Operi in sostituzione di {principalLabel}</p>
                    <p className="mt-0.5 text-[10px] leading-4 text-sky-800/75 dark:text-sky-200/75">
                        La riga resta assegnata al Buyer titolare; le azioni vengono tracciate a tuo nome.
                    </p>
                </div>
            </div>,
            portalTarget
        );
    }

    const executionContext = delegatedAction?.executionContext;
    if (!delegatedAction || !executionContext) return null;

    const delegateLabel = formatBuyerDelegationPerson(
        executionContext?.delegateDisplayName ?? delegatedAction?.actor?.name,
        executionContext?.delegateBuyerCode,
        delegatedAction?.actor?.name ?? "Buyer sostituto"
    );
    const principalLabel = formatBuyerDelegationPerson(
        executionContext?.principalDisplayName,
        executionContext?.principalBuyerCode ?? executionContext?.assignedBuyerCode
    );
    const when = delegatedAction?.timestamp
        ? new Date(delegatedAction.timestamp).toLocaleString("it-IT", {
            dateStyle: "short",
            timeStyle: "short",
        })
        : null;

    return createPortal(
        <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/20 dark:text-amber-100">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
            <div className="min-w-0">
                <p className="text-[10px] font-semibold">Proposta lavorata in sostituzione</p>
                <p className="mt-0.5 text-[10px] leading-4 text-amber-800/75 dark:text-amber-200/75">
                    {delegateLabel} per {principalLabel}
                    {when ? ` · ${when}` : ""}.
                </p>
            </div>
        </div>,
        portalTarget
    );
};

// ——————————————————————————————————————————————————————————
// MAIN COMPONENTS
// ——————————————————————————————————————————————————————————
export function QuotationDetails() {
    useQuotationWorkflowExit();
    const navigate = useNavigate();
    const { hasCap, isReady: isAuthzReady } = useAuthz();
    const {
        CheckAdminDev,
        canExportSupplierRequest,

        quotationId, // id della quotazione
        visibilityMode,
        userState, // dati utente
        isRequester, // flag se l'utente è il richiedente della quotazione

        raw, // risultati grezzi nella lista prodotti
        inpagination,
        setInpagination,
        cart,
        highlightedItemId,

        openProductQtsSettings,
        setOpenProductQtsSettings,
        handleOpenQtsSettings,
        openFilters,
        setOpenFilters,
        openSearch,
        setOpenSearch,
        openCustomersDetails,
        setOpenCustomersDetails,
        filters,
        setFilters,
        contextMenuRef,

        searchQuery,
        searchItems,
        searchCartItems,
        setSearchCartItems,
        recentSearch,
        setRecentSearch,

        scope,
        handleScopeChange,
        view,
        setView,
        density,
        setDensity,

        customer,
        categoryData,
        qts,
        setQts,
        errorMsg,
        setErrorMsg,

        fetchDetails,

        loading,
        setLoading,
        getProgressPercentage,
        areAllProductsDone,

        // pannelli di dettaglio links OC/FB
        openOkLinksPanel,
        setOpenOkLinksPanel,
        okLinks,
        setOkLinks,
        fetchQuotationOkLinks,

        searchDebounced,
        runSearch,
        handleSelectFromSearch,
        // operazioni sulla quotazione
        HandleQuotationState,
        restoreTourMockBeforeOpenStep,
        prepareTourMockCommercialCounterproposal,
        restoreTourMockBeforeCommercialCounterproposalStep,
        snapshotTourMockBeforeCommercialAcceptanceStep,
        restoreTourMockBeforeCommercialAcceptanceStep,
        markTourMockQuotationReadyToCloseStep,
        prepareTourMockBuyerReadyToCloseStep,
        completeTourMockBuyerClosureCounterStep,
        resetTourMockCartForAddProductStep,
        snapshotTourMockBuyerBeforeSubmitStep,
        restoreTourMockBuyerBeforeSubmitStep,
        // azioni sul carrello
        addToCart,
        addTextToCart,
        updateTextRequest,
        removeTextRequest,
        removeFromCart,
        updateCartItemQuantity,
        clearCart,
        handleImportCartFromFile, // new function per import da file
        uploadingFromFile,
        cartImportPreview,
        cancelCartImportPreview,
        confirmCartImportPreview,
        downloadCartImportRejectReport,
        // azioni sulla quotazione
        handleProposeQtsProductsPrice,
        handleDirectQuoteExpiryChange,
        handleReqQtsProductsChangeState,
        selectSubstitutionProductForCurrent,
        toggleCommercialAlternativeForCurrent,
        createCounterProposalFromCommercialSuggestionForCurrent,
        updateSubstitutionDraft,
        onChangeProposalNote,
        currentProposalNote,
        getFilteredEventsForCurrentProduct,
        handleUpdateValidityWindow,
        handleUpdateGeneralNote,
        handleExportSupplierRequest,
        handleReplacePlaceholderCustomer,
        sendProductNote,
        //abort controllers
        abortQtsRef,
        abortCartRef,
        abortDeleteRef,
        // gestione assegnazione buyer
        assigningBuyer,
        handleAssignBuyer,
        handleAssignExtraProductsDetails,
        setActiveCounterProposalForCurrent,
        reportingAnomaly,
        handleReportProductAnomaly,

        // gestione duplicazione quotazione
        duplicateModalOpen,
        duplicateCandidates,
        closeDuplicateModal,
        continueOpenAfterDuplicate,

        categoryIndex,
    } = useDetailsQuotation();
    const { globalData } = useGeneralDataContext();
    const buyerOptions =
        globalData?.buyers?.map((b) => ({
            value: b.codici?.buyer ?? "",
            label: `${b.codici?.buyer} - ${b.nome} ${b.cognome}`,
        })) || []; // opzioni buyer
    const buildQuotationDetailsPath = useCallback(
        (id: string) => {
            const scopeQuery = visibilityMode === "SUPERVISION" ? "?scopeMode=SUPERVISION" : "";
            return `/quotazioni/${id}${scopeQuery}`;
        },
        [visibilityMode]
    );
    const [textRequestDialogState, setTextRequestDialogState] = useState<{
        mode: "closed" | "create" | "edit";
        rowId?: string;
    }>({ mode: "closed" });
    const [textRequestToDelete, setTextRequestToDelete] = useState<TextRequestCartDTO | null>(null);
    const [deletingTextRequest, setDeletingTextRequest] = useState(false);
    const [appliedQuotationFilters, setAppliedQuotationFilters] = useState<FiltersType | null>(null);
    const [importFileGuideOpen, setImportFileGuideOpen] = useState(false);

    const editingTextRequest = useMemo<TextRequestCartDTO | null>(() => {
        if (textRequestDialogState.mode !== "edit" || !textRequestDialogState.rowId) return null;
        return (
            (cart.find(
                (item) => item.kind === "TEXT_REQUEST" && item._id === textRequestDialogState.rowId
            ) as TextRequestCartDTO | undefined) ?? null
        );
    }, [cart, textRequestDialogState]);

    const closeTextRequestDialog = useCallback(() => {
        setTextRequestDialogState({ mode: "closed" });
    }, []);

    const openCreateTextRequestDialog = useCallback(() => {
        setTextRequestDialogState({ mode: "create" });
    }, []);

    const openEditTextRequestDialog = useCallback((row: TextRequestCartDTO) => {
        setTextRequestDialogState({ mode: "edit", rowId: row._id });
    }, []);

    const openDeleteTextRequestDialog = useCallback((row: TextRequestCartDTO) => {
        setTextRequestToDelete(row);
    }, []);

    const closeDeleteTextRequestDialog = useCallback(() => {
        if (deletingTextRequest) return;
        setTextRequestToDelete(null);
    }, [deletingTextRequest]);

    /**
     * Aggancio minimale del comportamento tour-specifico:
     * se questa pagina sta mostrando la quotazione fake e il tour viene chiuso,
     * un hook dedicato (collocato in `tour/`) riporta automaticamente l'utente
     * alla lista quotazioni.
     *
     * Nota: lasciamo volutamente la logica nel modulo tour per non appesantire
     * il codice pagina con condizioni speciali non-business.
     */
    useExitTourMockDetails(quotationId);

    // ——————————————————————————————————————————————————————————
    // TOUR SYSTEM QUOTAZIONI (PG DETTAGLIO)
    // + LockInteraction durante il tour in base ai ruoli
    // ——————————————————————————————————————————————————————————
    // In questa pagina leggiamo solo lo stato del tour globale già aperto.
    // Non registriamo `useSectionTour` nel dettaglio: in questo modo evitiamo che
    // il restart del tour venga ancorato alla route dettaglio e riparta dallo step 0.
    const { isOpen, index: tourIndex, activeStepSelector } = useTour();
    const ruolo = (userState?.details?.ruolo as string) ?? "";
    const { isCad, isBuyer, lockInteractions, shouldDisableTourSendNoteButton } =
        computeQuotazioniDetailsTourUiFlags({
            isTourOpen: isOpen,
            tourIndex,
            role: ruolo,
        });

    // Step specifico del pannello filtri prodotti nel tour dettaglio quotazione.
    // Usiamo il selector (e non l'indice) per restare robusti a eventuali
    // inserimenti/rimozioni di step nel flusso in futuro.
    const isProductsFiltersPanelStep =
        activeStepSelector === '[data-tour="quotazioni-products-filters-3"]';
    const shouldDisableCommercialAlternativesView =
        isOpen && activeStepSelector === '[data-tour="quotazioni-product-alt-comm"]';

    /**
     * Stato UI tour del blocco prodotto.
     * Viene guidato direttamente dalle actions per evitare duplicazioni.
     */
    const [tourProductPanelLock, setTourProductPanelLock] = useState(false);
    const [tourProductSheetCloseDisabled, setTourProductSheetCloseDisabled] = useState(false);
    const [tourProductSheetMode, setTourProductSheetMode] = useState<"keep" | "open" | "close">(
        "close"
    );
    /**
     * Stati UI tour per i pannelli secondari del blocco prodotto:
     * - `tourProductSecondaryPanelMode`: apre/chiude "Dettagli avanzati / storico"
     * - `tourProductSubstitutionPanelMode`: apre/chiude "Proponi prodotto in sostituzione"
     *
     * Li teniamo nel parent per centralizzare la regia in `tour/actions.ts`.
     */
    const [tourProductSecondaryPanelMode, setTourProductSecondaryPanelMode] = useState<
        "keep" | "open" | "close"
    >("close");
    const [tourProductSubstitutionPanelMode, setTourProductSubstitutionPanelMode] = useState<
        "keep" | "open" | "close"
    >("close");
    /**
     * Lock tour del pulsante "Chiudi ricerca" nel pannello sostituzione:
     * resta attivo fino allo step esplicito di chiusura.
     */
    const [tourSubstitutionCloseDisabled, setTourSubstitutionCloseDisabled] = useState(false);
    /**
     * Lock tour aggiuntivi del flusso sostituzione Buyer.
     */
    const [tourSubstitutionSearchPanelLock, setTourSubstitutionSearchPanelLock] = useState(false);
    const [tourSubstitutionProposalsBoxLock, setTourSubstitutionProposalsBoxLock] = useState(false);
    const [tourSubstitutionProposalPanelLock, setTourSubstitutionProposalPanelLock] = useState(false);
    /** Stato che ha lo scopo di gestire ClosureWizard */
    const [openClosure, setOpenClosure] = useState<boolean>(false);
    /** Dialog governato di proroga validità (Commerciale/Responsabili/Admin/Dev). */
    const [openValidityExtension, setOpenValidityExtension] = useState<boolean>(false);
    /** Riapertura KO -> nuova revisione collegata. */
    const [openReopenQuotation, setOpenReopenQuotation] = useState<boolean>(false);
    const [reopeningQuotation, setReopeningQuotation] = useState<boolean>(false);
    const [openPreviousRevisionConditions, setOpenPreviousRevisionConditions] =
        useState<boolean>(false);
    const reopenQuotationAbortRef = useRef<AbortController | null>(null);
    /**
     * Comandi tour-only per aprire/chiudere il wizard.
     * Li passiamo ad `actions.ts` per mantenere centralizzata la regia.
     */
    const openTourClosureWizard = useCallback(() => setOpenClosure(true), []);
    const closeTourClosureWizard = useCallback(() => setOpenClosure(false), []);

    /**
     * Da al modulo tour la prima riga prodotto disponibile nel carrello.
     * Serve per aprire il pannello prodotto senza spostare logica business nel tour.
     */
    const getFirstCartProductForTour = useCallback(() => {
        return (cart ?? []).find((item) => (item.kind ?? "PRODUCT") === "PRODUCT") ?? null;
    }, [cart]);

    const productRows = useMemo(() => {
        return (cart ?? [])
            .filter((row) => {
                const rowState = row?.quotazione?.stato;
                return rowState === "CONTROPROPOSTA_ACCETTATA" || rowState === "VALUTAZIONE_COMPLETATA";
            })
            .map((row) => {
                if (row.kind === "TEXT_REQUEST") {
                    const textRow = row as TextRequestCartDTO;
                    const description = textRow.textRequest?.descrizione?.trim() ?? "";
                    return {
                        quotation_product_docId: textRow._id,
                        kind: "TEXT_REQUEST" as const,
                        label: description ? `Necessita: ${description}` : "Necessita descrittiva",
                    };
                }

                const productRow = row as CartProductDTO;
                const acceptedProposal =
                    productRow.quotazione.stato === "CONTROPROPOSTA_ACCETTATA"
                        ? ((productRow.controproposte ?? []).find(
                            (cp: any) => cp?.stato === "CONTROPROPOSTA_ACCETTATA" || cp?.approvato === true
                        ) ?? null)
                        : null;
                const effectiveDetails =
                    acceptedProposal?.dettagli_prodotto ?? productRow.dettagli_prodotto;
                const effectiveLabel =
                    `${effectiveDetails?.codiceProduttore ?? ""} ${effectiveDetails?.descrizione ?? ""}`.trim() ||
                    "Prodotto";

                return {
                    quotation_product_docId: productRow._id,
                    kind: "PRODUCT" as const,
                    label: acceptedProposal ? `Sostituito -> ${effectiveLabel}` : effectiveLabel,
                };
            });
    }, [cart]);

    /**
     * Seed query tour per la sostituzione Buyer:
     * precompila la barra e mostra subito il prodotto demo.
     */
    const runTourSubstitutionSeedSearch = useCallback(() => {
        searchDebounced("82K2028FIX");
    }, [searchDebounced]);

    /**
     * Seed CAD della barra "Ricerca mirata" nello step `quotazioni-AS-panel`.
     * La logica reale (guard route mock + ruolo) resta nel runtime tour.
     */
    const runTourCadAsPanelSeedSearch = useCallback(() => {
        runTourCadAsPanelSeedSearchRuntime({
            quotationId,
            viewerRole: (userState?.details?.ruolo as string) ?? "",
            searchDebounced,
        });
    }, [quotationId, userState?.details?.ruolo, searchDebounced]);

    /**
     * Reset selezione sostituzione per il tour buyer quando l'utente torna indietro.
     * La callback è "tour-only" e non impatta i flussi normali.
     */
    const runTourSubstitutionResetSelection = useCallback(() => {
        // La logica resta nel runtime tour: qui facciamo solo wiring dei parametri pagina.
        resetTourBuyerSubstitutionSelection({
            openProductQtsSettings,
            selectSubstitutionProductForCurrent,
        });
    }, [openProductQtsSettings, selectSubstitutionProductForCurrent]);

    /**
     * Durante lo step del pannello filtri non dobbiamo chiudere il ContextMenu per
     * `clickAway`/`ESC`/`backdrop`: i click "Avanti/Indietro" del tour passano da
     * overlay esterni e, senza questa guardia, il close automatico può spostare il focus.
     *
     * Manteniamo invece la chiusura esplicita (`itemClick` o close programmatico),
     * come già fatto nei tour della lista quotazioni.
     */
    const shouldIgnoreClose = (reason?: TourContextMenuCloseReason) => {
        // Regola centralizzata nel runtime tour, per tenerla coerente con altri pannelli.
        return shouldIgnoreTourFiltersClose({
            isTourOpen: isOpen,
            isProductsFiltersPanelStep,
            reason,
        });
    };

    /**
     * Orchestrazione step->UI del dettaglio quotazione:
     * tutta la regia vive nel hook runtime dentro `tour/`.
     *
     * In questo file lasciamo solo wiring dei parametri pagina,
     * così riduciamo rumore, duplicazioni e dipendenze instabili.
     */
    useQuotazioniDetailsTourRuntime({
        isTourOpen: isOpen,
        tourIndex,
        activeStepSelector,
        role: (userState?.details?.ruolo as Role) ?? "Tester",
        setOpenFilters,
        setOpenSearch,
        setOpenCustomersDetails,
        setDetailsScope: handleScopeChange,
        openTextRequestDialog: openCreateTextRequestDialog,
        closeTextRequestDialog,
        setOpenProductQtsSettings,
        getFirstCartProductForTour,
        setTourProductPanelLock,
        setTourProductSheetCloseDisabled,
        setTourProductSheetMode,
        setTourProductSecondaryPanelMode,
        setTourProductSubstitutionPanelMode,
        setTourSubstitutionCloseDisabled,
        runTourSubstitutionSeedSearch,
        runTourCadAsPanelSeedSearch,
        runTourSubstitutionResetSelection,
        setTourSubstitutionSearchPanelLock,
        setTourSubstitutionProposalsBoxLock,
        setTourSubstitutionProposalPanelLock,
        openTourClosureWizard,
        closeTourClosureWizard,
        restoreTourMockBeforeOpenStep,
        runTourPrepareCommercialCounterproposal: prepareTourMockCommercialCounterproposal,
        restoreTourMockBeforeCommercialCounterproposalStep,
        snapshotTourMockBeforeCommercialAcceptanceStep,
        restoreTourMockBeforeCommercialAcceptanceStep,
        runTourMarkCadQuotationReadyToCloseStep: markTourMockQuotationReadyToCloseStep,
        runTourPrepareBuyerReadyToCloseStep: prepareTourMockBuyerReadyToCloseStep,
        runTourCompleteBuyerClosureCounterStep: completeTourMockBuyerClosureCounterStep,
        // Backward step "Aggiungi prodotto": riporta il carrello fake a vuoto.
        runTourResetCartForAddProductStep: resetTourMockCartForAddProductStep,
        runTourSnapshotBuyerBeforeSubmitStep: snapshotTourMockBuyerBeforeSubmitStep,
        runTourRestoreBuyerBeforeSubmitStep: restoreTourMockBuyerBeforeSubmitStep,
    });
    //

    // dati
    const [expandedId, setExpandedId] = useState<string | null>(null); // NEW
    const [productDetailsTargetId, setProductDetailsTargetId] = useState<string | null>(null); // NEW
    // stato upload da file
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const productsQueryRef = useRef<string>("");
    const isBozza = qts?.stato === "BOZZA";
    const isDone = qts && DONE_QUOTATION_STATES.has(qts.stato);

    // Permessi validità: BOZZA e PROROGA sono due operazioni distinte.
    // La capability manager buyer è già il contratto canonico usato dal pannello Quotazioni.
    const isBuyerManager = isAuthzReady && hasCap(CAPS.QUOTAZIONI_MANAGER_BUYER);
    const isAgentManager = isAuthzReady && hasCap(CAPS.QUOTAZIONI_MANAGER_AGENT);
    const validityEnd = qts?.finestraValidita?.fine ? new Date(qts.finestraValidita.fine) : null;
    const hasValidValidityEnd = Boolean(validityEnd && Number.isFinite(validityEnd.getTime()));
    const isValidityExpired = Boolean(hasValidValidityEnd && validityEnd!.getTime() < Date.now());
    const canEditDraftValidity = Boolean(qts?.stato === "BOZZA" && (isRequester || CheckAdminDev));
    const canExtendValidity = Boolean(
        qts &&
        qts.stato === "APERTA" &&
        isValidityExpired &&
        !areAllProductsDone &&
        (CheckAdminDev || isBuyerManager || isAgentManager || isRequester)
    );

    const revisionMeta = (qts as any)?.revision ?? null;
    const canReopenQuotation = Boolean(
        qts?.stato === "KO" &&
        qts?.tipologia !== "MEPA" &&
        !revisionMeta?.nextRevisionId &&
        (CheckAdminDev || isAgentManager || isRequester)
    );

    const currentBuyerCode = String(userState?.details?.codici?.buyer ?? "").trim();
    const canReadAllPreviousConditions = Boolean(CheckAdminDev || isBuyerManager);
    const canReadPreviousConditions = Boolean(
        revisionMeta?.previousQuotationId && (CheckAdminDev || isBuyerManager || isBuyer)
    );

    // Il BE conserva le condizioni storiche dentro source_meta.revision.
    // Un Buyer normale vede esclusivamente le righe del proprio codice; manager/admin/dev
    // possono consultare il quadro completo. Il commerciale non riceve questa superficie.
    const visiblePreviousConditionRows = useMemo(() => {
        if (!canReadPreviousConditions) return [];
        return (cart ?? []).filter((row: any) => {
            if (!getRevisionPreviousCondition(row)) return false;
            if (canReadAllPreviousConditions) return true;

            // Il Buyer sostituto può recuperare le condizioni precedenti delle
            // righe che il backend gli ha esplicitamente delegato. L'ownership
            // resta comunque al buyer titolare (`codice_buyer` invariato).
            if (row?.buyerWorkContext?.canOperate === true) return true;

            return Boolean(currentBuyerCode && String(row?.codice_buyer ?? "") === currentBuyerCode);
        });
    }, [cart, canReadAllPreviousConditions, canReadPreviousConditions, currentBuyerCode]);

    /**
     * Compatibility adapter per il pannello prodotto legacy.
     *
     * `ProductsDetails` abilita storicamente le azioni Buyer confrontando
     * `product.codice_buyer` con `userState.details.codici.buyer`.
     * Per una riga delegata non alteriamo né il prodotto né il contesto utente
     * globale: passiamo soltanto al pannello una view locale in cui il codice
     * buyer operativo coincide con il titolare della riga, ma esclusivamente
     * quando il backend ha restituito `buyerWorkContext.canOperate=true`.
     *
     * L'autorizzazione definitiva resta comunque server-side.
     */
    const productPanelUserState = useMemo(() => {
        const buyerContext = (openProductQtsSettings as any)?.buyerWorkContext;
        if (
            !userState ||
            userState?.details?.ruolo !== CheckRole(2) ||
            buyerContext?.mode !== "DELEGATED" ||
            buyerContext?.canOperate !== true
        ) {
            return userState;
        }

        const assignedBuyerCode = String(
            buyerContext?.assignedBuyerCode ?? openProductQtsSettings?.codice_buyer ?? ""
        ).trim();
        if (!assignedBuyerCode) return userState;

        return {
            ...userState,
            details: {
                ...userState.details,
                codici: {
                    ...(userState.details?.codici ?? {}),
                    buyer: assignedBuyerCode,
                },
            },
        };
    }, [openProductQtsSettings, userState]);

    const reopenConditionSummary = useMemo(() => {
        let total = 0;
        let expired = 0;
        for (const row of cart ?? []) {
            const condition = getCurrentRowHistoricalCondition(row as any);
            if (!condition) continue;
            total += 1;
            const expiry = condition?.scadenza ?? condition?.validita_offerta ?? null;
            if (expiry && isPastDate(expiry)) expired += 1;
        }
        return { total, expired };
    }, [cart]);

    // Parametri di layout derivati dalla densità
    const cardH = density === "compact" ? 310 : 330;
    const minColW = density === "compact" ? 280 : 320;
    // Il buyer può restare vuoto soltanto nelle quotazioni nate da un handoff MEPA AI verificabile.
    const allowNullTextRequestBuyer = isMepaAiBridgeQuotation(qts);

    const handleCreateTextRequest = useCallback(
        async (payload: { descrizione: string; note?: string; codice_buyer: string | null }) => {
            await addTextToCart(payload);
            handleScopeChange("quotazioni");
            closeTextRequestDialog();
        },
        [addTextToCart, closeTextRequestDialog, handleScopeChange]
    );

    const handleEditTextRequest = useCallback(
        async (payload: { descrizione: string; note?: string; codice_buyer: string | null }) => {
            if (!editingTextRequest?._id) {
                throw new Error("Richiesta descrittiva non disponibile.");
            }

            await updateTextRequest(editingTextRequest._id, payload);
            closeTextRequestDialog();
        },
        [closeTextRequestDialog, editingTextRequest?._id, updateTextRequest]
    );

    /**
     * Elimina una richiesta descrittiva dal carrello.
     * Se la richiesta è attualmente aperta nelle impostazioni del prodotto o nel dialogo di modifica,
     * chiude automaticamente tali interfacce.
     */
    const handleDeleteTextRequest = useCallback(async () => {
        if (!textRequestToDelete?._id) return;

        setDeletingTextRequest(true);
        try {
            await removeTextRequest(textRequestToDelete._id);
            if (openProductQtsSettings?._id === textRequestToDelete._id) {
                setOpenProductQtsSettings(null);
            }
            if (
                textRequestDialogState.mode === "edit" &&
                textRequestDialogState.rowId === textRequestToDelete._id
            ) {
                closeTextRequestDialog();
            }
            setTextRequestToDelete(null);
            handleScopeChange("quotazioni");
        } finally {
            setDeletingTextRequest(false);
        }
    }, [
        closeTextRequestDialog,
        handleScopeChange,
        openProductQtsSettings,
        removeTextRequest,
        setOpenProductQtsSettings,
        textRequestDialogState,
        textRequestToDelete,
    ]);

    useEffect(() => {
        if (
            textRequestToDelete &&
            !cart.some((item) => item.kind === "TEXT_REQUEST" && item._id === textRequestToDelete._id)
        ) {
            setTextRequestToDelete(null);
        }
    }, [cart, textRequestToDelete]);

    const syncQuotationFilteredItems = useCallback(
        (nextAppliedFilters: FiltersType | null, sourceCart = cart) => {
            setAppliedQuotationFilters(nextAppliedFilters);
            setSearchCartItems(
                nextAppliedFilters ? filterQuotationCartItems(sourceCart, nextAppliedFilters) : []
            );
        },
        [cart, setSearchCartItems]
    );

    const updateFiltersState = useCallback(
        (nextFilters: FiltersType) => {
            setFilters(nextFilters);

            if (appliedQuotationFilters) {
                syncQuotationFilteredItems(buildAppliedQuotationFilters(nextFilters));
            }
        },
        [appliedQuotationFilters, setFilters, syncQuotationFilteredItems]
    );

    const applyQuotationFilters = useCallback(() => {
        syncQuotationFilteredItems(buildAppliedQuotationFilters(filters));
    }, [filters, syncQuotationFilteredItems]);

    const resetDetailsFilters = useCallback(() => {
        setFilters({ ...EMPTY_DETAILS_FILTERS });
        syncQuotationFilteredItems(null);
    }, [setFilters, syncQuotationFilteredItems]);

    useEffect(() => {
        if (!appliedQuotationFilters) {
            setSearchCartItems([]);
            return;
        }

        setSearchCartItems(filterQuotationCartItems(cart, appliedQuotationFilters));
    }, [appliedQuotationFilters, cart, scope, setSearchCartItems]);

    // chips per i filtri attivi
    // derivati dai filtri controllati
    // usati sia in TopBar che in DocumentsSearch
    const chips: FilterChip[] = [
        ...(filters.marca
            ? [
                {
                    key: "marca",
                    value: `Marca: ${filters.marca.Marca}`,
                    onRemove: () => updateFiltersState({ ...filters, marca: null }),
                },
            ]
            : []),
        ...(filters.linea
            ? [
                {
                    key: "linea",
                    value: `Linea: ${filters.linea.Linea}`,
                    onRemove: () => updateFiltersState({ ...filters, linea: null }),
                },
            ]
            : []),
        ...(filters.gruppo
            ? [
                {
                    key: "gruppo",
                    value: `Gruppo: ${filters.gruppo.Gruppo}`,
                    onRemove: () => updateFiltersState({ ...filters, gruppo: null }),
                },
            ]
            : []),
        ...(filters.famiglia
            ? [
                {
                    key: "famiglia",
                    value: `Famiglia: ${filters.famiglia.famiglia}`,
                    onRemove: () => updateFiltersState({ ...filters, famiglia: null }),
                },
            ]
            : []),
        ...(filters.raggruppamento
            ? [
                {
                    key: "raggruppamento",
                    value: `Raggruppamento: ${filters.raggruppamento}`,
                    onRemove: () => updateFiltersState({ ...filters, raggruppamento: null }),
                },
            ]
            : []),
    ];

    const searchPanelMode = openSearch && typeof openSearch === "object" ? openSearch.from : null;
    const isTargetedSearchMode = searchPanelMode === "prodotti" || searchPanelMode === "quotazioni";
    const hasAppliedQuotationFilters = Boolean(appliedQuotationFilters);
    const quotationListItems = hasAppliedQuotationFilters ? searchCartItems : cart;

    const cartProductIds = useMemo(() => {
        const ids = new Set<string>();
        (cart ?? []).forEach((item) => {
            if ((item.kind ?? "PRODUCT") === "PRODUCT") {
                ids.add((item as CartProductDTO).product_id);
            }
        });
        return ids;
    }, [cart]);

    const searchPanelItems = useMemo(() => {
        return searchItems.map((d: ProductDoc) => {
            const icon = d?.anteprima ? <img src={d.anteprima} /> : <img src={placeholder} />;
            const isInCart = loading.cart ? Boolean(d.inCart) : cartProductIds.has(d._id);

            return {
                id: d._id,
                title: d.descrizione
                    ? d.descrizione?.slice(0, 30) + (d.descrizione && d.descrizione.length > 30 ? "..." : "")
                    : "Prodotto senza descrizione",
                subtitle: [d.codiceProduttore, d.codiceEAN, d.descrizione].filter((e) => e).join(" | "),
                iconLeft: icon,
                payload: d,
                metaRight: isTargetedSearchMode ? (
                    <FDIconButton
                        variant={isBozza && isInCart ? "success" : "general"}
                        rounded="md"
                        size="small"
                        asMotion={false}
                        className="border border-neutral-200 dark:border-neutral-700"
                        dataTooltipId="general-quotations-tooltip"
                        dataTooltipContent={
                            isBozza
                                ? isInCart
                                    ? "Rimuovi dal carrello"
                                    : "Aggiungi alla quotazione"
                                : "Visualizza il prodotto nel carrello"
                        }
                        icon={isBozza ? <BsCartPlusIcon size={15} /> : <IoEyeOutlineIcon size={15} />}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isBozza) {
                                if (isInCart) {
                                    removeFromCart(d._id);
                                    return;
                                }
                                addToCart(d);
                            } else {
                                handleSelectFromSearch({ payload: d } as SearchItem<any>); // riusa la logica di selezione per visualizzare il prodotto nel carrello
                            }
                        }}
                    />
                ) : null,
                actions:
                    searchPanelMode === "propose_qts_products"
                        ? [
                            {
                                label: "Seleziona Prodotto per la sostituzione",
                                icon: <MdDoneIcon size={18} />,
                                onAction: () => { },
                            },
                        ]
                        : [],
            };
        }) as any[];
    }, [
        searchItems,
        isBozza,
        cartProductIds,
        isTargetedSearchMode,
        searchPanelMode,
        removeFromCart,
        addToCart,
        loading.cart,
        handleSelectFromSearch,
    ]);

    // Cast non-breaking (qts resta quello che arriva dal BE, noi lo “vediamo” esteso lato FE)
    const qtsExt = qts as unknown as QuotazioneDTOExtended;

    const gate = useQuotationClosureGate(qtsExt, areAllProductsDone);

    /**
     * Payload mock della scheda cliente durante il tour.
     *
     * Nota:
     * - fuori dal tour torna `null` -> CustomersPanel continua a usare API reali;
     * - nel tour viene usato solo per i ruoli CAD (Commerciale/Admin/Dev),
     *   così i pannelli guidati restano stabili;
     * - per Buyer resta `null`, in coerenza con i permessi reali.
     */
    const customerPanelTourMockPayload = useMemo(() => {
        /**
         * Tour quotazioni:
         * - mock attivo SOLO quando il tour è aperto;
         * - CAD (Commerciale/Admin/Dev): usiamo payload mock per mostrare i pannelli guidati;
         * - Buyer: niente mock, così la scheda resta coerente con i permessi reali
         *   e non mostra i pannelli interni del tour.
         */
        if (!isOpen) return null;
        if (!isCad) return null;
        return getTourCustomerPanelMockPayload(quotationId);
    }, [quotationId, isCad, isOpen]);

    //Se il commerciale proprietario non ha ancora assegnato un cliente valido al posto di quello placeholder, non potrà aprire la chiusura della quotazione.
    //cosa che potrà fare se inserirà un cliente reale.
    const handleOpenClosure = () => {
        if (customer?.isPlaceholder) {
            enqueueSnackbar(
                "Impossibile avviare la chiusura: sostituisci prima il cliente placeholder con un cliente reale.",
                { type: "error" }
            );
            return;
        }

        setOpenClosure(true);
    };

    // ——————————————————————————————————————————————————————————
    // HANDLERS
    // ——————————————————————————————————————————————————————————
    // toggle helper
    const toggleExpanded = (id: string) => setExpandedId((prev) => (prev === id ? null : id));

    const handleViewProductDetailsFromProposal = (productId: string, cartItem: CartProductDTO) => {
        //apri il pannello “Quotazione prodotto” per quell’articolo
        handleOpenQtsSettings(cartItem);

        // chiedi al pannello 3 di aprirsi su quel productId
        setProductDetailsTargetId(productId);
    };

    /**
     * Orchestrazione della riapertura dal dettaglio: abort della richiesta precedente, chiamata canonica e redirect.
     * Non modifica localmente il KO perché la nuova pratica è un documento distinto restituito da Orders.
     */
    const handleReopenQuotation = useCallback(
        async (payload: { reason: string; fine: string }) => {
            if (!qts?._id || reopeningQuotation) return;

            try {
                reopenQuotationAbortRef.current?.abort();
            } catch { }
            const controller = new AbortController();
            reopenQuotationAbortRef.current = controller;
            setReopeningQuotation(true);

            try {
                const response = await ReopenQuotationAPI({
                    quotationId: qts._id,
                    payload,
                    abortController: controller,
                });

                const newQuotationId = String(response?.quotation?._id ?? "").trim();
                if (!newQuotationId)
                    throw new Error("La nuova revisione è stata creata senza un identificativo valido.");

                setOpenReopenQuotation(false);
                enqueueSnackbar(
                    `Nuova revisione Q-${String(response?.quotation?.prog_num ?? "").padStart(4, "0")} creata correttamente.`,
                    { type: "success" }
                );
                navigate(buildQuotationDetailsPath(newQuotationId));
            } catch (error: any) {
                if (error?.name === "AbortError") return;
                const message =
                    typeof error?.message === "string"
                        ? error.message
                        : (error?.message?.msg ?? "Errore durante la riapertura della quotazione.");
                enqueueSnackbar(message, { type: "error" });
            } finally {
                if (reopenQuotationAbortRef.current === controller) reopenQuotationAbortRef.current = null;
                setReopeningQuotation(false);
            }
        },
        [buildQuotationDetailsPath, navigate, qts?._id, reopeningQuotation]
    );

    /**
     * Prefilla il normale form Buyer con la condizione economica della revisione precedente.
     *
     * Nessun prezzo viene confermato automaticamente: il risultato resta un draft locale finché il Buyer non usa
     * il normale submit. Validità/scadenze passate vengono scartate dal prefill per impedire di riattivare condizioni
     * economiche scadute soltanto perché provenienti da una revisione storica.
     */
    const handleReusePreviousConditions = useCallback(
        (row: any) => {
            const condition = getRevisionPreviousCondition(row);
            const previousQuote = condition?.quotazione ?? null;
            const price = Number(previousQuote?.prezzo_finale);
            if (!previousQuote || !Number.isFinite(price) || price <= 0) {
                enqueueSnackbar("Questa riga non contiene una condizione economica riutilizzabile.", {
                    type: "warning",
                });
                return;
            }

            const keepIfFuture = (value: unknown): string | undefined => {
                if (!value) return undefined;
                const date = new Date(value as any);
                return Number.isFinite(date.getTime()) && date.getTime() > Date.now()
                    ? date.toISOString()
                    : undefined;
            };

            const patchedRow = {
                ...row,
                quotazione: {
                    ...row.quotazione,
                    prezzo_base: previousQuote.prezzo_base,
                    sconto_percentuale: previousQuote.sconto_percentuale,
                    prezzo_finale: price,
                    validita_offerta: keepIfFuture(previousQuote.validita_offerta),
                    scadenza: keepIfFuture(previousQuote.scadenza),
                },
            };

            handleOpenQtsSettings(patchedRow);
            setOpenPreviousRevisionConditions(false);
            enqueueSnackbar(
                isPastDate(getConditionExpiry(condition))
                    ? "Prezzo precedente precompilato. La vecchia validità è scaduta: indica una nuova scadenza prima di confermare."
                    : "Condizioni precedenti precompilate. Verificale e confermale tramite il normale workflow buyer.",
                { type: "info" }
            );
        },
        [handleOpenQtsSettings]
    );

    /** refresh combinato */
    const refreshAll = () => {
        setErrorMsg(null);
        setQts(null);
        try {
            abortQtsRef.current?.abort();
        } catch { }
        try {
            abortCartRef.current?.abort();
        } catch { }
        fetchDetails({});
    };

    /** elimina quotazione (conferma) */
    const onDeleteQuotation = () => {
        if (!qts?._id) return;
        const ok = window.confirm("Confermi l’eliminazione della quotazione?");
        if (!ok) return;

        setErrorMsg(null);
        try {
            abortDeleteRef.current?.abort();
        } catch { }
        abortDeleteRef.current = new AbortController();

        deleteQuotationData({
            abortController: abortDeleteRef.current,
            user: userState,
            quotationId: qts._id,
            currentStato: qts.stato,
            HandleComplete: () => {
                // dopo delete ritorno alla lista
                navigate("/commerciale/quotazioni");
            },
            HandleError: (msg) => setErrorMsg(String(msg || "Errore durante l’eliminazione.")),
        }).catch(() => { });
    };

    const onClickImport = () => {
        if (!uploadingFromFile && !cartImportPreview) setImportFileGuideOpen(true);
    };

    const onChooseImportFile = () => {
        if (uploadingFromFile || cartImportPreview) return;
        setImportFileGuideOpen(false);
        fileInputRef.current?.click();
    };

    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            handleImportCartFromFile(file);
            e.target.value = ""; // reset per poter ricaricare lo stesso file
        }
    };

    // ——————————————————————————————————————————————————————————
    // EFFECTS
    // ——————————————————————————————————————————————————————————
    useEffect(() => {
        if (quotationId) refreshAll();
        productsQueryRef.current = "";

        return () => {
            try {
                abortQtsRef.current?.abort();
            } catch { }
            try {
                abortCartRef.current?.abort();
            } catch { }
            try {
                abortDeleteRef.current?.abort();
            } catch { }
            try {
                reopenQuotationAbortRef.current?.abort();
            } catch { }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quotationId, userState?.token, visibilityMode]);

    useEffect(() => {
        // quando la quotazione non è più in BOZZA, la tab prodotti/descrizione non deve restare attiva
        if (!qts?.stato) return;

        const isDraft = qts.stato === "BOZZA";
        const isInvalidScope = scope === "prodotti";

        if (!isDraft && isInvalidScope) {
            handleScopeChange("quotazioni");
            // opzionale: chiudi pannelli aperti legati alla tab prodotti
            setOpenSearch(false);
            setOpenFilters(false);
        }
        if (!isDraft) {
            closeTextRequestDialog();
        }
    }, [closeTextRequestDialog, qts?.stato, scope, handleScopeChange, setOpenSearch, setOpenFilters]);

    useEffect(() => {
        if (textRequestDialogState.mode === "edit" && !editingTextRequest) {
            closeTextRequestDialog();
        }
    }, [closeTextRequestDialog, editingTextRequest, textRequestDialogState.mode]);

    // ——————————————————————————————————————————————————————————
    // RENDER DELLA PAGINA
    // ——————————————————————————————————————————————————————————
    // Le numerose condizioni JSX appartengono a un code path separato da quello
    // degli Hook. Evita il conteggio combinatorio dei percorsi di ESLint
    // (react-hooks/rules-of-hooks) in questa pagina molto estesa.
    // Non e' un componente React: viene invocato nello stesso render, senza
    // introdurre mount/unmount aggiuntivi ne' cambiare ordine o stato degli Hook.
    const renderQuotationDetailsPage = () => (
        <DashboardLayout>
            <div data-tour="quotazioni-details-page">
                {lockInteractions && (
                    <div
                        className="relative"
                        aria-hidden="true"
                        style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "auto" }}
                        onClickCapture={(e) => e.stopPropagation()}
                    />
                )}
                <HeaderBar
                    onDeleteQuotation={onDeleteQuotation}
                    refreshAll={refreshAll}
                    qts={qts}
                    loading={(loading.general_data || loading.cart) as boolean}
                    canExportSupplierRequest={canExportSupplierRequest}
                    exportingSupplierRequest={Boolean(loading.export_supplier_request)}
                    onExportSupplierRequest={handleExportSupplierRequest}
                />
                {visibilityMode === "SUPERVISION" && (
                    <div
                        role="status"
                        className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100"
                    >
                        <span className="font-semibold">Supervisione Commerciali.</span> Questo dettaglio è
                        stato aperto nel perimetro manageriale esplicito.
                    </div>
                )}
            </div>
            {qts && qts.stato === "VALIDAZIONE" && (
                <QuotazioneLock
                    className="mt-2"
                    quoteType={qts?.tipologia}
                    status={qts?.stato}
                    onApproveUnlock={HandleQuotationState}
                    onRejectUnlock={(reason) =>
                        HandleQuotationState({ isRefused: true, closed_reason: reason })
                    }
                />
            )}
            {errorMsg && <RenderError error={String(errorMsg)} />}

            <RevisionContextBanner
                quotation={qts}
                canReopen={canReopenQuotation}
                onReopen={() => setOpenReopenQuotation(true)}
                canViewPreviousConditions={canReadPreviousConditions}
                previousConditionsCount={visiblePreviousConditionRows.length}
                onOpenPreviousConditions={() => setOpenPreviousRevisionConditions(true)}
                onNavigateQuotation={(id) => navigate(buildQuotationDetailsPath(id))}
            />

            {/* Banner di validità della quotazione + messaggio */}
            {!isBozza && !isDone && (
                <ValidityBanner
                    qts={qts}
                    isRequester={isRequester}
                    isBuyer={isBuyer}
                    allProductsDone={areAllProductsDone}
                    onOpenClosure={handleOpenClosure}
                    canExtendValidity={canExtendValidity}
                    onExtendValidity={() => setOpenValidityExtension(true)}
                />
            )}

            {!isBozza && gate.locked && !isDone && (
                <RenderError
                    error={
                        canExtendValidity && gate.lockReason === "VALIDITY_EXPIRED"
                            ? "Quotazione bloccata per scadenza. Puoi prorogare la validità generale oppure il richiedente può procedere alla chiusura."
                            : `Quotazione bloccata: ${qts?.tipologia === "MEPA" && gate.lockReason === "VALIDITY_EXPIRED" ? " gara MEPA scaduta e " : ""} in attesa di chiusura da parte del richiedente.`
                    }
                />
            )}

            {/* Allert sulla data di validita (fine) errata se si è in bozze */}
            {isBozza &&
                qts.finestraValidita?.fine &&
                new Date(qts.finestraValidita.fine) < new Date() &&
                !isDone && (
                    <RenderError error="La data di validità della quotazione è scaduta, procedi a cambiarla all'interno della card 'Dettagli Quotazione' prima di aprire la quotazione." />
                )}

            {/* LAYOUT: 3 colonne (1-2-9) con header bar sopra e tabella prodotti a destra */}
            {qts && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-4">
                    {/* titolo + azioni principali + cards */}
                    {
                        <FDBox
                            variant="ghost"
                            className="col-span-12 lg:col-span-3 flex flex-col gap-4 max-h-[80vh] overflow-y-auto pr-2"
                        >
                            <div data-tour="quotazioni-details-card" className="relative">
                                {lockInteractions && (
                                    <div
                                        aria-hidden="true"
                                        style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "auto" }}
                                        onClickCapture={(e) => e.stopPropagation()}
                                    />
                                )}
                                <QuotationDetailsCard
                                    quotation={qts}
                                    isAdmin={CheckAdminDev}
                                    totalAmount={qts?.valore}
                                    onUpdateValidityWindow={handleUpdateValidityWindow}
                                    canEditDraftValidity={canEditDraftValidity}
                                    canEditGeneralNote={Boolean(
                                        qts?.stato === "BOZZA" && (isRequester || CheckAdminDev)
                                    )}
                                    onUpdateGeneralNote={handleUpdateGeneralNote}
                                    prog_num={(qts as any)?.prog_num}
                                    setOpenOkLinksPanel={setOpenOkLinksPanel}
                                    fetchQuotationOkLinks={fetchQuotationOkLinks}
                                    loading={loading}
                                    setLoading={setLoading}
                                    isAgent={(userState && userState?.details?.ruolo == CheckRole(3)) ?? false}
                                />
                            </div>
                            <div data-tour="quotazioni-cart-card">
                                {isBozza && (
                                    <CartPanel
                                        qts={qts}
                                        cart={cart}
                                        clearCart={clearCart}
                                        loadingCart={loading.adding_to_cart as Map<string, boolean>}
                                        updateCartItemQuantity={updateCartItemQuantity}
                                        removeFromCart={removeFromCart}
                                        openQuotation={HandleQuotationState}
                                    />
                                )}
                            </div>
                            <div data-tour="quotazioni-progress">
                                <QuoteProgressCard value={getProgressPercentage()} />
                            </div>
                            <div data-tour="quotazioni-customer" className="relative">
                                {lockInteractions && (
                                    <div
                                        aria-hidden="true"
                                        style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "auto" }}
                                        onClickCapture={(e) => e.stopPropagation()}
                                    />
                                )}
                                <CustomersCard
                                    customer={customer}
                                    setOpenCustomersDetails={setOpenCustomersDetails}
                                    // Abilitiamo il bottone solo nel caso utile lato UX:
                                    // richiedente proprietario + BID_PASSIVO + cliente ancora placeholder.
                                    // Se il cliente è già reale, il bottone sparisce (sostituzione one-shot lato UI).
                                    // La protezione definitiva resta comunque lato BE.
                                    canReplacePlaceholderCustomer={Boolean(
                                        isRequester && qts?.tipologia === "BID_PASSIVO" && customer?.isPlaceholder
                                    )}
                                    onReplacePlaceholderCustomer={handleReplacePlaceholderCustomer}
                                />
                            </div>
                        </FDBox>
                    }

                    {/* LISTA PRODOTTI */}
                    <FDBox variant="ghost" className="col-span-12 lg:col-span-9 flex flex-col gap-4">
                        <CartImportFileGuideDialog
                            open={importFileGuideOpen}
                            onClose={() => setImportFileGuideOpen(false)}
                            onChooseFile={onChooseImportFile}
                        />
                        <CartImportPreviewDialog
                            preview={cartImportPreview?.result ?? null}
                            fileName={cartImportPreview?.file.name}
                            loading={uploadingFromFile}
                            onCancel={cancelCartImportPreview}
                            onConfirm={confirmCartImportPreview}
                            onDownloadRejected={downloadCartImportRejectReport}
                        />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            className="hidden"
                            onChange={onFileChange}
                        />
                        <InternalBar
                            menuRef={contextMenuRef}
                            chips={chips}
                            setOpenSearch={setOpenSearch}
                            setOpenFilters={setOpenFilters}
                            scope={scope}
                            handleScopeChange={handleScopeChange}
                            isBozza={isBozza}
                            onImportFromFile={onClickImport}
                            uploadingFromFile={uploadingFromFile}
                            onOpenTextRequestDialog={openCreateTextRequestDialog}
                        />

                        <FDSkeletonSwitch
                            loading={loading.cart as boolean}
                            skeleton={
                                <FDSkeletonLayout layout={FDSkeletonPresets.cardList(3, { rowHeight: 200 })} />
                            }
                            className="flex flex-col gap-2"
                        >
                            <div className=" min-h-full h-[80vh]">
                                {(scope === "prodotti" ? raw.length > 0 : quotationListItems.length > 0) ? (
                                    <DocumentsVirtualView
                                        items={scope === "prodotti" ? raw : Array.from(quotationListItems)}
                                        view={scope === "prodotti" ? view : "list"}
                                        // tuning layout
                                        cardHeight={cardH}
                                        minColWidth={minColW}
                                        loading={loading.table_of_products as boolean}
                                        gapX={16}
                                        gapY={16}
                                        overscan={6}
                                        // renderers
                                        renderCard={(it) =>
                                            scope === "prodotti" &&
                                            isBozza && (
                                                <ProductCard
                                                    item={it}
                                                    addToCart={addToCart}
                                                    loadingAddingToCart={(loading.adding_to_cart as Map<string, boolean>).has(
                                                        it._id
                                                    )}
                                                />
                                            )
                                        }
                                        renderRow={(it) =>
                                            it.kind === "TEXT_REQUEST" ? (
                                                <TextRequestCard
                                                    item={it as TextRequestCartDTO}
                                                    isQBozza={isBozza}
                                                    isBuyer={CheckAdminDev}
                                                    menuRef={contextMenuRef}
                                                    handleOpenQtsSettings={handleOpenQtsSettings}
                                                />
                                            ) : (
                                                <QuotationCard
                                                    item={it as CartProductDTO}
                                                    isQBozza={isBozza}
                                                    isBIDPassivo={qts?.tipologia === "BID_PASSIVO"}
                                                    menuRef={contextMenuRef}
                                                    handleOpenQtsSettings={handleOpenQtsSettings}
                                                    expanded={expandedId === it._id}
                                                    onToggle={() => toggleExpanded(it._id)}
                                                    onViewProductDetails={handleViewProductDetailsFromProposal}
                                                />
                                            )
                                        }
                                        scope={scope} // tab attivo - favorites, shared, deleted
                                        // infinite scroll
                                        onEndReached={() => runSearch(productsQueryRef.current, false, true)} // dal tuo hook
                                        endReachedDisabled={
                                            scope !== "prodotti" ||
                                            (loading.table_of_products as boolean) ||
                                            !inpagination?.hasMore ||
                                            inpagination?.loadingMore ||
                                            (loading.loadingMore as boolean)
                                        }
                                        loadingMore={loading.loadingMore as boolean}
                                        highlightedItemId={highlightedItemId}
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                                        <img
                                            src={cartEmpty}
                                            alt="Carrello vuoto"
                                            className="max-h-86 object-contain grayscale opacity-50 avoid-drag"
                                        />
                                        <p className="text-sm text-neutral-500">
                                            Nessun {scope === "prodotti" ? "prodotto" : "elemento in quotazione"} da
                                            mostrare.
                                        </p>
                                        {scope !== "prodotti" && isBozza ? (
                                            <FDButton
                                                data-tour="quotazioni-cart-add"
                                                variant="outline"
                                                size="small"
                                                color="warning"
                                                onClick={() => handleScopeChange("prodotti")}
                                            >
                                                Aggiungi Prodotti alla Quotazione
                                            </FDButton>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                        </FDSkeletonSwitch>
                    </FDBox>
                </div>
            )}

            <TextRequestForm
                open={textRequestDialogState.mode !== "closed"}
                mode={textRequestDialogState.mode === "edit" ? "edit" : "create"}
                initialDescription={editingTextRequest?.textRequest?.descrizione ?? ""}
                initialNote={editingTextRequest?.textRequest?.note ?? ""}
                initialBuyerCode={editingTextRequest?.codice_buyer ?? undefined}
                buyersOptions={buyerOptions}
                allowNullBuyer={allowNullTextRequestBuyer}
                onClose={closeTextRequestDialog}
                onSubmit={
                    textRequestDialogState.mode === "edit" ? handleEditTextRequest : handleCreateTextRequest
                }
            />

            <FDDialog
                open={Boolean(textRequestToDelete)}
                onClose={closeDeleteTextRequestDialog}
                title="Elimina richiesta descrittiva"
                confirmText="Elimina"
                color="error"
                onConfirm={handleDeleteTextRequest}
                loading={deletingTextRequest}
            >
                <p className="text-sm text-neutral-700 dark:text-neutral-200">
                    Confermi l&apos;eliminazione della richiesta descrittiva selezionata? L&apos;operazione
                    rimuovera anche le controproposte collegate.
                </p>
            </FDDialog>

            <FDSearchPanel
                open={!!openSearch}
                onClose={() => setOpenSearch(false)}
                query={searchQuery}
                onQueryChange={(e: string) => searchDebounced(e, true)}
                loading={loading.search as boolean}
                items={searchPanelItems}
                onSelect={(it: any) => {
                    const d = it.payload as ProductDoc;
                    const isInCart = loading.cart ? Boolean(d.inCart) : cartProductIds.has(d._id);

                    if (isBozza) {
                        if (isInCart) {
                            removeFromCart(d._id);
                            return;
                        }
                        addToCart(d);
                    } else {
                        handleSelectFromSearch({ payload: d } as SearchItem<any>); // riusa la logica di selezione per visualizzare il prodotto nel carrello
                    }
                }}
                placeholder="Cerca prodotti nel catalogo (stato carrello incluso)…"
                emptyLabel="Inizia a digitare per cercare…"
                emptyNoResultsLabel="Nessun risultato per questa ricerca."
                highlight
                recentSearch={{ enabled: true, cookieName: "cart_search_recent", limit: 10 }}
                appliedFilters={chips}
                customRecent={recentSearch}
                setCustomRecent={setRecentSearch}
            />

            <BuyerDelegationNotice row={openProductQtsSettings} userState={userState} />

            <ProductsDetails
                open={!!openProductQtsSettings}
                onClose={() => setOpenProductQtsSettings(null)}
                product={openProductQtsSettings as CartProductDTO | TextRequestCartDTO}
                qtsState={qts?.stato ?? null}
                isBuyer={(userState && userState?.details?.ruolo == CheckRole(2)) ?? false}
                isAgent={(userState && userState?.details?.ruolo == CheckRole(3)) ?? false}
                CheckAdminDev={CheckAdminDev}
                /* Stato dell'utente */
                userState={productPanelUserState}
                onOpenSubstitutionSearch={() => {
                    searchDebounced("");
                }}
                searchQuery={searchQuery}
                searchDebounced={searchDebounced}
                searchItems={searchItems}
                loading={loading}
                onSubmitPrice={() => handleReqQtsProductsChangeState("ATTESA_APPROVAZIONE")}
                onAccept={() => handleReqQtsProductsChangeState("VALUTAZIONE_COMPLETATA")}
                onRefuse={() => handleReqQtsProductsChangeState("VALUTAZIONE_RIFIUTATA")}
                onAcceptProposal={() => handleReqQtsProductsChangeState("CONTROPROPOSTA_ACCETTATA")}
                onRefuseProposal={() => handleReqQtsProductsChangeState("CONTROPROPOSTA_RIFIUTATA")}
                onRequestCounter={() => handleReqQtsProductsChangeState("CONTROPROPOSTA_RICHIESTA")}
                onSubmitProposal={() => handleReqQtsProductsChangeState("CONTROPROPOSTA_INVIATA")}
                selectSubstitutionProductForCurrent={selectSubstitutionProductForCurrent}
                toggleCommercialAlternativeForCurrent={toggleCommercialAlternativeForCurrent}
                createCounterProposalFromCommercialSuggestionForCurrent={
                    createCounterProposalFromCommercialSuggestionForCurrent
                }
                onPriceChange={handleProposeQtsProductsPrice}
                onDirectQuoteExpiryChange={handleDirectQuoteExpiryChange}
                sendProductNote={sendProductNote}
                // nuova gestione prezzo proposta
                onChangeProposalPrice={(e: React.ChangeEvent<HTMLInputElement>, _id: string) => {
                    if (!openProductQtsSettings) return;
                    const raw = e.target.value.trim();
                    const normalized = raw.replace(",", ".");
                    const value = normalized === "" ? undefined : Number(normalized);
                    updateSubstitutionDraft({
                        price: Number.isFinite(value) ? (value as number) : undefined,
                        _id,
                    });
                }}
                // nuova gestione quantità proposta: riutilizziamo updateCartItemQuantity
                onChangeProposalQuantity={(qty: number, _id: string) => {
                    if (!openProductQtsSettings) return;
                    updateSubstitutionDraft({ quantity: qty, _id });
                }}
                onChangeProposalExpiry={(value: string, _id: string) => {
                    if (!openProductQtsSettings) return;
                    updateSubstitutionDraft({
                        expiry: value ? new Date(value).toISOString() : null,
                        _id,
                    });
                }}
                // nota “draft” collegata alla quotazione aperta
                onChangeProposalNote={onChangeProposalNote}
                currentProposalNote={currentProposalNote}
                getFilteredEventsForCurrentProduct={getFilteredEventsForCurrentProduct}
                isDraftQuotation={isBozza}
                // Il pannello applica l'eccezione del buyer nullable soltanto al bridge MEPA AI verificato.
                isMepaAiBridgeQuotation={allowNullTextRequestBuyer}
                isPassiveBid={qts?.tipologia === "BID_PASSIVO"}
                buyerOptions={buyerOptions}
                categoryIndex={categoryIndex}
                assigningBuyer={assigningBuyer}
                onAssignBuyer={async (buyerCode) => {
                    const result = await handleAssignBuyer(buyerCode);
                    if (result?.shouldExitQuotation) {
                        navigate("/commerciale/quotazioni");
                    }
                }}
                onAssignCategories={(from: "prefisso" | "linea" | "gruppo", value) => {
                    handleAssignExtraProductsDetails(from, value);
                }}
                onEditTextRequest={openEditTextRequestDialog}
                onDeleteTextRequest={openDeleteTextRequestDialog}
                // Wiring segnalazione anomalia verso ProductDetailsReporting:
                // il componente figlio costruisce original+patch+note e il hook
                // persiste il tutto come evento prodotto su Mongo.
                onReportProductAnomaly={handleReportProductAnomaly}
                reportingAnomaly={reportingAnomaly}
                // nuovo wiring per il pannello 3
                autoOpenProductDetailsId={productDetailsTargetId}
                onAutoOpenProductDetailsHandled={() => setProductDetailsTargetId(null)}
                onSelectCounterProposal={setActiveCounterProposalForCurrent}
                /* Closure gate */
                locked={gate.locked}
                /** Stato UI blocco prodotto guidato dalle actions del tour. */
                tourProductPanelLock={tourProductPanelLock}
                tourProductSheetCloseDisabled={tourProductSheetCloseDisabled}
                tourProductSheetMode={tourProductSheetMode}
                tourProductSecondaryPanelMode={tourProductSecondaryPanelMode}
                tourProductSubstitutionPanelMode={tourProductSubstitutionPanelMode}
                tourSubstitutionCloseDisabled={tourSubstitutionCloseDisabled}
                tourSubstitutionSearchPanelLock={tourSubstitutionSearchPanelLock}
                tourSubstitutionProposalsBoxLock={tourSubstitutionProposalsBoxLock}
                tourSubstitutionProposalPanelLock={tourSubstitutionProposalPanelLock}
                tourSendNoteDisabled={shouldDisableTourSendNoteButton}
                tourCommercialAlternativesViewDisabled={shouldDisableCommercialAlternativesView}
            />

            <CustomersPanel
                cliente={customer?.CodiceCliente?.Focelda ?? ""}
                // Guard finale: se il cliente e placeholder BID_PASSIVO
                // non apriamo il pannello anagrafica (non esiste una scheda reale).
                openFor={Boolean(openCustomersDetails && !customer?.isPlaceholder)}
                // Durante il tour passiamo un payload mock per evitare fetch reali
                // che possono risultare "non autorizzati" in base al ruolo.
                tourMockPayload={customerPanelTourMockPayload}
                // Lock locale della scheda cliente guidato dal tour corrente.
                interactionLockConfig={quotazioniCustomerPanelInteractionLockConfig}
                onClose={() => setOpenCustomersDetails(false)}
            />

            {/* Proroga governata della validità generale. */}
            <ExtendValidityDialog
                open={openValidityExtension}
                currentEnd={qts?.finestraValidita?.fine}
                loading={Boolean(loading.change_validity_window)}
                onClose={() => setOpenValidityExtension(false)}
                onSubmit={handleUpdateValidityWindow}
            />

            <ReopenQuotationDialog
                open={openReopenQuotation}
                quotation={qts}
                rowsCount={(cart ?? []).length}
                previousConditionsCount={reopenConditionSummary.total}
                expiredPreviousConditionsCount={reopenConditionSummary.expired}
                loading={reopeningQuotation}
                onClose={() => {
                    if (!reopeningQuotation) setOpenReopenQuotation(false);
                }}
                onSubmit={handleReopenQuotation}
            />

            <PreviousRevisionConditionsDialog
                open={openPreviousRevisionConditions}
                rows={visiblePreviousConditionRows}
                sourceProgNum={revisionMeta?.previousQuotationProgNum ?? null}
                onClose={() => setOpenPreviousRevisionConditions(false)}
                onReuse={handleReusePreviousConditions}
            />

            {/* Wizard di chiusura quotazione */}
            <ClosureWizard
                open={openClosure} // si apre se è requester e la quotazione è pronta per essere chiusa (es. scaduta con tutti i prodotti valutati), oppure se il requester clicca sulla CTA di apertura
                onClose={() => setOpenClosure(false)}
                qts={qtsExt}
                isRequester={isRequester}
                productRows={productRows}
                onConfirm={async (draft: ClosureDraft) => {
                    if (draft && draft.finalOutcome && ["OK", "KO"].includes(draft.finalOutcome)) {
                        await HandleQuotationState({ nextState: draft.finalOutcome, closureDraft: draft });
                    }
                }}
            />

            <DuplicateQuotationModal
                open={duplicateModalOpen}
                onClose={closeDuplicateModal}
                candidates={duplicateCandidates}
                onOpenExisting={(id) => {
                    closeDuplicateModal();
                    navigate(buildQuotationDetailsPath(id));
                }}
                onContinue={continueOpenAfterDuplicate}
            />

            {/* Context Menu per i filtri */}
            <ContextMenu panelPresentation="adaptive"
                openFor={openFilters}
                pos={contextMenuRef}
                onClose={(_e?: any, reason?: TourContextMenuCloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    setOpenFilters(false);
                }}
                panel={
                    <Filters
                        categoryData={categoryData ?? []}
                        filterState={filters}
                        setFilterState={setFilters}
                        runSearch={(q: string, fromDebounced: boolean, fromScroll?: boolean) => {
                            productsQueryRef.current = q;
                            if (scope == "prodotti") {
                                return runSearch(q, fromDebounced, fromScroll);
                            } else if (scope == "quotazioni") {
                                return applyQuotationFilters();
                            }
                        }}
                        scope={scope}
                        resetFilters={resetDetailsFilters}
                    />
                }
            />

            <OkLinksSidePanel
                open={openOkLinksPanel}
                onClose={() => setOpenOkLinksPanel(false)}
                onRefresh={fetchQuotationOkLinks}
                loading={Boolean(loading.get_quotation_ok_links)}
                items={okLinks}
            />

            <Tooltip
                id="general-quotations-tooltip"
                place="bottom"
                className="max-w-[15vw] min-w-[150px] !text-xs text-center z-50 !rounded-md"
            />
        </DashboardLayout>
    );

    return renderQuotationDetailsPage();
}

export default QuotationDetails;