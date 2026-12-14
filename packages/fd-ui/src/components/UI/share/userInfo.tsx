import React from 'react';

import FDBox from '../box/FDBox';
import { ContextMenu } from '../menu/ContextMenu';


const CoverWithAvatar: React.FC<{ coverSrc?: string | null; defaultAvatarSrc?: string | null; src?: string | null; nome?: string; cognome?: string; bio?: string; args: { API_USERS: string } }> =
    ({ coverSrc, defaultAvatarSrc, src, nome, cognome, bio, args }) => {
        return <div className="w-full h-40 flex flex-col relative mb-4">
            <FDBox
                className="relative h-full w-62 absolute -left-1 -top-1 rounded-2xl nex-fd-avatar-cover"
                style={{
                    background: coverSrc
                        ? `url(${`${args.API_USERS}${coverSrc}`}) center/cover no-repeat`
                        : undefined,
                }}
            >
                <FDBox
                    className='absolute inset-0 w-full h-full nex-fd-avatar-cover-overlay'
                />
                <div className="w-full self-end justify-items-center absolute -bottom-5">
                    <div className="rounded-full w-14 h-14 overflow-hidden">
                        {args.API_USERS ? <img src={`${args.API_USERS}${src}`} /> : defaultAvatarSrc ? <img src={defaultAvatarSrc} /> : <div className="w-full h-full nex-fd-avatar-fallback" />}
                    </div>
                </div>
            </FDBox>
            <div className='mt-8'>
                <p className="nex-fd-overlay-text font-semibold text-center">{nome} {cognome}</p>
                <p className='nex-fd-overlay-muted text-center text-xs'>{bio || "Nessuna Biografia"}</p>
            </div>
        </div>
    }

export const UserAvatar: React.FC<{
    src?: string | null; 
    defaultAvatarSrc?: string;
    className?: string; 
    textSize?: 'xs' | 'md' | 'lg'; 
    cover?: {
        src: string | undefined | null;
        active: boolean;
    };
    name?: string; cognome?: string; size?: number; bio?: string;
    args: {
        API_USERS: string;
    }
}> =
    ({ src, defaultAvatarSrc, name, cognome, className, textSize = 'md', size = 10, cover, bio, args }) => {
        const [userMenu, setUserMenu] = React.useState(false);
        const userMenuRef = React.useRef<HTMLDivElement>(null);
        const contextMenuUSER = [
            {
                title: '',
                className: '!p-0 !w-60',
                icon: <CoverWithAvatar src={src} defaultAvatarSrc={defaultAvatarSrc} coverSrc={cover?.src} nome={name} cognome={cognome} bio={bio} args={args} />,
                action: false
            }
        ];

        const initials = (name ?? "?")
            .split(" ").map(s => s[0]?.toUpperCase()).slice(0, 2).join("");

        return <>
            {!!src ? (<div ref={userMenuRef}
                onMouseEnter={() => cover?.active && setUserMenu(true)} onMouseLeave={() => cover?.active && setUserMenu(false)}
                className={`cursor-pointer ${className}`}>
                <img
                    src={`${args.API_USERS}${src}`}
                    alt={name ?? "avatar"}
                    className={`h-${size} w-${size} rounded-2xl object-cover nex-fd-avatar-ring`}
                    data-tooltip-id='btn-sidenav-icon-tooltip'
                    data-tooltip-content={!!!(cover?.active) ? (name + " " + (cognome ?? "") || "Utente senza nome") : ""}
                /></div>
            ) : (
                <div
                    data-tooltip-id='btn-sidenav-icon-tooltip'
                    data-tooltip-content={!!!(cover?.active) ? (name + " " + (cognome ?? "") || "Utente senza nome") : ""}
                    ref={userMenuRef}
                    onMouseEnter={() => cover?.active && setUserMenu(true)} onMouseLeave={() => cover?.active && setUserMenu(false)}
                    className={`h-${size} w-${size} rounded-2xl text-${textSize} ${className}
                    nex-fd-avatar-fallback flex
                    items-center justify-center font-semibold nex-fd-avatar-ring`}>
                    {initials || "?"}
                </div>
            )}

            {cover?.active && <ContextMenu
                openFor={userMenu}
                pos={userMenuRef}
                onClose={() => setUserMenu(false)}
                menuButtons={contextMenuUSER}
            />}
        </>
    };