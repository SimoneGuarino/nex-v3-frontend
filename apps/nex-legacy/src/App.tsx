import { useContext, useState, useMemo, useRef } from "react";

import { UserContext } from "./context/UserContext";
import { useMaterialUIController } from "context";
import { useGSettingsContext } from "./context/GSettingsContext";
import { useGeneralDataContext } from "context/GeneralDataContext";
import AppShell from "./shell/AppShell";
import AppRuntimeEffects from "./runtime/AppRuntimeEffects";
import useAppBootstrap from "bootstrap/useAppBootstrap";
import useExternalScriptBootstrap from "bootstrap/useExternalScriptBootstrap";
import ShellRouteHost from "shell/ShellRouteHost";
import LegacyRealtimeAdapter from "./runtime/LegacyRealtimeAdapter";
import { useLegacyNavigationRoutes } from "runtime/navigation/useLegacyNavigationRoutes";
import legacyRouteRegistry from "runtime/navigation/legacyRouteRegistry";
import LegacyCommandSource from "runtime/navigation/LegacyCommandSource";

export default function App() {
    const [userContext, setUserContext] = useContext<any>(UserContext);

    const { GSettingsMode, setGSettingsMode, canAccess } = useGSettingsContext();
    const { setUsersOnline, upsertIncomingMessageFromSocket, setOverviewMessage,
        ViewdMessages, setPrivateMessagesData, setMessagesData, setChatLoad, CloseBlock } = useGeneralDataContext();

    const [controller] = useMaterialUIController();
    const {
        layout,
        sidenavColor,
        transparentSidenav,
    } = controller;

    const abortController = useRef(null);
    const [messageSound] = useState(null);

    useAppBootstrap({ setUserContext });
    useExternalScriptBootstrap();

    const navigationRuntime = useLegacyNavigationRoutes({
        registry: legacyRouteRegistry,
        userDetails: userContext?.details,
        tenant: "Focelda",
        appId: "legacy",
    });

    const effectiveRoutes = navigationRuntime.routes;
    const navigationRuntimeManaged = true;

    const shellContent = useMemo(() => {
        if (!userContext?.details) return null;

        return (
            <ShellRouteHost
                routes={effectiveRoutes}
                userDetails={userContext.details}
                navigationLoading={navigationRuntime.loading}
                navigationError={navigationRuntime.error}
            />
        );
    }, [userContext, effectiveRoutes, navigationRuntime.loading, navigationRuntime.error]);

    return (
        <AppRuntimeEffects
            userContext={userContext}
        >
            <LegacyRealtimeAdapter
                userContext={userContext}
                setUserContext={setUserContext}
                abortController={abortController}
                setGSettingsMode={setGSettingsMode}
                setUsersOnline={setUsersOnline}
                upsertIncomingMessageFromSocket={upsertIncomingMessageFromSocket}
                ViewdMessages={ViewdMessages}
                CloseBlock={CloseBlock}
                setMessagesData={setMessagesData}
                setPrivateMessagesData={setPrivateMessagesData}
                setOverviewMessage={setOverviewMessage}
                setChatLoad={setChatLoad}
                audio={messageSound}
            />
            <AppShell
                maintenanceMode={GSettingsMode.Manutenzione}
                canAccess={canAccess}
                userContext={userContext}
                layout={layout}
                sidenavColor={sidenavColor}
                transparentSidenav={transparentSidenav}
                routes={effectiveRoutes}
                navigationRuntimeManaged={navigationRuntimeManaged}
                navigationLoading={navigationRuntime.loading}
                navigationError={navigationRuntime.error}
            >
                <LegacyCommandSource
                    token={userContext?.token}
                    details={userContext?.details}
                    routes={effectiveRoutes}
                    ready={navigationRuntimeManaged && !navigationRuntime.loading && !navigationRuntime.error && !navigationRuntime.failedClosed}
                />
                {shellContent}
            </AppShell>
        </AppRuntimeEffects>
    );
};
