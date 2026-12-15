import { Tooltip } from "react-tooltip";
import Sidenav from "examples/Sidenav/Sidebar";
import ReqFidoStatus from "examples/ReqFidoStatus";
import DashboardNavbar from "examples/Navbars";
import AILayout from "layouts/AI";
import { ResetWelcomePassword } from "layouts/authentication/reset-password";
import { SearchDataProvider } from "../context/SearchDataContext";
import brandWhite from "assets/images/logo-fc.png";
export default function AppShell({
    maintenanceMode,
    canAccess,
    userContext,
    layout,
    sidenavColor,
    routes,
    navigationRuntimeManaged = true,
    navigationLoading = false,
    navigationError = null,
    children,
}: any) {
    if (maintenanceMode && !canAccess)
        return null; // Maintenance content remains disabled as before.
    if (!userContext || Object.keys(userContext).length === 0) return null;
    const mustResetPassword =
        userContext?.details &&
        (!("ultimoAccesso" in userContext.details.stato) ||
            !userContext.details.stato?.ultimoAccesso);
    if (mustResetPassword)
        return userContext.details ? <ResetWelcomePassword /> : null;
    return (
        <SearchDataProvider>
            {layout === "dashboard" && (
                <>
                    <Sidenav
                        color={sidenavColor}
                        brand={brandWhite}
                        brandName="Focelda Dashboard"
                        routes={routes}
                        runtimeManaged={navigationRuntimeManaged}
                        navigationLoading={navigationLoading}
                        navigationError={navigationError}
                    />
                    {window.location.href
                        .split("/")
                    [window.location.href.split("/").length - 1]?.toLowerCase() ===
                        "fido_cliente" && <ReqFidoStatus />}
                </>
            )}
            <DashboardNavbar
                hasSidebar={layout === "dashboard"}
                navigationRoutes={navigationRuntimeManaged && !navigationLoading && !navigationError ? routes : []}
            />
            <AILayout />
            {children}
            <Tooltip
                id="general-webapp-tooltip"
                place="bottom"
                style={{
                    maxWidth: "15vw",
                    minWidth: 150,
                    fontSize: "0.87rem",
                    textAlign: "center",
                }}
            />
        </SearchDataProvider>
    );
}
