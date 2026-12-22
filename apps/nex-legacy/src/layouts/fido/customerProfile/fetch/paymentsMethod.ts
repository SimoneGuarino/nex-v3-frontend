import { fidoJson } from "layouts/fido/shared/fidoTransport";

import type { UserState } from "types/UserContext";

export function PaymentsMethodAPI({userContext, abortController, setData} : 
    {userContext: UserState | null, abortController: any; setData: (prev: any) => void}): void {
    if (!userContext?.details) { return; }

    const bodyToSend = {};

    fidoJson(userContext, `${import.meta.env.VITE_API_CUSTOMERSFIDO}gt-pymt`, 'POST', bodyToSend, 
    abortController).then(async (res: any) => {
        setData(res.pym)
    }).catch((error: any) => {
        console.error(error)
    });
}