import { toApiDateStart, toApiDateExclusiveEnd, ANALYTICS_TIMEZONE } from 'layouts/quotazioni/utils/analytics';
import type { UserPerformancePeriod, UserPerformanceSummary } from './types';
import { UserPanelError, record } from './contracts';
import type { SummarySeriesItem } from 'layouts/quotazioni/types/analytics';
export type BuyerRequest = { from:string; to:string; granularity:'day'|'week'|'month'; buyerCodes:string[] };
/** Periods are civil dates in the business timezone, not the browser timezone. */
export function buildBuyerRequest(summary:UserPerformanceSummary,period:UserPerformancePeriod,now=new Date()):BuyerRequest {
    if(summary.access.canViewBuyerInsights!==true||!summary.profile.buyerCodes.length||!['month','quarter','ytd'].includes(period)||!Number.isFinite(now.getTime()))throw new UserPanelError(403,'USER_PANEL_BUYER_DENIED');
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:ANALYTICS_TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
    const year=parts.find(p=>p.type==='year')!.value,month=Number(parts.find(p=>p.type==='month')!.value),day=parts.find(p=>p.type==='day')!.value;
    const startMonth=period==='month'?month:period==='quarter'?Math.floor((month-1)/3)*3+1:1;
    const pad=(m:number)=>String(m).padStart(2,'0');
    const from=toApiDateStart(`${year}-${pad(startMonth)}-01`),to=toApiDateExclusiveEnd(`${year}-${pad(month)}-${day}`);
    if(!from||!to)throw new UserPanelError(400,'USER_PANEL_INVALID_PERIOD');
    return {from,to,granularity:period==='month'?'day':period==='quarter'?'week':'month',buyerCodes:[...summary.profile.buyerCodes].sort()};
}
export function buyerParams(request:BuyerRequest):URLSearchParams {
    const q=new URLSearchParams({from:request.from,to:request.to,granularity:request.granularity,profile:'core'});for(const code of request.buyerCodes)q.append('buyerCode[]',code);return q;
}
export type BuyerReadModel = {
    period:BuyerRequest; funnel:{createdQuotes:number;okQuotes:number;closedQuotes:number;winRate:number}; values:{quotedValue:number;wonQuotedValue:number;linkedWonRows:number};
    series:SummarySeriesItem[]; highestQuotation:null|{title:string;progNum:number|null;customerLabel:string;createdAt:string;quotedValue:number};
};
export function readBuyerAnalytics(value:unknown,request:BuyerRequest):BuyerReadModel {
    const invalid=():never=>{throw new UserPanelError(502,'USER_PANEL_INVALID_BUYER_RESPONSE');},obj=(v:unknown)=>record(v)??invalid(),num=(v:unknown):number=>typeof v==='number'&&Number.isFinite(v)?v:invalid(),count=(v:unknown)=>{const n=num(v);return Number.isSafeInteger(n)&&n>=0?n:invalid();},txt=(v:unknown,max=500):string=>typeof v==='string'&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v)?v:invalid();
    const r=obj(value),p=obj(r.period),f=obj(r.filters),funnel=obj(r.funnel),values=obj(r.values);
    const boundary=(v:unknown,end:boolean)=>typeof v!=='string'?NaN:/^\d{4}-\d{2}-\d{2}$/.test(v)?Date.parse((end?toApiDateExclusiveEnd(v):toApiDateStart(v))??''):Date.parse(v);
    if(boundary(p.from,false)!==Date.parse(request.from)||boundary(p.to,true)!==Date.parse(request.to)||p.granularity!==request.granularity||p.timezone!==ANALYTICS_TIMEZONE||!Array.isArray(f.buyerCodes)||JSON.stringify([...f.buyerCodes].sort())!==JSON.stringify(request.buyerCodes)||['tipologie','agentIds','customerCodes','brands'].some(k=>!Array.isArray(f[k])||(f[k] as unknown[]).length!==0))return invalid();
    const created=(r:Record<string,unknown>)=>count(r.officialCreatedQuotes??r.createdQuotes);
    if(!Array.isArray(r.series)||r.series.length>400)return invalid();
    const series=r.series.map((v:unknown)=>{const s=obj(v);return {bucket:txt(s.bucket,80),createdQuotes:created(s),okQuotes:count(s.okQuotes),koQuotes:count(s.koQuotes),annullate:count(s.annullate),pendingQuotes:count(s.pendingQuotes),quotedValue:num(s.quotedValue),wonQuotedValue:num(s.wonQuotedValue),linkedQuotedValue:num(s.linkedQuotedValue),linkedWonRows:count(s.linkedWonRows)};});
    if(new Set(series.map(x=>x.bucket)).size!==series.length||series.some(x=>!x.bucket))return invalid();
    const h=obj(r.highlights).highestQuotation;let highestQuotation:BuyerReadModel['highestQuotation']=null;
    if(h!==null){const x=obj(h),createdAt=txt(x.createdAt,80);if((x.buyerCode!=null&&(typeof x.buyerCode!=='string'||!request.buyerCodes.includes(x.buyerCode)))||!Number.isFinite(Date.parse(createdAt)))return invalid();highestQuotation={title:txt(x.title),progNum:x.progNum===null?null:count(x.progNum),customerLabel:txt(x.customerLabel),createdAt,quotedValue:num(x.quotedValue)};}
    return {period:{...request,buyerCodes:[...request.buyerCodes]},funnel:{createdQuotes:created(funnel),okQuotes:count(funnel.okQuotes),closedQuotes:count(funnel.closedQuotes),winRate:num(funnel.winRate)},values:{quotedValue:num(values.quotedValue),wonQuotedValue:num(values.wonQuotedValue),linkedWonRows:count(values.linkedWonRows)},series,highestQuotation};
}
