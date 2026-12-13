import { CAPS } from 'authz/caps';
import { record } from './contracts';

export type UserPanelAccess = { scopeKey:string; actorId:string; maskMargins:boolean };
/** Global profile surface: the authenticated context is required; domain grants come from the summary. */
export function resolveUserPanelAccess(input:{ready:boolean;token?:string|null;actorId?:string|null;authz:unknown}):UserPanelAccess|null {
    const a=record(input.authz), valid=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=512&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x);
    if(input.ready!==true||typeof input.token!=='string'||!input.token.trim()||!valid(input.actorId)||!a||!valid(a.tenant)||!valid(a.version)||!Array.isArray(a.caps)||!a.caps.every(valid)||(a.appId!=null&&a.appId!=='legacy')||(a.activeGroupId!=null&&!valid(a.activeGroupId))||(a.activeGroupKey!=null&&!valid(a.activeGroupKey))||(a.denied!=null&&!Array.isArray(a.denied)))return null;
    const maskMargins=a.caps.includes(CAPS.FATTURATI_MARGIN_MASK);
    return {actorId:input.actorId,maskMargins,scopeKey:JSON.stringify([a.tenant,input.actorId,a.version,a.activeGroupId??null,a.activeGroupKey??null,[...a.caps].sort(),a.denied??[]])};
}
