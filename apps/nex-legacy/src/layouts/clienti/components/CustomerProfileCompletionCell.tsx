import React from "react";
import { profileStatusLabel } from "../../../components/UI/panels/customersPanel/customerProfile/utils";
import type { CustomerProfileStatus } from "../../../components/UI/panels/customersPanel/customerProfile/types";

type Props = {
    summary?: any;
};

function percentageOf(summary: any): number | null {
    const raw = summary?.overall?.percentage;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    return Math.max(0, Math.min(100, Math.round(value)));
}

function statusLabel(status: unknown): string {
    if (status !== "DA_PROFILARE" && status !== "IN_CORSO" && status !== "PROFILATO" && status !== "DA_RIVEDERE") {
        return "";
    }
    return profileStatusLabel(status as CustomerProfileStatus);
}

export const CustomerProfileCompletionCell: React.FC<Props> = React.memo(({ summary }) => {
    const percentage = percentageOf(summary);
    const status = statusLabel(summary?.overall?.status);

    if (percentage == null) {
        return (
            <div className="flex h-full w-full items-center">
                <span
                    className="inline-flex rounded-full border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-2 py-0.5 text-[10px] font-medium text-neutral-500 dark:text-neutral-400"
                    title="Completamento non disponibile"
                >
                    —
                </span>
            </div>
        );
    }

    return (
        <div className="flex h-full w-full min-w-0 items-center gap-2" title={status || `Profilazione ${percentage}%`}>
            <span className="w-10 shrink-0 text-right text-[11px] font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
                {percentage}%
            </span>
            <div className="h-1.5 min-w-[54px] flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${percentage}%` }}
                    aria-hidden="true"
                />
            </div>
        </div>
    );
});

CustomerProfileCompletionCell.displayName = "CustomerProfileCompletionCell";
