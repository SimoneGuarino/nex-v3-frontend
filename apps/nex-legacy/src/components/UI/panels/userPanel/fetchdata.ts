import { getAuthToken } from 'utils/auth/authToken';
import type { UserPanelAccess } from './access';
import type { UserPerformanceSummary, UserPerformancePeriod } from './types';
import { UserPanelError, normalizeSummaryRequest, normalizePortfolioRequest, requestKey, readSummary, readPortfolio, type SummaryRequest, type PortfolioRequest } from './contracts';
import { buildBuyerRequest, buyerParams, readBuyerAnalytics } from './buyer';

export type UserPanelReadContext={access:UserPanelAccess;token:string;signal:AbortSignal;isCurrent:()=>boolean};
const baseUrl=(base:string):string=>{
    if(!base||/[\\?#\s]/.test(base)||(!/^https?:\/\//i.test(base)&&!/^\/(?!\/)/.test(base)))throw new UserPanelError(503,'USER_PANEL_BASE_UNAVAILABLE');
    try{const u=new URL(base,'https://nex.invalid');if(u.username||u.password||!u.hostname||!['https:','http:'].includes(u.protocol))throw Error();}catch{throw new UserPanelError(503,'USER_PANEL_BASE_UNAVAILABLE');}
    return base.replace(/\/+$/,'');
};
export function buildUserPerformanceUrl(input:SummaryRequest|PortfolioRequest,kind:'summary'|'customers',base=String(import.meta.env.VITE_API_STOCKS??'').trim()):string {
    if(kind!=='summary'&&kind!=='customers')throw new UserPanelError(400,'USER_PANEL_INVALID_REQUEST');
    const r=kind==='customers'?normalizePortfolioRequest(input as PortfolioRequest):normalizeSummaryRequest(input),t=r.target,q=new URLSearchParams({sysInfo:r.system,period:r.period});
    if(kind==='customers'){const p=r as PortfolioRequest;q.set('page',String(p.page));q.set('pageSize',String(p.pageSize));q.set('status',p.status);q.set('sort',p.sort);if(p.q)q.set('q',p.q);}
    if(r.performanceAgentCode)q.set('performanceAgentCode',r.performanceAgentCode);
    return `${baseUrl(base)}/fatturati/user-performance/${t.kind==='user'?'by-user':'by-agent'}/${encodeURIComponent(t.kind==='user'?t.userId:t.agentCode)}/${kind}?${q}`;
}
function current(ctx:UserPanelReadContext){if(!ctx.access?.scopeKey)throw new UserPanelError(403,'USER_PANEL_SCOPE_DENIED');if(!ctx.token)throw new UserPanelError(401,'USER_PANEL_AUTH_REQUIRED');if(ctx.signal.aborted||!ctx.isCurrent()||getAuthToken()!==ctx.token)throw new DOMException('User panel request obsolete','AbortError');}
async function read(url:string,ctx:UserPanelReadContext):Promise<unknown>{
    current(ctx);const controller=new AbortController(),abort=()=>controller.abort();let timedOut=false;const check=()=>{current(ctx);if(timedOut)throw new UserPanelError(504,'USER_PANEL_TIMEOUT');};
    ctx.signal.addEventListener('abort',abort,{once:true});const timer=setTimeout(()=>{timedOut=true;abort();},30000);
    try{check();const response=await fetch(url,{method:'GET',headers:{Accept:'application/json',Authorization:`Bearer ${ctx.token}`},signal:controller.signal,cache:'no-store',redirect:'error'});check();if(!response.ok)throw new UserPanelError(response.status,'USER_PANEL_HTTP_ERROR');let payload:unknown;try{payload=await response.json();}catch{check();throw new UserPanelError(502,'USER_PANEL_INVALID_JSON');}check();return payload;}
    catch(e){check();throw e;}finally{clearTimeout(timer);ctx.signal.removeEventListener('abort',abort);}
}
// Never accept a fabricated/copy-pasted authorization DTO as evidence for secondary reads.
// This is an in-runtime UI guard, not a substitute for server-side ACLs.
type Proof={token:string;scopeKey:string;request:SummaryRequest;fingerprint:string};
const proofs=new WeakMap<UserPerformanceSummary,Proof>();
function evidence(summary:UserPerformanceSummary,ctx:UserPanelReadContext):Proof {
    current(ctx);const p=proofs.get(summary);if(!p||p.token!==ctx.token||p.scopeKey!==ctx.access.scopeKey||p.fingerprint!==JSON.stringify(summary)||summary.metadata.partial)throw new UserPanelError(403,'USER_PANEL_SUMMARY_REQUIRED');return p;
}
/** Bounded per-host cache. Entries retain their original proof, never fabricated or persisted. */
export class UserPanelSummaryCache {
    private entries = new Map<string,{summary:UserPerformanceSummary;at:number}>();
    private scope: string | null = null;
    constructor(private readonly now:()=>number=Date.now) {}
    clear(){this.entries.clear();this.scope=null;}
    private check(ctx:UserPanelReadContext){current(ctx);const scope=JSON.stringify([ctx.token,ctx.access.scopeKey,ctx.access.maskMargins]);if(this.scope!==scope){this.clear();this.scope=scope;}}
    get(req:SummaryRequest,ctx:UserPanelReadContext):UserPerformanceSummary|undefined {
        this.check(ctx);const key=requestKey(req),entry=this.entries.get(key);if(!entry)return;
        const age=this.now()-entry.at;if(!Number.isFinite(age)||age<0||age>=30000){this.entries.delete(key);return;}
        try{if(requestKey(evidence(entry.summary,ctx).request)!==key)throw Error();}catch{this.entries.delete(key);return;}
        this.entries.delete(key);this.entries.set(key,entry);return entry.summary;
    }
    put(req:SummaryRequest,summary:UserPerformanceSummary,ctx:UserPanelReadContext){
        this.check(ctx);if(summary.metadata.partial){this.clear();return;}const key=requestKey(req);
        if(requestKey(evidence(summary,ctx).request)!==key)return;
        // A newly observed permission or margin decision invalidates older views of the same identity.
        for(const [oldKey,entry] of this.entries){
            const old=entry.summary;
            if(old.profile.id===summary.profile.id||JSON.stringify(proofs.get(old)?.request.target)===JSON.stringify(req.target)){
                if(JSON.stringify(old.access)!==JSON.stringify(summary.access)||old.metadata.marginMasked!==summary.metadata.marginMasked){this.entries.delete(oldKey);proofs.delete(old);}
            }
        }
        this.entries.delete(key);this.entries.set(key,{summary,at:this.now()});
        if(this.entries.size>8){const oldest=this.entries.keys().next().value;if(oldest!==undefined)this.entries.delete(oldest);}
    }
}
export async function fetchUserPerformanceSummary(input:SummaryRequest,ctx:UserPanelReadContext,previous?:UserPerformanceSummary,cache?:UserPanelSummaryCache){
    current(ctx);const req=normalizeSummaryRequest(input);
    if(req.performanceAgentCode){const p=previous?evidence(previous,ctx):null;if(!p||!previous||!previous.access.canViewPerformance||JSON.stringify(p.request.target)!==JSON.stringify(req.target)||!previous.profile.agentCodes.includes(req.performanceAgentCode))throw new UserPanelError(403,'USER_PANEL_AGENT_SCOPE_DENIED');}
    const cached=cache?.get(req,ctx);if(cached)return cached;
    try{const summary=readSummary(await read(buildUserPerformanceUrl(req,'summary'),ctx),req,ctx.access.maskMargins);current(ctx);proofs.set(summary,{token:ctx.token,scopeKey:ctx.access.scopeKey,request:req,fingerprint:JSON.stringify(summary)});cache?.put(req,summary,ctx);return summary;}catch(error){if(!ctx.signal.aborted&&ctx.isCurrent())cache?.clear();throw error;}
}
/** Resolve a member of a shared agent profile using the personal by-user endpoint. */
export async function fetchAssociatedUserSummary(summary:UserPerformanceSummary,userId:string,ctx:UserPanelReadContext,cache?:UserPanelSummaryCache){
    const p=evidence(summary,ctx),target=normalizeSummaryRequest({target:{kind:'user',userId},system:p.request.system,period:p.request.period}).target;
    if(p.request.target.kind!=='agent'||target.kind!=='user'||!summary.associatedProfiles.some(x=>x.id===target.userId))throw new UserPanelError(403,'USER_PANEL_ASSOCIATED_PROFILE_DENIED');
    return fetchUserPerformanceSummary({target,system:p.request.system,period:p.request.period},ctx,undefined,cache);
}
export async function fetchUserPortfolio(input:PortfolioRequest,summary:UserPerformanceSummary,ctx:UserPanelReadContext){
    const req=normalizePortfolioRequest(input),p=evidence(summary,ctx);if(!summary.access.canViewPerformance||!summary.context||!summary.analytics||requestKey(p.request)!==requestKey(req))throw new UserPanelError(403,'USER_PANEL_PORTFOLIO_DENIED');
    const data=readPortfolio(await read(buildUserPerformanceUrl(req,'customers'),ctx),req,ctx.access.maskMargins||summary.metadata.marginMasked);evidence(summary,ctx);return data;
}
export async function fetchBuyerAnalytics(summary:UserPerformanceSummary,period:UserPerformancePeriod,ctx:UserPanelReadContext,now=new Date()){
    const p=evidence(summary,ctx);if(p.request.period!==period||p.request.target.kind!=='user')throw new UserPanelError(403,'USER_PANEL_BUYER_SCOPE_DENIED');
    const req=buildBuyerRequest(summary,period,now),url=`${baseUrl(String(import.meta.env.VITE_API_ORDER??'').trim())}/quotations/analytics/summary?${buyerParams(req)}`;
    const data=readBuyerAnalytics(await read(url,ctx),req);evidence(summary,ctx);return data;
}
/** Use one instance per read lane; publish only the current result. The host must clear stale displayed data on scope changes. */
export class LatestUserPanelRead {
    private active:AbortController|null=null;
    cancel(){this.active?.abort();this.active=null;}
    async run<T>(load:(signal:AbortSignal,isCurrent:()=>boolean)=>Promise<T>,publish:(data:T)=>void,fail:(error:unknown)=>void){this.cancel();const c=new AbortController();this.active=c;const active=()=>this.active===c&&!c.signal.aborted;try{const data=await load(c.signal,active);if(active())publish(data);}catch(e){if(active())fail(e);}finally{if(this.active===c)this.active=null;}}
}
