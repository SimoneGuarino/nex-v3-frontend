import React from "react";
import { Tag } from "components/Tag/Tag";
import { resolveSbloccoStatus } from "./statusToColor";

interface SbloccoStatusTagProps {
    state?: number | null;
    processing?: boolean;
    fontSize?: string;
}

/** One presentation contract for list, chronology, customer and totals. */
export function SbloccoStatusTag({ state, processing = false, fontSize = "0.7rem" }: SbloccoStatusTagProps) {
    const { text, color, backgroundColor } = resolveSbloccoStatus(state, processing);
    return <Tag text={text} fontSize={fontSize} color={backgroundColor} textColor={color} />;
}
