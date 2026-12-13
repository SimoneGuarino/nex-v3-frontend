import React from 'react';
import { closeGlobalPanel, registerNotificationProfileReceiver } from '@nex/shared-platform';
import { useLocation } from 'react-router-dom';
import { useUserContext } from './UserContext';
import { useAuthz } from 'authz/useAuthz';
import { useTour } from 'tour/TourProvider';
import { getAuthToken } from 'utils/auth/authToken';
import { resolveUserPanelAccess } from 'components/UI/panels/userPanel/access';
import { normalizeOpenRequest,panelScope,type UserPanelOpenRequest } from 'components/UI/panels/userPanel/uiModel';
import { UserPanelHost } from 'components/UI/panels/userPanel/UserPanelHost';
type ContextValue={available:boolean;activeRequest:UserPanelOpenRequest|null;openUserPanel:(request:UserPanelOpenRequest)=>void;closeUserPanel:()=>void};
const UserPanelContext=React.createContext<ContextValue|null>(null);
export const useOptionalUserPanel=()=>React.useContext(UserPanelContext);
export function UserPanelProvider({children}:React.PropsWithChildren){
    const [user]=useUserContext(),authz=useAuthz(),tour=useTour(),location=useLocation(),token=user?.token;
    const access=resolveUserPanelAccess({ready:authz.isReady,token,actorId:user?.details?._id,authz:user?.details?.authz});
    const scope=panelScope(token,access?.scopeKey,JSON.stringify([location.pathname,location.search,location.key]),tour.isOpen);
    const serial=React.useRef(0),activeSerial=React.useRef<number|null>(null),[entry,setEntry]=React.useState<{scope:string;serial:number;request:UserPanelOpenRequest}|null>(null);
    const live=React.useRef(scope);
    React.useLayoutEffect(()=>{live.current=scope;setEntry(old=>old?.scope===scope?old:null);return()=>{live.current=null;};},[scope]);
    const active=scope!==null&&entry?.scope===scope?entry:null;
    const closeUserPanel=React.useCallback(()=>{activeSerial.current=null;setEntry(null);},[]);
    const openUserPanel=React.useCallback((request:UserPanelOpenRequest)=>{const normalized=normalizeOpenRequest(request);if(!normalized||!scope||live.current!==scope||getAuthToken()!==token)return;const id=++serial.current;activeSerial.current=id;setEntry({scope,serial:id,request:normalized});},[scope,token]);
    React.useLayoutEffect(()=>{
        if(!scope||!token)return;
        return registerNotificationProfileReceiver(token,id=>{
            if(live.current!==scope||getAuthToken()!==token)return false;
            openUserPanel({target:{kind:'user',userId:id},sourceLabel:'Notifiche'});
            closeGlobalPanel('notification-user-profile');return true;
        });
    },[scope,token,openUserPanel]);
    const value=React.useMemo(()=>({available:!!scope,activeRequest:active?.request??null,openUserPanel,closeUserPanel}),[scope,active,openUserPanel,closeUserPanel]);
    return <UserPanelContext.Provider value={value}>{children}{active&&access&&token&&<UserPanelHost key={active.serial} request={active.request} access={access} token={token} isCurrent={()=>live.current===active.scope&&activeSerial.current===active.serial&&getAuthToken()===token} onClose={closeUserPanel}/>}</UserPanelContext.Provider>;
}
