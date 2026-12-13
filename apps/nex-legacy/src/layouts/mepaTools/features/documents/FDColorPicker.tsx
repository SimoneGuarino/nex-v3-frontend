import React, { useMemo, useRef, useState } from "react";
import { FiCheck, FiChevronDown } from "react-icons/fi";
import { palette, type FDColor } from "assets/palette/palette";
import { FDButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import type { MepaDocumentTagColor } from "../../types";
import { DOCUMENT_TAG_COLOR_OPTIONS } from "./documentTags";

type Props = {
    value: MepaDocumentTagColor;
    onChange: (color: MepaDocumentTagColor) => void;
    disabled?: boolean;
    ariaLabel?: string;
};

const FiCheckIcon = FiCheck as React.FC<{ className?: string }>;
const FiChevronDownIcon = FiChevronDown as React.FC<{ className?: string }>;

function selectedIconClass(color: MepaDocumentTagColor): string {
    return color === "light" || color === "warning" || color === "neutral" || color === "lightPurple"
        ? "text-neutral-900"
        : "text-white";
}

export function FDColorPicker({ value, onChange, disabled, ariaLabel = "Seleziona colore tag" }: Props) {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const selectedOption = useMemo(
        () => DOCUMENT_TAG_COLOR_OPTIONS.find((option) => option.value === value) ?? DOCUMENT_TAG_COLOR_OPTIONS[0],
        [value],
    );
    const selectedPalette = palette[selectedOption.value as FDColor] ?? palette.neutral;

    const handleSelect = (color: MepaDocumentTagColor) => {
        onChange(color);
        setOpen(false);
    };

    return (
        <>
            <FDButton
                ref={triggerRef}
                type="button"
                size="sm"
                radius="xl"
                variant="outline"
                color="neutral"
                disabled={disabled}
                aria-label={`${ariaLabel}: ${selectedOption.label}`}
                aria-haspopup="menu"
                aria-expanded={open}
                dataTooltipContent={`Colore: ${selectedOption.label}`}
                onClick={() => setOpen((current) => !current)}
                className="!min-w-[112px] !justify-between !gap-2 !px-2.5"
            >
                <span className="flex min-w-0 items-center gap-2">
                    <span
                        className={`h-5 w-5 shrink-0 rounded-full border border-black/10 shadow-sm ${selectedPalette.bg}`}
                        aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-slate-700 dark:text-neutral-200">Colore</span>
                </span>
                <FiChevronDownIcon className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </FDButton>

            <ContextMenu
                openFor={open ? "mepa-document-tag-fdcolor" : null}
                pos={triggerRef}
                placement="bottom-end"
                offset={6}
                portal
                onClose={() => setOpen(false)}
                className="!w-[248px] !max-w-[calc(100vw-24px)] !rounded-2xl !border !border-slate-200 !bg-white !text-slate-900 !shadow-2xl dark:!border-neutral-700 dark:!bg-neutral-900 dark:!text-neutral-100"
                panel={
                    <div className="w-full p-1">
                        <div className="mb-2 flex items-center justify-between px-1">
                            <div>
                                <p className="text-xs font-black text-slate-900 dark:text-neutral-100">Colore tag</p>
                                <p className="mt-0.5 text-[10px] font-medium text-slate-400">Scegli dalla palette Focelda</p>
                            </div>
                            <span className={`h-5 w-5 rounded-full border border-black/10 shadow-sm ${selectedPalette.bg}`} aria-hidden="true" />
                        </div>

                        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={ariaLabel}>
                            {DOCUMENT_TAG_COLOR_OPTIONS.map((option) => {
                                const selected = option.value === value;
                                const swatch = palette[option.value as FDColor] ?? palette.neutral;
                                return (
                                    <FDButton
                                        key={option.value}
                                        type="button"
                                        size="xs"
                                        radius="xl"
                                        variant="ghost"
                                        color="neutral"
                                        disabled={disabled}
                                        aria-pressed={selected}
                                        aria-label={option.label}
                                        title={option.label}
                                        dataTooltipContent={option.label}
                                        className={`group !h-11 !min-w-0 !justify-center !p-1.5 ${selected ? "bg-slate-100 dark:bg-neutral-800" : "hover:bg-slate-50 dark:hover:bg-neutral-800/60"}`}
                                        onClick={() => handleSelect(option.value)}
                                    >
                                        <span className={`relative flex h-7 w-7 items-center justify-center rounded-full border border-black/10 shadow-sm transition-transform group-hover:scale-110 ${swatch.bg}`} aria-hidden="true">
                                            {selected ? <FiCheckIcon className={`h-4 w-4 ${selectedIconClass(option.value)}`} /> : null}
                                        </span>
                                    </FDButton>
                                );
                            })}
                        </div>

                        <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-neutral-800/70">
                            <span className={`h-4 w-4 shrink-0 rounded-full border border-black/10 ${selectedPalette.bg}`} aria-hidden="true" />
                            <span className="min-w-0 truncate text-[11px] font-semibold text-slate-600 dark:text-neutral-300">{selectedOption.label}</span>
                            <FiCheckIcon className="ml-auto h-3.5 w-3.5 text-sky-500" />
                        </div>
                    </div>
                }
            />
        </>
    );
}
