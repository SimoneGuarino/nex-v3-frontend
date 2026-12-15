import React from "react";
import { BsLayoutSidebar } from "react-icons/bs";
import nexLogo from "assets/images/login/logo_nex_transp.webp";
import nexLogoWhite from "assets/images/login/logo_nex_transp_white.webp";
import { FDIconButton } from "@nex/fd-ui";
import { useNexTheme } from "@nex/theme-system";
const SidebarIcon = BsLayoutSidebar as React.FC<{ size?: number }>;
export const SideNavHeader = ({ compact, isMobile, onToggle }: {compact: boolean; isMobile: boolean; onToggle: () => void}) => {
    const { preferences } = useNexTheme();
    const label = isMobile ? 'Chiudi navigazione' : compact ? 'Espandi navigazione' : 'Comprimi navigazione';
    return <div className="nex-adaptive-brand">
        <img src={preferences.mode === 'dark' ? nexLogoWhite : nexLogo} alt="NEX" />
        <FDIconButton asMotion={false} icon={<SidebarIcon size={20}/>} variant="text" dataTooltipId="general-sidenav-tooltip" dataTooltipContent={label} aria-label={label} onClick={onToggle} />
    </div>;
};
