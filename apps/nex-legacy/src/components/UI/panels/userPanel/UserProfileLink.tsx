import { useOptionalUserPanel } from 'context/UserPanelContext';
import { profileObjectId } from './profileIngress';

/** Presentation-only entry point: authorization remains in UserPanelProvider and the API. */
export function UserProfileLink({ userId, label, sourceLabel, disabled = false }: {
    userId?: string; label: string; sourceLabel: string; disabled?: boolean;
}) {
    const panel = useOptionalUserPanel();
    const id = profileObjectId(userId);
    if (!id || !panel?.available || disabled) return <span>{label}</span>;
    return <button type="button" className="text-left underline underline-offset-2"
        aria-label={`Apri scheda utente ${label}`}
        onClick={event => { event.stopPropagation(); if (panel.available && !disabled) panel.openUserPanel({target:{kind:'user',userId:id},sourceLabel}); }}
        onDoubleClick={event => event.stopPropagation()}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') event.stopPropagation(); }}>
        {label}
    </button>;
}
