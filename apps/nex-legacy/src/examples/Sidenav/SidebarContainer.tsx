import React from "react";
import Drawer from "@mui/material/Drawer";
import useMediaQuery from "@mui/material/useMediaQuery";

type Props = { isMobile: boolean; open: boolean; compact: boolean; onClose: () => void; onExited?: () => void; children: React.ReactNode; };
export default function SidebarContainer({ isMobile, open, compact, onClose, onExited, children }: Props) {
    const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
    const body = <nav aria-label="Navigazione NEX" className={`nex-adaptive-sidebar${compact ? ' is-compact' : ''}`}>{children}</nav>;
    return isMobile ? <Drawer transitionDuration={reduceMotion ? 0 : undefined} open={open} onClose={onClose} anchor="left" SlideProps={{ onExited }} PaperProps={{ className: 'nex-adaptive-drawer', role: 'dialog', 'aria-label': 'Navigazione NEX', 'aria-modal': true }}>{body}</Drawer> : body;
}
