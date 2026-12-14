import type { FDColor } from "./palette";

const tones = new Set<FDColor>(["primary", "secondary", "info", "success", "warning", "error", "light", "dark", "purple", "lightPurple", "teal", "neutral", "transparent"]);
export const fdTone = (color: FDColor) => `nex-fd-tone-${tones.has(color) ? color : "neutral"}`;
export const fdVariant = (variant: string) => `nex-fd-variant-${variant}`;

/** Explicit old gradient overrides remain a consumer contract, not default colors. */
export function fdGradient(gradientFrom?: string, gradientTo?: string): string {
    if (!gradientFrom && !gradientTo) return fdVariant("gradient");
    return [fdVariant("custom-gradient"), "bg-gradient-to-br",
        gradientFrom ?? "from-[color:var(--nex-fd-fill)]",
        gradientTo ?? "to-[color:var(--nex-fd-pressed)]"].join(" ");
}

/** Shared presentation contract for text, date and select fields. */
export function fdFieldClasses(variant: string, color: FDColor | "auto") {
    const tone = fdTone(color === "auto" ? "light" : color);
    const variantClass = `nex-fd-field-${variant}`;
    const geometry = variant === "underline" ? "border-0 border-b" :
        variant === "filled" || variant === "outline" ? "border" : "border-0";
    return {
        base: `nex-fd-field ${variantClass} ${tone} ${geometry}`,
        floating: `nex-fd-field-floating ${variantClass} ${tone}`,
        label: "nex-fd-field-muted",
        error: "nex-fd-field-error",
    };
}
