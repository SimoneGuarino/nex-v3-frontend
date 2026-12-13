import React from 'react';
import { FiUsers } from 'react-icons/fi';
import { UserAvatar } from 'examples/Navbars/components/userInfo';
import {
    tenderAvatarLabel, tenderVisibleParticipants,
    type TeamAvatarDirectory, type TeamAvatarProfile,
} from './teamAvatarDirectory';

/** Same avatar/profile preview component used by the Quotazioni table. */
export function MemberAvatar({ id, profile, role }: { id: string; profile?: TeamAvatarProfile; role: 'responsabile' | 'partecipante' }) {
    const label = profile?.displayName || 'Profilo non disponibile';
    return (
        <span className="inline-flex shrink-0" title={`${label} · ${role}`}
            onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()}>
            <UserAvatar
                src={profile?.avatar} name={profile?.nome || '?'} cognome={profile?.cognome}
                size={8} textSize="xs"
                cover={{ src: profile?.cover, active: Boolean(profile?.displayName) }}
                bio={profile?.bio} userId={profile ? id : undefined}
                profileSourceLabel={`gare · ${role}`}
            />
        </span>
    );
}

/** The responsible is displayed separately from the remaining team members. */
export function TenderResponsibleAvatarCell({ userId, directory }: {
    userId?: string | null;
    directory: TeamAvatarDirectory;
}) {
    const profile = userId ? directory.get(userId.toLowerCase()) : undefined;
    return (
        <div className="flex min-w-[165px] max-w-[195px] items-center gap-2.5" aria-label="Responsabile della gara">
            <span className="shrink-0">
                {userId
                    ? <MemberAvatar id={userId} profile={profile} role="responsabile" />
                    : <span className="flex h-8 w-8 items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-400">—</span>}
            </span>
            <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">Responsabile</span>
                <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-100"
                    title={tenderAvatarLabel(userId, directory)}>{tenderAvatarLabel(userId, directory)}</span>
            </div>
        </div>
    );
}

/** Participants are independent of the responsible; no duplicate responsible avatar. */
export function TenderParticipantsAvatarCell({ userIds = [], directory }: {
    userIds?: string[];
    directory: TeamAvatarDirectory;
}) {
    const { visible, extra } = tenderVisibleParticipants(userIds, 3);
    const names = visible.map(id => tenderAvatarLabel(id, directory));
    return (
        <div className="min-w-[112px]" aria-label={`${userIds.length} partecipanti aggiuntivi`}>
            <span className="mb-1 flex items-center gap-1 text-[10px] font-medium text-slate-500">
                <FiUsers aria-hidden="true" size={12} /> {userIds.length} partecipanti
            </span>
            {userIds.length > 0 ? <div className="flex items-center gap-2">
                <div className="flex -space-x-2" title={names.join(', ')}>
                    {visible.map(id => <MemberAvatar key={id} id={id} profile={directory.get(id)} role="partecipante" />)}
                </div>
                {extra > 0 && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-neutral-800 dark:text-slate-300"
                    title={`${extra} altri partecipanti`}>+{extra}</span>}
            </div> : <span className="text-xs text-slate-400">Nessuno</span>}
        </div>
    );
}
