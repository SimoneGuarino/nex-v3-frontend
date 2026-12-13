import React from "react";
import {
    FiAlertTriangle,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiChevronDown,
    FiChevronUp,
        FiInfo,
    FiSearch,
    FiShield,
    FiTarget,
    FiXCircle,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import type { MepaWorkspaceParticipationProjection } from "../../domain/workspace.types";

type ParticipationAutomaticSummaryProps = {
    projection: MepaWorkspaceParticipationProjection;
    compact?: boolean;
    onOpenChecklist?: () => void;
};

type Tone = "positive" | "attention" | "negative" | "neutral";

type BusinessSignal = {
    key: string;
    title: string;
    summary: string;
};

type OpenCondition = {
    key: string;
    title: string;
    summary: string;
    ownerRole?: string | null;
};

function outcomePresentation(
    outcome: MepaWorkspaceParticipationProjection["executiveProspect"]["outcome"],
) {
    if (outcome === "APPROFONDIRE") {
        return {
            tone: "positive" as Tone,
            answer: "Interessante",
            title: "Ci sono elementi sufficienti per continuare l'analisi",
            summary:
                "La pre-qualifica ha trovato segnali utili per investire tempo nella valutazione completa della gara.",
        };
    }
    if (outcome === "APPROFONDIRE_CON_RISERVE") {
        return {
            tone: "attention" as Tone,
            answer: "Da approfondire",
            title: "La gara presenta elementi interessanti, ma richiede alcune verifiche",
            summary:
                "Ci sono elementi sufficienti per continuare l'analisi. Prima di decidere la partecipazione vanno chiariti i punti che possono ancora cambiare l'esito.",
        };
    }
    if (outcome === "SCARTARE") {
        return {
            tone: "negative" as Tone,
            answer: "Da scartare",
            title: "Sono emersi motivi concreti per non investire altro tempo",
            summary:
                "La pre-qualifica ha rilevato condizioni che rendono non conveniente proseguire senza una revisione dei presupposti della gara.",
        };
    }
    return {
        tone: "neutral" as Tone,
        answer: "Analisi incompleta",
        title: "Servono più informazioni prima di decidere se approfondire",
        summary:
            "Il sistema non dispone ancora di elementi sufficienti per proporre in modo affidabile il passaggio alla valutazione completa.",
    };
}

function toneClasses(tone: Tone) {
    if (tone === "positive")
        return {
            shell: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
            badge: "bg-emerald-600 text-white",
            icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200",
        };
    if (tone === "attention")
        return {
            shell: "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
            badge: "bg-amber-500 text-white",
            icon: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200",
        };
    if (tone === "negative")
        return {
            shell: "border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20",
            badge: "bg-red-600 text-white",
            icon: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200",
        };
    return {
        shell: "border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/70",
        badge: "bg-slate-600 text-white",
        icon: "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200",
    };
}

function OutcomeIcon({ tone }: { tone: Tone }) {
    if (tone === "positive") return <FiCheckCircle className="h-6 w-6" />;
    if (tone === "negative") return <FiXCircle className="h-6 w-6" />;
    if (tone === "attention") return <FiAlertTriangle className="h-6 w-6" />;
    return <FiShield className="h-6 w-6" />;
}

function confidenceLabel(value: string) {
    if (value === "HIGH") return "Alta";
    if (value === "MEDIUM") return "Media";
    if (value === "LOW") return "Bassa";
    return "Da verificare";
}

function analysisReadinessLabel(value: string | null | undefined) {
    if (value === "READY") return "Completa";
    if (value === "READY_WITH_REVIEW") return "Completa con verifiche";
    if (value === "STALE") return "Da aggiornare";
    if (value === "BLOCKED") return "Incompleta";
    return "Da verificare";
}

function buildBusinessSignals(
    projection: MepaWorkspaceParticipationProjection,
): BusinessSignal[] {
    const positiveQuestions = projection.executiveProspect.questions.filter((question) =>
        ["YES", "PROBABLY_YES"].includes(question.status),
    );
    const decisiveQuestions = positiveQuestions.filter(
        (question) => question.decisiveForProceeding,
    );
    const source = decisiveQuestions.length ? decisiveQuestions : positiveQuestions;

    return source.slice(0, 3).map((question) => ({
        key: String(question.key),
        title: question.label,
        summary: question.reason,
    }));
}

function buildOpenConditions(
    projection: MepaWorkspaceParticipationProjection,
): OpenCondition[] {
    const decisive = [...projection.executiveProspect.decisiveConditions]
        .sort((left, right) => left.priority - right.priority)
        .slice(0, 3)
        .map((condition) => ({
            key: condition.actionId,
            title: condition.title,
            summary: condition.reason,
            ownerRole: condition.ownerRole,
        }));

    if (decisive.length) return decisive;

    return projection.executiveProspect.riskReasons.slice(0, 3).map((reason) => ({
        key: reason.code,
        title: reason.title,
        summary: reason.summary,
        ownerRole: null,
    }));
}

function DecisionPath() {
    return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label="Percorso decisionale gara">
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/70 px-3 py-2.5 dark:border-emerald-900/40 dark:bg-neutral-900/55">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
                    <FiCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Fase 1</p>
                    <p className="truncate text-xs font-semibold text-slate-700 dark:text-neutral-200">Capire la gara</p>
                </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-3 py-2.5 ring-1 ring-blue-100 dark:border-blue-800 dark:bg-blue-950/25 dark:ring-blue-900/50">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                    <FiTarget className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-blue-500">Fase 2 · ora</p>
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">Pre-qualifica</p>
                </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/55 px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-900/45">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-300">
                    <FiCheckCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Fase 3</p>
                    <p className="truncate text-xs font-semibold text-slate-700 dark:text-neutral-200">Checklist gara</p>
                </div>
            </div>
        </div>
    );
}

export function ParticipationAutomaticSummary({
    projection,
    compact = false,
    onOpenChecklist,
}: ParticipationAutomaticSummaryProps) {
    const [qualityOpen, setQualityOpen] = React.useState(false);
    const presentation = outcomePresentation(projection.executiveProspect.outcome);
    const classes = toneClasses(presentation.tone);
    const canOpenChecklist = [
        "OPEN_GO_NO_GO",
        "OPEN_GO_NO_GO_WITH_CONDITIONS",
    ].includes(projection.executiveProspect.primaryAction.type);
    const businessSignals = React.useMemo(
        () => buildBusinessSignals(projection),
        [projection],
    );
    const openConditions = React.useMemo(
        () => buildOpenConditions(projection),
        [projection],
    );
    const conditionCount = Math.max(
        projection.counts.decisiveConditions,
        projection.executiveProspect.decisiveConditions.length,
    );

    return (
        <section className={`rounded-[28px] border ${compact ? "p-4" : "p-5 md:p-6"} ${classes.shell}`}>
            {!compact ? (
                <div className="mb-5">
                    <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-500">
                        <FiTarget className="h-4 w-4" />
                        Fase 2 · Pre-qualifica
                    </div>
                    <DecisionPath />
                </div>
            ) : null}

            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="flex min-w-0 gap-4">
                    <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${classes.icon}`}>
                        <OutcomeIcon tone={presentation.tone} />
                    </span>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${classes.badge}`}>
                                {presentation.answer}
                            </span>
                            {!compact ? (
                                <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
                                    Pre-qualifica AI · confidenza {confidenceLabel(projection.executiveProspect.confidence)}
                                </span>
                            ) : null}
                        </div>
                        <h3 className={`${compact ? "mt-2 text-base" : "mt-3 text-xl md:text-2xl"} font-bold leading-tight text-slate-950 dark:text-white`}>
                            {presentation.title}
                        </h3>
                        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                            {presentation.summary}
                        </p>
                        {!compact ? (
                            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                                <FiInfo className="h-3.5 w-3.5" />
                                Questa fase decide se vale la pena investire tempo nell&apos;analisi completa, non se partecipare alla gara.
                            </p>
                        ) : conditionCount > 0 ? (
                            <p className="mt-2 text-xs font-medium text-slate-500 dark:text-neutral-400">
                                {conditionCount} {conditionCount === 1 ? "verifica può" : "verifiche possono"} ancora cambiare la valutazione.
                            </p>
                        ) : null}
                    </div>
                </div>

                {compact && canOpenChecklist && onOpenChecklist ? (
                    <FDButton radius="xl" variant="solid" color="primary" onClick={onOpenChecklist}>
                        Apri Checklist gara
                        <FiArrowRight className="h-4 w-4" />
                    </FDButton>
                ) : null}
            </div>

            {!compact ? (
                <>
                    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="rounded-[24px] border border-emerald-100 bg-white/75 p-4 dark:border-emerald-900/40 dark:bg-neutral-900/60">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
                                    <FiCheckCircle className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                                        Perché il sistema propone di continuare
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                                        Segnali positivi già presenti nella pre-qualifica.
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 space-y-3">
                                {businessSignals.length ? (
                                    businessSignals.map((signal) => (
                                        <div key={signal.key} className="rounded-2xl bg-emerald-50/60 p-3 dark:bg-emerald-950/15">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{signal.title}</p>
                                            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">{signal.summary}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="rounded-2xl bg-slate-50 p-3 text-sm leading-5 text-slate-500 dark:bg-neutral-950/60 dark:text-neutral-400">
                                        Non sono ancora disponibili segnali positivi abbastanza specifici da mostrare. La valutazione resta prudenziale.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="rounded-[24px] border border-amber-100 bg-white/75 p-4 dark:border-amber-900/40 dark:bg-neutral-900/60">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                                    <FiSearch className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                                        Prima di decidere dobbiamo chiarire
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                                        Solo i punti che possono cambiare la decisione successiva.
                                    </p>
                                </div>
                            </div>
                            <div className="mt-4 space-y-3">
                                {openConditions.length ? (
                                    openConditions.map((condition, index) => (
                                        <div key={condition.key} className="flex gap-3 rounded-2xl bg-amber-50/65 p-3 dark:bg-amber-950/15">
                                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-amber-700 ring-1 ring-amber-100 dark:bg-neutral-900 dark:text-amber-200 dark:ring-amber-900/60">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{condition.title}</p>
                                                    {condition.ownerRole ? (
                                                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">{condition.ownerRole}</span>
                                                    ) : null}
                                                </div>
                                                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">{condition.summary}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="rounded-2xl bg-emerald-50 p-3 text-sm leading-5 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-200">
                                        Non risultano condizioni decisive ancora aperte nella pre-qualifica.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 rounded-[22px] border border-blue-100 bg-blue-50/65 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/50 dark:bg-blue-950/20">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue-500">Passo successivo</p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                {conditionCount > 0
                                    ? `${conditionCount} ${conditionCount === 1 ? "verifica aperta" : "verifiche aperte"}: approfondisci i punti nella Checklist gara.`
                                    : "La pre-qualifica è pronta: approfondisci i requisiti nella Checklist gara."}
                            </p>
                        </div>
                        {canOpenChecklist && onOpenChecklist ? (
                            <FDButton radius="xl" variant="solid" color="primary" onClick={onOpenChecklist}>
                                Apri Checklist gara
                                <FiArrowRight className="h-4 w-4" />
                            </FDButton>
                        ) : null}
                    </div>

                    <div className="mt-4 rounded-[22px] border border-slate-100 bg-white/65 p-3 dark:border-neutral-800 dark:bg-neutral-900/55">
                        <FDButton
                            radius="xl"
                            variant="ghost"
                            color="neutral"
                            onClick={() => setQualityOpen((current) => !current)}
                        >
                            <FiInfo className="h-4 w-4" />
                            Qualità dell&apos;analisi
                            {qualityOpen ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
                        </FDButton>

                        {qualityOpen ? (
                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Confidenza AI</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{confidenceLabel(projection.executiveProspect.confidence)}</p>
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">Quanto il sistema considera stabile la pre-qualifica corrente.</p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Supporto delle fonti</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{Math.round(projection.evidenceCoverage.coveragePct)}%</p>
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">Percentuale degli elementi usati nella valutazione con una fonte collegata.</p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-950/60">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">Stato dell&apos;analisi</p>
                                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{analysisReadinessLabel(projection.sourceReadiness.status)}</p>
                                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">Le verifiche ancora aperte restano esplicite e non vengono trasformate in certezze.</p>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </>
            ) : null}
        </section>
    );
}

export default ParticipationAutomaticSummary;
