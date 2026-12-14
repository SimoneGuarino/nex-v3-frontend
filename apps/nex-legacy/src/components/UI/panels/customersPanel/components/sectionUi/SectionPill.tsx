import React from "react";
import { cn } from "../../helpers/panelUtils";

export type SectionPillTone = "neutral" | "ok" | "warn" | "info";

const toneClassName: Record<SectionPillTone, string> = {
    ok: "nex-op-pill-ok",
    warn: "nex-op-pill-warn",
    info: "nex-op-pill-info",
    neutral:
        "nex-op-pill-neutral",
};

type SectionPillProps = {
    tone?: SectionPillTone;
    className?: string;
    children: React.ReactNode;
};

export const SectionPill: React.FC<SectionPillProps> = ({ tone = "neutral", className, children }) => (
    <span
        className={cn(
            "inline-flex items-center rounded-full border px-2.5 py-[3px] text-[10px] font-medium",
            toneClassName[tone],
            className
        )}
    >
        {children}
    </span>
);

