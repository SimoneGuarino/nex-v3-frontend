import React, { useEffect, useMemo, useState } from "react";
import { FaRegBuilding as FiBuildingRaw, } from "react-icons/fa";
import {
    FiAlertTriangle as FiAlertTriangleRaw,
    FiCheckCircle as FiCheckCircleRaw,
    FiFileText as FiFileTextRaw,
    FiHash as FiHashRaw,
    FiXCircle as FiXCircleRaw,
} from "react-icons/fi";
import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { formatISODate, toLocalDateTimeInputValue } from "utils/date/getDate";
import type {
    TenderQuoteCreateOverrides,
    TenderQuoteHandoff,
} from "../../types";

const FiAlertTriangle = FiAlertTriangleRaw as React.FC<{ className?: string }>;
const FiBuilding = FiBuildingRaw as React.FC<{ className?: string }>;
const FiCheckCircle = FiCheckCircleRaw as React.FC<{ className?: string }>;
const FiFileText = FiFileTextRaw as React.FC<{ className?: string }>;
const FiHash = FiHashRaw as React.FC<{ className?: string }>;
const FiXCircle = FiXCircleRaw as React.FC<{ className?: string }>;

type Props = {
    open: boolean;
    handoffPreview: TenderQuoteHandoff | null;
    loading?: boolean;
    error?: string | null;
    onClose: () => void;
    onSubmit: (overrides: TenderQuoteCreateOverrides) => Promise<void> | void;
};

type DialogFormState = {
    titolo: string;
    note: string;
    dateTo: string;
    extra: TenderQuoteCreateOverrides["extra"];
};

/** Restituisce la mezzanotte locale di domani nel formato accettato dal date picker. */
function getTomorrowLocalDateTimeInput(): string {
    // Partiamo dall'orario locale per rispettare il giorno visualizzato nel browser dell'utente.
    const tomorrow = new Date();
    // Il requisito permette la creazione soltanto a partire dal giorno successivo.
    tomorrow.setDate(tomorrow.getDate() + 1);
    // La mezzanotte rende valido qualunque orario selezionato nel corso di domani.
    tomorrow.setHours(0, 0, 0, 0);
    // Componiamo il valore senza conversione UTC, che potrebbe spostare il giorno nel date picker.
    const year = tomorrow.getFullYear();
    // Il mese del Date è zero-based e deve essere sempre rappresentato con due cifre.
    const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
    // Anche il giorno viene normalizzato a due cifre per il formato datetime-local.
    const day = String(tomorrow.getDate()).padStart(2, "0");
    // La soglia minima coincide con l'inizio del giorno successivo.
    return `${year}-${month}-${day}T00:00`;
}

/** Verifica la scadenza rispetto all'inizio del giorno successivo in ora locale. */
function getDeadlineValidationError(value: string): string | null {
    if (!String(value ?? "").trim()) {
        return "Indica la scadenza della quotazione prima di continuare.";
    }

    const selectedDeadline = new Date(value);
    const minimumDeadline = new Date(getTomorrowLocalDateTimeInput());

    if (Number.isNaN(selectedDeadline.getTime()) || selectedDeadline.getTime() < minimumDeadline.getTime()) {
        return "La scadenza deve essere successiva di almeno un giorno rispetto a oggi.";
    }

    return null;
}

/**
 * Precompila sempre la scadenza quotazione con la scadenza ufficiale della gara.
 *
 * Se la gara e' storica e la data e' gia' trascorsa, il valore resta visibile
 * come riferimento sorgente ma la validazione richiede all'utente di aggiornarlo
 * prima della creazione della bozza.
 */
function getInitialQuotationDeadline(value?: string | null): string {
    const raw = String(value ?? "").trim();
    if (!raw) return "";

    const candidate = new Date(raw);
    if (Number.isNaN(candidate.getTime())) return "";

    return candidate.toISOString();
}

/**
 * Crea il prefill dei campi MEPA riusando la stessa semantica del modulo Quotazioni.
 *
 * In questo modo la modale bridge parla lo stesso "dialetto" del dominio
 * quotazioni: stessi campi, stesso shape `extra`, stessi valori MEPA.
 */
function createInitialOverrides(handoffPreview: TenderQuoteHandoff): DialogFormState {
    const typeValue = handoffPreview.rdo
        ? "RDO"
        : handoffPreview.cig
            ? "CIG"
            : handoffPreview.isAccordoQuadro
                ? "ACCORDO_QUADRO"
                : "ND";

    return {
        titolo: String(handoffPreview.title ?? "").trim(),
        note: "",
        dateTo: getInitialQuotationDeadline(handoffPreview.deadlineAt),
        extra: {
            isEndUser: false,
            type: {
                value: typeValue,
                CIG: String(handoffPreview.cig ?? ""),
                RDO: String(handoffPreview.rdo ?? ""),
                ACCORDO_QUADRO: String(handoffPreview.accordoQuadro ?? ""),
                isAccordoQuadro: handoffPreview.isAccordoQuadro,
            },
            details: {
                nome: String(handoffPreview.ente ?? handoffPreview.title ?? ""),
                partitaIva: "",
                riferimento: "",
                telefono: "",
                email: "",
                sedeLegale: "",
            },
        },
    };
}

/**
 * Pulisce i valori vuoti prima di inviare la richiesta di creazione.
 *
 * Questo riduce rumore nella request e lascia al backend soltanto le scelte
 * realmente confermate dall'utente nella modale.
 */
function sanitizeOverrides(formState: DialogFormState): TenderQuoteCreateOverrides {
    const cleanString = (value?: string | null) => String(value ?? "").trim();
    const cig = cleanString(formState.extra.type.CIG);
    const rdo = cleanString(formState.extra.type.RDO);
    const accordoQuadro = cleanString(formState.extra.type.ACCORDO_QUADRO);
    const isAccordoQuadro = Boolean(formState.extra.type.isAccordoQuadro);

    /*
     * Il campo value resta un indicatore storico richiesto dal modello Quotazioni.
     * I riferimenti veri sono indipendenti e vengono conservati tutti; qui
     * scegliamo soltanto quale mostrare come riferimento principale.
     */
    const typeValue = rdo ? "RDO" : cig ? "CIG" : isAccordoQuadro ? "ACCORDO_QUADRO" : "ND";

    return {
        titolo: cleanString(formState.titolo),
        note: cleanString(formState.note) || null,
        dateTo: cleanString(formState.dateTo) || null,
        extra: {
            isEndUser: false,
            type: {
                value: typeValue,
                CIG: cig || null,
                RDO: rdo || null,
                ACCORDO_QUADRO: accordoQuadro || null,
                isAccordoQuadro,
            },
            details: {
                nome: cleanString(formState.extra.details.nome),
                partitaIva: cleanString(formState.extra.details.partitaIva),
                riferimento: cleanString(formState.extra.details.riferimento) || null,
                telefono: cleanString(formState.extra.details.telefono) || null,
                email: cleanString(formState.extra.details.email) || null,
                sedeLegale: cleanString(formState.extra.details.sedeLegale) || null,
            },
        },
    };
}

/**
 * Validazione minima lato UI per evitare errori banali prima della chiamata finale.
 *
 * Manteniamo il controllo leggero: il backend resta il punto ufficiale di
 * validazione business, ma qui blocchiamo i casi incompleti piu evidenti.
 */
function validateOverrides(formState: DialogFormState): string | null {
    const details = formState.extra.details;
    const type = formState.extra.type;

    if (!String(formState.titolo ?? "").trim()) {
        return "Compila il titolo della quotazione.";
    }

    if (!String(details.nome ?? "").trim()) {
        return "Compila il nome dell'ente o del destinatario della quotazione.";
    }

    if (!String(details.partitaIva ?? "").trim()) {
        return "Compila la Partita IVA o il codice fiscale dell'ente.";
    }

    // Il controllo al submit resta l'ultima barriera anche per valori precompilati o manipolati.
    const deadlineValidationError = getDeadlineValidationError(formState.dateTo);
    if (deadlineValidationError) {
        return deadlineValidationError;
    }

    // RDO, CIG e Accordo Quadro sono riferimenti alternativi validi.
    const hasCig = Boolean(String(type.CIG ?? "").trim());
    const hasRdo = Boolean(String(type.RDO ?? "").trim());
    const hasAccordoQuadro = Boolean(type.isAccordoQuadro === true || String(type.ACCORDO_QUADRO ?? "").trim());
    if (!hasCig && !hasRdo && !hasAccordoQuadro) {
        return "Inserisci almeno un riferimento tra CIG, RDO o Accordo Quadro.";
    }

    return null;
}

/**
 * Modale finale del bridge MEPA -> Quotazioni.
 *
 * Qui mostriamo il riepilogo governato dal backend e raccogliamo soltanto i
 * campi MEPA che l'utente puo confermare o correggere prima della create.
 */
export const MepaQuotationBridgeDialog = React.memo(function MepaQuotationBridgeDialog({
    open,
    handoffPreview,
    loading = false,
    error,
    onClose,
    onSubmit,
}: Props) {
    const [formState, setFormState] = useState<DialogFormState | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);
    const [submitAttempted, setSubmitAttempted] = useState(false);
    /**
     * Quando cambia la preview rigeneriamo il prefill dei dati modificabili.
     *
     * La modale resta cosi' aderente alla gara corrente senza trascinare stato
     * sporco da una preview precedente o da una gara diversa.
     */
    useEffect(() => {
        if (!handoffPreview) {
            setFormState(null);
            setLocalError(null);
            setSubmitAttempted(false);
            return;
        }

        setFormState(createInitialOverrides(handoffPreview));
        setLocalError(null);
        setSubmitAttempted(false);
    }, [handoffPreview]);

    const uniqueWarnings = useMemo(
        () => Array.from(new Set((handoffPreview?.warnings ?? []).map((warning) => String(warning).trim()).filter(Boolean))),
        [handoffPreview?.warnings],
    );
    const uniqueBlockingReasons = useMemo(
        () => Array.from(new Set((handoffPreview?.blockingReasons ?? []).map((reason) => String(reason).trim()).filter(Boolean))),
        [handoffPreview?.blockingReasons],
    );

    /** Stato sintetico: i dettagli delle attenzioni vengono mostrati una sola volta piu sotto. */
    const statusBox = useMemo(() => {
        if (!handoffPreview) return null;

        if (handoffPreview.existingLinkedQuotation) {
            return {
                tone: "emerald" as const,
                title: "Quotazione già collegata",
                body: `La gara è collegata alla quotazione ${handoffPreview.existingLinkedQuotation.quotationProgNum ?? handoffPreview.existingLinkedQuotation.quotationId}.`,
            };
        }

        if (uniqueBlockingReasons.length) {
            return {
                tone: "rose" as const,
                title: "Creazione non ancora disponibile",
                body: `${uniqueBlockingReasons.length} ${uniqueBlockingReasons.length === 1 ? "verifica blocca" : "verifiche bloccano"} la creazione della bozza.`,
            };
        }

        if (uniqueWarnings.length) {
            return {
                tone: "amber" as const,
                title: "Dati gara pronti con attenzione",
                body: `${uniqueWarnings.length} ${uniqueWarnings.length === 1 ? "attenzione non bloccante" : "attenzioni non bloccanti"}; completa i campi obbligatori e conferma.`,
            };
        }

        return {
            tone: "emerald" as const,
            title: "Dati gara pronti per il trasferimento",
            body: "Controlla i campi modificabili, completa gli obbligatori e conferma la creazione della bozza in Quotazioni.",
        };
    }, [handoffPreview, uniqueBlockingReasons, uniqueWarnings]);

    if (!open || !handoffPreview || !formState || !statusBox) return null;

    const linkedQuotation = handoffPreview.existingLinkedQuotation ?? null;
    const blocked = !handoffPreview.canCreateQuotation;
    const missingRequiredTitle = submitAttempted && !String(formState.titolo ?? "").trim();
    const missingRequiredName = submitAttempted && !String(formState.extra.details.nome ?? "").trim();
    const missingRequiredVat = submitAttempted && !String(formState.extra.details.partitaIva ?? "").trim();
    const missingRequiredDate = submitAttempted && !String(formState.dateTo ?? "").trim();
    const hasTenderReference = Boolean(
        String(formState.extra.type.CIG ?? "").trim()
        || String(formState.extra.type.RDO ?? "").trim()
        || formState.extra.type.isAccordoQuadro
        || String(formState.extra.type.ACCORDO_QUADRO ?? "").trim(),
    );
    const missingTenderReference = submitAttempted && !hasTenderReference;
    // La stessa regola viene riusata dal picker, dal pulsante e dalla validazione finale.
    const minimumDeadlineInput = getTomorrowLocalDateTimeInput();
    const deadlineValidationError = getDeadlineValidationError(formState.dateTo);
    const invalidRequiredDate = Boolean(formState.dateTo) && Boolean(deadlineValidationError);

    const statusClasses = {
        blue: "border-blue-200 bg-blue-50/70 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-100",
        emerald: "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-100",
        amber: "border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100",
        rose: "border-rose-200 bg-rose-50/70 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-100",
    } as const;
    const statusIcon = statusBox.tone === "rose"
        ? FiXCircle({ className: "h-5 w-5" })
        : statusBox.tone === "amber"
            ? FiAlertTriangle({ className: "h-5 w-5" })
            : FiCheckCircle({ className: "h-5 w-5" });

    const handleSubmit = async () => {
        // Segniamo il tentativo di submit per mostrare gli errori vicino ai campi obbligatori.
        setSubmitAttempted(true);
        const validationError = validateOverrides(formState);
        if (validationError) {
            setLocalError(validationError);
            return;
        }

        setLocalError(null);
        await onSubmit(sanitizeOverrides(formState));
    };

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title="Crea quotazione da gara MEPA"
            titleIcon={FiFileText({ className: "h-4 w-4 text-blue-500" })}
            size="3xl"
            disableBackdropClose={loading}
            customActions={
                <>
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={loading}>
                        Chiudi
                    </FDButton>
                    <FDButton
                        color="primary"
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={blocked || loading || invalidRequiredDate}
                    >
                        Crea quotazione
                    </FDButton>
                </>
            }
        >
            <div className="space-y-4 sm:space-y-5">
                <div className={`flex items-start justify-between gap-4 rounded-2xl border px-4 py-3.5 ${statusClasses[statusBox.tone]}`}>
                    <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 shadow-sm dark:bg-neutral-900/50">
                            {statusIcon}
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">{statusBox.title}</p>
                            <p className="mt-1 text-sm opacity-90">{statusBox.body}</p>
                        </div>
                    </div>
                    {!linkedQuotation ? (
                        <span className="shrink-0 rounded-full border border-current/15 bg-white/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] dark:bg-neutral-900/40">
                            Bozza
                        </span>
                    ) : null}
                </div>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/60">
                    <header className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-900/40 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                                {FiFileText({ className: "h-4 w-4" })}
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">Dati della quotazione</p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-neutral-400">
                                    Prefill dalla gara: modifica solo ciò che serve prima di creare la bozza.
                                </p>
                            </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-neutral-400">* Campi obbligatori</span>
                    </header>

                    <div className="space-y-6 p-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.65fr)_minmax(220px,0.85fr)]">
                            <FDInput
                                label="Titolo *"
                                value={formState.titolo}
                                onChange={(event: any) => setFormState((current) => current ? ({
                                    ...current,
                                    titolo: event.target.value,
                                }) : current)}
                                placeholder="Inserisci il titolo della quotazione"
                                size="sm"
                                radius="xl"
                                variant="outline"
                                color="light"
                                error={missingRequiredTitle ? "Il titolo è obbligatorio." : false}
                                helperText="Proposto dall'analisi della gara e modificabile prima della creazione."
                                fullWidth
                            />

                            <FDDate
                                type="datetime-local"
                                label="Scadenza quotazione *"
                                min={minimumDeadlineInput}
                                value={toLocalDateTimeInputValue(formState.dateTo) || undefined}
                                onChange={(value) => {
                                    const selectedDate = value ? new Date(value) : null;
                                    setFormState((current) => current ? ({
                                        ...current,
                                        dateTo: selectedDate && !Number.isNaN(selectedDate.getTime())
                                            ? selectedDate.toISOString()
                                            : String(value ?? ""),
                                    }) : current);
                                }}
                                size="sm"
                                variant="outline"
                                radius="xl"
                                color="neutral"
                                fullWidth
                                range={false}
                                error={missingRequiredDate
                                    ? "La scadenza della quotazione è obbligatoria."
                                    : invalidRequiredDate
                                        ? deadlineValidationError ?? "La scadenza deve partire almeno da domani."
                                        : false}
                                helperText="Precompilata con la scadenza della gara. Se è trascorsa, seleziona una nuova data."
                                dataTooltipId="general-mepa-ai-tooltip"
                                dataTooltipContent={formState.dateTo ? `Scadenza: ${formatISODate(formState.dateTo)}` : "Nessuna scadenza impostata"}
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/30">
                                <div className="mb-4 flex items-start gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300">
                                        {FiHash({ className: "h-4 w-4" })}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">Riferimenti gara</p>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-neutral-400">
                                            È sufficiente almeno un riferimento tra CIG, RDO o Accordo Quadro.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {([['CIG', 'CIG'], ['RDO', 'RDO']] as const).map(([field, label]) => (
                                        <FDInput
                                            key={field}
                                            label={label}
                                            value={String(formState.extra.type[field] ?? '')}
                                            onChange={(event: any) => setFormState((current) => current ? ({
                                                ...current,
                                                extra: { ...current.extra, type: { ...current.extra.type, [field]: event.target.value } },
                                            }) : current)}
                                            placeholder={`Inserisci ${label}, se presente`}
                                            size="sm"
                                            radius="xl"
                                            variant="outline"
                                            color="light"
                                            error={missingTenderReference ? "Inserisci un riferimento gara." : false}
                                            fullWidth
                                        />
                                    ))}
                                </div>

                                <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-3 py-3 dark:border-neutral-700 dark:bg-neutral-950/60">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-slate-800 dark:text-neutral-100">Accordo quadro</p>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-neutral-400">Attiva se la procedura rientra in un accordo quadro.</p>
                                    </div>
                                    <FDSwitch
                                        checked={Boolean(formState.extra.type.isAccordoQuadro)}
                                        onChange={(checked) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, type: { ...current.extra.type, isAccordoQuadro: checked } },
                                        }) : current)}
                                        color="primary"
                                        size="sm"
                                        ariaLabel="Procedura in accordo quadro"
                                    />
                                </div>

                                {formState.extra.type.isAccordoQuadro ? (
                                    <div className="mt-3">
                                        <FDInput
                                            label="Riferimento accordo quadro"
                                            value={String(formState.extra.type.ACCORDO_QUADRO ?? '')}
                                            onChange={(event: any) => setFormState((current) => current ? ({
                                                ...current,
                                                extra: { ...current.extra, type: { ...current.extra.type, ACCORDO_QUADRO: event.target.value } },
                                            }) : current)}
                                            placeholder="Numero o riferimento, se presente"
                                            size="sm"
                                            radius="xl"
                                            variant="outline"
                                            color="light"
                                            fullWidth
                                        />
                                    </div>
                                ) : null}
                            </section>

                            <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/30">
                                <div className="mb-4 flex items-start gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300">
                                        {FiBuilding({ className: "h-4 w-4" })}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">Destinatario</p>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-neutral-400">
                                            Completa i dati anagrafici; contatti e sede restano facoltativi.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <FDInput
                                        label="Ente / destinatario *"
                                        value={formState.extra.details.nome}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, nome: event.target.value } },
                                        }) : current)}
                                        placeholder="Nome ente o destinatario"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        error={missingRequiredName ? "Il nome è obbligatorio." : false}
                                        fullWidth
                                    />
                                    <FDInput
                                        label="P. IVA / C.F. *"
                                        value={formState.extra.details.partitaIva}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, partitaIva: event.target.value } },
                                        }) : current)}
                                        placeholder="Partita IVA o codice fiscale"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        error={missingRequiredVat ? "Partita IVA o codice fiscale obbligatori." : false}
                                        fullWidth
                                    />
                                    <FDInput
                                        label="Riferimento / contatto"
                                        value={String(formState.extra.details.riferimento ?? "")}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, riferimento: event.target.value } },
                                        }) : current)}
                                        placeholder="Referente interno"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        fullWidth
                                    />
                                    <FDInput
                                        label="Telefono"
                                        value={String(formState.extra.details.telefono ?? "")}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, telefono: event.target.value } },
                                        }) : current)}
                                        placeholder="Telefono"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        fullWidth
                                    />
                                    <FDInput
                                        label="Email"
                                        value={String(formState.extra.details.email ?? "")}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, email: event.target.value } },
                                        }) : current)}
                                        placeholder="Email"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        fullWidth
                                    />
                                    <FDInput
                                        label="Sede legale"
                                        value={String(formState.extra.details.sedeLegale ?? "")}
                                        onChange={(event: any) => setFormState((current) => current ? ({
                                            ...current,
                                            extra: { ...current.extra, details: { ...current.extra.details, sedeLegale: event.target.value } },
                                        }) : current)}
                                        placeholder="Sede legale"
                                        size="sm"
                                        radius="xl"
                                        variant="outline"
                                        color="light"
                                        fullWidth
                                    />
                                </div>
                            </section>
                        </div>

                        <div>
                            <FDTextArea
                                label="Note interne (facoltative)"
                                value={formState.note}
                                onChange={(event) => setFormState((current) => current ? ({ ...current, note: event.target.value }) : current)}
                                rows={3}
                                autoResize={false}
                                placeholder="Indicazioni utili per buyer o gestione della pratica"
                                color="neutral"
                                size="sm"
                                radius="xl"
                                fullWidth
                            />
                        </div>
                    </div>
                </section>

                {uniqueWarnings.length ? (
                    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                                {FiAlertTriangle({ className: "h-4 w-4" })}
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                                    {uniqueWarnings.length === 1 ? "1 attenzione non bloccante" : `${uniqueWarnings.length} attenzioni non bloccanti`}
                                </p>
                                <ul className="mt-2 space-y-1.5 text-sm text-amber-800 dark:text-amber-200">
                                    {uniqueWarnings.map((warning, index) => (
                                        <li key={`${warning}-${index}`} className="leading-5">{warning}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>
                ) : null}

                {uniqueBlockingReasons.length ? (
                    <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                {FiXCircle({ className: "h-4 w-4" })}
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-rose-900 dark:text-rose-100">Cosa manca prima della creazione</p>
                                <ul className="mt-2 space-y-1.5 text-sm text-rose-800 dark:text-rose-200">
                                    {uniqueBlockingReasons.map((reason, index) => (
                                        <li key={`${reason}-${index}`} className="leading-5">{reason}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>
                ) : null}

                {localError || error ? (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200">
                        {localError || error}
                    </div>
                ) : null}
            </div>
        </FDDialog>
    );
});
