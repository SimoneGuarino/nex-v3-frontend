import React, { useState } from "react";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { BsGrid3X3Gap, BsGrid1X2, BsDiagram3, BsCheck2 } from "react-icons/bs";
import { getFunctionalMotionSpec, useNexReducedMotion } from "@nex/theme-system";
import FDIconButton from "../buttons/FDIconButton";

const Grid = BsGrid3X3Gap as React.FC<{ size?: number }>;
const Workspace = BsGrid1X2 as React.FC<{ size?: number }>;
const Builder = BsDiagram3 as React.FC<{ size?: number }>;
const Check = BsCheck2 as React.FC<{ size?: number }>;
export type FDAppLauncherProps = {
    active: "legacy" | "access";
    onSwitch?: () => void;
};

// Hosts supply the authorized action; the presentation never grants access.
export default function FDAppLauncher({ active, onSwitch }: FDAppLauncherProps) {
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    const reduced = useNexReducedMotion();
    const open = !!anchor;
    const items = [
        { id: "legacy", label: "NEX Workspace", description: "Ambiente operativo", Icon: Workspace },
        { id: "access", label: "Access Builder", description: "Identità e autorizzazioni", Icon: Builder },
    ].filter(item => item.id === active || !!onSwitch);
    return <>
        <FDIconButton asMotion={false} variant={open ? "secondary" : "text"} rounded="lg"
            icon={<Grid size={20} />} ariaLabel="Applicazioni NEX" title="Applicazioni NEX"
            aria-haspopup="menu" aria-expanded={open} onClick={event => setAnchor(event.currentTarget)} />
        <Menu anchorEl={anchor} open={open} onClose={() => setAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
            transformOrigin={{ vertical: "top", horizontal: "left" }}
            transitionDuration={getFunctionalMotionSpec("overlay", reduced).durationMs}
            MenuListProps={{ "aria-label": "Applicazioni NEX" }}
            PaperProps={{ className: "nex-fd-menu-surface", sx: { mt: 1, p: 0.75, width: 280, maxWidth: "calc(100vw - 24px)", borderRadius: "16px", border: "1px solid var(--nex-color-border)", backgroundColor: "var(--nex-color-surface-elevated)", color: "var(--nex-color-text-primary)" } }}>
            {items.map(({ id, label, description, Icon }) => <MenuItem key={id}
                selected={id === active} aria-current={id === active ? "page" : undefined}
                className={`nex-fd-menu-item${id === active ? " nex-fd-menu-selected" : ""}`}
                sx={{ gap: 1.5, borderRadius: "10px", py: 1, whiteSpace: "normal" }}
                onClick={() => { setAnchor(null); if (id !== active) onSwitch?.(); }}>
                <span style={{ display: "grid", placeItems: "center", width: 38, height: 38, flexShrink: 0, borderRadius: 10, background: "var(--nex-color-accent-soft)", color: "var(--nex-color-accent-ink)" }}><Icon size={20} /></span>
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 600, fontSize: 13 }}>{label}</span><span style={{ display: "block", fontSize: 11, color: "var(--nex-color-text-secondary)" }}>{description}</span></span>
                {id === active && <Check size={18} />}
            </MenuItem>)}
        </Menu>
    </>;
}
