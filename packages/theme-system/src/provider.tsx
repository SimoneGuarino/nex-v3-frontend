import React, { createContext, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { createTheme, ThemeProvider as MuiThemeProvider, type ThemeOptions } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import { fdPresentationStyles } from "./fdPresentation";
import { fdEvolutionStyles } from "./fdEvolutionPresentation";
import { fluidNotificationStyles } from "./fluidNotificationPresentation";
import { workspacePresentationStyles } from "./workspacePresentation";
import { operationalSharedStyles } from "./operationalSharedPresentation";
import { getFdMenuScopedStyles, getOperationalScopedStyles } from "./fdMenuScopedStyles";
import { getNexMuiPalette } from "./muiPalette";
import { getLegacyMuiPresentation } from "./legacyMuiPresentation";
import {
    type ThemeMode,
    type ThemePreferences,
} from "./tokens";
import { getDocumentThemeStore, getServerThemeSnapshot } from "./themeStore";

type ThemeContextValue = {
    preferences: ThemePreferences;
    setMode: (mode: ThemeMode) => void;
    toggleMode: (preference?: ThemeMode) => void;
    setAccent: (accent: ThemePreferences["accent"]) => void;
};

const NexThemeContext = createContext<ThemeContextValue | undefined>(undefined);

type NexThemeProviderProps = {
    children: React.ReactNode;
    /** Temporary geometry/override compatibility, never a separate palette. */
    presentation?: "default" | "legacy-operational";
};

export function NexThemeProvider({ children, presentation = "default" }: NexThemeProviderProps) {
    const store = getDocumentThemeStore();
    const preferences = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerThemeSnapshot);

    useLayoutEffect(() => {
        store.activate();
    }, [store]);

    const muiTheme = useMemo(
        () => {
            const compatibility: ThemeOptions = presentation === "legacy-operational" ? getLegacyMuiPresentation(preferences) : {};
            return createTheme({
                ...compatibility,
                palette: getNexMuiPalette(preferences),
                shape: { borderRadius: 16 },
                typography: { ...compatibility.typography, fontFamily: "Inter, system-ui, sans-serif" },
            });
        },
        [preferences, presentation],
    );

    const menuScopedStyles = useMemo(() => getFdMenuScopedStyles(preferences), [preferences]);
    const operationalScopedStyles = useMemo(() => getOperationalScopedStyles(preferences), [preferences]);

    const value = useMemo<ThemeContextValue>(
        () => ({
            preferences,
            setMode: (mode) => store.update(() => ({ mode })),
            toggleMode: (preference?: ThemeMode) =>
                store.update((prev) => ({
                    mode: preference ?? (prev.mode === "dark" ? "light" : "dark"),
                })),
            setAccent: (accent) => store.update(() => ({ accent })),
        }),
        [preferences, store],
    );

    return (
        <NexThemeContext.Provider value={value}>
            <MuiThemeProvider theme={muiTheme}>
                <CssBaseline />
                <GlobalStyles styles={fdPresentationStyles} />
                <GlobalStyles styles={fdEvolutionStyles} />
                <GlobalStyles styles={workspacePresentationStyles} />
                <GlobalStyles styles={menuScopedStyles} />
                <GlobalStyles styles={operationalSharedStyles} />
                <GlobalStyles styles={operationalScopedStyles} />
                <GlobalStyles styles={fluidNotificationStyles} />
                {children}
            </MuiThemeProvider>
        </NexThemeContext.Provider>
    );
}

export function useNexTheme() {
    const ctx = useContext(NexThemeContext);
    if (!ctx) throw new Error("useNexTheme must be used within NexThemeProvider");
    return ctx;
}
