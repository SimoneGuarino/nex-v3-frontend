import { FiFlag } from "react-icons/fi";
import { priorityBadgeClass } from "../presentation";
import { workplaneProgressVisual } from "../workplaneProgress";

/** Same priority treatment as the detail, with the server-provided label. */
export function WorkplanePriorityBadge({ priority, label }: { priority: string; label: string }) {
    return (
        <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${priorityBadgeClass(priority)}`}>
            <FiFlag aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 break-words">{label}</span>
        </span>
    );
}

/** Compact, non-animated table rendering; the detail's visual policy is authoritative. */
export function WorkplaneProgressCell({ progress }: { progress: number }) {
    const visual = workplaneProgressVisual(progress);
    return (
        <div className="min-w-[110px] w-full max-w-[190px] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${visual.badge}`}>{visual.label}</span>
                <span className="shrink-0 text-xs font-bold tabular-nums text-slate-800 dark:text-neutral-100">{visual.value}%</span>
            </div>
            <div role="progressbar" aria-label="Avanzamento pratica" aria-valuemin={0} aria-valuemax={100} aria-valuenow={visual.value}
                className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-700">
                <div className={`h-full rounded-full ${visual.bar}`} style={{ width: `${visual.value}%` }} />
            </div>
        </div>
    );
}