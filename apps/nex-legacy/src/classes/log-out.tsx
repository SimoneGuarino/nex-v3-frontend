import React from 'react';
import { SendLogs } from "../logs/index.js";
import { RemoveCookie } from 'utils/cookie';
import { enqueueSnackbar } from "components/MessageBox";
import { ChangeGroupContextAPI, GroupContextOption } from 'examples/Sidenav/footer/multiRole/fetchData/changeGroupContext';
import { broadcastLogout, clearSession, completeSharedGroupSwitch, hydrateSharedSession } from '@nex/shared-platform';

interface LogoutLogicProps {
    userContext: any | null;
    setUserContext: React.Dispatch<React.SetStateAction<any | null>>;
    abortController?: any | null;
    type?: string;
}



type ChangeGroupContextFuncProps = {
    userContext: any | null;
    setUserContext: React.Dispatch<React.SetStateAction<any | null>>;
    abortController?: any | null;
    groupId: string;
    loadStatus: { [key: string]: boolean };
    ChangeLoadStatus?: any;
};


export function LogoutLogic({ userContext, setUserContext }: LogoutLogicProps) {
    SendLogs(userContext.token, `Log-out`, window.location.href.toString());

    setUserContext((_: any) => {
        RemoveSessions();
        return null;
    });

    broadcastLogout();
}

export function RemoveSessions() {
    clearSession();
    RemoveCookie({ name: "rsa" });
    RemoveCookie({ name: "aes" });
    RemoveCookie({ name: "vi" });
};

let groupSwitchInFlight = false;

export function ChangeSessionGroupContext({ userContext, setUserContext, abortController, groupId, loadStatus, ChangeLoadStatus }: ChangeGroupContextFuncProps) {
    if (!userContext?.token || !userContext.details) return;
    if (!groupId) {
        enqueueSnackbar("Il team selezionato non sembra essere valido.", { title: 'Ops..', type: 'error' });
        return;
    }

    const currentActiveGroupId = userContext.details?.authz?.activeGroupId;
    if (groupId === currentActiveGroupId) {
        enqueueSnackbar("Il team selezionato è già attivo.", { title: 'Attenzione', type: 'info' });
        return;
    }

    if (groupSwitchInFlight || (loadStatus && loadStatus.new_group_context)) {
        enqueueSnackbar("Cambio team già in corso...", { title: 'Attendere', type: 'info' });
        return;
    }

    const previousToken = userContext.token as string;
    groupSwitchInFlight = true;
    if (ChangeLoadStatus) ChangeLoadStatus({ from: 'new_group_context', bool: true });

    async function HandleComplete(payload: { newToken: string; activeGroupId: string; activeGroupKey?: string; actorTeamKey?: string; activeGroup: GroupContextOption; groupContexts: GroupContextOption[] }) {
        const snapshot = await completeSharedGroupSwitch({
            apiEndpoint: import.meta.env.VITE_AUTH_API_ENDPOINT ?? import.meta.env.VITE_API_AUTH ?? "",
            previousToken,
            newToken: payload.newToken,
            expectedGroupId: groupId,
            tenant: userContext.details.authz?.tenant ?? "Focelda",
            appId: "legacy",
        });
        if (hydrateSharedSession()?.token !== snapshot.token) return;
        // UserProvider subscribes to the same snapshot and synchronizes its bearer
        // in a layout effect. Do not write storage from inside a React updater.
        setUserContext((prev: any) => prev?.token === previousToken
            ? { ...prev, token: snapshot.token, details: snapshot.details }
            : prev);
        enqueueSnackbar(`Team attivo: ${payload.activeGroup?.name || 'selezionato'}`, { title: 'Team aggiornato', type: 'success' });
    }

    function HandleError(errorMessage: string) {
        console.error("ChangeGroupContextAPI error:", errorMessage);
        enqueueSnackbar(errorMessage, { title: 'Errore', type: 'error' });
    }

    void ChangeGroupContextAPI({ groupId, abortController, HandleComplete, HandleError }).finally(() => {
        groupSwitchInFlight = false;
        if (ChangeLoadStatus) ChangeLoadStatus({ from: 'new_group_context', bool: false });
    });
}
