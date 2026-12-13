/** Canonical M5 substitutions: no optimistic access grants, no local-only mutations. */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FiArrowRight,FiCalendar,FiCheckCircle,FiList,FiPlus,FiRefreshCw,FiShield,FiUsers,FiX} from 'react-icons/fi';
import {v4 as uuidv4} from 'uuid';
import { FDDialog } from '@nex/fd-ui';
import { FDButton } from '@nex/fd-ui';
import { FDInput } from '@nex/fd-ui';
import { FDSelect } from '@nex/fd-ui';
import { FDTextArea } from '@nex/fd-ui';
import { FDCheckbox } from "@nex/fd-ui";
import {useAuthz} from 'authz/useAuthz';
import {CAPS} from 'authz/caps';
import type {PortfolioTender,TenderDelegation,TenderDelegationScope,TenderUserCandidate} from '../../collaboration/contracts';
import {getDelegationStatus,validateDelegationDraft,validateDelegationPeriod,delegationPersonName} from '../../collaboration/policy';
import {CandidatePicker} from './TenderTeamPanel';
import {
    collaborationErrorMessage,createTenderDelegation,getManagedTenderDelegationDepartments,
    getTenderCollaborationRuntimeStatus,getTenderDelegations,getTenderPortfolio,revokeTenderDelegation,TenderCollaborationHttpError,
} from '../../fetchData/tenderCollaborationApi';

type Segment='ACTIVE'|'UPCOMING'|'HISTORY';
type ViewMode='LIST'|'CALENDAR';
const sections:ReadonlyArray<{key:Segment;label:string}>=[
    {key:'ACTIVE',label:'Attive'},{key:'UPCOMING',label:'Programmate'},{key:'HISTORY',label:'Storico'},
];
const pad=(n:number)=>String(n).padStart(2,'0');
const dayKey=(d:Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const daysInGrid=(month:Date)=>{
    const first=new Date(month.getFullYear(),month.getMonth(),1);
    const offset=(first.getDay()+6)%7;
    return Array.from({length:42},(_,i)=>new Date(first.getFullYear(),first.getMonth(),i+1-offset));
};
const localInputIso=(value:string):string|null=>{
    const d=new Date(value);
    return value && Number.isFinite(d.valueOf()) ? d.toISOString() : null;
};
const friendlyDate=(iso:string)=>new Date(iso).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'});

export function TenderDelegationsPanel({open,onClose,onChanged}:{open:boolean;onClose:()=>void;onChanged?:()=>void}){
    const {hasCap,isReady}=useAuthz();
    const canManage=isReady&&hasCap(CAPS.MEPA_TENDERS_MANAGE_DELEGATIONS);
    const [screen,setScreen]=useState<'LIST'|'CREATE'>('LIST');
    const [picker,setPicker]=useState<'principal'|'delegate'|null>(null);
    const [department,setDepartment]=useState('');
    const [availability,setAvailability]=useState<'CHECKING'|'READY'|'UNAVAILABLE'>('CHECKING');
    const [error,setError]=useState<string|null>(null);
    const [feedback,setFeedback]=useState<string|null>(null);
    const [busy,setBusy]=useState(false);
    const [segment,setSegment]=useState<Segment>('ACTIVE');
    const [viewMode,setViewMode]=useState<ViewMode>('LIST');
    const [month,setMonth]=useState(()=>new Date());
    const [search,setSearch]=useState('');
    const [records,setRecords]=useState<TenderDelegation[]>([]);
    const [total,setTotal]=useState(0);
    const [nextCursor,setNextCursor]=useState<string|null>(null);
    const [loading,setLoading]=useState(false);
    const [refreshKey,setRefreshKey]=useState(0);
    const requestRef=useRef<AbortController|null>(null);
    const eligibleRef=useRef<AbortController|null>(null);
    const revokeKeyRef=useRef<{fingerprint:string;key:string}|null>(null);
    const mutationRef=useRef<AbortController|null>(null);
    const idempotencyRef=useRef<{fingerprint:string;key:string}|null>(null);
    const [principal,setPrincipal]=useState<TenderUserCandidate|null>(null);
    const [delegate,setDelegate]=useState<TenderUserCandidate|null>(null);
    const [validationClock,setValidationClock]=useState(()=>Date.now());
    useEffect(()=>{
        if(!open||screen!=='CREATE')return;
        setValidationClock(Date.now());
        const timer=window.setInterval(()=>setValidationClock(Date.now()),15000);
        return ()=>window.clearInterval(timer);
    },[open,screen]);
    const [validFrom,setValidFrom]=useState('');
    const [validTo,setValidTo]=useState('');
    const [reason,setReason]=useState('');
    const [scope,setScope]=useState<TenderDelegationScope>('ALL_ASSIGNED');
    const [selectedIds,setSelectedIds]=useState<string[]>([]);
    const [eligible,setEligible]=useState<PortfolioTender[]>([]);
    const [eligibleQuery,setEligibleQuery]=useState('');
    const [eligibleCursor,setEligibleCursor]=useState<string|null>(null);
    const [eligibleError,setEligibleError]=useState<string|null>(null);
    const [eligibleLoading,setEligibleLoading]=useState(false);
    const [revokeId,setRevokeId]=useState<string|null>(null);
    const [revokeReason,setRevokeReason]=useState('');

    // Discover the single Gare scope; backend checks fresh manageDelegations PEX.
    useEffect(()=>{
        if(!open||!canManage){setDepartment('');setAvailability('UNAVAILABLE');setScreen('LIST');setPicker(null);return;}
        const controller=new AbortController();setAvailability('CHECKING');setError(null);
        void (async () => {
            let apiRegistered = false;
            try {
                const runtime = await getTenderCollaborationRuntimeStatus(controller.signal);
                if (controller.signal.aborted) return;
                apiRegistered = runtime.delegationApiRegistered;
                if (!apiRegistered) {
                   setDepartment(''); setAvailability('UNAVAILABLE');
                    setError(runtime.readinessReasons?.some(code => code.includes('DELEGATION_INDEX'))
                        ? 'Le sostituzioni richiedono gli indici M5. Il portfolio Gare resta disponibile; esegui la procedura indici M5 sul database corretto.'
                        : 'Le API sostituzioni non sono disponibili sul Service AI collegato. Verifica avvio e configurazione del backend.');
                    return;
                }
                const ids = await getManagedTenderDelegationDepartments(controller.signal);
                if (controller.signal.aborted) return;
                setDepartment(ids.includes('gare') ? 'gare' : '');
                setAvailability('READY');
            } catch (e) {
                if (controller.signal.aborted) return;
                setDepartment(''); setAvailability('UNAVAILABLE');
                if (e instanceof TenderCollaborationHttpError && e.status === 404) {
                    setError(apiRegistered
                        ? 'Il backend dichiara M5 attiva, ma la route dei reparti restituisce 404: verifica proxy e URL delle API collaborative.'
                        : 'Il Service AI raggiunto non espone il diagnostico collaborazione: verifica versione backend e URL configurato nel frontend.');
                } else {
                    setError(collaborationErrorMessage(e));
                }
            }
        })();
        return ()=>controller.abort();
    },[open,canManage]);

    const loadPage=useCallback(async(after?:string,append=false)=>{
        if(!open||!canManage||screen!=='LIST'||availability!=='READY'||!department)return;
        requestRef.current?.abort();const controller=new AbortController();requestRef.current=controller;
        setLoading(true);setError(null);
        try{
            const page=await getTenderDelegations({departmentId:department,status:segment,limit:30,after,signal:controller.signal});
            if(controller.signal.aborted)return;
            setRecords(prev=>append?[...prev,...page.items.filter(item=>!prev.some(v=>v._id===item._id))]:page.items);
            setTotal(page.total);setNextCursor(page.nextCursor);
        }catch(e){if(!controller.signal.aborted){setRecords([]);setNextCursor(null);setError(collaborationErrorMessage(e));}}
        finally{if(!controller.signal.aborted)setLoading(false);}
    },[open,canManage,screen,availability,department,segment]);
    useEffect(()=>{
        setRecords([]);setTotal(0);setNextCursor(null);setLoading(false);
        void loadPage();
        return ()=>requestRef.current?.abort();
    },[loadPage,refreshKey]);
    useEffect(()=>()=>{requestRef.current?.abort();mutationRef.current?.abort();eligibleRef.current?.abort();},[]);

    // Eligible tender picker uses M3 DEPARTMENT scope. The backend independently revalidates every selected ID.
    const fetchEligible=useCallback(async(after?:string,append=false)=>{
        if(!open||!canManage||screen!=='CREATE'||scope!=='SELECTED_TENDERS'||!principal||!department||availability!=='READY')return;
        eligibleRef.current?.abort();const controller=new AbortController();eligibleRef.current=controller;
        setEligibleLoading(true);setEligibleError(null);
        try{
            const page=await getTenderPortfolio({view:'DEPARTMENT',query:eligibleQuery.trim(),limit:100,after,signal:controller.signal});
            if(controller.signal.aborted)return;
            const matching=page.items.filter(t=>t.departmentId===department&&
                (t.responsibleUserId===principal.userId||t.participantUserIds.includes(principal.userId)));
            setEligible(prev=>append?[...prev,...matching.filter(t=>!prev.some(v=>v.tenderId===t.tenderId))]:matching);
            setEligibleCursor(page.nextCursor);
        }catch(e){if(!controller.signal.aborted){setEligibleError('Gare selezionabili non disponibili: '+collaborationErrorMessage(e));
            if(!append){setEligible([]);setEligibleCursor(null);}}}
        finally{if(!controller.signal.aborted)setEligibleLoading(false);}
    },[open,canManage,screen,scope,principal?.userId,department,availability,eligibleQuery]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(()=>{setSelectedIds([]);},[scope,principal?.userId,department]);
    useEffect(()=>{
        eligibleRef.current?.abort();setEligible([]);setEligibleCursor(null);setEligibleLoading(false);setEligibleError(null);
        if(!open||!canManage||screen!=='CREATE'||scope!=='SELECTED_TENDERS'||!principal||!department||availability!=='READY')return;
        const timer=window.setTimeout(()=>void fetchEligible(),eligibleQuery?300:0);
        return ()=>{window.clearTimeout(timer);eligibleRef.current?.abort();};
    },[fetchEligible,scope,principal?.userId,department,open,canManage,screen,availability,eligibleQuery]);

    const fromIso=localInputIso(validFrom),toIso=localInputIso(validTo);
    const nowMs=Math.max(validationClock,Date.now());
    const periodError=validateDelegationPeriod(fromIso??'',toIso??'',nowMs);
    const validation=validateDelegationDraft({principalUserId:principal?.userId??'',delegateUserId:delegate?.userId??'',
        validFrom:fromIso??'',validTo:toIso??'',reason:reason.trim(),scope,tenderIds:selectedIds},nowMs);
    const canSubmit=screen==='CREATE'&&canManage&&availability==='READY'&&!!department&&!busy&&!validation&&
        (scope==='ALL_ASSIGNED'||!eligibleError)&&reason.trim().length<=500&&
        (scope==='ALL_ASSIGNED'||selectedIds.length<=32);

    const submit=async()=>{
        if(!canSubmit||!fromIso||!toIso||!principal||!delegate||mutationRef.current)return;
        const payload={departmentId:department,principalUserId:principal.userId,
            delegateUserId:delegate.userId,scope,tenderIds:scope==='ALL_ASSIGNED'?[]:selectedIds,
            validFrom:fromIso,validTo:toIso,reason:reason.trim()};
        const freshError=validateDelegationDraft(payload,Date.now());
        if(freshError){setValidationClock(Date.now());setError(freshError);return;}
        const fingerprint=JSON.stringify(payload);
        if(idempotencyRef.current?.fingerprint!==fingerprint)
            idempotencyRef.current={fingerprint,key:uuidv4()};
        const controller=new AbortController();mutationRef.current=controller;
        setBusy(true);setError(null);setFeedback(null);
        try{
            await createTenderDelegation({...payload,idempotencyKey:idempotencyRef.current.key},controller.signal);
            if(controller.signal.aborted)return;
            idempotencyRef.current=null;setFeedback('Sostituzione registrata e verificata dal server.');
            resetDraft();setScreen('LIST');setSegment(Date.parse(payload.validFrom)>Date.now()?'UPCOMING':Date.parse(payload.validTo)<=Date.now()?'HISTORY':'ACTIVE');setViewMode('LIST');setSearch('');setRefreshKey(i=>i+1);onChanged?.();
        }catch(e){if(!controller.signal.aborted){
            const periodAtResponse=validateDelegationPeriod(payload.validFrom,payload.validTo);
            setError(e instanceof TenderCollaborationHttpError&&e.code==='M5_INVALID_INPUT'&&periodAtResponse?periodAtResponse:collaborationErrorMessage(e));
            setValidationClock(Date.now());
        }}
        finally{if(mutationRef.current===controller)mutationRef.current=null;if(!controller.signal.aborted)setBusy(false);}
    };
    const revoke=async(item:TenderDelegation)=>{
        if(!canManage||availability!=='READY'||busy||mutationRef.current||revokeReason.trim().length<5)return;
        const fingerprint=JSON.stringify([item._id,item.revision,department,revokeReason.trim()]);
        if(revokeKeyRef.current?.fingerprint!==fingerprint)revokeKeyRef.current={fingerprint,key:uuidv4()};
        const controller=new AbortController();mutationRef.current=controller;setBusy(true);setError(null);setFeedback(null);
        try{
            await revokeTenderDelegation(item._id,{departmentId:department,
                expectedRevision:item.revision,reason:revokeReason.trim(),idempotencyKey:revokeKeyRef.current.key},controller.signal);
            if(controller.signal.aborted)return;
            revokeKeyRef.current=null;setRevokeId(null);setRevokeReason('');setFeedback('Sostituzione revocata dal server.');
            setRefreshKey(i=>i+1);onChanged?.();
        }catch(e){if(!controller.signal.aborted)setError(collaborationErrorMessage(e));}
        finally{if(mutationRef.current===controller)mutationRef.current=null;if(!controller.signal.aborted)setBusy(false);}
    };
    const shown=useMemo(()=>records.filter(item=>[delegationPersonName(item.principalDisplayName),delegationPersonName(item.delegateDisplayName),item.reason].some(value=>value.toLowerCase().includes(search.trim().toLowerCase()))),
        [records,search]);
    const calendar=useMemo(()=>daysInGrid(month).map(day=>({day,
        count:records.filter(d=>!d.revokedAt&&Date.parse(d.validFrom)<new Date(day.getFullYear(),day.getMonth(),day.getDate()+1).valueOf()&&
            Date.parse(d.validTo)>new Date(day.getFullYear(),day.getMonth(),day.getDate()).valueOf()).length
    })),[month,records]);
    const resetDraft=()=>{
        setPrincipal(null);setDelegate(null);setValidFrom('');setValidTo('');setReason('');
        setScope('ALL_ASSIGNED');setSelectedIds([]);setEligibleQuery('');setEligibleError(null);
        setPicker(null);
    };
    const ready=canManage&&availability==='READY'&&!!department;
    const creating=ready&&screen==='CREATE';
    const close=()=>{if(!busy&&!mutationRef.current&&!creating)onClose();};
    const cancel=()=>{if(busy)return;resetDraft();setScreen('LIST');setError(null);};
    return <FDDialog open={open} onClose={close} backdropPressGuard disableBackdropClose={busy||creating}
        title={<span>{creating?'Nuova sostituzione':'Sostituzioni temporanee'} <span className="ml-1 text-sm font-normal text-slate-500">· Reparto Gare</span></span>}
        titleIcon={<FiUsers className="shrink-0"/>} size="3xl"
        customActions={creating?<>
            <FDButton size="sm" variant="outline" color="neutral" onClick={cancel} disabled={busy}>Annulla</FDButton>
            <FDButton size="sm" color="primary" loading={busy} disabled={!canSubmit} onClick={()=>void submit()}>Registra sostituzione</FDButton>
        </>:<FDButton size="sm" variant="outline" color="neutral" disabled={busy} onClick={close}>Chiudi</FDButton>}>
        <div className="space-y-4 text-slate-900 dark:text-slate-100">
            {!canManage&&<div className="flex gap-2 rounded-xl bg-slate-100 p-3 text-sm dark:bg-neutral-800"><FiShield/>La gestione delle sostituzioni è riservata ai responsabili di reparto autorizzati.</div>}
            {canManage&&availability==='CHECKING'&&<p role="status" className="text-sm text-slate-500">Verifica permessi sostituzioni…</p>}
            {error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
            {feedback&&<p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-300">{feedback}</p>}
            {canManage&&availability==='READY'&&!department&&<p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">Non puoi gestire le sostituzioni Gare con le PEX attuali.</p>}
            {ready&&!creating&&<>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h3 className="text-base font-semibold">Gestione sostituzioni</h3><p className="text-xs text-slate-500">Consulta e gestisci le coperture temporanee del reparto.</p></div>
                    <FDButton size="sm" color="primary" icon={<FiPlus/>} disabled={busy} onClick={()=>{resetDraft();setError(null);setFeedback(null);setScreen('CREATE');}}>Nuova sostituzione</FDButton>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div role="group" aria-label="Stato sostituzioni" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-neutral-800">
                        {sections.map(s=><FDButton type="button" size="sm" key={s.key} aria-pressed={segment===s.key}
                            variant={segment===s.key?'solid':'ghost'} color="neutral"
                            className={segment===s.key?'!bg-white !text-slate-900 dark:!bg-neutral-700 dark:!text-white shadow-sm':''}
                            disabled={busy} onClick={()=>{setSegment(s.key);setFeedback(null);}}>{s.label}</FDButton>)}
                    </div>
                    <div className="flex gap-2">
                        <FDButton size="sm" color="neutral" variant={viewMode==='LIST'?'soft':'outline'} aria-pressed={viewMode==='LIST'} icon={<FiList/>} onClick={()=>setViewMode('LIST')}>Lista</FDButton>
                        <FDButton size="sm" color="neutral" variant={viewMode==='CALENDAR'?'soft':'outline'} aria-pressed={viewMode==='CALENDAR'} icon={<FiCalendar/>} onClick={()=>setViewMode('CALENDAR')}>Calendario</FDButton>
                        <FDButton size="sm" color="neutral" variant="outline" aria-label="Aggiorna sostituzioni" disabled={loading||busy} icon={<FiRefreshCw/>} onClick={()=>setRefreshKey(i=>i+1)}/>
                    </div>
                </div>
                {viewMode==='LIST'&&<FDInput size="sm" fullWidth aria-label="Filtra sostituzioni caricate" value={search}
                    onChange={e=>setSearch(e.currentTarget.value)} placeholder="Cerca per nome o motivazione"/>}
                {loading&&<p role="status" className="text-sm text-slate-500">Caricamento sostituzioni…</p>}
                {viewMode==='LIST'?<div className="space-y-2">
                    <p className="text-xs text-slate-500">{total} sostituzioni · {records.length} caricate. Filtro testuale sulla pagina caricata.</p>
                    {shown.map(item=><article key={item._id} className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-neutral-700">
                        <div className="flex flex-wrap justify-between gap-2"><strong>{delegationPersonName(item.principalDisplayName)} → {delegationPersonName(item.delegateDisplayName)}</strong>
                            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-neutral-800 dark:text-slate-300">{{ACTIVE:'Attiva',UPCOMING:'Programmata',EXPIRED:'Scaduta',REVOKED:'Revocata'}[getDelegationStatus(item,Date.now())]}</span></div>
                        <p className="mt-1 text-xs text-slate-500">{friendlyDate(item.validFrom)} – {friendlyDate(item.validTo)} · {item.scope==='ALL_ASSIGNED'?'Tutte le gare assegnate':`${item.tenderIds.length} gare selezionate`}</p>
                        <p className="mt-1 text-sm">{item.reason}</p>
                        {['ACTIVE','UPCOMING'].includes(getDelegationStatus(item,Date.now()))&&<div className="mt-2 border-t border-slate-100 pt-2 dark:border-neutral-700">
                            {revokeId===item._id?<div className="space-y-2">
                                <label className="block text-xs">Motivazione revoca<FDInput fullWidth size="sm" maxLength={500} disabled={busy}
                                    value={revokeReason} onChange={e=>setRevokeReason(e.target.value)}/></label>
                                <FDButton size="sm" color="neutral" variant="outline" type="button" disabled={busy||revokeReason.trim().length<5}
                                    onClick={()=>void revoke(item)}>Conferma revoca</FDButton>
                                <FDButton size="sm" color="neutral" variant="outline" disabled={busy} type="button" onClick={()=>setRevokeId(null)}>Annulla</FDButton>
                            </div>:<FDButton size="sm" color="neutral" variant="outline" type="button" disabled={busy} onClick={()=>{setRevokeId(item._id);setRevokeReason('');}}>Revoca</FDButton>}
                        </div>}
                    </article>)}
                    {!loading&&!error&&shown.length===0&&<p className="rounded-xl border border-dashed p-4 text-center text-sm text-slate-500">Nessuna sostituzione da mostrare.</p>}
                    {nextCursor&&<FDButton size="sm" color="neutral" variant="outline" type="button" disabled={loading} onClick={()=>void loadPage(nextCursor,true)}>Carica altre sostituzioni</FDButton>}
                </div>:<section className="rounded-2xl border border-slate-200 p-3 dark:border-neutral-700">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <FDButton type="button" size="sm" color="neutral" variant="outline" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()-1,1))}>Precedente</FDButton>
                        <strong>{month.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}</strong>
                        <FDButton type="button" size="sm" color="neutral" variant="outline" onClick={()=>setMonth(d=>new Date(d.getFullYear(),d.getMonth()+1,1))}>Successivo</FDButton>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500">{['L','M','M','G','V','S','D'].map((n,i)=><span key={i}>{n}</span>)}</div>
                    <div className="mt-2 grid grid-cols-7 gap-1">{calendar.map(({day,count})=><div key={dayKey(day)}
                        className={`min-h-12 rounded-lg border p-1 text-center text-xs ${count?'border-blue-200 bg-blue-50 dark:bg-blue-950/30':'border-slate-100 dark:border-neutral-700'}`}>
                        {day.getDate()}{count>0&&<small className="block text-blue-700">{count}</small>}</div>)}</div>
                    <p className="mt-2 text-xs text-slate-500">Il calendario rappresenta soltanto le sostituzioni della pagina caricata ({records.length}/{total}), non l'intero reparto.</p>
                </section>}
            </>}
            {creating&&<div className="space-y-5">
                <p className="text-sm text-slate-500">Definisci chi prende in carico le gare, per quale periodo e con quale perimetro.</p>
                <section className="space-y-3">
                    <h3 className="text-sm font-semibold">1. Persone coinvolte</h3>
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
                        <DelegationPersonField label="Titolare" description="Utente che viene sostituito" value={principal}
                            expanded={picker==='principal'} excludedId={delegate?.userId} disabled={busy}
                            onExpand={()=>setPicker(picker==='principal'?null:'principal')}
                            onPick={user=>{setPrincipal(user);setPicker(null);setSelectedIds([]);setEligibleQuery('');}}
                            onClear={()=>{setPrincipal(null);setSelectedIds([]);setEligibleQuery('');setPicker('principal');}}/>
                        <FiArrowRight className="hidden self-center text-slate-400 sm:block" aria-hidden="true"/>
                        <DelegationPersonField label="Sostituto" description="Utente che prende in carico le gare" value={delegate}
                            expanded={picker==='delegate'} excludedId={principal?.userId} disabled={busy}
                            onExpand={()=>setPicker(picker==='delegate'?null:'delegate')}
                            onPick={user=>{setDelegate(user);setPicker(null);}}
                            onClear={()=>{setDelegate(null);setPicker('delegate');}}/>
                    </div>
                </section>
                <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700">
                    <h3 className="text-sm font-semibold">2. Periodo di sostituzione</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <FDInput type="datetime-local" label="Inizio" animatedLabel={false} size="sm" fullWidth disabled={busy} value={validFrom} onChange={e=>{setValidFrom(e.currentTarget.value);setError(null);}} error={!!validFrom&&!!toIso&&!!periodError}/>
                        <FDInput type="datetime-local" label="Fine (esclusa)" animatedLabel={false} size="sm" fullWidth disabled={busy} value={validTo} onChange={e=>{setValidTo(e.currentTarget.value);setError(null);}} error={!!validTo&&!!fromIso&&!!periodError}/>
                    </div>
                    <p className="text-xs text-slate-500">La sostituzione termina all'orario indicato. Fuso locale: {Intl.DateTimeFormat().resolvedOptions().timeZone}. Retroattività massima: 24 ore; durata massima: 90 giorni; inizio entro 365 giorni.</p>
                    {validFrom&&validTo&&periodError&&<p role="alert" className="text-xs text-rose-600">{periodError}</p>}
                </section>
                <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700">
                    <h3 className="text-sm font-semibold">3. Gare coinvolte</h3>
                    <FDSelect label="Perimetro della sostituzione" animatedLabel={false} size="sm" fullWidth
                        value={scope} clearable={false} disabled={busy} menuPortal
                        options={[{value:'ALL_ASSIGNED',label:'Tutte le gare assegnate al titolare'},{value:'SELECTED_TENDERS',label:'Solo gare selezionate'}]}
                        onChange={value=>{if((value==='ALL_ASSIGNED'||value==='SELECTED_TENDERS')&&value!==scope){setSelectedIds([]);setScope(value);setEligibleQuery('');}}}/>
                    {scope==='SELECTED_TENDERS'&&(!principal?<p className="text-sm text-slate-500">Seleziona prima il titolare per visualizzare le gare disponibili.</p>:<div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-neutral-700">
                        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">Gare di {principal.displayName}</p><span className="text-xs text-slate-500" aria-live="polite">{selectedIds.length}/32 selezionate</span></div>
                        <FDInput size="sm" fullWidth aria-label="Cerca gare del titolare" value={eligibleQuery} disabled={busy} maxLength={80} onChange={e=>setEligibleQuery(e.currentTarget.value)} placeholder="Numero, titolo, ente"/>
                        {eligibleError&&<p role="alert" className="text-xs text-rose-600">{eligibleError}</p>}
                        {eligibleLoading&&<p role="status" className="text-xs text-slate-500">Caricamento gare…</p>}
                        <div className="max-h-56 space-y-1 overflow-y-auto">{eligible.map(t=><FDCheckbox key={t.tenderId}
                            checked={selectedIds.includes(t.tenderId)} disabled={busy||(!selectedIds.includes(t.tenderId)&&selectedIds.length>=32)}
                            onChange={checked=>setSelectedIds(old=>checked?(old.includes(t.tenderId)||old.length>=32?old:[...old,t.tenderId]):old.filter(id=>id!==t.tenderId))}
                            label={<span className="min-w-0"><span className="block font-medium">Gara #{t.progNum??'—'}</span><span className="block break-words text-xs text-slate-600 dark:text-slate-300">{t.title??'Senza titolo'}</span></span>}/>)}
                            {!eligibleLoading&&!eligibleError&&eligible.length===0&&<p className="py-3 text-xs text-slate-500">Nessuna gara selezionabile nella pagina.</p>}</div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            {eligibleCursor&&<FDButton size="sm" color="neutral" variant="outline" disabled={eligibleLoading||busy} onClick={()=>void fetchEligible(eligibleCursor,true)}>Carica altre gare</FDButton>}
                            {selectedIds.length>0&&<FDButton size="sm" color="neutral" variant="ghost" disabled={busy} onClick={()=>setSelectedIds([])}>Deseleziona tutte ({selectedIds.length})</FDButton>}
                        </div>
                        <p className="text-xs text-slate-500">La selezione viene mantenuta anche cambiando ricerca o pagina. Il server verifica ogni associazione.</p>
                    </div>)}
                </section>
                <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-neutral-700">
                    <h3 className="text-sm font-semibold">4. Motivazione</h3>
                    <FDTextArea label="Motivo della sostituzione" animatedLabel={false} size="sm" fullWidth rows={2} autoResize={false} showCount maxLength={500} disabled={busy} value={reason} onChange={e=>setReason(e.currentTarget.value)} placeholder="Ferie, assenza, copertura temporanea…"/>
                </section>
                {principal&&delegate&&<div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-neutral-800">
                    <h3 className="mb-2 text-xs font-semibold text-slate-500">RIEPILOGO</h3>
                    <div className="flex flex-wrap items-center gap-2 font-medium">{principal.displayName}<FiArrowRight aria-hidden="true"/>{delegate.displayName}</div>
                    {fromIso&&toIso&&<p className="mt-1 text-xs text-slate-500">{friendlyDate(fromIso)} – {friendlyDate(toIso)}</p>}
                    <p className="mt-1 text-xs text-slate-500">{scope==='ALL_ASSIGNED'?'Tutte le gare assegnate':`${selectedIds.length} gare selezionate`}</p>
                </div>}
                {validation&&!(validFrom&&validTo&&validation===periodError)&&<p className="text-xs text-slate-500">{principal&&delegate&&validFrom&&validTo?validation:'Completa persone, periodo, gare e motivazione per registrare la sostituzione.'}</p>}
            </div>}
        </div>
    </FDDialog>;
}

function DelegationPersonField({label,description,value,expanded,excludedId,disabled,onExpand,onPick,onClear}:{
    label:string;description:string;value:TenderUserCandidate|null;expanded:boolean;excludedId?:string;disabled:boolean;
    onExpand:()=>void;onPick:(user:TenderUserCandidate)=>void;onClear:()=>void;
}){
    return <div className="min-w-0 space-y-2">
        <div><h4 className="text-sm font-semibold">{label}</h4><p className="text-xs text-slate-500">{description}</p></div>
        <div className={`rounded-xl border p-3 ${value?'border-blue-300 bg-blue-50/40 dark:border-blue-800 dark:bg-blue-950/20':'border-slate-200 dark:border-neutral-700'}`}>
            {value?<>
                <div className="flex items-center gap-2"><FiCheckCircle className="shrink-0 text-blue-600" aria-hidden="true"/><span className="min-w-0 flex-1 break-words text-sm font-semibold">{value.displayName}</span>
                    <FDButton size="xs" color="neutral" variant="ghost" aria-label={`Rimuovi ${label.toLowerCase()}`} disabled={disabled} icon={<FiX/>} onClick={onClear}/></div>
                {value.username&&<p className="mt-1 break-all text-xs text-slate-500">{value.username}</p>}
                <p className="mt-1 text-xs font-medium text-blue-700 dark:text-blue-300">Selezionato</p>
            </>:<p className="text-sm text-slate-500">Nessun utente selezionato</p>}
            <FDButton size="sm" fullWidth variant="outline" color="neutral" className="mt-2" disabled={disabled} aria-expanded={expanded} onClick={onExpand}>
                {expanded?'Chiudi ricerca':value?`Cambia ${label.toLowerCase()}`:`Seleziona ${label.toLowerCase()}`}
            </FDButton>
            {expanded&&<div className="mt-3"><CandidatePicker exclude={excludedId?[excludedId]:[]} selectedIds={value?[value.userId]:[]} onPick={onPick} onRemoveSelected={onClear} disabled={disabled}/></div>}
        </div>
    </div>;
}
