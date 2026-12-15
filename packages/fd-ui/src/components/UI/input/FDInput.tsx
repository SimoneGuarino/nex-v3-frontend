import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React, {
    forwardRef,
    memo,
    useId,
    useMemo,
    useRef,
    useState,
    HTMLInputTypeAttribute,
} from "react";
import { HTMLMotionProps, motion, Variants } from "framer-motion";
import type { FDColor } from "../../palette/palette";
import { fdFieldClasses } from "../../palette/semanticClasses";

type FDInputVariant = "outline" | "filled" | "underline" | "ghost" | "text";
type FDInputSize = "xs" | "sm" | "md" | "lg";
type FDRadius = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";

export interface FDInputProps
    extends Omit<HTMLMotionProps<"input">, "size"> {
    label?: string | React.ReactNode;
    variant?: FDInputVariant;
    radius?: FDRadius;
    color?: FDColor;
    size?: FDInputSize;
    error?: boolean | string;
    helperText?: React.ReactNode;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    clearable?: boolean;
    loading?: boolean;
    fullWidth?: boolean;
    containerClassName?: string;
    placeholder?: string;
    /** Definisce se l'etichetta deve essere animata o deve essere statica sopra al campo di input */
    animatedLabel?: boolean;
}

/** micro-animazioni per input e label */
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

const sizeClasses: Record<FDInputSize, { input: string; label: string; padX: string }> = {
    xs: { input: "h-8 text-xs", label: "text-[0.65rem]", padX: "px-2.5" },
    sm: { input: "h-9 text-sm", label: "text-xs", padX: "px-3" },
    md: { input: "h-11 text-base", label: "text-sm", padX: "px-3.5" },
    lg: { input: "h-12 text-lg", label: "text-base", padX: "px-4" },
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

/** Spinner minimal */
const Spinner = () => (
    <span className="nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full" />
);

/** Icona eye semplice (inline) */
const EyeIcon: React.FC<{ off?: boolean }> = ({ off }) => (
    <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
    >
        {off ? (
            <>
                <path d="M3 3l18 18" />
                <path d="M10.7 10.7a3 3 0 104.24 4.24" />
                <path d="M9.88 5.09A9.94 9.94 0 0121 12c-1.8 2.8-4.9 5-9 5-1.1 0-2.17-.17-3.17-.5" />
                <path d="M6.1 6.1A9.94 9.94 0 003 12c1.8 2.8 4.9 5 9 5" />
            </>
        ) : (
            <>
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                <circle cx="12" cy="12" r="3" />
            </>
        )}
    </svg>
);

const ClearIcon = () => (
    <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
    >
        <path d="M18 6L6 18" />
        <path d="M6 6l12 12" />
    </svg>
);

export const FDInput = memo(
    forwardRef<HTMLInputElement, FDInputProps>(function FDInput(
        {
            id,
            label,
            type = "text",
            variant = "outline",
            color = "neutral",
            size: requestedSize,
            radius: requestedRadius,
            error,
            helperText,
            leftIcon,
            rightIcon,
            clearable = false,
            loading,
            fullWidth,
            className = "",
            containerClassName = "",
            placeholder = " ",
            disabled,
            value,
            defaultValue,
            animatedLabel = true,
            onChange,
            onFocus,
            onBlur,
            ...rest
        },
        ref
    ) {
        const innerId = useId();
        const inputId = id ?? innerId;
        const inputRef = useRef<HTMLInputElement | null>(null);
        const [focused, setFocused] = useState(false);
        const [showPwd, setShowPwd] = useState(false);
        const [uncontrolledValue, setUncontrolledValue] = useState(() =>
            defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : ""
        );

        const isControlled = value !== undefined;
        const effectiveValue = isControlled ? value : uncontrolledValue;

        const isPassword = type === "password";
        const computedType: HTMLInputTypeAttribute =
            isPassword && showPwd ? "text" : type;

        // floating se ho focus o c'e' un valore
        const hasText =
            (typeof effectiveValue === "number" && !Number.isNaN(effectiveValue)) ||
            (typeof effectiveValue === "string" && effectiveValue.length > 0) ||
            (Array.isArray(effectiveValue) && effectiveValue.length > 0);

        const reducedMotion = useReducedMotion();
        const size = requestedSize ?? "md";
        const sizeCfg = sizeClasses[size];
        const vCfg = fdFieldClasses(variant, color);

        const leftPad = leftIcon ? "pl-10" : "";
        const rightAdornmentCount =
            (rightIcon && !isPassword ? 1 : 0) +
            (loading ? 1 : 0) +
            (isPassword ? 1 : 0) +
            (clearable ? 1 : 0);

        const rightPad = rightAdornmentCount === 0
            ? ""
            : rightAdornmentCount === 1
                ? "pr-10"
                : rightAdornmentCount === 2
                    ? "pr-16"
                    : rightAdornmentCount === 3
                        ? "pr-24"
                        : "pr-28";

        const clearInput = () => {
            if (disabled) return;
            const el = inputRef.current;
            if (!el) return;

            const nativeValueSetter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                "value"
            )?.set;
            nativeValueSetter?.call(el, "");

            if (!isControlled) setUncontrolledValue("");

            onChange?.({
                target: el,
                currentTarget: el,
            } as React.ChangeEvent<HTMLInputElement>);
        };

        const baseClasses = useMemo(() => {
            const common =
                `${(requestedRadius === undefined ? "nex-fd-evo-control-radius" : radiusMap[requestedRadius])} ` +
                "peer w-full   " +
                `${(requestedSize === undefined ? "nex-fd-evo-field-size nex-fd-evo-body" : sizeCfg.input)} ${sizeCfg.padX} ${leftPad} ${rightPad} ` +
                `${disabled ? "cursor-not-allowed" : ""} `;
            const vBase =
                vCfg.base;
            return `${common} ${vBase} ${className}`;
        }, [variant, sizeCfg, leftPad, rightPad, vCfg.base, disabled, className, requestedRadius, requestedSize]);

        return (
            <div className={`${fullWidth ? "w-full" : "w-auto"} ${containerClassName}`}>
                <div className="relative">
                    {leftIcon && (
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 nex-fd-field-muted pointer-events-none">
                            {leftIcon}
                        </div>
                    )}

                    {(label && !animatedLabel) && <label
                        htmlFor={inputId}
                        className={`pointer-events-none select-none nex-fd-field-muted ${sizeCfg.label}`}
                    >
                        {label}
                    </label>}

                    <motion.input
                        ref={(node) => {
                            inputRef.current = node;
                            if (typeof ref === "function") {
                                ref(node);
                            } else if (ref) {
                                (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
                            }
                        }}
                        id={inputId}
                        type={computedType}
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
                        size={type === "textarea" ? 4 : undefined}
                        onFocus={(e) => {
                            setFocused(true);
                            onFocus?.(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            onBlur?.(e);
                        }}
                        onChange={(e) => {
                            if (!isControlled) setUncontrolledValue(e.target.value);
                            onChange?.(e);
                        }}
                        {...rest}
                    />

                    {(label && animatedLabel) && (
                        <motion.label
                            data-fd-floated={focused || hasText}
                            htmlFor={inputId}
                            className={`absolute left-3 ${requestedSize === undefined ? "nex-fd-evo-label" : size === "lg" ? "top-2.5" : "top-3"}
                                origin-left pointer-events-none select-none ${vCfg.floating} ${sizeCfg.label}`}
                            variants={reducedMotion ? { rest: { y: 0, scale: 1, opacity: 0.9, transition: { duration: 0 } }, float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0 } } } : labelVariants}
                            animate={focused || hasText ? "float" : "rest"}
                        >
                            {label}
                        </motion.label>
                    )}

                    {/* Right adornments */}
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 gap-2">
                        {loading && <Spinner />}
                        {rightIcon && !isPassword && <div className="nex-fd-field-muted">{rightIcon}</div>}
                        {clearable && hasText && !disabled && (
                            <button
                                type="button"
                                tabIndex={-1}
                                onClick={clearInput}
                                className="nex-fd-field-adornment transition"
                                aria-label="Svuota input"
                            >
                                <ClearIcon />
                            </button>
                        )}
                        {isPassword && (
                            <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => setShowPwd((s) => !s)}
                                className="nex-fd-field-adornment transition"
                                aria-label={showPwd ? "Nascondi password" : "Mostra password"}
                            >
                                <EyeIcon off={showPwd} />
                            </button>
                        )}
                    </div>
                </div>

                {/* helper / error */}
                {(helperText || error) && (
                    <div
                        id={`${inputId}-help`}
                        className={`mt-1 text-xs ${error ? "nex-fd-field-message-error" : "nex-fd-field-muted"
                            }`}
                    >
                        {typeof error === "string" ? error : helperText}
                    </div>
                )}
            </div>
        );
    })
);

export default FDInput;
