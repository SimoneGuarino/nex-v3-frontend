import React, { MutableRefObject, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MICROFRONTENDS, resolveActiveMicrofrontend, type ShellChromeMode } from "../config/microfrontends";
import {
    getAnchorRectFromElement,
    toggleGlobalPanel,
} from "@nex/shared-platform";
import {
    useChatUnreadCount,
    useNotificationUnreadCount,
    useRealtimeConnection,
    useRealtimeMaintenanceMode,
    // useRealtimeSession,
} from "@nex/realtime-store";
import { FDIconButton } from "@nex/fd-ui";

import nexLogo from "../assets/login/logo_nex_transp.webp";
import nexLogoWhite from "../assets/login/logo_nex_transp_white.webp";

import { AiOutlineMessage } from "react-icons/ai";
import { IoNotificationsOutline } from "react-icons/io5";
import { UserInfo } from "../panels/components/userInfo";
import { useNexTheme } from "@nex/theme-system";

const MessageIcon = AiOutlineMessage as React.FC<{ size?: number }>;
const NotificationIcon = IoNotificationsOutline as React.FC<{ size?: number }>;


type Props = {
    children: React.ReactNode;
};

function NavItem({ to, label }: { to: string; label: string }) {
    const location = useLocation();
    const active = location.pathname === to || location.pathname.startsWith(`${to}/`);

    return (
        <Link
            to={to}
            className={active ? "nex-workspace-nav nex-workspace-nav-active" : "nex-workspace-nav"}
            style={{
                padding: "10px 12px",
                borderRadius: 10,
                textDecoration: "none",
                fontWeight: 600,
            }}
        >
            {label}
        </Link>
    );
}

function StatusPill({ online, label }: { online: boolean; label: string }) {
    return (
        <span
            className={online ? "nex-workspace-success" : "nex-workspace-neutral"}
            style={{
                padding: "6px 10px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
            }}
        >
            {label}: {online ? "online" : "offline"}
        </span>
    );
}

function HeaderAction({ label, count, icon, onClick }: { label: string; count?: number; icon: React.ReactNode; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
    return (
        <FDIconButton
            icon={icon}
            badge={{
                count,
                max: 99,
                color: "error",
            }}
            variant="text"
            dataTooltipId="btn-sidenav-icon-tooltip"
            dataTooltipContent="Notifiche"
            onClick={onClick} // prima usava handleOpenMenu
            className="h-fit"
        />
    );
}

function ShellHeader({ chromeMode }: { chromeMode: ShellChromeMode }) {
    const connection = useRealtimeConnection();
    const maintenanceMode = useRealtimeMaintenanceMode();
    const notificationUnreadCount = useNotificationUnreadCount();
    const chatUnreadCount = useChatUnreadCount();
    const { preferences } = useNexTheme();
    // const session = useRealtimeSession();
    const [userMenu, setUserMenu] = useState<boolean>(false);
    const userMenuRef = useRef<HTMLDivElement>(null) as MutableRefObject<HTMLDivElement | null>; // Riferimento per il menu contestuale dei messaggi fissati

    if (chromeMode === "hidden") return null;

    const darkMode = preferences.mode === "dark";

    return (<>
        <header className="sticky w-full top-0 py-2 z-1 flex justify-between items-center pl-4
            border-b overflow-hidden min-h-[4rem] 
            nex-workspace-surface nex-workspace-border"
        >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img src={darkMode ? nexLogoWhite : nexLogo} alt="Nex Logo" className={` w-full max-w-[100px] select-none`} />

                <StatusPill online={connection.user} label="User socket" />
                <StatusPill online={connection.chat} label="Chat socket" />
                <StatusPill online={connection.admin} label="Admin socket" />
                {maintenanceMode ? (
                    <span className="nex-workspace-warning" style={{ padding: "6px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                        Maintenance mode
                    </span>
                ) : null}
            </div>

            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <HeaderAction label="Chat" count={chatUnreadCount} icon={<MessageIcon size={22} />} onClick={() => toggleGlobalPanel("chat", { source: "shell-header" })} />
                <HeaderAction label="Notifiche" icon={<NotificationIcon size={22} />} count={notificationUnreadCount}
                    onClick={(event: React.MouseEvent<HTMLButtonElement>) => toggleGlobalPanel("notifications", {
                        source: "shell-header",
                        placement: "bottom-end",
                        anchorRect: getAnchorRectFromElement(event.currentTarget),
                        offset: 10,
                        modal: false,
                    }) /*() => toggleGlobalPanel("notifications", { source: "shell-header" })*/} />
                    <span className="h-8 mx-4 nex-workspace-divider block w-[1px] rounded-md" />
                <UserInfo menuRef={userMenuRef} open={() => setUserMenu(true)} status={userMenu} />
                {/*<HeaderAction label={`Utente${session?.details?.nome ? ` · ${session.details.nome}` : ""}`} onClick={() => toggleGlobalPanel("profile", { source: "shell-header" })} />*/}
            </div>
        </header>
    </>
    );
}

export default function ShellLayout({ children }: Props) {
    const location = useLocation();
    const activeMicrofrontend = resolveActiveMicrofrontend(location as any);
    const chromeMode = activeMicrofrontend?.chrome ?? "minimal";
    const showSidebar = chromeMode === "full";
    // const showHeader = chromeMode !== "hidden";

    if (chromeMode === "hidden") {
        return (
            <main className="nex-workspace-canvas" style={{ position: "relative", width: "100%", height: "100%" }}>
                {children}
            </main>
        );
    }

    return (
        <div style={{ width: "100%", height: "100%" }}>
            {showSidebar ? (
                <aside className="nex-workspace-surface nex-workspace-border border-r" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>NEX Shell</div>
                    {Object.values(MICROFRONTENDS).map((mfe) => (
                        <NavItem key={mfe.name} to={mfe.route} label={mfe.label} />
                    ))}
                </aside>
            ) : null}

            <ShellHeader chromeMode={chromeMode} />
            <main className="nex-workspace-canvas" style={{ minWidth: 0, minHeight: 0 }}>
                {children}
            </main>

        </div>
    );
}
