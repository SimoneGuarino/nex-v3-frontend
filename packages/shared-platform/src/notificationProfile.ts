/** Ephemeral UI bridge. Shell owns notifications; Legacy owns the existing User Panel. */
type Receiver = {token:string;open:(id:string)=>boolean};
type Registry = {receiver:Receiver|null;listeners:Set<()=>void>};
declare global {interface Window {__NEX_NOTIFICATION_PROFILE__?:Registry;}}
function registry():Registry|null {if(typeof window==='undefined')return null;return window.__NEX_NOTIFICATION_PROFILE__??(window.__NEX_NOTIFICATION_PROFILE__={receiver:null,listeners:new Set()});}
function emit(r:Registry){r.listeners.forEach(fn=>fn());}
export function registerNotificationProfileReceiver(token:string,open:(id:string)=>boolean):()=>void {
    const r=registry();if(!r||!token)return ()=>{};
    const receiver={token,open};r.receiver=receiver;emit(r);
    return ()=>{if(r.receiver===receiver){r.receiver=null;emit(r);}};
}
export function subscribeNotificationProfile(listener:()=>void):()=>void {const r=registry();if(!r)return ()=>{};r.listeners.add(listener);return ()=>{r.listeners.delete(listener);};}
export function notificationProfileAvailable(token?:string|null):boolean {return !!token&&registry()?.receiver?.token===token;}
export function notificationSenderId(item:{Name?:unknown;senderDetails?:{_id?:unknown;system?:unknown}|null}):string|undefined {
    if(typeof item.Name==='string'&&item.Name.trim().toLowerCase()==='sistema'||item.senderDetails?.system===true)return undefined;
    const id=item.senderDetails?._id;return typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id)?id.toLowerCase():undefined;
}
export function openNotificationProfile(id:string,token?:string|null):boolean {const r=registry()?.receiver;if(!r||!token||r.token!==token||typeof id!=='string'||! /^[a-f0-9]{24}$/i.test(id))return false;return r.open(id.toLowerCase())===true;}
