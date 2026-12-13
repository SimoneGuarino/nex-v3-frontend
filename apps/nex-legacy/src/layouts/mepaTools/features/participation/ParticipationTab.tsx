import React from "react";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiChevronDown,
    FiChevronRight,
    FiClipboard,
    FiBox,
    FiDollarSign,
    FiPlus,
    FiRefreshCw,
    FiSearch,
    FiShield,
    FiTarget,
    FiTrash2,
    FiXCircle,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { EmptyState } from "../../components/shared/EmptyState";
import { Panel } from "../../components/shared/Panel";
import type {
    MepaParticipationAuditEvent,
    MepaParticipationEconomicCostCategory,
    MepaParticipationEconomicInputSet,
    MepaParticipationRequirement,
    MepaParticipationRequirementStatus,
    MepaTenderParticipationAssessment,
} from "../../types";
import {
    participationApplicabilityLabel,
    participationApplicabilityTone,
    participationCapabilityMatchLabel,
    participationCapabilityMatchTone,
    participationConsequenceLabel,
    participationExclusionImpactLabel,
    participationExclusionImpactTone,
    participationEconomicCostCategoryLabel,
    participationEconomicFeasibilityLabel,
    participationEconomicFeasibilityTone,
    participationGateLabel,
    participationGovernanceOperationLabel,
    participationGateTone,
    participationRequirementLabel,
    participationRequirementTone,
    participationTechnicalFeasibilityLabel,
    participationTechnicalFeasibilityTone,
    participationVendorEvidenceLabel,
    participationVendorEvidenceTone,
    participationCatalogMatchLabel,
    type ParticipationTone,
} from "./participation.utils";
import { ParticipationDecisionOverview } from "./ParticipationDecisionOverview";
import { OpportunityQualificationOverview } from "./OpportunityQualificationOverview";
import { ParticipationAutomaticSummary } from "../../components/shared/ParticipationAutomaticSummary";
import type { WorkspaceSnapshot } from "../../domain/workspace.types";
import { participationWorkspaceAvailabilityMessage, resolveCurrentParticipationWorkspaceProjection, resolveParticipationWorkspaceAvailability } from "../../domain/participationWorkspace";
import {
    buildParticipationRequirementDisplayGroups,
    isOpaqueParticipationTitle,
    participationExecutiveRequirements,
    participationGatePlainLabel,
    participationReadableText,
    participationRequirementAction,
    participationRequirementDisplayReason,
    participationRequirementDisplayTitle,
    participationRequirementSourceHint,
} from "./participation.presentation";

type ParticipationFilter =
    | "ALL"
    | "ATTENTION"
    | "BLOCKERS"
    | "EXCLUSIONS"
    | "SUBMISSION"
    | "TECHNICAL"
    | "ECONOMIC"
    | "SATISFIED";

type ParticipationTabProps = {
    snapshot?: WorkspaceSnapshot | null;
    participationAssessment?: MepaTenderParticipationAssessment | null;
    participationAssessmentError?: string | null;
    participationAuditEvents?: MepaParticipationAuditEvent[];
    canEvaluateParticipation?: boolean;
    canReviewParticipation?: boolean;
    canManageParticipationEconomic?: boolean;
    loading?: string | null;
    onEvaluateParticipationAssessment?: () => void;
    onUpdateParticipationEconomicInputs?: (
        inputs: Partial<MepaParticipationEconomicInputSet>,
    ) => void;
    onUpdateParticipationRequirements?: (
        requirements: Array<{
            requirementId: string;
            status: MepaParticipationRequirementStatus | null;
            note?: string | null;
        }>,
    ) => void;
    setActiveTab?: (tab: string) => void;
};

const STATUS_OPTIONS: Array<{
    value: MepaParticipationRequirementStatus | "AUTOMATIC";
    label: string;
}> = [
    { value: "AUTOMATIC", label: "Usa valutazione automatica" },
    { value: "SATISFIED", label: "Soddisfatto" },
    { value: "REVIEW_REQUIRED", label: "Da approfondire" },
    { value: "NOT_SATISFIED", label: "Non soddisfatto" },
    { value: "UNKNOWN", label: "Non verificato" },
    { value: "NOT_APPLICABLE", label: "Non applicabile" },
];

function toneBadgeClass(tone: ParticipationTone) {
    const classes: Record<ParticipationTone, string> = {
        emerald:
            "bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
        amber:
            "bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
        red: "bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900",
        slate:
            "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700",
        blue: "bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900",
    };
    return classes[tone];
}

function tonePanelClass(tone: ParticipationTone) {
    const classes: Record<ParticipationTone, string> = {
        emerald:
            "border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-white dark:border-emerald-900/60 dark:from-emerald-950/35 dark:via-neutral-900 dark:to-neutral-900",
        amber:
            "border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white dark:border-amber-900/60 dark:from-amber-950/35 dark:via-neutral-900 dark:to-neutral-900",
        red: "border-red-200 bg-gradient-to-br from-red-50 via-white to-white dark:border-red-900/60 dark:from-red-950/35 dark:via-neutral-900 dark:to-neutral-900",
        slate:
            "border-slate-200 bg-gradient-to-br from-slate-50 via-white to-white dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-900",
        blue: "border-blue-200 bg-gradient-to-br from-blue-50 via-white to-white dark:border-blue-900/60 dark:from-blue-950/35 dark:via-neutral-900 dark:to-neutral-900",
    };
    return classes[tone];
}

function participationAuditTimestamp(value?: string | null): string {
    if (!value) return "n.d.";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return new Intl.DateTimeFormat("it-IT", {
        timeZone: "Europe/Rome",
        dateStyle: "short",
        timeStyle: "short",
    }).format(parsed);
}

function RequirementStatusIcon({ status }: { status: string }) {
    const tone = participationRequirementTone(status);
    const Icon =
        status === "SATISFIED"
            ? FiCheckCircle
            : status === "NOT_SATISFIED"
              ? FiXCircle
              : FiAlertTriangle;
    return (
        <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 ${toneBadgeClass(tone)}`}
            aria-hidden="true"
        >
            <Icon className="h-4 w-4" />
        </span>
    );
}

function evidenceLabel(evidence: Record<string, any>) {
    const candidate =
        evidence.documentTitle ??
        evidence.sectionTitle ??
        evidence.blockKey ??
        evidence.source ??
        "Evidenza documentale";
    return isOpaqueParticipationTitle(candidate)
        ? "Evidenza documentale"
        : String(candidate);
}

function RequirementInspector({
    requirement,
    loading,
    onSave,
}: {
    requirement: MepaParticipationRequirement | null;
    loading?: string | null;
    onSave?: ParticipationTabProps["onUpdateParticipationRequirements"];
}) {
    const [status, setStatus] = React.useState<
        MepaParticipationRequirementStatus | "AUTOMATIC"
    >("AUTOMATIC");
    const [note, setNote] = React.useState("");

    React.useEffect(() => {
        setStatus(requirement?.manualReview?.status ?? "AUTOMATIC");
        setNote(requirement?.manualReview?.note ?? "");
    }, [requirement?.requirementId, requirement?.manualReview?.status, requirement?.manualReview?.note]);

    if (!requirement) {
        return (
            <div className="rounded-[26px] border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400">
                Seleziona una verifica per leggere motivazione, evidenze e attività richiesta.
            </div>
        );
    }

    const tenderEvidence = Array.isArray(requirement.tenderEvidence)
        ? requirement.tenderEvidence
        : [];
    const companyEvidence = Array.isArray(requirement.companyEvidence)
        ? requirement.companyEvidence
        : [];
    const companyMatch = requirement.companyCapabilityMatch ?? null;
    const applicabilityDecision = requirement.applicabilityDecision ?? null;
    const technicalFeasibility =
        requirement.technicalFeasibilityDecision ?? null;
    const economicFeasibility =
        requirement.economicFeasibilityDecision ?? null;
    const saveDisabled =
        !onSave ||
        loading === "participation-review" ||
        (status === "NOT_SATISFIED" && note.trim().length < 5);

    return (
        <div className="space-y-5">
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(participationRequirementTone(requirement.effectiveStatus))}`}
                    >
                        {participationRequirementLabel(requirement.effectiveStatus)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">
                        {requirement.obligation}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">
                        {requirement.stage}
                    </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-neutral-100">
                    {participationRequirementDisplayTitle(requirement)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300">
                    {participationRequirementDisplayReason(requirement)}
                </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                        Owner
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200">
                        {requirement.ownerRole || "Da assegnare"}
                    </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                        Valutazione automatica
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200">
                        {participationRequirementLabel(requirement.automatedStatus)} · {requirement.confidence}
                    </p>
                </div>
            </div>

            {applicabilityDecision ? (
                <div
                    className={`rounded-[24px] border p-4 ${tonePanelClass(
                        participationExclusionImpactTone(
                            applicabilityDecision.exclusionImpact,
                        ),
                    )}`}
                >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                Applicabilità e impatto sul pre-screening
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">
                                {applicabilityDecision.requirementClassLabel}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <span
                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                    participationApplicabilityTone(
                                        applicabilityDecision.applicability,
                                    ),
                                )}`}
                            >
                                {participationApplicabilityLabel(
                                    applicabilityDecision.applicability,
                                )}
                            </span>
                            <span
                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                    participationExclusionImpactTone(
                                        applicabilityDecision.exclusionImpact,
                                    ),
                                )}`}
                            >
                                {participationExclusionImpactLabel(
                                    applicabilityDecision.exclusionImpact,
                                )}
                            </span>
                        </div>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                        {participationReadableText(applicabilityDecision.reason, "L’applicabilità deve essere confermata prima di attribuire un impatto alla decisione.")}
                    </p>
                    <div className="mt-3 rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Conseguenza operativa
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-neutral-200">
                            {participationConsequenceLabel(
                                applicabilityDecision.preScreeningConsequence,
                            )}
                        </p>
                        {applicabilityDecision.conditionSummary ? (
                            <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                {participationReadableText(applicabilityDecision.conditionSummary, "La condizione deve essere verificata sul caso concreto.")}
                            </p>
                        ) : null}
                    </div>
                    {applicabilityDecision.unresolvedConditions?.length ? (
                        <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300">
                                Condizioni da risolvere
                            </p>
                            <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                {applicabilityDecision.unresolvedConditions.map(
                                    (condition) => (
                                        <li key={condition}>• {participationReadableText(condition, "Condizione da verificare sul caso concreto.")}</li>
                                    ),
                                )}
                            </ul>
                        </div>
                    ) : null}
                </div>
            ) : null}

            {technicalFeasibility ? (
                <div
                    className={`rounded-[24px] border p-4 ${tonePanelClass(
                        participationTechnicalFeasibilityTone(
                            technicalFeasibility.status,
                        ),
                    )}`}
                >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                Fattibilità tecnica e vendor
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">
                                {technicalFeasibility.dimensionLabel}
                            </p>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                participationTechnicalFeasibilityTone(
                                    technicalFeasibility.status,
                                ),
                            )}`}
                        >
                            {participationTechnicalFeasibilityLabel(
                                technicalFeasibility.status,
                            )}
                        </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                        {participationReadableText(technicalFeasibility.reason, "La fattibilità tecnica richiede una conferma specifica.")}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                Catalogo
                            </p>
                            <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200">
                                {participationCatalogMatchLabel(
                                    technicalFeasibility.catalogMatchStatus,
                                )}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
                                Copertura {technicalFeasibility.productCoveragePct}%
                            </p>
                        </div>
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                Vendor
                            </p>
                            <span
                                className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                    participationVendorEvidenceTone(
                                        technicalFeasibility.vendorEvidenceStatus,
                                    ),
                                )}`}
                            >
                                {participationVendorEvidenceLabel(
                                    technicalFeasibility.vendorEvidenceStatus,
                                )}
                            </span>
                        </div>
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                Modello esatto
                            </p>
                            <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200">
                                {technicalFeasibility.exactModelRisk
                                    ? "Rischio da risolvere"
                                    : technicalFeasibility.exactModelRequired
                                      ? "Richiesto e coperto"
                                      : "Non imposto"}
                            </p>
                        </div>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-600 dark:text-emerald-300">
                                Riscontri tecnici
                            </p>
                            {technicalFeasibility.matchedSignals?.length ? (
                                <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                    {technicalFeasibility.matchedSignals.map(
                                        (signal) => (
                                            <li key={signal}>• {signal}</li>
                                        ),
                                    )}
                                </ul>
                            ) : (
                                <p className="mt-2 text-xs text-slate-400">
                                    Nessun riscontro tecnico deterministico.
                                </p>
                            )}
                        </div>
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-600 dark:text-amber-300">
                                Verifiche mancanti
                            </p>
                            {technicalFeasibility.missingSignals?.length ? (
                                <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                    {technicalFeasibility.missingSignals.map(
                                        (signal) => (
                                            <li key={signal}>• {signal}</li>
                                        ),
                                    )}
                                </ul>
                            ) : (
                                <p className="mt-2 text-xs text-slate-400">
                                    Nessuna verifica tecnica mancante.
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        <span>
                            {technicalFeasibility.relatedItemIds.length} righe collegate
                        </span>
                        <span>·</span>
                        <span>
                            {technicalFeasibility.matchedProductIds.length} prodotti riscontrati
                        </span>
                        {technicalFeasibility.requestedBrands.length ? (
                            <>
                                <span>·</span>
                                <span>
                                    Brand richiesti: {technicalFeasibility.requestedBrands.join(", ")}
                                </span>
                            </>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {economicFeasibility ? (
                <div
                    className={`rounded-[24px] border p-4 ${tonePanelClass(
                        participationEconomicFeasibilityTone(
                            economicFeasibility.status,
                        ),
                    )}`}
                >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                Fattibilità economica preliminare
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">
                                Margine e copertura dei costi
                            </p>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                participationEconomicFeasibilityTone(
                                    economicFeasibility.status,
                                ),
                            )}`}
                        >
                            {participationEconomicFeasibilityLabel(
                                economicFeasibility.status,
                            )}
                        </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                        {participationReadableText(economicFeasibility.reason, "La valutazione economica richiede input aggiuntivi.")}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                            ["Offerta", economicFeasibility.offerAmount],
                            ["Costi stimati", economicFeasibility.totalEstimatedCosts],
                            ["Margine", economicFeasibility.grossMarginAmount],
                            ["Margine %", economicFeasibility.grossMarginPct],
                        ].map(([label, value]) => (
                            <div
                                key={String(label)}
                                className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60"
                            >
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                    {label}
                                </p>
                                <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-neutral-200">
                                    {value == null
                                        ? "n.d."
                                        : label === "Margine %"
                                          ? `${Number(value).toFixed(2)}%`
                                          : new Intl.NumberFormat("it-IT", {
                                                style: "currency",
                                                currency:
                                                    economicFeasibility.currency || "EUR",
                                            }).format(Number(value))}
                                </p>
                            </div>
                        ))}
                    </div>
                    {economicFeasibility.missingInputs?.length ? (
                        <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300">
                                Input da completare
                            </p>
                            <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                {economicFeasibility.missingInputs.map((item) => (
                                    <li key={item}>• {item}</li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                </div>
            ) : null}

            {companyMatch ? (
                <div
                    className={`rounded-[24px] border p-4 ${tonePanelClass(
                        participationCapabilityMatchTone(companyMatch.status),
                    )}`}
                >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                Confronto requisito → capacità aziendale
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">
                                {companyMatch.capabilityLabel}
                            </p>
                        </div>
                        <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                participationCapabilityMatchTone(companyMatch.status),
                            )}`}
                        >
                            {participationCapabilityMatchLabel(companyMatch.status)}
                        </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                        {participationReadableText(companyMatch.reason, "Il confronto con il profilo aziendale richiede una verifica umana.")}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-600 dark:text-emerald-300">
                                Evidenze riscontrate
                            </p>
                            {companyMatch.matchedSignals?.length ? (
                                <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                    {companyMatch.matchedSignals.map((signal) => (
                                        <li key={signal}>• {signal}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-2 text-xs text-slate-400">Nessun riscontro deterministico.</p>
                            )}
                        </div>
                        <div className="rounded-2xl bg-white/70 p-3 dark:bg-neutral-900/60">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-600 dark:text-amber-300">
                                Elementi mancanti
                            </p>
                            {companyMatch.missingSignals?.length ? (
                                <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                    {companyMatch.missingSignals.map((signal) => (
                                        <li key={signal}>• {signal}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-2 text-xs text-slate-400">Nessun elemento mancante.</p>
                            )}
                        </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        <span>Validità {companyMatch.evidenceValidity}</span>
                        <span>·</span>
                        <span>{companyMatch.decisive ? "Confronto decisivo" : "Richiede governance umana"}</span>
                    </div>
                </div>
            ) : null}

            {requirement.nextAction ? (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3 text-sm leading-6 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
                    <span className="font-bold">Azione richiesta:</span> {participationRequirementAction(requirement)}
                </div>
            ) : null}

            <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                    Evidenze della gara
                </p>
                <div className="mt-2 space-y-2">
                    {tenderEvidence.length ? (
                        tenderEvidence.map((evidence, index) => (
                            <div
                                key={`${evidence.documentId ?? "doc"}-${evidence.chunkId ?? index}`}
                                className="rounded-2xl border border-slate-100 p-3 dark:border-neutral-800"
                            >
                                <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                                    {evidenceLabel(evidence)}
                                    {evidence.page !== null && evidence.page !== undefined
                                        ? ` · pagina ${Number(evidence.page) + 1}`
                                        : ""}
                                </p>
                                {evidence.excerpt ? (
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                        {String(evidence.excerpt)}
                                    </p>
                                ) : null}
                            </div>
                        ))
                    ) : (
                        <p className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-neutral-950 dark:text-neutral-400">
                            Nessuna evidenza documentale collegata: la verifica richiede approfondimento.
                        </p>
                    )}
                </div>
            </div>

            <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                    Evidenze aziendali
                </p>
                <div className="mt-2 space-y-2">
                    {companyEvidence.length ? (
                        companyEvidence.map((evidence, index) => (
                            <div
                                key={`${evidence.blockId ?? evidence.blockKey ?? index}`}
                                className="rounded-2xl border border-slate-100 p-3 dark:border-neutral-800"
                            >
                                <p className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                                    {evidenceLabel(evidence)}
                                </p>
                                {evidence.excerpt ? (
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                        {String(evidence.excerpt)}
                                    </p>
                                ) : null}
                            </div>
                        ))
                    ) : (
                        <p className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-neutral-950 dark:text-neutral-400">
                            Nessun dato aziendale specifico collegato a questa verifica.
                        </p>
                    )}
                </div>
            </div>

            {requirement.userCanOverride !== false ? (
                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4 dark:border-neutral-700 dark:bg-neutral-950">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                        Revisione umana
                    </p>
                    <label className="mt-3 block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                        Esito verificato
                        <select
                            value={status}
                            onChange={(event) =>
                                setStatus(
                                    event.target.value as
                                        | MepaParticipationRequirementStatus
                                        | "AUTOMATIC",
                                )
                            }
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                        >
                            {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="mt-3 block text-xs font-semibold text-slate-600 dark:text-neutral-300">
                        Nota di verifica
                        <textarea
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            rows={3}
                            placeholder="Indica fonte, referente o motivazione della revisione."
                            className="mt-1 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                        />
                    </label>
                    {status === "NOT_SATISFIED" && note.trim().length < 5 ? (
                        <p className="mt-2 text-xs text-red-600 dark:text-red-300">
                            Per dichiarare un requisito non soddisfatto è necessaria una motivazione.
                        </p>
                    ) : null}
                    <FDButton
                        className="mt-3 w-full"
                        radius="xl"
                        variant="solid"
                        color="primary"
                        disabled={saveDisabled}
                        onClick={() =>
                            onSave?.([
                                {
                                    requirementId: requirement.requirementId,
                                    status: status === "AUTOMATIC" ? null : status,
                                    note: note.trim() || null,
                                },
                            ])
                        }
                    >
                        Salva verifica
                    </FDButton>
                </div>
            ) : null}
        </div>
    );
}

const ECONOMIC_COST_CATEGORIES: MepaParticipationEconomicCostCategory[] = [
    "PRODUCTS_AND_HARDWARE",
    "LICENSES_AND_SUBSCRIPTIONS",
    "PROFESSIONAL_SERVICES",
    "TRAINING",
    "SUPPORT_AND_MAINTENANCE",
    "LOGISTICS_AND_INSTALLATION",
    "PARTICIPATION_AND_GUARANTEES",
    "FINANCING_AND_CASHFLOW",
    "CONTINGENCY",
    "OTHER",
];

function currencyValue(
    value: number | null | undefined,
    currency = "EUR",
) {
    if (value == null || !Number.isFinite(Number(value))) return "n.d.";
    return new Intl.NumberFormat("it-IT", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number(value));
}

function EconomicInputEditor({
    assessment,
    loading,
    onSave,
}: {
    assessment: MepaTenderParticipationAssessment;
    loading?: string | null;
    onSave?: ParticipationTabProps["onUpdateParticipationEconomicInputs"];
}) {
    const inputs = assessment.economicInputs ?? null;
    const summary = assessment.economicFeasibilitySummary ?? null;
    const [offerAmount, setOfferAmount] = React.useState("");
    const [minimumMarginPct, setMinimumMarginPct] = React.useState("");
    const [contingencyPct, setContingencyPct] = React.useState("");
    const [assessmentNote, setAssessmentNote] = React.useState("");
    const [costItems, setCostItems] = React.useState<
        Array<{
            costId: string;
            category: MepaParticipationEconomicCostCategory;
            label: string;
            amount: string;
            note: string;
        }>
    >([]);

    React.useEffect(() => {
        setOfferAmount(inputs?.offerAmount == null ? "" : String(inputs.offerAmount));
        setMinimumMarginPct(
            inputs?.minimumMarginPct == null
                ? ""
                : String(inputs.minimumMarginPct),
        );
        setContingencyPct(
            inputs?.contingencyPct == null ? "" : String(inputs.contingencyPct),
        );
        setAssessmentNote(inputs?.assessmentNote ?? "");
        setCostItems(
            (inputs?.costItems ?? []).map((item) => ({
                costId: item.costId,
                category: item.category,
                label: item.label,
                amount: String(item.amount),
                note: item.note ?? "",
            })),
        );
    }, [
        assessment.participationAssessmentId,
        inputs?.revision,
        inputs?.updatedAt,
    ]);

    const addCostItem = () => {
        setCostItems((current) => [
            ...current,
            {
                costId: `economic-${Date.now()}-${current.length}`,
                category: "OTHER",
                label: "",
                amount: "",
                note: "",
            },
        ]);
    };

    const updateCostItem = (
        index: number,
        patch: Partial<(typeof costItems)[number]>,
    ) => {
        setCostItems((current) =>
            current.map((item, currentIndex) =>
                currentIndex === index ? { ...item, ...patch } : item,
            ),
        );
    };

    const validCosts = costItems.filter(
        (item) =>
            item.label.trim() &&
            item.amount !== "" &&
            Number.isFinite(Number(item.amount)) &&
            Number(item.amount) >= 0 &&
            (Number(item.amount) > 0 || item.note.trim().length >= 5),
    );
    const saveDisabled =
        loading === "participation-economic-inputs" ||
        !onSave ||
        validCosts.length !== costItems.length;

    return (
        <Panel
            title="Costi e margine preliminare"
            onHoverTitle="Raccoglie gli input minimi per stimare margine e copertura costi senza sostituire la quotazione o il P&L definitivo."
            icon={<FiDollarSign className="text-emerald-500" />}
        >
            <div className="space-y-5">
                {summary ? (
                    <div
                        className={`rounded-[24px] border p-4 ${tonePanelClass(
                            participationEconomicFeasibilityTone(summary.status),
                        )}`}
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                    Valutazione economica corrente
                                </p>
                                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-neutral-100">
                                    {participationEconomicFeasibilityLabel(
                                        summary.status,
                                    )}
                                </p>
                            </div>
                            <span
                                className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                    participationEconomicFeasibilityTone(
                                        summary.status,
                                    ),
                                )}`}
                            >
                                Copertura costi {summary.costCoveragePct}%
                            </span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                            {[
                                ["Valore gara", currencyValue(summary.tenderValue, summary.currency)],
                                ["Offerta", currencyValue(summary.offerAmount, summary.currency)],
                                ["Costi", currencyValue(summary.totalEstimatedCosts, summary.currency)],
                                ["Margine", currencyValue(summary.grossMarginAmount, summary.currency)],
                                ["Margine %", summary.grossMarginPct == null ? "n.d." : `${summary.grossMarginPct.toFixed(2)}%`],
                                ["Margine minimo", summary.minimumMarginPct == null ? "n.d." : `${summary.minimumMarginPct.toFixed(2)}%`],
                            ].map(([label, value]) => (
                                <div
                                    key={String(label)}
                                    className="rounded-2xl bg-white/75 p-3 ring-1 ring-slate-100 dark:bg-neutral-900/70 dark:ring-neutral-800"
                                >
                                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                        {label}
                                    </p>
                                    <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">
                                        {value}
                                    </p>
                                </div>
                            ))}
                        </div>
                        {summary.missingInputs?.length ? (
                            <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300">
                                    Input ancora mancanti
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {summary.missingInputs.map((item) => (
                                        <span
                                            key={item}
                                            className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 ring-1 ring-amber-100 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-amber-900/50"
                                        >
                                            {item}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <label className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Importo obiettivo offerta
                        </span>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={offerAmount}
                            onChange={(event) => setOfferAmount(event.target.value)}
                            placeholder="0,00"
                            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                        />
                    </label>
                    <label className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Margine minimo %
                        </span>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={minimumMarginPct}
                            onChange={(event) =>
                                setMinimumMarginPct(event.target.value)
                            }
                            placeholder="0"
                            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                        />
                    </label>
                    <label className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Contingency %
                        </span>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={contingencyPct}
                            onChange={(event) =>
                                setContingencyPct(event.target.value)
                            }
                            placeholder="Inserire anche 0"
                            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                        />
                    </label>
                </div>

                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-neutral-100">
                                Costi totali di commessa
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
                                Ogni importo deve rappresentare il costo complessivo sul perimetro della gara.
                            </p>
                        </div>
                        <FDButton
                            radius="xl"
                            variant="outline"
                            color="neutral"
                            onClick={addCostItem}
                        >
                            <FiPlus className="h-4 w-4" />
                            Aggiungi costo
                        </FDButton>
                    </div>

                    {costItems.length ? (
                        <div className="space-y-3">
                            {costItems.map((item, index) => (
                                <div
                                    key={item.costId}
                                    className="grid grid-cols-1 gap-3 rounded-[22px] border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950 md:grid-cols-[1.05fr_1.25fr_0.7fr_1.25fr_auto]"
                                >
                                    <select
                                        value={item.category}
                                        onChange={(event) =>
                                            updateCostItem(index, {
                                                category: event.target
                                                    .value as MepaParticipationEconomicCostCategory,
                                            })
                                        }
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                    >
                                        {ECONOMIC_COST_CATEGORIES.map((category) => (
                                            <option key={category} value={category}>
                                                {participationEconomicCostCategoryLabel(
                                                    category,
                                                )}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        value={item.label}
                                        onChange={(event) =>
                                            updateCostItem(index, {
                                                label: event.target.value,
                                            })
                                        }
                                        placeholder="Descrizione costo"
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.amount}
                                        onChange={(event) =>
                                            updateCostItem(index, {
                                                amount: event.target.value,
                                            })
                                        }
                                        placeholder="Importo"
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                    />
                                    <input
                                        value={item.note}
                                        onChange={(event) =>
                                            updateCostItem(index, {
                                                note: event.target.value,
                                            })
                                        }
                                        placeholder="Nota (obbligatoria se costo zero)"
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                                    />
                                    <FDButton
                                        radius="xl"
                                        variant="ghost"
                                        color="error"
                                        aria-label={`Rimuovi ${item.label || "costo"}`}
                                        onClick={() =>
                                            setCostItems((current) =>
                                                current.filter(
                                                    (_, currentIndex) =>
                                                        currentIndex !== index,
                                                ),
                                            )
                                        }
                                    >
                                        <FiTrash2 className="h-4 w-4" />
                                    </FDButton>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-neutral-700 dark:text-neutral-400">
                            Nessun costo inserito. L'assenza di costi mantiene la valutazione in stato insufficiente.
                        </div>
                    )}
                </div>

                <label className="block space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        Nota economica
                    </span>
                    <textarea
                        rows={3}
                        value={assessmentNote}
                        onChange={(event) => setAssessmentNote(event.target.value)}
                        placeholder="Ipotesi commerciali, costi non ancora confermati o fonti della stima."
                        className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                    />
                </label>

                <div className="flex justify-end">
                    <FDButton
                        radius="xl"
                        variant="solid"
                        color="primary"
                        disabled={saveDisabled}
                        onClick={() =>
                            onSave?.({
                                currency: "EUR",
                                offerAmount:
                                    offerAmount === ""
                                        ? null
                                        : Number(offerAmount),
                                minimumMarginPct:
                                    minimumMarginPct === ""
                                        ? null
                                        : Number(minimumMarginPct),
                                contingencyPct:
                                    contingencyPct === ""
                                        ? null
                                        : Number(contingencyPct),
                                assessmentNote:
                                    assessmentNote.trim() || null,
                                costItems: validCosts.map((item) => ({
                                    costId: item.costId,
                                    category: item.category,
                                    label: item.label.trim(),
                                    amount: Number(item.amount),
                                    currency: "EUR",
                                    source: "MANUAL",
                                    note: item.note.trim() || null,
                                })),
                            })
                        }
                    >
                        <FiDollarSign className="h-4 w-4" />
                        Salva e ricalcola
                    </FDButton>
                </div>
            </div>
        </Panel>
    );
}

function ParticipationTabComponent({
    snapshot,
    participationAssessment,
    participationAssessmentError,
    participationAuditEvents = [],
    canEvaluateParticipation = true,
    canReviewParticipation = true,
    canManageParticipationEconomic = true,
    loading,
    onEvaluateParticipationAssessment,
    onUpdateParticipationEconomicInputs,
    onUpdateParticipationRequirements,
    setActiveTab,
}: ParticipationTabProps) {
    const [filter, setFilter] = React.useState<ParticipationFilter>("ATTENTION");
    const [searchTerm, setSearchTerm] = React.useState("");
    const [selectedGate, setSelectedGate] = React.useState<string | null>(null);
    const [selectedRequirementId, setSelectedRequirementId] = React.useState<
        string | null
    >(null);
    const [detailsOpen, setDetailsOpen] = React.useState(false);
    const [showTechnicalAudit, setShowTechnicalAudit] = React.useState(false);
    const [expandedRequirementGroups, setExpandedRequirementGroups] = React.useState<
        Set<string>
    >(new Set());
    const advancedDetailsRef = React.useRef<HTMLDivElement | null>(null);
    const requirementsListRef = React.useRef<HTMLDivElement | null>(null);
    const economicEditorRef = React.useRef<HTMLDivElement | null>(null);
    const opportunityQualification = snapshot?.opportunityQualification ?? null;
    const automaticProjection = resolveCurrentParticipationWorkspaceProjection(snapshot);
    const participationAvailability = resolveParticipationWorkspaceAvailability(snapshot);

    const requirements = React.useMemo(
        () => participationAssessment?.requirements ?? [],
        [participationAssessment?.requirements],
    );
    const visibleRequirements = React.useMemo(
        () =>
            participationAssessment
                ? participationExecutiveRequirements(
                      participationAssessment,
                      showTechnicalAudit,
                  )
                : [],
        [participationAssessment, showTechnicalAudit],
    );

    React.useEffect(() => {
        if (!visibleRequirements.length) {
            setSelectedRequirementId(null);
            return;
        }
        const selectedStillExists = visibleRequirements.some(
            (item) => item.requirementId === selectedRequirementId,
        );
        if (selectedStillExists) return;
        const firstAttention = visibleRequirements.find((item) =>
            ["REVIEW_REQUIRED", "NOT_SATISFIED", "UNKNOWN"].includes(
                item.effectiveStatus,
            ),
        );
        setSelectedRequirementId(
            firstAttention?.requirementId ?? visibleRequirements[0].requirementId,
        );
    }, [visibleRequirements, selectedRequirementId]);

    const filteredRequirements = React.useMemo(() => {
        return visibleRequirements.filter((requirement) => {
            if (selectedGate && requirement.gateKey !== selectedGate) return false;
            const normalizedSearch = searchTerm.trim().toLowerCase();
            if (normalizedSearch) {
                const searchable = [
                    participationRequirementDisplayTitle(requirement),
                    participationRequirementDisplayReason(requirement),
                    participationGatePlainLabel(requirement.gateKey),
                    requirement.ownerRole ?? "",
                ]
                    .join(" ")
                    .toLowerCase();
                if (!searchable.includes(normalizedSearch)) return false;
            }
            if (filter === "BLOCKERS") {
                return (
                    requirement.blockingLevel === "HARD_BLOCKER" &&
                    requirement.effectiveStatus === "NOT_SATISFIED"
                );
            }
            if (filter === "ATTENTION") {
                return ["REVIEW_REQUIRED", "NOT_SATISFIED", "UNKNOWN"].includes(
                    requirement.effectiveStatus,
                );
            }
            if (filter === "EXCLUSIONS") {
                return ["AUTOMATIC_EXCLUSION", "POTENTIAL_EXCLUSION"].includes(
                    String(requirement.applicabilityDecision?.exclusionImpact),
                );
            }
            if (filter === "SUBMISSION") {
                return ["TRACK_FOR_SUBMISSION", "TRACK_POST_AWARD"].includes(
                    String(
                        requirement.applicabilityDecision
                            ?.preScreeningConsequence,
                    ),
                );
            }
            if (filter === "TECHNICAL") {
                return Boolean(requirement.technicalFeasibilityDecision);
            }
            if (filter === "ECONOMIC") {
                return Boolean(requirement.economicFeasibilityDecision);
            }
            if (filter === "SATISFIED") {
                return ["SATISFIED", "NOT_APPLICABLE"].includes(
                    requirement.effectiveStatus,
                );
            }
            return true;
        });
    }, [filter, searchTerm, selectedGate, visibleRequirements]);

    const requirementDisplayGroups = React.useMemo(
        () => buildParticipationRequirementDisplayGroups(filteredRequirements),
        [filteredRequirements],
    );

    const toggleRequirementGroup = React.useCallback((groupKey: string) => {
        setExpandedRequirementGroups((current) => {
            const next = new Set(current);
            if (next.has(groupKey)) next.delete(groupKey);
            else next.add(groupKey);
            return next;
        });
    }, []);

    const selectedRequirement =
        requirements.find(
            (requirement) => requirement.requirementId === selectedRequirementId,
        ) ?? null;

    if (!participationAssessment) {
        return (
            <Panel
                title="Valutazione iniziale"
                onHoverTitle="La pre-qualifica viene calcolata automaticamente su fatti correnti, requisiti, matching prodotto e policy aziendale versionata."
                icon={<FiTarget className="text-blue-500" />}
            >
                <div className="space-y-4">
                    {opportunityQualification ? (
                        <OpportunityQualificationOverview
                            qualification={opportunityQualification}
                        />
                    ) : automaticProjection ? (
                        <ParticipationAutomaticSummary
                            projection={automaticProjection}
                            onOpenChecklist={() => setActiveTab?.("adminDossier")}
                        />
                    ) : (
                        <EmptyState
                            text={
                                participationAssessmentError
                                    || participationWorkspaceAvailabilityMessage(participationAvailability)
                            }
                        />
                    )}
                    {(opportunityQualification || automaticProjection) && participationAssessmentError ? (
                        <p className="rounded-2xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                            {participationAssessmentError}
                        </p>
                    ) : null}
                </div>
            </Panel>
        );
    }

    const gates = participationAssessment.gates ?? [];
    const companyCapabilitySummary =
        participationAssessment.companyCapabilitySummary ?? null;
    const applicabilitySummary =
        participationAssessment.applicabilitySummary ?? null;
    const technicalFeasibilitySummary =
        participationAssessment.technicalFeasibilitySummary ?? null;
    const economicFeasibilitySummary =
        participationAssessment.economicFeasibilitySummary ?? null;

    return (
        <div className="space-y-5">
            {opportunityQualification ? (
                <OpportunityQualificationOverview
                    qualification={opportunityQualification}
                    onShowDetails={() => {
                        setDetailsOpen(true);
                        window.setTimeout(() => {
                            advancedDetailsRef.current?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                            });
                        }, 80);
                    }}
                />
            ) : (
                <ParticipationDecisionOverview
                    assessment={participationAssessment}
                    loading={loading}
                    canEvaluate={canEvaluateParticipation}
                    detailsOpen={detailsOpen}
                    onRefresh={onEvaluateParticipationAssessment}
                    onOpenChecklist={() => setActiveTab?.("adminDossier")}
                    onFocusRequirement={(requirementId) => {
                        setSelectedRequirementId(requirementId);
                        setSelectedGate(null);
                        setFilter("ALL");
                        setDetailsOpen(true);
                        window.setTimeout(() => {
                            requirementsListRef.current?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                            });
                        }, 80);
                    }}
                    onToggleDetails={() => {
                        const nextOpen = !detailsOpen;
                        setDetailsOpen(nextOpen);
                        if (nextOpen) {
                            window.setTimeout(() => {
                                advancedDetailsRef.current?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "start",
                                });
                            }, 80);
                        }
                    }}
                />
            )}

            {detailsOpen ? (
                <div ref={advancedDetailsRef} className="space-y-5 scroll-mt-24">
                    <div className="flex flex-col gap-3 rounded-[24px] border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-950">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Analisi completa</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100">Dettagli tecnici, audit e tutte le verifiche</p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">Questa sezione è pensata per chi deve approfondire o revisionare il risultato automatico.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <FDButton
                                radius="xl"
                                variant={showTechnicalAudit ? "solid" : "outline"}
                                color={showTechnicalAudit ? "primary" : "neutral"}
                                onClick={() => {
                                    setShowTechnicalAudit((current) => !current);
                                    setSelectedGate(null);
                                    setFilter("ALL");
                                }}
                            >
                                {showTechnicalAudit
                                    ? "Nascondi audit tecnico"
                                    : `Mostra audit tecnico completo (${Math.max(
                                          0,
                                          requirements.length - visibleRequirements.length,
                                      )})`}
                            </FDButton>
                            <FDButton
                                radius="xl"
                                variant="ghost"
                                color="neutral"
                                onClick={() => setDetailsOpen(false)}
                            >
                                Nascondi dettagli
                            </FDButton>
                        </div>
                    </div>
            <Panel
                title="Cronologia e controllo modifiche"
                onHoverTitle="Revisione ottimistica e audit immutabile dell’ultima modifica governata."
                icon={<FiShield className="text-blue-500" />}
            >
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Revisione
                        </p>
                        <p className="mt-1 text-xl font-bold">
                            {participationAssessment.governance?.revision ?? 0}
                        </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Ultima operazione
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                            {participationAssessment.governance?.lastOperation
                                ? participationGovernanceOperationLabel(
                                      participationAssessment.governance.lastOperation,
                                  )
                                : "n.d."}
                        </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Audit
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                            {participationAssessment.governance?.auditStatus ?? "MISSING"}
                        </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                            Concorrenza
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                            {participationAssessment.governance?.optimisticConcurrency ??
                                "REQUIRED"}
                        </p>
                    </div>
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-neutral-400">
                    Le modifiche concorrenti vengono respinte con richiesta di
                    ricaricamento; le chiavi di idempotenza non vengono salvate in
                    chiaro.
                </p>
                {participationAuditEvents.length ? (
                    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-100 dark:border-neutral-800">
                        {participationAuditEvents.slice(0, 5).map((event) => (
                            <div
                                key={event.eventId}
                                className="flex flex-col gap-1 border-t border-slate-100 px-3 py-2 first:border-t-0 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800"
                            >
                                <div>
                                    <p className="text-xs font-semibold text-slate-800 dark:text-neutral-100">
                                        {participationGovernanceOperationLabel(
                                            event.operation,
                                        )}
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                                        Revisione {event.previousRevision} → {event.resultingRevision}
                                        {event.actorId ? ` · ${event.actorId}` : ""}
                                    </p>
                                </div>
                                <span className="text-[11px] text-slate-400">
                                    {participationAuditTimestamp(event.occurredAt)}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="mt-3 text-xs text-slate-400">
                        Nessun evento di audit materializzato per questa valutazione.
                    </p>
                )}
            </Panel>

            {companyCapabilitySummary ? (
                <Panel
                    title="Confronto con i dati aziendali"
                    onHoverTitle="Confronto deterministico tra requisiti preliminari ed evidenze del company profile attivo."
                    icon={<FiShield className="text-emerald-500" />}
                >
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                        {[
                            ["Riscontrati", companyCapabilitySummary.matched, "text-emerald-600 dark:text-emerald-300"],
                            ["Parziali", companyCapabilitySummary.partialMatches, "text-amber-600 dark:text-amber-300"],
                            ["Non riscontrati", companyCapabilitySummary.notMatched, "text-red-600 dark:text-red-300"],
                            ["Evidenza insufficiente", companyCapabilitySummary.insufficientEvidence, "text-slate-600 dark:text-neutral-300"],
                            ["Fallimenti decisivi", companyCapabilitySummary.decisiveFailures, "text-red-700 dark:text-red-300"],
                            ["Copertura", `${companyCapabilitySummary.coveragePct}%`, "text-blue-600 dark:text-blue-300"],
                        ].map(([label, value, className]) => (
                            <div
                                key={String(label)}
                                className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950"
                            >
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                    {label}
                                </p>
                                <p className={`mt-1 text-xl font-bold ${className}`}>{value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-neutral-400">
                        <span className="font-semibold text-slate-700 dark:text-neutral-200">
                            {companyCapabilitySummary.companyName || "Profilo aziendale"}
                        </span>
                        <span>·</span>
                        <span>profilo v{companyCapabilitySummary.profileVersion ?? "n.d."}</span>
                        <span>·</span>
                        <span>{companyCapabilitySummary.totalEvaluated} requisiti confrontati</span>
                        {companyCapabilitySummary.expiredEvidence ? (
                            <>
                                <span>·</span>
                                <span className="font-semibold text-red-600 dark:text-red-300">
                                    {companyCapabilitySummary.expiredEvidence} evidenze scadute
                                </span>
                            </>
                        ) : null}
                    </div>
                </Panel>
            ) : null}

            {applicabilitySummary ? (
                <Panel
                    title="Requisiti applicabili e possibili esclusioni"
                    onHoverTitle="Separa condizioni sostanziali, attività di presentazione e adempimenti post-aggiudicazione prima di attribuire un impatto bloccante."
                    icon={<FiAlertTriangle className="text-amber-500" />}
                >
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                        {[
                            ["Applicabili", applicabilitySummary.applicable, "text-blue-600 dark:text-blue-300"],
                            ["Non applicabili", applicabilitySummary.notApplicable, "text-slate-600 dark:text-neutral-300"],
                            ["Da determinare", applicabilitySummary.toBeDetermined, "text-amber-600 dark:text-amber-300"],
                            ["Esclusioni confermate", applicabilitySummary.automaticExclusions, "text-red-700 dark:text-red-300"],
                            ["Attività di busta", applicabilitySummary.submissionActivities, "text-blue-600 dark:text-blue-300"],
                            ["Post aggiudicazione", applicabilitySummary.postAwardObligations, "text-slate-600 dark:text-neutral-300"],
                        ].map(([label, value, className]) => (
                            <div
                                key={String(label)}
                                className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950"
                            >
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                    {label}
                                </p>
                                <p className={`mt-1 text-xl font-bold ${className}`}>{value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-neutral-400">
                        <span>{applicabilitySummary.preScreeningBlockers} blocker preliminari confermati</span>
                        <span>·</span>
                        <span>{applicabilitySummary.potentialExclusions} possibili cause di esclusione da verificare</span>
                        <span>·</span>
                        <span>{applicabilitySummary.suppressedHardBlockers} falsi hard blocker neutralizzati</span>
                    </div>
                </Panel>
            ) : null}

            {technicalFeasibilitySummary ? (
                <Panel
                    title="Prodotti, vendor e capacità di esecuzione"
                    onHoverTitle="Confronta righe tecniche, candidati catalogo, modello esatto e segnali vendor senza trasformare l'assenza di un match in un NO-GO automatico."
                    icon={<FiBox className="text-blue-500" />}
                >
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                        {[
                            ["Fattibili", technicalFeasibilitySummary.feasible, "text-emerald-600 dark:text-emerald-300"],
                            ["Con verifica", technicalFeasibilitySummary.feasibleWithReview, "text-amber-600 dark:text-amber-300"],
                            ["Non fattibili", technicalFeasibilitySummary.notFeasible, "text-red-700 dark:text-red-300"],
                            ["Evidenza insufficiente", technicalFeasibilitySummary.insufficientEvidence, "text-slate-600 dark:text-neutral-300"],
                            ["Vendor confermati", technicalFeasibilitySummary.vendorConfirmed, "text-blue-600 dark:text-blue-300"],
                            ["Copertura prodotti", `${technicalFeasibilitySummary.productCoveragePct}%`, "text-blue-600 dark:text-blue-300"],
                        ].map(([label, value, className]) => (
                            <div
                                key={String(label)}
                                className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-neutral-800 dark:bg-neutral-950"
                            >
                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                    {label}
                                </p>
                                <p className={`mt-1 text-xl font-bold ${className}`}>
                                    {value}
                                </p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-neutral-400">
                        <span>{technicalFeasibilitySummary.totalExtractedItems} righe tecniche correnti</span>
                        <span>·</span>
                        <span>{technicalFeasibilitySummary.vendorUnconfirmed} verifiche vendor aperte</span>
                        <span>·</span>
                        <span>{technicalFeasibilitySummary.exactModelRisks} rischi modello esatto</span>
                        <span>·</span>
                        <span>{technicalFeasibilitySummary.decisiveFailures} fallimenti tecnici decisivi</span>
                    </div>
                </Panel>
            ) : null}

            <div ref={economicEditorRef} className="scroll-mt-24">
                <EconomicInputEditor
                    assessment={participationAssessment}
                    loading={loading}
                    onSave={
                        canManageParticipationEconomic
                            ? onUpdateParticipationEconomicInputs
                            : undefined
                    }
                />
            </div>

            <Panel
                title="Quadro completo per area"
                onHoverTitle="I gate aggregano la checklist dinamica derivata dai documenti di gara e dal profilo aziendale."
                icon={<FiShield className="text-blue-500" />}
            >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {gates.map((gate) => {
                        const tone = participationGateTone(gate.status);
                        const active = selectedGate === gate.key;
                        return (
                            <button
                                type="button"
                                key={gate.key}
                                onClick={() =>
                                    setSelectedGate(active ? null : gate.key)
                                }
                                aria-pressed={active}
                                className={`rounded-[24px] border p-4 text-left transition ${
                                    active
                                        ? "border-blue-400 bg-blue-50 shadow-sm dark:border-blue-600 dark:bg-blue-950/25"
                                        : "border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-bold text-slate-800 dark:text-neutral-100">
                                            {gate.label}
                                        </p>
                                        <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                            {gate.summary}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(tone)}`}
                                    >
                                        {participationGateLabel(gate.status)}
                                    </span>
                                </div>
                                <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                    {gate.requirementIds.length} verifiche · {gate.ownerRole}
                                </p>
                            </button>
                        );
                    })}
                </div>
            </Panel>

            <div
                ref={requirementsListRef}
                className="grid scroll-mt-24 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]"
            >
                <Panel
                    title={
                        showTechnicalAudit
                            ? "Audit tecnico completo"
                            : "Elementi che hanno inciso sulla risposta"
                    }
                    onHoverTitle={
                        showTechnicalAudit
                            ? "Vista completa per audit: include attività operative, post-award e clausole escluse dalla sintesi esecutiva."
                            : "Sono mostrati soltanto i controlli utilizzati per determinare se approfondire o scartare la gara."
                    }
                    icon={<FiClipboard className="text-blue-500" />}
                >
                    <div className="mb-4 space-y-3">
                        <div className={`rounded-2xl border p-3 text-xs leading-5 ${
                            showTechnicalAudit
                                ? "border-slate-200 bg-slate-50 text-slate-600 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300"
                                : "border-blue-100 bg-blue-50/70 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200"
                        }`}>
                            {showTechnicalAudit
                                ? "Questa vista contiene anche materiale non decisionale. È utile per audit e revisione, non rappresenta l’elenco delle attività da svolgere prima di decidere."
                                : `${visibleRequirements.length} controlli hanno contribuito alla risposta automatica. Le altre ${Math.max(
                                      0,
                                      requirements.length - visibleRequirements.length,
                                  )} clausole restano nell’audit ma non condizionano l’esito preliminare.`}
                        </div>
                        <label className="relative block">
                            <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder="Cerca per attività, area o responsabile"
                                className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-blue-600 dark:focus:ring-blue-950"
                            />
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                ["ALL", "Tutte"],
                                ["ATTENTION", "Da approfondire"],
                                ["BLOCKERS", "Bloccanti"],
                                ["EXCLUSIONS", "Esclusioni"],
                                ["SUBMISSION", "Busta / post-award"],
                                ["TECHNICAL", "Tecnica / vendor"],
                                ["ECONOMIC", "Economica"],
                                ["SATISFIED", "Chiuse"],
                            ] as Array<[ParticipationFilter, string]>
                        ).map(([key, label]) => (
                            <FDButton
                                key={key}
                                radius="xl"
                                variant={filter === key ? "solid" : "ghost"}
                                color={filter === key ? "primary" : "neutral"}
                                onClick={() => setFilter(key)}
                            >
                                {label}
                            </FDButton>
                        ))}
                        {selectedGate ? (
                            <FDButton
                                radius="xl"
                                variant="outline"
                                color="neutral"
                                onClick={() => setSelectedGate(null)}
                            >
                                Rimuovi filtro area
                            </FDButton>
                        ) : null}
                        </div>
                    </div>

                    <div className="space-y-2">
                        {requirementDisplayGroups.length ? (
                            requirementDisplayGroups.map((group) => {
                                const isGroup = group.count > 1;
                                const expanded = expandedRequirementGroups.has(group.key);
                                const representative = group.requirements[0];
                                const selected = group.requirements.some(
                                    (requirement) => requirement.requirementId === selectedRequirementId,
                                );

                                if (!isGroup) {
                                    const requirement = representative;
                                    return (
                                        <button
                                            type="button"
                                            key={requirement.requirementId}
                                            onClick={() => setSelectedRequirementId(requirement.requirementId)}
                                            className={`w-full rounded-[22px] border p-3 text-left transition ${
                                                selected
                                                    ? "border-blue-400 bg-blue-50 dark:border-blue-600 dark:bg-blue-950/25"
                                                    : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700 dark:hover:bg-neutral-950"
                                            }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <RequirementStatusIcon status={requirement.effectiveStatus} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="min-w-0 flex-1 text-sm font-semibold text-slate-800 dark:text-neutral-100">
                                                            {participationRequirementDisplayTitle(requirement)}
                                                        </p>
                                                        <span
                                                            className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                                                participationRequirementTone(requirement.effectiveStatus),
                                                            )}`}
                                                        >
                                                            {participationRequirementLabel(requirement.effectiveStatus)}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                        {participationRequirementDisplayReason(requirement)}
                                                    </p>
                                                    <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-[0.07em] text-slate-400">
                                                        <span>{participationGatePlainLabel(requirement.gateKey)}</span>
                                                        <span>·</span>
                                                        <span>{requirement.ownerRole || "Owner da assegnare"}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                }

                                return (
                                    <div
                                        key={group.key}
                                        className={`overflow-hidden rounded-[22px] border transition ${
                                            selected
                                                ? "border-blue-300 bg-blue-50/60 dark:border-blue-700 dark:bg-blue-950/20"
                                                : "border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleRequirementGroup(group.key)}
                                            className="flex w-full items-start gap-3 p-3 text-left hover:bg-slate-50 dark:hover:bg-neutral-950"
                                            aria-expanded={expanded}
                                        >
                                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900">
                                                {expanded ? <FiChevronDown className="h-4 w-4" /> : <FiChevronRight className="h-4 w-4" />}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="min-w-0 flex-1 text-sm font-semibold text-slate-800 dark:text-neutral-100">
                                                        {group.title}
                                                    </p>
                                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-slate-600 ring-1 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700">
                                                        {group.count} elementi
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ring-1 ${toneBadgeClass(
                                                            participationRequirementTone(group.status),
                                                        )}`}
                                                    >
                                                        {participationRequirementLabel(group.status)}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                    {group.reason}
                                                </p>
                                                <p className="mt-2 text-xs font-medium text-blue-700 dark:text-blue-300">
                                                    Azione: {group.action}
                                                </p>
                                            </div>
                                        </button>

                                        {expanded ? (
                                            <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-950/50">
                                                {group.requirements.map((requirement, index) => {
                                                    const itemSelected = requirement.requirementId === selectedRequirementId;
                                                    const readableTitle = participationRequirementDisplayTitle(requirement);
                                                    const title = readableTitle;
                                                    return (
                                                        <button
                                                            type="button"
                                                            key={requirement.requirementId}
                                                            onClick={() => setSelectedRequirementId(requirement.requirementId)}
                                                            className={`w-full rounded-2xl border p-3 text-left transition ${
                                                                itemSelected
                                                                    ? "border-blue-400 bg-white dark:border-blue-600 dark:bg-neutral-900"
                                                                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                                                            }`}
                                                        >
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div className="min-w-0">
                                                                    <p className="text-sm font-semibold text-slate-700 dark:text-neutral-100">
                                                                        {group.count > 1 && title === participationRequirementDisplayTitle(group.requirements[0])
                                                                            ? `Verifica ${index + 1}`
                                                                            : title}
                                                                    </p>
                                                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                                                        {participationRequirementSourceHint(requirement)}
                                                                    </p>
                                                                </div>
                                                                <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.08em] text-blue-600 dark:text-blue-300">
                                                                    Apri
                                                                </span>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })
                        ) : (
                            <EmptyState text="Nessuna verifica corrisponde ai filtri selezionati." />
                        )}
                    </div>
                </Panel>

                <Panel
                    title="Dettaglio della verifica"
                    onHoverTitle="Confronta risultato automatico, fonti di gara e dati aziendali prima di confermare."
                    icon={<FiTarget className="text-blue-500" />}
                >
                    <RequirementInspector
                        requirement={selectedRequirement}
                        loading={loading}
                        onSave={
                            canReviewParticipation
                                ? onUpdateParticipationRequirements
                                : undefined
                        }
                    />
                </Panel>
            </div>

                </div>
            ) : null}
        </div>
    );
}

export const ParticipationTab = React.memo(ParticipationTabComponent);
