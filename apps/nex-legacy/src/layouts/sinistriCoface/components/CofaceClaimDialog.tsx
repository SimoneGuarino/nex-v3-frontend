import type { UserState } from "types/UserContext";
import { isCofaceSessionCurrent } from "../api/session";
import React, {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { AttachmentsForm } from "components/Upload";
import { enqueueSnackbar } from "components/MessageBox";
import { searchCofaceAgents, type CofaceAgentLookupRow } from "../api/agentLookup";
import type { CustomerQuickDetailsDTO } from "layouts/quotazioni/types/customers";
import { FiDownload, FiFolder, FiTrash2, FiX } from "react-icons/fi";
import type {
    CofaceClaimDetail,
    CofaceClaimFile,
    CofaceFormMode,
    CofaceFormValidationErrors,
    CofaceFormValues,
} from "../types";
import {
    buildFormValuesFromClaim,
    COFACE_ECONOMIC_FIELDS,
    formatDateTime,
    getCofaceYearOptions,
    hasCofaceFormValidationErrors,
    safeString,
    validateCofaceForm,
} from "../utils";
import {
    buildAgentLookupOptions,
    buildCustomerOptions,
    buildCustomerSelectOptions,
    getAgentNameByCode,
    getCustomerFromSelectValue,
    normalizeSelectStringValue,
    renderAgentSelectOption,
    renderCustomerSelectOption,
    resolveSelectedCustomer,
    type CofaceAgentSelectOption,
    type CofaceCustomerSelectOption,
} from "../selectHelpers";
import type { SinistriCofaceModPanelTab } from "../tour/useSinistriCofaceTourUi";
// tour system
import { useTour } from "tour/TourProvider";
import { SINISTRI_COFACE_TOUR_SELECTORS } from "../tour";


// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const FiDownloadIcon = FiDownload as React.FC<{ size?: number; className?: string }>;
const FiFolderIcon = FiFolder as React.FC<{ size?: number; className?: string }>;
const FiTrash2Icon = FiTrash2 as React.FC<{ size?: number; className?: string }>;
const FiXIcon = FiX as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type ClaimDialogTabKey = SinistriCofaceModPanelTab;

/**
 * Associazione tra chiave logica della tab e selector del tour.
 *
 * In pratica:
 * - il dialog continua a ragionare per chiavi semplici (`practice`, `economic`, `notes`);
 * - il tour lavora con selector DOM (`data-tour="..."`).
 *
 * Questa mappa fa da ponte tra i due mondi e ci evita if sparsi nel JSX.
 */
const CLAIM_DIALOG_TAB_TOUR_IDS: Record<ClaimDialogTabKey, string> = {
    practice: "mod-dati-pratica",
    economic: "tab-valori-economici",
    notes: "tab-note-e-allegati",
};

type CofaceClaimDialogProps = {
    scopeUser: UserState;
    open: boolean;
    mode: CofaceFormMode;
    claim: CofaceClaimDetail | null;
    loading: boolean;
    canManageAttachments: boolean;
    customerLookupOptions: CustomerQuickDetailsDTO[];
    customerLookupLoading: boolean;
    onCustomerLookupSearch: (value: string) => void;
    onClose: () => void;
    onSubmit: (values: CofaceFormValues) => void;
    onDownloadFile: (file: CofaceClaimFile) => void;
    onDeleteFile: (file: CofaceClaimFile) => void;
    deletingFileId?: string | null;
    /**
     * La tab attiva non vive più solo dentro il dialog.
     *
     * Ora arriva dal parent, così anche il tour può controllarla
     * e riaprire la modale già posizionata sulla tab corretta.
     */
    activeTab: ClaimDialogTabKey;
    onActiveTabChange: (tab: ClaimDialogTabKey) => void;
};


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const CLAIM_DIALOG_TABS: Array<{
    key: ClaimDialogTabKey;
    label: string;
}> = [
        { key: "practice", label: "Dati Pratica" },
        { key: "economic", label: "Valori Economici" },
        { key: "notes", label: "Note e Allegati" },
    ];


// ——————————————————————————————————————————————————————————
// SUB COMPONENTS & UTILS
// ——————————————————————————————————————————————————————————
/**
 * Card pannello riusabile per le tre tab del dialog.
 * @param props
 * @returns
 */
function PanelCard(props: {
    title: string;
    description?: string;
    badge?: string;
    tone?: "default" | "danger";
    children: React.ReactNode;
    "data-tour"?: string;
}) {
    const toneClasses =
        props.tone === "danger"
            ? "nex-op-panel-danger-border nex-op-panel-danger-bg"
            : "nex-op-border nex-op-panel-surface";

    return (
        <section className={`rounded-[28px] border p-4 shadow-sm ${toneClasses}`} data-tour={props["data-tour"]}>
            <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold nex-op-text">
                        {props.title}
                    </h3>
                    {props.description && (
                        <p className="mt-1 text-sm nex-op-muted">
                            {props.description}
                        </p>
                    )}
                </div>
                {props.badge && (
                    <span className="inline-flex w-fit items-center rounded-full border nex-op-status-neutral px-2.5 py-1 text-[11px] font-medium">
                        {props.badge}
                    </span>
                )}
            </div>
            {props.children}
        </section>
    );
}

/**
 * Badge visivo usato per marcare i campi obbligatori.
 * @param param0
 * @returns
 */
function RequiredBadge({ children }: { children: React.ReactNode }) {
    return (
        <span className="inline-flex items-center rounded-full border nex-op-status-info px-2.5 py-1 text-[11px] font-medium">
            {children}
        </span>
    );
}

/**
 * Raggruppa gli errori di validazione per tab del dialog.
 * @param errors
 * @returns
 */
function buildTabInvalidState(errors: CofaceFormValidationErrors) {
    return {
        practice: Boolean(
            errors.customerCode ||
            errors.agentCode ||
            errors.competenceYear ||
            errors.reportedAt ||
            errors.fidoType
        ),
        economic: Boolean(errors.economicValues),
        notes: false,
    } satisfies Record<ClaimDialogTabKey, boolean>;
}

/**
 * Restituisce la prima tab che contiene errori bloccanti.
 * @param invalidTabs
 * @returns
 */
function getFirstInvalidTabKey(
    invalidTabs: Record<ClaimDialogTabKey, boolean>
): ClaimDialogTabKey | null {
    return CLAIM_DIALOG_TABS.find((tab) => invalidTabs[tab.key])?.key ?? null;
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Dialog create/edit pratica COFACE con navigazione per tab, validazione e gestione allegati.
 * @returns
 */
export function CofaceClaimDialog({
    scopeUser,
    open,
    mode,
    claim,
    loading,
    canManageAttachments,
    customerLookupOptions,
    customerLookupLoading,
    onCustomerLookupSearch,
    onClose,
    onSubmit,
    onDownloadFile,
    onDeleteFile,
    deletingFileId,
    activeTab,
    onActiveTabChange,
}: CofaceClaimDialogProps) {
    const ids = useId();
    // Draft form e stato submit restano locali al dialog.
    // La tab attiva invece è esterna, così il tour può governarla.
    const [draft, setDraft] = useState<CofaceFormValues>(buildFormValuesFromClaim(claim));
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [agentSearch, setAgentSearch] = useState("");
    const [agentRows, setAgentRows] = useState<CofaceAgentLookupRow[]>([]);
    const [agentLoading, setAgentLoading] = useState(false);
    useEffect(() => {
        if (!open || agentSearch.trim().length < 2) {
            setAgentRows([]);
            setAgentLoading(false);
            return;
        }
        const controller = new AbortController();
        setAgentRows([]);
        setAgentLoading(true);
        const timer = window.setTimeout(() => {
            if (controller.signal.aborted || !isCofaceSessionCurrent(scopeUser)) return;
            searchCofaceAgents(agentSearch, controller, scopeUser).then(items => {
                if (!controller.signal.aborted) setAgentRows(items);
            }).catch(error => {
                if (controller.signal.aborted || error?.name === "AbortError") return;
                setAgentRows([]);
                enqueueSnackbar(error?.status === 403 ? "Ricerca agenti non autorizzata." : "Errore durante la ricerca agenti.", {
                    title: "Ricerca agenti", type: error?.status === 403 ? "warning" : "error",
                });
            }).finally(() => { if (!controller.signal.aborted) setAgentLoading(false); });
        }, 250);
        return () => { window.clearTimeout(timer); controller.abort(); };
    }, [open, agentSearch, scopeUser]);
    const agentLookupOptions = useMemo(() => buildAgentLookupOptions({
        agents: agentRows,
        fallback: { code: draft.agentCode, name: draft.agentName },
    }), [agentRows, draft.agentCode, draft.agentName]);
    // cache cliente e refs tab per focus management/accessibilita
    const customerCacheRef = useRef<Map<string, CustomerQuickDetailsDTO>>(new Map());
    const tabRefs = useRef<Record<ClaimDialogTabKey, HTMLButtonElement | null>>({
        practice: null,
        economic: null,
        notes: null,
    });

    // Ad ogni apertura riallineiamo i dati del form al claim corrente.
    // Non resettiamo qui la tab attiva, perché adesso può essere il tour
    // a decidere intenzionalmente quale tab mostrare.
    useEffect(() => {
        if (!open) return;
        setDraft(buildFormValuesFromClaim(claim));
        setSubmitAttempted(false);
        setAgentSearch("");
    }, [claim, mode, open]);

    /**
     * Riallinea i file staged nel draft mantenendo l'API shape di `AttachmentsForm`.
     * @param next
     */
    const setStagedFiles = useCallback((next: React.SetStateAction<File[]>) => {
        setDraft((prev) => ({
            ...prev,
            stagedFiles:
                typeof next === "function"
                    ? (next as (current: File[]) => File[])(prev.stagedFiles)
                    : next,
        }));
    }, []);

    // allegati effettivi lato backend, esclusi quelli soft-deleted
    const activeFiles = useMemo(
        () =>
            (claim?.files ?? []).filter((file) => {
                return !safeString(file?.deletedAt);
            }),
        [claim?.files]
    );

    // in modifica il cliente e editabile solo se il dato originario e incompleto
    const isCustomerFixAllowed = mode === "edit" && Boolean(claim) && !safeString(claim?.customer?.code);
    const isCustomerEditable = mode === "create" || isCustomerFixAllowed;

    // lookup cliente unita a cache locale e selezione corrente
    const customerOptions = useMemo(() => {
        return buildCustomerOptions({
            customers: customerLookupOptions,
            selectedCode: draft.customerCode,
            selectedName: draft.customerName,
            cache: customerCacheRef.current,
        });
    }, [customerLookupOptions, draft.customerCode, draft.customerName]);

    // cliente selezionato risolto anche se fuori dagli ultimi risultati di ricerca
    const selectedCustomer = useMemo(() => {
        return resolveSelectedCustomer({
            customers: customerOptions,
            selectedCode: draft.customerCode,
            selectedName: draft.customerName,
            cache: customerCacheRef.current,
        });
    }, [customerOptions, draft.customerCode, draft.customerName]);

    // conversione in option object per FDSelect
    const customerSelectOptions = useMemo(
        () => buildCustomerSelectOptions(customerOptions),
        [customerOptions]
    );

    const competenceYearOptions = useMemo(
        () =>
            getCofaceYearOptions({
                includeYears: claim?.competenceYear != null ? [claim.competenceYear] : [],
            }),
        [claim?.competenceYear]
    );

    // validazione sempre derivata dal draft, ma resa visibile solo dopo submit attempt
    const validationErrors = useMemo(() => validateCofaceForm(draft, mode), [draft, mode]);
    const hasValidationErrors = hasCofaceFormValidationErrors(validationErrors);
    const invalidTabs = useMemo(
        () => buildTabInvalidState(validationErrors),
        [validationErrors]
    );

    /**
     * Propaga nel draft il cliente scelto dalla lookup.
     * @param value
     */
    const handleCustomerChange = useCallback(
        (value: unknown) => {
            const selected = getCustomerFromSelectValue(value, customerOptions);
            const customerCode = safeString(selected?.codiceCliente);
            const customerName = safeString(selected?.ragioneSociale);

            setDraft((prev) => ({
                ...prev,
                customerCode,
                customerName,
                customerMongoCustomerId: customerCode ? safeString(selected?.id) : "",
            }));
        },
        [customerOptions]
    );

    /**
     * Aggiorna codice/nome agente tenendo traccia dell'override manuale.
     * @param value
     */
    const handleAgentChange = useCallback(
        (value: unknown) => {
            const agentCode = normalizeSelectStringValue(value);
            const agentName = getAgentNameByCode(agentLookupOptions, agentCode);

            setDraft((prev) => ({
                ...prev,
                agentCode,
                agentName,
                agentOverriddenByUser: true,
            }));
        },
        [agentLookupOptions]
    );

    /**
     * Tenta il submit: in caso di errori sposta l'utente sulla prima tab invalida.
     *
     * Anche in questo caso passiamo dal parent:
     * così il cambio tab resta coerente sia per l'utente sia per il tour.
     */
    const handleSubmitAttempt = useCallback(() => {
        setSubmitAttempted(true);

        if (hasValidationErrors) {
            const firstInvalidTab = getFirstInvalidTabKey(invalidTabs);
            if (firstInvalidTab) {
                onActiveTabChange(firstInvalidTab);
                tabRefs.current[firstInvalidTab]?.focus();
            }
            return;
        }

        onSubmit(draft);
    }, [draft, hasValidationErrors, invalidTabs, onActiveTabChange, onSubmit]);

    /**
     * Attiva una tab e porta il focus sul relativo trigger.
     * @param nextTab
     *
     * Il focus continua a essere gestito qui nel dialog,
     * ma il cambio di tab vero e proprio viene notificato al parent.
     */
    const focusAndActivateTab = useCallback((nextTab: ClaimDialogTabKey) => {
        onActiveTabChange(nextTab);
        tabRefs.current[nextTab]?.focus();
    }, [onActiveTabChange]);

    /**
     * Gestione tastiera della tablist del dialog pratica.
     * @param event
     * @param currentKey
     */
    const handleTabKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLButtonElement>, currentKey: ClaimDialogTabKey) => {
            const currentIndex = CLAIM_DIALOG_TABS.findIndex((tab) => tab.key === currentKey);
            if (currentIndex < 0) return;

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onActiveTabChange(currentKey);
                return;
            }

            if (event.key === "ArrowRight") {
                event.preventDefault();
                const next =
                    CLAIM_DIALOG_TABS[(currentIndex + 1) % CLAIM_DIALOG_TABS.length]?.key ??
                    currentKey;
                focusAndActivateTab(next);
                return;
            }

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                const next =
                    CLAIM_DIALOG_TABS[
                        (currentIndex - 1 + CLAIM_DIALOG_TABS.length) %
                        CLAIM_DIALOG_TABS.length
                    ]?.key ?? currentKey;
                focusAndActivateTab(next);
                return;
            }

            if (event.key === "Home") {
                event.preventDefault();
                focusAndActivateTab(CLAIM_DIALOG_TABS[0].key);
                return;
            }

            if (event.key === "End") {
                event.preventDefault();
                focusAndActivateTab(CLAIM_DIALOG_TABS[CLAIM_DIALOG_TABS.length - 1].key);
            }
        },
        [focusAndActivateTab, onActiveTabChange]
    );

    // testi e id aria derivati dalla modalita corrente
    const dialogTitle = mode === "create" ? "Nuova pratica COFACE" : "Modifica pratica COFACE";
    const dialogSubtitle =
        mode === "create"
            ? "Compila i dati essenziali per aprire una nuova pratica operativa."
            : "Aggiorna i dati operativi della pratica senza alterare i collegamenti automatici.";
    const helperText =
        "I campi con * sono obbligatori. In Valori Economici serve almeno un importo.";
    const practiceTabId = `${ids}-practice-tab`;
    const practicePanelId = `${ids}-practice-panel`;
    const economicTabId = `${ids}-economic-tab`;
    const economicPanelId = `${ids}-economic-panel`;
    const notesTabId = `${ids}-notes-tab`;
    const notesPanelId = `${ids}-notes-panel`;

    //lockInteraction durante il tour
    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions =
        isOpen && (activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modifichePanel
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.createPanel
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modClienteAgente
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modDettPratica
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modValoriEconomici
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modNoteEAllegati
            || activeStepSelector === SINISTRI_COFACE_TOUR_SELECTORS.modAllegati
        );

    return (
        <FDDialog
            // La modale create/edit è la stessa, ma per il tour usiamo selector
            // diversi così ogni flusso può avere step e copy indipendenti.
            dataTour={mode === "create" ? "create-panel" : "modifiche-panel"}
            open={open}
            onClose={onClose}
            title={
                <span className="flex w-full items-start justify-between gap-4">
                    <span className="min-w-0">
                        <span className="block text-[1.05rem] font-semibold leading-tight nex-op-text">
                            {dialogTitle}
                        </span>
                        <span className="mt-1 block text-sm font-normal nex-op-muted">
                            {dialogSubtitle}
                        </span>
                    </span>
                    <FDIconButton
                        // Anche il pulsante di chiusura espone selector diversi:
                        // il tour di creazione e quello di modifica condividono
                        // l'UI, ma non devono confondere i rispettivi step finali.
                        data-tour={mode === "create" ? "create-panel-close" : "mod-panel-close"}
                        asMotion={false}
                        variant="text"
                        rounded="full"
                        icon={<FiXIcon />}
                        ariaLabel="Chiudi dialog pratica COFACE"
                        onClick={onClose}
                        disabled={loading || lockInteractions}
                    />
                </span>
            }
            titleIcon={
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl nex-op-status-info">
                    <FiFolderIcon size={20} />
                </div>
            }
            confirmText={mode === "create" ? "Crea pratica" : "Salva modifiche"}
            onConfirm={handleSubmitAttempt}
            loading={loading}
            size="3xl"
            color="primary"
            className="overflow-hidden"
            disableBackdropClose
            customActions={
                <div className="flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="text-xs nex-op-muted">
                        {helperText}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                        <FDButton
                            variant="outline"
                            color="neutral"
                            onClick={onClose}
                            disabled={loading || lockInteractions}
                        >
                            Annulla
                        </FDButton>
                        <FDButton
                            variant="solid"
                            color="primary"
                            onClick={handleSubmitAttempt}
                            loading={loading}
                            disabled={loading || lockInteractions}
                        >
                            {mode === "create" ? "Crea pratica" : "Salva modifiche"}
                        </FDButton>
                    </div>
                </div>
            }
        >
            <div className="flex flex-col gap-5">
                <div className="overflow-x-auto">
                    <div
                        className="flex min-w-max items-center gap-1 rounded-[22px] border nex-op-border nex-op-panel-subtle p-1.5"
                        role="tablist"
                        aria-label="Sezioni pratica COFACE"
                    >
                        {CLAIM_DIALOG_TABS.map((tab) => {
                            const isActive = activeTab === tab.key;
                            const isInvalid = submitAttempted && invalidTabs[tab.key];
                            const tabId =
                                tab.key === "practice"
                                    ? practiceTabId
                                    : tab.key === "economic"
                                        ? economicTabId
                                        : notesTabId;
                            const panelId =
                                tab.key === "practice"
                                    ? practicePanelId
                                    : tab.key === "economic"
                                        ? economicPanelId
                                        : notesPanelId;

                            return (
                                <FDButton
                                    // Ogni bottone tab espone il proprio selector del tour.
                                    // Così il tour può puntare esattamente al tab giusto
                                    // invece di vedere tutti i tab come lo stesso elemento.
                                    data-tour={CLAIM_DIALOG_TAB_TOUR_IDS[tab.key]}
                                    key={tab.key}
                                    asMotion={false}
                                    size="small"
                                    color={isActive ? "primary" : isInvalid ? "error" : "neutral"}
                                    variant={isActive ? "solid" : "textHover"}
                                    className={`shrink-0 border ${isActive
                                        ? "nex-op-coface-tab-active shadow-sm"
                                        : isInvalid
                                            ? "nex-op-coface-tab-invalid"
                                            : "border-transparent"
                                        }`}
                                    role="tab"
                                    id={tabId}
                                    disabled={lockInteractions}
                                    aria-selected={isActive}
                                    aria-controls={panelId}
                                    aria-invalid={isInvalid || undefined}
                                    tabIndex={isActive ? 0 : -1}
                                    // Il click dell'utente aggiorna lo stesso stato usato dal tour.
                                    // In questo modo UI reale e tour restano sempre allineati.
                                    onClick={() => onActiveTabChange(tab.key)}
                                    onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) =>
                                        handleTabKeyDown(event, tab.key)
                                    }
                                    ref={(node: HTMLButtonElement | null) => {
                                        tabRefs.current[tab.key] = node;
                                    }}
                                >
                                    <span className="inline-flex items-center gap-2">
                                        {tab.label}
                                        {isInvalid && (
                                            <span
                                                className="inline-flex h-2.5 w-2.5 rounded-full nex-op-status-bar-danger"
                                                aria-hidden
                                            />
                                        )}
                                    </span>
                                </FDButton>
                            );
                        })}
                    </div>
                </div>

                <div
                    role="tabpanel"
                    id={
                        activeTab === "practice"
                            ? practicePanelId
                            : activeTab === "economic"
                                ? economicPanelId
                                : notesPanelId
                    }
                    aria-labelledby={
                        activeTab === "practice"
                            ? practiceTabId
                            : activeTab === "economic"
                                ? economicTabId
                                : notesTabId
                    }
                    className="space-y-4"
                >
                    {activeTab === "practice" && (
                        <>
                            {isCustomerFixAllowed && (
                                <div className="rounded-[24px] border nex-op-status-warning px-4 py-3 text-sm">
                                    Questa pratica importata non ha un <code>customer.code</code>.
                                    In questa modifica il cliente resta editabile per completare il
                                    collegamento corretto.
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4">
                                <PanelCard
                                    data-tour="mod-cliente-agente"
                                    title="Cliente e agente"
                                    description="Ricerca cliente e agente nel gruppo commerciale autorizzato."
                                    badge={mode === "create" ? "Creazione" : "Modifica"}
                                >
                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium nex-op-text">
                                                    Cliente
                                                </span>
                                                <RequiredBadge>* Obbligatorio</RequiredBadge>
                                            </div>
                                            <FDSelect
                                                options={customerSelectOptions as any}
                                                value={selectedCustomer as any}
                                                onChange={handleCustomerChange}
                                                onSearchChange={onCustomerLookupSearch}
                                                loading={customerLookupLoading}
                                                placeholder="Cerca per ragione sociale, P.IVA, CF o codice cliente..."
                                                color="light"
                                                variant="outline"
                                                radius="xl"
                                                size="sm"
                                                fullWidth
                                                clearable={isCustomerEditable}
                                                searchable
                                                disabled={!isCustomerEditable || loading || lockInteractions}
                                                error={
                                                    submitAttempted
                                                        ? validationErrors.customerCode
                                                        : undefined
                                                }
                                                helperText={
                                                    submitAttempted
                                                        ? undefined
                                                        : isCustomerEditable
                                                            ? isCustomerFixAllowed
                                                                ? "Obbligatorio per completare la pratica importata."
                                                                : "Selezione cliente obbligatoria."
                                                            : "Cliente bloccato in modifica per preservare il collegamento originale."
                                                }
                                                menuMaxHeight={320}
                                                virtualized={false}
                                                getOptionKey={(option: any) =>
                                                    (option as CofaceCustomerSelectOption).id
                                                }
                                                renderOption={(option: any, selected: boolean) =>
                                                    renderCustomerSelectOption(
                                                        option as CofaceCustomerSelectOption,
                                                        selected
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                            <FDSelect
                                                options={agentLookupOptions as any}
                                                value={draft.agentCode || undefined}
                                                onChange={handleAgentChange}
                                                onSearchChange={setAgentSearch}
                                                loading={agentLoading}
                                                placeholder="Cerca per codice, nome o cognome..."
                                                label={
                                                    mode === "create"
                                                        ? "Codice agente *"
                                                        : "Codice agente"
                                                }
                                                color="neutral"
                                                variant="outline"
                                                radius="xl"
                                                size="sm"
                                                fullWidth
                                                clearable
                                                searchable
                                                disabled={loading || lockInteractions}
                                                error={
                                                    submitAttempted
                                                        ? validationErrors.agentCode
                                                        : undefined
                                                }
                                                helperText={
                                                    submitAttempted
                                                        ? undefined
                                                        : mode === "create"
                                                            ? "Obbligatorio in creazione."
                                                            : "Facoltativo in modifica."
                                                }
                                                menuMaxHeight={320}
                                                virtualized={false}
                                                getOptionKey={(option: any) =>
                                                    (option as CofaceAgentSelectOption).id
                                                }
                                                renderOption={(option: any, selected: boolean) =>
                                                    renderAgentSelectOption(
                                                        option as CofaceAgentSelectOption,
                                                        selected
                                                    )
                                                }
                                            />
                                            <div className="flex flex-col gap-1">
                                                <span className="text-sm nex-op-muted nex-op-border border rounded-xl p-2">
                                                    {draft.agentName}
                                                </span>
                                                <p className="text-xs nex-op-muted">
                                                    Il campo si compila automaticamente dalla selezione del codice agente.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </PanelCard>

                                <PanelCard
                                    title="Dettagli pratica"
                                    description="Campi operativi principali richiesti per il salvataggio."
                                    badge="Anno, data e tipo fido richiesti"
                                    data-tour="mod-dett-pratica"
                                >
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <FDSelect
                                            disabled={lockInteractions}
                                            label="Anno competenza *"
                                            options={competenceYearOptions}
                                            value={draft.competenceYear || undefined}
                                            onChange={(value) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    competenceYear: normalizeSelectStringValue(value),
                                                }))
                                            }
                                            color="light"
                                            variant="outline"
                                            radius="xl"
                                            size="sm"
                                            fullWidth
                                            clearable={false}
                                            error={
                                                submitAttempted
                                                    ? validationErrors.competenceYear
                                                    : undefined
                                            }
                                            helperText={
                                                submitAttempted ? undefined : "Obbligatorio"
                                            }
                                        />
                                        <FDDate
                                            disabled={lockInteractions}
                                            label="Data segnalazione *"
                                            value={draft.reportedAt || undefined}
                                            onChange={(value) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    reportedAt: value ?? "",
                                                }))
                                            }
                                            color="neutral"
                                            variant="outline"
                                            radius="xl"
                                            size="sm"
                                            fullWidth
                                            clearable
                                            error={
                                                submitAttempted
                                                    ? validationErrors.reportedAt
                                                    : undefined
                                            }
                                            helperText={
                                                submitAttempted ? undefined : "Obbligatoria"
                                            }
                                        />
                                        <FDInput
                                            disabled={lockInteractions}
                                            label="Canale pratica"
                                            value={draft.practiceChannel}
                                            onChange={(event) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    practiceChannel: event.target.value,
                                                }))
                                            }
                                            color="light"
                                            variant="outline"
                                            radius="xl"
                                            size="sm"
                                            fullWidth
                                            helperText="Facoltativo"
                                        />
                                        <FDInput
                                            disabled={lockInteractions}
                                            label="Tipo fido *"
                                            value={draft.fidoType}
                                            onChange={(event) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    fidoType: event.target.value,
                                                }))
                                            }
                                            color="light"
                                            variant="outline"
                                            radius="xl"
                                            size="sm"
                                            fullWidth
                                            error={
                                                submitAttempted
                                                    ? validationErrors.fidoType
                                                    : undefined
                                            }
                                            helperText={
                                                submitAttempted ? undefined : "Obbligatorio"
                                            }
                                        />
                                    </div>
                                </PanelCard>
                            </div>
                        </>
                    )}

                    {activeTab === "economic" && (
                        <PanelCard
                            data-tour="mod-valori-economici"
                            title="Valori economici"
                            description="Ogni campo resta facoltativo, ma la pratica richiede almeno un importo valorizzato."
                            badge="Almeno 1 valore richiesto"
                            tone={
                                submitAttempted && validationErrors.economicValues
                                    ? "danger"
                                    : "default"
                            }
                        >
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {COFACE_ECONOMIC_FIELDS.map((field) => (
                                        <FDInput
                                            disabled={lockInteractions}
                                            key={field.key}
                                            label={field.label}
                                            value={draft[field.key] as string}
                                            onChange={(event) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    [field.key]: event.target.value,
                                                }))
                                            }
                                            color="light"
                                            variant="outline"
                                            radius="xl"
                                            size="sm"
                                            fullWidth
                                            placeholder="0,00"
                                            type="eur"
                                        />
                                    ))}
                                </div>

                                {submitAttempted && validationErrors.economicValues && (
                                    <div className="rounded-[22px] border nex-op-status-danger px-3.5 py-2.5 text-sm">
                                        {validationErrors.economicValues}
                                    </div>
                                )}
                            </div>
                        </PanelCard>
                    )}

                    {activeTab === "notes" && (
                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.95fr_1.05fr]">
                            <PanelCard
                                data-tour="mod-note-e-allegati"
                                title="Note operative"
                                description="Annotazioni sintetiche ma utili alla lavorazione della pratica."
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="text-sm font-medium nex-op-text">
                                            Appunti interni
                                        </div>
                                        <span className="text-xs nex-op-muted">
                                            Facoltativo
                                        </span>
                                    </div>
                                    <FDTextArea
                                        disabled={lockInteractions}
                                        value={draft.note}
                                        onChange={(event) =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                note: event.target.value,
                                            }))
                                        }
                                        placeholder="Inserisci note operative, contesto o dettagli utili alla gestione..."
                                        color="light"
                                        variant="outline"
                                        radius="2xl"
                                        size="sm"
                                        rows={9}
                                        autoResize={false}
                                        fullWidth
                                    />
                                    <p className="text-xs nex-op-muted">
                                        Mantieni il testo leggibile e orientato all'operativita.
                                    </p>
                                </div>
                            </PanelCard>

                            <PanelCard
                                data-tour="mod-allegati"
                                title="Allegati"
                                description="Carica nuovi file o gestisci quelli gia presenti sulla pratica."
                                badge={mode === "edit" ? "Gestione allegati attiva" : "Disponibile dopo il salvataggio"}
                            >
                                <div className="space-y-4">
                                    <div className="rounded-[22px] border border-dashed nex-op-panel-border-strong nex-op-panel-subtle p-3">
                                        {lockInteractions && (
                                            <div
                                                aria-hidden="true"
                                                style={{
                                                    position: "absolute",
                                                    inset: 0,
                                                    zIndex: 10,
                                                    pointerEvents: "auto",
                                                }}
                                                onClickCapture={(e) => e.stopPropagation()}
                                            />
                                        )}
                                        {canManageAttachments ? <AttachmentsForm
                                            selectedFile={draft.stagedFiles}
                                            setSelectedFile={setStagedFiles}
                                            showPdfSelected
                                            buttonType="button"
                                            extensions={[
                                                "pdf",
                                                "xls",
                                                "xlsx",
                                                "doc",
                                                "docx",
                                                "png",
                                                "jpg",
                                                "jpeg",
                                                "webp",
                                                "jfif",
                                            ]}
                                            maxFileSize={20}
                                            loading={loading}
                                        /> : <span>Il gruppo attivo non è autorizzato a caricare allegati.</span>}
                                    </div>

                                    {mode === "edit" ? (
                                        activeFiles.length > 0 ? (
                                            <div className="space-y-2">
                                                <div className="text-sm font-medium nex-op-text">
                                                    File gia caricati
                                                </div>
                                                <div className="grid grid-cols-1 gap-2">
                                                    {activeFiles.map((file) => (
                                                        <div
                                                            key={file._id}
                                                            className="flex items-center gap-3 rounded-[22px] border nex-op-border nex-op-panel-surface px-3 py-2.5"
                                                        >
                                                            <div className="min-w-0 flex-1">
                                                                <div className="truncate text-sm font-medium nex-op-text">
                                                                    {safeString(
                                                                        file.originalName ||
                                                                        file.fileName
                                                                    ) || "Allegato"}
                                                                </div>
                                                                <div className="text-xs nex-op-muted">
                                                                    {formatDateTime(file.createdAt)}
                                                                </div>
                                                            </div>
                                                            <FDIconButton
                                                                disabled={lockInteractions}
                                                                variant="outline"
                                                                size="small"
                                                                rounded="md"
                                                                icon={<FiDownloadIcon />}
                                                                onClick={() => onDownloadFile(file)}
                                                                dataTooltipId="coface-general-tooltip"
                                                                dataTooltipContent="Scarica allegato"
                                                            />
                                                            {canManageAttachments && (
                                                                <FDIconButton
                                                                    disabled={lockInteractions}
                                                                    variant="outline"
                                                                    size="small"
                                                                    rounded="md"
                                                                    loading={deletingFileId === file._id}
                                                                    icon={<FiTrash2Icon />}
                                                                    onClick={() => onDeleteFile(file)}
                                                                    dataTooltipId="coface-general-tooltip"
                                                                    dataTooltipContent="Elimina allegato"
                                                                />
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="rounded-[22px] border nex-op-border nex-op-panel-subtle nex-op-muted px-3.5 py-3 text-sm">
                                                Nessun allegato presente sulla pratica.
                                            </div>
                                        )
                                    ) : (
                                        <div className="rounded-[22px] border nex-op-border nex-op-panel-subtle nex-op-muted px-3.5 py-3 text-sm">
                                            Gli allegati caricati verranno associati alla pratica al
                                            termine della creazione.
                                        </div>
                                    )}
                                </div>
                            </PanelCard>
                        </div>
                    )}
                </div>
            </div>
        </FDDialog>
    );
}

export default CofaceClaimDialog;