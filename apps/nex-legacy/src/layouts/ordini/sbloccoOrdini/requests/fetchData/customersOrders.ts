import { enqueueSnackbar } from 'components/MessageBox';
import { postSblocco, sbloccoError } from '../../api';
import { UserState } from 'types/UserContext';


interface FindOrderAPIProps {
    userContext: UserState,
    abortController: any;
    csc: string;

    setGeneralDataOrders: (prev: any) => void;
    setOnLoad: (prev: boolean) => void;
    onFbSearchErrorDuringTour?: () => void;
    handleComplete?: (data: { groupData: any }) => void;
};

export function CustomersOrdersAPI({ userContext, abortController, csc, setGeneralDataOrders,
    setOnLoad, onFbSearchErrorDuringTour, handleComplete }: FindOrderAPIProps): void {
    if (userContext.details === undefined) { return; }
    postSblocco('gt-cm-dt', {
        csc: csc,
    }, abortController).then(async (res: any) => {
        if (res && res.dati && Array.isArray(res.dati) && res.dati.length > 0) {
            setGeneralDataOrders(res);
            handleComplete && handleComplete({ groupData: res});
        } else {
            onFbSearchErrorDuringTour?.();
            enqueueSnackbar("Al momento questo cliente non sembra avere FB da poter richiedere per lo sblocco, per favore riprova piu tardi", {
                title: 'Fb non presenti',
                type: 'warning',
            });
        };

        return setOnLoad(false);
    }).catch((error: any) => {
        if (error.name !== 'AbortError') {
            setOnLoad(false);
            onFbSearchErrorDuringTour?.();
            console.error(error);
            let error_ = "Sembra che ci sia stato un problema nel trovare l'ordine, perfavore contatta l'assistenza";
            error_ = sbloccoError(error, error_);
            return enqueueSnackbar(error_, {
                title: 'Ops..',
                type: 'error',
            });
        };
    });
};