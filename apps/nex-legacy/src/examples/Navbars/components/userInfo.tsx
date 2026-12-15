import { profileObjectId } from 'components/UI/panels/userPanel/profileIngress';
import { useOptionalUserPanel } from "context/UserPanelContext";
import React from 'react';

// Global State Hook User
import { UserContext } from "context/UserContext";

import "../style.scss";
import { BsStars } from "react-icons/bs";
import { FDBox } from '@nex/fd-ui';

import defaultAvatar from "assets/images/blank-profile-picture-973460_960_720.webp";
import { ContextMenu } from '@nex/fd-ui';


const CoverWithAvatar: React.FC<{ coverSrc?: string | null; src?: string | null; nome?: string; cognome?: string; bio?: string }> =
    ({ coverSrc, src, nome, cognome, bio }) => {
        return <div className="w-full h-40 flex flex-col relative mb-4">
            <FDBox
                className="relative h-full w-62 absolute -left-1 -top-1 rounded-2xl nex-fd-avatar-cover"
                style={{
                    background: coverSrc
                        ? `url(${`${import.meta.env.VITE_API_USERS}${coverSrc}`}) center/cover no-repeat`
                        : undefined,
                }}
            >
                <FDBox
                    className='absolute inset-0 w-full h-full nex-fd-avatar-cover-overlay'
                />
                <div className="w-full self-end justify-items-center absolute -bottom-5">
                    <div className="rounded-full w-14 h-14 overflow-hidden">
                        <img src={src ?
                            `${import.meta.env.VITE_API_USERS}${src}` : defaultAvatar} />
                    </div>
                </div>
            </FDBox>
            <div className='mt-8'>
                <p className="nex-fd-overlay-text font-semibold text-center">{nome} {cognome}</p>
                <p className='nex-fd-overlay-muted text-center text-xs'>{bio || "Nessuna Biografia"}</p>
            </div>
        </div>
    }

const StarIcon = BsStars as React.FC<{ size?: number; className?: string }>;

export const UserAvatar: React.FC<{
    src?: string | null; className?: string; textSize?: 'xs' | 'md' | 'lg'; cover?: {
        src: string | undefined | null;
        active: boolean;
    };
    name?: string; cognome?: string; size?: number; bio?: string; userId?: string | null; profileSourceLabel?: string;
}> = ({ src, name, cognome, className, textSize = 'md', size = 10, cover, bio, userId, profileSourceLabel = "Anteprima utente" }) => {
        const userPanel = useOptionalUserPanel();
        const [userMenu, setUserMenu] = React.useState(false);
        const userMenuRef = React.useRef<HTMLDivElement>(null);
        const targetId = profileObjectId(userId);
        const canOpenProfile = !!(targetId && userPanel?.available);
        const openProfile = () => { if (!canOpenProfile || !targetId || !userPanel) return; setUserMenu(false); userPanel.openUserPanel({target:{kind:"user",userId:targetId},sourceLabel:profileSourceLabel}); };
        const profileInteraction = canOpenProfile ? {role:"button",tabIndex:0,"aria-label":`Apri scheda utente ${name??""} ${cognome??""}`,onClick:(e:React.MouseEvent<HTMLDivElement>)=>{e.stopPropagation();openProfile();},onDoubleClick:(e:React.MouseEvent<HTMLDivElement>)=>e.stopPropagation(),onKeyDown:(e:React.KeyboardEvent<HTMLDivElement>)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();openProfile();}}} : {};
        const contextMenuUSER = [
            {
                title: '',
                className: '!p-0 !w-60',
                icon: <CoverWithAvatar src={src} coverSrc={cover?.src} nome={name} cognome={cognome} bio={bio} />,
                action: false
            },
            ...(canOpenProfile ? [{title:"Scheda utente",onClick:openProfile}] : [])
        ];

        const initials = (name ?? "?")
            .split(" ").map(s => s[0]?.toUpperCase()).slice(0, 2).join("");

        return <>
            {!!src ? (<div {...profileInteraction} ref={userMenuRef}
                onMouseEnter={() => cover?.active && setUserMenu(true)} onMouseLeave={() => cover?.active && setUserMenu(false)}
                className={`cursor-pointer ${className}`}>
                <img
                    src={`${import.meta.env.VITE_API_USERS}${src}`}
                    alt={name ?? "avatar"}
                    className={`h-${size} w-${size} rounded-2xl object-cover nex-fd-avatar-ring`}
                    data-tooltip-id='btn-sidenav-icon-tooltip'
                    data-tooltip-content={!!!(cover?.active) ? (name + " " + (cognome ?? "") || "Utente senza nome") : ""}
                /></div>
            ) : (
                <div {...profileInteraction}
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

interface UserContextProps {
    details: {
        ruolo: string;
        nome: string;
        cognome: string;
        multiRuolo: string[];
    };
    token: string;
};

interface UserInfoProps {
    menuRef: React.RefObject<HTMLDivElement>;
    status: boolean;
    open: () => void;
};

export const UserInfo: React.FC<UserInfoProps> = ({ menuRef, status, open }) => {
    const [userContext] = React.useContext<UserContextProps | any>(UserContext);

    return (<div className='nex-adaptive-profile nex-op-hover'
        role="button" tabIndex={0} aria-label="Menu profilo" aria-expanded={status}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } }}
        ref={menuRef} onClick={open} translate="no" data-tour="global-tour-entry"
    >
        <UserAvatar src={userContext.details?.immagini?.avatar} name={userContext.details?.nome} cognome={userContext.details?.cognome} />
        <StarIcon className='nex-op-accent' />
    </div>
    );
};