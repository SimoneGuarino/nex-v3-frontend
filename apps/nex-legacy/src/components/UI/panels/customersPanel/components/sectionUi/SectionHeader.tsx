import React from "react";
import { cn } from "../../helpers/panelUtils";

type SectionHeaderProps = {
    title: React.ReactNode;
    description?: React.ReactNode;
    icon?: React.ReactNode;
    rightContent?: React.ReactNode;
    dotClassName?: string;
    showDot?: boolean;
    className?: string;
    pinnedDarkMode?: boolean;
};

export const SectionHeader: React.FC<SectionHeaderProps> = ({
    title,
    description,
    icon,
    rightContent,
    pinnedDarkMode = false,
    dotClassName = "nex-op-info-dot",
    showDot = true,
    className,
}) => (
    <div
        className={cn(
            pinnedDarkMode
                ? "px-4 py-3 border-b nex-op-border nex-op-pinned-dark flex items-start justify-between gap-3"
                : "px-4 py-3 border-b nex-op-border flex items-start justify-between gap-3",
            className
        )}
    >
        <div className="min-w-0">
            <div className="flex items-center gap-2">
                {showDot && <span className={cn("inline-flex h-2 w-2 rounded-full", dotClassName)} />}
                {icon && <div className="flex-shrink-0">{icon}</div>}
                <h3 className={cn("text-[13px] font-semibold truncate", "nex-op-text")}>{title}</h3>
            </div>

            {description && (
                <p className="mt-1 text-[11px] nex-op-muted line-clamp-2">
                    {description}
                </p>
            )}
        </div>

        {rightContent}
    </div>
);

