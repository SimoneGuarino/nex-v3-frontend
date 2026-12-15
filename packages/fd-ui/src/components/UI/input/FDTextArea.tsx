import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React, {
    forwardRef,
    memo,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from "react";
import { HTMLMotionProps, motion, Variants } from "framer-motion";
import type { FDColor } from "../../palette/palette";
import { fdFieldClasses } from "../../palette/semanticClasses";

// --- Types ---------------------------------------------------------------

type FDTextAreaVariant = "outline" | "filled" | "underline";
type FDTextAreaSize = "xs" | "sm" | "md" | "lg";
type FDRadius = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";

export interface FDTextAreaProps
    extends Omit<HTMLMotionProps<"textarea">, "size"> {
    label?: string;
    variant?: FDTextAreaVariant;
    radius?: FDRadius;
    color?: FDColor;
    size?: FDTextAreaSize;
    error?: boolean | string;
    helperText?: React.ReactNode;
    loading?: boolean;
    fullWidth?: boolean;
    containerClassName?: string;
    placeholder?: string;
    /** Numero di righe iniziali (default 3) */
    rows?: number;
    /** Abilita l'auto-resize in base allo scrollHeight (default true) */
    autoResize?: boolean;
    /** Mostra il contatore caratteri se è presente maxLength */
    showCount?: boolean;
    /** Definisce se l'etichetta deve essere animata o deve essere statica sopra al campo */
    animatedLabel?: boolean;
}

// --- Variants & style maps ----------------------------------------------

const inputVariants: Variants = {
    initial: { opacity: 1, scale: 1 },
    animate: {
        opacity: 1,
        scale: 1,
        transition: getFunctionalTransition("quick"),
    },
    focus: {
        scale: 1,
        transition: getFunctionalTransition("quick"),
    },
};

const labelVariants: Variants = {
    rest: { y: 0, scale: 1, opacity: 0.9, transition: getFunctionalTransition("quick") },
    float: { y: -21, scale: 0.85, opacity: 0.9, transition: getFunctionalTransition("quick") },
};

const sizeClasses: Record<
    FDTextAreaSize,
    { input: string; label: string; padX: string; padY: string }
> = {
    xs: { input: "text-xs", label: "text-[0.65rem]", padX: "px-2.5", padY: "py-1.5" },
    sm: { input: "text-sm", label: "text-xs", padX: "px-3", padY: "py-2" },
    md: { input: "text-base", label: "text-sm", padX: "px-3.5", padY: "py-2.5" },
    lg: { input: "text-lg", label: "text-base", padX: "px-4", padY: "py-3" },
};

const radiusMap: Record<FDRadius, string> = {
    none: "rounded-none",
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    full: "rounded-full",
};

// --- Component -----------------------------------------------------------

const MotionTextArea = motion.textarea;

export const FDTextArea = memo(
    forwardRef<HTMLTextAreaElement, FDTextAreaProps>(function FDTextArea(
        {
            id,
            label,
            variant = "outline",
            color = "neutral",
            size: requestedSize,
            radius: requestedRadius,
            error,
            helperText,
            loading,
            fullWidth,
            className = "",
            containerClassName = "",
            placeholder = " ",
            disabled,
            value,
            defaultValue,
            rows = 3,
            autoResize = true,
            showCount = false,
            onFocus,
            onBlur,
            maxLength,
            animatedLabel = true,
            ...rest
        },
        ref
    ) {
        const innerId = useId();
        const inputId = id ?? innerId;
        const [focused, setFocused] = useState(false);

        const localRef = useRef<HTMLTextAreaElement | null>(null);

        // floating se focus o c'è un value (controlled o defaultValue)
        const hasText =
            (typeof value === "number" && !Number.isNaN(value)) ||
            (typeof value === "string" && value.length > 0) ||
            (!!defaultValue && String(defaultValue).length > 0);

        const reducedMotion = useReducedMotion();
        const size = requestedSize ?? "md";
        const sizeCfg = sizeClasses[size];
        const vCfg = fdFieldClasses(variant, color);

        const baseClasses = useMemo(() => {
            const common =
                `${(requestedRadius === undefined ? "nex-fd-evo-control-radius" : radiusMap[requestedRadius])} ` +
                "peer w-full  resize-none " +
                `${requestedSize === undefined ? "nex-fd-evo-body" : sizeCfg.input} ${sizeCfg.padX} ${sizeCfg.padY} ` +
                `${disabled ? "cursor-not-allowed" : ""} `;
            const vBase =
                vCfg.base;
            return `${common} ${vBase} ${className}`;
        }, [variant, sizeCfg, vCfg.base, disabled, className, requestedRadius, requestedSize]);

        // --- Autosize --------------------------------------------------------
        const handleAutosize = () => {
            if (!autoResize) return;
            const el = localRef.current;
            if (!el) return;
            el.style.height = "0px"; // reset per calcolare lo scrollHeight reale
            el.style.height = `${el.scrollHeight}px`;
        };

        useEffect(() => {
            // sync ref passata dall'esterno
            if (typeof ref === "function") ref(localRef.current);
            else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = localRef.current;
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [ref]);

        useEffect(() => {
            handleAutosize();
            // ricalcola quando cambia value
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [value]);

        // count characters
        const currentLength = ((): number => {
            if (typeof value === "string") return value.length;
            if (value == null && typeof defaultValue === "string") return defaultValue.length;
            return 0;
        })();

        return (
            <div className={`${fullWidth ? "w-full" : "w-auto"} ${containerClassName}`}>
                <div className="relative">
                    <MotionTextArea
                        ref={localRef}
                        id={inputId}
                        className={`${baseClasses} ${error ? vCfg.error : ""}`}
                        aria-invalid={!!error}
                        aria-describedby={helperText ? `${inputId}-help` : undefined}
                        disabled={disabled}
                        variants={inputVariants}
                        initial={false}
                        animate="animate"
                        whileFocus={undefined}
                        placeholder={(label && animatedLabel && !focused) ? " " : placeholder}
                        value={value as any}
                        defaultValue={defaultValue as any}
                        rows={rows}
                        onInput={handleAutosize}
                        onFocus={(e) => {
                            setFocused(true);
                            onFocus?.(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            onBlur?.(e);
                        }}
                        maxLength={maxLength}
                        {...rest}
                    />

                    {(label && !animatedLabel) && (
                        <label
                            htmlFor={inputId}
                            className={`pointer-events-none select-none nex-fd-field-muted ${sizeCfg.label}`}
                        >
                            {label}
                        </label>
                    )}

                    {(label && animatedLabel) && (
                        <motion.label
                            htmlFor={inputId}
                            className={`absolute left-3 ${size === "lg" ? "top-2.5" : "top-3"} 
                  origin-left pointer-events-none select-none ${vCfg.floating} ${sizeCfg.label}`}
                            variants={reducedMotion ? { rest: { y: 0, scale: 1, opacity: 0.9, transition: { duration: 0 } }, float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0 } } } : labelVariants}
                            animate={focused || hasText ? "float" : "rest"}
                        >
                            {label}
                        </motion.label>
                    )}

                    {/* Right top decorators: loader / counter */}
                    <div className="absolute right-2 top-2 flex items-center gap-2 text-xs nex-fd-field-muted">
                        {loading && (
                            <span className="nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full" />
                        )}
                        {showCount && typeof maxLength === "number" && (
                            <span>
                                {currentLength}/{maxLength}
                            </span>
                        )}
                    </div>
                </div>

                {/* helper / error */}
                {(helperText || error) && (
                    <div
                        id={`${inputId}-help`}
                        className={`mt-1 text-xs ${error ? "nex-fd-field-message-error" : "nex-fd-field-muted"}`}
                    >
                        {typeof error === "string" ? error : helperText}
                    </div>
                )}
            </div>
        );
    })
);

export default FDTextArea;
