import { ContextMenu } from "@nex/fd-ui";
import { CgDetailsMore } from "react-icons/cg";
import { TbPlugConnected } from "react-icons/tb";
import OrderDetailsPanel from "../dialogs/OrderDetailsPanel";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { SidePanelShell } from "@nex/fd-ui";
import { AnimatePresence, motion } from "framer-motion";
import OrderDetailsSection from "../sections/OrderDetailsSection";
import FindMatchSection from "../sections/FindMatchSection";
import { FDButton } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import PreviewSection from "../sections/PreviewSection";
import type { FindMatchSelection } from "../sections/FindMatchSection";
import { manualMatch } from "../../fetchdata/manualMatch";
import type { ShipmentCostsUnmatchedType } from "../../types/ui";
import {
    IoCheckmarkCircleOutline,
    IoEyeOutline,
    IoGitCompareOutline,
    IoInformationCircleOutline,
    IoLockClosedOutline,
    IoSearchOutline,
    IoShieldCheckmarkOutline,
    IoSwapHorizontalOutline,
    IoWarningOutline,
} from "react-icons/io5";
import { CloseReason, TabKey } from "layouts/shipmentCosts";
// Il form dedicato mantiene isolata la compilazione monetaria dal manual match storico.
import ManualMonetaryCompletionForm from "../sections/ManualMonetaryCompletionForm";
// La response tipizzata documenta il commit che innesca il refresh della pagina.
import type { ManualMonetaryCompletionResponse } from "../../fetchdata/manualMonetaryCompletion";
// Le icone distinguono le due modalità anche senza fare affidamento sul colore.
import { IoDocumentTextOutline } from "react-icons/io5";
// La regola pura evita divergenze tra menu, card e test sui vettori non configurati.
import { getManualCompletionModeAvailability } from "../../helpers/manualCompletion";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TableOptionsMenuProps {
    openFor: boolean;
    pos: React.RefObject<HTMLElement | null>;
    onClose: (e?: unknown, reason?: string) => void;
    hasCap: boolean;
    orderNumber: string;
    setOrderNumber: (orderNumber: string) => void;
    matched: boolean;
    unmatchedType?: ShipmentCostsUnmatchedType;
    associationDisabled?: boolean;
    monetaryCompletionDisabled?: boolean;
    // canCompleteMonetary espone la capability dedicata risolta dal contenitore.
    canCompleteMonetary: boolean;
    // reconciliationId identifica il documento interno selezionato.
    reconciliationId?: string;
    // reconciliationVersion protegge la modifica da aggiornamenti concorrenti.
    reconciliationVersion?: number;
    // competenceMonth viene mostrato in sola lettura nel form monetario.
    competenceMonth?: string | null;
    // nolo resta un valore AS400 non modificabile.
    nolo?: number | null;
    // ttras precompila il campo modificabile della compilazione monetaria.
    ttras?: number | null;
    // real precompila il costo corrente quando la modale modifica una riga Matched.
    real?: number | null;
    // reason precompila il textarea con l'ultima motivazione registrata nell'audit.
    reason?: string;
    // onDataChanged distingue una correzione locale Matched da un nuovo match che richiede una rilettura completa.
    onDataChanged: (response?: ManualMonetaryCompletionResponse, changedExistingMatched?: boolean) => void;
    carrier: string | null | undefined;
    shouldIgnoreClose: (reason?: CloseReason | undefined) => boolean
    openDetails: boolean;
    setOpenDetails: (openDetails: boolean) => void
    detailTab: TabKey;
    setDetailTab: (detailTab: TabKey) => void
    openAssociationPanel: boolean
    setOpenAssociationPanel: (openAssociationPanel: boolean) => void
    openPreviewPanel: boolean;
    setOpenPreviewPanel: (openPreviewPanel: boolean) => void;
    lockInteractions: boolean;
    isTourOpen: boolean;
    tourIndex: number;
}

type AssociationStep = {
    id: number;
    title: string;
    description: string;
    state: "done" | "active" | "locked";
};

// AssociationMode separa esplicitamente il flusso storico da quello monetario.
type AssociationMode = "ROW_ASSOCIATION" | "MONETARY_COMPLETION";

const panelVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.16 } },
    exit: { opacity: 0, transition: { duration: 0.16 } },
};

function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

function buildAssociationContext(unmatchedType?: ShipmentCostsUnmatchedType, matched = false) {
    // La correzione Matched riusa il pannello ma richiede un titolo coerente con un record già concluso.
    if (matched) {
        // Sorgente e destinazione coincidono perché nessuna associazione viene modificata.
        return {
            sourceLabel: "Riconciliazione Matched",
            targetLabel: "Valori monetari correnti",
            title: "Modifica valori monetari",
            description: "Correggi TTRAS e REAL conservando l'origine e le righe del match esistente.",
        };
    }
    if (unmatchedType === "fornitore") {
        return {
            sourceLabel: "Riga fattura corriere",
            targetLabel: "Ordine interno NEX",
            title: "Associazione report corriere",
            description: "Collega la riga non riconciliata del fornitore al corrispondente ordine interno.",
        };
    }

    if (unmatchedType === "interno") {
        return {
            sourceLabel: "Ordine interno NEX",
            targetLabel: "Riga fattura corriere",
            title: "Associazione ordine interno",
            description: "Collega l'ordine interno non riconciliato alla corrispondente riga del report corriere.",
        };
    }

    return {
        sourceLabel: "Ordine sorgente",
        targetLabel: "Ordine candidato",
        title: "Associazione manuale",
        description: "Seleziona il candidato corretto e conferma l'associazione dopo la preview.",
    };
}

function StepCard({ step }: { step: AssociationStep }) {
    const Icon =
        step.state === "done"
            ? IoCheckmarkCircleOutline
            : step.state === "active"
                ? IoSearchOutline
                : IoLockClosedOutline;

    return (
        <div
            className={cx(
                "min-w-0 rounded-2xl border px-3 py-2 transition-all",
                step.state === "done" &&
                "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
                step.state === "active" &&
                "border-sky-200 bg-sky-50 text-sky-950 shadow-sm dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-100",
                step.state === "locked" &&
                "border-neutral-200 bg-white/70 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/40 dark:text-neutral-400",
            )}
            data-tour="shipment-association-steps-completed"
        >
            <div className="flex items-start gap-2">
                <span
                    className={cx(
                        "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl",
                        step.state === "done" && "bg-emerald-500 text-white",
                        step.state === "active" && "bg-sky-600 text-white",
                        step.state === "locked" && "bg-neutral-200 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
                    )}
                >
                    <Icon size={15} />
                </span>
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-[0.18em] opacity-60">
                            Step {step.id}
                        </span>
                    </div>
                    <p className="truncate text-xs font-bold">{step.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug opacity-70">{step.description}</p>
                </div>
            </div>
        </div>
    );
}

function NoticeCard({
    icon,
    title,
    description,
    tone = "info",
    children,
}: {
    icon: React.ReactNode;
    title: string;
    description: string;
    tone?: "info" | "warning";
    children?: React.ReactNode;
}) {
    return (
        <div
            className={cx(
                "rounded-2xl border px-4 py-3",
                tone === "info" &&
                "border-sky-200 bg-sky-50/80 text-sky-950 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-100",
                tone === "warning" &&
                "border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100",
            )}
        >
            <div className="flex gap-3">
                <span
                    className={cx(
                        "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
                        tone === "info" && "bg-sky-600 text-white",
                        tone === "warning" && "bg-amber-500 text-white",
                    )}
                >
                    {icon}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{title}</p>
                    <p className="mt-1 text-xs leading-relaxed opacity-75">{description}</p>
                    {children && <div className="mt-3">{children}</div>}
                </div>
            </div>
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function TableOptionsMenu({
    openFor,
    pos,
    onClose,
    hasCap,
    orderNumber,
    setOrderNumber,
    matched,
    unmatchedType,
    associationDisabled = false,
    monetaryCompletionDisabled = false,
    canCompleteMonetary,
    reconciliationId,
    reconciliationVersion = 0,
    competenceMonth,
    nolo,
    ttras,
    real,
    reason,
    onDataChanged,
    carrier,
    shouldIgnoreClose,
    openDetails,
    setOpenDetails,
    detailTab,
    setDetailTab,
    openAssociationPanel,
    setOpenAssociationPanel,
    openPreviewPanel,
    setOpenPreviewPanel,
    lockInteractions,
    isTourOpen,
    tourIndex,
}: TableOptionsMenuProps) {


    const [selectedMatch, setSelectedMatch] = useState<FindMatchSelection | null>(null); //state con cui selezioniamo l'ordine su cui fare match
    const [previewSeenForSelectionKey, setPreviewSeenForSelectionKey] = useState<string | null>(null); //state con cui registriamo per che ordine abbiamo aperto l'anteprima in modo da sbloccare poi il pulsante "Associa"
    const [associating, setAssociating] = useState<boolean>(false); //state di loading associazione
    const associationAbortControllerRef = useRef<AbortController | null>(null);
    // associationMode richiede una scelta consapevole per gli ordini interni.
    const [associationMode, setAssociationMode] = useState<AssociationMode | null>(null);
    // Il tour può chiudere il pannello e passare a una riga AS400 prima che l'utente torni indietro.
    // Questa snapshot conserva esclusivamente lo stato transitorio dell'associazione avviata dalle righe corriere.
    const orphanTourAssociationRef = useRef<{
        selectedMatch: FindMatchSelection | null;
        previewSeenForSelectionKey: string | null;
        associationMode: AssociationMode | null;
    } | null>(null);

    // Il contesto cambia testi e semantica senza duplicare il pannello esistente.
    const associationContext = useMemo(() => buildAssociationContext(unmatchedType, matched), [matched, unmatchedType]);
    // modeAvailability combina capability, flag, tipo riga e presenza dell'id backend.
    const modeAvailability = useMemo(
        () => getManualCompletionModeAvailability({
            // matched rende disponibile soltanto la correzione monetaria.
            matched,
            // Il tipo determina se la compilazione monetaria appartiene al perimetro.
            unmatchedType,
            // Il blocco riguarda esclusivamente la ricerca della riga corriere.
            supplierAssociationBlocked: associationDisabled,
            // hasCap rappresenta il permesso storico di associazione.
            canAssociateRows: hasCap,
            // canCompleteMonetary contiene già flag e capability dedicata.
            canCompleteMonetary,
            monetaryCompletionBlocked: monetaryCompletionDisabled,
            // Un id vuoto non può aprire il form monetario.
            hasReconciliationId: Boolean(reconciliationId),
        }),
        // La regola viene ricalcolata soltanto quando cambia una delle sue condizioni.
        [associationDisabled, matched, monetaryCompletionDisabled, canCompleteMonetary, hasCap, reconciliationId, unmatchedType],
    );

    /**
     * callback di quando apriamo il dialog di dettagli ordine
     */
    const openOrderDetails = useCallback(() => {
        setOrderNumber(orderNumber); //setta il numero ordine
        setOpenDetails(true); //setta lo stato di apertura dialog
    }, [orderNumber, setOrderNumber]);

    /**
     * callback di apertura sideshell associazione.
     */
    const openAssociation = useCallback(() => {
        // Il pannello resta apribile quando almeno una delle due modalità è disponibile.
        if (!modeAvailability.panel) return;
        setOrderNumber(orderNumber); //Setta numero ordine
        // Matched apre direttamente il form; le righe Unmatched conservano la scelta tra le modalità disponibili.
        setAssociationMode(matched ? "MONETARY_COMPLETION" : unmatchedType === "fornitore" ? "ROW_ASSOCIATION" : null);
        setSelectedMatch(null);// resetta il match selezionato 
        setPreviewSeenForSelectionKey(null);//resetta lo state per cui è possibile cliccare associa
        setOpenPreviewPanel(false);//resetta lo state di apertura sub sideshell di anteprima match
        setOpenAssociationPanel(true);//setta lo state di apertura sideshell associazione
    }, [matched, modeAvailability.panel, orderNumber, setOrderNumber, unmatchedType]);

    /**
     * callback di chiusura sideshell associazione
     */
    const closeAssociation = useCallback(() => {
        associationAbortControllerRef.current?.abort();//abortisce le chiamate pendenti
        associationAbortControllerRef.current = null;
        setSelectedMatch(null); // resetta il match selezionato 
        setPreviewSeenForSelectionKey(null);//resetta lo state per cui è possibile cliccare associa
        setOpenPreviewPanel(false);//resetta lo state di apertura sub sideshell di anteprima match
        setAssociating(false);//resetta lo state di loading dell'associazione
        // La modalità viene azzerata per non riutilizzare una scelta su un altro ordine.
        setAssociationMode(null);
        setOpenAssociationPanel(false);//resetta lo state di apertura sideshell associazione
    }, []);

    // handleMonetaryCompleted inoltra la riconciliazione aggiornata per evitare il reload della tabella Matched.
    const handleMonetaryCompleted = useCallback((response: ManualMonetaryCompletionResponse) => {
        // matched indica se la riga esisteva già e può quindi essere aggiornata direttamente in memoria.
        onDataChanged(response, matched);
        // La chiusura elimina stato e controller appartenenti all'ordine appena completato.
        closeAssociation();
    }, [closeAssociation, matched, onDataChanged]);

    useEffect(() => {
        return () => {
            associationAbortControllerRef.current?.abort();
        };
    }, []);

    /**
     * useEffect per cui ogni volta che selezioniamo un altro elemento dalla lista dei
     * possibili candidati al match, resetta lo stato per cui la preview è stata vista e quindi
     * il pulsante di associazione è disponibile
     */
    useEffect(() => {
        setPreviewSeenForSelectionKey(null);
        setOpenPreviewPanel(false);
    }, [selectedMatch?.key]);

    useEffect(() => {
        const isOrphanAssociationTourStep = tourIndex >= 39 && tourIndex <= 50;
        const snapshot = orphanTourAssociationRef.current;
        if (!isTourOpen || !isOrphanAssociationTourStep || !openAssociationPanel || unmatchedType !== "fornitore" || !snapshot) return;

        setSelectedMatch(snapshot.selectedMatch);
        setPreviewSeenForSelectionKey(snapshot.previewSeenForSelectionKey);
        setAssociationMode(snapshot.associationMode ?? "ROW_ASSOCIATION");
    }, [isTourOpen, openAssociationPanel, tourIndex, unmatchedType]);

    useEffect(() => {
        if (!isTourOpen || !openAssociationPanel || unmatchedType !== "fornitore") return;

        orphanTourAssociationRef.current = {
            selectedMatch,
            previewSeenForSelectionKey,
            associationMode,
        };
    }, [associationMode, isTourOpen, openAssociationPanel, previewSeenForSelectionKey, selectedMatch, unmatchedType]);

    const canOpenPreview = Boolean(selectedMatch?.orderNumber);
    const canAssociate = Boolean(
        selectedMatch?.key &&
        previewSeenForSelectionKey &&
        previewSeenForSelectionKey === selectedMatch.key &&
        !associating
    );

    const steps = useMemo<AssociationStep[]>(() => [
        {
            id: 1,
            title: "Controlla sorgente",
            description: associationContext.sourceLabel,
            state: "done",
        },
        {
            id: 2,
            title: "Seleziona candidato",
            description: selectedMatch?.orderNumber ? `Ordine ${selectedMatch.orderNumber}` : associationContext.targetLabel,
            state: selectedMatch?.orderNumber ? "done" : "active",
        },
        {
            id: 3,
            title: "Preview obbligatoria",
            description: previewSeenForSelectionKey === selectedMatch?.key ? "Anteprima visualizzata" : "Confronta i due ordini",
            state: previewSeenForSelectionKey === selectedMatch?.key ? "done" : selectedMatch?.orderNumber ? "active" : "locked",
        },
        {
            id: 4,
            title: "Conferma match",
            description: "Azione irreversibile da NEX",
            state: canAssociate ? "active" : "locked",
        },
    ], [associationContext.sourceLabel, associationContext.targetLabel, canAssociate, previewSeenForSelectionKey, selectedMatch?.key, selectedMatch?.orderNumber]);

    /**
     * callback di quando clickiamo il pulsante per vedere la preview
     */
    const handlePreviewClick = useCallback(() => {
        if (!selectedMatch?.key) return;
        setPreviewSeenForSelectionKey(selectedMatch.key);//setta il numero di ordine per cui la stiamo vedendo
        setOpenPreviewPanel(true);//setta lo stato di apertura della sub sideshell
    }, [selectedMatch?.key]);

    /**
     * handler con cui prepariamo e passiamo tutti i parametri necessari all'associazione
     */
    const handleAssociate = useCallback(async () => {
        const sourceOrderNumber = String(orderNumber ?? "").trim();
        const selectedOrderNumber = String(selectedMatch?.orderNumber ?? "").trim();
        const supplier = String(carrier ?? selectedMatch?.supplier ?? "").trim().toUpperCase();

        if (!sourceOrderNumber || !selectedOrderNumber || !supplier) {
            enqueueSnackbar("Dati mancanti per completare l'associazione.", {
                title: "Ops..",
                type: "error",
            });
            return;
        }

        let supplierOrderNumber = "";
        let orphanOrderNumber = "";

        if (unmatchedType === "fornitore") {
            orphanOrderNumber = sourceOrderNumber;
            supplierOrderNumber = selectedOrderNumber;
        } else if (unmatchedType === "interno") {
            supplierOrderNumber = sourceOrderNumber;
            orphanOrderNumber = selectedOrderNumber;
        } else {
            enqueueSnackbar("Tipo associazione non valido.", {
                title: "Ops..",
                type: "error",
            });
            return;
        }

        setAssociating(true);
        associationAbortControllerRef.current?.abort();
        associationAbortControllerRef.current = new AbortController();
        const currentAbortController = associationAbortControllerRef.current;

        try {
            const response = await manualMatch({
                payload: {
                    supplier,
                    supplierOrderNumber,
                    orphanOrderNumber,
                },
                abortController: currentAbortController,
            });

            enqueueSnackbar(String(response?.msg ?? "Associazione completata con successo"), {
                title: "Perfetto",
                type: "success",
            });

            // Il commit manuale invalida KPI e tabella Matched come la compilazione monetaria.
            onDataChanged();
            closeAssociation();
        } catch (error: any) {
            const rawMessage =
                error?.message?.msg ||
                error?.message ||
                error?.msg ||
                "Sembra che ci sia stato un problema nell'associazione. Per favore contatta un tecnico.";
            const errorMessage = typeof rawMessage === "string" ? rawMessage : "Errore durante l'associazione.";

            enqueueSnackbar(errorMessage, {
                title: "Ops..",
                type: "error",
            });
        } finally {
            if (associationAbortControllerRef.current === currentAbortController) {
                associationAbortControllerRef.current = null;
            }
            setAssociating(false);
        }
    }, [carrier, closeAssociation, onDataChanged, orderNumber, selectedMatch?.orderNumber, selectedMatch?.supplier, unmatchedType]);

    return (
        <>
            <ContextMenu
                openFor={openFor}
                pos={pos}
                // onClose={onClose}
                onClose={(_e?: any, reason?: CloseReason) => {
                    if (shouldIgnoreClose(reason)) return;
                    onClose();
                }}
                placement="bottom"
                menuButtons={[
                    {
                        title: "Dettagli",
                        icon: CgDetailsMore({}),
                        onClick() {
                            openOrderDetails();
                        },
                        "data-tour": "shipment-table-options-details"
                    },
                    {
                        // Il titolo chiarisce che per un vettore non configurato resta disponibile REAL.
                        title: matched
                            ? "Modifica valori monetari"
                            : associationDisabled && canCompleteMonetary
                            ? "Compila valori monetari"
                            : associationDisabled
                                ? "Operazione non disponibile"
                                : "Associa o compila valori",
                        icon: TbPlugConnected({}),
                        // La voce compare se l'utente possiede almeno una capability applicabile.
                        hide: !modeAvailability.panel,
                        // Il menu si disabilita soltanto quando entrambe le modalità sono precluse.
                        disabled: !modeAvailability.panel,
                        onClick() {
                            openAssociation();
                        },
                        "data-tour": unmatchedType === "interno"
                            ? "shipment-internal-options-link"
                            : "shipment-orphan-options-link"
                    },
                ]}
            />

            <OrderDetailsPanel
                open={openDetails}
                setOpen={setOpenDetails}
                orderNumber={orderNumber}
                detailTab={detailTab}
                setDetailTab={setDetailTab}
            />

            <AnimatePresence>
                {openAssociationPanel && (
                    <>
                        <motion.div
                            className="fixed inset-0 z-[1600] bg-slate-950/45 backdrop-blur-[2px] dark:bg-black/65"
                            variants={panelVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            onClick={closeAssociation}
                        />
                        <div
                            className="fixed inset-0 z-[1600] pointer-events-none flex justify-end"
                            role="dialog"
                            aria-modal="true"
                        >
                            <div className="relative ml-auto h-full w-full max-w-[min(980px,100vw)] pointer-events-none" data-tour="shipment-association">
                                <div
                                    className="absolute inset-y-0 right-0 z-20 w-full pointer-events-auto"
                                    onClick={(event) => event.stopPropagation()}
                                >
                                    <SidePanelShell
                                        title={
                                            <div className="flex min-w-0 flex-col gap-1">
                                                <span className="truncate text-sm font-black text-neutral-950 dark:text-white">
                                                    {associationContext.title}
                                                </span>
                                                <span className="truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                                                    Ordine sorgente {orderNumber || "N.D."}
                                                    {carrier ? ` · ${String(carrier).toUpperCase()}` : ""}
                                                </span>
                                            </div>
                                        }
                                        headerActions={
                                            <span className="hidden rounded-full border border-neutral-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400 sm:inline-flex">
                                                {matched ? "Correzione Matched" : "Manual match"}
                                            </span>
                                        }
                                        onClose={closeAssociation}
                                        bodyClassName="!px-0 !py-0 bg-slate-50/80 dark:bg-neutral-950"
                                        footer={
                                            // Il form monetario possiede un footer sticky dedicato; quello storico resta invariato.
                                            associationMode === "MONETARY_COMPLETION" ? undefined : (
                                            <FDBox
                                                pad="sm"
                                                className="w-full border-t border-neutral-200/80 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95"
                                                radius="none"
                                            >
                                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                    <div className="flex min-w-0 items-start gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                                                        <IoShieldCheckmarkOutline size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                                                        <span>
                                                            Prima di confermare devi visualizzare l'anteprima. Dopo il salvataggio, l'associazione non sarà reversibile da NEX.
                                                        </span>
                                                    </div>
                                                    <div className="flex shrink-0 items-center justify-end gap-2">
                                                        <FDButton
                                                            radius="md"
                                                            variant="outline"
                                                            color="light"
                                                            disabled={associating}
                                                            onClick={closeAssociation}
                                                            dataTour="shipment-association-abort"
                                                        >
                                                            Annulla
                                                        </FDButton>
                                                        <FDButton
                                                            radius="md"
                                                            color="primary"
                                                            disabled={!canAssociate}
                                                            onClick={handleAssociate}
                                                            dataTour="shipment-association-confirm"
                                                        >
                                                            {associating ? "Associazione..." : "Conferma associazione"}
                                                        </FDButton>
                                                    </div>
                                                </div>
                                            </FDBox>
                                            )
                                        }
                                    >
                                        <div className="flex h-full min-h-0 flex-col">
                                            <section data-tour="shipment-association-steps" className="border-b border-neutral-200 bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950">
                                                <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-950">
                                                                <IoGitCompareOutline size={18} />
                                                            </span>
                                                            <div>
                                                                <h3 className="text-base font-black tracking-tight text-neutral-950 dark:text-white">
                                                                    Riconciliazione manuale ordine
                                                                </h3>
                                                                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                                                    {associationContext.description}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                                        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/60">
                                                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-neutral-400">Sorgente</p>
                                                            <p className="mt-1 font-bold text-neutral-900 dark:text-neutral-100">{orderNumber || "N.D."}</p>
                                                        </div>
                                                        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/60">
                                                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-neutral-400">Corriere</p>
                                                            <p className="mt-1 font-bold text-neutral-900 dark:text-neutral-100">{carrier || "N.D."}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Gli ordini interni presentano entrambe le modalità prima dei relativi campi. */}
                                                {!matched && unmatchedType === "interno" && (
                                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                                        {/* La card storica resta selezionabile soltanto quando esiste una riga fornitore possibile. */}
                                                        <button
                                                            type="button"
                                                            disabled={!modeAvailability.rowAssociation}
                                                            onClick={() => setAssociationMode("ROW_ASSOCIATION")}
                                                            aria-pressed={associationMode === "ROW_ASSOCIATION"}
                                                            className={cx(
                                                                "rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-sky-500/50",
                                                                associationMode === "ROW_ASSOCIATION"
                                                                    ? "border-sky-400 bg-sky-50 dark:border-sky-500 dark:bg-sky-500/10"
                                                                    : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
                                                                !modeAvailability.rowAssociation && "cursor-not-allowed opacity-55",
                                                            )}
                                                        >
                                                            {/* Icona e testo rendono la modalità comprensibile anche senza colore. */}
                                                            <span className="flex items-start gap-3">
                                                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
                                                                    {/* La chiamata funzione segue la convenzione react-icons del repository. */}
                                                                    {TbPlugConnected({ size: 18, "aria-hidden": true })}
                                                                </span>
                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-black text-neutral-950 dark:text-white">Associa riga fornitore</span>
                                                                    <span className="mt-1 block text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                                                                        {associationDisabled
                                                                            ? "Non disponibile: il vettore non è configurato e non possiede righe corriere associabili."
                                                                            : "Collega l'ordine a una riga reale del report del corriere."}
                                                                    </span>
                                                                </span>
                                                            </span>
                                                        </button>
                                                        {/* La card monetaria dipende esclusivamente da flag e capability dedicata. */}
                                                        <button
                                                            type="button"
                                                            disabled={!modeAvailability.monetaryCompletion}
                                                            onClick={() => setAssociationMode("MONETARY_COMPLETION")}
                                                            aria-pressed={associationMode === "MONETARY_COMPLETION"}
                                                            data-tour="shipment-monetary-mode"
                                                            className={cx(
                                                                "rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-violet-500/50",
                                                                associationMode === "MONETARY_COMPLETION"
                                                                    ? "border-violet-400 bg-violet-50 dark:border-violet-500 dark:bg-violet-500/10"
                                                                    : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
                                                                !modeAvailability.monetaryCompletion && "cursor-not-allowed opacity-55",
                                                            )}
                                                        >
                                                            {/* L'icona documento distingue la compilazione dalla ricerca di una riga. */}
                                                            <span className="flex items-start gap-3">
                                                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                                                                    {/* La chiamata funzione mantiene compatibilità con le tipizzazioni icona correnti. */}
                                                                    {IoDocumentTextOutline({ size: 18, "aria-hidden": true })}
                                                                </span>
                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-black text-neutral-950 dark:text-white">Compila valori monetari</span>
                                                                    <span className="mt-1 block text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                                                                        Verifica o modifica TTRAS, inserisci REAL e aggiungi una motivazione se necessario.
                                                                    </span>
                                                                </span>
                                                            </span>
                                                        </button>
                                                    </div>
                                                )}

                                                {/* Gli step appartengono soltanto all'associazione con riga fornitore. */}
                                                {associationMode === "ROW_ASSOCIATION" && (
                                                    <div className="mt-3 grid gap-2 md:grid-cols-4">
                                                        {steps.map((step) => (
                                                            <StepCard key={step.id} step={step} />
                                                        ))}
                                                    </div>
                                                )}
                                            </section>

                                            {/* Il form monetario usa il proprio layout responsive e il proprio footer raggiungibile. */}
                                            {associationMode === "MONETARY_COMPLETION" && reconciliationId ? (
                                                <div className="min-h-0 flex-1 overflow-y-auto">
                                                    <ManualMonetaryCompletionForm
                                                        reconciliationId={reconciliationId}
                                                        orderNumber={orderNumber}
                                                        carrier={carrier}
                                                        competenceMonth={competenceMonth}
                                                        nolo={nolo}
                                                        ttras={ttras}
                                                        // REAL viene precompilato soltanto quando esiste già nel Matched.
                                                        real={real}
                                                        // La motivazione salvata viene riproposta e rimane modificabile come gli importi.
                                                        initialReason={reason}
                                                        // Il form adatta testi e conferma senza duplicare la logica di invio.
                                                        isEditing={matched}
                                                        expectedVersion={reconciliationVersion}
                                                        onCompleted={handleMonetaryCompleted}
                                                        onCancel={closeAssociation}
                                                    />
                                                </div>
                                            ) : associationMode === "ROW_ASSOCIATION" ? (
                                            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                                                <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
                                                    <OrderDetailsSection
                                                        unmatchedType={unmatchedType}
                                                        orderNumber={orderNumber}
                                                        openAssociationPanel={openAssociationPanel}
                                                    />

                                                    <NoticeCard
                                                        icon={<IoInformationCircleOutline size={19} />}
                                                        title="Seleziona l'ordine candidato"
                                                        description="Usa i filtri per ridurre il perimetro e seleziona solo una riga quando sei sicuro della corrispondenza funzionale."
                                                    />

                                                    <FindMatchSection
                                                        unmatchedType={unmatchedType}
                                                        selectedCarrier={carrier}
                                                        restoredSelection={selectedMatch}
                                                        onSelectionChange={setSelectedMatch}
                                                    />

                                                    <NoticeCard
                                                        icon={<IoWarningOutline size={19} />}
                                                        title="Preview obbligatoria prima del salvataggio"
                                                        description="La preview confronta i due ordini e sblocca la conferma. Dopo l'associazione manuale, l'azione sarà irreversibile da NEX."
                                                        tone="warning"
                                                    >
                                                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                            <span className="text-[11px] leading-relaxed opacity-80">
                                                                In caso di necessità, contatta{" "}
                                                                <a href="mailto:helpdesk@focelda.it" className="font-bold text-rose-600 hover:underline dark:text-rose-300">
                                                                    helpdesk@focelda.it
                                                                </a>
                                                            </span>
                                                            <FDButton
                                                                radius="md"
                                                                variant="solid"
                                                                color="purple"
                                                                size="small"
                                                                disabled={!canOpenPreview || associating}
                                                                onClick={handlePreviewClick}
                                                                dataTour="shipment-association-preview"
                                                            >
                                                                <span className="inline-flex items-center gap-2">
                                                                    <IoEyeOutline size={15} />
                                                                    Apri anteprima
                                                                </span>
                                                            </FDButton>
                                                        </div>
                                                    </NoticeCard>
                                                </div>
                                            </div>
                                            ) : (
                                                // Lo stato iniziale chiede di scegliere senza avviare implicitamente una modalità.
                                                <div className="flex min-h-0 flex-1 items-center justify-center px-5 py-8 text-center">
                                                    <div className="max-w-md rounded-2xl border border-dashed border-neutral-300 bg-white p-6 dark:border-neutral-700 dark:bg-neutral-950">
                                                        <IoGitCompareOutline size={28} className="mx-auto text-neutral-400" aria-hidden="true" />
                                                        <p className="mt-3 text-sm font-black text-neutral-950 dark:text-white">Scegli come completare l'ordine</p>
                                                        <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                                                            Seleziona una delle modalità disponibili nella parte superiore del pannello.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </SidePanelShell>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </AnimatePresence>

            <PreviewSection
                open={openPreviewPanel}
                onClose={() => setOpenPreviewPanel(false)}
                sourceOrderNumber={orderNumber}
                sourceCarrier={carrier}
                selectedMatch={selectedMatch}
                lockInteractions={lockInteractions}
            />
        </>
    );
}

export default TableOptionsMenu;
