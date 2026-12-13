import React, { useId, useState, useRef } from "react";
import { FiChevronDown } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import type { MepaTimelineExperienceEvent, MepaTimelineExperienceReadModel, MepaTemporalPlanInput } from "../../domain/timeline.types";
import { buildTimelinePlanSubmission, getTimelinePlanReferenceEvents } from "./timelinePlanning";
import { humanizeCode, formatTimelineWindow } from "./timeline.utils";
const Chevron = FiChevronDown as React.FC<{ className?: string }>;
const anchorLabels:Record<string,string>={DELIVERY_COMPLETED:"Completamento della consegna",ACCEPTANCE_REQUESTED:"Richiesta di collaudo o accettazione",ACCEPTANCE_COMPLETED:"Completamento del collaudo o accettazione"};
export function TimelinePlanningForm({event,timeline,disabled,saving,blockReason,onSubmit}:{event:MepaTimelineExperienceEvent;timeline:MepaTimelineExperienceReadModel;disabled:boolean;saving:boolean;blockReason:string|null;onSubmit:(plan:MepaTemporalPlanInput)=>Promise<boolean>}) {
    const id=useId(); const [expanded,setExpanded]=useState(false);
    const previous=event.planning;
    const [mode,setMode]=useState<"DATE"|"EVENT">(previous?.referenceType??"DATE");
    const [date,setDate]=useState(previous?.referenceDate??"");
    const [linked,setLinked]=useState(previous?.referenceEventId??"");
    const [certainty,setCertainty]=useState<"PLANNED"|"OCCURRED">(previous?.referenceCertainty??"PLANNED");
    const [calendar,setCalendar]=useState<"NATURAL_DAY"|"BUSINESS_DAY"|"">(previous?.calendar??"");
    const [note,setNote]=useState(previous?.note??"");
    const [condition,setCondition]=useState(Boolean(previous?.conditionAcknowledged));
    const [localSaving,setLocalSaving]=useState(false); const pending=useRef(false);
    const [feedback,setFeedback]=useState<string|null>(null);
    const semantics=event.temporalSemantics!;
    const anchor=semantics.anchor.anchorKey??semantics.anchor.expectedAnchorKeys[0];
    const precise=["HOUR","MINUTE"].includes(semantics.duration?.unit??"");
    const chooseCalendar=semantics.duration?.calendar==="UNSPECIFIED"&&semantics.duration.unit==="DAY";
    const references=getTimelinePlanReferenceEvents(event,timeline.currentEvents);
    const locked=disabled||saving||localSaving;
    const plan:MepaTemporalPlanInput={action:"SAVE",eventId:event.eventId,expectedRevision:event.planningRevision??0,referenceType:mode,...(mode==="DATE"?{referenceDate:date.trim()}:{referenceEventId:linked}),referenceCertainty:certainty,...(chooseCalendar&&calendar?{calendar}:{}),note:note.trim(),conditionAcknowledged:condition};
    const valid=Boolean(buildTimelinePlanSubmission(timeline,event,plan));
    const submit=async(input:MepaTemporalPlanInput)=>{if(pending.current||locked||blockReason)return;pending.current=true;setLocalSaving(true);setFeedback(null);try{if(await onSubmit(input))setExpanded(false);else setFeedback("Salvataggio non confermato. Controlla l'errore e aggiorna i dati.");}catch{setFeedback("Salvataggio non riuscito.");}finally{pending.current=false;setLocalSaving(false);}};
    return <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-neutral-900">
        <h4><button id={`${id}-trigger`} type="button" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 dark:text-white dark:hover:bg-neutral-800"><span>{previous?"Gestisci pianificazione":"Pianifica sul calendario"}</span><Chevron className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${expanded?"rotate-180":""}`}/></button></h4>
        <div id={id} role="region" aria-labelledby={`${id}-trigger`} hidden={!expanded}>
            {expanded?<div className="space-y-3 border-t border-slate-200 p-3 dark:border-neutral-800">
                <p className="text-[11px] leading-5 text-slate-600 dark:text-neutral-300">Riferimento richiesto: <strong>{anchorLabels[anchor]??humanizeCode(anchor)}</strong>. Verifica la relazione con la fonte prima di pianificare. Le date inserite non diventano scadenze ufficiali della gara.</p>
                {semantics.duration?.qualifier==="MINIMUM"?<p className="text-[11px] text-slate-500">La fine della finestra indica la soglia minima, non una scadenza massima.</p>:null}
                {previous?.status==="APPLIED"?<p className="text-xs font-semibold text-sky-700 dark:text-sky-300">{formatTimelineWindow(event)} · Pianificazione interna</p>:null}
                {previous?.status==="REFERENCE_UNAVAILABLE"?<p role="status" className="text-xs text-amber-700 dark:text-amber-300">Riferimento non più utilizzabile. Correggi o rimuovi la pianificazione.</p>:null}
                {blockReason?<p role="status" className="text-xs text-amber-700 dark:text-amber-300">{blockReason}</p>:null}
                <FDSelect label="Riferimento" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={mode} options={[{value:"DATE",label:"Inserisci una data"},{value:"EVENT",label:"Collega evento esistente"}]} disabled={locked} clearable={false} menuPortal onChange={v=>{if(v==="DATE"||v==="EVENT")setMode(v);}} />
                {mode==="DATE"?<FDInput label={precise?"Data e ora di riferimento (ISO con fuso)":"Data di riferimento"} type={precise?"text":"date"} animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={date} disabled={locked} onChange={e=>setDate(e.target.value)} placeholder={precise?"2026-12-01T09:00:00+01:00":undefined}/>:<FDSelect label="Evento di riferimento" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={linked} options={references.map(e=>({value:e.eventId,label:`${e.title} · ${formatTimelineWindow(e)}`}))} disabled={locked} menuPortal searchable clearable={false} onChange={v=>setLinked(typeof v==="string"?v:"")} />}
                {mode==="EVENT"&&!references.length?<p className="text-[11px] text-slate-500">Nessun evento puntuale compatibile. Inserisci una data manuale.</p>:null}
                <FDSelect label="Natura del riferimento" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={certainty} options={[{value:"PLANNED",label:"Data prevista"},{value:"OCCURRED",label:"Evento avvenuto (dichiarato)"}]} disabled={locked} clearable={false} menuPortal onChange={v=>{if(v==="PLANNED"||v==="OCCURRED")setCertainty(v);}}/>
                {chooseCalendar?<FDSelect label="Regola di calcolo" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={calendar} options={[{value:"NATURAL_DAY",label:"Giorni naturali"},{value:"BUSINESS_DAY",label:"Giorni lavorativi"}]} disabled={locked} clearable={false} menuPortal onChange={v=>{if(v==="NATURAL_DAY"||v==="BUSINESS_DAY")setCalendar(v);}}/>:null}
                {semantics.applicability.conditional?<FDSelect label="Condizione di applicabilità" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" value={condition?"YES":"NO"} options={[{value:"NO",label:"Da verificare"},{value:"YES",label:"Considerata nella pianificazione"}]} disabled={locked} clearable={false} menuPortal onChange={v=>setCondition(v==="YES")}/>:null}
                <FDTextArea label="Motivazione del riferimento" animatedLabel={false} fullWidth size="sm" radius="xl" color="light" rows={3} maxLength={2000} value={note} disabled={locked} onChange={e=>setNote(e.target.value)} placeholder="Indica il riferimento e la motivazione della scelta." />
                {feedback?<p role="alert" className="text-xs text-amber-700 dark:text-amber-300">{feedback}</p>:null}
                <div className="flex flex-wrap gap-2"><FDButton variant="solid" color="primary" size="xs" radius="xl" type="button" loading={locked&&localSaving} disabled={locked||Boolean(blockReason)||!valid} onClick={()=>void submit(plan)}>Salva pianificazione</FDButton>{previous?<FDButton variant="outline" color="neutral" size="xs" radius="xl" type="button" disabled={locked||Boolean(blockReason)} onClick={()=>void submit({action:"REMOVE",eventId:event.eventId,expectedRevision:event.planningRevision??0})}>Rimuovi pianificazione</FDButton>:null}</div>
                <p className="text-[10px] leading-4 text-slate-500">Il backend calcola la finestra usando la durata e la policy temporale. Nessuna nuova elaborazione AI.</p>
            </div>:null}
        </div>
    </section>;
}
