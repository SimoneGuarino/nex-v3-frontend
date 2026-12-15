import React, { useEffect, useId, useState } from 'react';
import Collapse from '@mui/material/Collapse';
import Popover from '@mui/material/Popover';
import { getFunctionalMotionSpec, useNexReducedMotion } from "@nex/theme-system";
import { NavigationIcon } from './SidebarItem';
export default function SidebarGroup({ label, icon, compact, active, forceOpen, locationKey, passageKey, children }: { label: string; icon?: React.ReactNode | string; compact: boolean; active: boolean; forceOpen?: boolean; locationKey?: string; passageKey?: string; children: React.ReactNode }) {
    const reduceMotion = useNexReducedMotion();
    const childrenId = useId();
    const [expanded, setExpanded] = useState(active);
    const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
    useEffect(() => { if (active) setExpanded(true); }, [active, locationKey]);
    useEffect(() => { setAnchor(null); }, [compact, locationKey]);
    const open = compact ? !!anchor : expanded || !!forceOpen;
    return <div className="nex-adaptive-group">
        <button type="button" className={`nex-adaptive-link nex-adaptive-group-trigger${active ? ' is-active' : ''}`} title={label} aria-label={label} aria-expanded={open} aria-controls={!compact && open ? childrenId : undefined} aria-haspopup={compact ? 'dialog' : undefined} onClick={event => compact ? setAnchor(anchor ? null : event.currentTarget) : setExpanded(v => !v)}>
            <NavigationIcon icon={icon}/><span className="nex-adaptive-label">{label}</span><span className={`nex-adaptive-caret${open && !compact ? ' is-expanded' : ''}`} aria-hidden="true">›</span>{active && compact && passageKey && <span key={passageKey} className="nex-adaptive-passage" aria-hidden="true"/>}
        </button>
        {compact ? <Popover transitionDuration={getFunctionalMotionSpec("overlay", reduceMotion).durationMs} open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }} PaperProps={{ className: 'nex-adaptive-flyout', role: 'dialog', 'aria-label': label }}>
            <div className="nex-adaptive-flyout-heading">{label}</div><div onClick={event => { if (event.target instanceof Element && event.target.closest('a')) setAnchor(null); }}>{children}</div>
        </Popover> : <Collapse in={open} timeout={{ enter: getFunctionalMotionSpec("overlay", reduceMotion).durationMs, exit: getFunctionalMotionSpec("dismiss", reduceMotion).durationMs }} easing={{ enter: getFunctionalMotionSpec("overlay", false, "navigation").cssEase, exit: getFunctionalMotionSpec("dismiss", false, "exit").cssEase }} mountOnEnter unmountOnExit>
            <div id={childrenId} className="nex-adaptive-children" aria-hidden={!open || undefined} {...(!open ? { inert: "" } : {})}>{children}</div>
        </Collapse>}
    </div>;
}
