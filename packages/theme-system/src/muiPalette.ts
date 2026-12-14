import { getSemanticThemeTokens, type ThemePreferences } from "./tokens";

/** Concrete color values, never CSS var() strings: MUI computes derived colors. */
export function getNexMuiPalette(preferences: ThemePreferences) {
    const t = getSemanticThemeTokens(preferences);
    return {
        mode: preferences.mode,
        primary: { main: t["--nex-color-accent"], contrastText: t["--nex-color-accent-contrast"], dark: t["--nex-color-accent-hover"] },
        secondary: { main: t["--nex-color-brand-evolution"], contrastText: t["--nex-color-evolution-contrast"] },
        background: { default: t["--nex-color-bg-app"], paper: t["--nex-color-surface"] },
        text: { primary: t["--nex-color-text-primary"], secondary: t["--nex-color-text-secondary"], disabled: t["--nex-color-disabled-text"] },
        divider: t["--nex-color-border"],
        success: { main: t["--nex-color-success"], contrastText: t["--nex-color-success-contrast"] },
        warning: { main: t["--nex-color-warning"], contrastText: t["--nex-color-warning-contrast"] },
        error: { main: t["--nex-color-danger"], contrastText: t["--nex-color-danger-contrast"] },
        info: { main: t["--nex-color-info"], contrastText: t["--nex-color-info-contrast"] },
        action: {
            active: t["--nex-color-text-secondary"],
            hover: t["--nex-color-hover"],
            selected: t["--nex-color-accent-soft"],
            disabled: t["--nex-color-disabled-text"],
            disabledBackground: t["--nex-color-disabled-bg"],
            focus: t["--nex-color-accent-soft"],
        },
    };
}
