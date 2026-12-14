import React from "react";
import { cn } from "../../helpers/panelUtils";

type SectionBlockProps = {
    title?: React.ReactNode;
    className?: string;
    titleClassName?: string;
    contentClassName?: string;
    children: React.ReactNode;
};

export const SectionBlock: React.FC<SectionBlockProps> = ({
    title,
    className,
    titleClassName,
    contentClassName,
    children,
}) => (
    <div
        className={cn(
            "rounded-xl border nex-op-section-block p-3",
            className
        )}
    >
        {title && (
            <p
                className={cn(
                    "text-[10px] font-semibold uppercase tracking-[0.08em] nex-op-muted",
                    titleClassName
                )}
            >
                {title}
            </p>
        )}
        <div className={cn(title ? "mt-2" : "", contentClassName)}>{children}</div>
    </div>
);

