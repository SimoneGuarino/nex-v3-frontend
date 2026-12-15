import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from "@nex/theme-system";
import React, { forwardRef, memo } from "react";
import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import { fdTone, fdVariant } from "../../palette/semanticClasses";

type FDIconButtonVariant =
    | "primary"
    | "secondary"
    | "danger"
    | "success"
    | "text"
    | "general"
    | "dark"
    | "outline";

type FDIconButtonSize = "small" | "medium" | "large";
type FDIconButtonRounded = "xs" | "sm" | "md" | "lg" | "full";

type CommonProps = {
    icon: React.ReactNode;
    badge?: {
        count: React.ReactNode;
        max?: number;
        color?: "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning";
        showZero?: boolean;
    }

    variant?: FDIconButtonVariant;
    size?: FDIconButtonSize;
    rounded?: FDIconButtonRounded;

    loading?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    className?: string;
    style?: React.CSSProperties;
    type?: "button" | "submit" | "reset";

    dataTooltipId?: string;
    dataTooltipContent?: string;
    dataTour?: string;

    /**
     * Usa motion.button.
     * Default: true
     */
    asMotion?: boolean;

    /**
     * Permette di disattivare l'animazione iniziale
     * anche quando asMotion = true.
     */
    initial?: boolean;
};

type NativeButtonProps = Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    | "children"
    | "className"
    | "style"
    | "type"
    | "disabled"
    | "aria-label"
    | "onClick"
>;

type MotionButtonProps = Omit<
    HTMLMotionProps<"button">,
    | "children"
    | "className"
    | "style"
    | "type"
    | "disabled"
    | "aria-label"
    | "onClick"
>;

export type FDIconButtonProps =
    | (CommonProps & {
        asMotion?: true;
        onClick?: React.MouseEventHandler<HTMLButtonElement>;
    } & MotionButtonProps)
    | (CommonProps & {
        asMotion: false;
        onClick?: React.MouseEventHandler<HTMLButtonElement>;
    } & NativeButtonProps);

function clsx(...parts: Array<string | false | null | undefined>) {
    return parts.filter(Boolean).join(" ");
}

const variantClasses: Record<FDIconButtonVariant, string> = {
    general: `${fdTone("neutral")} ${fdVariant("solid")}`,
    primary: `${fdTone("primary")} ${fdVariant("solid")}`,
    secondary: `${fdTone("neutral")} ${fdVariant("solid")}`,
    danger: `${fdTone("error")} ${fdVariant("solid")}`,
    success: `${fdTone("success")} ${fdVariant("solid")}`,
    text: `${fdTone("neutral")} ${fdVariant("textHover")}`,
    dark: `${fdTone("dark")} ${fdVariant("solid")}`,
    outline: `border ${fdTone("neutral")} ${fdVariant("outline")}`,
};

const sizeClasses: Record<FDIconButtonSize, string> = {
    small: "p-1 text-sm",
    medium: "p-2 text-base",
    large: "p-4 text-lg",
};

const roundedClasses: Record<FDIconButtonRounded, string> = {
    xs: "rounded-xs",
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    full: "rounded-full",
};

const motionVariants: Variants = {
    initial: { scale: 1, opacity: .9 },
    animate: { scale: 1, opacity: 1, transition: getFunctionalTransition("press") },
    hover: { scale: 1 },
    tap: { scale: 0.98, transition: getFunctionalTransition("press") },
    exit: { scale: 1, opacity: 1 },
};

const FDIconButtonInner = forwardRef<HTMLButtonElement, FDIconButtonProps>(
    function FDIconButtonInner(props, ref) {
        const {
            icon,
            onClick,
            variant = "general",
            size = "medium",
            disabled = false,
            ariaLabel,
            className,
            loading = false,
            type = "button",
            dataTooltipId,
            dataTooltipContent = "",
            style,
            initial = false,
            rounded = "full",
            dataTour,
            asMotion = true,
            badge,
            ...rest
        } = props;

        const reducedMotion = useReducedMotion();
        const isDisabled = disabled || loading;

        const baseClass = clsx(
            "fd-icon-button nex-fd-button nex-fd-evo-action inline-flex items-center justify-center",
            props.size === undefined ? "nex-fd-evo-icon-size text-base" : sizeClasses[size],
            props.rounded === undefined ? "nex-fd-evo-control-radius" : roundedClasses[rounded],
            variantClasses[variant],
            isDisabled ? "cursor-not-allowed" : "cursor-pointer",
            className,
            badge ? "relative" : ""
        );

        const commonDomProps = {
            ref,
            type,
            onClick,
            disabled: isDisabled,
            "aria-busy": loading || undefined,
            "aria-label": ariaLabel,
            "data-tour": dataTour,
            "data-tooltip-id": dataTooltipId,
            "data-tooltip-content": dataTooltipContent,
            className: baseClass,
            style,
        } as const;

        const content = loading ? (
            <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full nex-fd-evo-spinner animate-spin" />
        ) : (
            icon
        );

        const badgeRander = ((badge && !loading) && (badge.showZero || badge.count)) ? (
            <span
                className={clsx(
                    "absolute -top-1 -right-1 px-1.5 text-xs font-bold rounded-full",
                    "nex-fd-badge",
                    fdVariant("solid"),
                    fdTone(!badge.color || badge.color === "default" || badge.color === "secondary" ? "neutral" : badge.color)
                )}
            >
                {badge.count && (badge.max || 999) && typeof badge.count === "number" && badge.count > (badge.max || 999)
                    ? `${(badge.max || 999)}+`
                    : badge.count}
            </span>
        ) : null;

        if (!asMotion) {
            const nativeRest = rest as NativeButtonProps;

            return (
                <button {...commonDomProps} {...nativeRest}>
                    {content}
                    {badgeRander}
                </button>
            );
        }

        const motionRest = rest as MotionButtonProps;

        return (
            <motion.button
                {...commonDomProps}
                variants={motionVariants}
                initial={!reducedMotion && initial ? "initial" : false}
                animate="animate"
                exit="exit"
                whileHover={!isDisabled && !reducedMotion ? "hover" : undefined}
                whileTap={!isDisabled && !reducedMotion ? "tap" : undefined}
                {...motionRest}
            >
                {content}
                {badgeRander}
            </motion.button>
        );
    }
);

export const FDIconButton = memo(FDIconButtonInner);
export default FDIconButton;
