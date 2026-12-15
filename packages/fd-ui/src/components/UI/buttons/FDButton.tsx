import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React, { forwardRef, memo } from "react";
import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import { FDButtonVariant as FDVariant, type FDColor } from "../../palette/palette";
import { fdTone, fdVariant, fdGradient } from "../../palette/semanticClasses";

// ——————————————————————————————————————————————————————————
// TYPES
// ——————————————————————————————————————————————————————————
type DefaultSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
export type FDRadius = "none" | DefaultSize | "full";
export type FDSize = "small" | "medium" | "large" | DefaultSize;

/**
 * Props comuni (indipendenti dal fatto che sia motion o native button).
 * Nota: NON estendiamo attributi DOM qui, per evitare collisioni con Framer Motion.
 */
type CommonProps = {
    children?: React.ReactNode;

    variant?: FDVariant;
    size?: FDSize;
    textSize?: DefaultSize; // textSize non può essere "none" e "full"
    color?: FDColor;
    radius?: FDRadius;
    shadow?: DefaultSize | "none";
    border?: boolean;

    loading?: boolean;
    errors?: boolean;
    icon?: React.ReactNode;
    rightIcon?: React.ReactNode;

    fullWidth?: boolean;

    /** Tooltip (es. react-tooltip) */
    dataTooltipId?: string;
    dataTooltipContent?: string;

    /** Gradient override (tailwind class string) */
    gradientFrom?: string;
    gradientTo?: string;

    /** Tour attribute */
    dataTour?: string;

    /** Usa motion.button (default true) */
    asMotion?: boolean;

    /** ClassName aggiuntivo */
    className?: string;
};

type NativeButtonProps = Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "color" | "className" | "children"
>;

type MotionButtonProps = Omit<
    HTMLMotionProps<"button">,
    "color" | "className" | "children"
>;

/**
 * Unione discriminata:
 * - asMotion = true (default): accetta MotionButtonProps
 * - asMotion = false: accetta NativeButtonProps
 */
export type FDButtonProps =
    | (CommonProps & { asMotion?: true } & MotionButtonProps)
    | (CommonProps & { asMotion: false } & NativeButtonProps);


// ——————————————————————————————————————————————————————————
// HELPERS
// ——————————————————————————————————————————————————————————
function clsx(...parts: Array<string | false | null | undefined>) {
    return parts.filter(Boolean).join(" ");
};

const radiusMap: Record<FDRadius, string> = {
    none: "rounded-none",
    xs: "rounded-xs",
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    full: "rounded-full",
};

const sizeMap: Record<FDSize, string> = {
    small: "px-3 py-1",
    medium: "px-6 py-2",
    large: "px-6 py-3",
    xs: "px-2 py-0.5",
    sm: "px-3 py-1",
    md: "px-4 py-1.5",
    lg: "px-5 py-2.5",
    xl: "px-6 py-3",
    "2xl": "px-8 py-4",
};

function getVariantClasses(variant: FDVariant, gradientFrom?: string, gradientTo?: string) {
    switch (variant) {
        case "contained":
        case "solid": return fdVariant("solid");
        case "soft": return fdVariant("soft");
        case "outline":
        case "outlined": return clsx("border", fdVariant("outline"));
        case "ghost":
        case "text": return fdVariant("ghost");
        case "textHover": return fdVariant("textHover");
        case "gradient": return fdGradient(gradientFrom, gradientTo);
        case "underline": return clsx("border-b-2", fdVariant("underline"));
    }
}

const motionVariants: Variants = {
    initial: { scale: 1, opacity: 1 },
    animate: { scale: 1, opacity: 1 },
    hover: { scale: 1 },
    tap: { scale: 0.98, transition: getFunctionalTransition("press") },
    exit: { scale: 1, opacity: 1 },
};


// ——————————————————————————————————————————————————————————
// COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * FDButton
 *
 * - `asMotion` true (default): usa framer-motion con hover/tap/animate.
 * - `asMotion` false: usa un normale <button>.
 *
 * Questo evita:
 * - Warning React "whileHover su DOM element"
 * - Collisioni TS: onAnimationStart DOM vs Framer Motion
 */
const FDButtonInner = forwardRef<HTMLButtonElement, FDButtonProps>(
    function FDButtonInner(props, ref) {
        const {
            children,
            variant = "solid",
            color = "light",
            size = "medium",
            textSize = "sm",
            radius = "md",
            border,
            shadow,
            loading = false,
            errors = false,
            icon,
            rightIcon,
            fullWidth = false,
            className,
            dataTooltipId,
            dataTooltipContent,
            gradientFrom,
            gradientTo,
            dataTour,
            asMotion = true,
            disabled,
            type,
            onClick,
            ...rest
        } = props;

        const reducedMotion = useReducedMotion();
        const isDisabled = Boolean(disabled || loading);

        // A consumer-provided height is an explicit geometry contract.
        const customHeight = /(?:^|\s)(?:[^\s]*:)?!?(?:h|min-h|max-h|size)-\S+/.test(className ?? "") ||
            rest.style?.height !== undefined || rest.style?.minHeight !== undefined || rest.style?.maxHeight !== undefined;
        const baseClass = clsx(
            "nex-fd-button nex-fd-evo-action inline-flex items-center justify-center gap-2",
            fdTone(color),
            "select-none",
            props.radius === undefined ? "nex-fd-evo-control-radius" : radiusMap[radius],
            props.size === undefined && !customHeight ? "nex-fd-evo-action-size" : sizeMap[size],
            props.textSize === undefined ? "nex-fd-evo-body" : `text-${textSize}`,
            shadow && `shadow-${shadow}`,
            border && "border nex-fd-bordered",
            getVariantClasses(variant, gradientFrom, gradientTo),
            fullWidth && "w-full",
            isDisabled && "cursor-not-allowed",
            errors && "nex-fd-error rounded-sm animate-shake",
            !isDisabled && "cursor-pointer",
            className
        );

        const commonDomProps = {
            ref,
            className: baseClass,
            disabled: isDisabled,
            "aria-busy": loading || undefined,
            onClick,
            type: (type ?? "button") as "button" | "submit" | "reset",
            "data-tooltip-id": dataTooltipId,
            "data-tooltip-content": dataTooltipContent,
            "data-tour": dataTour,
        } as const;

        const content = (
            <>
                {/* Loading overlay minimale */}
                {loading ? (
                    <span className="mr-2 nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                ) : null}
                {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
                {children ? <span className="inline-flex">{children}</span> : null}
                {rightIcon ? (
                    <span className="inline-flex shrink-0">{rightIcon}</span>
                ) : null}
            </>
        );

        if (!asMotion) {
            const nativeRest = rest as NativeButtonProps;
            return (
                <button {...commonDomProps} {...nativeRest}>
                    {content}
                </button>
            );
        };

        const motionRest = rest as MotionButtonProps;
        return (
            <motion.button
                {...commonDomProps}
                variants={motionVariants}
                initial={false}
                animate="animate"
                exit="exit"
                whileHover={!isDisabled && !reducedMotion ? "hover" : undefined}
                whileTap={!isDisabled && !reducedMotion ? "tap" : undefined}
                {...motionRest}
            >
                {content}
            </motion.button>
        );
    }
);

export const FDButton = memo(FDButtonInner);
export default FDButton;
