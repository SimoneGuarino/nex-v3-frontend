import React from "react";
import { cn } from "../../helpers/panelUtils";

const baseClassName =
    "rounded-2xl border nex-op-section";

const baseClassNameDarkMode =
    "rounded-2xl border nex-op-section nex-op-pinned-dark";

type SectionContainerProps = {
    children: React.ReactNode;
    clickable?: boolean;
    onActivate?: () => void;
    className?: string;
    clickableClassName?: string;
    pinnedDarkMode?: boolean;
    dataTour?: string;
};

export const SectionContainer: React.FC<SectionContainerProps> = ({
    children,
    clickable = false,
    onActivate,
    className,
    dataTour,
    pinnedDarkMode = false,
    clickableClassName = "cursor-pointer nex-op-hover transition",
}) => {
    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!clickable || event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onActivate?.();
    };

    return (
        <div
            data-tour={dataTour}
            className={cn(pinnedDarkMode ? baseClassNameDarkMode : baseClassName, clickable ? `nex-op-focus ${clickableClassName}` : "", className)}
            onClick={() => clickable && onActivate?.()}
            role={clickable ? "button" : undefined}
            tabIndex={clickable ? 0 : undefined}
            onKeyDown={handleKeyDown}
        >
            {children}
        </div>
    );
};

