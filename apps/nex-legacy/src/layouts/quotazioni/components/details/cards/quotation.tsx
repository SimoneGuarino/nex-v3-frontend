/**
 * Card di riepilogo della testata Quotazione.
 *
 * Contiene due superfici con lifecycle differente:
 * - Nota generale: editabile inline solo in BOZZA secondo il permesso calcolato dal controller;
 * - Finestra di validità: editing BOZZA oppure visualizzazione dello stato temporale.
 *
 * Gli hook della sezione validità vivono in un sotto-componente dedicato: preservare questa separazione evita
 * early-return prima degli hook e regressioni `react-hooks/rules-of-hooks` durante il caricamento asincrono.
 */

import React from "react";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { QuotazioneDTO, STATE_COLOR_STYLES } from "layouts/quotazioni/types/quotations";
import { motion, AnimatePresence } from "framer-motion";

import { ConvertToReadableString, CopyToClipboard } from "utils";

// Icons
import { BsBoxSeam } from "react-icons/bs";
import { IoCopyOutline } from "react-icons/io5";
import { FiChevronDown, FiChevronUp, FiEdit3, FiX } from "react-icons/fi";
import { PiInvoiceLight } from "react-icons/pi";

import { MdEuro, MdOutlineStickyNote2, MdOutlineSwapHoriz } from "react-icons/md";
import { UserAvatar } from "examples/Navbars/components/userInfo";
import { toLocalDateTimeInputValue } from "utils/date/getDate";
import { useNavigate } from "react-router-dom";

const BsBoxSeamIcon = BsBoxSeam as React.FC<{ size?: number; className?: string }>;
const IoCopyOutlineIcon = IoCopyOutline as React.FC<{ size?: number; className?: string }>;
const FiChevronDownIcon = FiChevronDown as React.FC<{ size?: number; className?: string }>;
const FiChevronUpIcon = FiChevronUp as React.FC<{ size?: number; className?: string }>;
const FiEdit3Icon = FiEdit3 as React.FC<{ size?: number; className?: string }>;
const FiXIcon = FiX as React.FC<{ size?: number; className?: string }>;
const MdEuroIcon = MdEuro as React.FC<{ size?: number; className?: string }>;
const MdOutlineStickyNote2Icon = MdOutlineStickyNote2 as React.FC<{ size?: number; className?: string }>;
const MdOutlineSwapHorizIcon = MdOutlineSwapHoriz as React.FC<{ size?: number; className?: string }>;
const PiInvoiceLightIcon = PiInvoiceLight as React.FC<{ size?: number; className?: string }>;


// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————
type QuotationDetailsCardProps = {
    quotation: QuotazioneDTO | null;
    prog_num?: number;
    /** true se l'utente può vedere valori economici (buyer/admin/dev) */
    isAdmin?: boolean;
    /** true se l'utente è un agente */
    isAgent?: boolean;
    /** callback per aprire il pannello Ok Links */
    setOpenOkLinksPanel: (open: boolean) => void;
    /** callback per aggiornare i dati degli Ok Links */
    fetchQuotationOkLinks: () => void;
    /** totale netto o lordo corrente della quotazione */
    totalAmount?: number | null;

    /** stato di loading per azioni asincrone (es. aggiornamento finestra di validità) */
    loading: {
        [key: string]: boolean | Map<string, boolean>;
    };
    setLoading: React.Dispatch<React.SetStateAction<{ [key: string]: boolean | Map<string, boolean> }>>;

    /**
     * Callback opzionale: salva la finestra di validità.
     * IMPORTANTISSIMO:
     * - In questo componente l'utente può modificare SOLO la data FINE.
     * - La data INIZIO è sempre read-only (deriva dal backend o da automazioni).
     * - Il formato atteso è "YYYY-MM-DD" (coerente con input type=date).
     *
     * In BOZZA, al click su "Salva" verrà chiamata con:
     *   { fine: "YYYY-MM-DD" | undefined }
     */
    onUpdateValidityWindow?: (range: { fine?: string; reason?: string }) => Promise<void> | void;

    /** Abilita l'editing ordinario della validità esclusivamente in BOZZA. */
    canEditDraftValidity?: boolean;

    /**
     * La nota generale è modificabile esclusivamente in BOZZA dal requester
     * oppure da Admin/Dev autorizzati. Il flag viene deciso dal parent: la card
     * rimane presentation-only e non contiene logica ruoli/permessi.
     */
    canEditGeneralNote?: boolean;
    onUpdateGeneralNote?: (note: string) => Promise<void>;
};

// ——————————————————————————————————————————————————————————
// HELPERS
// ——————————————————————————————————————————————————————————
// formatter minimale, stesso stile del pannello prodotto
function formatDecimal(val?: string | number | null): string {
    if (val === undefined || val === null) return "-";
    const num = typeof val === "string" ? Number(val.replace(",", ".")) : Number(val);
    if (Number.isNaN(num)) return String(val);
    return num.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/** Converte in data leggibile (it-IT) oppure null. */
function toHumanDate(v: unknown): string | null {
    if (!v) return null;
    const d = v instanceof Date ? v : new Date(v as any);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString("it-IT");
};

function startOfDayLocal(d: Date) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
};

/**
 * Riga informativa (label + value) per evitare ripetizioni nel render.
 * - Memo: riduce re-render inutili quando cambiano solo alcune parti.
 */
const InfoRow = React.memo(function InfoRow(props: {
    label: string;
    children: React.ReactNode;
    className?: string;
    tooltip?: string;
}) {
    return (
        <div className={props.className ?? ""} data-tooltip-content={props.tooltip} data-tooltip-id="general-quotations-tooltip">
            <span className="text-xs text-neutral-400 dark:text-neutral-700">{props.label} </span>
            <span className="text-neutral-700 dark:text-neutral-300">{props.children}</span>
        </div>
    );
});


type ValidityWindowSectionProps = {
    quotation: QuotazioneDTO;
    isMepa: boolean;
    canEditDraftValidity: boolean;
    loading: QuotationDetailsCardProps["loading"];
    setLoading: QuotationDetailsCardProps["setLoading"];
    onUpdateValidityWindow?: QuotationDetailsCardProps["onUpdateValidityWindow"];
};

/**
 * Sezione autonoma per la finestra di validità.
 *
 * La separazione non è soltanto organizzativa: garantisce che gli hook relativi
 * all'editing della validità appartengano a un componente con un proprio ciclo
 * di rendering e vengano sempre invocati nello stesso ordine. La card padre può
 * quindi decidere liberamente se renderizzare/null senza rendere condizionali
 * gli hook della validità.
 */
/**
 * Sotto-componente dedicato alla validità per mantenere stabile l'ordine degli hook della card principale.
 * Calcola solamente presentazione/editabilità; la mutation e le regole di proroga restano nel controller/backend.
 */
const ValidityWindowSection = React.memo(function ValidityWindowSection({
    quotation,
    isMepa,
    canEditDraftValidity,
    loading,
    setLoading,
    onUpdateValidityWindow,
}: ValidityWindowSectionProps) {
    const rawValidFrom = (quotation as any)?.finestraValidita?.inizio;
    const rawValidTo = (quotation as any)?.finestraValidita?.fine;
    const initialEnd = toLocalDateTimeInputValue(rawValidTo);

    const [editMode, setEditMode] = React.useState<boolean>(false);
    const [validEnd, setValidEnd] = React.useState<string | undefined>(initialEnd);
    const hasUserEditedEndRef = React.useRef(false);

    React.useEffect(() => {
        if (!hasUserEditedEndRef.current) {
            setValidEnd(initialEnd);
        }
    }, [initialEnd]);

    React.useEffect(() => {
        if (!canEditDraftValidity && editMode) {
            setEditMode(false);
            hasUserEditedEndRef.current = false;
            setValidEnd(initialEnd);
        }
    }, [canEditDraftValidity, editMode, initialEnd]);

    const onSaveValidityEnd = React.useCallback(async () => {
        if (!onUpdateValidityWindow) return;
        if (validEnd === initialEnd) return;

        try {
            setLoading((prev) => ({ ...prev, change_validity_window: true }));
            await onUpdateValidityWindow({ fine: validEnd });
            hasUserEditedEndRef.current = false;
            setEditMode(false);
        } catch {
            // Il parent mostra il feedback applicativo; teniamo aperto l'editor
            // per non perdere la data selezionata in caso di errore/concorrenza.
        } finally {
            setLoading((prev) => ({ ...prev, change_validity_window: false }));
        }
    }, [onUpdateValidityWindow, validEnd, initialEnd, setLoading]);

    const shouldShowValidityBox = isMepa || Boolean(rawValidFrom || rawValidTo);
    if (!shouldShowValidityBox) return null;

    const validFromHuman = toHumanDate(rawValidFrom);
    const validToHuman = toHumanDate(rawValidTo);
    const endDirty = validEnd !== initialEnd;

    let isValidDate = true;
    if (validEnd) {
        const today = startOfDayLocal(new Date());
        const selectedDate = startOfDayLocal(new Date(validEnd));
        isValidDate = selectedDate.getTime() > today.getTime();
    }

    return (
        <div className="relative mt-2 rounded-2xl border border-neutral-200/70 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                        Finestra di validità
                    </div>
                    <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                        {isMepa ? (
                            <>
                                Obbligatoria per <span className="font-semibold">MEPA</span>.
                            </>
                        ) : (
                            <>Opzionale (solo se impostata).</>
                        )}
                    </div>
                </div>

                {(isMepa && !rawValidTo) && (
                    <span
                        className={[
                            "shrink-0 inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm",
                            "border-amber-200 text-amber-800 bg-amber-50/70",
                            "dark:border-amber-500/20 dark:text-amber-200 dark:bg-amber-500/10",
                        ].join(" ")}
                    >
                        Da completare
                    </span>
                )}
            </div>

            {canEditDraftValidity && (
                <FDButton
                    variant="outline"
                    color={editMode ? "primary" : "neutral"}
                    size="xs"
                    onClick={(e) => {
                        e.stopPropagation();
                        setEditMode((current) => !current);
                    }}
                    className="mt-2 rounded-xl absolute top-3 right-3"
                    data-tooltip-id="general-quotations-tooltip"
                    data-tooltip-content="Modifica la data fine della finestra di validità della bozza"
                >
                    Modifica
                </FDButton>
            )}

            {!editMode && (
                <div className="mt-3 text-sm text-neutral-700 dark:text-neutral-200 space-y-1">
                    <div>
                        <span className="font-medium">Inizio:</span>{" "}
                        <span className="text-neutral-700 dark:text-neutral-300">{validFromHuman ?? "N/A"}</span>
                    </div>
                    <div>
                        <span className="font-medium">Fine:</span>{" "}
                        <span className="text-neutral-700 dark:text-neutral-300">{validToHuman ?? "N/A"}</span>
                    </div>
                </div>
            )}

            {(editMode && canEditDraftValidity) && (
                <div className="mt-3">
                    <div className="text-sm text-neutral-700 dark:text-neutral-200">
                        <span className="font-medium">Inizio:</span>{" "}
                        <span className="text-neutral-700 dark:text-neutral-300">{validFromHuman ?? "N/A"}</span>
                    </div>

                    <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                        <FDDate
                            type="datetime-local"
                            size="sm"
                            label="Fine validità"
                            value={toLocalDateTimeInputValue(validEnd) ?? undefined}
                            onChange={(v) => {
                                hasUserEditedEndRef.current = true;
                                setValidEnd(v ? new Date(v).toISOString() : "");
                            }}
                            radius="xl"
                            variant="outline"
                            color="neutral"
                            disabled={loading.change_validity_window as boolean}
                            helperText={isMepa ? "Seleziona la data di scadenza della gara." : "Opzionale."}
                            className="w-full"
                        />
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2">
                        <FDButton
                            variant="outline"
                            size="sm"
                            disabled={!endDirty || loading.change_validity_window as boolean}
                            onClick={(e) => {
                                e.stopPropagation();
                                hasUserEditedEndRef.current = false;
                                setValidEnd(initialEnd);
                            }}
                            data-tooltip-id="general-quotations-tooltip"
                            data-tooltip-content="Resetta lo stato di validità"
                            className="rounded-xl"
                        >
                            Reset
                        </FDButton>

                        <FDButton
                            variant="solid"
                            color="primary"
                            size="sm"
                            disabled={!onUpdateValidityWindow || !endDirty || loading.change_validity_window as boolean || !isValidDate}
                            onClick={(e) => {
                                e.stopPropagation();
                                void onSaveValidityEnd();
                            }}
                            loading={loading.change_validity_window as boolean}
                            className="rounded-xl"
                            data-tooltip-id="general-quotations-tooltip"
                            data-tooltip-content={!isValidDate ? "La data di fine deve essere sempre più grande della data attuale di almeno 1 giorno" : "Salva la data"}
                        >
                            {loading.change_validity_window as boolean ? "Salvataggio..." : "Salva"}
                        </FDButton>
                    </div>
                </div>
            )}
        </div>
    );
});


// ——————————————————————————————————————————————————————————
// COMPONENT
// ——————————————————————————————————————————————————————————
export default function QuotationDetailsCard({
    quotation,
    isAdmin,
    totalAmount,
    prog_num,
    loading,
    setLoading,
    setOpenOkLinksPanel,
    fetchQuotationOkLinks,
    onUpdateValidityWindow,
    canEditDraftValidity = false,
    canEditGeneralNote = false,
    onUpdateGeneralNote,
}: QuotationDetailsCardProps) {
    const [isOpen, setIsOpen] = React.useState<boolean>(true);
    const [isEditingGeneralNote, setIsEditingGeneralNote] = React.useState<boolean>(false);
    const navigate = useNavigate();
    const [generalNoteDraft, setGeneralNoteDraft] = React.useState<string>(quotation?.note ?? "");

    // ——————————————————————————————————————————————————————————
    // FLAGS
    // ——————————————————————————————————————————————————————————
    const isMepa = (quotation as any)?.tipologia === "MEPA";
    const delegationContext = quotation?.delegationContext;
    const isDraftQuotation = quotation?.stato === "BOZZA";
    const isGeneralNoteSaving = Boolean(loading?.update_general_note);
    const normalizedCurrentNote = (quotation?.note ?? "").trim();
    const normalizedDraftNote = generalNoteDraft.trim();
    const isGeneralNoteDirty = normalizedDraftNote !== normalizedCurrentNote;

    React.useEffect(() => {
        if (!isEditingGeneralNote) {
            setGeneralNoteDraft(quotation?.note ?? "");
        }
    }, [quotation?.note, isEditingGeneralNote]);

    React.useEffect(() => {
        // Se lo stato cambia mentre l'editor è aperto, chiudiamo l'editing.
        // Il backend applica comunque la stessa guard atomica su BOZZA.
        if (!isDraftQuotation && isEditingGeneralNote) {
            setIsEditingGeneralNote(false);
            setGeneralNoteDraft(quotation?.note ?? "");
        }
    }, [isDraftQuotation, isEditingGeneralNote, quotation?.note]);

    const handleCancelGeneralNote = React.useCallback(() => {
        if (isGeneralNoteSaving) return;
        setGeneralNoteDraft(quotation?.note ?? "");
        setIsEditingGeneralNote(false);
    }, [isGeneralNoteSaving, quotation?.note]);

    const handleSaveGeneralNote = React.useCallback(async () => {
        if (!onUpdateGeneralNote || !canEditGeneralNote || !isDraftQuotation) return;
        if (!isGeneralNoteDirty || isGeneralNoteSaving) return;

        try {
            await onUpdateGeneralNote(generalNoteDraft);
            setIsEditingGeneralNote(false);
        } catch {
            // Il controller/hook mostra già il feedback applicativo.
            // Manteniamo l'editor aperto per non perdere il testo inserito.
        }
    }, [
        onUpdateGeneralNote,
        canEditGeneralNote,
        isDraftQuotation,
        isGeneralNoteDirty,
        isGeneralNoteSaving,
        generalNoteDraft,
    ]);




    // ——————————————————————————————————————————————————————————
    // UI DATA
    // ——————————————————————————————————————————————————————————
    const sourceTenderId = quotation?.integration?.mepa?.tenderId
        ?? quotation?.integration?.mepa?.sourceNavigation?.tenderId
        ?? null;
    const updatedAt = quotation?.updated_at ? new Date(quotation.updated_at).toLocaleDateString() : "-";
    const createdAt = quotation?.created_at ? new Date(quotation.created_at).toLocaleDateString() : "-";

    // Codice business leggibile: 1 -> 0001, 25 -> 0025, 2345 -> 2345.
    // Non sostituisce l'_id Mongo, che resta l'identificativo tecnico.
    const progressiveCode = typeof prog_num === "number"
        ? String(prog_num).padStart(4, "0")
        : "-";


    const statoColor = quotation ? STATE_COLOR_STYLES[quotation.stato] : undefined;

    if (!quotation) return null;

    /**
     * BUGFIX LEGACY QUOTAZIONI (FE):
     * Alcune quotazioni vecchie non hanno il nodo `extra`.
     * In precedenza il JSX leggeva `quotation.extra.type` dentro una condizione con `&&` e `||`.
     * Con quella combinazione, una parte della condizione veniva valutata comunque e causava:
     * "Cannot read properties of undefined (reading 'type')".
     *
     * Soluzione:
     * - Normalizziamo qui i riferimenti a `extra` con fallback sicuri.
     * - Da questo punto in poi il rendering usa SOLO queste variabili, evitando accessi diretti non protetti.
     * - Risultato: nessun crash su dati legacy, UI stabile anche con payload incompleti.
     */
    const extraType = quotation.extra?.type;
    const extraDetails = quotation.extra?.details ?? {};
    const hasExtraTypeFields = Boolean(
        extraType?.CIG || extraType?.RDO || extraType?.ACCORDO_QUADRO
    );
    const hasExtraDetails = Object.keys(extraDetails).length > 0;
    const hasAnyExtraSection = hasExtraTypeFields || hasExtraDetails;

    return (
        <FDBox
            variant="soft"
            color="light"
            radius="md"
            shadow="sm"
            pad="lg"
            className={[
                "relative flex flex-col",
                "bg-white/90 dark:bg-neutral-900/80",
                "border border-black/5 dark:border-white/10",
                "backdrop-blur supports-[backdrop-filter]:backdrop-blur",
                "transition-colors duration-200",
            ].join(" ")}
        >
            {/* HEADER - sempre visibile */}
            {sourceTenderId ? (
                <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900/50 dark:bg-violet-950/20">
                    <p className="text-sm text-purple-800 dark:text-white">Quotazione creata dal Tender Assistant MEPA.</p>
                    <FDButton
                        color="secondary"
                        onClick={() => navigate(`/commerciale/gare_mepa_ai/${encodeURIComponent(sourceTenderId)}`)}
                    >
                        Vai alla gara
                    </FDButton>
                </div>
            ) : null}
            {delegationContext ? (
                <div className="mb-3 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        <MdOutlineSwapHorizIcon size={18} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                            Quotazione creata in sostituzione
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-amber-800/90 dark:text-amber-300/90">
                            {delegationContext.delegateDisplayName ?? "Il sostituto"} ha creato questa pratica per conto di {delegationContext.principalDisplayName ?? "commerciale titolare"}.
                            {delegationContext.capturedAt ? ` Operazione registrata il ${toHumanDate(delegationContext.capturedAt) ?? "-"}.` : ""}
                        </p>
                    </div>
                </div>
            ) : null}
            <div
                className="flex items-start justify-between gap-4 cursor-pointer select-none"
                onClick={() => setIsOpen((prev) => !prev)}
            >
                <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <BsBoxSeamIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-300" />
                        <h3 className="text-[11px] uppercase tracking-[0.16em] text-neutral-400">Dettagli Quotazione</h3>
                    </div>

                    {/* Totale quotazione – solo buyer/admin/dev */}
                    {isAdmin && typeof totalAmount === "number" && (
                        <motion.div
                            layout
                            className="inline-flex items-center gap-2 rounded-full mt-2 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700 px-3 py-[4px] shadow-sm"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 0.61, 0.36, 1] }}
                        >
                            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-300">
                                Potenziale Totale Quotazione
                            </span>
                            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-700 dark:text-emerald-200">
                                <MdEuroIcon className="opacity-80" />
                                {formatDecimal(totalAmount)}
                            </span>
                        </motion.div>
                    )}

                    {/* Badge tipologia + stato */}
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span
                            className="px-3 py-0.5 rounded-md text-[11px] font-medium bg-orange-400 text-white"
                            data-tooltip-id="general-quotations-tooltip"
                            data-tooltip-content="Tipologia della quotazione"
                        >
                            {quotation.tipologia}
                        </span>

                        {/*
                          Tour quotazioni:
                          - durante il flusso normale puntiamo lo step "Stato quotazione" al badge stato;
                          - quando la fake quotazione arriva a `OK`, lo stesso badge diventa il target
                            dello step finale "Quotazione chiusa".
                          Così `quotazioni-end` ha sempre un nodo reale nel DOM anche dopo backward/remount.
                        */}
                        <span
                            data-tour={quotation.stato === "OK" ? "quotazioni-end" : "quotazioni-details-status"}
                            className={[
                                "px-3 py-0.5 rounded-md text-[11px] font-medium",
                                statoColor ? `${statoColor.bg} ${statoColor.text}` : "bg-slate-500 text-white",
                            ].join(" ")}
                            data-tooltip-id="general-quotations-tooltip"
                            data-tooltip-content="Stato della quotazione"
                        >
                            {quotation.stato}
                        </span>

                        <span className="text-[10px] text-neutral-500">
                            Aggiornato il <span className="text-neutral-800 dark:text-neutral-200">{updatedAt}</span>
                        </span>
                    </div>
                </div>

                {/* Toggle button */}
                <FDIconButton
                    size="small"
                    dataTooltipId="general-quotations-tooltip"
                    dataTooltipContent={isOpen ? "Nascondi dettagli quotazione" : "Mostra dettagli quotazione"}
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsOpen((prev) => !prev);
                    }}
                    className="shrink-0 mt-1"
                    icon={
                        isOpen ? (
                            <FiChevronUpIcon className="transition-transform duration-150" />
                        ) : (
                            <FiChevronDownIcon className="transition-transform duration-150" />
                        )
                    }
                />
            </div>

            {/* CONTENUTO COLLASSABILE */}
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        key="quotation-details"
                        initial={{ height: 0, opacity: 0, y: -4 }}
                        animate={{ height: "auto", opacity: 1, y: 0 }}
                        exit={{ height: 0, opacity: 0, y: -4 }}
                        transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
                        className="overflow-hidden"
                    >
                        <FDBox variant="ghost" className="mt-3 text-sm space-y-2">
                            <InfoRow label="Titolo:">{quotation.titolo || "N/A"}</InfoRow>
                            <InfoRow label="Stato:">{quotation.stato}</InfoRow>

                            {/*
                              Nota generale: in BOZZA è uno spazio operativo di primo livello,
                              distinto dalle note/eventi delle singole righe prodotto.
                              Dopo l'apertura resta visibile ma diventa read-only.
                            */}
                            <section
                                className={[
                                    "mt-3 rounded-2xl border p-3.5 transition-colors",
                                    isDraftQuotation
                                        ? "border-sky-200 bg-sky-50/80 dark:border-sky-900/60 dark:bg-sky-950/20"
                                        : "border-neutral-200 bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-950/30",
                                ].join(" ")}
                                aria-label="Nota generale della richiesta"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <div
                                            className={[
                                                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                                                isDraftQuotation
                                                    ? "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-200"
                                                    : "bg-neutral-200/70 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
                                            ].join(" ")}
                                        >
                                            <MdOutlineStickyNote2Icon size={18} />
                                        </div>

                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                                                    Nota generale della richiesta
                                                </h4>
                                                {isDraftQuotation && (
                                                    <span className="rounded-full border border-sky-200 bg-white/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
                                                        Modificabile in bozza
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                                                {isDraftQuotation
                                                    ? "Aggiungi il contesto generale che i buyer devono conoscere prima dell'apertura della quotazione."
                                                    : "Contesto generale definito durante la preparazione della quotazione."}
                                            </p>
                                        </div>
                                    </div>

                                    {canEditGeneralNote && normalizedCurrentNote && !isEditingGeneralNote && (
                                        <FDIconButton
                                            size="small"
                                            icon={<FiEdit3Icon size={17} />}
                                            onClick={() => setIsEditingGeneralNote(true)}
                                            dataTooltipContent={normalizedCurrentNote ? "Modifica nota generale" : "Aggiungi nota generale"}
                                            dataTooltipId="general-quotations-tooltip"
                                            className="shrink-0"
                                        />
                                    )}
                                </div>

                                <AnimatePresence mode="wait" initial={false}>
                                    {isEditingGeneralNote && canEditGeneralNote ? (
                                        <motion.div
                                            key="general-note-editor"
                                            initial={{ opacity: 0, y: -4 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -4 }}
                                            transition={{ duration: 0.16 }}
                                            className="mt-4"
                                        >
                                            <FDTextArea
                                                value={generalNoteDraft}
                                                onChange={(event) => setGeneralNoteDraft(event.target.value)}
                                                placeholder="Es. contesto della richiesta, vincoli generali, indicazioni utili per i buyer..."
                                                maxLength={2000}
                                                showCount
                                                autoResize
                                                rows={4}
                                                size="sm"
                                                radius="xl"
                                                fullWidth
                                                disabled={isGeneralNoteSaving}
                                                loading={isGeneralNoteSaving}
                                                helperText="Questa nota è generale alla quotazione e non sostituisce le richieste descrittive sui prodotti non presenti a catalogo."
                                                className="bg-white dark:bg-neutral-900"
                                            />

                                            <div className="mt-3 flex flex-wrap justify-end gap-2">
                                                <FDButton
                                                    variant="text"
                                                    color="neutral"
                                                    size="small"
                                                    icon={<FiXIcon size={16} />}
                                                    disabled={isGeneralNoteSaving}
                                                    onClick={handleCancelGeneralNote}
                                                >
                                                    Annulla
                                                </FDButton>
                                                <FDButton
                                                    color="primary"
                                                    size="small"
                                                    disabled={!isGeneralNoteDirty || isGeneralNoteSaving}
                                                    loading={isGeneralNoteSaving}
                                                    onClick={handleSaveGeneralNote}
                                                >
                                                    {normalizedDraftNote ? "Salva nota" : "Rimuovi nota"}
                                                </FDButton>
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="general-note-readonly"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.14 }}
                                            className={[
                                                "mt-3 rounded-xl border px-3 py-2.5 text-sm leading-6",
                                                normalizedCurrentNote
                                                    ? "border-black/5 bg-white/80 text-neutral-700 dark:border-white/10 dark:bg-neutral-900/60 dark:text-neutral-200"
                                                    : "border-dashed border-neutral-300 bg-white/40 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-400",
                                            ].join(" ")}
                                        >
                                            {normalizedCurrentNote ? (
                                                normalizedCurrentNote
                                            ) : canEditGeneralNote ? (
                                                <div className="flex flex-col gap-2">
                                                    <span>Nessuna nota generale inserita. Aggiungi il contesto utile ai buyer prima dell'apertura.</span>
                                                    <FDButton
                                                        variant="soft"
                                                        color="primary"
                                                        size="small"
                                                        icon={<FiEdit3Icon size={16} />}
                                                        className="self-start"
                                                        onClick={() => setIsEditingGeneralNote(true)}
                                                    >
                                                        Aggiungi nota
                                                    </FDButton>
                                                </div>
                                            ) : (
                                                "Nessuna nota generale inserita."
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </section>

                            {/* Codice quotazione + copia */}
                            <div className="flex items-center gap-2">
                                {/* <InfoRow label="ID:" tooltip={`Codice univoco assegnato alla quotazione ${quotationId}`}>#{quotationId.slice(0, 8) + "..."}</InfoRow> */}
                                <InfoRow label="ID Progressivo:" tooltip={`Codice univoco progressivo assegnato alla quotazione ${progressiveCode}.`}>
                                    {progressiveCode}
                                </InfoRow>

                                <FDIconButton
                                    size="small"
                                    icon={<IoCopyOutlineIcon size={18} />}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        CopyToClipboard(String(progressiveCode));
                                    }}
                                    className="inline-flex"
                                    dataTooltipContent="Copia codice"
                                    dataTooltipId="general-quotations-tooltip"
                                />
                            </div>

                            {quotation.final_outcome && quotation.final_outcome.ok_links_stats && quotation.final_outcome.ok_links_stats.links_count && (
                                <div className="flex items-center gap-2">
                                    <InfoRow label="FB & OC inseriti:" tooltip={`Il Commerciale ha inserito ${quotation.final_outcome.ok_links_stats.links_count} FB & OC.`}>
                                        {quotation.final_outcome.ok_links_stats.links_count}
                                    </InfoRow>

                                    <FDIconButton
                                        size="small"
                                        icon={<PiInvoiceLightIcon size={20} />}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenOkLinksPanel(true);
                                            fetchQuotationOkLinks();
                                        }}
                                        className="inline-flex"
                                        dataTooltipContent="Apri il dettaglio dei prodotti collegati a OC/FB"
                                        dataTooltipId="general-quotations-tooltip"
                                    />
                                </div>
                            )}

                            {quotation.agente && Object.keys(quotation.agente).length > 0 && (
                                <div className="text-xs border border-dashed border-gray-700 p-2 rounded space-y-2"
                                    data-tooltip-id="general-quotations-tooltip"
                                    data-tooltip-content="Agente che ha creato la quotazione"
                                >
                                    <p>Agente creatore della quotazione:</p>
                                    <div className="flex gap-2 items-center">
                                        <UserAvatar
                                            userId={quotation.agenteId}
                                            profileSourceLabel="dettaglio quotazione"
                                            src={quotation.agente?.immagini?.avatar || ""}
                                            cover={{
                                                src: quotation.agente?.immagini?.cover || "",
                                                active: true,
                                            }}
                                            name={quotation.agente?.nome || "Sconosciuto"}
                                            cognome={quotation.agente?.cognome || ""}
                                        />
                                        <div>
                                            <p className="">
                                                {quotation.agente?.nome || "Sconosciuto"} {quotation.agente?.cognome || ""}
                                            </p>
                                            <p className="text-neutral-500">
                                                {quotation.agente?.username}
                                            </p>
                                        </div>

                                    </div>
                                </div>
                            )}

                            {/* Finestra di validità: isolata in un componente dedicato per
                                garantire l'ordine invariabile degli hook React. */}
                            <ValidityWindowSection
                                quotation={quotation}
                                isMepa={isMepa}
                                canEditDraftValidity={canEditDraftValidity}
                                loading={loading}
                                setLoading={setLoading}
                                onUpdateValidityWindow={onUpdateValidityWindow}
                            />

                            {hasAnyExtraSection && <div className="mt-6 flex gap-1 flex-col">
                                <span className="text-[11px] uppercase tracking-[0.16em] text-neutral-400">Dettagli extra:</span>

                                {hasExtraTypeFields && <div>
                                    {extraType?.CIG && <InfoRow label="CIG:">{extraType?.CIG || "N/A"}</InfoRow>}
                                    {extraType?.RDO && <InfoRow label="RDO:">{extraType?.RDO || "N/A"}</InfoRow>}
                                    {extraType?.ACCORDO_QUADRO && <InfoRow label="Accordo Quadro:">{extraType?.ACCORDO_QUADRO || "N/A"}</InfoRow>}
                                </div>}

                                {
                                    Object.keys(extraDetails).map((key) => {
                                        return (
                                            <InfoRow key={key} label={`${ConvertToReadableString(key)}:`}>
                                                {String((extraDetails as any)[key])}
                                            </InfoRow>
                                        );
                                    })
                                }

                            </div>}

                            {/*(((quotation.extra && (
                                Object.keys(quotation.extra.details || {}).length > 0)
                                || (quotation.extra?.type && (quotation.extra.type?.CIG || quotation.extra.type?.RDO || quotation.extra.type?.ACCORDO_QUADRO))
                            ))) && <div className="mt-6 flex gap-1 flex-col">
                                    <span className="text-[11px] uppercase tracking-[0.16em] text-neutral-400">Dettagli extra:</span>

                                    {(quotation.extra?.type && (quotation.extra.type?.CIG || quotation.extra.type?.RDO || quotation.extra.type?.ACCORDO_QUADRO)) && <div>
                                        {quotation.extra.type?.CIG && <InfoRow label="CIG:">{quotation.extra.type?.CIG || "N/A"}</InfoRow>}
                                        {quotation.extra.type?.RDO && <InfoRow label="RDO:">{quotation.extra.type?.RDO || "N/A"}</InfoRow>}
                                        {quotation.extra.type?.ACCORDO_QUADRO && <InfoRow label="Accordo Quadro:">{quotation.extra.type?.ACCORDO_QUADRO || "N/A"}</InfoRow>}
                                    </div>}

                                    {
                                        Object.keys(quotation.extra.details || {}).map((key) => {
                                            return (
                                                <InfoRow key={key} label={`${ConvertToReadableString(key)}:`}>
                                                    {String((quotation.extra.details as any)[key])}
                                                </InfoRow>
                                            );
                                        })
                                    }

                                </div>*/
                            }

                            <div className="pt-1 flex items-center justify-between gap-2">
                                <span className="text-[11px] text-neutral-500">
                                    Creato il <span className="text-neutral-800 dark:text-neutral-200">{createdAt}</span>
                                </span>

                                {isAdmin && typeof totalAmount === "number" && (
                                    <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                                        Valore attuale: <span className="font-semibold">{formatDecimal(totalAmount)} €</span>
                                    </span>
                                )}
                            </div>
                        </FDBox>
                    </motion.div>
                )}
            </AnimatePresence>
        </FDBox>
    );
}
