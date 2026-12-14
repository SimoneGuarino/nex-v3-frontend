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
    initial: { scale: 0.96, opacity: 0 },
    animate: {
        scale: 1,
        opacity: 1,
        transition: { type: "spring", stiffness: 320, damping: 24 },
    },
    hover: {
        scale: 1.08,
        transition: { type: "spring", stiffness: 420, damping: 22 },
    },
    tap: {
        scale: 0.94,
        transition: { type: "spring", stiffness: 520, damping: 30 },
    },
    exit: {
        scale: 0.96,
        opacity: 0,
        transition: { duration: 0.15 },
    },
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
            initial = true,
            rounded = "full",
            dataTour,
            asMotion = true,
            badge,
            ...rest
        } = props;

        const isDisabled = disabled || loading;

        const baseClass = clsx(
            "fd-icon-button nex-fd-button inline-flex items-center justify-center",
            "transition-colors duration-150",
            sizeClasses[size],
            roundedClasses[rounded],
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
            "aria-label": ariaLabel,
            "data-tour": dataTour,
            "data-tooltip-id": dataTooltipId,
            "data-tooltip-content": dataTooltipContent,
            className: baseClass,
            style,
        } as const;

        const content = loading ? (
            <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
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
                </button>
            );
        }

        const motionRest = rest as MotionButtonProps;

        return (
            <motion.button
                {...commonDomProps}
                variants={motionVariants}
                initial={initial ? "initial" : false}
                animate="animate"
                exit="exit"
                whileHover={!isDisabled ? "hover" : undefined}
                whileTap={!isDisabled ? "tap" : undefined}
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
