import React from "react";
import { PartnershipVerificationBadges } from "../PartnershipVerificationBadges";
import { InterviewRegistrationPotential } from "./InterviewRegistrationPotential";
import { InterviewActionFooter } from "./InterviewActionFooter";
import { verifyInternalCustomerPartnership } from "../api";
import { MotionConfig, motion } from "framer-motion";
import {
    FiAlertCircle,
    FiArchive,
    FiCheck,
    FiCheckCircle,
    FiChevronLeft,
    FiChevronRight,
    FiDatabase,
    FiFlag,
    FiLock,
    FiRefreshCw,
    FiRotateCcw,
    FiSkipForward,
    FiPlus,
    FiTrash2,
} from "react-icons/fi";
import { TbSparkles } from "react-icons/tb";

import { FDButton } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";

import type { AnyRecord } from "../../types";
import type { CustomerProfileInternalOptions, CustomerProfileInternalResponse } from "../types";
import { InternalCustomerLinksEditor } from "../InternalCustomerLinksEditor";
import { CustomerProfileVocabularyField } from "../CustomerProfileVocabularyField";
import { routeSelectedBrand } from "../brandRouting";
import { MultiSelectFieldMeta } from "../MultiSelectFieldMeta";
import { extractProfileApiMessage } from "../api";
import {
    applyCustomerProfileInterviewLifecycle,
    getActiveCustomerProfileInterview,
    getCustomerProfileInterviewTemplate,
    getCustomerProfileCashDivisions,
    reconcileCustomerProfileInterviewProfile,
    saveCustomerProfileInterviewAnswer,
    startCustomerProfileInterview,
    syncCustomerProfileInterviewTemplate,
} from "./api";
import {
    buildFieldResponse,
    fieldLabel,
    formatInterviewValue,
    initialCapturedValue,
    INTERVIEW_SOURCE_LABELS,
    INTERVIEW_STATUS_LABELS,
    interviewAnswerMap,
    interviewQuestionRefs,
    latestInterviewFieldResponse,
    questionIndex,
    taxonomyOptionsForField,
    valueIsEmpty,
} from "./presentation";
import type {
    CustomerProfileInterview,
    CustomerProfileInterviewProgress,
    CustomerProfileInterviewContact,
    CustomerProfileInterviewAnswer,
    CustomerProfileInterviewAnswerInput,
    CustomerProfileInterviewFieldResponse,
    CustomerProfileInterviewSourceContext,
    CustomerProfileInterviewTemplateEntry,
    CustomerProfileInterviewTemplateResponse,
    CustomerProfileInterviewValue,
} from "./types";
import { explicitNoneValue, hasValidExplicitNoneAnswer, initialExplicitNoneValue, isExplicitNone, selectionDraftValue, supportsExplicitNone } from "./explicitNone";
import { hasExclusiveYesNoOptions } from "./binaryChoice";
import { isValidOpeningConsent, requiresOpeningResolution } from "./openingConsent";
import { fieldUsesMultiValue, hasInterviewDraftContent, interviewDraftActions, interviewDraftSignature, type InterviewDraftBaseline } from "./answerDraft";
import { canSkipInterviewAnswer, interviewCompletionPercentage, interviewSummaryCounts, isInterviewReadyForCompletion, nextIncompleteInterviewQuestionId, pendingInterviewQuestionIds } from "./completionNavigation";
import { DistributorRowsEditor, readDistributors } from "./DistributorRowsEditor";
import type { CustomerProfileInterviewDistributor } from "./types";
import { ExistingCustomerAddresses } from "./ExistingCustomerAddresses";
import { useCustomerProfileInterviewSourceContext } from "./useCustomerProfileInterviewSourceContext";
import { newRequestId, normalizeTaxonomyOptions } from "../utils";
import { isStringArray } from "./selectionValidation";

const EMPTY_VALUES: Record<string, CustomerProfileInterviewValue> = {};

/** A 409 conflict requires reloading both resources; other API errors do not. */
function isInternalProfileVersionConflict(error: any): boolean {
    return error?.message?.error?.code === "INTERVIEW_PROFILE_VERSION_CONFLICT"
        || error?.message?.code === "INTERVIEW_PROFILE_VERSION_CONFLICT";
}

/** The interview revision itself has advanced in another browser or session. */
function isInterviewVersionConflict(error: any): boolean {
    return error?.message?.error?.code === "CUSTOMER_PROFILE_INTERVIEW_VERSION_CONFLICT"
        || error?.message?.code === "CUSTOMER_PROFILE_INTERVIEW_VERSION_CONFLICT";
}

/**
 * Keep conditional answer selection outside the React component's Hook control-flow.
 * The legacy react-hooks ESLint analyzer must only see unconditional Hook calls in
 * CustomerProfileInterviewWorkspace; this helper does not call any React Hook.
 */
function resolveInterviewDependentAnswers(
    interview: CustomerProfileInterview | null,
    answers: Map<string, CustomerProfileInterviewAnswer>
): {
    savedServiceMode: CustomerProfileInterviewValue;
    savedCustomerType: CustomerProfileInterviewValue;
    savedBrandCertifications: boolean;
} {
    const version = interview?.templateVersion ?? 0;
    const serviceMode = version >= 3
        ? answers.get("COMMERCIAL_RELATIONSHIP_MODE")?.fieldResponses?.find(
            (field) => field.fieldKey === "COMMERCIAL_SERVICE_MODE"
        )?.capturedValue ?? null
        : null;
    const customerType = version >= 6 && answers.get("CUSTOMER_TYPES")?.status === "ANSWERED"
        ? answers.get("CUSTOMER_TYPES")?.fieldResponses?.find(
            (field) => field.fieldKey === "CLIENTELA_RIFERIMENTO"
        )?.capturedValue ?? null
        : null;
    const brandAnswer = answers.get("BRAND_CERTIFICATIONS");
    const brandValues = brandAnswer?.fieldResponses?.find(
        (field) => field.fieldKey === "CERTIFICAZIONE_BRAND_CLIENTE"
    )?.capturedValue;
    const brandCertifications = Boolean(
        version >= 7 && brandAnswer?.status === "ANSWERED"
        && Array.isArray(brandValues)
        && brandValues.some((value) => typeof value === "string"
            && Boolean(value.trim()) && !["N", "NESSUNA"].includes(value.trim().toLocaleUpperCase("it-IT")))
    );
    return {
        savedServiceMode: serviceMode,
        savedCustomerType: customerType,
        savedBrandCertifications: brandCertifications,
    };
}

/** Keep visibility rules in a pure function, not inline in a Hook callback. */
function filterApplicableInterviewQuestionIds(
    questionIds: readonly string[],
    templateVersion: number | null | undefined,
    savedServiceMode: CustomerProfileInterviewValue,
    savedCustomerType: CustomerProfileInterviewValue,
    savedBrandCertifications: boolean
): string[] {
    return questionIds.filter((id) => {
        if (templateVersion != null && templateVersion >= 3 && id === "CASH_BRANCH" && savedServiceMode !== "CASH AND CARRY") return false;
        if (templateVersion != null && templateVersion >= 6 && id === "PUBLIC_ADMIN_CUSTOMERS"
            && savedCustomerType !== "PUBBLICA AMMINISTRAZIONE"
            && !(Array.isArray(savedCustomerType) && savedCustomerType.some((value) => value === "PUBBLICA AMMINISTRAZIONE"))) return false;
        if (templateVersion != null && templateVersion >= 7 && id === "FOCELDA_PARTNERSHIPS" && !savedBrandCertifications) return false;
        return true;
    });
}

/** Precompila la domanda unificata senza dare per confermate risposte legacy in conflitto. */
function legacyCustomerLinksPrefill(
    interview: CustomerProfileInterview | null,
    internalProfile: CustomerProfileInternalResponse | null
): { hasLink: "YES" | "NO" | null; linkType: "GRUPPO" | "SUBENTRO" | null; linkedCustomerIds: string[] } {
    const oldAnswers = (interview?.answers ?? []).filter((item) =>
        item.status === "ANSWERED" && ["PREVIOUS_FOCELDA_CUSTOMER", "CORPORATE_GROUP"].includes(item.questionId));
    const yes = oldAnswers.filter((item) => item.fieldResponses?.some((field) =>
        field.fieldKey === (item.questionId === "CORPORATE_GROUP" ? "HAS_CORPORATE_GROUP_LINK" : "HAS_PREVIOUS_CUSTOMER_LINK")
        && field.capturedValue === "YES"));
    if (yes.length > 1) return { hasLink: null, linkType: null, linkedCustomerIds: [] };
    const selected = yes[0];
    if (selected) {
        const linkType = selected.questionId === "CORPORATE_GROUP" ? "GRUPPO" : "SUBENTRO";
        const ids = selected.fieldResponses?.find((item) => item.fieldKey === "CLIENTE_COLLEGATO")?.capturedValue;
        if (isStringArray(ids) && ids.length && ids.every((id) => /^[a-f0-9]{24}$/i.test(id))) {
            return { hasLink: "YES", linkType, linkedCustomerIds: ids };
        }
        // Risposta storica incompleta: l'operatore deve scegliere nuovamente.
        return { hasLink: null, linkType: null, linkedCustomerIds: [] };
    }
    const links = internalProfile?.profile?.links;
    const ids = links?.linkedCustomerIds ?? [];
    if ((links?.linkType === "GRUPPO" || links?.linkType === "SUBENTRO") && ids.length
        && ids.every((id) => /^[a-f0-9]{24}$/i.test(id))) {
        return { hasLink: "YES", linkType: links.linkType, linkedCustomerIds: ids };
    }
    const oldNo = oldAnswers.filter((item) => item.fieldResponses?.some((field) =>
        field.fieldKey === (item.questionId === "CORPORATE_GROUP" ? "HAS_CORPORATE_GROUP_LINK" : "HAS_PREVIOUS_CUSTOMER_LINK")
        && field.capturedValue === "NO"));
    if (oldNo.length === 2) return { hasLink: "NO", linkType: null, linkedCustomerIds: [] };
    return { hasLink: null, linkType: null, linkedCustomerIds: [] };
}

/** UI-only placeholder. No MongoDB document is created until the first saved answer. */
export function createLocalInterviewDraft(data: CustomerProfileInterviewTemplateResponse): CustomerProfileInterview {
    const firstId = data.applicability.applicableQuestionIds[0] ?? null;
    const firstPhase = data.template.phases.find((phase) => phase.entries.some((entry) => entry.id === firstId));
    return {
        id: "",
        customer: data.customer,
        templateKey: data.template.key,
        templateVersion: data.template.version,
        status: "IN_PROGRESS",
        version: 0,
        baseProfileVersion: 0,
        reviewRequiredQuestionIds: [],
        currentTemplateVersion: data.template.version,
        supersedesInterviewId: null,
        currentPhase: firstPhase?.index ?? 0,
        currentQuestionId: firstId,
        progress: {
            templateQuestionCount: data.template.questionCount,
            applicableQuestionCount: data.applicability.applicableQuestionCount,
            answeredCount: 0,
            skippedCount: 0,
            recordedCount: 0,
            percentage: 0,
        },
        answers: [],
        specializationSummary: null,
        startedAt: null,
        startedBy: null,
        pausedAt: null,
        pausedBy: null,
        completedAt: null,
        completedBy: null,
        cancelledAt: null,
        cancelledBy: null,
        lastActivityAt: null,
        createdAt: null,
        updatedAt: null,
        updatedBy: null,
        access: { ...data.access },
    };
}

function formatDate(value: string | Date | null | undefined): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

function statusClasses(status: CustomerProfileInterview["status"]): string {
    if (status === "COMPLETED") return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300";
    if (status === "CANCELLED") return "border-neutral-300 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";
    return "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/20 dark:text-sky-300";
}

function sourceBadge(source: CustomerProfileInterviewSourceContext["fields"][string] | undefined) {
    if (!source || source.availability === "MISSING") return null;
    return (
        <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
            <FiDatabase className="text-[10px]" /> {INTERVIEW_SOURCE_LABELS[source.valueSource]}
        </span>
    );
}

function asString(value: CustomerProfileInterviewValue): string {
    if (value == null) return "";
    if (Array.isArray(value)) return value.map((item) => typeof item === "object" && item !== null ? ("supplierName" in item ? item.supplierName : [item.firstName, item.lastName, item.email].filter(Boolean).join(" ")) : String(item ?? "")).filter(Boolean).join(", ");
    return String(value);
}

function asStringArray(value: CustomerProfileInterviewValue): string[] {
    if (Array.isArray(value)) return value.filter((item): item is string | number | boolean => typeof item !== "object" && item !== null).map((item) => String(item).trim()).filter(Boolean);
    if (typeof value === "string" && value.trim()) return value.split(",").map((item) => item.trim()).filter(Boolean);
    return [];
}

function asContacts(value: CustomerProfileInterviewValue): CustomerProfileInterviewContact[] {
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CustomerProfileInterviewContact => item !== null && typeof item === "object" && !Array.isArray(item) && !("supplierName" in item))
        .map((item) => ({ firstName: item.firstName ?? "", lastName: item.lastName ?? "", email: item.email ?? "" }));
}

const ContactEditor: React.FC<{
    contacts: CustomerProfileInterviewContact[];
    disabled: boolean;
    onChange: (contacts: CustomerProfileInterviewContact[]) => void;
}> = ({ contacts, disabled, onChange }) => {
    const change = (index: number, key: "firstName" | "lastName" | "email", value: string) => {
        const next = contacts.map((item, i) => i === index ? { ...item, [key]: value } : item);
        onChange(next);
    };
    return (
        <div className="space-y-3 md:col-span-2">
            {contacts.map((contact, index) => (
                <div key={index} className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 dark:border-neutral-700 dark:bg-neutral-800/30">
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Referente {index + 1}</span>
                        <button type="button" disabled={disabled} aria-label={`Rimuovi referente ${index + 1}`} onClick={() => onChange(contacts.filter((_, i) => i !== index))}
                            className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/30"><FiTrash2 /></button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {([['firstName','Nome'],['lastName','Cognome'],['email','Email']] as const).map(([key,label]) => (
                            <FDInput key={key} label={label} type={key === "email" ? "email" : "text"} value={String(contact[key] ?? "")}
                                onChange={(event) => change(index,key,event.target.value)} size="sm" fullWidth disabled={disabled} />
                        ))}
                    </div>
                </div>
            ))}
            <button type="button" disabled={disabled || contacts.length >= 30}
                onClick={() => onChange([...contacts, { firstName: "", lastName: "", email: "" }])}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-50 dark:border-sky-900/60 dark:bg-sky-950/20 dark:text-sky-300">
                <FiPlus /> Aggiungi referente
            </button>
            <p className="text-[11px] text-neutral-500">Per salvare un referente è sufficiente compilare un solo campo. Potrai integrarlo o modificarlo in seguito.</p>
        </div>
    );
};

function parseNumber(value: string): number | null {
    const normalized = value.trim();
    if (!normalized) return null;
    const parsed = Number(normalized.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
}

function multiSelectPriorityMeta(fieldKey: string): { priority: boolean; priorityLabel?: string; maxSelections?: number } {
    if (fieldKey === "MICROSETTORI") {
        return {
            priority: true,
            priorityLabel: "1ª selezione = specializzazione prevalente",
            maxSelections: 3,
        };
    }
    if (fieldKey === "SERVICE_ASSEMBLY_RENTAL_CHOICE") {
        return { priority: false, maxSelections: 2 };
    }
    if (fieldKey === "BRAND_TRATTATI") {
        return {
            priority: true,
            priorityLabel: "Ordine di selezione = priorità",
        };
    }
    return { priority: false };
}

function fallbackOptions(fieldKey: string): FDSelectOption<string>[] {
    if (fieldKey === "COMMERCIAL_SERVICE_MODE") {
        return [
            { value: "CASH AND CARRY", label: "Al Cash and Carry · ritiro con commerciale dedicato" },
            { value: "SUPPORTO COMM/AGENTE", label: "Con spedizione · logistica centrale e commerciale interno" },
        ];
    }
    if (fieldKey === "INTERVIEW_AVAILABILITY") {
        return [
            { value: "AVAILABLE_NOW", label: "Disponibile ora" },
            { value: "CALL_BACK", label: "Da richiamare" },
        ];
    }
    if (fieldKey === "STATO_PROFILAZIONE") {
        return [
            { value: "IN_CORSO", label: "Non ancora completa" },
            { value: "PROFILATO", label: "Completa" },
            { value: "DA_RIVEDERE", label: "Da rivedere" },
        ];
    }
    return [];
}

const ProgressBar: React.FC<{ percentage: number }> = ({ percentage }) => (
    <div className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800" aria-label={`Avanzamento intervista ${percentage}%`}>
        <div className="h-full rounded-full bg-sky-500 transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }} />
    </div>
);

/**
 * A restrained, radial success micro-animation (not falling, grid-aligned confetti).
 * Static particle coordinates guarantee identical rendering on every replay and
 * avoid randomness during React render. All decorations are non-interactive.
 */
const COMPLETION_SPARKS = [
    { x: -112, y: -23, size: 4, tint: "#10b981", delay: 0.08, star: false },
    { x: -94, y: -77, size: 11, tint: "#0ea5e9", delay: 0.18, star: true },
    { x: -40, y: -106, size: 3, tint: "#34d399", delay: 0.04, star: false },
    { x: 28, y: -104, size: 5, tint: "#14b8a6", delay: 0.14, star: false },
    { x: 94, y: -71, size: 10, tint: "#f5b84c", delay: 0.10, star: true },
    { x: 121, y: -10, size: 4, tint: "#0ea5e9", delay: 0.21, star: false },
    { x: 105, y: 56, size: 4, tint: "#34d399", delay: 0.11, star: false },
    { x: 70, y: 91, size: 9, tint: "#10b981", delay: 0.23, star: true },
    { x: 14, y: 116, size: 3, tint: "#f5b84c", delay: 0.05, star: false },
    { x: -57, y: 88, size: 4, tint: "#0ea5e9", delay: 0.17, star: false },
    { x: -100, y: 50, size: 9, tint: "#34d399", delay: 0.12, star: true },
    { x: -64, y: -21, size: 3, tint: "#f5b84c", delay: 0.20, star: false },
] as const;

/** Shared animated view: quick read-only summary or confirmed lifecycle completion. */
function InterviewCompletionCelebration({
    interview,
    progress,
    quickPreview,
    hasUnsavedChanges,
    onReview,
    canEdit,
}: {
    interview: CustomerProfileInterview;
    progress: CustomerProfileInterviewProgress;
    quickPreview: boolean;
    hasUnsavedChanges: boolean;
    onReview: () => void;
    canEdit: boolean;
}) {
    const { answeredCount, applicableQuestionCount, skippedCount: skipped, pendingCount, percentage } = interviewSummaryCounts(progress);
    const confirmed = interview.status === "COMPLETED";
    const fullyAnswered = applicableQuestionCount > 0 && answeredCount === applicableQuestionCount;
    // The animation is local UI only; replay does not change answers or call APIs.
    const [animationCycle, setAnimationCycle] = React.useState(0);
    return (
        <MotionConfig reducedMotion="user">
            <div
                className="relative flex min-h-0 flex-1 flex-col items-center overflow-x-hidden overflow-y-auto bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/65 px-6 py-12 text-center dark:from-emerald-950/20 dark:via-neutral-900 dark:to-sky-950/15"
                role="status"
                aria-live="polite"
            >
                <motion.div
                    key={`celebration-${animationCycle}`}
                    className="relative z-10 my-auto w-full max-w-md shrink-0"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                    <div className="relative mx-auto grid h-24 w-24 place-items-center">
                        {/* A quiet halo and one expanding outline replace the old confetti rain. */}
                        <motion.span
                            className="pointer-events-none absolute inset-0 rounded-full bg-emerald-200/35 blur-xl dark:bg-emerald-400/10 motion-reduce:hidden"
                            initial={{ opacity: 0.15, scale: 0.55 }}
                            animate={{ opacity: [0.15, 0.65, 0.12], scale: [0.55, 1.3, 1.65] }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                            aria-hidden="true"
                        />
                        <motion.span
                            className="pointer-events-none absolute inset-2 rounded-full border border-emerald-400/45 dark:border-emerald-400/30 motion-reduce:hidden"
                            initial={{ opacity: 0.65, scale: 0.65 }}
                            animate={{ opacity: [0.65, 0.45, 0], scale: [0.65, 1.45, 1.85] }}
                            transition={{ duration: 1.25, delay: 0.10, ease: [0.22, 1, 0.36, 1] }}
                            aria-hidden="true"
                        />
                        <div className="pointer-events-none absolute inset-0 motion-reduce:hidden" aria-hidden="true">
                            {COMPLETION_SPARKS.map((spark, index) => (
                                <motion.span
                                    key={`${animationCycle}-${index}`}
                                    className="absolute left-1/2 top-1/2 grid place-items-center rounded-full"
                                    style={{ color: spark.tint, width: spark.size, height: spark.size }}
                                    initial={{ x: 0, y: 0, opacity: 0, scale: 0.2 }}
                                    animate={{
                                        x: [0, spark.x * 0.6, spark.x],
                                        y: [0, spark.y * 0.6, spark.y],
                                        opacity: [0, 0.85, 0],
                                        scale: [0.2, 1, 0.5],
                                    }}
                                    transition={{ duration: 1.25, delay: spark.delay, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    {spark.star
                                        ? <TbSparkles size={spark.size} strokeWidth={2} />
                                        : <span className="h-full w-full rounded-full bg-current" />}
                                </motion.span>
                            ))}
                        </div>
                        <motion.div
                            className="relative z-10 grid h-[74px] w-[74px] place-items-center rounded-[24px] border border-emerald-200/70 bg-white text-emerald-600 shadow-[0_18px_40px_-18px_rgba(5,150,105,0.55)] dark:border-emerald-700/50 dark:bg-emerald-950 dark:text-emerald-300"
                            initial={{ opacity: 0, y: 8, scale: 0.75 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ type: "spring", stiffness: 260, damping: 19, delay: 0.05 }}
                        >
                            {!confirmed ? (
                                <span className="text-xl font-bold tabular-nums text-sky-700 dark:text-sky-300" aria-hidden="true">{percentage}%</span>
                            ) : <svg width="43" height="43" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                                <motion.circle
                                    cx="22" cy="22" r="17.5"
                                    stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"
                                    initial={{ pathLength: 0, opacity: 0.5 }}
                                    animate={{ pathLength: 1, opacity: 1 }}
                                    transition={{ duration: 0.65, delay: 0.13, ease: "easeInOut" }}
                                />
                                <motion.path
                                    d="M13 22.5L19.2 28L31 16.7"
                                    stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round"
                                    initial={{ pathLength: 0, opacity: 0 }}
                                    animate={{ pathLength: 1, opacity: 1 }}
                                    transition={{ duration: 0.45, delay: 0.53, ease: "easeOut" }}
                                />
                            </svg>}
                        </motion.div>
                    </div>
                    <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                        {!confirmed ? "Stato di avanzamento" : fullyAnswered ? "Completamento confermato" : "Intervista terminata"}
                    </p>
                    <h3 className="mt-2 text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                        {!confirmed ? "Riepilogo intervista" : fullyAnswered ? "Intervista completata!" : "Intervista terminata"}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                        {answeredCount} di {applicableQuestionCount} domande compilate · {percentage}%.
                    </p>
                    <div className="mt-4"><ProgressBar percentage={percentage} /></div>
                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Stato delle domande">
                        {[
                            {
                                label: "Compilate", count: answeredCount, color: "text-emerald-700 dark:text-emerald-300",
                                description: "Risposte salvate",
                                tooltip: "Domande con una risposta registrata. Contribuiscono alla percentuale di completamento.",
                            },
                            {
                                label: "Saltate", count: skipped, color: "text-neutral-600 dark:text-neutral-300",
                                description: "Saltate esplicitamente dall’operatore",
                                tooltip: "Domande per cui è stato premuto Salta domanda. Restano non compilate e non aumentano la percentuale di completamento.",
                            },
                            {
                                label: "Da gestire", count: pendingCount, color: "text-amber-700 dark:text-amber-300",
                                description: "Ancora da affrontare o riconfermare",
                                tooltip: "Domande senza una risposta o uno skip validi, ancora da affrontare o da riconfermare. Non contribuiscono alla percentuale di completamento.",
                            },
                        ].map(({ label, count, color, description, tooltip }) => (
                            <div
                                key={label}
                                tabIndex={0}
                                data-tooltip-id="general-customers-side-panel-tooltip"
                                data-tooltip-content={tooltip}
                                data-tooltip-place="top"
                                className="min-w-0 rounded-xl border border-neutral-200 bg-white/70 px-2 py-3 outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-neutral-800 dark:bg-neutral-900/70"
                            >
                                <p className={`text-lg font-semibold tabular-nums ${color}`}>{count}</p>
                                <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">{label}</p>
                                <p className="mt-1 text-[10px] leading-4 text-neutral-500 dark:text-neutral-400">{description}</p>
                            </div>
                        ))}
                    </div>
                    <p className="mt-3 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                        {confirmed
                            ? "La chiusura formale della Profilazione interna resta un passaggio separato."
                            : "Il riepilogo mostra solo le risposte registrate. L'intervista non viene chiusa e le domande mancanti restano da compilare."}
                    </p>
                    {quickPreview && hasUnsavedChanges && (
                        <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Le modifiche non salvate non sono incluse nel riepilogo. Torna alla domanda per salvarle.</p>
                    )}
                    <div className="mt-7 flex items-center justify-center">
                        <FDButton size="small" variant="outline" color="primary" onClick={onReview}>
                            {quickPreview ? "Torna alle domande" : canEdit ? "Rivedi e modifica le risposte" : "Rivedi le risposte"}
                        </FDButton>
                    </div>
                </motion.div>
                <div className="group absolute bottom-4 right-4 z-20">
                    <FDIconButton
                        icon={<TbSparkles size={20} aria-hidden="true" />}
                        ariaLabel="Rivedi l'animazione di completamento"
                        variant="primary"
                        size="medium"
                        rounded="full"
                        asMotion={false}
                        className="h-11 w-11 shadow-lg ring-4 ring-sky-100 transition-transform hover:scale-105 focus-visible:ring-sky-300 dark:ring-sky-900/40"
                        onClick={() => setAnimationCycle((cycle) => cycle + 1)}
                    />
                    <span
                        role="tooltip"
                        className="pointer-events-none absolute bottom-full right-0 mb-2 w-max max-w-[230px] rounded-lg bg-neutral-900 px-3 py-2 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-neutral-800"
                    >
                        Rivedi l'animazione di completamento
                    </span>
                </div>
            </div>
        </MotionConfig>
    );
}


/**
 * Second-step confirmation for a new interview cycle.
 * The Registry retains the previous cycle for audit and never clears the
 * Internal Customer Profile. This dialog must not issue writes before confirm.
 */
function InterviewRestartDialog({
    open,
    busy,
    error,
    hasUnsavedChanges,
    onCancel,
    onConfirm,
}: {
    open: boolean;
    busy: boolean;
    error: string | null;
    hasUnsavedChanges: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    const dialogRef = React.useRef<HTMLDivElement>(null);
    const cancelRef = React.useRef<HTMLButtonElement>(null);

    // Give keyboard users an intentional, safe default; restore focus on close.
    React.useEffect(() => {
        if (!open) return;
        const previous = document.activeElement;
        const frame = window.requestAnimationFrame(() => cancelRef.current?.focus());
        return () => {
            window.cancelAnimationFrame(frame);
            if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
        };
    }, [open]);

    const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== "Tab") return;
        const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []);
        if (buttons.length === 0) {
            event.preventDefault();
            return;
        }
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    };

    return (
        <FDDialog
            open={open}
            onClose={() => { if (!busy) onCancel(); }}
            disableBackdropClose={busy}
            hideActions
            size="lg"
            className="!rounded-[28px] border-neutral-200/80 shadow-[0_28px_90px_-24px_rgba(15,23,42,0.35)] dark:border-neutral-700/80"
        >
            <MotionConfig reducedMotion="user">
                <div
                    ref={dialogRef}
                    role="dialog"
                    aria-modal="true"
                    aria-busy={busy}
                    aria-labelledby="interview-restart-title"
                    aria-describedby="interview-restart-description"
                    onKeyDown={handleDialogKeyDown}
                    className="relative"
                >
                    <div className="pointer-events-none absolute -left-5 -right-5 -top-4 h-40 overflow-hidden rounded-t-[28px]" aria-hidden="true">
                        <div className="absolute -right-12 -top-28 h-64 w-64 rounded-full bg-amber-100/80 blur-3xl dark:bg-amber-500/10" />
                        <div className="absolute left-1/4 -top-24 h-48 w-48 rounded-full bg-sky-100/80 blur-3xl dark:bg-sky-500/10" />
                    </div>
                    <div className="relative flex flex-col items-center pb-2 pt-3 text-center">
                        <div className="relative mb-5 grid h-[82px] w-[82px] place-items-center">
                            <motion.span
                                aria-hidden="true"
                                className="absolute inset-0 rounded-[26px] border border-amber-200/75 dark:border-amber-800/50"
                                initial={{ scale: 0.75, opacity: 0 }}
                                animate={{ scale: 1.18, opacity: [0, 0.7, 0.28] }}
                                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            />
                            <motion.div
                                className="relative grid h-[70px] w-[70px] place-items-center rounded-[22px] border border-amber-200 bg-gradient-to-br from-amber-50 to-white text-amber-600 shadow-[0_18px_34px_-20px_rgba(217,119,6,0.6)] dark:border-amber-800/60 dark:from-amber-950/65 dark:to-neutral-900 dark:text-amber-400"
                                initial={{ opacity: 0, y: 12, scale: 0.82 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ type: "spring", stiffness: 260, damping: 21 }}
                            >
                                <motion.span
                                    aria-hidden="true"
                                    initial={{ rotate: -60, opacity: 0 }}
                                    animate={{ rotate: 0, opacity: 1 }}
                                    transition={{ duration: 0.65, delay: 0.13, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    <FiRotateCcw size={31} strokeWidth={1.9} />
                                </motion.span>
                            </motion.div>
                        </div>
                        <motion.p
                            className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400"
                            initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: 0.10 }}
                        >
                            Conferma richiesta
                        </motion.p>
                        <h3 id="interview-restart-title" className="mt-2 text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
                            Ricominciare l'intervista?
                        </h3>
                        <p id="interview-restart-description" className="mt-2 max-w-sm text-sm leading-6 text-neutral-500 dark:text-neutral-400">
                            Questa operazione <strong>azzererà sia l'intervista sia tutti i campi della Profilazione interna NEX</strong>.
                            Conferma solo se vuoi ripartire con una compilazione completamente nuova.
                        </p>
                    </div>

                    <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
                        <motion.div
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.12, ease: "easeOut" }}
                            className="rounded-2xl border border-amber-200/80 bg-amber-50/65 p-4 dark:border-amber-900/60 dark:bg-amber-950/20"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                                <FiRotateCcw size={18} aria-hidden="true" />
                            </div>
                            <p className="mt-3 text-xs font-bold text-neutral-900 dark:text-neutral-100">Intervista azzerata</p>
                            <p className="mt-1.5 text-[11px] leading-[1.65] text-neutral-600 dark:text-neutral-400">
                                Tutte le risposte verranno svuotate e ripartirai dalla prima domanda.
                            </p>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.20, ease: "easeOut" }}
                            className="rounded-2xl border border-rose-200/80 bg-rose-50/65 p-4 dark:border-rose-900/60 dark:bg-rose-950/20"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">
                                <FiTrash2 size={18} aria-hidden="true" />
                            </div>
                            <p className="mt-3 text-xs font-bold text-neutral-900 dark:text-neutral-100">Profilazione interna azzerata</p>
                            <p className="mt-1.5 text-[11px] leading-[1.65] text-neutral-600 dark:text-neutral-400">
                                Tutti i campi commerciali tornano vuoti, inclusi brand, mercati, Business Unit e valutazioni.
                            </p>
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.24 }}
                        className="mt-4 flex items-start gap-2 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-3 text-[11px] leading-5 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-800/40 dark:text-neutral-300"
                    >
                        <FiArchive size={15} className="mt-0.5 shrink-0 text-neutral-500" aria-hidden="true" />
                        <span>Le revisioni precedenti rimangono nello storico per tracciabilità. I dati anagrafici e AS400 non vengono modificati.</span>
                    </motion.div>
                    {hasUnsavedChanges && (
                        <div role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                            Attenzione: le modifiche alla domanda corrente non ancora salvate verranno perse.
                        </div>
                    )}
                    {error && (
                        <div role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                            {error}
                        </div>
                    )}
                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-800 sm:flex-row sm:justify-end">
                        <FDButton
                            ref={cancelRef}
                            type="button"
                            asMotion={false}
                            variant="outline"
                            color="neutral"
                            disabled={busy}
                            onClick={onCancel}
                        >
                            Mantieni intervista
                        </FDButton>
                        <FDButton
                            type="button"
                            asMotion={false}
                            variant="solid"
                            color="warning"
                            icon={<FiRotateCcw aria-hidden="true" />}
                            loading={busy}
                            disabled={busy}
                            onClick={onConfirm}
                        >
                            Sì, azzera e ricomincia
                        </FDButton>
                    </div>
                </div>
            </MotionConfig>
        </FDDialog>
    );
}

const LoadingCard: React.FC = () => (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="h-4 w-44 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="mt-4 h-20 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-800/70" />
    </div>
);

export const CustomerProfileInterviewWorkspace: React.FC<{
    customerCode: string;
    anagrafica?: AnyRecord | null;
    creditsProfile?: AnyRecord | null;
    creditSafe?: AnyRecord | null;
    internalProfile?: CustomerProfileInternalResponse | null;
    internalOptions?: CustomerProfileInternalOptions | null;
    onReloadInternal?: () => Promise<CustomerProfileInternalResponse | null>;
}> = ({
    customerCode,
    anagrafica = null,
    creditsProfile = null,
    creditSafe = null,
    internalProfile = null,
    internalOptions = null,
    onReloadInternal,
}) => {
    const [templateResponse, setTemplateResponse] = React.useState<CustomerProfileInterviewTemplateResponse | null>(null);
    const [interview, setInterview] = React.useState<CustomerProfileInterview | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [busy, setBusy] = React.useState(false);
    const [verifyingPartnership, setVerifyingPartnership] = React.useState<string | null>(null);
    const [error, setError] = React.useState<string | null>(null);
    const [profileVersionConflict, setProfileVersionConflict] = React.useState(false);
    const [interviewVersionConflict, setInterviewVersionConflict] = React.useState(false);
    const [completionView, setCompletionView] = React.useState<"confirmed" | "preview" | null>(null);
    const [registrationAssessment, setRegistrationAssessment] = React.useState<{ customerCode: string; interviewId: string | null; level: string } | null>(null);
    const handleRegistrationAssessmentConflict = React.useCallback((failure: unknown) => {
        if (isInternalProfileVersionConflict(failure)) setProfileVersionConflict(true);
        if (isInterviewVersionConflict(failure)) setInterviewVersionConflict(true);
    }, []);
    React.useEffect(() => { if (!completionView) setRegistrationAssessment(null); }, [completionView, customerCode]);
    const [showRestartDialog, setShowRestartDialog] = React.useState(false);
    const [restartError, setRestartError] = React.useState<string | null>(null);
    /** Avoid hydrating from stale parent profile props after an atomic destructive reset. */
    const [internalResetNeedsRefresh, setInternalResetNeedsRefresh] = React.useState(false);
    const [selectedQuestionId, setSelectedQuestionId] = React.useState<string | null>(null);
    const [capturedValues, setCapturedValues] = React.useState<Record<string, CustomerProfileInterviewValue>>(EMPTY_VALUES);
    const [cashDivisionOptions, setCashDivisionOptions] = React.useState<FDSelectOption<string>[]>([]);
    const [cashDivisionsLoading, setCashDivisionsLoading] = React.useState(false);
    const [cashDivisionsError, setCashDivisionsError] = React.useState<string | null>(null);
    const [rawResponse, setRawResponse] = React.useState("");
    const [draftBaseline, setDraftBaseline] = React.useState<InterviewDraftBaseline | null>(null);
    const loadAbortRef = React.useRef<AbortController | null>(null);
    const questionListRef = React.useRef<HTMLDivElement | null>(null);
    const restartInFlightRef = React.useRef(false);

    const applicableIds = templateResponse?.applicability.applicableQuestionIds ?? [];
    const answerMap = React.useMemo(() => interviewAnswerMap(interview), [interview]);
    const { savedServiceMode, savedCustomerType, savedBrandCertifications } =
        resolveInterviewDependentAnswers(interview, answerMap);
    const applicableIdsForUi = React.useMemo(
        () => filterApplicableInterviewQuestionIds(
            applicableIds, interview?.templateVersion,
            savedServiceMode, savedCustomerType, savedBrandCertifications
        ),
        [applicableIds, interview?.templateVersion, savedServiceMode, savedCustomerType, savedBrandCertifications]
    );
    const questions = React.useMemo(
        () => interviewQuestionRefs(templateResponse?.template, applicableIdsForUi),
        [templateResponse?.template, applicableIdsForUi]
    );
    const selectedIndex = questionIndex(questions, selectedQuestionId ?? interview?.currentQuestionId);
    const selectedRef = selectedIndex >= 0 ? questions[selectedIndex] : null;
    const selectedEntry = selectedRef?.entry ?? null;
    const selectedAnswer = selectedEntry ? answerMap.get(selectedEntry.id) ?? null : null;
    const canSkipSelectedAnswer = canSkipInterviewAnswer(selectedAnswer?.status);
    const reviewRequiredIds = interview?.templateVersion !== templateResponse?.template.version
        ? (interview?.pendingTemplateReviewQuestionIds ?? [])
        : (interview?.reviewRequiredQuestionIds ?? []);
    const draftKey = selectedEntry ? JSON.stringify([customerCode, selectedEntry.id]) : null;
    const { ready: draftReady, dirty, canConfirm: canConfirmDraft } = interviewDraftActions({
        baseline: draftBaseline,
        key: draftKey,
        signature: selectedEntry ? interviewDraftSignature(selectedEntry, capturedValues, rawResponse) : null,
        hasContent: selectedEntry ? hasInterviewDraftContent(selectedEntry, capturedValues, rawResponse) : false,
        answerStatus: selectedAnswer?.status,
        needsReview: Boolean(selectedEntry && reviewRequiredIds.includes(selectedEntry.id)),
    });
    const validExplicitNoneDraft = selectedEntry?.targetFields.every((field) =>
        hasValidExplicitNoneAnswer(field.fieldKey, capturedValues[field.fieldKey])) ?? true;
    const validOpeningConsentDraft = selectedEntry?.id !== "OPENING_CONSENT"
        || isValidOpeningConsent(capturedValues.INTERVIEW_AVAILABILITY);
    const validAnswerDraft = validExplicitNoneDraft && validOpeningConsentDraft;
    const canConfirm = canConfirmDraft && validAnswerDraft;
    const profileClosed = internalProfile?.status === "PROFILATO";
    const canWrite = Boolean(templateResponse?.access?.canWrite && interview?.access?.canWrite !== false
        && !profileClosed && !internalResetNeedsRefresh);
    // Il completamento dell'intervista non equivale alla chiusura della Profilazione interna.
    const canEditAnswers = Boolean(interview && interview.status !== "CANCELLED" && !profileClosed
        && (interview.status === "IN_PROGRESS" || interview.status === "PAUSED" || interview.status === "COMPLETED"));
    const templateOutdated = Boolean(interview && templateResponse && interview.templateVersion < templateResponse.template.version
        && (interview.status !== "COMPLETED" || interview.needsTemplateRevision));
    const openingResolutionRequired = requiresOpeningResolution(
        selectedEntry?.id, canWrite && canEditAnswers && !templateOutdated, selectedAnswer
    );
    const currentSpecializationSummary = interview && interview.templateVersion >= 5
        && selectedEntry && ["SPECIALIZATION_AREAS", "PUBLIC_TENDERS_MEPA", "SERVICE_ASSEMBLY_RENTAL"].includes(selectedEntry.id)
        ? interview.specializationSummary : null;


    const shouldLoadAddresses = selectedRef?.phase.index === 1 && selectedEntry?.id === "OPERATING_ADDRESS";
    const {
        context: sourceContext,
        addressLoadState,
        addressError,
        reloadAddresses,
    } = useCustomerProfileInterviewSourceContext({
        enabled: Boolean(shouldLoadAddresses),
        customerCode,
        anagrafica,
        creditsProfile,
        creditSafe,
        internalProfile: internalResetNeedsRefresh ? null : internalProfile,
    });

    const load = React.useCallback(async (preferredQuestionId?: string | null, silent = false) => {
        loadAbortRef.current?.abort();
        const abortController = new AbortController();
        loadAbortRef.current = abortController;
        if (!silent) setLoading(true);
        setError(null);
        try {
            const [template, active] = await Promise.all([
                getCustomerProfileInterviewTemplate(customerCode, abortController),
                getActiveCustomerProfileInterview(customerCode, abortController),
            ]);
            if (abortController.signal.aborted) return;
            let effective = active;
            // Explicit, audited POST instead of a hidden write on GET. A completed record
            // remains immutable; Registry creates a linked revision with reusable answers.
            if (active?.id && active.templateVersion < template.template.version && template.access.canWrite
                && (active.status !== "COMPLETED" || active.needsTemplateRevision)) {
                try {
                    effective = await syncCustomerProfileInterviewTemplate({
                        customerCode, interviewId: active.id, expectedVersion: active.version,
                        requestId: newRequestId("customer-profile-interview-template-sync"), abortController,
                    });
                } catch (syncError) {
                    // If another tab already updated it, reload the authoritative active record.
                    const concurrent = await getActiveCustomerProfileInterview(customerCode, abortController);
                    if (!concurrent || concurrent.templateVersion < template.template.version) throw syncError;
                    effective = concurrent;
                }
            }
            if (abortController.signal.aborted) return;
            const loaded = effective ?? createLocalInterviewDraft(template);
            setTemplateResponse(template);
            setInterview(loaded);
            // Completed interviews open directly on the success view. Operators can
            // still inspect individual answers via "Rivedi le risposte".
            setCompletionView(loaded.status === "COMPLETED" ? "confirmed" : null);
            setSelectedQuestionId(preferredQuestionId && template.applicability.applicableQuestionIds.includes(preferredQuestionId)
                ? preferredQuestionId
                : effective?.currentQuestionId ?? template.applicability.applicableQuestionIds[0] ?? null);
            setProfileVersionConflict(false);
            setInterviewVersionConflict(false);
            return loaded;
        } catch (loadError: any) {
            if (abortController.signal.aborted || loadError?.name === "AbortError") return;
            setError(extractProfileApiMessage(loadError, "Impossibile caricare l'intervista cliente"));
            setProfileVersionConflict(false);
            return null;
        } finally {
            if (!abortController.signal.aborted && !silent) setLoading(false);
            if (loadAbortRef.current === abortController) loadAbortRef.current = null;
        }
    }, [customerCode]);

    const setFieldValue = React.useCallback((fieldKey: string, value: CustomerProfileInterviewValue) => {
        setCapturedValues((previous) => ({ ...previous, [fieldKey]: value }));
    }, []);

    const changeQuestion = React.useCallback((questionId: string) => {
        if (busy) return;
        if (questionId === selectedEntry?.id) {
            setCompletionView(null);
            return;
        }
        if (openingResolutionRequired) return;
        if (dirty && !window.confirm("Hai modifiche non salvate. Vuoi cambiare domanda e scartarle?")) return;
        setDraftBaseline(null);
        setCompletionView(null);
        setSelectedQuestionId(questionId);
    }, [busy, dirty, openingResolutionRequired, selectedEntry?.id]);

    /** Complete only after Registry has persisted the final answer, using its NEW version. */
    const completeSavedInterview = React.useCallback(async (record: CustomerProfileInterview): Promise<boolean> => {
        if (!record.id) return false;
        try {
            const completed = await applyCustomerProfileInterviewLifecycle({
                customerCode,
                interviewId: record.id,
                expectedVersion: record.version,
                requestId: newRequestId("customer-profile-interview-complete"),
                action: "COMPLETE",
            });
            setInterview(completed);
            setDraftBaseline(null);
            setProfileVersionConflict(false);
            setInterviewVersionConflict(false);
            setCompletionView(completed.status === "COMPLETED" ? "confirmed" : null);
            if (completed.status !== "COMPLETED") {
                setError("Le risposte sono state salvate, ma il Registry non ha confermato la chiusura dell'intervista.");
                return false;
            }
            return true;
        } catch (actionError: any) {
            // The answer has already been saved: do not claim completion on an API error.
            setError(extractProfileApiMessage(actionError, "Risposta salvata, ma non è stato possibile completare l'intervista. Riprova con 'Completa intervista'."));
            setInterviewVersionConflict(isInterviewVersionConflict(actionError));
            setProfileVersionConflict(isInternalProfileVersionConflict(actionError));
            return false;
        }
    }, [customerCode]);

    const lifecycle = React.useCallback(async (action: "COMPLETE") => {
        if (!interview?.id || action !== "COMPLETE") return;
        setBusy(true);
        setError(null);
        try {
            await completeSavedInterview(interview);
        } finally {
            setBusy(false);
        }
    }, [completeSavedInterview, interview]);

    const fieldResponsesForSave = React.useCallback((entry: CustomerProfileInterviewTemplateEntry): CustomerProfileInterviewFieldResponse[] => {
        return entry.targetFields
            .filter((field) => field.domain !== "SYSTEM")
            .map((field) => buildFieldResponse({
                field,
                sourceContext,
                capturedValue: capturedValues[field.fieldKey] ?? null,
                saved: selectedAnswer?.fieldResponses?.find((item) => item.fieldKey === field.fieldKey) ?? null,
            }));
    }, [capturedValues, selectedAnswer, sourceContext]);

    const saveAnswer = React.useCallback(async (status: "ANSWERED" | "SKIPPED", confirmUnchanged = false) => {
        if (!interview || !selectedEntry || busy || !draftReady) return;
        if (status === "SKIPPED" && !canSkipSelectedAnswer) return;
        if (status === "ANSWERED" && (!validAnswerDraft || !(confirmUnchanged ? canConfirm : dirty))) return;
        setBusy(true);
        setError(null);
        try {
            if (status === "ANSWERED" && interview.templateVersion >= 2) {
                if (selectedEntry.responseKind === "STRUCTURED_CONTACT") {
                    const contacts = asContacts(capturedValues[selectedEntry.targetFields[0].fieldKey] ?? null);
                    if (!contacts.length || contacts.some((item) => ![item.firstName, item.lastName, item.email].some((part) => String(part ?? "").trim()))) {
                        throw new Error("Inserisci almeno un referente compilando almeno un campo per ciascun record, oppure salta la domanda.");
                    }
                }
                if (selectedEntry.responseKind === "CUSTOMER_LINK") {
                    const answerKey = selectedEntry.id === "CUSTOMER_LINKS" ? "HAS_CUSTOMER_LINK"
                        : selectedEntry.id === "CORPORATE_GROUP" ? "HAS_CORPORATE_GROUP_LINK" : "HAS_PREVIOUS_CUSTOMER_LINK";
                    if (capturedValues[answerKey] !== "YES" && capturedValues[answerKey] !== "NO") {
                        throw new Error("Seleziona Sì o No prima di salvare la risposta.");
                    }
                    if (capturedValues[answerKey] === "YES") {
                        if (capturedValues.TIPO_COLLEGAMENTO !== "GRUPPO" && capturedValues.TIPO_COLLEGAMENTO !== "SUBENTRO") {
                            throw new Error("Seleziona la tipologia di collegamento.");
                        }
                        if (asStringArray(capturedValues.CLIENTE_COLLEGATO ?? null).length === 0) {
                            throw new Error("Se hai risposto Sì, seleziona almeno un cliente collegato.");
                        }
                    }
                }
            }
            if (status === "ANSWERED" && selectedEntry.id === "CUSTOMER_LINKS"
                && capturedValues.HAS_CUSTOMER_LINK === "NO"
                && (internalProfile?.profile?.links?.linkedCustomerIds?.length ?? 0) > 0
                && !window.confirm("La risposta No rimuoverà i collegamenti già presenti nella Profilazione interna. Confermi?")) {
                return;
            }
            if (status === "ANSWERED" && interview.templateVersion >= 8 && selectedEntry.id === "OTHER_DISTRIBUTORS_VOLUME") {
                const choice = capturedValues.HAS_OTHER_DISTRIBUTORS;
                const rows = readDistributors(capturedValues.OTHER_DISTRIBUTOR_ROWS);
                if (choice !== "YES" && choice !== "NO") throw new Error("Seleziona Sì oppure No.");
                if (choice === "YES" && (rows.length === 0 || rows.some((r) => !r.supplierName.trim()))) {
                    throw new Error("Aggiungi almeno un distributore indicando il nome.");
                }
                if (choice === "NO" && rows.length) throw new Error("Con No non devono essere presenti distributori.");
            }
            if (status === "ANSWERED" && selectedEntry.responseKind === "MULTI_SELECT"
                && ["CUSTOMER_TYPES", "SERVED_MARKETS"].includes(selectedEntry.id)) {
                const key = selectedEntry.id === "CUSTOMER_TYPES" ? "CLIENTELA_RIFERIMENTO" : "MERCATO_SERVITO";
                const selected = capturedValues[key];
                const allowed = new Set(selectedEntry.id === "CUSTOMER_TYPES"
                    ? (selectedEntry.selectOptions ?? []).map((option) => option.value)
                    : taxonomyOptionsForField(selectedEntry.targetFields[0], internalOptions).map((option) => option.value));
                if (!isStringArray(selected) || selected.length === 0
                    || selected.some((item) => !allowed.has(item))
                    || new Set(selected).size !== selected.length) {
                    throw new Error("Seleziona uno o più valori validi e distinti dal catalogo.");
                }
            }
            if (status === "ANSWERED" && selectedEntry.id === "SERVICE_ASSEMBLY_RENTAL"
                && interview.templateVersion >= 14) {
                const selected = capturedValues.SERVICE_ASSEMBLY_RENTAL_CHOICE;
                const allowed = new Set(["NONE", "CENTRO ASSISTENZA E RIPARAZIONI", "ASSEMBLATORE / PRODUTTORE", "NOLEGGIO OPERATIVO"]);
                if (!isStringArray(selected) || selected.length === 0 || selected.length > 2
                    || selected.some((item) => !allowed.has(item))
                    || new Set(selected).size !== selected.length
                    || (selected.includes("NONE") && selected.length > 1)) {
                    throw new Error("Seleziona massimo due attività distinte, oppure Nessuna delle tre.");
                }
            }
            if (status === "ANSWERED" && selectedEntry.id === "BU_AREAS") {
                const choices = capturedValues.BU_AREAS;
                const allowed = new Set(["SERVER", "AUDIO_VIDEO", "CYBERSECURITY"]);
                if (!isStringArray(choices) || choices.some((choice) => !allowed.has(choice))
                    || new Set(choices).size !== choices.length) {
                    throw new Error("Seleziona Business Unit valide oppure conferma nessuna selezione.");
                }
            }
            if (status === "ANSWERED" && interview.templateVersion >= 5 && selectedEntry.id === "SPECIALIZATION_AREAS") {
                const choices = asStringArray(capturedValues.MICROSETTORI ?? null);
                if (choices.length === 0 || choices.length > 3 || new Set(choices).size !== choices.length) {
                    throw new Error("Seleziona da una a tre specializzazioni distinte.");
                }
            }
            if (status === "ANSWERED" && interview.templateVersion >= 3 && selectedEntry.id === "COMMERCIAL_RELATIONSHIP_MODE"
                && !["CASH AND CARRY", "SUPPORTO COMM/AGENTE"].includes(String(capturedValues.COMMERCIAL_SERVICE_MODE ?? ""))) {
                throw new Error("Seleziona Cash and Carry oppure Con spedizione.");
            }
            if (status === "ANSWERED" && interview.templateVersion >= 3 && selectedEntry.id === "CASH_BRANCH"
                && !cashDivisionOptions.some((item) => item.value === capturedValues.CODICE_DIVISIONE)) {
                throw new Error("Seleziona una divisione Cash valida dall'elenco AS400.");
            }
            if (status === "ANSWERED" && interview.templateVersion >= 6 && selectedEntry.id === "STRONGEST_MARKET") {
                const choice = capturedValues.HAS_STRONGEST_MARKET;
                const selected = capturedValues.MERCATO_PREVALENTE;
                const allowedMarkets = taxonomyOptionsForField(selectedEntry.targetFields[1], internalOptions)
                    .map((item) => item.value);
                if (choice !== "YES" && choice !== "NO") throw new Error("Scegli Sì oppure Nessuno prevale.");
                if (choice === "YES" && (!allowedMarkets.includes(String(selected ?? "")) || selected === "ALTRO / DA VERIFICARE")) {
                    throw new Error("Seleziona un settore prevalente dall'elenco Mercato servito.");
                }
                if (choice === "NO" && selected !== "ALTRO / DA VERIFICARE") {
                    throw new Error("Con Nessuno prevale viene registrato ALTRO / DA VERIFICARE.");
                }
            }
            const fieldResponses = status === "SKIPPED" ? [] : fieldResponsesForSave(selectedEntry);
            const normalizedRaw = rawResponse.trim();
            const fallbackRaw = selectedEntry.responseKind === "TEXT" && selectedEntry.targetFields.length === 1
                ? asString(capturedValues[selectedEntry.targetFields[0].fieldKey]).trim()
                : "";
            const answer: CustomerProfileInterviewAnswerInput = {
                status,
                rawResponse: status === "SKIPPED" ? null : normalizedRaw || fallbackRaw || null,
                fieldResponses,
            };
            let persistedInterview = interview;
            if (!persistedInterview.id) {
                try {
                    persistedInterview = await startCustomerProfileInterview({
                        customerCode,
                        requestId: newRequestId("customer-profile-interview-start"),
                    });
                } catch (startError: any) {
                    // Un secondo operatore o tab può aver creato l'intervista per primo.
                    // Riutilizziamo quella attiva, ma conserviamo optimistic versioning.
                    const active = await getActiveCustomerProfileInterview(customerCode);
                    if (!active || active.status === "COMPLETED") throw startError;
                    persistedInterview = active;
                }
                setInterview(persistedInterview);
                if (persistedInterview.templateVersion !== interview.templateVersion) {
                    throw new Error("Un'altra sessione ha avviato un questionario differente. Ricarica l'intervista prima di salvare.");
                }
            }
            const updated = await saveCustomerProfileInterviewAnswer({
                customerCode,
                interviewId: persistedInterview.id,
                questionId: selectedEntry.id,
                expectedVersion: persistedInterview.version,
                requestId: newRequestId("customer-profile-interview-answer"),
                answer,
            });
            setInterview(updated);
            setDraftBaseline(null);
            setProfileVersionConflict(false);
            setInterviewVersionConflict(false);
            // Navigate forward to the next incomplete applicable question, including
            // previously skipped answers. Only wrap to unprocessed/review entries.
            const savedAnswers = interviewAnswerMap(updated);
            const dependent = resolveInterviewDependentAnswers(updated, savedAnswers);
            const refreshedQuestionIds = filterApplicableInterviewQuestionIds(
                templateResponse?.applicability.applicableQuestionIds ?? [],
                updated.templateVersion,
                dependent.savedServiceMode,
                dependent.savedCustomerType,
                dependent.savedBrandCertifications
            );
            const remainingQuestionId = nextIncompleteInterviewQuestionId(
                interviewQuestionRefs(templateResponse?.template, refreshedQuestionIds).map((item) => item.entry.id),
                updated.answers,
                updated.reviewRequiredQuestionIds,
                selectedEntry.id
            );
            const wasOutstanding = !selectedAnswer
                || (interview.reviewRequiredQuestionIds ?? []).includes(selectedEntry.id);
            setSelectedQuestionId(remainingQuestionId ?? selectedEntry.id);
            // Auto-complete only when the just-saved question WAS outstanding and
            // the authoritative Registry progress confirms there are no questions
            // left. A second request performs the audited lifecycle transition.
            if (wasOutstanding && isInterviewReadyForCompletion(updated.progress)
                && !remainingQuestionId && updated.status !== "COMPLETED") {
                await completeSavedInterview(updated);
            }
            // La risposta e la profilazione sono committate nella stessa transazione.
            // Il refresh e' soltanto una lettura; un suo errore non invalida il salvataggio.
            if (updated.syncedProfileVersion !== persistedInterview.syncedProfileVersion) {
                void onReloadInternal?.().catch(() => undefined);
            }
        } catch (saveError: any) {
            setError(extractProfileApiMessage(saveError, "Impossibile salvare la risposta"));
            setProfileVersionConflict(isInternalProfileVersionConflict(saveError));
            setInterviewVersionConflict(isInterviewVersionConflict(saveError));
        } finally {
            setBusy(false);
        }
    }, [busy, canConfirm, canSkipSelectedAnswer, capturedValues, completeSavedInterview, customerCode, dirty, draftReady, fieldResponsesForSave, internalOptions, internalProfile,
        interview, onReloadInternal, rawResponse, selectedAnswer, selectedEntry, templateResponse, validAnswerDraft]);

    // Declare effects after the remaining Hooks. Their dependency arrays and
    // cleanup behavior are unchanged; no Hook is placed after an effect callback.
    React.useEffect(() => {
        if (!interview || interview.templateVersion < 3 || selectedEntry?.id !== "CASH_BRANCH") return;
        const abortController = new AbortController();
        setCashDivisionsLoading(true);
        setCashDivisionsError(null);
        void getCustomerProfileCashDivisions(customerCode, abortController)
            .then((response) => {
                if (!abortController.signal.aborted) setCashDivisionOptions(response.items);
            })
            .catch((error) => {
                if (!abortController.signal.aborted) {
                    setCashDivisionOptions([]);
                    setCashDivisionsError(extractProfileApiMessage(error, "Impossibile caricare le divisioni Cash da AS400"));
                }
            })
            .finally(() => {
                if (!abortController.signal.aborted) setCashDivisionsLoading(false);
            });
        return () => abortController.abort();
    }, [customerCode, interview?.templateVersion, selectedEntry?.id]);

    React.useEffect(() => {
        void load();
        return () => loadAbortRef.current?.abort();
    }, [load]);

    React.useEffect(() => {
        setShowRestartDialog(false);
        setRestartError(null);
        setInternalResetNeedsRefresh(false);
    }, [customerCode]);

    React.useEffect(() => {
        if (!selectedEntry) {
            setCapturedValues(EMPTY_VALUES);
            setRawResponse("");
            setDraftBaseline(null);
            return;
        }
        if (dirty) return;
        const values: Record<string, CustomerProfileInterviewValue> = {};
        for (const field of selectedEntry.targetFields) {
            const isLinkQuestionV2 = (interview?.templateVersion ?? 0) >= 2 &&
                (selectedEntry.id === "PREVIOUS_FOCELDA_CUSTOMER" || selectedEntry.id === "CORPORATE_GROUP" || selectedEntry.id === "CUSTOMER_LINKS");
            values[field.fieldKey] = isLinkQuestionV2
                ? (selectedAnswer?.fieldResponses?.find((item) => item.fieldKey === field.fieldKey)?.capturedValue ?? null)
                : initialCapturedValue(
                    field,
                    sourceContext,
                    selectedAnswer,
                    latestInterviewFieldResponse(interview, field.fieldKey, selectedEntry.id)
                );
        }
        if (selectedEntry.id === "CUSTOMER_LINKS" && !selectedAnswer) {
            const draft = legacyCustomerLinksPrefill(interview, internalResetNeedsRefresh ? null : internalProfile);
            values.HAS_CUSTOMER_LINK = draft.hasLink;
            values.TIPO_COLLEGAMENTO = draft.linkType;
            values.CLIENTE_COLLEGATO = draft.linkedCustomerIds;
        }
        if (selectedEntry.id === "BU_AREAS" && !selectedAnswer) {
            const legacyKeys = [
                ["BU_SERVER", "SERVER"],
                ["BU_AUDIO_VIDEO", "AUDIO_VIDEO"],
                ["BU_CYBERSECURITY", "CYBERSECURITY"],
            ] as const;
            const recorded = legacyKeys.filter(([id]) => interview?.answers?.some((answer) => answer.questionId === id && answer.status === "ANSWERED"));
            values.BU_AREAS = recorded.length
                ? recorded.filter(([id]) => interview?.answers?.some((answer) => answer.questionId === id
                    && answer.fieldResponses?.some((field) => field.fieldKey === id && field.capturedValue === "YES")))
                    .map(([, code]) => code)
                : (Array.isArray(values.BU_AREAS) ? values.BU_AREAS : []);
        }
        if ((interview?.templateVersion ?? 0) >= 6 && selectedEntry.id === "CUSTOMER_TYPES") {
            const allowed = new Set(selectedEntry.selectOptions?.map((option) => option.value) ?? []);
            if (selectedEntry.responseKind === "MULTI_SELECT") {
                const current = values.CLIENTELA_RIFERIMENTO;
                const selected = typeof current === "string" ? [current] : Array.isArray(current) ? current : [];
                values.CLIENTELA_RIFERIMENTO = selected.filter((item): item is string => typeof item === "string" && allowed.has(item));
            } else if (!allowed.has(String(values.CLIENTELA_RIFERIMENTO ?? ""))) {
                values.CLIENTELA_RIFERIMENTO = null;
            }
        }
        if (selectedEntry.id === "SERVICE_ASSEMBLY_RENTAL"
            && (interview?.templateVersion ?? 0) >= 14 && selectedEntry.responseKind === "MULTI_SELECT") {
            const existing = values.SERVICE_ASSEMBLY_RENTAL_CHOICE;
            values.SERVICE_ASSEMBLY_RENTAL_CHOICE = typeof existing === "string" ? [existing]
                : Array.isArray(existing) ? existing.filter((v): v is string => typeof v === "string") : [];
        }
        if (selectedEntry.id === "SERVED_MARKETS" && selectedEntry.responseKind === "MULTI_SELECT") {
            const current = values.MERCATO_SERVITO;
            values.MERCATO_SERVITO = typeof current === "string" ? [current]
                : Array.isArray(current) ? current : [];
        }
        if ((interview?.templateVersion ?? 0) >= 7 && ["BU_SERVER", "BU_AUDIO_VIDEO", "BU_CYBERSECURITY"].includes(selectedEntry.id)) {
            const key = selectedEntry.targetFields[0]?.fieldKey;
            if (key && values[key] !== "YES" && values[key] !== "NO") values[key] = null;
        }
        for (const field of selectedEntry.targetFields) {
            if (!supportsExplicitNone(field.fieldKey)) continue;
            const savedAnswered = selectedAnswer?.status === "ANSWERED"
                && selectedAnswer.fieldResponses?.some((response) => response.fieldKey === field.fieldKey);
            values[field.fieldKey] = initialExplicitNoneValue(field.fieldKey, values[field.fieldKey], Boolean(savedAnswered));
        }
        const initialRaw = selectedAnswer?.rawResponse ?? "";
        setCapturedValues(values);
        setRawResponse(initialRaw);
        setDraftBaseline(draftKey === null ? null : {
            key: draftKey,
            signature: interviewDraftSignature(selectedEntry, values, initialRaw),
        });
    }, [selectedEntry, selectedAnswer, sourceContext, dirty, draftKey, draftReady, interview, internalProfile, internalResetNeedsRefresh]);

    /** Fetch the authoritative interview revision without reloading the entire page.
     * Never reuse the stale expectedVersion or silently discard unsaved answers.
     */
    const refreshAfterInterviewConflict = async () => {
        if (busy || loading) return;
        if (dirty && !window.confirm(
            "L'intervista è stata aggiornata in un'altra sessione. Le modifiche non salvate a questa domanda verranno scartate. Vuoi caricare la versione più recente?"
        )) return;
        setBusy(true);
        try {
            const latest = await load(selectedQuestionId, true);
            if (!latest) {
                setInterviewVersionConflict(true);
                return;
            }
            // The existing hydration effect reloads the persisted answer for this question.
            setDraftBaseline(null);
            setInterviewVersionConflict(false);
            setError(null);
        } catch (reloadError: any) {
            setError(extractProfileApiMessage(reloadError, "Impossibile aggiornare l'intervista"));
            setInterviewVersionConflict(true);
        } finally {
            setBusy(false);
        }
    };

    /** Read both current resources, then explicitly acknowledge a newer profile revision
     * with optimistic locking and audit. No answer or profile fields are overwritten.
     */
    const refreshAfterProfileConflict = async () => {
        if (busy || loading || !onReloadInternal) return;
        if (dirty && !window.confirm("Hai modifiche all'intervista non salvate. Ricaricando i dati verranno scartate. Vuoi continuare?")) return;
        setBusy(true);
        try {
            const latestProfile = await onReloadInternal();
            if (!latestProfile) throw new Error("La Profilazione interna non è disponibile. Riprova più tardi.");
            const latestInterview = await load(selectedQuestionId);
            if (!latestInterview) {
                // load() has shown the problem; leave the refresh action available for retry.
                setProfileVersionConflict(true);
                return;
            }
            setDraftBaseline(null);
            const synchronizedVersion = latestInterview.syncedProfileVersion ?? latestInterview.baseProfileVersion;
            if (synchronizedVersion !== latestProfile.version) {
                setProfileVersionConflict(true);
                setError("Dati ricaricati. La Profilazione interna è più recente: conferma la riconciliazione per proseguire.");
                if (!latestInterview.id) throw new Error("Intervista non ancora salvata: impossibile riconciliare.");
                const approved = window.confirm(
                    `La Profilazione interna è passata dalla versione ${synchronizedVersion} alla ${latestProfile.version}. `
                    + "Le risposte già salvate nell'intervista rimarranno invariate. "
                    + "Conferma solo dopo aver verificato i dati aggiornati: salvare nuovamente una risposta potrebbe modificare i relativi campi della Profilazione interna. Vuoi riconciliare le versioni?"
                );
                if (!approved) return;
                const reconciled = await reconcileCustomerProfileInterviewProfile({
                    customerCode,
                    interviewId: latestInterview.id,
                    expectedVersion: latestInterview.version,
                    expectedProfileVersion: latestProfile.version,
                    requestId: newRequestId("customer-profile-interview-profile-reconcile"),
                });
                setInterview(reconciled);
                setProfileVersionConflict(false);
                setInternalResetNeedsRefresh(false);
                setError(null);
            } else {
                setProfileVersionConflict(false);
                setInternalResetNeedsRefresh(false);
                setError(null);
            }
        } catch (reloadError: any) {
            setError(extractProfileApiMessage(reloadError, "Impossibile ricaricare intervista e Profilazione interna"));
            setProfileVersionConflict(true);
        } finally {
            setBusy(false);
        }
    };

    const handleVerifyPartnership = async (value: string) => {
        if (!internalProfile?.access?.canWriteInternal || !internalProfile.version
            || !onReloadInternal || busy || dirty || verifyingPartnership) return;
        setVerifyingPartnership(value);
        setError(null);
        try {
            await verifyInternalCustomerPartnership({
                customerCode, expectedVersion: internalProfile.version,
                requestId: newRequestId("customer-profile-partnership-verify"), value,
            });
            const latest = await onReloadInternal();
            // A verification increments INTERNAL version. Acknowledge that metadata-only
            // change explicitly so the next answer write does not hit a stale sync cursor.
            if (interview?.id && latest && latest.status !== "PROFILATO"
                && (interview.syncedProfileVersion ?? interview.baseProfileVersion) !== latest.version) {
                const aligned = await reconcileCustomerProfileInterviewProfile({
                    customerCode, interviewId: interview.id, expectedVersion: interview.version,
                    expectedProfileVersion: latest.version,
                    requestId: newRequestId("customer-profile-partnership-reconcile"),
                });
                setInterview(aligned);
            }
            setProfileVersionConflict(false);
        } catch (failure: any) {
            setError(extractProfileApiMessage(failure, "Verifica partnership non riuscita. Aggiorna i dati e riprova."));
            setProfileVersionConflict(true);
        } finally { setVerifyingPartnership(null); }
    };

    // Scroll only the questions panel (never the full page) to the newly selected
    // unanswered entry. This works for manual selection as well as wrap-around.
    React.useEffect(() => {
        const list = questionListRef.current;
        if (!list || !selectedQuestionId) return;
        const button = Array.from(list.querySelectorAll<HTMLButtonElement>("[data-interview-question-id]"))
            .find((item) => item.dataset.interviewQuestionId === selectedQuestionId);
        if (!button) return;
        const listBox = list.getBoundingClientRect();
        const buttonBox = button.getBoundingClientRect();
        const targetTop = list.scrollTop + buttonBox.top - listBox.top
            - (list.clientHeight - button.clientHeight) / 2;
        list.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
    }, [selectedQuestionId, questions]);

    const isLocalDraft = Boolean(interview && !interview.id);

    /** A single Registry transaction resets both resources, keeping the audit trail. */
    const confirmRestartInterview = async () => {
        if (busy || restartInFlightRef.current || !canWrite || interview?.status !== "COMPLETED"
            || !interview.id || templateOutdated) return;
        if (!onReloadInternal) {
            setRestartError("Aggiornamento della Profilazione interna non disponibile. Riaprire la scheda prima di riprovare.");
            return;
        }
        restartInFlightRef.current = true;
        setBusy(true);
        setRestartError(null);
        setError(null);
        try {
            const expectedProfileVersion = internalProfile?.version ?? 0;
            const restarted = await startCustomerProfileInterview({
                customerCode,
                requestId: newRequestId("customer-profile-interview-reset-both"),
                resetInternalProfile: true,
                expectedProfileVersion,
                expectedCompletedInterviewId: interview.id,
                expectedCompletedInterviewVersion: interview.version,
            });
            // The atomic write has succeeded: never report a failed reset solely
            // because the optional subsequent read/refresh fails.
            setInternalResetNeedsRefresh(true);
            setInterview(restarted);
            setSelectedQuestionId(restarted.currentQuestionId
                ?? templateResponse?.applicability.applicableQuestionIds[0] ?? null);
            setCompletionView(null);
            setCapturedValues(EMPTY_VALUES);
            setRawResponse("");
            setDraftBaseline(null);
            setInterviewVersionConflict(false);
            setProfileVersionConflict(false);
            setShowRestartDialog(false);
            questionListRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            try {
                const latestProfile = await onReloadInternal();
                if (!latestProfile || latestProfile.version !== (restarted.syncedProfileVersion ?? restarted.baseProfileVersion)) {
                    throw new Error("Versione della Profilazione interna non aggiornata");
                }
                setInternalResetNeedsRefresh(false);
            } catch {
                setProfileVersionConflict(true);
                setError("Reset completato, ma non è stato possibile aggiornare la Profilazione interna nella schermata. Usa il pulsante Aggiorna prima di compilare.");
            }
        } catch (restartFailure: any) {
            const message = extractProfileApiMessage(restartFailure, "Impossibile azzerare intervista e Profilazione interna");
            setRestartError(message);
            setError(message);
            setProfileVersionConflict(isInternalProfileVersionConflict(restartFailure));
            setInterviewVersionConflict(isInterviewVersionConflict(restartFailure));
        } finally {
            restartInFlightRef.current = false;
            setBusy(false);
        }
    };

    if (loading) return <LoadingCard />;

    if (!templateResponse) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/60 dark:bg-red-950/20">
                <p className="text-sm font-semibold text-red-700 dark:text-red-300">Intervista non disponibile</p>
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error ?? "Il Registry non ha restituito il template dell'intervista."}</p>
                <div className="mt-4"><FDButton size="small" variant="outline" color="neutral" icon={<FiRefreshCw />} onClick={() => void load()}>Riprova</FDButton></div>
            </div>
        );
    }

    if (!interview) return <LoadingCard />;

    const progress = interview.templateVersion !== templateResponse.template.version
        ? (interview.latestProgress ?? interview.progress) : interview.progress;
    const completionPercentage = interviewCompletionPercentage(progress);
    const allRecorded = isInterviewReadyForCompletion(progress);
    const canCompleteFormally = interview.status !== "COMPLETED" && canEditAnswers && Boolean(interview.id) && allRecorded && canWrite && !templateOutdated;
    const showSummary = completionView === "preview" || (completionView === "confirmed" && interview.status === "COMPLETED");
    const assessmentAllowed = showSummary && Boolean(interview.id) && !profileClosed && !templateOutdated && interview.status !== "CANCELLED"
        && interview.access?.canEvaluateInterviewRegistrationPotential === true;
    const assessed = registrationAssessment?.customerCode === customerCode
        && registrationAssessment?.interviewId === (interview.id || null);
    const finalAssessmentActive = assessmentAllowed && !assessed;
    const outstandingQuestionIds = pendingInterviewQuestionIds(
        questions.map((item) => item.entry.id), interview.answers, reviewRequiredIds
    );
    const selectedIsLastOutstanding = outstandingQuestionIds.length === 1
        && outstandingQuestionIds[0] === selectedEntry?.id;
    const saveButtonLabel = selectedIsLastOutstanding ? "Salva e completa"
        : outstandingQuestionIds.length === 0 ? "Salva modifiche" : "Salva e continua";
    // Forward navigation must not overwrite an existing answer with SKIPPED.
    // For unanswered questions, the explicit skip action is the forward CTA.
    const canShowNextQuestion = !openingResolutionRequired && selectedIndex < questions.length - 1
        && (!canWrite || !canEditAnswers || selectedAnswer?.status === "ANSWERED");
    const saveDisabled = busy || !dirty || !validAnswerDraft;

    // Keep the large, conditional JSX tree out of the component's Hook code path.
    // eslint-plugin-react-hooks 4.3.0 may overflow its path counter on this view.
    // This is a regular render helper, not a React component and not a Hook:
    // calling it preserves the existing DOM tree, state and event handlers.
    const renderInterviewView = (): React.ReactElement => (
        <div className="flex h-full min-h-[520px] flex-col gap-4">
            <div className="shrink-0 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Intervista cliente</span>
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${interview.status === "COMPLETED" && progress.answeredCount < progress.applicableQuestionCount ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300" : statusClasses(interview.status)}`}>
                                {isLocalDraft ? "Non ancora salvata" : interview.status === "PAUSED" ? "In compilazione" : interview.status === "COMPLETED" && progress.answeredCount < progress.applicableQuestionCount ? "Terminata" : INTERVIEW_STATUS_LABELS[interview.status]}
                            </span>
                        </div>
                        {Boolean(reviewRequiredIds.length) && (
                            <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                {reviewRequiredIds.length} risposte da riconfermare perché le rispettive domande sono cambiate.
                                Le risposte precedenti sono conservate nello storico.
                            </p>
                        )}
                        {templateOutdated && (
                            <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                Versione del questionario precedente: {canWrite ? "ricarica per aggiornare la revisione" : "richiedi a un operatore abilitato di aggiornarla"}.
                            </p>
                        )}
                        {interview.supersedesInterviewId && (
                            <p className="mt-1 text-[11px] text-neutral-500">Revisione di un'intervista già completata. Le risposte compatibili sono state recuperate.</p>
                        )}
                        {profileClosed ? (
                            <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                Profilazione interna chiusa (Profilato): le risposte sono consultabili ma non modificabili.
                            </p>
                        ) : interview.status === "COMPLETED" && canWrite ? (
                            <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                                L'intervista è terminata, ma puoi ancora correggere le risposte finché la Profilazione interna non viene chiusa.
                            </p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-neutral-500">
                            {progress.answeredCount}/{progress.applicableQuestionCount} domande compilate · {isLocalDraft ? "Le risposte si salvano con Salva e continua" : `Ultima attività ${formatDate(interview.lastActivityAt)}`}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
                        {templateOutdated && canWrite && (
                            <FDButton size="small" variant="outline" color="neutral" icon={<FiRefreshCw />} disabled={busy} onClick={() => void load()}>
                                Aggiorna questionario
                            </FDButton>
                        )}
                        {!finalAssessmentActive && interview.status === "COMPLETED" && canWrite && !templateOutdated && (
                            <FDButton
                                size="small"
                                variant="outline"
                                color="neutral"
                                icon={<FiRotateCcw />}
                                disabled={busy}
                                title="Azzera intervista e Profilazione interna, mantenendo solo lo storico delle revisioni"
                                onClick={() => {
                                    setRestartError(null);
                                    setShowRestartDialog(true);
                                }}
                            >
                                Ricomincia da capo
                            </FDButton>
                        )}
                        {!showSummary && (!canCompleteFormally || dirty) && (
                            <FDButton
                                size="medium"
                                variant="solid"
                                color="primary"
                                icon={<FiFlag aria-hidden="true" />}
                                className="shrink-0 whitespace-nowrap font-semibold"
                                dataTooltipId="general-customers-side-panel-tooltip"
                                dataTooltipContent="Vai alla fase finale e al riepilogo. Le domande non compilate restano tali."
                                data-tooltip-place="top"
                                disabled={busy}
                                onClick={() => setCompletionView("preview")}
                            >
                                Fine intervista
                            </FDButton>
                        )}
                        {!finalAssessmentActive && canCompleteFormally && (
                            <FDButton size="small" color="success" icon={<FiCheckCircle />} loading={busy} disabled={busy || dirty} onClick={() => void lifecycle("COMPLETE")}>
                                Completa intervista
                            </FDButton>
                        )}
                    </div>
                </div>
                <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3">
                    <ProgressBar percentage={completionPercentage} />
                    <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">{completionPercentage}%</span>
                </div>
            </div>

            {error && (
                <div role="alert" className="flex shrink-0 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/20 dark:text-red-300">
                    <FiAlertCircle className="shrink-0" />
                    <span className="min-w-0 flex-1">{error}</span>
                    {(profileVersionConflict || interviewVersionConflict) && (
                        <FDIconButton
                            icon={<FiRefreshCw size={15} aria-hidden="true" />}
                            ariaLabel={profileVersionConflict
                                ? "Ricarica Profilazione interna e intervista"
                                : "Ricarica la versione aggiornata dell'intervista"}
                            title={profileVersionConflict
                                ? "Ricarica Profilazione interna e intervista"
                                : "Ricarica la versione aggiornata dell'intervista"}
                            variant="outline"
                            size="small"
                            rounded="md"
                            asMotion={false}
                            loading={busy || loading}
                            disabled={busy || loading || (profileVersionConflict && !onReloadInternal)}
                            onClick={() => void (profileVersionConflict
                                ? refreshAfterProfileConflict()
                                : refreshAfterInterviewConflict())}
                            className="shrink-0 border-red-200 bg-white text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-neutral-900 dark:text-red-300"
                        />
                    )}
                </div>
            )}

            <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[250px_minmax(0,1fr)]">
                <aside className="relative max-h-[42dvh] min-h-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-2 dark:border-neutral-800 dark:bg-neutral-900 lg:h-full lg:max-h-none">
                    <div ref={questionListRef}
                        aria-hidden={finalAssessmentActive || undefined}
                        className={`max-h-[calc(42dvh-1rem)] min-h-0 space-y-1 pr-1 transition-opacity lg:h-full lg:max-h-none ${finalAssessmentActive ? "pointer-events-none select-none overflow-hidden opacity-30" : "overflow-y-auto"}`}>
                        {templateResponse.template.phases.map((phase) => {
                            const phaseQuestions = questions.filter((item) => item.phase.id === phase.id);
                            if (!phaseQuestions.length) return null;
                            const recorded = phaseQuestions.filter((item) => answerMap.get(item.entry.id)?.status === "ANSWERED" && !reviewRequiredIds.includes(item.entry.id)).length;
                            const active = !finalAssessmentActive && selectedRef?.phase.id === phase.id;
                            return (
                                <div key={phase.id} className={`rounded-xl border ${active ? "border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/20" : "border-transparent"}`}>
                                    <div className="px-3 pb-1 pt-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Fase {phase.index}</p>
                                            <span className="text-[10px] text-neutral-400">{recorded}/{phaseQuestions.length}</span>
                                        </div>
                                        <p className="mt-0.5 text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">{phase.title}</p>
                                    </div>
                                    <div className="space-y-0.5 px-1.5 pb-2">
                                        {phaseQuestions.map((item) => {
                                            const answer = answerMap.get(item.entry.id);
                                            const selected = !finalAssessmentActive && selectedEntry?.id === item.entry.id;
                                            const needsReview = reviewRequiredIds.includes(item.entry.id);
                                            const isAnswered = answer?.status === "ANSWERED";
                                            return (
                                                <button
                                                    type="button"
                                                    key={item.entry.id}
                                                    data-interview-question-id={item.entry.id}
                                                    aria-current={selected ? "step" : undefined}
                                                    disabled={finalAssessmentActive || busy || (openingResolutionRequired && !selected)}
                                                    onClick={() => { if (!finalAssessmentActive) changeQuestion(item.entry.id); }}
                                                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[10px] transition ${selected ? "bg-white text-sky-700 shadow-sm dark:bg-neutral-900 dark:text-sky-300" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"}`}
                                                >
                                                    <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${isAnswered && !needsReview ? "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/30" : needsReview ? "border-amber-400 bg-amber-50 text-amber-700" : selected ? "border-sky-400" : "border-neutral-300 dark:border-neutral-700"}`}>
                                                        {isAnswered && !needsReview ? <FiCheck className="text-[9px]" /> : needsReview ? <FiAlertCircle className="text-[9px]" /> : item.entry.order}
                                                    </span>
                                                    <span className="line-clamp-2">{item.entry.prompt}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {finalAssessmentActive && (
                        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/50 p-4 dark:bg-neutral-900/50" data-testid="interview-questions-locked">
                            <div className="flex w-full max-w-[200px] flex-col items-center gap-2 rounded-xl border border-neutral-200 bg-white/95 p-4 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-900/95">
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-300"><FiLock size={17} aria-hidden="true" /></span>
                                <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-100">Domande in pausa</p>
                                <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">Per riprendere la compilazione, usa Torna alle domande.</p>
                            </div>
                        </div>
                    )}
                </aside>

                <main className="flex min-h-[320px] min-w-0 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 lg:h-full lg:min-h-0">
                    {assessmentAllowed && !assessed ? (
                        <InterviewRegistrationPotential
                            key={`${customerCode}:${interview.id || "draft"}`}
                            customerCode={customerCode}
                            interviewId={interview.id}
                            interviewVersion={interview.version}
                            onBusy={setBusy}
                            onConflict={handleRegistrationAssessmentConflict}
                            onBack={() => setCompletionView(null)}
                            onSaved={async (saved, committedInterviewVersion) => {
                                // Refresh only the active record, not load(), which would reset the current view/draft.
                                try {
                                    const latest = await getActiveCustomerProfileInterview(customerCode);
                                    if (latest?.id && latest.id === interview.id && latest.version === committedInterviewVersion) setInterview(latest);
                                    else throw new Error("Intervista cambiata");
                                } catch {
                                    setInterviewVersionConflict(true);
                                    setError("Valutazione registrata. Ricarica l'intervista prima di modificare altre risposte.");
                                }
                                await onReloadInternal?.().catch(() => undefined);
                                setRegistrationAssessment({ customerCode, interviewId: interview.id || null,
                                    level: saved.profile?.assessment.registrationPotential ?? "" });
                            }}
                        />
                    ) : showSummary ? (
                        <>
                        {assessmentAllowed && assessed && <div className="shrink-0 border-b border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                            <FiCheckCircle className="mr-1.5 inline" /> Potenziale di registrazione salvato: {registrationAssessment?.level.replace(/_/g, " ")}
                        </div>}
                        <InterviewCompletionCelebration
                            interview={interview}
                            progress={progress}
                            quickPreview={completionView === "preview"}
                            hasUnsavedChanges={dirty}
                            canEdit={canWrite && canEditAnswers && !templateOutdated}
                            onReview={() => {
                                setCompletionView(null);
                                if (completionView !== "preview") setSelectedQuestionId(questions[0]?.entry.id ?? null);
                            }}
                        />
                        </>
                    ) : selectedRef && selectedEntry ? (
                        <>
                            <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
                            <div className="border-b border-neutral-200 pb-4 dark:border-neutral-800">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
                                            Fase {selectedRef.phase.index} · {selectedRef.phase.title}
                                        </p>
                                        <p className="mt-1 text-[10px] font-medium text-neutral-500">{selectedRef.phase.ownerHint}</p>
                                    </div>
                                    <span className="rounded-full bg-neutral-100 px-2 py-1 text-[10px] font-medium text-neutral-500 dark:bg-neutral-800">
                                        Domanda {selectedIndex + 1} di {questions.length}
                                    </span>
                                </div>
                                <h3 className="mt-4 max-w-4xl text-base font-semibold leading-6 text-neutral-900 dark:text-neutral-100">{selectedEntry.prompt}</h3>
                                {(selectedEntry.id === "COMMERCIAL_RELATIONSHIP_MODE" || selectedEntry.guidance) && (
                                    <p className="mt-2 max-w-4xl text-[11px] leading-5 text-neutral-500">
                                        {selectedEntry.id === "COMMERCIAL_RELATIONSHIP_MODE"
                                            ? "Al Cash and Carry imposta WZ - CASH AND CARRY; Con spedizione imposta SC - SUPPORTO COMM/AGENTE nella Profilazione interna NEX. L'anagrafica AS400 non viene modificata."
                                            : selectedEntry.guidance}
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 space-y-5">
                                {openingResolutionRequired && (
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                        Seleziona la disponibilità del cliente e salva, oppure usa Salta domanda per proseguire senza risposta.
                                    </p>
                                )}
                                {selectedEntry.id === "OPERATING_ADDRESS" && sourceContext.addressCandidates.length > 0 && (
                                    <ExistingCustomerAddresses
                                        items={sourceContext.addressCandidates}
                                        customerCode={customerCode}
                                        disabled={!canWrite || !canEditAnswers || busy}
                                        onSelect={(candidate) => {
                                            setFieldValue("INDIRIZZO", candidate.address);
                                            setFieldValue("LOCALITA", candidate.city);
                                            setFieldValue("PROVINCIA", candidate.province);
                                        }}
                                    />
                                )}
                                {shouldLoadAddresses && addressLoadState === "loading" && (
                                    <p className="text-[10px] text-neutral-500">Caricamento sedi cliente…</p>
                                )}
                                {shouldLoadAddresses && addressLoadState === "error" && (
                                    <div className="flex items-center gap-2 text-[10px] text-amber-700 dark:text-amber-300">
                                        <span>{addressError}</span>
                                        <button type="button" className="underline" onClick={reloadAddresses}>Riprova</button>
                                    </div>
                                )}

                                {selectedEntry.id === "OTHER_DISTRIBUTORS_VOLUME" && interview.templateVersion >= 8 ? (
                                    <div className="space-y-4">
                                        <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Lavorate con altri distributori?</p>
                                        <div className="flex gap-2" role="group" aria-label="Altri distributori">
                                            {(["YES", "NO"] as const).map((choice) => <button
                                                key={choice} type="button" aria-pressed={capturedValues.HAS_OTHER_DISTRIBUTORS === choice}
                                                disabled={!canWrite || !canEditAnswers || busy}
                                                onClick={() => {
                                                    setCapturedValues((previous) => previous.HAS_OTHER_DISTRIBUTORS === choice ? previous : ({
                                                        ...previous, HAS_OTHER_DISTRIBUTORS: choice,
                                                        OTHER_DISTRIBUTOR_ROWS: choice === "YES" ? previous.OTHER_DISTRIBUTOR_ROWS ?? [] : [],
                                                    }));
                                                }}
                                                className={`rounded-lg border px-5 py-2 text-sm font-medium disabled:opacity-50 ${capturedValues.HAS_OTHER_DISTRIBUTORS === choice
                                                    ? "border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300"
                                                    : "border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"}`}
                                            >{choice === "YES" ? "Sì" : "No"}</button>)}
                                        </div>
                                        {capturedValues.HAS_OTHER_DISTRIBUTORS === "YES" && (
                                            <DistributorRowsEditor
                                                key={customerCode}
                                                customerCode={customerCode}
                                                rows={readDistributors(capturedValues.OTHER_DISTRIBUTOR_ROWS)}
                                                disabled={!canWrite || !canEditAnswers || busy}
                                                onChange={(rows: CustomerProfileInterviewDistributor[]) => setFieldValue("OTHER_DISTRIBUTOR_ROWS", rows)}
                                            />
                                        )}
                                    </div>
                                ) : selectedEntry.responseKind === "STRUCTURED_CONTACT" && interview.templateVersion >= 2 ? (
                                    <ContactEditor
                                        contacts={asContacts(capturedValues[selectedEntry.targetFields[0].fieldKey] ?? null)}
                                        disabled={!canWrite || !canEditAnswers || busy}
                                        onChange={(rows) => setFieldValue(selectedEntry.targetFields[0].fieldKey, rows)}
                                    />
                                ) : selectedEntry.id === "STRONGEST_MARKET" && interview.templateVersion >= 6 ? (
                                    <div className="space-y-4">
                                        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Prevalenza del settore">
                                            {([{ value: "YES", label: "Sì, c'è un settore prevalente" }, { value: "NO", label: "Nessuno prevale" }] as const).map((choice) => (
                                                <button key={choice.value} type="button"
                                                    aria-pressed={capturedValues.HAS_STRONGEST_MARKET === choice.value}
                                                    disabled={!canWrite || !canEditAnswers || busy}
                                                    onClick={() => {
                                                        setCapturedValues((previous) => ({
                                                            ...previous,
                                                            HAS_STRONGEST_MARKET: choice.value,
                                                            MERCATO_PREVALENTE: previous.HAS_STRONGEST_MARKET === choice.value
                                                                ? previous.MERCATO_PREVALENTE ?? null
                                                                : choice.value === "NO" ? "ALTRO / DA VERIFICARE" : null,
                                                        }));
                                                    }}
                                                    className={`rounded-xl border px-4 py-3 text-left text-xs font-medium transition disabled:opacity-50 ${capturedValues.HAS_STRONGEST_MARKET === choice.value
                                                        ? "border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300"
                                                        : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"}`}>
                                                    {choice.label}
                                                </button>
                                            ))}
                                        </div>
                                        {capturedValues.HAS_STRONGEST_MARKET === "YES" && (
                                            <FDSelect
                                                options={taxonomyOptionsForField(selectedEntry.targetFields[1], internalOptions)
                                                    .filter((item) => item.value !== "ALTRO / DA VERIFICARE")}
                                                value={typeof capturedValues.MERCATO_PREVALENTE === "string" ? capturedValues.MERCATO_PREVALENTE : null}
                                                onChange={(value) => setFieldValue("MERCATO_PREVALENTE", typeof value === "string" ? value : null)}
                                                label="Mercato servito prevalente"
                                                placeholder="Seleziona un settore..."
                                                searchable
                                                size="sm" radius="md" fullWidth clearable menuPortal
                                                disabled={!canWrite || !canEditAnswers || busy}
                                            />
                                        )}
                                        {capturedValues.HAS_STRONGEST_MARKET === "NO" && (
                                            <p className="text-xs text-neutral-500">NEX registrerà «ALTRO / DA VERIFICARE» come settore prevalente. La risposta alla domanda 20 rimane indipendente.</p>
                                        )}
                                    </div>
                                ) : selectedEntry.responseKind === "CUSTOMER_LINK" && interview.templateVersion >= 2 ? (
                                    <div className="space-y-3">
                                        <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Seleziona la risposta</p>
                                        <div className="flex gap-2">
                                            {(["YES", "NO"] as const).map((choice) => {
                                                const key = selectedEntry.id === "CUSTOMER_LINKS" ? "HAS_CUSTOMER_LINK"
                                                    : selectedEntry.id === "CORPORATE_GROUP" ? "HAS_CORPORATE_GROUP_LINK" : "HAS_PREVIOUS_CUSTOMER_LINK";
                                                return <button key={choice} type="button" disabled={!canWrite || !canEditAnswers || busy}
                                                    aria-pressed={capturedValues[key] === choice}
                                                    onClick={() => {
                                                        setCapturedValues((previous) => previous[key] === choice ? previous : ({
                                                            ...previous, [key]: choice,
                                                            TIPO_COLLEGAMENTO: choice === "YES"
                                                                ? (selectedEntry.id === "CUSTOMER_LINKS" ? previous.TIPO_COLLEGAMENTO ?? null
                                                                    : selectedEntry.id === "CORPORATE_GROUP" ? "GRUPPO" : "SUBENTRO")
                                                                : null,
                                                            CLIENTE_COLLEGATO: choice === "YES" ? previous.CLIENTE_COLLEGATO ?? [] : [],
                                                        }));
                                                    }}
                                                    className={`rounded-lg border px-5 py-2 text-sm font-medium transition disabled:opacity-50 ${capturedValues[key] === choice ? "border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300" : "border-neutral-200 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"}`}>
                                                    {choice === "YES" ? "Sì" : "No"}
                                                </button>;
                                            })}
                                        </div>
                                        {capturedValues[selectedEntry.id === "CUSTOMER_LINKS" ? "HAS_CUSTOMER_LINK"
                                            : selectedEntry.id === "CORPORATE_GROUP" ? "HAS_CORPORATE_GROUP_LINK" : "HAS_PREVIOUS_CUSTOMER_LINK"] === "YES" && (
                                            <InternalCustomerLinksEditor
                                                customerCode={customerCode}
                                                linkType={selectedEntry.id === "CUSTOMER_LINKS"
                                                    ? (capturedValues.TIPO_COLLEGAMENTO === "GRUPPO" || capturedValues.TIPO_COLLEGAMENTO === "SUBENTRO"
                                                        ? capturedValues.TIPO_COLLEGAMENTO : null)
                                                    : selectedEntry.id === "CORPORATE_GROUP" ? "GRUPPO" : "SUBENTRO"}
                                                linkedCustomerIds={asStringArray(capturedValues.CLIENTE_COLLEGATO ?? null)}
                                                linkedCustomers={internalProfile?.linkedCustomers ?? []}
                                                linkTypes={selectedEntry.id === "CUSTOMER_LINKS"
                                                    ? ["SUBENTRO", "GRUPPO"]
                                                    : selectedEntry.id === "CORPORATE_GROUP" ? ["GRUPPO" as const] : ["SUBENTRO" as const]}
                                                disabled={!canWrite || !canEditAnswers || busy}
                                                onChange={(value) => {
                                                    setCapturedValues((previous) => ({ ...previous,
                                                        TIPO_COLLEGAMENTO: selectedEntry.id === "CUSTOMER_LINKS"
                                                            ? value.linkType : selectedEntry.id === "CORPORATE_GROUP" ? "GRUPPO" : "SUBENTRO",
                                                        CLIENTE_COLLEGATO: value.linkedCustomerIds,
                                                    }));
                                                }}
                                            />
                                        )}
                                    </div>
                                ) : selectedEntry.responseKind === "CUSTOMER_LINK" ? (
                                    <InternalCustomerLinksEditor
                                        customerCode={customerCode}
                                        linkType={capturedValues.TIPO_COLLEGAMENTO === "SUBENTRO" || capturedValues.TIPO_COLLEGAMENTO === "GRUPPO" ? capturedValues.TIPO_COLLEGAMENTO : null}
                                        linkedCustomerIds={asStringArray(capturedValues.CLIENTE_COLLEGATO)}
                                        linkedCustomers={internalProfile?.linkedCustomers ?? []}
                                        linkTypes={internalOptions?.values.linkTypes ?? ["SUBENTRO", "GRUPPO"]}
                                        disabled={!canWrite || !canEditAnswers || busy}
                                        onChange={(value) => {
                                            setFieldValue("TIPO_COLLEGAMENTO", value.linkType);
                                            setFieldValue("CLIENTE_COLLEGATO", value.linkedCustomerIds);
                                        }}
                                    />
                                ) : (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        {selectedEntry.targetFields.filter((field) => field.domain !== "SYSTEM").map((field) => {
                                            const source = sourceContext.fields[field.fieldKey];
                                            const taxonomyOptions = taxonomyOptionsForField(field, internalOptions);
                                            const fixedMicrosectorOptions = interview.templateVersion >= 4
                                                && (field.fieldKey === "DESCRIZIONE_MICROSETTORE"
                                                    || (interview.templateVersion >= 5 && selectedEntry.selectOptions?.length))
                                                ? selectedEntry.selectOptions?.map((item) => ({
                                                    value: item.value,
                                                    label: item.group ? `${item.group} · ${item.label}` : item.label,
                                                })) ?? []
                                                : [];
                                            const options = fixedMicrosectorOptions.length ? fixedMicrosectorOptions :
                                                interview.templateVersion >= 3 && selectedEntry.id === "CASH_BRANCH" && field.fieldKey === "CODICE_DIVISIONE"
                                                ? cashDivisionOptions
                                                : selectedEntry.id === "COMMERCIAL_RELATIONSHIP_MODE" && interview.templateVersion >= 3
                                                    ? fallbackOptions("COMMERCIAL_SERVICE_MODE")
                                                    : (taxonomyOptions.length ? taxonomyOptions : fallbackOptions(field.fieldKey));
                                            const value = capturedValues[field.fieldKey] ?? null;
                                            const multi = fieldUsesMultiValue(selectedEntry, field);
                                            const editable = canWrite && canEditAnswers && !busy;
                                            const noneSelected = isExplicitNone(field.fieldKey, value);
                                            const noneCheckbox = supportsExplicitNone(field.fieldKey) ? (
                                                <label className={`flex w-fit items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${noneSelected
                                                    ? "border-sky-400 bg-sky-50 text-sky-700 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                                                    : "border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"} ${editable ? "cursor-pointer" : "opacity-60"}`}>
                                                    <input type="checkbox" className="h-4 w-4 accent-sky-600" checked={noneSelected}
                                                        disabled={!editable}
                                                        onChange={(event) => setFieldValue(field.fieldKey, explicitNoneValue(field.fieldKey, event.target.checked))} />
                                                    Nessuna
                                                </label>
                                            ) : null;


                                            // Catalogo condiviso fra profilazione e intervista, inclusa la registrazione.
                                            if (field.fieldKey === "BRAND_NON_FOCELDA" || field.fieldKey === "CERTIFICAZIONE_BRAND_CLIENTE") {
                                                return (
                                                    <div key={field.fieldKey} className="space-y-2">
                                                    <CustomerProfileVocabularyField
                                                        customerCode={customerCode}
                                                        kind={field.fieldKey === "BRAND_NON_FOCELDA" ? "NON_FOCELDA_BRAND" : "BRAND_CERTIFICATION"}
                                                        label={fieldLabel(field.fieldKey)}
                                                        values={asStringArray(value)}
                                                        onChange={(values) => setFieldValue(field.fieldKey, selectionDraftValue(field.fieldKey, values))}
                                                        selectedElsewhere={field.fieldKey === "BRAND_NON_FOCELDA"
                                                            ? [...asStringArray(capturedValues.BRAND_FOCUS_FOCELDA), ...asStringArray(capturedValues.BRAND_TRATTATI)]
                                                            : []}
                                                        onSelectEntry={field.fieldKey === "BRAND_NON_FOCELDA" ? (entry) => {
                                                            const routed = routeSelectedBrand({
                                                                foceldaFocusBrands: asStringArray(capturedValues.BRAND_FOCUS_FOCELDA),
                                                                otherFoceldaBrands: asStringArray(capturedValues.BRAND_TRATTATI),
                                                                nonFoceldaBrands: asStringArray(capturedValues.BRAND_NON_FOCELDA),
                                                            }, entry,
                                                                normalizeTaxonomyOptions(internalOptions?.values.foceldaFocusBrands),
                                                                normalizeTaxonomyOptions(internalOptions?.values.otherFoceldaBrands));
                                                            setCapturedValues((previous) => ({
                                                                ...previous,
                                                                BRAND_FOCUS_FOCELDA: routed.foceldaFocusBrands,
                                                                BRAND_TRATTATI: routed.otherFoceldaBrands,
                                                                BRAND_NON_FOCELDA: routed.nonFoceldaBrands,
                                                            }));
                                                        } : undefined}
                                                        disabled={!editable || noneSelected}
                                                    />
                                                    {noneCheckbox}
                                                    </div>
                                                );
                                            }
                                            if (selectedEntry.id === "CASH_BRANCH" && interview.templateVersion >= 3 && field.fieldKey === "CODICE_DIVISIONE"
                                                && !options.length) {
                                                return <div key={field.fieldKey} className="space-y-2 text-xs" role="status">
                                                    {cashDivisionsLoading ? "Caricamento sedi Cash da AS400…"
                                                        : <span className="text-amber-700">{cashDivisionsError ?? "Nessuna sede Cash disponibile su AS400. Non è possibile selezionare un codice non verificato."}</span>}
                                                </div>;
                                            }
                                            // Domande a risposta binaria: bottoni diretti invece di FDSelect.
                                            // Usa i soli YES/NO del template; le domande non binarie restano invariate.
                                            if (hasExclusiveYesNoOptions(options, multi)) {
                                                return (
                                                    <div key={field.fieldKey} className="space-y-2">
                                                        <div role="group" aria-label={`Seleziona la risposta: ${selectedEntry.prompt}`} className="space-y-2">
                                                            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">Seleziona la risposta</p>
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                {(["YES", "NO"] as const).map((choice) => {
                                                                    const active = value === choice;
                                                                    return (
                                                                        <button
                                                                            key={choice}
                                                                            type="button"
                                                                            aria-pressed={active}
                                                                            disabled={!editable}
                                                                            onClick={() => setFieldValue(field.fieldKey, choice)}
                                                                            className={`inline-flex min-h-10 min-w-[64px] items-center justify-center rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${active
                                                                                ? "border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-300"
                                                                                : "border-neutral-200 bg-white text-neutral-700 hover:border-sky-300 hover:bg-sky-50/50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/20"}`}
                                                                        >
                                                                            {choice === "YES" ? "Sì" : "No"}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                        {field.fieldKey === "PARTNERSHIP" && (
                                                            <PartnershipVerificationBadges
                                                                values={asStringArray(value)}
                                                                options={options}
                                                                persistedValues={internalProfile?.profile?.products.partnerships ?? []}
                                                                verifications={internalProfile?.partnershipVerifications}
                                                                onVerify={editable && internalProfile?.access?.canWriteInternal && onReloadInternal
                                                                    ? (item) => void handleVerifyPartnership(item) : undefined}
                                                                verifyingValue={verifyingPartnership}
                                                                disabled={busy || dirty}
                                                            />
                                                        )}
                                                        <div className="flex flex-wrap items-center gap-2 px-1">
                                                            {sourceBadge(source)}
                                                            {source?.availability === "AVAILABLE" && (
                                                                <span className="text-[10px] text-neutral-500">Attuale: {source.displayValue ?? formatInterviewValue(source.currentValue)}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            if (options.length > 0) {
                                                const multiMeta = multiSelectPriorityMeta(field.fieldKey);
                                                return (
                                                    <div key={field.fieldKey} className="space-y-2">
                                                        {multi && (
                                                            <MultiSelectFieldMeta
                                                                values={asStringArray(value)}
                                                                options={options}
                                                                priority={multiMeta.priority}
                                                                priorityLabel={multiMeta.priorityLabel}
                                                                maxSelections={multiMeta.maxSelections}
                                                            />
                                                        )}
                                                        <FDSelect
                                                            options={options}
                                                            value={multi ? asStringArray(value) : (typeof value === "string" ? value : null)}
                                                            onChange={(next) => {
                                                                if (multi && field.fieldKey === "SERVICE_ASSEMBLY_RENTAL_CHOICE"
                                                                    && interview.templateVersion >= 14) {
                                                                    const incoming = Array.isArray(next) ? next.map(String) : [];
                                                                    const previous = asStringArray(value);
                                                                    const freshNone = incoming.includes("NONE") && !previous.includes("NONE");
                                                                    const selected = freshNone ? ["NONE"] : incoming.filter((v) => v !== "NONE");
                                                                    if (selected.length > 2) return;
                                                                    setFieldValue(field.fieldKey, selected);
                                                                    return;
                                                                }
                                                                if (multi && field.fieldKey === "MICROSETTORI"
                                                                    && Array.isArray(next) && next.length > 3) return;
                                                                setFieldValue(field.fieldKey, multi
                                                                    ? selectionDraftValue(field.fieldKey, Array.isArray(next) ? next.map(String) : [])
                                                                    : (typeof next === "string" ? next : null));
                                                            }}
                                                            multiple={multi}
                                                            searchable={options.length > 8}
                                                            label={fieldLabel(field.fieldKey)}
                                                            placeholder="Seleziona..."
                                                            size="sm"
                                                            radius="md"
                                                            fullWidth
                                                            clearable
                                                            disabled={!editable || noneSelected}
                                                            menuPortal
                                                        />
                                                        {noneCheckbox}
                                                        <div className="flex flex-wrap items-center gap-2 px-1">
                                                            {sourceBadge(source)}
                                                            {source?.availability === "AVAILABLE" && (
                                                                <span className="text-[10px] text-neutral-500">Attuale: {source.displayValue ?? formatInterviewValue(source.currentValue)}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            if (selectedEntry.responseKind === "TRI_STATE") {
                                                return null;
                                            }

                                            if (selectedEntry.responseKind === "NUMBER" || ["NUMERO_DIPENDENTI", "NUMERO_TECNICI"].includes(field.fieldKey)) {
                                                return (
                                                    <div key={field.fieldKey} className="space-y-2">
                                                        <FDInput
                                                            type="number"
                                                            label={fieldLabel(field.fieldKey)}
                                                            value={value == null ? "" : String(value)}
                                                            onChange={(event) => setFieldValue(field.fieldKey, parseNumber(event.target.value))}
                                                            fullWidth
                                                            size="sm"
                                                            radius="md"
                                                            disabled={!editable || noneSelected}
                                                        />
                                                        {noneCheckbox}
                                                        <div className="flex flex-wrap items-center gap-2 px-1">
                                                            {sourceBadge(source)}
                                                            {source?.availability === "AVAILABLE" && <span className="text-[10px] text-neutral-500">Attuale: {source.displayValue ?? formatInterviewValue(source.currentValue)}</span>}
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            const listText = multi;
                                            return (
                                                <div key={field.fieldKey} className="space-y-2">
                                                    {listText ? (
                                                        <FDTextArea
                                                            label={fieldLabel(field.fieldKey)}
                                                            value={asString(value)}
                                                            onChange={(event) => setFieldValue(field.fieldKey, selectionDraftValue(field.fieldKey, event.target.value.split(",").map((item) => item.trim()).filter(Boolean)))}
                                                            helperText="Separa più valori con una virgola"
                                                            rows={2}
                                                            fullWidth
                                                            size="sm"
                                                            radius="md"
                                                            disabled={!editable || noneSelected}
                                                        />
                                                    ) : (
                                                        <FDInput
                                                            label={fieldLabel(field.fieldKey)}
                                                            value={asString(value)}
                                                            onChange={(event) => setFieldValue(field.fieldKey, event.target.value)}
                                                            fullWidth
                                                            size="sm"
                                                            radius="md"
                                                            disabled={!editable}
                                                        />
                                                    )}
                                                    {noneCheckbox}
                                                    <div className="flex flex-wrap items-center gap-2 px-1">
                                                        {sourceBadge(source)}
                                                        {source?.availability === "AVAILABLE" && <span className="text-[10px] text-neutral-500">Attuale: {source.displayValue ?? formatInterviewValue(source.currentValue)}</span>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {currentSpecializationSummary && (
                                    <div className="mt-3 space-y-2 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-3 dark:border-sky-900/60 dark:bg-sky-950/20" aria-live="polite">
                                        <div className="flex items-center gap-2 text-xs font-semibold text-sky-800 dark:text-sky-300">
                                            <FiCheckCircle /> Specializzazioni effettive registrate nell'intervista
                                        </div>
                                        {currentSpecializationSummary.entries.length ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {currentSpecializationSummary.entries.map((entry) => {
                                                    const automatic = entry.sources.some((source) => source !== "SPECIALIZATION_AREAS");
                                                    return <span key={entry.value} className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-medium text-sky-800 dark:border-sky-900 dark:bg-neutral-900 dark:text-sky-200">
                                                        {entry.value}{automatic ? " · Aggiunta automatica" : ""}
                                                    </span>;
                                                })}
                                            </div>
                                        ) : <p className="text-[11px] text-neutral-500">Nessuna specializzazione ancora salvata.</p>}
                                        <p className="text-[10px] text-neutral-500">
                                            {currentSpecializationSummary.values.length}/6 specializzazioni distinte: massimo 3 aree principali, 1 MEPA / GARE e 2 attività di assistenza/assemblaggio/noleggio. Le aggiunte compaiono dopo il salvataggio e vengono sincronizzate con la Profilazione interna.
                                        </p>
                                    </div>
                                )}

                                {(["SINGLE_SELECT", "MULTI_SELECT", "TRI_STATE"].includes(selectedEntry.responseKind)
                                    || (selectedEntry.responseKind === "TEXT" && selectedEntry.targetFields.some((field) => taxonomyOptionsForField(field, internalOptions).length > 0))) && (
                                    <FDTextArea
                                        label="Risposta del cliente (facoltativa)"
                                        value={rawResponse}
                                        onChange={(event) => setRawResponse(event.target.value)}
                                        helperText="Puoi conservare la formulazione originale; la classificazione resta nei campi sopra."
                                        rows={2}
                                        fullWidth
                                        size="sm"
                                        radius="md"
                                        disabled={!canWrite || !canEditAnswers || busy}
                                    />
                                )}

                                {selectedEntry && reviewRequiredIds.includes(selectedEntry.id) && (
                                    <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
                                        Domanda aggiornata: verifica e salva nuovamente la risposta per confermarla.
                                    </div>
                                )}
                                {selectedAnswer?.status === "ANSWERED" && (
                                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[10px] text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300">
                                        Risposta già registrata · Risposta acquisita · ultimo aggiornamento {formatDate(selectedAnswer.updatedAt)}
                                    </div>
                                )}
                            </div>
                            </div>

                            <InterviewActionFooter
                                navigation={<>
                                    <FDButton
                                        size="small"
                                        variant="outline"
                                        color="neutral"
                                        icon={<FiChevronLeft />}
                                        dataTooltipId="general-customers-side-panel-tooltip"
                                        dataTooltipContent="Torna alla domanda precedente senza modificare le risposte già salvate."
                                        data-tooltip-place="top"
                                        disabled={selectedIndex <= 0 || busy}
                                        onClick={() => selectedIndex > 0 && changeQuestion(questions[selectedIndex - 1].entry.id)}
                                    >
                                        Indietro
                                    </FDButton>
                                    {canShowNextQuestion && (
                                        <FDButton
                                            size="small"
                                            variant="text"
                                            color="neutral"
                                            rightIcon={<FiChevronRight />}
                                            dataTooltipId="general-customers-side-panel-tooltip"
                                            dataTooltipContent="Passa alla domanda successiva senza salvare nuove modifiche o alterare la risposta già registrata."
                                            data-tooltip-place="top"
                                            disabled={busy}
                                            onClick={() => changeQuestion(questions[selectedIndex + 1].entry.id)}
                                        >
                                            Successiva
                                        </FDButton>
                                    )}
                                </>}
                                actions={canWrite && canEditAnswers ? <>
                                        {canSkipSelectedAnswer && (
                                            <FDButton
                                                size="small" variant="outline" color="neutral" icon={<FiSkipForward />}
                                                dataTooltipId="general-customers-side-panel-tooltip"
                                                dataTooltipContent="Salta la domanda senza salvare i valori inseriti. Resta non compilata e non aumenta la percentuale di completamento."
                                                data-tooltip-place="top"
                                                disabled={busy || !draftReady}
                                                onClick={() => void saveAnswer("SKIPPED")}
                                            >
                                                Salta domanda
                                            </FDButton>
                                        )}
                                        {canConfirm ? (
                                            <FDButton
                                                size="small"
                                                color="primary"
                                                icon={<FiCheck />}
                                                loading={busy}
                                                disabled={busy}
                                                onClick={() => void saveAnswer("ANSWERED", true)}
                                            >
                                                Conferma dati
                                            </FDButton>
                                        ) : (
                                            <FDButton
                                                size="small"
                                                color={saveDisabled && !busy ? "neutral" : "primary"}
                                                className={saveDisabled && !busy ? "border border-neutral-300 dark:border-neutral-600" : undefined}
                                                rightIcon={selectedIsLastOutstanding ? <FiCheckCircle /> : <FiChevronRight />}
                                                loading={busy}
                                                disabled={saveDisabled}
                                                onClick={() => void saveAnswer("ANSWERED")}
                                            >
                                                {saveButtonLabel}
                                            </FDButton>
                                        )}
                                </> : undefined}
                            />
                        </>
                    ) : (
                        <div className="grid min-h-[300px] flex-1 place-items-center p-4 text-center md:p-5">
                            <div>
                                <FiCheckCircle className="mx-auto text-3xl text-emerald-500" />
                                <p className="mt-3 text-sm font-semibold text-neutral-800 dark:text-neutral-200">Nessuna domanda da mostrare</p>
                                <p className="mt-1 text-xs text-neutral-500">Controlla l'applicabilità del template o ricarica l'intervista.</p>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );

    return (
        <>
            {renderInterviewView()}
            <InterviewRestartDialog
                open={showRestartDialog}
                busy={busy}
                error={restartError}
                hasUnsavedChanges={dirty}
                onCancel={() => {
                    if (busy) return;
                    setShowRestartDialog(false);
                    setRestartError(null);
                }}
                onConfirm={() => void confirmRestartInterview()}
            />
        </>
    );
};

export default CustomerProfileInterviewWorkspace;
