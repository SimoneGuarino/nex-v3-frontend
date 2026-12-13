import React from "react";
import {
    FiAlertTriangle,
    FiArrowRight,
    FiCheckCircle,
    FiClock,
    FiDollarSign,
    FiTarget,
    FiXCircle,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import type {
    MepaWorkspaceOpportunityQualificationDimension,
    MepaWorkspaceOpportunityQualificationProjection,
    MepaWorkspaceOpportunityQualificationReason,
} from "../../domain/workspace.types";

type Props = {
    qualification: MepaWorkspaceOpportunityQualificationProjection;
    onShowDetails?: () => void;
};

type Tone = "emerald" | "blue" | "amber" | "red" | "slate";

const outcomeMeta: Record<
    MepaWorkspaceOpportunityQualificationProjection["outcome"],
    { label: string; tone: Tone }
> = {
    PRIORITARIA: { label: "Prioritaria", tone: "emerald" },
    DA_APPROFONDIRE: { label: "Da approfondire", tone: "blue" },
    VALORE_DA_DIMOSTRARE: { label: "Valore da dimostrare", tone: "amber" },
    NON_PRIORITARIA: { label: "Non prioritaria", tone: "slate" },
    NON_PERCORRIBILE: { label: "Non percorribile", tone: "red" },
};

const toneClasses: Record<Tone, { badge: string; panel: string }> = {
    emerald: {
        badge: "bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900",
        panel: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/20",
    },
    blue: {
        badge: "bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:ring-blue-900",
        panel: "border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20",
    },
    amber: {
        badge: "bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900",
        panel: "border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20",
    },
    red: {
        badge: "bg-red-100 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900",
        panel: "border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20",
    },
    slate: {
        badge: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700",
        panel: "border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/50",
    },
};

function signalMeta(status?: string | null) {
    const normalized = String(status ?? "UNKNOWN").toUpperCase();
    if (normalized === "POSITIVE") return { label: "Favorevole", tone: "emerald" as Tone };
    if (normalized === "NEGATIVE") return { label: "Critico", tone: "red" as Tone };
    if (normalized === "NEUTRAL") return { label: "Da pesare", tone: "amber" as Tone };
    return { label: "Da verificare", tone: "slate" as Tone };
}

type DimensionMetricBadge = { label: string; value: string };

function finiteMetric(metrics: Record<string, unknown>, key: string): number | null {
    const value = Number(metrics[key]);
    return Number.isFinite(value) ? value : null;
}

function dimensionMetricBadges(
    dimension?: MepaWorkspaceOpportunityQualificationDimension | null,
): DimensionMetricBadge[] {
    const metrics = (dimension?.metrics ?? {}) as Record<string, unknown>;
    if (dimension?.key === "OPPORTUNITY_VALUE") {
        const amount = finiteMetric(metrics, "amount");
        if (amount === null) return [];
        const currency = String(metrics.currency ?? "").trim().toUpperCase();
        let value = amount.toLocaleString("it-IT", { maximumFractionDigits: 2 });
        if (/^[A-Z]{3}$/.test(currency)) {
            try {
                value = new Intl.NumberFormat("it-IT", {
                    style: "currency",
                    currency,
                    maximumFractionDigits: 2,
                }).format(amount);
            } catch {
                value = `${value} ${currency}`;
            }
        }
        return [{ label: "Valore rilevato", value }];
    }
    if (dimension?.key === "COMPANY_FIT") {
        const extractedItems = finiteMetric(metrics, "extractedItems");
        const matched = finiteMetric(metrics, "matched");
        const weightedFit = finiteMetric(metrics, "weightedFitCoverage");
        const evaluatedCoverage = finiteMetric(metrics, "evaluatedCoverage");
        const badges: DimensionMetricBadge[] = [];
        if (extractedItems !== null && extractedItems > 0 && matched !== null) {
            badges.push({ label: "Match catalogo", value: `${matched}/${extractedItems}` });
        }
        if (weightedFit !== null) {
            badges.push({ label: "Copertura fit", value: `${Math.round(weightedFit * 100)}%` });
        } else if (evaluatedCoverage !== null && extractedItems !== null && extractedItems > 0) {
            badges.push({ label: "Perimetro analizzato", value: `${Math.round(evaluatedCoverage * 100)}%` });
        }
        return badges.slice(0, 2);
    }
    if (dimension?.key === "PURSUIT_POTENTIAL") {
        const daysRemaining = finiteMetric(metrics, "daysRemaining");
        return daysRemaining === null
            ? []
            : [{ label: "Tempo residuo", value: `${Math.max(0, Math.ceil(daysRemaining))} giorni` }];
    }
    if (dimension?.key === "QUALIFICATION_EFFORT") {
        const documents = finiteMetric(metrics, "documents");
        const obligations = finiteMetric(metrics, "obligations");
        return [
            documents !== null ? { label: "Documenti", value: String(documents) } : null,
            obligations !== null ? { label: "Vincoli da analizzare", value: String(obligations) } : null,
        ].filter(Boolean).slice(0, 2) as DimensionMetricBadge[];
    }
    return [];
}

function DimensionCard({
    title,
    dimension,
    icon,
}: {
    title: string;
    dimension?: MepaWorkspaceOpportunityQualificationDimension | null;
    icon: React.ReactNode;
}) {
    const meta = signalMeta(dimension?.status);
    const metricBadges = dimensionMetricBadges(dimension);
    return (
        <div className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 dark:bg-neutral-800 dark:text-neutral-200">
                        {icon}
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-400">{title}</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-neutral-100">
                            {dimension?.summary || "Informazione non ancora disponibile."}
                        </p>
                    </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] ring-1 ${toneClasses[meta.tone].badge}`}>
                    {meta.label}
                </span>
            </div>
            {metricBadges.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                    {metricBadges.map((metric) => (
                        <span
                            key={`${metric.label}-${metric.value}`}
                            className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-neutral-800 dark:text-neutral-300"
                        >
                            {metric.label}: {metric.value}
                        </span>
                    ))}
                </div>
            ) : null}
        </div>
    );
}

export function OpportunityQualificationOverview({ qualification, onShowDetails }: Props) {
    const meta = outcomeMeta[qualification.outcome] ?? outcomeMeta.VALORE_DA_DIMOSTRARE;
    const positiveReasons = Array.isArray(qualification.positiveReasons)
        ? qualification.positiveReasons
        : [];
    const nextChecks = Array.isArray(qualification.nextChecks) ? qualification.nextChecks : [];
    const hardBlockers = Array.isArray(qualification.hardGate?.blockers)
        ? qualification.hardGate.blockers
        : [];

    return (
        <div className={`rounded-[28px] border p-5 sm:p-6 ${toneClasses[meta.tone].panel}`}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300">
                        Fase 2 · Pre-qualifica opportunità
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] ring-1 ${toneClasses[meta.tone].badge}`}>
                            {meta.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
                            Confidenza {qualification.confidence === "HIGH" ? "alta" : qualification.confidence === "MEDIUM" ? "media" : "bassa"}
                        </span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold leading-tight text-slate-950 sm:text-2xl dark:text-white">
                        {qualification.headline}
                    </h2>
                    <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                        {qualification.summary}
                    </p>
                </div>
                {onShowDetails ? (
                    <FDButton
                        radius="xl"
                        variant="outline"
                        color="neutral"
                        onClick={onShowDetails}
                    >
                        Vedi cosa approfondire <FiArrowRight className="ml-2" />
                    </FDButton>
                ) : null}
            </div>

            {!qualification.policy.configured ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                        <p className="text-sm font-bold">Policy aziendale di qualification non configurata</p>
                        <p className="mt-1 text-xs leading-5">
                            Il sistema mantiene un comportamento fail-closed: mostra i fatti disponibili, ma non trasforma importo o effort in una raccomandazione positiva senza regole aziendali versionate.
                        </p>
                    </div>
                </div>
            ) : null}

            {hardBlockers.length ? (
                <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/30">
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-200">
                        <FiXCircle className="h-4 w-4" />
                        <p className="text-sm font-bold">Condizione che chiude il primo gate</p>
                    </div>
                    {hardBlockers.slice(0, 3).map((item: MepaWorkspaceOpportunityQualificationReason, index: number) => (
                        <p key={`${item?.code ?? "blocker"}-${index}`} className="mt-2 text-xs leading-5 text-red-700 dark:text-red-200">
                            <span className="font-semibold">{item?.title || "Blocco confermato"}.</span> {item?.summary || ""}
                        </p>
                    ))}
                </div>
            ) : null}

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <DimensionCard
                    title="Valore opportunità"
                    dimension={qualification.dimensions?.opportunityValue}
                    icon={<FiDollarSign className="h-4 w-4" />}
                />
                <DimensionCard
                    title="Fit aziendale"
                    dimension={qualification.dimensions?.companyFit}
                    icon={<FiTarget className="h-4 w-4" />}
                />
                <DimensionCard
                    title="Tempo e possibilità di lavorarla"
                    dimension={qualification.dimensions?.pursuitPotential}
                    icon={<FiCheckCircle className="h-4 w-4" />}
                />
                <DimensionCard
                    title="Effort di approfondimento"
                    dimension={qualification.dimensions?.qualificationEffort}
                    icon={<FiClock className="h-4 w-4" />}
                />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-[22px] border border-emerald-100 bg-white p-4 dark:border-emerald-900/50 dark:bg-neutral-900">
                    <div className="flex items-center gap-2">
                        <FiCheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                            Perché vale la pena continuare
                        </h3>
                    </div>
                    {positiveReasons.length ? (
                        <div className="mt-3 space-y-2.5">
                            {positiveReasons.slice(0, 3).map((item: MepaWorkspaceOpportunityQualificationReason, index: number) => (
                                <div key={`${item?.code ?? "positive"}-${index}`} className="rounded-2xl bg-emerald-50/70 p-3 dark:bg-emerald-950/25">
                                    <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                                        {item?.title || "Segnale positivo"}
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                        {item?.summary || ""}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3 dark:border-neutral-700 dark:bg-neutral-950">
                            <p className="text-sm font-semibold text-slate-700 dark:text-neutral-200">
                                Nessun motivo positivo è ancora stato dimostrato.
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">
                                L'assenza di blocker non viene conteggiata come ragione per investire tempo nella gara.
                            </p>
                        </div>
                    )}
                </div>

                <div className="rounded-[22px] border border-amber-100 bg-white p-4 dark:border-amber-900/50 dark:bg-neutral-900">
                    <div className="flex items-center gap-2">
                        <FiAlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                            Cosa dobbiamo chiarire
                        </h3>
                    </div>
                    {nextChecks.length ? (
                        <div className="mt-3 space-y-2.5">
                            {nextChecks.slice(0, 4).map((item, index: number) => (
                                <div key={`${item?.code ?? "check"}-${index}`} className="rounded-2xl bg-amber-50/70 p-3 dark:bg-amber-950/25">
                                    <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">
                                        {index + 1}. {item?.title || "Verifica necessaria"}
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">
                                        {item?.reason || ""}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-slate-500 dark:text-neutral-400">
                            Non risultano verifiche preliminari aperte nel Gate 1.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
