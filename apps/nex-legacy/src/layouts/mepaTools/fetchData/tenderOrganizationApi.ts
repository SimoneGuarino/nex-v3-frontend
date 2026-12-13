/** PR-11 administrative transport. Authorization is server-side only. */
import {getAuthToken} from 'utils/auth/authToken';
export type OrgScopes={visibleDepartmentIds:string[];managedDepartmentIds:string[];memberDepartmentIds:string[]};
export type OrgRequest={_id:string;status:'PENDING'|'APPROVED'|'REJECTED';action:'GRANT'|'REVOKE';requesterId:string;targetUserId:string;reason:string;expectedGrantRevision:number;scopes:OrgScopes|null;expiresAt:string|null;createdAt:string;reviewerId:string|null;reviewedAt:string|null};
export type OrgGrant={_id:string;status:'APPROVED'|'REVOKED';visibleDepartmentIds:string[];managedDepartmentIds:string[];memberDepartmentIds:string[];grantRevision:number;expiresAt:string;approvedBy:string};
export type InitialAssignment={departmentId:string;responsibleUserId:string;participantUserIds:string[];expectedAssignmentRevision:0;idempotencyKey:string;reason:string};
export class OrganizationHttpError extends Error{constructor(readonly status:number,readonly code:string){super(code);}}
const endpoint=(suffix:string)=>`${import.meta.env.VITE_API_AI??''}v1/mepa/organization/${suffix}`;
async function call<T>(url:string,method:'GET'|'POST'|'PUT',body?:unknown,signal?:AbortSignal):Promise<T>{
 const token=getAuthToken();if(!token)throw new OrganizationHttpError(401,'ORG_NOT_AUTHENTICATED');
 const result=await fetch(url,{method,signal,headers:{Authorization:`Bearer ${token}`,Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await result.json().catch(()=>null) as {success?:boolean;data?:T;code?:string}|null;
 if(!result.ok||!data?.success||data.data===undefined)throw new OrganizationHttpError(result.status,data?.code??'ORG_TRANSPORT_UNAVAILABLE');
 return data.data;
}
export const listOrgRequests=(signal?:AbortSignal)=>call<OrgRequest[]>(endpoint('grant-requests?limit=100'),'GET',undefined,signal);
export const listMyOrgRequests=(signal?:AbortSignal)=>call<OrgRequest[]>(endpoint('grant-requests/me?limit=100'),'GET',undefined,signal);
export const getOrgGrantRevision=(userId:string,signal?:AbortSignal)=>call<{targetUserId:string;grantRevision:number;status:string}>(endpoint(`grants/${encodeURIComponent(userId)}/revision`),'GET',undefined,signal);
export const listOrgGrants=(signal?:AbortSignal)=>call<OrgGrant[]>(endpoint('grants?limit=100'),'GET',undefined,signal);
export const proposeOrgGrant=(change:{action:'GRANT'|'REVOKE';targetUserId:string;expectedGrantRevision:number;reason:string;expiresAt:string|null;scopes:OrgScopes|null},idempotencyKey:string)=>
 call<{request:OrgRequest;replayed:boolean}>(endpoint('grant-requests'),'POST',{change,idempotencyKey});
export const reviewOrgRequest=(id:string,decision:'approve'|'reject')=>call<{request:OrgRequest}>(endpoint(`grant-requests/${encodeURIComponent(id)}/${decision}`),'POST',{});
export const assignInitialTenderTeam=(tenderId:string,input:InitialAssignment)=>call<unknown>(`${import.meta.env.VITE_API_AI??''}v1/mepa/tenders/${encodeURIComponent(tenderId)}/initial-assignment`,'PUT',input);
