import { useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAppStatus } from "single-spa";
import LightPassageSplash from "./LightPassageSplash";
import {
    notifyShellLoadingStart,
    resolveLoadingApp,
    subscribeShellLoading,
    type NexLoadingAppId,
    type ShellLoadingPayload,
} from "@nex/shared-platform";
import { useNexTheme } from "@nex/theme-system";
import { MICROFRONTENDS } from "../config/microfrontends";

type State = {
    visible: boolean;
    progress: number | null;
    label: string;
};

const MIN_VISIBLE_MS = 450;
const FAILSAFE_MS = 12000;

function labelForApp(app: NexLoadingAppId): string {
    if (app === "access-builder") return "Apertura Access Builder...";
    if (app === "survey") return "Apertura Survey Builder...";
    if (app === "shell") return "Autenticazione NEX...";
    return "Apertura NEX Legacy...";
}

function registeredName(app: NexLoadingAppId): string | undefined {
    if (app === "legacy") return MICROFRONTENDS.legacy.name;
    if (app === "access-builder") return MICROFRONTENDS.access.name;
    if (app === "survey") return MICROFRONTENDS.survey.name;
    return undefined;
}

export default function ShellSplashHost() {
    const { pathname } = useLocation();
    const app = resolveLoadingApp(pathname);
    const { preferences } = useNexTheme();
    const darkMode = preferences.mode === "dark";
    const [state, setState] = useState<State>(() => ({
        visible: true,
        progress: null,
        label: labelForApp(app),
    }));

    // Only the application boundary owns the global splash. A route, query or
    // hash change inside an already mounted MFE must not start another cycle.
    useLayoutEffect(() => {
        const visibleSince = Date.now();
        const label = labelForApp(app);
        let pending = true;
        let disposed = false;
        let readyTimer: number | undefined;
        let failsafeTimer: number | undefined;

        setState({ visible: true, progress: null, label });

        const isCurrentApp = () => resolveLoadingApp(window.location.pathname) === app;
        const matches = (payload: ShellLoadingPayload) =>
            !disposed && pending && isCurrentApp() && payload.app === app;

        const clearFailsafe = () => {
            if (failsafeTimer !== undefined) window.clearTimeout(failsafeTimer);
            failsafeTimer = undefined;
        };

        const hide = () => {
            if (disposed || !isCurrentApp()) return;
            setState((prev) => ({ ...prev, visible: false, progress: null }));
        };

        const finish = () => {
            if (disposed || !pending || !isCurrentApp()) return;
            pending = false;
            clearFailsafe();
            const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - visibleSince));
            readyTimer = window.setTimeout(hide, wait);
        };

        const unsubscribe = subscribeShellLoading({
            // Events may enrich the current transition, but may never reopen a
            // completed splash or start one for an internal panel navigation.
            onStart: (payload) => {
                if (!matches(payload)) return;
                setState((prev) => ({
                    ...prev,
                    progress: typeof payload.progress === "number" ? payload.progress : prev.progress,
                    label: payload.label || prev.label,
                }));
            },
            onProgress: (payload) => {
                if (!matches(payload)) return;
                setState((prev) => ({
                    ...prev,
                    progress: typeof payload.progress === "number" ? payload.progress : prev.progress,
                    label: payload.label || prev.label,
                }));
            },
            onReady: (payload) => {
                if (matches(payload)) finish();
            },
        });

        // The actual single-spa mount is a fallback if the MFE emitted its
        // ready signal before this host subscribed or does not emit one.
        const onRuntimeReady = () => {
            const name = registeredName(app);
            if (name && getAppStatus(name) === "MOUNTED") finish();
        };
        window.addEventListener("single-spa:routing-event", onRuntimeReady);

        failsafeTimer = window.setTimeout(() => {
            pending = false;
            hide();
        }, FAILSAFE_MS);

        notifyShellLoadingStart({
            app,
            reason: "route-change",
            label,
            source: "shell-route-change",
        });

        if (app === "shell") finish();
        else onRuntimeReady();

        return () => {
            disposed = true;
            pending = false;
            unsubscribe();
            window.removeEventListener("single-spa:routing-event", onRuntimeReady);
            clearFailsafe();
            if (readyTimer !== undefined) window.clearTimeout(readyTimer);
        };
    }, [app]);

    if (!state.visible) return null;

    return (
        <LightPassageSplash
            darkMode={darkMode}
            label={state.label}
            progress={state.progress}
        />
    );
}
