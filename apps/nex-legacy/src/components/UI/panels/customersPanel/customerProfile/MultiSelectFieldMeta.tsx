import React, { useMemo } from "react";
import { BsBookmarkCheck, BsListOl } from "react-icons/bs";
import type { FDSelectOption } from "@nex/fd-ui";

const MultiSelectIcon = BsBookmarkCheck as React.FC<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
const PriorityIcon = BsListOl as React.FC<{ size?: number; className?: string; "aria-hidden"?: boolean }>;

export type MultiSelectPriorityItem = {
    value: string;
    label: string;
    priority: number;
};

export function buildMultiSelectPriorityItems(
    values: readonly string[] | null | undefined,
    options: readonly FDSelectOption<string>[] = []
): MultiSelectPriorityItem[] {
    const labels = new Map<string, string>();
    options.forEach((option) => labels.set(String(option.value), option.label));
    return (values ?? [])
        .map(String)
        .filter(Boolean)
        .map((value, index) => ({
            value,
            label: labels.get(value) ?? value,
            priority: index + 1,
        }));
}

export type MultiSelectFieldMetaProps = {
    values?: readonly string[] | null;
    options?: readonly FDSelectOption<string>[];
    priority?: boolean;
    priorityLabel?: string;
    maxSelections?: number;
    className?: string;
};

/**
 * Indicatore condiviso per i campi multi-selezione della Profilazione NEX.
 *
 * L'obiettivo è rendere immediatamente distinguibili i select multipli dai
 * select singoli senza affidarsi al solo comportamento del menu. Quando il
 * dominio attribuisce significato all'ordine, la UI esplicita anche la
 * priorità e mostra le selezioni numerate nell'ordine persistito.
 */
export function MultiSelectFieldMeta({
    values = [],
    options = [],
    priority = false,
    priorityLabel = "Ordine di selezione = priorità",
    maxSelections,
    className = "",
}: MultiSelectFieldMetaProps) {
    const priorityItems = useMemo(
        () => buildMultiSelectPriorityItems(values, options),
        [values, options]
    );

    return (
        <div className={`space-y-1.5 ${className}`}>
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-violet-700 dark:border-violet-800/70 dark:bg-violet-950/40 dark:text-violet-300">
                    <MultiSelectIcon size={12} aria-hidden={true} />
                    Multi-selezione
                </span>

                {typeof maxSelections === "number" && maxSelections > 0 && (
                    <span className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                        max {maxSelections}
                    </span>
                )}

                {priority && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-300">
                        <PriorityIcon size={12} aria-hidden={true} />
                        {priorityLabel}
                    </span>
                )}
            </div>

            {priority && priorityItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Priorità delle selezioni">
                    {priorityItems.map((item) => (
                        <span
                            key={`${item.value}-${item.priority}`}
                            className="inline-flex min-w-0 items-center gap-1 rounded-md border border-amber-200/80 bg-amber-50/70 px-1.5 py-0.5 text-[10px] text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-amber-200"
                            title={`Priorità ${item.priority}: ${item.label}`}
                        >
                            <span className="font-bold tabular-nums">{item.priority}.</span>
                            <span className="max-w-[180px] truncate">{item.label}</span>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

export default MultiSelectFieldMeta;
