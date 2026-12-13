import React from "react";
import { createPortal } from "react-dom";
import { MotionConfig, motion, useMotionValue, useTransform } from "framer-motion";
import { BsBookmarkCheck } from "react-icons/bs";
import { FiInfo, FiMessageCircle, FiX } from "react-icons/fi";
import { MdRefresh } from "react-icons/md";
import { TbEdit, TbLock } from "react-icons/tb";

import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import type { PanelMode } from "../types";
import {
    SectionActionButton,
    SectionBlock,
    SectionContainer,
    SectionHeader,
    SectionPill,
} from "../components/sectionUi";
import type {
    CustomerProfileConflict,
    CustomerProfileInternalClosureRequirement,
    CustomerProfileInternalContent,
    CustomerProfileInternalLifecycleAction,
    CustomerProfileInternalOptions,
    CustomerProfileInternalResponse,
    CustomerProfileRegistrationPotentialConfirmation,
    CustomerProfileInterviewSummaryStatus,
    CustomerProfileSummary,
} from "../customerProfile/types";
import { interviewCompletionPercentage } from "../customerProfile/interview/completionNavigation";
import { CUSTOMER_PROFILE_FIELD_HELP, CUSTOMER_PROFILE_SPECIALIZATION_LABEL } from "../customerProfile/fieldHelp";
import { InternalProfileReadOnlyView } from "../customerProfile/InternalProfileReadOnlyView";
import { PartnershipVerificationBadges } from "../customerProfile/PartnershipVerificationBadges";
import { verifyInternalCustomerPartnership } from "../customerProfile/api";
import { RegistrationPotentialInsight } from "../customerProfile/RegistrationPotentialInsight";
import { CustomerProfileVocabularyField } from "../customerProfile/CustomerProfileVocabularyField";
import { routeSelectedBrand } from "../customerProfile/brandRouting";
import { InternalCustomerLinksEditor } from "../customerProfile/InternalCustomerLinksEditor";
import { MultiSelectFieldMeta } from "../customerProfile/MultiSelectFieldMeta";
import { BUSINESS_UNIT_OPTIONS, selectedBusinessUnitCodes, businessUnitsFromSelection } from "../customerProfile/businessUnits";
import {
    cloneInternalProfile,
    canonicalProfileMacroSector,
    formatProfileDateTime,
    isSameProfile,
    normalizePercentage,
    marketSelectionValues,
    normalizeTaxonomyOptions,
    profileStatusDescription,
    profileStatusDotClass,
    profileStatusLabel,
    profileStatusTone,
} from "../customerProfile/utils";


const CLOSURE_REQUIREMENT_LABELS: Record<CustomerProfileInternalClosureRequirement, string> = {
    MACRO_SECTOR: "Macrosettore",
    MICRO_SECTOR: "Microsettore",
    ADDITIONAL_MICRO_SECTOR: CUSTOMER_PROFILE_SPECIALIZATION_LABEL,
    TARGET_CUSTOMER: "Clientela di riferimento",
    SERVED_MARKET: "Mercato servito",
};

function closureRequirementLabels(
    values: readonly CustomerProfileInternalClosureRequirement[] | null | undefined
): string[] {
    return (values ?? []).map((value) => CLOSURE_REQUIREMENT_LABELS[value] ?? value);
}

function completionLabel(value: number | null | undefined): string {
    const normalized = normalizePercentage(value);
    return normalized == null ? "—" : `${normalized}%`;
}

function interviewStatusLabel(status: CustomerProfileInterviewSummaryStatus | null | undefined): string {
    switch (status) {
        case "IN_PROGRESS": return "In corso";
        case "PAUSED": return "In pausa";
        case "COMPLETED": return "Completata";
        case "CANCELLED": return "Annullata";
        case "NOT_STARTED":
        default:
            return "Non iniziata";
    }
}

function interviewStatusTone(status: CustomerProfileInterviewSummaryStatus | null | undefined): "neutral" | "ok" | "warn" | "info" {
    switch (status) {
        case "IN_PROGRESS": return "info";
        case "PAUSED": return "warn";
        case "COMPLETED": return "ok";
        default: return "neutral";
    }
}

const COMPLETION_MAIN_FIELD_LABELS = [
    "Macrosettore",
    "Microsettore",
    "Specializzazioni",
    "Clientela di riferimento",
    "Mercato servito",
    "Linee prodotto",
    "Brand focus Focelda",
    "Partnership",
    "Business Unit",
    "Numero dipendenti",
    "Numero tecnici",
    "Potenziale registrazione",
    "Potenziale commerciale",
    "Fonte profilazione",
] as const;

const COMPLETION_SECONDARY_FIELD_LABELS = [
    "Altri brand Focelda",
    "Brand non Focelda",
    "Certificazioni",
    "Certificazioni brand",
] as const;

type CompletionInfoPosition = {
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    above: boolean;
};

/**
 * Ripristina la spiegazione dei pesi anche dentro pannelli e modali con overflow.
 * Il popover viene montato sul body, ma rimane ancorato al pulsante informativo.
 */
function CompletionWeightsInfo() {
    const anchorRef = React.useRef<HTMLSpanElement>(null);
    const popoverRef = React.useRef<HTMLDivElement>(null);
    const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const ignoreNextFocusRef = React.useRef(false);
    const [open, setOpen] = React.useState(false);
    const [position, setPosition] = React.useState<CompletionInfoPosition>({
        top: 0,
        left: 12,
        width: 380,
        maxHeight: 420,
        above: false,
    });
    const popoverId = React.useId();

    const cancelClose = React.useCallback(() => {
        if (closeTimerRef.current !== null) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);
    const scheduleClose = React.useCallback(() => {
        cancelClose();
        closeTimerRef.current = setTimeout(() => setOpen(false), 200);
    }, [cancelClose]);
    const show = React.useCallback(() => {
        cancelClose();
        setOpen(true);
    }, [cancelClose]);

    React.useEffect(() => () => cancelClose(), [cancelClose]);

    React.useLayoutEffect(() => {
        if (!open) return;
        const updatePosition = () => {
            const anchor = anchorRef.current;
            if (!anchor) return;
            const rect = anchor.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const width = Math.min(400, Math.max(200, viewportWidth - 24));
            const left = Math.min(
                Math.max(12, rect.left - 20),
                Math.max(12, viewportWidth - width - 12)
            );
            const roomAbove = rect.top - 12;
            const roomBelow = viewportHeight - rect.bottom - 12;
            const above = roomBelow < 340 && roomAbove > roomBelow;
            const freeHeight = above ? roomAbove : roomBelow;
            setPosition({
                top: above ? rect.top - 8 : rect.bottom + 8,
                left,
                width,
                maxHeight: Math.max(100, Math.min(420, freeHeight - 8)),
                above,
            });
        };
        updatePosition();
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        return () => {
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [open]);

    React.useEffect(() => {
        if (!open) return;
        const closeOnOutsidePointer = (event: PointerEvent) => {
            const target = event.target;
            if (!(target instanceof Node)) return;
            if (anchorRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
            cancelClose();
            setOpen(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                cancelClose();
                setOpen(false);
                const button = anchorRef.current?.querySelector("button");
                if (button && document.activeElement !== button) {
                    ignoreNextFocusRef.current = true;
                    button.focus();
                }
            }
        };
        document.addEventListener("pointerdown", closeOnOutsidePointer);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOnOutsidePointer);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open, cancelClose]);

    return (
        <span
            ref={anchorRef}
            className="inline-flex items-center"
            onMouseEnter={show}
            onMouseLeave={scheduleClose}
            onFocusCapture={() => {
                if (ignoreNextFocusRef.current) {
                    ignoreNextFocusRef.current = false;
                    return;
                }
                show();
            }}
            onBlurCapture={scheduleClose}
        >
            <FDIconButton
                asMotion={false}
                type="button"
                variant="text"
                size="small"
                className="!p-0.5 text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                icon={<FiInfo aria-hidden="true" className="h-3.5 w-3.5" />}
                ariaLabel="Come viene calcolata la percentuale di completamento"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? popoverId : undefined}
                onClick={(event) => {
                    event.stopPropagation();
                    show();
                }}
            />
            {open && typeof document !== "undefined" && createPortal(
                <div
                    id={popoverId}
                    ref={popoverRef}
                    role="dialog"
                    aria-label="Dettaglio del completamento ponderato"
                    className="fixed z-[11000] overflow-y-auto rounded-xl border border-neutral-200 bg-white p-3.5 text-left shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
                    style={{
                        top: position.top,
                        left: position.left,
                        width: position.width,
                        maxHeight: position.maxHeight,
                        transform: position.above ? "translateY(-100%)" : undefined,
                    }}
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                    onFocusCapture={cancelClose}
                    onBlurCapture={scheduleClose}
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                                Calcolo del completamento ponderato
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                Ogni campo contribuisce in base alla sua importanza, non al semplice numero di risposte.
                            </p>
                        </div>
                        <button
                            type="button"
                            aria-label="Chiudi dettaglio completamento"
                            className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                            onClick={() => { cancelClose(); setOpen(false); }}
                        >
                            <FiX className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="mt-3 space-y-3 text-[11px] text-neutral-600 dark:text-neutral-300">
                        <div className="rounded-lg border border-sky-100 bg-sky-50/70 p-2.5 dark:border-sky-900 dark:bg-sky-950/30">
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">14 campi principali</span>
                                <span className="text-sm font-bold tabular-nums text-sky-700 dark:text-sky-300">96%</span>
                            </div>
                            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">
                                Ogni campo compilato vale circa 6,86 punti percentuali.
                            </p>
                            <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
                                {COMPLETION_MAIN_FIELD_LABELS.map((label) => (
                                    <li key={label} className="min-w-0 leading-snug">• {label}</li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">4 campi accessori</span>
                                <span className="text-xs font-bold tabular-nums text-sky-700 dark:text-sky-300">4%</span>
                            </div>
                            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">1 punto percentuale per ciascun campo compilato.</p>
                            <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
                                {COMPLETION_SECONDARY_FIELD_LABELS.map((label) => (
                                    <li key={label} className="min-w-0 leading-snug">• {label}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="rounded-lg bg-neutral-100/80 p-2.5 dark:bg-neutral-800/70">
                            <div className="flex justify-between gap-2 font-semibold text-neutral-900 dark:text-neutral-100">
                                <span>Campi esclusi dal calcolo</span>
                                <span className="tabular-nums">0%</span>
                            </div>
                            <p className="mt-1 leading-relaxed">Collegamenti cliente e Nota valutazione.</p>
                        </div>
                        <p className="border-t border-neutral-200 pt-2 text-[10px] leading-relaxed text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                            Percentuale = arrotondamento di (campi principali compilati × 96/14) +
                            (campi accessori compilati × 1). Il conteggio dei campi compilati non è la percentuale ponderata.
                            I requisiti per chiudere la profilazione sono verificati separatamente.
                        </p>
                    </div>
                </div>,
                document.body
            )}
        </span>
    );
}

function ProgressBar({ percentage }: { percentage: number | null | undefined }) {
    const normalized = normalizePercentage(percentage);
    return (
        <div className="w-full min-w-[120px]">
            <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                <div className="flex items-center gap-1">
                    <span>Completamento ponderato</span>
                    <CompletionWeightsInfo />
                </div>
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">{completionLabel(normalized)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                    className="h-full rounded-full bg-sky-500 transition-[width] duration-300"
                    style={{ width: `${normalized ?? 0}%` }}
                />
            </div>
        </div>
    );
}

function commercialPotentialOptions(values: readonly string[] | null | undefined): FDSelectOption<string>[] {
    const labels: Record<string, string> = {
        BASSO: "Basso",
        MEDIO: "Medio",
        ALTO: "Alto",
        MOLTO_ALTO: "Molto alto",
    };
    return (values ?? []).map((value) => ({ value, label: labels[value] ?? value }));
}

function nullableString(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim();
    return normalized || null;
}

function nullableNumber(value: string): number | null {
    if (!value.trim()) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function currentSummary(
    profile: CustomerProfileInternalResponse | null,
    summary: CustomerProfileSummary | null
) {
    if (summary?.internal) return summary.internal;
    if (!profile) return null;
    return {
        applicable: true,
        status: profile.status,
        version: profile.version,
        completion: profile.completion,
        updatedAt: profile.updatedAt,
    };
}

// React receives options as immutable values. Cache normalized catalog lists by
// their input object identity, without introducing hooks into this large component.
// A new catalog response receives a new cache entry; WeakMap does not retain old inputs.
type ProfileTaxonomyValues = CustomerProfileInternalOptions["values"];

function normalizeProfileTaxonomyValues(values: ProfileTaxonomyValues | undefined) {
    return {
        macroSectors: normalizeTaxonomyOptions(values?.macroSectors),
        microSectors: normalizeTaxonomyOptions(values?.microSectors),
        specializations: normalizeTaxonomyOptions(values?.specializations),
        targetCustomers: normalizeTaxonomyOptions(values?.targetCustomers),
        servedMarkets: normalizeTaxonomyOptions(values?.servedMarkets),
        productLines: normalizeTaxonomyOptions(values?.productLines),
        foceldaFocusBrands: normalizeTaxonomyOptions(values?.foceldaFocusBrands),
        otherFoceldaBrands: normalizeTaxonomyOptions(values?.otherFoceldaBrands),
        companyCertifications: normalizeTaxonomyOptions(values?.companyCertifications),
        partnerships: normalizeTaxonomyOptions(values?.partnerships),
        sources: normalizeTaxonomyOptions(values?.sources),
    };
}

const EMPTY_PROFILE_TAXONOMIES = normalizeProfileTaxonomyValues(undefined);
const profileTaxonomyCache = new WeakMap<object, ReturnType<typeof normalizeProfileTaxonomyValues>>();

function profileTaxonomyOptions(values: ProfileTaxonomyValues | undefined, isSummary: boolean) {
    if (isSummary || !values || typeof values !== "object") return EMPTY_PROFILE_TAXONOMIES;
    const cached = profileTaxonomyCache.get(values);
    if (cached) return cached;
    const normalized = normalizeProfileTaxonomyValues(values);
    profileTaxonomyCache.set(values, normalized);
    return normalized;
}

export const ProfilazioneNex: React.FC<{
    mode: PanelMode;
    customerCode: string | number;
    profile: CustomerProfileInternalResponse | null;
    options: CustomerProfileInternalOptions | null;
    summary: CustomerProfileSummary | null;
    onOpenDetails?: () => void;
    onOpenInterview?: () => void;
    showInterviewSummary?: boolean;
    onSave?: (
        draft: CustomerProfileInternalContent,
        expectedVersion: number,
        confirmation?: CustomerProfileRegistrationPotentialConfirmation | null
    ) => Promise<CustomerProfileInternalResponse>;
    onLifecycle?: (
        action: CustomerProfileInternalLifecycleAction,
        expectedVersion: number,
        reason?: string | null
    ) => Promise<CustomerProfileInternalResponse>;
    onReload?: () => Promise<CustomerProfileInternalResponse | null>;
}> = ({
    mode,
    customerCode,
    profile,
    options,
    summary,
    onOpenDetails,
    onOpenInterview,
    showInterviewSummary = true,
    onSave,
    onLifecycle,
    onReload,
}) => {
    const isSummary = mode === "summary";
    const canEdit = Boolean(profile?.access?.canWriteInternal);

    const [editing, setEditing] = React.useState(false);
    const [verifyingPartnership, setVerifyingPartnership] = React.useState<string | null>(null);
    // A successful metadata-only verification refreshes the profile version. Keep edit mode
    // only for that exact revision, so multiple partnerships can be verified in one session.
    const keepEditingAfterVerificationVersion = React.useRef<number | null>(null);
    const [saving, setSaving] = React.useState(false);
    const [reloading, setReloading] = React.useState(false);
    const [lifecycleSaving, setLifecycleSaving] = React.useState(false);
    const [reviewing, setReviewing] = React.useState(false);
    const [reviewReason, setReviewReason] = React.useState("");
    const [conflict, setConflict] = React.useState<CustomerProfileConflict | null>(null);
    const [potentialConfirmation, setPotentialConfirmation] = React.useState<CustomerProfileRegistrationPotentialConfirmation | null>(null);
    const [draft, setDraft] = React.useState<CustomerProfileInternalContent>(() => cloneInternalProfile(profile?.profile));
    const [baseline, setBaseline] = React.useState<CustomerProfileInternalContent>(() => cloneInternalProfile(profile?.profile));

    // Il titolo e' nel flusso del documento, mentre la toolbar rimane sticky.
    // L'altezza della toolbar NON cambia in risposta allo scroll: evitiamo il
    // feedback loop fra scroll anchoring, reflow e soglie di compattazione.
    // Framer Motion aggiorna soltanto opacity/transform: nessun React re-render
    // e nessuna modifica alle dimensioni o alla posizione degli altri campi.
    const stickyHeaderRef = React.useRef<HTMLDivElement>(null);
    const headerScrollY = useMotionValue(0);
    const introOpacity = useTransform(headerScrollY, [0, 64], [1, 0]);
    const introOffsetY = useTransform(headerScrollY, [0, 64], [0, -6]);
    const solidLayerOpacity = useTransform(headerScrollY, [0, 72], [1, 0]);
    const glassHighlightOpacity = useTransform(headerScrollY, [0, 72], [0, 1]);

    React.useEffect(() => {
        if (isSummary) return;
        const scrollArea = stickyHeaderRef.current?.closest("[data-customer-profile-scroll-area]");
        if (!(scrollArea instanceof HTMLElement)) return;

        const syncScrollPosition = () => {
            headerScrollY.set(Math.max(0, scrollArea.scrollTop));
        };

        syncScrollPosition();
        scrollArea.addEventListener("scroll", syncScrollPosition, { passive: true });
        return () => scrollArea.removeEventListener("scroll", syncScrollPosition);
    }, [customerCode, isSummary, headerScrollY]);

    React.useEffect(() => {
        const next = cloneInternalProfile(profile?.profile);
        setDraft(next);
        setBaseline(cloneInternalProfile(profile?.profile));
        const keepEditing = keepEditingAfterVerificationVersion.current === profile?.version && canEdit;
        keepEditingAfterVerificationVersion.current = null;
        setEditing(keepEditing);
        setReviewing(false);
        setReviewReason("");
        setConflict(null);
        setPotentialConfirmation(null);
    }, [customerCode, profile?.version]);

    const internalSummary = currentSummary(profile, summary);
    const proposal = profile?.registrationPotentialEvaluation;
    const hasProposal = proposal?.status === "CALCULATED" && Boolean(proposal.level && proposal.sourceUpdatedAt);
    const hasChanges = !isSameProfile(draft, baseline) || potentialConfirmation !== null;
    const disabled = !editing || saving || !canEdit;

    const updateDraft = (updater: (prev: CustomerProfileInternalContent) => CustomerProfileInternalContent) => {
        setDraft((prev) => updater(prev));
    };

    const handleSave = async () => {
        if (!onSave || disabled || !hasChanges) return;
        try {
            setSaving(true);
            setConflict(null);
            const saved = await onSave(draft, Number(profile?.version ?? 0), potentialConfirmation);
            const next = cloneInternalProfile(saved.profile);
            setDraft(next);
            setBaseline(cloneInternalProfile(saved.profile));
            setEditing(false);
            setPotentialConfirmation(null);
            enqueueSnackbar("Profilazione NEX salvata correttamente", { title: "Ok", type: "success" });
        } catch (error: any) {
            const maybeConflict = error?.profileConflict as CustomerProfileConflict | undefined;
            if (maybeConflict) {
                setConflict(maybeConflict);
                enqueueSnackbar(
                    "La profilazione è stata aggiornata da un altro utente. Il tuo draft è stato mantenuto.",
                    { title: "Conflitto di versione", type: "warning" }
                );
            }
        } finally {
            setSaving(false);
        }
    };

    const handleLifecycle = async (
        action: CustomerProfileInternalLifecycleAction,
        reason?: string | null
    ) => {
        if (!onLifecycle || !canEdit || lifecycleSaving || !profile || profile.version <= 0) return;
        try {
            setLifecycleSaving(true);
            setConflict(null);
            const saved = await onLifecycle(action, profile.version, reason);
            const next = cloneInternalProfile(saved.profile);
            setDraft(next);
            setBaseline(cloneInternalProfile(saved.profile));
            setEditing(false);
            setReviewing(false);
            setReviewReason("");
            setPotentialConfirmation(null);
            enqueueSnackbar(
                action === "CLOSE"
                    ? "Profilazione chiusa correttamente"
                    : "Profilazione segnata da rivedere",
                { title: "Ok", type: "success" }
            );
        } catch (error: any) {
            const maybeConflict = error?.profileConflict as CustomerProfileConflict | undefined;
            if (maybeConflict) {
                setConflict(maybeConflict);
                enqueueSnackbar(
                    "Lo stato della profilazione è cambiato. Ricarica la versione più recente.",
                    { title: "Conflitto di versione", type: "warning" }
                );
            }
        } finally {
            setLifecycleSaving(false);
        }
    };

    const handleReload = async () => {
        if (!onReload) return;
        try {
            setReloading(true);
            const latest = await onReload();
            if (latest) {
                const next = cloneInternalProfile(latest.profile);
                setDraft(next);
                setBaseline(cloneInternalProfile(latest.profile));
                setConflict(null);
                setEditing(false);
                setReviewing(false);
                setReviewReason("");
                setPotentialConfirmation(null);
            }
        } finally {
            setReloading(false);
        }
    };

    const handleVerifyPartnership = async (value: string) => {
        if (!editing || !onReload || !profile?.access?.canWriteInternal || !profile.version
            || verifyingPartnership || hasChanges) return;
        setVerifyingPartnership(value);
        try {
            const verifiedProfile = await verifyInternalCustomerPartnership({
                customerCode: String(customerCode), expectedVersion: profile.version,
                requestId: `partnership-verify-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                value,
            });
            keepEditingAfterVerificationVersion.current = verifiedProfile.version;
            const reloadedProfile = await onReload();
            if (reloadedProfile?.version !== verifiedProfile.version) {
                keepEditingAfterVerificationVersion.current = null;
            }
            enqueueSnackbar("Partnership verificata correttamente", { title: "Verifica completata", type: "success" });
        } catch (error: any) {
            keepEditingAfterVerificationVersion.current = null;
            enqueueSnackbar(error?.message || "Impossibile verificare la partnership. Aggiorna la profilazione e riprova.",
                { title: "Verifica non completata", type: "error" });
        } finally { setVerifyingPartnership(null); }
    };

    const values = options?.values;
    const taxonomyOptions = profileTaxonomyOptions(values, isSummary);

    if (isSummary) {
        const status = internalSummary?.status ?? "DA_PROFILARE";
        const interview = summary?.interview ?? null;
        const interviewProgress = interview?.progress ?? null;
        const interviewPercentage = interviewCompletionPercentage(interviewProgress);
        const answeredCount = Number(interviewProgress?.answeredCount ?? 0);
        const applicableQuestionCount = Number(interviewProgress?.applicableQuestionCount ?? 0);

        return (
            <SectionContainer
                dataTour="scheda-cliente-profilazione-nex"
                clickable
                onActivate={onOpenDetails}
            >
                <SectionHeader
                    title="Profilazione NEX"
                    description="Profilazione commerciale strutturata e tracciata"
                    dotClassName={profileStatusDotClass(status)}
                    rightContent={
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <SectionPill tone={profileStatusTone(status)}>{profileStatusLabel(status)}</SectionPill>
                            <SectionActionButton
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onOpenDetails?.();
                                }}
                            >
                                Dettagli
                            </SectionActionButton>
                        </div>
                    }
                />
                <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <SectionBlock title="Interna">
                            <div className="flex items-center justify-between gap-3">
                                <SectionPill tone={profileStatusTone(internalSummary?.status)}>
                                    {profileStatusLabel(internalSummary?.status)}
                                </SectionPill>
                                <div className="flex items-center gap-1">
                                    <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                                        {completionLabel(internalSummary?.completion?.percentage)}
                                    </span>
                                    <CompletionWeightsInfo />
                                </div>
                            </div>
                        </SectionBlock>
                        <SectionBlock title="Esterna">
                            <div className="flex items-center justify-between gap-3">
                                <SectionPill tone={(summary?.external?.applicable || (summary?.external?.version ?? 0) > 0) ? profileStatusTone(summary?.external?.status) : "neutral"}>
                                    {(summary?.external?.applicable || (summary?.external?.version ?? 0) > 0) ? profileStatusLabel(summary?.external?.status) : "Non assegnata"}
                                </SectionPill>
                                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                                    Gestita per visite
                                </span>
                            </div>
                        </SectionBlock>
                        {showInterviewSummary && (
                            <SectionBlock title="Intervista" className="col-span-2">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <SectionPill tone={interview?.status === "COMPLETED" && answeredCount < applicableQuestionCount
                                                ? "warn" : interviewStatusTone(interview?.status)}>
                                                {interview?.status === "COMPLETED" && answeredCount < applicableQuestionCount
                                                    ? "Terminata" : interviewStatusLabel(interview?.status)}
                                            </SectionPill>
                                            <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
                                                {applicableQuestionCount > 0
                                                    ? `${answeredCount}/${applicableQuestionCount} risposte · ${interviewPercentage}%`
                                                    : `${interviewPercentage}%`}
                                            </span>
                                        </div>
                                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                                            <div
                                                className="h-full rounded-full bg-sky-500 transition-[width] duration-300"
                                                style={{ width: `${interviewPercentage}%` }}
                                            />
                                        </div>
                                    </div>
                                    {onOpenInterview && (
                                        <SectionActionButton
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                onOpenInterview();
                                            }}
                                        >
                                            <FiMessageCircle />
                                            Vai all'intervista
                                        </SectionActionButton>
                                    )}
                                </div>
                            </SectionBlock>
                        )}
                    </div>
                </div>
            </SectionContainer>
        );
    }

    const taxonomiesReady = Boolean(options?.configured);
    const as400MacroAvailable = options?.dataSources?.macroSectors === "AS400_FOCCOM.ANTA200F:MAS";
    // Una scheda legacy puo' contenere un valore salvato prima del passaggio ad AS400:
    // resta visualizzabile, ma non viene aggiunto all'elenco delle nuove scelte.
    const storedMacro = baseline.identity.macroSector;
    const canonicalStoredMacro = canonicalProfileMacroSector(storedMacro);
    // Se il MAS AS400 comprende WZ/SC, mostrare quel codice al posto della
    // descrizione legacy senza mutare automaticamente draft o baseline.
    const canonicalMacroInOptions = Boolean(canonicalStoredMacro && taxonomyOptions.macroSectors.some(
        (item) => item.value.toLocaleLowerCase("it") === canonicalStoredMacro.toLocaleLowerCase("it")
    ));
    const displayedStoredMacro = canonicalMacroInOptions ? canonicalStoredMacro : storedMacro;
    const storedMacroNotInOptions = Boolean(displayedStoredMacro && !taxonomyOptions.macroSectors.some(
        (item) => item.value.toLocaleLowerCase("it") === displayedStoredMacro.toLocaleLowerCase("it")
    ));
    const macroOptions = displayedStoredMacro && storedMacroNotInOptions
        ? [{ value: displayedStoredMacro, label: `${displayedStoredMacro} (${as400MacroAvailable ? "valore storico" : "valore salvato"})` }, ...taxonomyOptions.macroSectors]
        : taxonomyOptions.macroSectors;
    const selectProps = {
        size: "sm" as const,
        radius: "md" as const,
        fullWidth: true,
        searchable: true,
        disabled,
        clearable: true,
    };

    const effectiveStatus = profile?.status ?? internalSummary?.status ?? "DA_PROFILARE";
    const missingClosureRequirements = closureRequirementLabels(profile?.lifecycle?.missingRequirements);
    const nextReviewLabel = formatProfileDateTime(profile?.nextReviewAt) ?? null;
    const canCloseLifecycle = Boolean(
        canEdit
        && !editing
        && profile
        && profile.version > 0
        && profile.lifecycle?.canClose
        && (effectiveStatus === "IN_CORSO" || effectiveStatus === "DA_RIVEDERE")
    );

    return (
        <SectionContainer dataTour="scheda-cliente-profilazione-nex-details">
            {/* Il titolo scorre normalmente: non e' parte della barra sticky.
                Il contenuto occupa sempre la stessa altezza nel layout, indipendentemente
                dall'opacita' animata. */}
            <MotionConfig reducedMotion="user">
                <motion.div
                    data-profile-header-intro
                    style={{ opacity: introOpacity, y: introOffsetY }}
                    className="relative px-4 pb-2 pt-3"
                >
                    <div className="flex min-w-0 items-center gap-2">
                        <span className={`inline-flex h-2 w-2 shrink-0 rounded-full ${profileStatusDotClass(effectiveStatus)}`} />
                        <h3 className="truncate text-[13px] font-semibold text-neutral-900 dark:text-neutral-50">
                            Profilazione NEX · Interna
                        </h3>
                    </div>
                    <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                        Dati commerciali del cliente. Il salvataggio usa versionamento ottimistico e storico revisioni.
                    </p>
                </motion.div>

                {/* Solo questa fascia e' sticky: progress e pulsanti
                    restano in un layout IMMUTABILE durante ogni scroll. */}
                <div
                    ref={stickyHeaderRef}
                    data-profile-sticky-header
                    className="sticky top-0 z-30 isolate border-b border-neutral-200/70 bg-white/80 backdrop-blur-[26px] backdrop-saturate-[180%] dark:border-neutral-800/70 dark:bg-neutral-900/80"
                >
                    <motion.div
                        aria-hidden="true"
                        style={{ opacity: solidLayerOpacity }}
                        className="pointer-events-none absolute inset-0 bg-white/20 dark:bg-neutral-900/20"
                    />
                    <motion.div
                        aria-hidden="true"
                        style={{ opacity: glassHighlightOpacity }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/60 via-white/10 to-transparent shadow-[0_12px_28px_-18px_rgba(15,23,42,0.38)] dark:from-white/[0.08] dark:via-transparent"
                    />
                    <div className="relative z-10 flex min-w-0 flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4">
                        <div className="min-w-0 flex-1">
                            <div className="grid min-w-0 grid-cols-1 items-center gap-x-3 gap-y-0.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                                <ProgressBar percentage={profile?.completion?.percentage} />
                                <div
                                    className="shrink-0 text-right text-[11px] text-neutral-500 dark:text-neutral-400"
                                    title="Il conteggio indica i campi compilati; la percentuale usa pesi differenti. Collegamenti cliente e nota valutazione non contano."
                                >
                                    {profile?.completion
                                        ? `${profile.completion.completedCount}/${profile.completion.applicableCount} campi compilati`
                                        : "Completamento non disponibile"}
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                            {canEdit && !editing && (
                                <FDButton
                                    variant="soft"
                                    color="primary"
                                    size="small"
                                    radius="md"
                                    disabled={saving || reloading || lifecycleSaving}
                                    onClick={() => setEditing(true)}
                                    rightIcon={TbEdit({})}
                                >
                                    Modifica
                                </FDButton>
                            )}
                            {canEdit && editing && (
                                <>
                                    <FDButton
                                        variant="outline"
                                        color="neutral"
                                        size="small"
                                        radius="md"
                                        disabled={saving || reloading || lifecycleSaving}
                                        onClick={() => {
                                            setDraft(cloneInternalProfile(baseline));
                                            setConflict(null);
                                            setPotentialConfirmation(null);
                                            setEditing(false);
                                        }}
                                        rightIcon={TbLock({})}
                                    >
                                        Annulla
                                    </FDButton>
                                    <FDButton
                                        variant="solid"
                                        color="success"
                                        size="small"
                                        radius="md"
                                        loading={saving}
                                        disabled={disabled || !hasChanges}
                                        onClick={handleSave}
                                        rightIcon={BsBookmarkCheck({})}
                                    >
                                        Salva
                                    </FDButton>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </MotionConfig>

            <div className="p-4 space-y-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-3 dark:border-neutral-800 dark:bg-neutral-900/40">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                Stato profilazione
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <SectionPill tone={profileStatusTone(effectiveStatus)}>
                                    {profileStatusLabel(effectiveStatus)}
                                </SectionPill>
                                <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                                    {profileStatusDescription(effectiveStatus)}
                                </span>
                            </div>
                            {effectiveStatus === "PROFILATO" && nextReviewLabel && (
                                <p className="mt-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                                    Revisione prevista: <span className="font-semibold text-neutral-700 dark:text-neutral-200">{nextReviewLabel}</span>
                                </p>
                            )}
                            {(effectiveStatus === "IN_CORSO" || effectiveStatus === "DA_RIVEDERE") && missingClosureRequirements.length > 0 && (
                                <p className="mt-2 text-[10px] text-amber-700 dark:text-amber-300">
                                    Per chiudere mancano: {missingClosureRequirements.join(", ")}.
                                </p>
                            )}
                        </div>

                        {canEdit && !editing && profile && profile.version > 0 && (
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {(effectiveStatus === "IN_CORSO" || effectiveStatus === "DA_RIVEDERE") && (
                                    <FDButton
                                        variant="soft"
                                        color="success"
                                        size="small"
                                        radius="md"
                                        loading={lifecycleSaving && !reviewing}
                                        disabled={!canCloseLifecycle || lifecycleSaving}
                                        onClick={() => void handleLifecycle("CLOSE")}
                                    >
                                        {effectiveStatus === "DA_RIVEDERE" ? "Conferma revisione" : "Chiudi profilazione"}
                                    </FDButton>
                                )}
                                {profile.lifecycle?.canMarkForReview && !reviewing && (
                                    <FDButton
                                        variant="outline"
                                        color="warning"
                                        size="small"
                                        radius="md"
                                        disabled={lifecycleSaving}
                                        onClick={() => setReviewing(true)}
                                    >
                                        Segna da rivedere
                                    </FDButton>
                                )}
                            </div>
                        )}
                    </div>

                    {reviewing && (
                        <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                            <FDTextArea
                                label="Motivazione revisione"
                                helperText="Indica perché i dati della profilazione non sono più attendibili o devono essere verificati."
                                size="sm"
                                radius="md"
                                rows={2}
                                fullWidth
                                maxLength={1000}
                                showCount
                                disabled={lifecycleSaving}
                                value={reviewReason}
                                onChange={(event) => setReviewReason(event.target.value)}
                            />
                            <div className="mt-2 flex justify-end gap-2">
                                <FDButton
                                    variant="outline"
                                    color="neutral"
                                    size="small"
                                    radius="md"
                                    disabled={lifecycleSaving}
                                    onClick={() => { setReviewing(false); setReviewReason(""); }}
                                >
                                    Annulla
                                </FDButton>
                                <FDButton
                                    variant="solid"
                                    color="warning"
                                    size="small"
                                    radius="md"
                                    loading={lifecycleSaving}
                                    disabled={!reviewReason.trim() || lifecycleSaving}
                                    onClick={() => void handleLifecycle("MARK_FOR_REVIEW", reviewReason.trim())}
                                >
                                    Conferma
                                </FDButton>
                            </div>
                        </div>
                    )}
                </div>

                {editing && (effectiveStatus === "PROFILATO" || effectiveStatus === "DA_RIVEDERE") && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 dark:border-amber-800 dark:bg-amber-950/25">
                        <p className="text-[11px] text-amber-800 dark:text-amber-200">
                            Salvando modifiche la profilazione verrà riaperta in stato <strong>In corso</strong> e dovrà essere chiusa nuovamente al termine della verifica.
                        </p>
                    </div>
                )}

                {editing && !taxonomiesReady && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2.5">
                        <p className="text-[12px] font-semibold text-amber-900 dark:text-amber-200">Tassonomie in configurazione</p>
                        <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-200/80">
                            Alcune liste controllate non sono ancora configurate lato Registry. I campi già disponibili restano consultabili; il backend continua a validare ogni salvataggio.
                        </p>
                    </div>
                )}

                {conflict && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 px-3 py-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <p className="text-[12px] font-semibold text-amber-900 dark:text-amber-100">Versione più recente disponibile</p>
                                <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-200/80">
                                    Nessuna modifica locale è stata sovrascritta. Versione attesa {conflict.expectedVersion ?? "—"}, corrente {conflict.currentVersion ?? "—"}.
                                </p>
                            </div>
                            <FDButton
                                size="small"
                                radius="md"
                                variant="outline"
                                color="warning"
                                loading={reloading}
                                onClick={handleReload}
                                rightIcon={MdRefresh({})}
                            >
                                Ricarica versione
                            </FDButton>
                        </div>
                    </div>
                )}

                {!canEdit && (
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 px-3 py-2.5 text-[11px] text-neutral-600 dark:text-neutral-300">
                        Profilazione in sola lettura per il tuo profilo autorizzativo.
                    </div>
                )}

                {!editing ? (
                    <InternalProfileReadOnlyView
                        registrationPotentialEvaluation={profile?.registrationPotentialEvaluation}
                        registrationPotentialConfirmationStatus={profile?.registrationPotentialConfirmationStatus}
                        registrationPotentialSnapshot={profile?.registrationPotentialSnapshot}
                        profile={baseline}
                        taxonomyOptions={taxonomyOptions}
                        linkedCustomers={profile?.linkedCustomers ?? []}
                        partnershipVerifications={profile?.partnershipVerifications}
                    />
                ) : (
                    <>
                <SectionBlock title="Identità commerciale">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FDSelect
                            {...selectProps}
                            label="Macrosettore"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.macroSector}
                            options={macroOptions}
                            disabled={disabled || !as400MacroAvailable}
                            value={draft.identity.macroSector === storedMacro ? displayedStoredMacro : draft.identity.macroSector}
                            onChange={(value) => updateDraft((prev) => ({ ...prev, identity: { ...prev.identity, macroSector: nullableString(value) } }))}
                        />
                        {storedMacroNotInOptions && as400MacroAvailable && (
                            <p role="status" className="text-xs text-amber-700 dark:text-amber-300 md:col-span-2">
                                Macrosettore storico: rimane invariato finche' non scegli un codice AS400.
                                Nessuna conversione automatica viene effettuata.
                            </p>
                        )}
                        {!as400MacroAvailable && (
                            <p role="status" className="text-xs text-amber-700 dark:text-amber-300 md:col-span-2">
                                Dizionario macrosettori AS400 non disponibile: selezione temporaneamente disabilitata.
                            </p>
                        )}
                        <FDSelect
                            {...selectProps}
                            label="Microsettore"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.microSector}
                            options={taxonomyOptions.microSectors}
                            value={draft.identity.microSector}
                            onChange={(value) => updateDraft((prev) => ({ ...prev, identity: { ...prev.identity, microSector: nullableString(value) } }))}
                        />
                        <div className="md:col-span-2 space-y-2">
                            <MultiSelectFieldMeta
                                values={draft.identity.specializations}
                                options={taxonomyOptions.specializations}
                                priority
                                priorityLabel="1ª selezione = specializzazione prevalente"
                                maxSelections={6}
                            />
                            <FDSelect
                                {...selectProps}
                                label={CUSTOMER_PROFILE_SPECIALIZATION_LABEL}
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.specializations}
                                multiple
                                options={taxonomyOptions.specializations}
                                value={draft.identity.specializations}
                                onChange={(value) => {
                                    const next = Array.isArray(value) ? value.map(String).slice(0, 6) : [];
                                    updateDraft((prev) => ({ ...prev, identity: { ...prev.identity, specializations: next } }));
                                }}
                            />
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock title="Clientela e mercato">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FDSelect
                            {...selectProps}
                            label="Clientela di riferimento"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.targetCustomer}
                            options={taxonomyOptions.targetCustomers}
                            multiple
                            value={marketSelectionValues(draft.market.targetCustomer)}
                            onChange={(value) => updateDraft((prev) => ({ ...prev, market: { ...prev.market,
                                targetCustomer: Array.isArray(value) ? value.map(String) : [] } }))}
                        />
                        <FDSelect
                            {...selectProps}
                            label="Mercato servito"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.servedMarket}
                            options={taxonomyOptions.servedMarkets}
                            multiple
                            value={marketSelectionValues(draft.market.servedMarket)}
                            onChange={(value) => updateDraft((prev) => ({ ...prev, market: { ...prev.market,
                                servedMarket: Array.isArray(value) ? value.map(String) : [] } }))}
                        />
                    </div>
                </SectionBlock>

                <SectionBlock title="Prodotti e brand">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <MultiSelectFieldMeta
                                values={draft.products.productLines}
                                options={taxonomyOptions.productLines}
                            />
                            <FDSelect
                                {...selectProps}
                                multiple
                                label="Linee prodotto"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.productLines}
                                options={taxonomyOptions.productLines}
                                value={draft.products.productLines}
                                onChange={(value) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, productLines: Array.isArray(value) ? value.map(String) : [] } }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <MultiSelectFieldMeta
                                values={draft.products.foceldaFocusBrands}
                                options={taxonomyOptions.foceldaFocusBrands}
                            />
                            <FDSelect
                                {...selectProps}
                                multiple
                                label="Brand focus Focelda"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.foceldaFocusBrands}
                                options={taxonomyOptions.foceldaFocusBrands}
                                value={draft.products.foceldaFocusBrands}
                                onChange={(value) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, foceldaFocusBrands: Array.isArray(value) ? value.map(String) : [] } }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <MultiSelectFieldMeta
                                values={draft.products.otherFoceldaBrands}
                                options={taxonomyOptions.otherFoceldaBrands}
                                priority
                                priorityLabel="Ordine di selezione = priorità"
                            />
                            <FDSelect
                                {...selectProps}
                                multiple
                                label="Altri brand Focelda"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.otherFoceldaBrands}
                                options={taxonomyOptions.otherFoceldaBrands}
                                value={draft.products.otherFoceldaBrands}
                                onChange={(value) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, otherFoceldaBrands: Array.isArray(value) ? value.map(String) : [] } }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <PartnershipVerificationBadges
                                values={draft.products.partnerships}
                                persistedValues={profile?.profile?.products.partnerships ?? []}
                                options={taxonomyOptions.partnerships}
                                verifications={profile?.partnershipVerifications}
                                onVerify={canEdit && onReload ? (value) => void handleVerifyPartnership(value) : undefined}
                                verifyingValue={verifyingPartnership}
                                disabled={saving || hasChanges}
                            />
                            <FDSelect
                                {...selectProps}
                                multiple
                                label="Partnership"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.partnerships}
                                options={taxonomyOptions.partnerships}
                                value={draft.products.partnerships}
                                onChange={(value) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, partnerships: Array.isArray(value) ? value.map(String) : [] } }))}
                            />
                        </div>
                        <CustomerProfileVocabularyField
                            customerCode={String(customerCode)}
                            kind="NON_FOCELDA_BRAND"
                            label="Brand non Focelda"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.nonFoceldaBrands}
                            values={draft.products.nonFoceldaBrands}
                            selectedElsewhere={[...draft.products.foceldaFocusBrands, ...draft.products.otherFoceldaBrands]}
                            onChange={(values) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, nonFoceldaBrands: values } }))}
                            onSelectEntry={(entry) => {
                                // Il controllo di disponibilità è sincrono: un eventuale
                                // errore viene mostrato dal campo, non lanciato durante il render.
                                const nextProducts = routeSelectedBrand(
                                    draft.products, entry,
                                    taxonomyOptions.foceldaFocusBrands,
                                    taxonomyOptions.otherFoceldaBrands
                                );
                                updateDraft((prev) => ({ ...prev, products: { ...prev.products, ...nextProducts } }));
                            }}
                            disabled={disabled}
                        />
                        <CustomerProfileVocabularyField
                            customerCode={String(customerCode)}
                            kind="BRAND_CERTIFICATION"
                            label="Certificazioni brand"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.certifications}
                            values={draft.products.certifications}
                            onChange={(values) => updateDraft((prev) => ({ ...prev, products: { ...prev.products, certifications: values } }))}
                            disabled={disabled}
                        />
                        <div className="space-y-2">
                            <MultiSelectFieldMeta
                                values={draft.products.companyCertifications}
                                options={taxonomyOptions.companyCertifications}
                            />
                            <FDSelect
                                {...selectProps}
                                multiple
                                label="Certificazioni"
                                helperText={taxonomyOptions.companyCertifications.length
                                    ? CUSTOMER_PROFILE_FIELD_HELP.companyCertifications
                                    : "Catalogo certificazioni non disponibile. Contattare l'amministratore."}
                                options={taxonomyOptions.companyCertifications}
                                value={draft.products.companyCertifications}
                                disabled={disabled || taxonomyOptions.companyCertifications.length === 0}
                                onChange={(value) => updateDraft((prev) => ({
                                    ...prev,
                                    products: {
                                        ...prev.products,
                                        companyCertifications: Array.isArray(value) ? value.map(String) : [],
                                    },
                                }))}
                            />
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock title="Business Unit">
                    <FDSelect
                        {...selectProps}
                        multiple
                        searchable={false}
                        clearable
                        label="Business Unit"
                        helperText="Seleziona una o più Business Unit. Lasciando il campo vuoto e salvando, confermi che il cliente non opera in nessuna delle tre aree."
                        options={[...BUSINESS_UNIT_OPTIONS]}
                        value={selectedBusinessUnitCodes(draft.businessUnits)}
                        onChange={(value) => updateDraft((prev) => ({
                            ...prev,
                            businessUnits: businessUnitsFromSelection(Array.isArray(value) ? value.map(String) : []),
                        }))}
                    />
                </SectionBlock>

                <SectionBlock title="Dimensione e valutazione">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FDInput
                            type="number"
                            min={0}
                            label="Numero dipendenti"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.employeeCount}
                            size="sm"
                            radius="md"
                            fullWidth
                            disabled={disabled}
                            value={draft.size.employeeCount ?? ""}
                            onChange={(event) => updateDraft((prev) => ({ ...prev, size: { ...prev.size, employeeCount: nullableNumber(event.target.value) } }))}
                        />
                        <FDInput
                            type="number"
                            min={0}
                            label="Numero tecnici"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.technicianCount}
                            size="sm"
                            radius="md"
                            fullWidth
                            disabled={disabled}
                            value={draft.size.technicianCount ?? ""}
                            onChange={(event) => updateDraft((prev) => ({ ...prev, size: { ...prev.size, technicianCount: nullableNumber(event.target.value) } }))}
                        />
                        <div className="md:col-span-2" data-testid="registration-potential-integrated-editor">
                            <RegistrationPotentialInsight
                                evaluation={proposal}
                                confirmationStatus={profile?.registrationPotentialConfirmationStatus === "CONFIRMED"
                                    && draft.assessment.registrationPotential === profile?.registrationPotentialSnapshot?.level
                                    ? "CONFIRMED" : "PENDING_CONFIRMATION"}
                                acceptancePrepared={potentialConfirmation !== null}
                                showEditHint={false}
                                selectionControl={
                                    <FDSelect
                                        {...selectProps}
                                        searchable={false}
                                        label="Potenziale registrazione"
                                        helperText={hasProposal
                                            ? "Valore da registrare. Se differisce dalla proposta NEX, il salvataggio sarà una scelta manuale; per confermare la proposta usa il pulsante dedicato."
                                            : CUSTOMER_PROFILE_FIELD_HELP.registrationPotential}
                                        options={commercialPotentialOptions(values?.registrationPotential ?? values?.commercialPotential)}
                                        value={draft.assessment.registrationPotential}
                                        onChange={(value) => {
                                            setPotentialConfirmation(null);
                                            updateDraft((prev) => ({
                                                ...prev,
                                                assessment: {
                                                    ...prev.assessment,
                                                    registrationPotential: value === "BASSO" || value === "MEDIO" || value === "ALTO" || value === "MOLTO_ALTO" ? value : null,
                                                },
                                            }));
                                        }}
                                    />
                                }
                                onAccept={editing && canEdit && hasProposal && profile?.registrationPotentialConfirmationStatus !== "CONFIRMED"
                                    ? () => {
                                        if (!proposal?.level || !proposal.sourceUpdatedAt) return;
                                        setPotentialConfirmation({
                                            level: proposal.level,
                                            rulesVersion: proposal.rulesVersion,
                                            sourceUpdatedAt: proposal.sourceUpdatedAt,
                                        });
                                        updateDraft((prev) => ({
                                            ...prev,
                                            assessment: { ...prev.assessment, registrationPotential: proposal.level },
                                        }));
                                    }
                                    : undefined}
                                acceptanceDisabled={disabled || saving}
                            />
                        </div>
                        <FDSelect
                            {...selectProps}
                            searchable={false}
                            label="Potenziale commerciale"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.commercialPotential}
                            options={commercialPotentialOptions(values?.commercialPotential)}
                            value={draft.assessment.commercialPotential}
                            onChange={(value) => updateDraft((prev) => ({
                                ...prev,
                                assessment: {
                                    ...prev.assessment,
                                    commercialPotential: value === "BASSO" || value === "MEDIO" || value === "ALTO" || value === "MOLTO_ALTO" ? value : null,
                                },
                            }))}
                        />
                        <FDSelect
                            {...selectProps}
                            label="Fonte profilazione"
                            helperText={CUSTOMER_PROFILE_FIELD_HELP.source}
                            options={taxonomyOptions.sources}
                            value={draft.source}
                            onChange={(value) => updateDraft((prev) => ({ ...prev, source: nullableString(value) }))}
                        />
                        <div className="md:col-span-2">
                            <FDTextArea
                                label="Nota valutazione"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.assessmentNote}
                                size="sm"
                                radius="md"
                                rows={3}
                                fullWidth
                                disabled={disabled}
                                maxLength={1000}
                                showCount
                                value={draft.assessment.note ?? ""}
                                onChange={(event) => updateDraft((prev) => ({ ...prev, assessment: { ...prev.assessment, note: nullableString(event.target.value) } }))}
                            />
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock title="Collegamenti cliente">
                    <InternalCustomerLinksEditor
                        customerCode={String(customerCode)}
                        linkType={draft.links.linkType}
                        linkedCustomerIds={draft.links.linkedCustomerIds}
                        linkedCustomers={profile?.linkedCustomers ?? []}
                        linkTypes={values?.linkTypes ?? []}
                        disabled={disabled}
                        onChange={(links) => updateDraft((prev) => ({
                            ...prev,
                            links: {
                                linkType: links.linkType,
                                linkedCustomerIds: links.linkedCustomerIds,
                            },
                        }))}
                    />
                </SectionBlock>
                    </>
                )}
            </div>
        </SectionContainer>
    );
};
