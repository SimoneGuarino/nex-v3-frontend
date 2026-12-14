import type { MepaOperationalDeadlineReadModel } from "../../domain/operationalDeadline.types";
import {
    formatOperationalDeadlineDate,
    operationalDeadlinePrimaryText,
    operationalDeadlineSourceLabel,
    operationalDeadlineStatusLabel,
    operationalDeadlineTone,
} from "../../utils/operationalDeadline";

const toneClasses = {
    success: "nex-op-status-success",
    warning: "nex-op-status-warning",
    danger: "nex-op-status-danger",
    neutral: "nex-op-status-neutral",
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
                <p className="font-semibold nex-op-text">{primary}</p>

            </div>
        );
    }

    return (
        <div className={`inline-flex max-w-full flex-col rounded-2xl border px-3 py-2 ${toneClasses[tone]}`}>
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.08em]">Scadenza ufficiale</span>
                <span className="rounded-full border nex-op-deadline-source-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]">
                    {source}
                </span>
            </div>
            <span className="mt-1 text-sm font-bold">{primary}</span>
            <span className="mt-0.5 text-xs">{status}</span>
            {deadline?.internal && (
                <span className="mt-1 text-xs font-semibold">
                    Scadenza interna: {formatOperationalDeadlineDate(deadline.internal.startsAt)}
                </span>
            )}
        </div>
    );
}
