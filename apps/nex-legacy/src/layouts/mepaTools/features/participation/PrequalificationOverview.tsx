import React from "react";
import {
    FiAlertTriangle,
    FiArrowRight,
    FiCheckCircle,
    FiClock,
    FiDollarSign,
    FiFileText,
    FiPackage,
    FiShield,
} from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { NumberToEuro } from "utils/numberToEuro";
import type {
    MepaTenderPrequalificationProjection,
    MepaTenderPrequalificationReason,
} from "../../domain/workspace.types";

type Tone = "emerald" | "amber" | "red" | "blue" | "slate";

type Props = {
    projection: MepaTenderPrequalificationProjection;
    compact?: boolean;
    onOpenWorkplan?: () => void;
    onOpenProducts?: () => void;
    onOpenDocuments?: () => void;
};

const outcomeMeta: Record<
    Exclude<MepaTenderPrequalificationProjection["outcome"], null>,
    { label: string; tone: Tone }
> = {
    APPROFONDIRE: { label: "Approfondire", tone: "emerald" },
    DA_VERIFICARE: { label: "Da verificare", tone: "amber" },
    NON_PERCORRIBILE: { label: "Non percorribile", tone: "red" },
};

const toneClasses: Record<Tone, { badge: string; panel: string; icon: string }> = {
    emerald: {
        badge: "bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900",
        panel: "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20",
        icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200",
    },
    amber: {
        badge: "bg-amber-100 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900",
        panel: "border-amber-200 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20",
        icon: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200",
    },
    red: {
        badge: "bg-red-100 text-red-700 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900",
        panel: "border-red-200 bg-red-50/50 dark:border-red-900/60 dark:bg-red-950/20",
        icon: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200",
    },
    blue: {
        badge: "bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:ring-blue-900",
        panel: "border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20",
        icon: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200",
    },
    slate: {
        badge: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700",
        panel: "border-slate-200 bg-slate-50/70 dark:border-neutral-700 dark:bg-neutral-900/50",
        icon: "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300",
    },
};

function formatAmount(projection: MepaTenderPrequalificationProjection) {
    const value = projection.facts.opportunityValue;
    if (typeof value.numericValue !== "number" || !Number.isFinite(value.numericValue)) {
        return value.displayValue || "Non disponibile";
    }
    const currency = value.currency?.trim().toUpperCase() || "EUR";
    if (currency === "EUR") return NumberToEuro({ convert: value.numericValue });
    try {
        return new Intl.NumberFormat("it-IT", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(value.numericValue);
    } catch {
        return `${value.numericValue.toLocaleString("it-IT")} ${currency}`;
    }
}

function deadlineLabel(projection: MepaTenderPrequalificationProjection) {
    const deadline = projection.facts.deadline;
    if (deadline.displayValue) return deadline.displayValue;
    if (!deadline.startsAt) return "Da confermare";
    const parsed = new Date(deadline.startsAt);
    if (!Number.isFinite(parsed.getTime())) return deadline.startsAt;
    return new Intl.DateTimeFormat("it-IT", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(parsed);
}

function deadlineNote(projection: MepaTenderPrequalificationProjection) {
    const deadline = projection.facts.deadline;
    if (deadline.status === "EXPIRED_CONFIRMED") return "Scadenza trascorsa e corpus corrente completo";
    if (deadline.status === "EXPIRED_REVIEW") return "Scadenza trascorsa: verificare proroghe o rettifiche";
    if (deadline.status === "OPEN") return "Scadenza governata corrente";
    return "Scadenza ufficiale non ancora confermata";
}

function FactCard({
    icon,
    label,
    value,
    note,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    note: string;
}) {
    return (
        <div className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">
                    {icon}
                </span>
                <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-slate-400">{label}</p>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-neutral-100">{value}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-neutral-400">{note}</p>
                </div>
            </div>
        </div>
    );
}

function ReasonList({
    title,
    items,
    tone,
    emptyText,
}: {
    title: string;
    items: MepaTenderPrequalificationReason[];
    tone: Tone;
    emptyText?: string;
}) {
    return (
        <div className="rounded-[22px] border border-slate-100 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2">
                {tone === "emerald" ? <FiCheckCircle className="h-4 w-4 text-emerald-600" /> : null}
                {tone === "amber" ? <FiAlertTriangle className="h-4 w-4 text-amber-600" /> : null}
                {tone === "red" ? <FiShield className="h-4 w-4 text-red-600" /> : null}
                <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">{title}</h3>
            </div>
            {items.length ? (
                <div className="mt-3 space-y-2.5">
                    {items.map((item) => (
                        <div key={item.code} className="rounded-2xl bg-slate-50 p-3 dark:bg-neutral-800/70">
                            <p className="text-sm font-semibold text-slate-900 dark:text-neutral-100">{item.title}</p>
                            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-neutral-300">{item.summary}</p>
                        </div>
                    ))}
                </div>
            ) : emptyText ? (
                <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-neutral-400">{emptyText}</p>
            ) : null}
        </div>
    );
}

export function PrequalificationOverview({
    projection,
    compact = false,
    onOpenWorkplan,
    onOpenProducts,
    onOpenDocuments,
}: Props) {
    if (projection.availability !== "READY" || !projection.outcome) {
        const building = projection.availability === "BUILDING";
        const tone: Tone = building ? "blue" : "amber";
        return (
            <div className={`rounded-[28px] border p-5 sm:p-6 ${toneClasses[tone].panel}`}>
                <div className="flex items-start gap-3">
                    <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${toneClasses[tone].icon}`}>
                        {building ? <FiClock className="h-5 w-5" /> : <FiAlertTriangle className="h-5 w-5" />}
                    </span>
                    <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300">
                            Prequalifica automatica
                        </p>
                        <h2 className="mt-2 text-lg font-bold text-slate-950 dark:text-white">{projection.headline}</h2>
                        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-neutral-300">{projection.summary}</p>
                    </div>
                </div>
            </div>
        );
    }

    const meta = outcomeMeta[projection.outcome];
    const products = projection.facts.products;
    const workplan = projection.facts.workplan;
    const productValue = products.extractedItems
        ? `${products.extractedItems} righe · ${products.matched} match AI`
        : "Nessuna riga prodotto";
    const productNote = products.extractedItems
        ? `${products.validatedItems ?? 0} validate dal buyer · ${products.pendingReviewItems} da revisionare · ${products.noMatch} no-match`
        : "Il perimetro può essere di servizi o non ancora strutturato";

    const topChecks = compact ? projection.checks.slice(0, 2) : projection.checks.slice(0, 6);
    const topPositive = compact ? projection.positiveReasons.slice(0, 2) : projection.positiveReasons.slice(0, 4);
    const topBlockers = compact ? projection.blockingReasons.slice(0, 2) : projection.blockingReasons.slice(0, 5);

    return (
        <div className="pl-2">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-300">
                        Prequalifica automatica · pipeline completata
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] ring-1 ${toneClasses[meta.tone].badge}`}>
                            {meta.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-neutral-400">
                            {projection.blockingReasons.length} blocker confermati · {projection.checks.length} verifiche
                        </span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold leading-tight text-slate-950 sm:text-2xl dark:text-white">
                        {projection.headline}
                    </h2>
                    <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-neutral-300">
                        {projection.summary}
                    </p>
                </div>
            </div>

            <div className={`mt-5 grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
                <FactCard
                    icon={<FiDollarSign className="h-4 w-4" />}
                    label="Valore gara"
                    value={formatAmount(projection)}
                    note="Convenienza economica non valutata: richiede costing e marginalità."
                />
                <FactCard
                    icon={<FiPackage className="h-4 w-4" />}
                    label="Prodotti / sourcing"
                    value={productValue}
                    note={productNote}
                />
                {!compact ? (
                    <FactCard
                        icon={<FiFileText className="h-4 w-4" />}
                        label="Checklist gara"
                        value={`${workplan.openItems}/${workplan.totalItems} aperti`}
                        note={`${workplan.toVerifyItems} da verificare · ${workplan.missingRequiredDocuments} documenti referenziati mancanti`}
                    />
                ) : null}
                {!compact ? (
                    <FactCard
                        icon={<FiClock className="h-4 w-4" />}
                        label="Scadenza"
                        value={deadlineLabel(projection)}
                        note={deadlineNote(projection)}
                    />
                ) : null}
            </div>

            <div className={`mt-4 grid gap-3 ${compact ? "" : "lg:grid-cols-3"}`}>
                {topPositive.length || !compact ? (
                    <ReasonList
                        title="Perché approfondire"
                        items={topPositive}
                        tone="emerald"
                        emptyText="Nessun motivo positivo sostanziale è ancora dimostrato. L'assenza di blocker non viene conteggiata come ragione positiva."
                    />
                ) : null}
                {topBlockers.length ? (
                    <ReasonList title="Cosa può bloccare" items={topBlockers} tone="red" />
                ) : null}
                {topChecks.length ? (
                    <ReasonList title="Cosa verificare adesso" items={topChecks} tone="amber" />
                ) : null}
            </div>

            {compact && onOpenWorkplan ? (
                <div className="mt-4 flex justify-end">
                    <FDButton radius="xl" variant="outline" color="neutral" onClick={onOpenWorkplan}>
                        Apri prequalifica <FiArrowRight className="ml-1 h-4 w-4" />
                    </FDButton>
                </div>
            ) : null}

            {!compact ? (
                <div className="mt-4 flex flex-col gap-3 rounded-[22px] border border-blue-100 bg-white/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/50 dark:bg-neutral-900/70">
                    <p className="max-w-3xl text-xs leading-5 text-slate-600 dark:text-neutral-300">
                        Questa è la prequalifica iniziale. La Checklist gara raccoglie le verifiche e gli adempimenti da approfondire.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {onOpenDocuments && workplan.missingRequiredDocuments > 0 ? (
                            <FDButton radius="xl" variant="outline" color="neutral" onClick={onOpenDocuments}>
                                Documenti
                            </FDButton>
                        ) : null}
                        {onOpenProducts && (products.pendingReviewItems > 0 || products.noMatch > 0 || products.partial > 0 || products.failed > 0) ? (
                            <FDButton radius="xl" variant="outline" color="neutral" onClick={onOpenProducts}>
                                Prodotti
                            </FDButton>
                        ) : null}
                        {onOpenWorkplan ? (
                            <FDButton radius="xl" variant="solid" color="primary" onClick={onOpenWorkplan}>
                                Apri Checklist gara <FiArrowRight className="ml-1 h-4 w-4" />
                            </FDButton>
                        ) : null}
                    </div>
                </div>
            ) : null}
        </div>
    );
}

export default PrequalificationOverview;
