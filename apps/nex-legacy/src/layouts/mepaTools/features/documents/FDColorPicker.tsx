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
                        className={`h-5 w-5 shrink-0 rounded-full border nex-op-field-border shadow-sm ${selectedPalette.bg}`}
                        aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold nex-fd-overlay-text">Colore</span>
                </span>
                <FiChevronDownIcon className={`h-3.5 w-3.5 shrink-0 nex-fd-overlay-secondary transition-transform ${open ? "rotate-180" : ""}`} />
            </FDButton>

            <ContextMenu
                openFor={open ? "mepa-document-tag-fdcolor" : null}
                pos={triggerRef}
                placement="bottom-end"
                offset={6}
                portal
                onClose={() => setOpen(false)}
                className="!w-[248px] !max-w-[calc(100vw-24px)] !rounded-2xl !border"
                panel={
                    <div className="w-full p-1">
                        <div className="mb-2 flex items-center justify-between px-1">
                            <div>
                                <p className="text-xs font-black nex-fd-overlay-text">Colore tag</p>
                                <p className="mt-0.5 text-[10px] font-medium nex-fd-overlay-muted">Scegli dalla palette Focelda</p>
                            </div>
                            <span className={`h-5 w-5 rounded-full border nex-op-field-border shadow-sm ${selectedPalette.bg}`} aria-hidden="true" />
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
                                        className={`group !h-11 !min-w-0 !justify-center !p-1.5 ${selected ? "nex-fd-menu-selected" : "nex-fd-overlay-item"}`}
                                        onClick={() => handleSelect(option.value)}
                                    >
                                        <span className={`relative flex h-7 w-7 items-center justify-center rounded-full border nex-op-field-border shadow-sm transition-transform group-hover:scale-110 ${swatch.bg}`} aria-hidden="true">
                                            {selected ? <FiCheckIcon className={`h-4 w-4 ${selectedIconClass(option.value)}`} /> : null}
                                        </span>
                                    </FDButton>
                                );
                            })}
                        </div>

                        <div className="mt-2 flex items-center gap-2 rounded-xl nex-fd-overlay-subtle px-2.5 py-2">
                            <span className={`h-4 w-4 shrink-0 rounded-full border nex-op-field-border ${selectedPalette.bg}`} aria-hidden="true" />
                            <span className="min-w-0 truncate text-[11px] font-semibold nex-fd-overlay-secondary">{selectedOption.label}</span>
                            <FiCheckIcon className="ml-auto h-3.5 w-3.5 nex-fd-menu-accent" />
                        </div>
                    </div>
                }
            />
        </>
    );
}
