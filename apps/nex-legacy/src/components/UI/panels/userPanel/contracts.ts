import type { UserPanelTarget, UserPerformancePeriod, UserPerformanceSystem, UserPerformanceProfile, UserPerformanceSummary, UserPortfolioRow, UserPortfolioResponse, UserPortfolioStatus, UserPortfolioSort } from './types';

export class UserPanelError extends Error {
    constructor(readonly status: number, readonly code: string) { super(code); }
}
const invalid = (): never => { throw new UserPanelError(502, 'USER_PANEL_INVALID_RESPONSE'); };
const bad = (): never => { throw new UserPanelError(400, 'USER_PANEL_INVALID_REQUEST'); };
export const record = (v: unknown): Record<string, unknown> | null => v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null;
const obj = (v: unknown) => record(v) ?? invalid();
const text = (v: unknown, max = 500): string => typeof v === 'string' && v.length <= max && !/[\x00-\x1f\x7f]/.test(v) ? v : invalid();
const required = (v: unknown, max = 500): string => { const s = text(v,max); return s.trim() && s === s.trim() ? s : invalid(); };
const nullable = (v: unknown, max = 500) => v === null ? null : text(v,max);
const bool = (v: unknown): boolean => typeof v === 'boolean' ? v : invalid();
const num = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) ? v : invalid();
const count = (v: unknown): number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : invalid();
const optionalNum = (v: unknown): number | null => v === null ? null : num(v);
const array = (v: unknown, max: number): unknown[] => Array.isArray(v) && v.length <= max ? v : invalid();
const unique = <T>(items:T[], key:(v:T)=>string):T[] => new Set(items.map(key)).size === items.length ? items : invalid();
const oneOf = <T extends string>(v: unknown, choices: readonly T[]): T => choices.includes(v as T) ? v as T : invalid();
const objectId = /^[a-f0-9]{24}$/i;
const agent = /^[A-Z0-9][A-Z0-9 _.-]{0,39}$/;
const code = (v: unknown): string => { const s = required(v,40).toUpperCase(); return agent.test(s) ? s : invalid(); };
const codes = (v: unknown) => unique(array(v,500).map(code),x=>x);
const profileId = (v: unknown): string => typeof v === 'string' && objectId.test(v) ? v.toLowerCase() : invalid();
const dateString = (v: unknown): string => { const s=required(v,80); return /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(`${s.slice(0,10)}T00:00:00Z`).toISOString().slice(0,10)===s.slice(0,10) ? s : invalid(); };
const nullableDate = (v: unknown) => v === null ? null : dateString(v);
const imagePath = (v: unknown): string | null => { if(v===null)return null; const s=text(v,2048); return s && !/[\\\s]/.test(s) && !s.startsWith('//') && !/^(?:data|blob|javascript|file):/i.test(s) && (!/^[a-z][a-z0-9+.-]*:/i.test(s)||/^https?:\/\//i.test(s)) ? s : null; };

export type SummaryRequest = { target: UserPanelTarget; system: UserPerformanceSystem; period: UserPerformancePeriod; performanceAgentCode?: string | null };
export type PortfolioRequest = SummaryRequest & { page:number; pageSize:number; status:UserPortfolioStatus; q:string; sort:UserPortfolioSort };
export function normalizeSummaryRequest(input:SummaryRequest): SummaryRequest {
    if (!input || !input.target || !['FOCELDA','ADJ'].includes(input.system) || !['month','quarter','ytd'].includes(input.period)) return bad();
    const t=input.target; let target:UserPanelTarget;
    if(t.kind==='user' && typeof t.userId==='string' && objectId.test(t.userId)) target={kind:'user',userId:t.userId.toLowerCase()};
    else if(t.kind==='agent' && typeof t.agentCode==='string' && agent.test(t.agentCode.trim().toUpperCase())) target={kind:'agent',agentCode:t.agentCode.trim().toUpperCase()};
    else return bad();
    const raw=input.performanceAgentCode; const scope=raw==null?null:typeof raw==='string'?raw.trim().toUpperCase():bad();
    if(scope!==null&&!agent.test(scope))return bad();
    return {target,system:input.system,period:input.period,performanceAgentCode:scope};
}
export function normalizePortfolioRequest(input:PortfolioRequest):PortfolioRequest {
    const base=normalizeSummaryRequest(input);
    if(!Number.isSafeInteger(input.page)||input.page<1||input.page>10000||!Number.isSafeInteger(input.pageSize)||input.pageSize<1||input.pageSize>100||!['all','active','inactive'].includes(input.status)||!['-revenue','revenue','label','-label','-lastMovement','lastMovement'].includes(input.sort)||typeof input.q!=='string'||input.q.length>120||/[\x00-\x1f\x7f]/.test(input.q))return bad();
    return {...base,page:input.page,pageSize:input.pageSize,status:input.status,q:input.q.trim(),sort:input.sort};
}
export function requestKey(input:SummaryRequest):string {const r=normalizeSummaryRequest(input);return JSON.stringify([r.target,r.system,r.period,r.performanceAgentCode]);}
export function readProfile(v:unknown):UserPerformanceProfile {
    const p=obj(v),recapiti=obj(p.recapiti),immagini=obj(p.immagini),state=p.stato===null?null:obj(p.stato);
    const primary=p.primaryAgentCode===null?null:code(p.primaryAgentCode), additional=codes(p.additionalAgentCodes), all=codes(p.agentCodes), selected=p.selectedAgentCode===null?null:code(p.selectedAgentCode);
    const expected=[...(primary?[primary]:[]),...additional];
    if(new Set(expected).size!==expected.length||all.length!==expected.length||expected.some(x=>!all.includes(x))||(selected!==null&&!all.includes(selected)))return invalid();
    const stateCode=state?.codice;
    if(stateCode!=null&&typeof stateCode!=='string'&&typeof stateCode!=='number')return invalid();
    return {id:profileId(p.id),username:required(p.username,200),nome:text(p.nome,200),cognome:text(p.cognome,200),ruolo:p.ruolo==null?null:count(p.ruolo),ruoloNome:nullable(p.ruoloNome??null),ruoloDescrizione:nullable(p.ruoloDescrizione??null),
        stato:state?{codice:stateCode==null?null:typeof stateCode==='number'?num(stateCode):text(stateCode),ultimoAccesso:state.ultimoAccesso==null?null:dateString(state.ultimoAccesso)}:null,
        registrato:nullableDate(p.registrato),disabilitato:bool(p.disabilitato),biografia:p.biografia===null?null:typeof p.biografia==='string'&&p.biografia.length<=20000?p.biografia:invalid(),sede:nullable(p.sede),divisione:nullable(p.divisione),bu:nullable(p.bu),funzione:nullable(p.funzione),divGeo:nullable(p.divGeo),
        recapiti:{cellulare:nullable(recapiti.cellulare,100),interno:nullable(recapiti.interno,100),fissoSede:nullable(recapiti.fissoSede,100)},immagini:{avatar:imagePath(immagini.avatar),cover:imagePath(immagini.cover)},profileType:oneOf(p.profileType,['commercial','buyer','standard']),primaryAgentCode:primary,additionalAgentCodes:additional,agentCodes:all,buyerCodes:codes(p.buyerCodes),selectedAgentCode:selected};
}
const readRow=(v:unknown,masked:boolean):UserPortfolioRow=>{const r=obj(v);return {code:required(r.code,100),label:text(r.label),revenue:num(r.revenue),profit:masked?null:num(r.profit),marginPct:masked?null:num(r.marginPct),documents:count(r.documents),lastMovement:nullableDate(r.lastMovement),active:bool(r.active)};};
const rows=(v:unknown,masked:boolean,max:number)=>unique(array(v,max).map(x=>readRow(x,masked)),r=>r.code);
export function readSummary(v:unknown,input:SummaryRequest,maskCapability:boolean):UserPerformanceSummary {
    const req=normalizeSummaryRequest(input),r=obj(v),profile=readProfile(r.profile), associatedProfiles=unique(array(r.associatedProfiles,500).map(readProfile),p=>p.id), a=obj(r.access),m=obj(r.metadata);
    if(!associatedProfiles.some(p=>p.id===profile.id&&JSON.stringify(p)===JSON.stringify(profile)))return invalid();
    if(req.target.kind==='user'&&(profile.id!==req.target.userId||associatedProfiles.length!==1))return invalid();
    if(req.target.kind==='agent'){const c=req.target.agentCode;if(associatedProfiles.some(p=>!p.agentCodes.includes(c))||(!req.performanceAgentCode&&profile.selectedAgentCode!==null&&profile.selectedAgentCode!==c))return invalid();}
    if(req.performanceAgentCode&&(!profile.agentCodes.includes(req.performanceAgentCode)||profile.selectedAgentCode!==req.performanceAgentCode))return invalid();
    const access={canViewPerformance:a.canViewPerformance===true,canViewBuyerInsights:a.canViewBuyerInsights===true,canViewBuyerAssignments:a.canViewBuyerAssignments===true};
    const marginMasked=maskCapability||m.marginMasked!==false;
    let context:UserPerformanceSummary['context']=null,analytics:UserPerformanceSummary['analytics']=null,buyerInsights:UserPerformanceSummary['buyerInsights']=null;
    if(access.canViewPerformance&&r.context!==null){const c=obj(r.context);if(c.sysInfo!==req.system||c.period!==req.period)return invalid();context={sysInfo:req.system,companyLabel:required(c.companyLabel),period:req.period,from:dateString(c.from),to:dateString(c.to),comparisonFrom:dateString(c.comparisonFrom),comparisonTo:dateString(c.comparisonTo),granularity:oneOf(c.granularity,['day','month']),timezone:required(c.timezone,100)};if(Date.parse(context.from)>Date.parse(context.to)||Date.parse(context.comparisonFrom)>Date.parse(context.comparisonTo))return invalid();}
    if(access.canViewPerformance&&r.analytics!==null){if(!context||!profile.selectedAgentCode)return invalid();const a=obj(r.analytics),k=obj(a.kpis),s=obj(a.series);if(s.granularity!==context.granularity)return invalid();const points=(v:unknown)=>unique(array(v,400).map(x=>{const p=obj(x);return {x:required(p.x,80),y:num(p.y)};}),p=>p.x);analytics={kpis:{revenue:num(k.revenue),previousRevenue:num(k.previousRevenue),revenueDeltaPct:optionalNum(k.revenueDeltaPct),profit:marginMasked?null:num(k.profit),marginPct:marginMasked?null:num(k.marginPct),documents:count(k.documents),avgTicket:optionalNum(k.avgTicket),assignedCustomers:count(k.assignedCustomers),activeCustomers:count(k.activeCustomers),inactiveCustomers:count(k.inactiveCustomers)},series:{granularity:context.granularity,current:points(s.current),previous:points(s.previous)},topCustomers:rows(a.topCustomers,marginMasked,100)};}
    if(access.canViewBuyerAssignments&&r.buyerInsights!==null){const a=obj(obj(r.buyerInsights).assignments);const pairs=(v:unknown)=>unique(array(v,5000).map(x=>{const p=obj(x);return {code:required(p.code,100),label:text(p.label)};}),p=>p.code);buyerInsights={assignments:{brands:unique(array(a.brands,5000).map(x=>required(x)),x=>x),lines:pairs(a.lines),groups:pairs(a.groups)}};}
    return {profile,associatedProfiles,access,context,analytics,buyerInsights,warnings:array(r.warnings,100).map(x=>text(x,1000)),metadata:{generatedAt:dateString(m.generatedAt),partial:bool(m.partial),marginMasked}};
}
export function readPortfolio(v:unknown,input:PortfolioRequest,maskCapability:boolean):UserPortfolioResponse {
    const req=normalizePortfolioRequest(input),r=obj(v),total=count(r.total),marginMasked=maskCapability||record(r.metadata)?.marginMasked!==false,items=rows(r.items,marginMasked,req.pageSize),hasMore=bool(r.hasMore);
    if(r.page!==req.page||r.pageSize!==req.pageSize||items.length>Math.max(0,total-(req.page-1)*req.pageSize)||hasMore!==(req.page*req.pageSize<total)|| (hasMore&&items.length!==req.pageSize)||items.some(x=>req.status!=='all'&&x.active!==(req.status==='active')))return invalid();
    return {items,page:req.page,pageSize:req.pageSize,total,hasMore,marginMasked};
}
