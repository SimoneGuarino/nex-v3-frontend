import { normalizeSummaryRequest, type SummaryRequest } from './contracts';
import type { UserPanelTarget, UserPerformanceSystem, UserPerformanceSummary } from './types';
export type UserPanelOpenRequest={target:UserPanelTarget;sourceLabel?:string;sourceKey?:string;initialSystem?:UserPerformanceSystem};
export function normalizeOpenRequest(input:UserPanelOpenRequest):UserPanelOpenRequest|null {
    try {const r=normalizeSummaryRequest({target:input.target,system:input.initialSystem??'FOCELDA',period:'ytd'});const label=(v:unknown)=>typeof v==='string'&&v.length<=250&&!/[\x00-\x1f\x7f]/.test(v)?v:undefined;return {target:r.target,initialSystem:r.system,sourceLabel:label(input.sourceLabel),sourceKey:label(input.sourceKey)};}catch{return null;}
}
export function panelScope(token:string|undefined,scopeKey:string|undefined,route:string,tourOpen:boolean):string|null {return token&&scopeKey&&!tourOpen?JSON.stringify([token,scopeKey,route]):null;}
export function initialSummaryRequest(open:UserPanelOpenRequest):SummaryRequest {return normalizeSummaryRequest({target:open.target,system:open.initialSystem??'FOCELDA',period:'ytd'});}
export function customerSystem(body:Record<string,unknown>|null|undefined):UserPerformanceSystem {return body?.cmp===1||body?.cmp==='1'?'ADJ':'FOCELDA';}
export function panelSections(summary:UserPerformanceSummary,req:SummaryRequest){return {performance:summary.access.canViewPerformance===true&&!!summary.analytics&&!!summary.context,portfolio:summary.access.canViewPerformance===true&&!!summary.analytics&&!!summary.context&&!summary.metadata.partial,buyer:summary.access.canViewBuyerInsights===true&&req.target.kind==='user'&&summary.profile.buyerCodes.length>0&&!summary.metadata.partial,assignments:summary.access.canViewBuyerAssignments===true&&!!summary.buyerInsights};}
export function canSelectAgent(summary:UserPerformanceSummary,code:string){return !summary.metadata.partial&&summary.access.canViewPerformance===true&&summary.profile.agentCodes.includes(code);}
export function canSelectAssociated(summary:UserPerformanceSummary,req:SummaryRequest,id:string){return !summary.metadata.partial&&req.target.kind==='agent'&&summary.associatedProfiles.some(p=>p.id===id);}
export const displayNumber=(v:number|null|undefined,style:'currency'|'decimal'|'percent'='decimal')=>v==null||!Number.isFinite(v)?'—':style==='percent'?`${new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(v)}%`:new Intl.NumberFormat('it-IT',style==='currency'?{style:'currency',currency:'EUR'}:{maximumFractionDigits:2}).format(v);
