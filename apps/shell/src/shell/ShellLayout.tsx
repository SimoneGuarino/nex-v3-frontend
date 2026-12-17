import React, { MutableRefObject, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { MICROFRONTENDS, resolveActiveMicrofrontend, type ShellChromeMode } from "../config/microfrontends";
import {
    getAnchorRectFromElement,
    toggleGlobalPanel,
    requestCommandCenter,
    requestReturnToNex,
} from "@nex/shared-platform";
import {
    useChatUnreadCount,
    useNotificationUnreadCount,
    useRealtimeConnection,
    useRealtimeMaintenanceMode,
    // useRealtimeSession,
} from "@nex/realtime-store";
import { FDAppLauncher, FDIconButton } from "@nex/fd-ui";

import nexLogo from "../assets/login/logo_nex_transp.webp";
import nexLogoWhite from "../assets/login/logo_nex_transp_white.webp";

import { AiOutlineMessage, AiOutlineSearch } from "react-icons/ai";
import { IoNotificationsOutline } from "react-icons/io5";
import { UserInfo } from "../panels/components/userInfo";
import { useNexTheme } from "@nex/theme-system";
import "./adaptiveShell.css";

const MessageIcon = AiOutlineMessage as React.FC<{ size?: number }>;
const CommandSearchIcon = AiOutlineSearch as React.FC<{ size?: number }>;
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
            dataTooltipContent={label}
            aria-label={label}
            onClick={onClick} // prima usava handleOpenMenu
            className="h-fit"
        />
    );
}

function ShellHeader({ chromeMode, label, isAccessBuilder }: { chromeMode: ShellChromeMode; label: string; isAccessBuilder: boolean }) {
    const connection = useRealtimeConnection();
    const maintenanceMode = useRealtimeMaintenanceMode();
    const notificationUnreadCount = useNotificationUnreadCount();
    const chatUnreadCount = useChatUnreadCount();
    const { preferences } = useNexTheme();
    // const session = useRealtimeSession();
    const userMenuRef = useRef<HTMLDivElement>(null) as MutableRefObject<HTMLDivElement | null>; // Riferimento per il menu contestuale dei messaggi fissati

    if (chromeMode === "hidden") return null;

    const darkMode = preferences.mode === "dark";

    return (<>
        <header className="nex-shell-adaptive-header nex-workspace-surface nex-workspace-border">
            <div className="nex-shell-adaptive-leading">
                <img src={darkMode ? nexLogoWhite : nexLogo} alt="Nex Logo" className="nex-shell-adaptive-logo" />

                {isAccessBuilder ? (
                    <FDAppLauncher active="access" onSwitch={requestReturnToNex} />
                ) : <span className="nex-shell-adaptive-label">{label}</span>}
                <div className="nex-shell-adaptive-status" aria-label="Stato connessioni">
                    <StatusPill online={connection.user} label="User" />
                    <StatusPill online={connection.chat} label="Chat" />
                    <StatusPill online={connection.admin} label="Admin" />
                </div>
                {maintenanceMode ? (
                    <span className="nex-workspace-warning" style={{ padding: "6px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                        Maintenance mode
                    </span>
                ) : null}
            </div>

            <div className="nex-shell-adaptive-actions">
                <FDIconButton asMotion={false} variant="text" icon={<CommandSearchIcon size={20} />} ariaLabel="Apri Command Center (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K" title="Command Center · Ctrl+K" onClick={requestCommandCenter} />
                <HeaderAction label="Chat" count={chatUnreadCount} icon={<MessageIcon size={22} />} onClick={() => toggleGlobalPanel("chat", { source: "shell-header" })} />
                <HeaderAction label="Notifiche" icon={<NotificationIcon size={22} />} count={notificationUnreadCount}
                    onClick={(event: React.MouseEvent<HTMLButtonElement>) => toggleGlobalPanel("notifications", {
                        source: "shell-header",
                        placement: "bottom-end",
                        anchorRect: getAnchorRectFromElement(event.currentTarget),
                        offset: 10,
                        modal: false,
                    }) /*() => toggleGlobalPanel("notifications", { source: "shell-header" })*/} />
                    <span className="nex-shell-adaptive-divider nex-workspace-divider" aria-hidden="true" />
                <UserInfo menuRef={userMenuRef} open={() => toggleGlobalPanel("profile", { source: "shell-header" })} status={false} />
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

    // Keep the content host in the same React position while chrome ownership changes.
    return (
        <div className={`nex-shell-adaptive-frame${showSidebar ? " is-full" : ""}${chromeMode === "hidden" ? " is-hidden" : ""}`}>
            {showSidebar ? (
                <aside className="nex-shell-adaptive-sidebar nex-workspace-surface nex-workspace-border">
                    <div className="nex-shell-adaptive-sidebar-title">NEX Shell</div>
                    {Object.values(MICROFRONTENDS).map((mfe) => (
                        <NavItem key={mfe.name} to={mfe.route} label={mfe.label} />
                    ))}
                </aside>
            ) : null}
            {chromeMode !== "hidden" ? <ShellHeader chromeMode={chromeMode} label={activeMicrofrontend?.label ?? "Workspace"} isAccessBuilder={activeMicrofrontend?.name === MICROFRONTENDS.access.name} /> : null}
            <main className="nex-shell-adaptive-content nex-workspace-canvas">
                {children}
            </main>
        </div>
    );
}
