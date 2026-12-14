import React from "react";
import {
    FiAlertTriangle,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiChevronDown,
    FiChevronUp,
    FiClock,
    FiRefreshCw,
    FiSearch,
    FiShield,
    FiXCircle,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import type {
    MepaParticipationExecutiveReason,
    MepaTenderParticipationAssessment,
} from "../../types";
import {
    buildParticipationDecisionCopy,
    buildParticipationPlainDimensions,
    buildParticipationPriorityItems,
    participationReadableText,
    type ParticipationDecisionSeverity,
    type ParticipationPlainDimension,
} from "./participation.presentation";

type ParticipationDecisionOverviewProps = {
    assessment: MepaTenderParticipationAssessment;
    loading?: string | null;
    canEvaluate?: boolean;
    detailsOpen: boolean;
    onRefresh?: () => void;
    onOpenChecklist?: () => void;
    onFocusRequirement: (requirementId: string) => void;
    onToggleDetails: () => void;
};

function severityClasses(severity: ParticipationDecisionSeverity) {
    const classes: Record<
        ParticipationDecisionSeverity,
        {
            shell: string;
            icon: string;
            badge: string;
            button: "primary" | "success" | "error" | "neutral";
        }
    > = {
        positive: {
            shell: "nex-op-panel-success-border nex-op-panel-success-bg",
            icon: "nex-op-status-success",
            badge: "nex-op-status-success",
            button: "success",
        },
        attention: {
            shell: "nex-op-panel-warning-border nex-op-panel-warning-bg",
            icon: "nex-op-status-warning",
            badge: "nex-op-status-warning",
            button: "primary",
        },
        negative: {
            shell: "nex-op-panel-danger-border nex-op-panel-danger-bg",
            icon: "nex-op-status-danger",
            badge: "nex-op-status-danger",
            button: "error",
        },
        neutral: {
            shell: "nex-op-border nex-op-panel-subtle",
            icon: "nex-op-status-neutral",
            badge: "nex-op-status-neutral",
            button: "neutral",
        },
    };
    return classes[severity];
}

function DecisionIcon({ severity }: { severity: ParticipationDecisionSeverity }) {
    if (severity === "positive") return <FiCheckCircle className="h-7 w-7" />;
    if (severity === "negative") return <FiXCircle className="h-7 w-7" />;
    if (severity === "attention") return <FiAlertTriangle className="h-7 w-7" />;
    return <FiSearch className="h-7 w-7" />;
}

function questionTone(status: ParticipationPlainDimension["status"]) {
    if (status === "READY") {
        return {
            shell: "nex-op-panel-success-border nex-op-panel-success-bg",
            badge: "nex-op-status-success",
            icon: <FiCheck className="h-4 w-4" />,
        };
    }
    if (status === "BLOCKED") {
        return {
            shell: "nex-op-panel-danger-border nex-op-panel-danger-bg",
            badge: "nex-op-status-danger",
            icon: <FiXCircle className="h-4 w-4" />,
        };
    }
    if (status === "REVIEW") {
        return {
            shell: "nex-op-panel-warning-border nex-op-panel-warning-bg",
            badge: "nex-op-status-warning",
            icon: <FiAlertTriangle className="h-4 w-4" />,
        };
    }
    return {
        shell: "nex-op-border nex-op-panel-subtle",
        badge: "nex-op-status-neutral",
        icon: <FiClock className="h-4 w-4" />,
    };
}

function ReasonList({
    title,
    reasons,
    emptyText,
    positive,
}: {
    title: string;
    reasons: MepaParticipationExecutiveReason[];
    emptyText: string;
    positive?: boolean;
}) {
    return (
        <div className="rounded-[24px] border nex-op-border nex-op-panel-surface p-4">
            <p className="text-xs font-bold uppercase tracking-[0.1em] nex-op-secondary">
                {title}
            </p>
            <div className="mt-3 space-y-3">
                {reasons.length ? (
                    reasons.slice(0, 3).map((reason) => (
                        <div key={reason.code} className="flex gap-3">
                            <span
                                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                                    positive
                                        ? "nex-op-status-success"
                                        : reason.tone === "NEGATIVE"
                                          ? "nex-op-status-danger"
                                          : "nex-op-status-warning"
                                }`}
                            >
                                {positive ? (
                                    <FiCheck className="h-3.5 w-3.5" />
                                ) : (
                                    <FiAlertTriangle className="h-3.5 w-3.5" />
                                )}
                            </span>
                            <div>
                                <p className="text-sm font-semibold nex-op-text">
                                    {participationReadableText(reason.title)}
                                </p>
                                <p className="mt-1 text-xs leading-5 nex-op-secondary">
                                    {participationReadableText(reason.summary)}
                                </p>
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="text-sm nex-op-secondary">
                        {emptyText}
                    </p>
                )}
            </div>
        </div>
    );
}

function SourceReadinessNotice({
    assessment,
}: {
    assessment: MepaTenderParticipationAssessment;
}) {
    const readiness = assessment.sourceReadiness;
    if (!readiness || (readiness.status === "READY" && readiness.workflowSafe)) {
        return null;
    }

    const staleOrBlocked = ["BLOCKED", "STALE"].includes(readiness.status);
    const title =
        readiness.status === "STALE"
            ? "La valutazione deve essere riallineata ai documenti correnti"
            : readiness.status === "BLOCKED"
              ? "Le fonti non consentono ancora una decisione affidabile"
              : readiness.workflowSafe
                ? "La risposta è affidabile, con alcune evidenze ancora in revisione"
                : "La risposta è utilizzabile solo come filtro preliminare";
    const description =
        readiness.status === "STALE"
            ? "Aggiorna il pre-screening prima di modificare verifiche o dati economici."
            : readiness.status === "BLOCKED"
              ? "Completa o correggi il corpus documentale, quindi ricalcola la valutazione."
              : readiness.workflowSafe
                ? "Il current-state semantico è allineato; gli elementi aperti restano visibili nel prospetto."
                : "Prima di avviare il workflow guidato serve un current-state semantico verificato e allineato allo snapshot.";

    return (
        <section
            className={`rounded-[22px] border p-4 ${
                staleOrBlocked
                    ? "nex-op-panel-danger-border nex-op-panel-danger-bg nex-op-danger"
                    : "nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning"
            }`}
            role="status"
            aria-live="polite"
        >
            <div className="flex gap-3">
                <FiAlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                    <p className="text-sm font-bold">{title}</p>
                    <p className="mt-1 text-xs leading-5 opacity-90">{description}</p>
                </div>
            </div>
        </section>
    );
}

export function ParticipationDecisionOverview({
    assessment,
    loading,
    canEvaluate = true,
    detailsOpen,
    onRefresh,
    onOpenChecklist,
    onFocusRequirement,
    onToggleDetails,
}: ParticipationDecisionOverviewProps) {
    const decision = React.useMemo(
        () => buildParticipationDecisionCopy(assessment),
        [assessment],
    );
    const priorities = React.useMemo(
        () => buildParticipationPriorityItems(assessment, 3),
        [assessment],
    );
    const dimensions = React.useMemo(
        () => buildParticipationPlainDimensions(assessment),
        [assessment],
    );
    const classes = severityClasses(decision.severity);
    const prospect = assessment.executiveProspect ?? null;

    const handlePrimaryAction = () => {
        const actionType = prospect?.primaryAction.type;
        if (
            actionType === "OPEN_GO_NO_GO" ||
            actionType === "OPEN_GO_NO_GO_WITH_CONDITIONS"
        ) {
            onOpenChecklist?.();
            return;
        }
        const firstPriority = priorities[0];
        if (firstPriority) {
            onFocusRequirement(firstPriority.requirement.requirementId);
            return;
        }
        onToggleDetails();
    };

    return (
        <div className="space-y-5">
            <section
                className={`overflow-hidden rounded-[32px] border shadow-sm ${classes.shell}`}
                aria-labelledby="participation-executive-answer-title"
            >
                <div className="p-5 md:p-7">
                    <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                        <div className="flex min-w-0 gap-4 md:gap-5">
                            <span
                                className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1 ${classes.icon}`}
                            >
                                <DecisionIcon severity={decision.severity} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-[0.16em] nex-op-secondary">
                                    Fase 2 · Pre-qualifica
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] ${classes.badge}`}
                                    >
                                        {decision.answer}
                                    </span>
                                    <span className="text-xs font-semibold nex-op-secondary">
                                        Pre-qualifica AI · confidenza {prospect?.confidence ?? assessment.confidence}
                                    </span>
                                </div>
                                <h2
                                    id="participation-executive-answer-title"
                                    className="mt-3 max-w-4xl text-2xl font-bold leading-tight nex-op-text md:text-3xl"
                                >
                                    {decision.title}
                                </h2>
                                <p className="mt-3 max-w-3xl text-sm leading-6 nex-op-secondary">
                                    {decision.summary}
                                </p>
                                <p className="mt-3 text-xs font-medium nex-op-secondary">
                                    Questa fase decide se vale la pena investire tempo nell&apos;analisi completa, non se partecipare alla gara.
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-2 sm:flex-row xl:flex-col">
                            <FDButton
                                radius="xl"
                                variant="solid"
                                color={classes.button}
                                onClick={handlePrimaryAction}
                            >
                                {["OPEN_GO_NO_GO", "OPEN_GO_NO_GO_WITH_CONDITIONS"].includes(prospect?.primaryAction.type ?? "")
                                    ? "Apri Checklist gara"
                                    : decision.primaryActionLabel.replace(/GO\/NO-GO/gi, "Checklist gara")}
                                <FiArrowRight className="h-4 w-4" />
                            </FDButton>
                            <FDButton
                                radius="xl"
                                variant="outline"
                                color="neutral"
                                disabled={!canEvaluate || loading === "participation-evaluate"}
                                onClick={onRefresh}
                            >
                                <FiRefreshCw className="h-4 w-4" />
                                Ricalcola risposta
                            </FDButton>
                        </div>
                    </div>

                </div>
            </section>

            <SourceReadinessNotice assessment={assessment} />

            {prospect ? (
                <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <ReasonList
                        title="Segnali a favore dell&apos;approfondimento"
                        reasons={prospect.positiveReasons}
                        emptyText="Non sono ancora disponibili motivi favorevoli sufficientemente solidi."
                        positive
                    />
                    <ReasonList
                        title="Prima di decidere"
                        reasons={prospect.riskReasons}
                        emptyText="Non risultano riserve rilevanti per la decisione preliminare."
                    />
                </section>
            ) : null}

            <section className="rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm">
                <div className="flex items-center gap-2">
                    <FiShield className="nex-op-info" />
                    <div>
                        <h3 className="font-semibold nex-op-text">
                            Prospetto decisionale
                        </h3>
                        <p className="mt-0.5 text-xs nex-op-secondary">
                            Le domande della checklist sono risolte internamente e sintetizzate qui.
                        </p>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                    {dimensions.map((dimension) => {
                        const tone = questionTone(dimension.status);
                        return (
                            <div
                                key={dimension.key}
                                className={`rounded-[22px] border p-4 ${tone.shell}`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-bold leading-5 nex-op-text">
                                        {dimension.label}
                                    </p>
                                    <span
                                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${tone.badge}`}
                                    >
                                        {tone.icon}
                                    </span>
                                </div>
                                <p className="mt-3 text-base font-bold nex-op-text">
                                    {dimension.statusLabel}
                                </p>
                                <p className="mt-2 text-xs leading-5 nex-op-secondary">
                                    {dimension.summary}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] nex-op-info">
                            Solo ciò che può cambiare l&apos;esito
                        </p>
                        <h3 className="mt-1 text-xl font-bold nex-op-text">
                            Condizioni decisive ancora aperte
                        </h3>
                        <p className="mt-1 text-sm nex-op-secondary">
                            Le attività operative e le clausole secondarie non vengono mostrate come priorità.
                        </p>
                    </div>
                    <span className="text-xs font-semibold nex-op-secondary">
                        massimo 3 condizioni
                    </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-3">
                    {priorities.length ? (
                        priorities.map((item, index) => (
                            <button
                                type="button"
                                key={`${item.requirement.requirementId}-${index}`}
                                onClick={() =>
                                    onFocusRequirement(item.requirement.requirementId)
                                }
                                className="group flex gap-3 rounded-[22px] border nex-op-border nex-op-panel-subtle p-4 text-left transition nex-op-collab-option-hover hover:shadow-sm"
                            >
                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full nex-op-panel-warning-bg text-sm font-bold nex-op-warning">
                                    {index + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-[0.1em] nex-op-secondary">
                                                {item.owner}
                                            </p>
                                            <p className="mt-1 text-sm font-bold leading-5 nex-op-text">
                                                {item.title}
                                            </p>
                                        </div>
                                        <FiArrowRight className="mt-1 h-4 w-4 shrink-0 nex-op-secondary transition group-hover:translate-x-0.5 nex-op-portfolio-arrow-hover" />
                                    </div>
                                    <p className="mt-2 line-clamp-3 text-xs leading-5 nex-op-secondary">
                                        {item.reason}
                                    </p>
                                </div>
                            </button>
                        ))
                    ) : (
                        <div className="col-span-full rounded-2xl border border-dashed nex-op-panel-success-border nex-op-panel-success-bg p-5 text-sm nex-op-panel-success-text">
                            Non risultano condizioni decisive ancora aperte. Le attività di busta restano disponibili nell&apos;analisi tecnica.
                        </div>
                    )}
                </div>
            </section>

            <button
                type="button"
                onClick={onToggleDetails}
                className="flex w-full items-center justify-between rounded-[22px] border nex-op-border nex-op-panel-surface px-5 py-4 text-left shadow-sm transition nex-op-collab-option-hover"
            >
                <div>
                    <p className="text-sm font-semibold nex-op-text">
                        Come è stata determinata questa risposta
                    </p>
                    <p className="mt-1 text-xs nex-op-secondary">
                        Audit, governance, evidenze e controlli tecnici restano disponibili senza appesantire la decisione principale.
                    </p>
                </div>
                {detailsOpen ? (
                    <FiChevronUp className="h-5 w-5 nex-op-secondary" />
                ) : (
                    <FiChevronDown className="h-5 w-5 nex-op-secondary" />
                )}
            </button>
        </div>
    );
}
