import React, { useContext } from "react";
import Badge from "@mui/material/Badge";
import { FDButton, FDIconButton } from "@nex/fd-ui";
import { AIContext } from "context/AIContext";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { requestCommandCenter } from "@nex/shared-platform";
import "./navigationActions.css";

export function ModuleFilterIcon() {
    return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7v5l-4 2v-7z"/></svg>;
}
function CommandGlyph() {
    return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/></svg>;
}
function SignatureGlyph() {
    return <svg className="nex-navigation-ai-glyph" width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.5c1.25 5.7 3.8 8.25 9.5 9.5-5.7 1.25-8.25 3.8-9.5 9.5C10.75 15.8 8.2 13.25 2.5 12 8.2 10.75 10.75 8.2 12 2.5Z" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>;
}
export function NavigationCommandButton({ onRequest = requestCommandCenter }: { onRequest?: () => void }) {
    return <FDIconButton asMotion={false} type="button" variant="text" icon={<CommandGlyph/>} className="nex-navigation-command" ariaLabel="Apri Command Center (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K" title="Command Center · Ctrl+K" onClick={onRequest}/>;
}
export function NavigationAIEntry({ compact = false, onBeforeOpen }: { compact?: boolean; onBeforeOpen?: () => void }) {
    const { hasCap } = useAuthz();
    const { open, setOpen, aiUnreadCount } = useContext(AIContext);
    if (!hasCap(CAPS.BUYER_ASSISTANT_USE)) return null;
    return <FDButton asMotion={false} type="button" variant="ghost" color="neutral" className={`nex-navigation-ai-entry${compact ? ' is-icon-only' : ''}`} aria-label={aiUnreadCount ? `NEX AI · ${aiUnreadCount} non letti` : 'NEX AI'} aria-expanded={open} title="NEX AI" onClick={() => { onBeforeOpen?.(); setOpen(!open); }}>
        <Badge badgeContent={compact ? aiUnreadCount : 0} color="error" max={999} overlap="rectangular"><SignatureGlyph/></Badge>
        {!compact && <><span className="nex-navigation-ai-label">NEX AI</span><Badge badgeContent={aiUnreadCount} color="error" max={999} overlap="rectangular" className="nex-navigation-ai-unread"/><svg className="nex-navigation-ai-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></>}
    </FDButton>;
}
