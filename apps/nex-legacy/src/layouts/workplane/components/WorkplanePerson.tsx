import React from "react";
import { FiUser } from "react-icons/fi";
import { UserAvatar } from "examples/Navbars/components/userInfo";
import type { WorkplanePersonRef, WorkplanePublicUser } from "../types";

type Props = {
    user?: WorkplanePublicUser | null;
    role?: string;
    compact?: boolean;
    avatarOnly?: boolean;
};

/** Reuse the global avatar, profile preview and user sidebar; never print raw ObjectIds. */
export default function WorkplanePerson({ user, role, compact = false, avatarOnly = false }: Props) {
    const displayName = user ? [user.nome, user.cognome].filter(Boolean).join(" ").trim() || "Utente senza nome" : "Utente non disponibile";
    return (
        <div className={`flex min-w-0 items-center ${avatarOnly ? "gap-0" : "gap-2.5"}`}>
            {user ? (
                <UserAvatar
                    src={user.immagini?.avatar ?? null}
                    name={user.nome}
                    cognome={user.cognome}
                    cover={{ src: user.immagini?.cover ?? null, active: true }}
                    bio={user.biografia ?? undefined}
                    userId={user.id}
                    profileSourceLabel="Workplane · dettaglio pratica"
                    size={12}
                    className={`${compact || avatarOnly ? "!h-9 !w-9 [&>img]:!h-9 [&>img]:!w-9" : "!h-12 !w-12 [&>img]:!h-12 [&>img]:!w-12"} shrink-0 rounded-full [&>img]:rounded-full`}
                />
            ) : (
                <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-neutral-800 dark:text-neutral-500 ${compact || avatarOnly ? "h-9 w-9" : "h-12 w-12"}`}><FiUser /></span>
            )}
            {avatarOnly ? <span className="sr-only">{displayName}</span> : <div className="min-w-0">
                {role && !compact && <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{role}</p>}
                <p className="min-w-0 break-words text-sm font-semibold text-slate-900 dark:text-neutral-100">{displayName}</p>
                {!compact && <p className="max-w-full truncate text-xs text-slate-500 dark:text-slate-400" title={user?.email || undefined}>{user?.email || "Email non disponibile"}</p>}
            </div>}
        </div>
    );
}

/** Compact summary only: the expanded list belongs to the full-width parent card. */
export function WorkplaneParticipantGroup({ participants, expanded, onToggle }: {
    participants: WorkplanePersonRef[]; expanded: boolean; onToggle: () => void;
}) {
    if (!participants.length) return <p className="text-sm text-slate-500 dark:text-slate-400">Nessun partecipante</p>;
    const visible = participants.slice(0, 3);
    const remaining = participants.length - visible.length;
    return (
        <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2" aria-label={`${participants.length} partecipanti`}>
                <div className="flex items-center pl-2">
                    {visible.map((entry) => <div key={entry.id} className="relative -ml-2 rounded-full border-2 border-white dark:border-neutral-900"><WorkplanePerson user={entry.user} avatarOnly /></div>)}
                </div>
                {remaining > 0 && <button type="button" aria-expanded={expanded} aria-controls="workplane-participants-full"
                    onClick={onToggle}
                    className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-2 text-xs font-semibold dark:border-neutral-700 dark:bg-neutral-800">+{remaining} <span className="sr-only">{expanded ? "Nascondi partecipanti" : "Mostra tutti i partecipanti"}</span></button>}
                <button type="button" aria-expanded={expanded} aria-controls="workplane-participants-full" onClick={onToggle} className="text-xs font-semibold text-sky-700 underline-offset-2 hover:underline dark:text-sky-300">{expanded ? "Nascondi elenco" : "Mostra elenco"}</button>
            </div>
        </div>
    );
}

/** Full card width prevents names from being split into a few characters per line. */
export function WorkplaneParticipantList({ participants }: { participants: WorkplanePersonRef[] }) {
    return (
        <div className="mt-4 min-w-0 border-t border-slate-100 pt-4 dark:border-neutral-700/80">
            <h5 className="mb-3 text-xs font-semibold text-slate-600 dark:text-slate-300">Elenco completo partecipanti ({participants.length})</h5>
            <ul id="workplane-participants-full" aria-label="Elenco completo partecipanti" className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                {participants.map((entry) => (
                    <li key={entry.id} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-neutral-700 dark:bg-neutral-800/80">
                        <WorkplanePerson user={entry.user} />
                    </li>
                ))}
            </ul>
        </div>
    );
}
