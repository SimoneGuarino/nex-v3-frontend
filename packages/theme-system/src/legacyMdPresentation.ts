import { getSemanticThemeTokens, type SemanticThemeTokens } from "./tokens";

// Transitional MD component roles; no independent palette or React/MUI context.
const css = (key: keyof SemanticThemeTokens) => `var(${key})`;
const fixedLight = getSemanticThemeTokens({ mode: "light", accent: "core" });
const fixedDark = getSemanticThemeTokens({ mode: "dark", accent: "core" });
// Historical explicit MD grey names retain their fixed light-to-dark polarity.
// This is an input compatibility mapping, not a second application palette.
const greys = {
    100: fixedLight["--nex-color-bg-app"], 200: fixedLight["--nex-color-surface-subtle"],
    300: fixedLight["--nex-color-pressed"], 400: fixedLight["--nex-color-border"],
    500: fixedDark["--nex-color-text-muted"], 600: fixedLight["--nex-color-text-muted"],
    700: fixedLight["--nex-color-text-secondary"], 800: fixedDark["--nex-color-surface-elevated"],
    900: fixedDark["--nex-color-bg-app"],
} as const;
const text = css("--nex-color-text-primary");
const surface = css("--nex-color-surface");
const subtle = css("--nex-color-surface-subtle");
const hover = css("--nex-color-hover");
const pressed = css("--nex-color-pressed");
const border = css("--nex-color-border-strong");

const roles = {
    primary: { fill: css("--nex-color-accent"), ink: css("--nex-color-accent-ink"), on: css("--nex-color-accent-contrast"), hover: css("--nex-color-accent-hover"), pressed: css("--nex-color-accent-pressed") },
    secondary: { fill: css("--nex-color-brand-evolution"), ink: css("--nex-color-evolution-ink"), on: css("--nex-color-evolution-contrast"), hover: css("--nex-color-brand-evolution"), pressed: css("--nex-color-brand-evolution") },
    info: { fill: css("--nex-color-info"), ink: css("--nex-color-info"), on: css("--nex-color-info-contrast"), hover: css("--nex-color-info"), pressed: css("--nex-color-info") },
    success: { fill: css("--nex-color-success"), ink: css("--nex-color-success"), on: css("--nex-color-success-contrast"), hover: css("--nex-color-success"), pressed: css("--nex-color-success") },
    warning: { fill: css("--nex-color-warning"), ink: css("--nex-color-warning"), on: css("--nex-color-warning-contrast"), hover: css("--nex-color-warning"), pressed: css("--nex-color-warning") },
    error: { fill: css("--nex-color-danger"), ink: css("--nex-color-danger"), on: css("--nex-color-danger-contrast"), hover: css("--nex-color-danger"), pressed: css("--nex-color-danger") },
    light: { fill: subtle, ink: text, on: text, hover, pressed },
    dark: { fill: subtle, ink: text, on: text, hover, pressed },
    white: { fill: surface, ink: text, on: text, hover, pressed },
} as const;

export type LegacyMdRole = keyof typeof roles;
export function getLegacyMdAction(role: string) {
    return Object.prototype.hasOwnProperty.call(roles, role) ? roles[role as LegacyMdRole] : roles.dark;
}

/** Explicit old grey/black/white names remain compatible; arbitrary CSS values are forwarded. */
export function resolveLegacyMdColor(color: string | undefined, usage: "foreground" | "background"): string | undefined {
    if (color === undefined) return undefined;
    if (color === "text") return text;
    if (color === "transparent" || color === "inherit") return color;
    if (color === "black") return fixedDark["--nex-color-bg-app"];
    if (color === "white" && usage === "foreground") return fixedLight["--nex-color-surface"];
    if (color === "purple") return css(usage === "foreground" ? "--nex-color-evolution-ink" : "--nex-color-brand-evolution");
    if (color === "lightPurple") return usage === "foreground" ? css("--nex-color-evolution-ink") : css("--nex-color-surface-subtle");
    if (color.startsWith("grey-")) {
        const key = Number(color.slice(5)) as keyof typeof greys;
        if (Object.prototype.hasOwnProperty.call(greys, key)) return greys[key];
    }
    if (Object.prototype.hasOwnProperty.call(roles, color)) {
        const role = roles[color as LegacyMdRole];
        return usage === "foreground" ? role.ink : role.fill;
    }
    return color;
}

// Geometry retained from MD; these are not palette values.
export const legacyMdRadius = { xs: "0.1rem", sm: "0.125rem", md: "0.375rem", lg: "0.5rem", xl: "0.75rem", xxl: "1rem", section: "10rem" } as const;
export function resolveLegacyMdRadius(value: string | undefined) {
    return value && Object.prototype.hasOwnProperty.call(legacyMdRadius, value) ? legacyMdRadius[value as keyof typeof legacyMdRadius] : value;
}
const shadowColor = css("--nex-overlay-backdrop");
const elevations = {
    xs: `0 2px 6px -4px ${shadowColor}`,
    sm: `0 5px 10px -4px ${shadowColor}`,
    md: `0 4px 10px -3px ${shadowColor}`,
    lg: `0 10px 15px -5px ${shadowColor}`,
    xl: css("--nex-panel-shadow"),
    xxl: `0 20px 36px -6px ${shadowColor}`,
    inset: `inset 0 1px 2px ${shadowColor}`,
} as const;
export function resolveLegacyMdShadow(value?: string, colored?: string) {
    if (value && Object.prototype.hasOwnProperty.call(elevations, value)) return elevations[value as keyof typeof elevations];
    // Retain the old colored-shadow input without a competing colored palette.
    if (colored && (Object.prototype.hasOwnProperty.call(roles, colored) || colored === "purple" || colored === "lightPurple")) return elevations.md;
    return "none";
}
export const legacyMdState = {
    hover, pressed, border, text, surface,
    focus: css("--nex-color-focus-ring"),
    disabledBg: css("--nex-color-disabled-bg"),
    disabledText: css("--nex-color-disabled-text"),
    shadow: css("--nex-panel-shadow"),
} as const;
