import { enqueueSnackbar } from 'components/MessageBox';
import { postSblocco, sbloccoError } from '../../api';
import { UserState } from 'types/UserContext';


interface FindOrderAPIProps {
    userContext: UserState,
    abortController: any;
    nord: string;
    only_tb_dt?: null | boolean;

    setGeneralData: (prev: any) => void;
    setErr: (prev: boolean) => void;
    setOnLoad: (prev: boolean) => void;
    setTableData: (prev: any) => void;
    onFbSearchErrorDuringTour?: () => void;
    handleComplete?: (data: { singleData: any }) => void;
};

export function FindOrderAPI({ userContext, abortController, setGeneralData, setTableData,
    setErr, setOnLoad, nord, only_tb_dt, handleComplete, onFbSearchErrorDuringTour }: FindOrderAPIProps): void {
    if (userContext.details === undefined) { return; }
    postSblocco('gt-dt', {
        nord: nord,
        only_tb_dt: only_tb_dt,
    }, abortController).then(async (res: any) => {
        if (!res || !Array.isArray(res.dati)) throw new Error("Risposta FB non valida");
        if (res) {
            setGeneralData(res);
            setTableData(res.dati);
            setOnLoad(false);
            handleComplete && handleComplete({ singleData: res });
        };
    }).catch((error: any) => {
        if (error.name !== "AbortError") {
            setOnLoad(false);
            onFbSearchErrorDuringTour?.();
            console.error(error.name, error);
            let error_ = "Sembra che ci sia stato un problema nel trovare l'ordine, perfavore contatta l'assistenza";
            error_ = sbloccoError(error, error_);
            return enqueueSnackbar(error_, {
                title: 'Ops..',
                type: 'error',
            });
        };
    });
};

interface ExitinigOrderAPIProps {
    userContext: UserState,
    abortController: any;
    nord: string;

    setErr: (prev: boolean) => void;
    setFBAlreadyInRequest: (prev: any) => void;
};

export function ExitinigOrderAPI({ userContext, abortController, setFBAlreadyInRequest,
    setErr, nord }: ExitinigOrderAPIProps): void {
    if (userContext.details === undefined) { return; }
    postSblocco('ex-rq', {
        fbc: nord,
    }, abortController).then(async (res: any) => {
        if (typeof res?.exists !== "boolean") throw new Error("Risposta richiesta non valida");
        if (res) {
            setFBAlreadyInRequest(res.exists);
        };
    }).catch((error: any) => {
        if (error.name !== "AbortError") {
            setFBAlreadyInRequest(true);
            console.error(error);
            let error_ = "Sembra che ci sia stato un problema nel controllare l'ordine, perfavore contatta l'assistenza"
            error_ = sbloccoError(error, error_);
            return enqueueSnackbar(error_, {
                title: 'Ops..',
                type: 'error',
            });
        }
    });
};