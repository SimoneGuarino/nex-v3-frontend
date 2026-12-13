import React from 'react';
import type { UserPerformanceProfile } from './types';
import { agentOptions,profileEmail,profileImageUrl } from './presentation';

function ProfileImage({url,alt,className}:{url?:string;alt:string;className:string}) {
    const [failed,setFailed]=React.useState(false);
    if(!url||failed)return null;
    return <img src={url} alt={alt} className={className} referrerPolicy="no-referrer" onError={()=>setFailed(true)} />;
}
export function UserProfileOverview({profile,canSelect,onAgent,onBuyer,buyerSelected,agentSelected}:{profile:UserPerformanceProfile;canSelect:boolean;onAgent:(code:string)=>void;onBuyer?:()=>void;buyerSelected:boolean;agentSelected:boolean}) {
    const origin=typeof window==='undefined'?'':window.location.origin,base=String(import.meta.env.VITE_API_USERS??'');
    const avatar=profileImageUrl(profile.immagini.avatar,base,origin),cover=profileImageUrl(profile.immagini.cover,base,origin),email=profileEmail(profile.username);
    const name=`${profile.nome} ${profile.cognome}`.trim();
    const status=profile.disabilitato?'Disabilitato':String(profile.stato?.codice??'Stato non disponibile');
    const contacts:Array<[string,string|null|undefined]>=[['Email / Username',profile.username],['Interno',profile.recapiti.interno],['Telefono sede',profile.recapiti.fissoSede],['Cellulare aziendale',profile.recapiti.cellulare],['Sede',profile.sede],['Divisione',profile.divisione],['Funzione',profile.funzione],['BU',profile.bu],['Area geografica',profile.divGeo],['Registrazione',profile.registrato],['Ultimo accesso',profile.stato?.ultimoAccesso]];
    return <section className="rounded-xl border border-neutral-300 dark:border-neutral-700 overflow-hidden">
        <div className="relative h-32 bg-gradient-to-br from-indigo-700 to-sky-500"><ProfileImage key={cover??'cover'} url={cover} alt="" className="absolute inset-0 w-full h-full object-cover"/></div>
        <div className="relative p-4 space-y-3">
            <div className="relative -mt-12 h-20 w-20 rounded-full border-4 border-white dark:border-neutral-800 bg-indigo-600 text-white overflow-hidden flex items-center justify-center font-bold text-xl">
                {(profile.nome[0]??'')+(profile.cognome[0]??'')||'?'}<ProfileImage key={avatar??'avatar'} url={avatar} alt={`Foto profilo di ${name}`} className="absolute inset-0 w-full h-full object-cover"/>
            </div>
            <div className="flex flex-wrap gap-2 justify-between items-start"><div><h3 className="text-xl font-semibold">{name}</h3><p>{profile.ruoloNome??profile.profileType}{profile.ruoloDescrizione?` · ${profile.ruoloDescrizione}`:''}</p></div><span className="rounded-full border px-3 py-1 text-xs">{status}</span></div>
            <div className="flex flex-wrap gap-2">{agentOptions(profile).map(({code,label})=>{const selected=agentSelected&&profile.selectedAgentCode===code;return canSelect?<button type="button" key={code} aria-pressed={selected} className="rounded-full border px-3 py-1 text-sm" onClick={()=>onAgent(code)}>{label}: {code}{selected?' · dati mostrati':''}</button>:<span key={code} className="rounded-full border px-3 py-1 text-sm">{label}: {code}</span>;})}
            {profile.buyerCodes.map(code=>onBuyer?<button type="button" key={code} aria-pressed={buyerSelected} className="rounded-full border px-3 py-1 text-sm" onClick={onBuyer}>Buyer: {code}{buyerSelected?' · dati mostrati':''}</button>:<span key={code} className="rounded-full border px-3 py-1 text-sm">Buyer: {code}</span>)}</div>
            {profile.biografia&&<p className="whitespace-pre-wrap break-words">{profile.biografia}</p>}
            <h4 className="font-semibold">Informazioni utente</h4><dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">{contacts.map(([label,value])=><div key={label}><dt className="opacity-70 text-xs">{label}</dt><dd className="break-words">{label==='Email / Username'&&email?<a className="underline" href={email}>{value}</a>:value||'—'}</dd></div>)}</dl>
        </div>
    </section>;
}
