import { useState } from "react";
import type { UserSummary } from "../model/types";
import { identityAvatarSource } from "../engine/identityDirectory";

function AvatarPhoto({ src, initials }: { src: string | null; initials: string }) {
    const [failed, setFailed] = useState(false);
    return src && !failed
        ? <img className="ab-identity-avatar-image" src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
        : <span aria-hidden="true">{initials}</span>;
}

/** Non-interactive inside the graph button; the status dot remains independent of the photo. */
export function IdentityAvatar({ user, presenceLabel }: { user: UserSummary; presenceLabel: string }) {
    const initials = [user.nome?.[0], user.cognome?.[0]].filter(Boolean).join("").toUpperCase() || "U";
    const src = identityAvatarSource(import.meta.env.VITE_API_USERS, user.immagini?.avatar);
    return <span className="ab-directory-avatar">
        <AvatarPhoto key={JSON.stringify([user._id, src])} src={src} initials={initials} />
        <span className="ab-identity-presence-dot" title={presenceLabel} aria-label={presenceLabel} />
    </span>;
}
