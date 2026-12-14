export type ThemeMode = "light" | "dark";
export type ThemeAccent = "core" | "blue" | "violet" | "emerald";

export type ThemePreferences = {
    mode: ThemeMode;
    accent: ThemeAccent;
};

export const THEME_STORAGE_KEY = "nex.theme.preferences";
// Only missing/invalid preferences use this default. Stored accents are retained.
export const defaultThemePreferences: ThemePreferences = { mode: "light", accent: "core" };

export function isThemeAccent(value: unknown): value is ThemeAccent {
    return value === "core" || value === "blue" || value === "violet" || value === "emerald";
}

// Edit the semantic surfaces and brand here, not in application themes.
const light = {
    "--nex-color-bg-app": "#F4F4F9",
    "--nex-color-surface": "#FFFFFF",
    "--nex-color-surface-elevated": "#FFFFFF",
    "--nex-color-surface-overlay": "#FFFFFF",
    "--nex-color-surface-subtle": "#EDECF4",
    "--nex-color-border": "#DEDBE8",
    "--nex-color-border-strong": "#817B91",
    "--nex-color-text-primary": "#252332",
    "--nex-color-text-secondary": "#514D61",
    "--nex-color-text-muted": "#696579",
    "--nex-color-brand-core": "#18B8AE",
    "--nex-color-brand-evolution": "#7963BC",
    "--nex-color-evolution-ink": "#7059B1",
    "--nex-color-evolution-contrast": "#FFFFFF",
    "--nex-color-hover": "#E9E7F0",
    "--nex-color-pressed": "#E2DFEB",
    "--nex-color-disabled-bg": "#E8E6EF",
    "--nex-color-disabled-text": "#858093",
    "--nex-color-success": "#176C4D",
    "--nex-color-success-soft": "#E3F4EA",
    "--nex-color-success-contrast": "#FFFFFF",
    "--nex-color-warning": "#815600",
    "--nex-color-warning-soft": "#FBF0D8",
    "--nex-color-warning-contrast": "#FFFFFF",
    "--nex-color-danger": "#9B3447",
    "--nex-color-danger-soft": "#FAE6E9",
    "--nex-color-danger-contrast": "#FFFFFF",
    "--nex-color-info": "#315DA0",
    "--nex-color-info-soft": "#E6EFFD",
    "--nex-color-info-contrast": "#FFFFFF",
    "--nex-color-rating-d": "#A14920",
    "--nex-color-rating-d-soft": "#FBE9DD",
    "--nex-color-rating-b": "#427A35",
    "--nex-color-rating-b-soft": "#EAF3E1",
    "--nex-color-chart-economic": "#967000",
    "--nex-overlay-backdrop": "rgba(37,35,50,.22)",
    "--nex-panel-shadow": "0 16px 48px rgba(37,35,50,.14)",
    "--nex-panel-shadow-drawer": "-12px 0 32px rgba(37,35,50,.14)",
    "--nex-gradient-signature": "linear-gradient(120deg, #A49AEE, #F5A9D8, #91DBE7)",
};
type SurfaceTokens = Record<keyof typeof light, string>;
const dark: SurfaceTokens = {
    "--nex-color-bg-app": "#14131C",
    "--nex-color-surface": "#1D1B27",
    "--nex-color-surface-elevated": "#252330",
    "--nex-color-surface-overlay": "#292635",
    "--nex-color-surface-subtle": "#211F2B",
    "--nex-color-border": "#353241",
    "--nex-color-border-strong": "#817B91",
    "--nex-color-text-primary": "#EFEDF6",
    "--nex-color-text-secondary": "#C6C1D2",
    "--nex-color-text-muted": "#A6A1B4",
    "--nex-color-brand-core": "#57D6CD",
    "--nex-color-brand-evolution": "#BAABFA",
    "--nex-color-evolution-ink": "#BAABFA",
    "--nex-color-evolution-contrast": "#14131C",
    "--nex-color-hover": "#2B2936",
    "--nex-color-pressed": "#343141",
    "--nex-color-disabled-bg": "#302D3A",
    "--nex-color-disabled-text": "#8D879B",
    "--nex-color-success": "#78D9AC",
    "--nex-color-success-soft": "#20382D",
    "--nex-color-success-contrast": "#14131C",
    "--nex-color-warning": "#F1CB77",
    "--nex-color-warning-soft": "#3C3020",
    "--nex-color-warning-contrast": "#14131C",
    "--nex-color-danger": "#FFA4B1",
    "--nex-color-danger-soft": "#422732",
    "--nex-color-danger-contrast": "#14131C",
    "--nex-color-info": "#A7C9FF",
    "--nex-color-info-soft": "#26354B",
    "--nex-color-info-contrast": "#14131C",
    "--nex-color-rating-d": "#F5B181",
    "--nex-color-rating-d-soft": "#472D24",
    "--nex-color-rating-b": "#A7D77F",
    "--nex-color-rating-b-soft": "#293D25",
    "--nex-color-chart-economic": "#FFE08A",
    "--nex-overlay-backdrop": "rgba(0,0,0,.50)",
    "--nex-panel-shadow": "0 16px 48px rgba(0,0,0,.40)",
    "--nex-panel-shadow-drawer": "-12px 0 32px rgba(0,0,0,.40)",
    "--nex-gradient-signature": "linear-gradient(120deg, #7566BC, #B366A8, #4A9EB0)",
};

type Accent = { solid: string; soft: string; ink: string; contrast: string; hover: string; pressed: string };
const accents: Record<ThemeMode, Record<ThemeAccent, Accent>> = {
    light: {
        core: { solid: "#087C75", soft: "#DDF4F1", ink: "#086B65", contrast: "#FFFFFF", hover: "#076C66", pressed: "#065D58" },
        blue: { solid: "#2454C4", soft: "#E5EDFF", ink: "#234BA5", contrast: "#FFFFFF", hover: "#1D46A8", pressed: "#173986" },
        violet: { solid: "#7041BC", soft: "#EEE5FA", ink: "#6335A6", contrast: "#FFFFFF", hover: "#6135A6", pressed: "#512A8D" },
        emerald: { solid: "#08754F", soft: "#E0F3E9", ink: "#076544", contrast: "#FFFFFF", hover: "#076444", pressed: "#06543A" },
    },
    dark: {
        core: { solid: "#57D6CD", soft: "#213E3E", ink: "#57D6CD", contrast: "#14131C", hover: "#79E1D8", pressed: "#43C4BC" },
        blue: { solid: "#A1BEFF", soft: "#283653", ink: "#A1BEFF", contrast: "#14131C", hover: "#BACFFF", pressed: "#89ABF2" },
        violet: { solid: "#C8B2FA", soft: "#392D4D", ink: "#C8B2FA", contrast: "#14131C", hover: "#DBC9FF", pressed: "#B69CEB" },
        emerald: { solid: "#78D9AC", soft: "#20382D", ink: "#78D9AC", contrast: "#14131C", hover: "#97E6BE", pressed: "#60C89A" },
    },
};

type AccentTokens = Record<
    "--nex-color-accent" | "--nex-color-accent-soft" | "--nex-color-accent-contrast" |
    "--nex-color-accent-ink" | "--nex-color-accent-hover" | "--nex-color-accent-pressed" |
    "--nex-color-focus-ring" | "--nex-color-core-action" | "--nex-color-core-soft" |
    "--nex-color-core-ink" | "--nex-color-core-contrast" | "--nex-color-core-hover" |
    "--nex-color-core-pressed", string
>;
export type SemanticThemeTokens = SurfaceTokens & AccentTokens;

/** Shared semantic values for CSS, MUI and component adapters. */
export function getSemanticThemeTokens(preferences: ThemePreferences): SemanticThemeTokens {
    const mode = preferences.mode === "dark" ? "dark" : "light";
    const accent = accents[mode][isThemeAccent(preferences.accent) ? preferences.accent : defaultThemePreferences.accent];
    return {
        ...(mode === "dark" ? dark : light),
        "--nex-color-accent": accent.solid,
        "--nex-color-accent-soft": accent.soft,
        "--nex-color-accent-contrast": accent.contrast,
        "--nex-color-accent-ink": accent.ink,
        "--nex-color-accent-hover": accent.hover,
        "--nex-color-accent-pressed": accent.pressed,
        "--nex-color-focus-ring": accent.solid,
        "--nex-color-core-action": accents[mode].core.solid,
        "--nex-color-core-soft": accents[mode].core.soft,
        "--nex-color-core-ink": accents[mode].core.ink,
        "--nex-color-core-contrast": accents[mode].core.contrast,
        "--nex-color-core-hover": accents[mode].core.hover,
        "--nex-color-core-pressed": accents[mode].core.pressed,
    };
}
