import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
/**
 * FDDate
 * -----------------------------------------------------------------------------
 * Wrapper per input nativo <input type="date"> con look&feel FDInput.
 * - Modalità singola data o range (from/to)
 * - Validazione semplice del range (from ≤ to)
 * - Clear del valore (singolo o range)
 * - Controlled/uncontrolled
 * - A11y: label animata (floating) e focus ring coerente
 *
 * Nota: l'uso dell'input nativo minimizza dipendenze e peso bundle.
 * Se in futuro servisse un date-picker avanzato, FDDate funge da shim.
 */

import React, { memo, useId, useMemo, useState } from "react";
import { fdFieldClasses } from "../../palette/semanticClasses";
import { motion } from "framer-motion";
import { MdEvent, MdClose } from "react-icons/md"; // o le tue icone
import { IoCalendarOutline } from "react-icons/io5";

// Icone default (se non passate come prop)
const MdEventIcon = MdEvent as React.FC<{ size?: number; className?: string }>;
const MdCloseIcon = MdClose as React.FC<{ size?: number; className?: string }>;
const IoCalendarOutlineIcon = IoCalendarOutline as React.FC<{ size?: number; className?: string }>;

/** Varianti/size/radius coerenti con FDInput */
export type FDInputVariant = "outline" | "filled" | "underline";
export type FDInputSize = "xs" | "sm" | "md" | "lg";
export type FDRadius = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";
type FDColor = "primary" | "secondary" | "info" | "success" | "warning" | "error"
    | "light" | "dark" | "purple" | "lightPurple" | "teal" | "neutral" | "transparent" | "auto";

/** Token dimensioni per input + label floating */
const sizeClasses: Record<FDInputSize, { input: string; label: string; padX: string }> = {
    xs: { input: "h-8 text-xs", label: "text-[0.65rem]", padX: "px-2.5" },
    sm: { input: "h-9 text-sm", label: "text-xs", padX: "px-3" },
    md: { input: "h-11 text-base", label: "text-sm", padX: "px-3.5" },
    lg: { input: "h-12 text-lg", label: "text-base", padX: "px-4" },
};

/** Radius token -> classi tailwind per i bordi */
const radiusMap: Record<FDRadius, string> = {
    none: "rounded-none", sm: "rounded-sm", md: "rounded-md", lg: "rounded-lg",
    xl: "rounded-xl", "2xl": "rounded-2xl", full: "rounded-full",
};

/** Tipi di valore supportati */
export type FDDateSingleValue = string | undefined;          // formato "YYYY-MM-DD" o undefined
export type FDDateRangeValue = { from?: string; to?: string };

/** Props comuni alle due modalità (singolo/range) */
export interface FDDatePropsBase {
    type?: "date" | "datetime-local";  // default "date"
    label?: string;
    variant?: FDInputVariant;
    size?: FDInputSize;
    radius?: FDRadius;
    min?: string;   // "YYYY-MM-DD"
    max?: string;   // "YYYY-MM-DD"
    error?: boolean | string;
    helperText?: React.ReactNode;
    fullWidth?: boolean;
    disabled?: boolean;
    className?: string;
    containerClassName?: string;
    clearable?: boolean;
    hideNativeIndicator?: boolean;          // default true: nasconde l’icona nativa
    calendarIcon?: React.ReactNode;         // icona custom per aprire il picker
    clearIcon?: React.ReactNode;            // icona custom per clear
    leftIcon?: React.ReactNode;             // icona di sinistra (decorativa)
    animatedLabel?: boolean;                // default true: abilita animazione label
    /** Tooltip (es. react-tooltip) */
    dataTooltipId?: string;
    dataTooltipContent?: string;

}

/** Discriminated union: single vs range */
export type FDDateProps =
    | (FDDatePropsBase & {
        color?: FDColor;
        range?: false;
        value?: FDDateSingleValue;
        defaultValue?: FDDateSingleValue;
        onChange?: (v: FDDateSingleValue) => void;
    })
    | (FDDatePropsBase & {
        color?: FDColor;
        range: true;
        value?: FDDateRangeValue;
        defaultValue?: FDDateRangeValue;
        onChange?: (v: FDDateRangeValue) => void;
        fromLabel?: string;
        toLabel?: string;
    });

/**
 * Hook controlled/uncontrolled generico:
 * - Se 'controlled' è valorizzato, il componente è controllato.
 * - Altrimenti usa stato interno inizializzato a 'def'.
 */
function useControlled<T>(controlled: T | undefined, def: T): [T, (v: T) => void, boolean] {
    const [inner, setInner] = useState(def);
    const isCtrl = controlled !== undefined;
    return [isCtrl ? (controlled as T) : inner, (v) => (isCtrl ? null : setInner(v)) as any, isCtrl];
};

function openPicker(ref: React.RefObject<HTMLInputElement>) {
    const el = ref.current;
    if (!el) return;
    // se supportato (Chrome/Edge recenti):
    if (typeof (el as any).showPicker === "function") {
        (el as any).showPicker();
    } else {
        // fallback: focus + open con tastiera/OS
        el.focus();
    }
};

/**
 * Componente FDDate: modalità singolo o range
 * - Determiniamo la modalità leggendo la prop discriminante 'range'
 * - Calcoliamo errori derivati (range non valido) con useMemo
 */
export const FDDate = memo(function FDDate(props: FDDateProps) {
    const {
        type = "date",
        label,
        variant = "outline",
        size: requestedSize,
        radius: requestedRadius,
        min, max,
        error,
        helperText,
        fullWidth,
        disabled,
        className = "",
        containerClassName = "",
        clearable = true,
        color = "light",
        hideNativeIndicator = true,
        calendarIcon = <IoCalendarOutlineIcon />,
        clearIcon = <MdCloseIcon />,
        leftIcon,
        animatedLabel = true,
        dataTooltipId,
        dataTooltipContent,
    } = props as FDDateProps;

    const inputRef = React.useRef<HTMLInputElement>(null);
    const inputRefFrom = React.useRef<HTMLInputElement>(null);
    const inputRefTo = React.useRef<HTMLInputElement>(null);

    /** Tokens visuali */
    const reducedMotion = useReducedMotion();
    const size = requestedSize ?? "md";
    const sizeCfg = sizeClasses[size];
    const vCfg = fdFieldClasses(variant, color);

    /** id univoco per label/input */
    const id = useId();

    /** Flag: true se range mode */
    const isRange = !!(props as any).range;

    /**
     * Stato del valore (controlled/uncontrolled):
     * - Single: string | undefined
     * - Range:  { from?: string; to?: string }
     */
    const [val, setVal] = useControlled<any>(
        (props as any).value,
        (props as any).defaultValue ?? (isRange ? { from: undefined, to: undefined } : undefined)
    );

    /** Presenza di un valore (usato per floating label e clear button) */
    const hasValue = isRange ? (val?.from || val?.to) : !!val;

    /**
     * Errore derivato (computedError):
     * - Se l'utente passa una stringa o true in `error`, la mostriamo direttamente
     * - Se range e both defined, validiamo from ≤ to (string compare su ISO date)
     */
    const computedError = useMemo(() => {
        if (typeof error === "string" || error === true) return error;
        if (isRange && val?.from && val?.to && val.from > val.to) return "Intervallo non valido";
        return false;
    }, [error, isRange, val]);

    /** Commit centrale: aggiorna stato interno e notifica onChange esterno */
    function commit(v: any) {
        setVal(v);
        (props as any).onChange?.(v);
    };

    /**
     * Classi base per input date:
     * - placeholder trasparente per supportare floating label
     * - radius/variant token
     * - disabled -> visualmente "spento"
     */
    const baseInputCls = [
        "peer w-full  ",
        (requestedSize === undefined ? "nex-fd-evo-field-size nex-fd-evo-body" : sizeCfg.input), sizeCfg.padX, (requestedRadius === undefined ? "nex-fd-evo-control-radius" : radiusMap[requestedRadius]),
        vCfg.base,
        disabled ? "cursor-not-allowed" : "",
        computedError ? vCfg.error : "",
        hideNativeIndicator ? "nex-fd-field-hide-native" : "",
        className
    ].join(" ");


    if (!isRange) {
        return (
            <div className={`${fullWidth ? "w-full" : "w-auto"} ${containerClassName}`}>

                {(label && !animatedLabel) && <label
                    className={`pointer-events-none select-none nex-fd-field-muted ${sizeCfg.label}`}
                >
                    {label}
                </label>}

                <div className="relative">
                    <motion.input
                        id={id}
                        ref={inputRef}
                        type={type}
                        className={
                            baseInputCls +
                            // se ho icona calendario, aggiungo padding a destra
                            ((leftIcon || calendarIcon) ? " pr-10" : "")
                        }
                        min={min}
                        max={max}
                        disabled={disabled}
                        aria-invalid={!!computedError}
                        value={val as string | undefined}
                        onChange={(e) => commit(e.target.value || undefined)}
                        whileFocus={undefined}
                        data-tooltip-id={dataTooltipId}
                        data-tooltip-content={dataTooltipContent}
                    />

                    {(label && animatedLabel) && (
                        <motion.label
                            data-fd-floated={hasValue}
                            htmlFor={id}
                            className={`absolute left-3 ${requestedSize === undefined ? "nex-fd-evo-label" : size === "lg" ? "top-2.5" : "top-3"} origin-left pointer-events-none select-none
                                ${vCfg.floating} ${sizeCfg.label}`}
                            animate={hasValue ? { y: -21, scale: 0.85 } : { y: 0, scale: 1 }}
                            transition={getFunctionalTransition("quick", reducedMotion)}
                        >
                            {label}
                        </motion.label>
                    )}

                    {/* icona calendario (stesso stile del range) */}
                    {(leftIcon || calendarIcon) && (
                        <button
                            type="button"
                            className={`absolute ${clearable && hasValue ? "right-8" : "right-2"
                                } top-1/2 -translate-y-1/2 nex-fd-field-adornment cursor-pointer ${disabled
                                    ? "pointer-events-none opacity-20"
                                    : "opacity-80 hover:opacity-100"
                                }`}
                            onClick={() => openPicker(inputRef)}
                            aria-label="Apri calendario"
                            tabIndex={-1}
                            disabled={disabled}
                        >
                            {leftIcon ?? calendarIcon ?? <MdEventIcon />}
                        </button>
                    )}

                    {/* Clear custom */}
                    {clearable && hasValue && !disabled && (
                        <button
                            type="button"
                            className="absolute right-2 top-1/2 -translate-y-1/2 nex-fd-field-adornment"
                            onClick={() => commit(undefined)}
                            aria-label="Pulisci data"
                        >
                            {clearIcon ?? <MdCloseIcon />}
                        </button>
                    )}
                </div>
                {(helperText || computedError) && (
                    <div
                        className={`mt-1 text-xs ${computedError
                            ? "nex-fd-field-message-error"
                            : "nex-fd-field-muted"
                            }`}
                    >
                        {typeof computedError === "string" ? computedError : helperText}
                    </div>
                )}
            </div>
        );
    }

    // Range
    const { fromLabel = "Da", toLabel = "A" } = props as any;
    return (
        <div className={`${fullWidth ? "w-full" : "w-auto"} ${containerClassName}`}>
            <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                    {/* Icona sinistra opzionale (decorativa) */}
                    <motion.input
                        ref={inputRefFrom}
                        id={`${id}-from`}
                        type="date"
                        className={baseInputCls + (val?.from ? " pl-2" : " pl-10")}
                        min={min}
                        max={val?.to ?? max}
                        disabled={disabled}
                        aria-invalid={!!computedError}
                        value={val?.from ?? ""}
                        onChange={e => commit({ ...val, from: e.target.value || undefined })}
                        whileFocus={undefined}
                        data-tooltip-id={dataTooltipId}
                        data-tooltip-content={dataTooltipContent}
                    />
                    <motion.label
                            data-fd-floated={Boolean(val?.from)}
                        htmlFor={`${id}-from`}
                        className={`absolute left-3 ${requestedSize === undefined ? "nex-fd-evo-label" : size === "lg" ? "top-2.5" : "top-3"} origin-left pointer-events-none select-none
                            ${vCfg.floating} ${sizeCfg.label}`}
                        animate={val?.from ? { y: -21, scale: 0.85 } : { y: 0, scale: 1 }}
                        transition={getFunctionalTransition("quick", reducedMotion)}
                    >
                        {fromLabel}
                    </motion.label>
                    {(leftIcon || calendarIcon) && (
                        <button
                            type="button"
                            className={`absolute ${val?.from ? "right-8" : "right-2"} top-1/2 -translate-y-1/2 nex-fd-field-adornment cursor-pointer ${disabled ? "pointer-events-none opacity-20" : "opacity-80 hover:opacity-100"}`}
                            onClick={() => openPicker(inputRefFrom)}
                            aria-label="Apri calendario"
                            tabIndex={-1}
                            disabled={disabled}
                        >
                            {leftIcon ?? calendarIcon ?? <MdEventIcon />}
                        </button>
                    )}
                    {/* Clear custom (se passato) */}
                    {clearable && val?.from && !disabled && (
                        <button
                            type="button"
                            className="absolute right-2 top-1/2 -translate-y-1/2 nex-fd-field-adornment cursor-pointer"
                            onClick={() => commit({ from: undefined })}
                            aria-label="Pulisci data"
                        >
                            {clearIcon ?? <MdCloseIcon />}
                        </button>
                    )}
                </div>

                <div className="relative">
                    <motion.input
                        ref={inputRefTo}
                        id={`${id}-to`}
                        type="date"
                        className={baseInputCls + (val?.to ? " pl-2" : " pl-10")}
                        min={val?.from ?? min}
                        max={max}
                        disabled={disabled}
                        aria-invalid={!!computedError}
                        value={val?.to ?? ""}
                        onChange={e => commit({ ...val, to: e.target.value || undefined })}
                        whileFocus={undefined}
                    />
                    <motion.label
                            data-fd-floated={Boolean(val?.to)}
                        htmlFor={`${id}-to`}
                        className={`absolute left-3 ${requestedSize === undefined ? "nex-fd-evo-label" : size === "lg" ? "top-2.5" : "top-3"} origin-left pointer-events-none select-none
                            ${vCfg.floating} ${sizeCfg.label}`}
                        animate={val?.to ? { y: -21, scale: 0.85 } : { y: 0, scale: 1 }}
                        transition={getFunctionalTransition("quick", reducedMotion)}
                    >
                        {toLabel}
                    </motion.label>
                    {(leftIcon || calendarIcon) && (
                        <button
                            type="button"
                            className={`absolute ${val?.to ? "right-8" : "right-2"} top-1/2 -translate-y-1/2 nex-fd-field-adornment cursor-pointer ${disabled ? "pointer-events-none opacity-20" : "opacity-80 hover:opacity-100"}`}
                            onClick={() => openPicker(inputRefTo)}
                            aria-label="Apri calendario"
                            tabIndex={-1}
                            disabled={disabled}
                        >
                            {leftIcon ?? calendarIcon ?? <MdEventIcon />}
                        </button>
                    )}
                    {clearable && val?.to && !disabled && (
                        <button
                            type="button"
                            className="absolute right-2 top-1/2 -translate-y-1/2 nex-fd-field-adornment cursor-pointer"
                            onClick={() => commit({ to: undefined })}
                            aria-label="Pulisci data"
                        >
                            {clearIcon ?? <MdCloseIcon />}
                        </button>
                    )}
                </div>
            </div>

            {(helperText || computedError) && (
                <div className={`mt-1 text-xs ${computedError ? "nex-fd-field-message-error" : "nex-fd-field-muted"}`}>
                    {typeof computedError === "string" ? computedError : helperText}
                </div>
            )}
        </div>
    );
});
export default FDDate;
