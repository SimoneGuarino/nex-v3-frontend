import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiClock, FiRepeat, FiPlus, FiRefreshCw, FiUsers, FiX } from 'react-icons/fi';
import { v4 as uuidv4 } from 'uuid';
import { SearchUsersAPI } from 'examples/Navbars/components/chat/fetchData/search';
import { FDUserSearchPicker, type FetchUsersFn, type ShareTarget } from '@nex/fd-ui';
import { directoryScopeKey } from 'utils/auth/directoryScope';
import { useUserContext } from 'context/UserContext';
import { useAuthz } from 'authz/useAuthz';
import type { TeamEvent, TenderTeamResponse, TenderUserCandidate } from '../../collaboration/contracts';
import { isPersistedEditableTeam } from '../../collaboration/policy';
import { MemberAvatar } from '../shell/TenderTeamAvatarCell';
import { buildTenderAvatarDirectory, tenderAvatarLabel, tenderVisibleParticipants } from '../shell/teamAvatarDirectory';
import {
    collaborationErrorMessage, getTenderTeam, getTenderTeamHistory,
    putTenderParticipants, putTenderResponsible, putTenderInitialAssignment,
} from '../../fetchData/tenderCollaborationApi';

const inputClass = 'w-full rounded-xl border nex-op-field-border nex-op-panel-surface nex-op-text px-3 py-2 text-sm outline-none nex-op-collab-field-focus nex-op-focus nex-op-collab-placeholder';
const buttonClass = 'rounded-xl border nex-op-border px-3 py-2 text-sm font-semibold transition nex-op-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-40';
type EditorMode = 'responsible' | 'participants';

/**
 * Same directory search used by "Condividi gara in chat"; retained export also serves M5.
 * Backend M3/M5 remains authoritative for all assignee and delegation permissions.
 */
export function CandidatePicker({
    onPick, exclude = [], selectedIds = [], onRemoveSelected, disabled = false,
}: {
    onPick: (user: TenderUserCandidate) => void;
    exclude?: string[];
    selectedIds?: string[];
    onRemoveSelected?: (userId: string) => void;
    disabled?: boolean;
}) {
    const [user] = useUserContext();
    const fetchUsers = useCallback<FetchUsersFn>(async (query, _page, controller) => {
        if (!user?.details || !user?.token) return { users: [], hasMore: false };
        const result = await SearchUsersAPI({
            userContext: { token: user.token, details: user.details },
            abortController: controller ?? new AbortController(),
            sstr: query,
        });
        const candidates: ShareTarget[] = Array.isArray(result) ? result.map((item: any) => ({
            _id: String(item?._id ?? ''),
            nome: String(item?.nome ?? ''),
            cognome: String(item?.cognome ?? ''),
            username: String(item?.username ?? ''),
            email: String(item?.email ?? item?.username ?? ''),
            idBlock: item?.idBlock ?? null,
            stato: (['Online', 'Offline', 'Assente'] as string[]).includes(item?.stato?.codice)
                ? item.stato : { codice: 'Offline' as const },
            immagini: item?.immagini ?? {},
            biografia: String(item?.biografia ?? ''),
        })).filter(item => /^[a-f0-9]{24}$/i.test(item._id)) : [];
        return { users: candidates, hasMore: false };
    }, [user]);

    return <FDUserSearchPicker<ShareTarget>
        scopeKey={directoryScopeKey(user)}
        fetchUsers={fetchUsers}
        selectedIds={selectedIds}
        excludedIds={exclude}
        onToggle={selected => {
            const id = selected._id;
            if (selectedIds.some(value => value.toLowerCase() === id.toLowerCase())) {
                onRemoveSelected?.(id);
                return;
            }
            onPick({
                userId: id,
                displayName: `${selected.nome} ${selected.cognome}`.trim() || selected.username || selected.email,
                username: selected.username || undefined,
            });
        }}
        placeholder="Cerca persone"
        minQueryLength={2}
        maxHeight={224}
        disabled={disabled}
    />;
}

/** Always-visible team summary in the tender header; edits live in small, role-specific dialogs. */
export function TenderTeamHeader({tenderId}: {tenderId:string}) {
    const {hasCap,isReady}=useAuthz();
    const [team,setTeam] = useState<TenderTeamResponse|null>(null);
    const [editor,setEditor] = useState<EditorMode|null>(null);
    const [history,setHistory] = useState<TeamEvent[]|null>(null);
    const [error,setError] = useState<string|null>(null);
    const [loading,setLoading] = useState(true);
    const [saving,setSaving] = useState(false);
    const [responsible,setResponsible] = useState<string|null>(null);
    const [participants,setParticipants] = useState<string[]>([]);
    const [userNames,setUserNames] = useState<Record<string,string>>({});
    const abortRef = useRef<AbortController|null>(null);
    const submitAbort = useRef<AbortController|null>(null);
    const dialogRef = useRef<HTMLDivElement|null>(null);
    const triggerRef = useRef<HTMLElement|null>(null);
    const titleId = useId();

    const refresh = useCallback(async ():Promise<boolean> => {
        abortRef.current?.abort();
        const controller=new AbortController();abortRef.current=controller;
        setLoading(true);setError(null);
        try {
            const result=await getTenderTeam(tenderId,controller.signal);
            if (controller.signal.aborted) return false;
            setTeam(result);setResponsible(result.state.responsibleUserId);
            setParticipants([...result.state.participantUserIds]);setHistory(null);
            return true;
        } catch(e) {
            if (!controller.signal.aborted) {setTeam(null);setError(collaborationErrorMessage(e));}
            return false;
        } finally {if (!controller.signal.aborted) setLoading(false);}
    },[tenderId]);
    useEffect(()=>{
        void refresh();
        return ()=>{abortRef.current?.abort();submitAbort.current?.abort();};
    },[refresh]);

    useEffect(()=>{
        if (!editor) return;
        const onKeyDown=(event:KeyboardEvent)=>{
            if(event.key==='Escape' && !saving) {
                event.preventDefault();setEditor(null);triggerRef.current?.focus();return;
            }
            if(event.key!=='Tab'||!dialogRef.current) return;
            const elements=Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
                'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
            )).filter(item=>item.getClientRects().length>0);
            if (!elements.length) {event.preventDefault();dialogRef.current.focus();return;}
            const first=elements[0],last=elements[elements.length-1];
            if (event.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.current)) {event.preventDefault();last.focus();}
            else if (!event.shiftKey&&document.activeElement===last) {event.preventDefault();first.focus();}
        };
        document.addEventListener('keydown',onKeyDown);
        dialogRef.current?.focus();
        return ()=>document.removeEventListener('keydown',onKeyDown);
    },[editor,saving]);

    const directory = useMemo(()=>buildTenderAvatarDirectory({},team?.memberProfiles),[team?.memberProfiles]);
    const displayName = (id:string|null)=> id
        ? userNames[id] || tenderAvatarLabel(id,directory)
        : 'Non assegnato';
    const remember = (candidate:TenderUserCandidate)=>setUserNames(current=>({...current,[candidate.userId]:candidate.displayName}));
    const canManage=!!team&&isPersistedEditableTeam(team.state,team.effectiveAccess.manageTeam);
    const canInitialize=!!team&&team.state.initialization==='PERSISTED'&&team.state.departmentId===null&&
        team.state.assignmentRevision===0&&isReady&&hasCap('mepa.tenders.manageAssignments')&&hasCap('mepa.tenders.viewAll');
    const canEditResponsible=canManage||canInitialize;
    const canEditParticipants=canManage;
    const visible=tenderVisibleParticipants(team?.state.participantUserIds ?? [],3);
    const hasParticipantsChanged=!!team && (
        [...participants].sort().join('|')!==[...team.state.participantUserIds].sort().join('|'));

    const openEditor=(mode:EditorMode)=>{
        if (!team || (mode==='responsible'?!canEditResponsible:!canEditParticipants)) return;
        triggerRef.current=document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setResponsible(team.state.responsibleUserId);
        setParticipants([...team.state.participantUserIds]);
        setError(null);setHistory(null);setEditor(mode);
    };
    const closeEditor=()=>{if (!saving) {setEditor(null);setError(null);setHistory(null);triggerRef.current?.focus();}};
    const save=async()=>{
        if (!team || !editor || saving) return;
        if (editor==='responsible' && (!canEditResponsible || !responsible || responsible===team.state.responsibleUserId)) return;
        if (editor==='participants' && (!canEditParticipants || !hasParticipantsChanged)) return;
        const controller=new AbortController();submitAbort.current=controller;
        setSaving(true);setError(null);
        const base={expectedAssignmentRevision:team.state.assignmentRevision,idempotencyKey:uuidv4()};
        try {
            if (editor==='responsible') {
                if (canInitialize) await putTenderInitialAssignment(tenderId,{...base,responsibleUserId:responsible!},controller.signal);
                else await putTenderResponsible(tenderId,{...base,responsibleUserId:responsible},controller.signal);
            } else await putTenderParticipants(tenderId,{...base,participantUserIds:participants},controller.signal);
            if (controller.signal.aborted) return;
            // Confirm the canonical server state and new CAS revision, never treat a UI edit as a grant.
            if (await refresh()) {setEditor(null);triggerRef.current?.focus();}
        } catch(e) {
            if (!controller.signal.aborted) {
                const message=collaborationErrorMessage(e);
                // On an optimistic-concurrency conflict, discard the stale draft and reload.
                if ((e as {status?:number})?.status===409) await refresh();
                setError(message);
            }
        } finally {if (!controller.signal.aborted) setSaving(false);}
    };
    const showHistory=async()=>{
        if (!team?.effectiveAccess.manageTeam) return;
        try {setHistory(await getTenderTeamHistory(tenderId));}
        catch(e){setError(collaborationErrorMessage(e));}
    };

    return <div className="flex flex-wrap items-center gap-x-8 gap-y-3" aria-label="Collaboratori della gara" data-testid="mepa-tender-header-team">
        {loading && <span role="status" className="text-xs nex-op-secondary">Caricamento collaboratori…</span>}
        {!loading&&!team&&<span className="flex items-center gap-2 text-xs nex-op-danger" role="alert">
            {error || 'Impossibile caricare i collaboratori.'}
            <button type="button" onClick={()=>void refresh()} className="underline">Riprova</button>
        </span>}
        {team&&<>
            <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center self-center">
                        {team.state.responsibleUserId
                            ? <MemberAvatar id={team.state.responsibleUserId} profile={directory.get(team.state.responsibleUserId.toLowerCase())} role="responsabile" />
                            : <span className="flex h-8 w-8 items-center justify-center rounded-xl border nex-op-border border-dashed nex-op-muted">—</span>}
                    </span>
                    <div className="flex h-8 min-w-0 flex-col justify-center">
                        <p className="m-0 text-[10px] leading-[14px] font-bold uppercase tracking-wider nex-op-info">Responsabile</p>
                        <p className="m-0 max-w-[180px] truncate text-sm leading-[18px] font-semibold nex-op-text" title={displayName(team.state.responsibleUserId)}>{displayName(team.state.responsibleUserId)}</p>
                    </div>
                </div>
                {canEditResponsible&&<button type="button" onClick={()=>openEditor('responsible')} aria-label="Cambia responsabile della gara" title="Cambia responsabile"
                    className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-xl border nex-op-border nex-op-panel-surface nex-op-secondary transition nex-op-collab-option-hover nex-op-profile-link-hover focus-visible:ring-2 nex-op-workplane-focus">
                    <FiRepeat aria-hidden="true" size={15}/>
                </button>}
            </div>
            <span className="hidden h-7 w-px nex-op-neg-timeline-line sm:block" aria-hidden="true"/>
            <div className="flex min-w-0 items-center gap-3">
                <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider nex-op-secondary"><FiUsers aria-hidden="true" size={12}/> Partecipanti</p>
                    <div className="mt-1 flex items-center gap-1.5">
                        {visible.visible.length>0 ? <div className="flex -space-x-2" aria-label={`${team.state.participantUserIds.length} partecipanti`}>
                            {visible.visible.map(id=><MemberAvatar key={id} id={id} profile={directory.get(id)} role="partecipante"/>)}
                        </div>:<span className="text-xs nex-op-muted">Nessuno</span>}
                        {visible.extra>0&&<span className="rounded-full nex-op-status-neutral px-2 py-0.5 text-xs font-semibold">+{visible.extra}</span>}
                    </div>
                </div>
                {canEditParticipants&&<button type="button" onClick={()=>openEditor('participants')} aria-label="Aggiungi o gestisci partecipanti" title="Aggiungi o gestisci partecipanti"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border nex-op-status-accent transition nex-op-hover focus-visible:ring-2 nex-op-workplane-focus">
                    <FiPlus aria-hidden="true" size={17}/>
                </button>}
            </div>
            {editor&&createPortal(<div className="fixed inset-0 z-[1300] flex items-center justify-center nex-op-portfolio-backdrop p-3 backdrop-blur-[2px] sm:p-6"
                onMouseDown={event=>{if(event.target===event.currentTarget) closeEditor();}}>
                <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
                    className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border nex-op-border nex-op-panel-surface nex-op-text shadow-2xl outline-none">
                    <div className="flex shrink-0 items-start justify-between gap-4 border-b nex-op-border px-5 py-4">
                        <div><h2 id={titleId} className="text-lg font-bold nex-op-text">{editor==='responsible'?'Cambia responsabile':'Gestisci partecipanti'}</h2>
                            <p className="mt-1 text-xs nex-op-secondary">Gara · revisione #{team.state.assignmentRevision}</p></div>
                        <button type="button" className="rounded-xl p-2 nex-op-hover nex-op-focus disabled:opacity-40" disabled={saving} onClick={closeEditor} aria-label="Chiudi finestra"><FiX size={18}/></button>
                    </div>
                    <div className="space-y-4 overflow-y-auto px-5 py-5">
                        {error&&<p role="alert" className="rounded-xl nex-op-status-danger p-3 text-sm">{error}</p>}
                        {editor==='responsible'?<div className="space-y-3">
                            <div><p className="mb-1 text-xs font-semibold nex-op-secondary">Responsabile selezionato</p><p className="font-semibold">{displayName(responsible)}</p></div>
                            <CandidatePicker exclude={participants} selectedIds={responsible?[responsible]:[]} disabled={saving} onPick={candidate=>{remember(candidate);setResponsible(candidate.userId);}}/>
                        </div>:<div className="space-y-3">
                            <p className="text-sm nex-op-secondary">{participants.length} partecipanti selezionati</p>
                            <div className="flex flex-wrap gap-2">{participants.length===0&&<span className="text-xs nex-op-secondary">Non ci sono ancora partecipanti.</span>}
                                {participants.map(id=><span key={id} className="inline-flex items-center gap-2 rounded-full nex-op-panel-subtle px-3 py-1 text-xs">
                                    {displayName(id)}<button type="button" aria-label={`Rimuovi ${displayName(id)}`} title="Rimuovi" className="rounded-full p-0.5 nex-op-menu-danger-action nex-op-focus" onClick={()=>setParticipants(list=>list.filter(value=>value!==id))}><FiX size={13}/></button>
                                </span>)}
                            </div>
                            <CandidatePicker
                                exclude={responsible?[responsible]:[]}
                                selectedIds={participants}
                                disabled={saving}
                                onPick={candidate=>{remember(candidate);setParticipants(list=>list.includes(candidate.userId)?list:[...list,candidate.userId]);}}
                                onRemoveSelected={id=>setParticipants(list=>list.filter(value=>value!==id))}
                            />
                        </div>}
                        {team.effectiveAccess.manageTeam&&<div>
                            <button type="button" className="inline-flex items-center gap-2 text-xs font-semibold nex-op-secondary nex-op-profile-link-hover nex-op-focus" onClick={()=>void showHistory()}><FiClock/> Visualizza storico</button>
                            {history&&<ol className="mt-2 max-h-32 space-y-2 overflow-y-auto">{history.length===0&&<li className="text-xs nex-op-secondary">Nessuna modifica registrata.</li>}{history.map(event=><li key={event._id} className="rounded-lg nex-op-panel-subtle p-2 text-xs"><strong>#{event.assignmentRevision}</strong> · {event.action} · {new Date(event.at).toLocaleString('it-IT')}<p>{event.reason}</p></li>)}</ol>}
                        </div>}
                    </div>
                    <div className="flex shrink-0 justify-end gap-2 border-t nex-op-border px-5 py-4">
                        <button type="button" className={buttonClass} disabled={saving} onClick={closeEditor}>Annulla</button>
                        <button type="button" onClick={()=>void save()} disabled={saving||(editor==='responsible'?(!responsible||responsible===team.state.responsibleUserId):!hasParticipantsChanged)}
                            className="rounded-xl nex-op-portfolio-action nex-op-portfolio-action-text nex-op-focus px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40">
                            {saving?'Salvataggio…':editor==='responsible'?'Salva responsabile':'Salva partecipanti'}
                        </button>
                    </div>
                </div>
            </div>,document.body)}
        </>}
    </div>;
}
