import { getSemanticThemeTokens, type ThemePreferences } from "./tokens";
import { getNexMuiPalette } from "./muiPalette";

/** @deprecated Transitional projection for Legacy MainTheme consumers only.
 * No palette literals: new components must use semantic tokens directly.
 * Numeric greys retain light-to-dark polarity until their consumers migrate.
 */
export function getLegacyConsumerPalette(preferences: ThemePreferences) {
    const t = getSemanticThemeTokens(preferences);
    const light = getSemanticThemeTokens({ ...preferences, mode: "light" });
    const dark = getSemanticThemeTokens({ ...preferences, mode: "dark" });
    const mui = getNexMuiPalette(preferences);
    const pair = (main: string, light: string, dark: string, contrastText: string) =>
        ({ main, light, dark, focus: dark, contrastText });
    const transparent = "transparent";
    return {
        ...mui,
        primary: pair(t["--nex-color-accent"], t["--nex-color-accent-soft"], t["--nex-color-accent-hover"], t["--nex-color-accent-contrast"]),
        secondary: pair(t["--nex-color-brand-evolution"], t["--nex-color-hover"], t["--nex-color-evolution-ink"], t["--nex-color-evolution-contrast"]),
        info: pair(t["--nex-color-info"], t["--nex-color-info-soft"], t["--nex-color-info"], t["--nex-color-info-contrast"]),
        success: pair(t["--nex-color-success"], t["--nex-color-success-soft"], t["--nex-color-success"], t["--nex-color-success-contrast"]),
        warning: pair(t["--nex-color-warning"], t["--nex-color-warning-soft"], t["--nex-color-warning"], t["--nex-color-warning-contrast"]),
        error: pair(t["--nex-color-danger"], t["--nex-color-danger"], t["--nex-color-danger"], t["--nex-color-danger-contrast"]),
        background: { ...mui.background, card: t["--nex-color-surface"], sidenav: t["--nex-color-surface"] },
        text: { ...mui.text, main: t["--nex-color-text-primary"], focus: t["--nex-color-text-primary"] },
        grey: {
            100: light["--nex-color-bg-app"], 200: light["--nex-color-surface-subtle"],
            300: light["--nex-color-pressed"], 400: light["--nex-color-border"],
            500: dark["--nex-color-text-muted"], 600: light["--nex-color-text-muted"],
            700: light["--nex-color-text-secondary"], 800: dark["--nex-color-surface-elevated"],
            900: dark["--nex-color-bg-app"],
        },
        white: { main: light["--nex-color-surface"], focus: light["--nex-color-surface"] },
        black: { main: dark["--nex-color-bg-app"], light: dark["--nex-color-bg-app"], focus: dark["--nex-color-bg-app"] },
        common: { white: light["--nex-color-surface"], black: dark["--nex-color-bg-app"] },
        dark: { main: preferences.mode === "dark" ? t["--nex-color-surface"] : t["--nex-color-text-primary"], light: dark["--nex-color-bg-app"] },
        transparent: { main: transparent },
        trasparent: transparent, // Historical misspelling in Contribuzione.
        coloredSkeleton: { background: t["--nex-color-disabled-bg"] },
    };
}
