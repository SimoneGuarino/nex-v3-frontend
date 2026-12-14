/** PR-11: explicit 4-eyes grants and initial assignment. No local fake approvals. */
import React,{useEffect,useState} from 'react';
import {v4 as uuidv4} from 'uuid';
import { FDDialog } from '@nex/fd-ui';
import {CandidatePicker} from './TenderTeamPanel';
import {useAuthz} from 'authz/useAuthz';
import {assignInitialTenderTeam,getOrgGrantRevision,listMyOrgRequests,listOrgGrants,listOrgRequests,proposeOrgGrant,reviewOrgRequest,OrganizationHttpError,
  type OrgScopes,type OrgGrant,type OrgRequest} from '../../fetchData/tenderOrganizationApi';
const input='w-full rounded-lg border nex-op-field-border nex-op-panel-surface nex-op-text p-2 text-sm nex-op-collab-field-focus nex-op-focus nex-op-collab-placeholder';
const btn='rounded-lg border nex-op-field-border px-3 py-2 text-sm font-semibold disabled:opacity-40 nex-op-focus';
const oid=/^[0-9a-f]{24}$/;
const deps=(s:string)=>[...new Set(s.split(',').map(x=>x.trim()).filter(Boolean))];
const errorText=(error:unknown)=>error instanceof OrganizationHttpError?
  error.status===403?'Non autorizzato. La concessione richiede capability organizzative distinte.':
  error.status===409?'Richiesta o revisione non più valida. Aggiorna la schermata.':
  error.status===503?'Servizio di autorizzazione non disponibile. Nessuna modifica confermata.':
  error.code:'Operazione non riuscita. Nessun dato è stato aggiornato localmente.';
export function TenderOrganizationPanel({open,onClose}:{open:boolean;onClose:()=>void}){
 const {hasCap,isReady}=useAuthz();
 const canRequest=isReady&&hasCap('mepa.tenders.org.request');
 const canApprove=isReady&&hasCap('mepa.tenders.org.approve');
 const canAssign=isReady&&hasCap('mepa.tenders.manageAssignments');
 const [tab,setTab]=useState<'GRANTS'|'ASSIGN'>('GRANTS');
 const [requests,setRequests]=useState<OrgRequest[]>([]),[grants,setGrants]=useState<OrgGrant[]>([]);
 const [grantRevisions,setGrantRevisions]=useState<Record<string,number>>({});
 const [loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [action,setAction]=useState<'GRANT'|'REVOKE'>('GRANT');
 const [userId,setUserId]=useState(''),[visible,setVisible]=useState('gare'),[managed,setManaged]=useState(''),[members,setMembers]=useState('gare');
 const [reason,setReason]=useState(''),[expiration,setExpiration]=useState('');
 const [tenderId,setTenderId]=useState(''),[dept,setDept]=useState('gare'),[responsible,setResponsible]=useState(''),[participantIds,setParticipantIds]=useState(''),[assignmentReason,setAssignmentReason]=useState('');
 const [retry,setRetry]=useState<{fingerprint:string;key:string}|null>(null);
 const [assignRetry,setAssignRetry]=useState<{fingerprint:string;key:string}|null>(null);
 async function refresh(){
  setMessage('');setLoaded(false);
  if(!canApprove){if(canRequest){try{setRequests(await listMyOrgRequests());setLoaded(true);}catch(e){setMessage(errorText(e));setLoaded(false);}}else setLoaded(true);return;}
  try{const [r,g]=await Promise.all([listOrgRequests(),listOrgGrants()]);
   if(!Array.isArray(r)||!Array.isArray(g))throw Error('Invalid organization response');
   setRequests(r);setGrants(g);setLoaded(true);
  }catch(e){setMessage(errorText(e));setLoaded(false);}
 }
 useEffect(()=>{if(open){void refresh();}},[open,canApprove]);
 const latest=grants.find(g=>g._id===userId);
 const targetRevision=grantRevisions[userId]??latest?.grantRevision;
 async function run(work:()=>Promise<unknown>,success:string){setBusy(true);setMessage('');
   try{await work();setMessage(success);await refresh();setMessage(success);}catch(e){setMessage(errorText(e));}finally{setBusy(false);}}
 const submitGrant=()=>{
  const scopes:OrgScopes={visibleDepartmentIds:deps(visible),managedDepartmentIds:deps(managed),memberDepartmentIds:deps(members)};
  if(targetRevision===undefined){setMessage('Verifica prima la revisione del grant.');return;}
  if(!oid.test(userId)||reason.trim().length<10||(!expiration&&action==='GRANT')){setMessage('Controlla ID utente, motivazione e scadenza.');return;}
  const parsed=expiration?new Date(expiration):null;
  if(action==='GRANT'&&(!parsed||!Number.isFinite(parsed.valueOf()))){setMessage('Scadenza non valida.');return;}
  const expiry=parsed?.toISOString()??null;
  const change={action,targetUserId:userId,expectedGrantRevision:targetRevision??0,reason,scopes:action==='GRANT'?scopes:null,expiresAt:action==='GRANT'?expiry:null};
  const fingerprint=JSON.stringify(change);const key=retry?.fingerprint===fingerprint?retry.key:uuidv4();setRetry({fingerprint,key});
  void run(()=>proposeOrgGrant(change,key),'Richiesta inviata. La concessione richiede un secondo approvatore.');
 };
 const submitAssignment=()=>{
  if(!oid.test(tenderId)||!oid.test(responsible)||assignmentReason.trim().length<10){setMessage('Controlla ID gara, responsabile e motivazione.');return;}
  const draft={departmentId:dept,responsibleUserId:responsible,participantUserIds:deps(participantIds),expectedAssignmentRevision:0 as const,reason:assignmentReason};
  const fingerprint=JSON.stringify(draft)+tenderId;const key=assignRetry?.fingerprint===fingerprint?assignRetry.key:uuidv4();setAssignRetry({fingerprint,key});
  const input={...draft,idempotencyKey:key};
  void run(()=>assignInitialTenderTeam(tenderId,input),'Team iniziale assegnato e registrato nel journal M2.');
 };
 return <FDDialog open={open} onClose={onClose} title="Amministrazione Gare — Reparti e responsabilità" size="3xl" hideActions>
  <div className="space-y-4 text-sm nex-op-text">
   <p className="rounded-lg border nex-op-border p-3 text-xs">Le autorizzazioni organizzative richiedono due operatori distinti. Nessuna approvazione viene concessa dal browser; la prima assegnazione richiede reparto e utenti già autorizzati nel registro.</p>
   <div className="flex gap-2"><button className={btn} onClick={()=>setTab('GRANTS')}>Autorizzazioni di reparto</button><button className={btn} onClick={()=>setTab('ASSIGN')}>Prima assegnazione gara</button><button className={btn} onClick={()=>void refresh()}>Aggiorna</button></div>
   {message&&<p role="status" className="rounded-lg border nex-op-border p-2">{message}</p>}
   {tab==='GRANTS'?<div className="space-y-4">
    {canRequest?<section className="space-y-2 rounded-xl border nex-op-border p-3">
     <h3 className="font-bold">Richiedi concessione o revoca</h3>
     <div className="flex gap-2"><select className={input} value={action} onChange={e=>setAction(e.target.value as 'GRANT'|'REVOKE')}><option value="GRANT">Concessione</option><option value="REVOKE">Revoca</option></select>
      <input className={input} value={userId} onChange={e=>setUserId(e.target.value.trim())} placeholder="ID utente (24 caratteri)"/></div>
     <CandidatePicker onPick={u=>setUserId(u.userId)} />
     <button className={btn} disabled={busy||!oid.test(userId)} onClick={()=>void run(async()=>{const r=await getOrgGrantRevision(userId);setGrantRevisions(prev=>({...prev,[r.targetUserId]:r.grantRevision}));},'Revisione del grant verificata.')}>Verifica revisione grant</button>
     {action==='GRANT'&&<><label className="block">Reparti visibili<input className={input} value={visible} onChange={e=>setVisible(e.target.value)} placeholder="gare"/></label>
      <label className="block">Reparti amministrati<input className={input} value={managed} onChange={e=>setManaged(e.target.value)} placeholder="gare"/></label>
      <label className="block">Appartenenza a reparti<input className={input} value={members} onChange={e=>setMembers(e.target.value)} placeholder="gare"/></label>
      <label className="block">Scadenza<input className={input} type="datetime-local" value={expiration} onChange={e=>setExpiration(e.target.value)}/></label></>}
     <textarea className={input} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motivazione organizzativa (almeno 10 caratteri)"/>
     <p className="text-xs">Revisione grant rilevata: {targetRevision===undefined?'non verificata':targetRevision}. Verifica la revisione prima di inviare.</p>
     <button disabled={busy} className={btn} onClick={submitGrant}>Invia richiesta per seconda approvazione</button>
    </section>:<p>Non possiedi la capability per richiedere grant organizzativi.</p>}
    {(canApprove||canRequest)&&<section className="space-y-2 rounded-xl border nex-op-border p-3"><h3 className="font-bold">{canApprove?'Richieste da esaminare':'Le mie richieste'}</h3>
     {!loaded?<p>Registro non disponibile o caricamento in corso.</p>:requests.length===0?<p>Nessuna richiesta.</p>:requests.map(r=><div className="flex flex-wrap items-center justify-between gap-3 border-b nex-op-border py-2" key={r._id}>
       <div><b>{r.action}</b> · {r.targetUserId}<p className="text-xs">{r.status} · proposta da {r.requesterId} · {r.reason}</p></div>
       {r.status==='PENDING'&&canApprove&&<div className="flex gap-2"><button disabled={busy} className={btn} onClick={()=>void run(()=>reviewOrgRequest(r._id,'approve'),'Richiesta approvata.')}>Approva</button><button disabled={busy} className={btn} onClick={()=>void run(()=>reviewOrgRequest(r._id,'reject'),'Richiesta respinta.')}>Respinge</button></div>}
      </div>)}
     {canApprove&&<><h3 className="font-bold">Grant registrati</h3>{grants.map(g=><div key={g._id} className="border-b nex-op-border py-1 text-xs">{g._id} · {g.status} · rev. {g.grantRevision} · amministrati: {g.managedDepartmentIds.join(', ')}</div>)}</>}
    </section>}
   </div>:<section className="space-y-2 rounded-xl border nex-op-border p-3"><h3 className="font-bold">Assegna una gara ancora non assegnata</h3>
    <p className="text-xs">Richiede capability manageAssignments, grant approvato sul reparto e membership attiva del responsabile. È ammessa solo la revisione iniziale 0.</p>
    <input className={input} value={tenderId} onChange={e=>setTenderId(e.target.value.trim())} placeholder="ID gara"/>
    <input className={input} value={dept} onChange={e=>setDept(e.target.value.trim())} placeholder="ID reparto"/>
    <input className={input} value={responsible} onChange={e=>setResponsible(e.target.value.trim())} placeholder="ID responsabile"/>
    <CandidatePicker onPick={u=>setResponsible(u.userId)} />
    <input className={input} value={participantIds} onChange={e=>setParticipantIds(e.target.value)} placeholder="Partecipanti: ID separati da virgole"/>
    <CandidatePicker exclude={deps(participantIds).concat(responsible)} onPick={u=>setParticipantIds(x=>deps(x).concat(u.userId).join(','))} />
    <textarea className={input} value={assignmentReason} onChange={e=>setAssignmentReason(e.target.value)} placeholder="Motivazione (almeno 10 caratteri)"/>
    <button className={btn} disabled={!canAssign||busy} onClick={submitAssignment}>Conferma prima assegnazione</button>
    {!canAssign&&<p className="text-xs">Non disponi dell'autorizzazione per le prime assegnazioni.</p>}
   </section>}
  </div>
 </FDDialog>;
}
