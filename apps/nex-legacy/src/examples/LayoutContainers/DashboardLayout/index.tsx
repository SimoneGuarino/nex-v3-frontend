import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { useMaterialUIController, setLayout } from "context/index";
import { FDBox } from "@nex/fd-ui";
import "../../Sidenav/adaptiveNavigation.css";

export interface DashboardLayoutProps {
    children: React.ReactNode;
    overflowY?: boolean;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, overflowY }) => {
    const [controller, dispatch] = useMaterialUIController() as any;
    const { miniSidenav } = controller ?? {};
    const { pathname } = useLocation();

    useEffect(() => {
        setLayout(dispatch, "dashboard");
    }, [pathname, dispatch]);

    const offsetClass = `nex-adaptive-content nex-adaptive-offset${miniSidenav ? " is-compact" : ""}`;

    return (
        <FDBox
            className={`p-3 relative h-full flex flex-col ${offsetClass} ${overflowY === undefined ? "" : overflowY ? "overflow-y-auto" : "overflow-y-hidden"}`}
            variant="ghost"
            color="light"
            asMotion={true}
        >
            {children}
        </FDBox>
    );
};

export default DashboardLayout;