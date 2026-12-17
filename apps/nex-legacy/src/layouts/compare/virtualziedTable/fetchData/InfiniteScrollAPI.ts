//src\layouts\compare\virtualziedTable\fetchData\InfiniteScrollAPI.ts
import { FetchData } from 'examples/Fetch';
import { captureCompareRead } from './readLifetime';

interface UserContext {
    details?: {
        username: string;
    };
    token: string;
}

interface InfiniteScrollAPIProps {
    userContext: UserContext;
    abortController: any;
    setData: (prev: any) => void;
    params: any;
    offset: number;
    buyerTarget?: string;
}

export function InfiniteScrollAPI({ userContext, abortController, setData, params, offset, buyerTarget }
    : InfiniteScrollAPIProps): Promise<any> {

    const { controller, isCurrent } = captureCompareRead(abortController);
    if (!isCurrent()) return Promise.resolve(false);
    let bodyToSend: any = {};
    if(userContext){
        bodyToSend.of = offset;
    }

    if(buyerTarget) {
        bodyToSend.byid = buyerTarget;
    }

    return new Promise((resolve, reject) => {
        FetchData(`${import.meta.env.VITE_API_PRODUCTS}table?${params}`, 'POST', bodyToSend,
            controller).then(async (res: any) => {
                if (!isCurrent()) return resolve(false);
                setData((prev: any) => {
                    return isCurrent() ? { ...prev, dati: [...prev.dati, ...res.data] } : prev;
                });
                resolve(true);
            }).catch((error: any) => {
                if (!isCurrent()) return resolve(false);
                reject(error?.message?.msg ?? error?.message ?? error);
            })
    });
}