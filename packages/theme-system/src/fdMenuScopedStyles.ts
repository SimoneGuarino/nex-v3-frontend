import { getSemanticThemeTokens, type ThemePreferences } from "./tokens";

/** Temporary, local compatibility for dark-authored custom menu contents.
 * Does not write preferences, document attributes or global CSS variables.
 * Detached submenus must opt in separately; delete after consumer migration.
 */
export function getFdMenuScopedStyles(preferences: ThemePreferences) {
    const light = getSemanticThemeTokens({ ...preferences, mode: "light" });
    const dark = getSemanticThemeTokens({ ...preferences, mode: "dark" });
    return {
        ".nex-fd-menu-legacy-dark": { ...dark, colorScheme: "dark" },
        ".nex-fd-menu-mode-swatch-light": { backgroundColor: light["--nex-color-bg-app"] },
        ".nex-fd-menu-mode-swatch-dark": { backgroundColor: dark["--nex-color-bg-app"] },
    };
}

/** Explicit local appearance for compatibility controls; never writes document preferences. */
export function getOperationalScopedStyles(preferences: ThemePreferences) {
    return {
        ".nex-op-pinned-dark": { ...getSemanticThemeTokens({ ...preferences, mode: "dark" }), colorScheme: "dark" },
        ".nex-op-pinned-light": { ...getSemanticThemeTokens({ ...preferences, mode: "light" }), colorScheme: "light" },
    };
}
