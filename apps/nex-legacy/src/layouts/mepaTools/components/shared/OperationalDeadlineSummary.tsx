import type { MepaOperationalDeadlineReadModel } from "../../domain/operationalDeadline.types";
import {
    formatOperationalDeadlineDate,
    operationalDeadlinePrimaryText,
    operationalDeadlineSourceLabel,
    operationalDeadlineStatusLabel,
    operationalDeadlineTone,
} from "../../utils/operationalDeadline";

const toneClasses = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200",
    warning: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200",
    danger: "border-red-200 bg-red-50 text-red-800 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-200",
    neutral: "border-slate-200 bg-slate-50 text-slate-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300",
} as const;

export function OperationalDeadlineSummary({
    deadline,
    compact = false,
}: {
    deadline?: MepaOperationalDeadlineReadModel | null;
    compact?: boolean;
}) {
    const tone = operationalDeadlineTone(deadline);
    const primary = operationalDeadlinePrimaryText(deadline);
    const source = deadline ? operationalDeadlineSourceLabel(deadline.source) : "Contratto operativo assente";
    const status = deadline ? operationalDeadlineStatusLabel(deadline.status) : "Non ancora disponibile";

    if (compact) {
        return (
            <div className="min-w-[150px]">
                <p className="font-semibold text-slate-900 dark:text-white">{primary}</p>

            </div>
        );
    }

    return (
        <div className={`inline-flex max-w-full flex-col rounded-2xl border px-3 py-2 ${toneClasses[tone]}`}>
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.08em]">Scadenza ufficiale</span>
                <span className="rounded-full border border-current/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]">
                    {source}
                </span>
            </div>
            <span className="mt-1 text-sm font-bold">{primary}</span>
            <span className="mt-0.5 text-xs opacity-80">{status}</span>
            {deadline?.internal && (
                <span className="mt-1 text-xs font-semibold">
                    Scadenza interna: {formatOperationalDeadlineDate(deadline.internal.startsAt)}
                </span>
            )}
        </div>
    );
}
