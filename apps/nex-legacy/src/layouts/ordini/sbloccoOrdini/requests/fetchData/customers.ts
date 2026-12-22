import { enqueueSnackbar } from 'components/MessageBox';
import { postSblocco, sbloccoError } from '../../api';


import type { UserState } from 'types/UserContext';
interface ChronoAPIProps {
    userContext: UserState,
    abortController: any;

    setErr: (prev: boolean) => void;
    setOnLoad: (prev: boolean) => void;
    setData: (prev: any) => void;
};

export function CustomersAPI({ userContext, abortController, setData,
    setErr, setOnLoad }: ChronoAPIProps): void {
    if (userContext.details === undefined) { return; }
    postSblocco('rd-cm', {}, abortController).then((res: any) => {
        if (!Array.isArray(res?.cmfr) || !Array.isArray(res?.cmfs)) throw new Error("Risposta clienti non valida");
        setData((prev: any) => {
            return { ...prev, customersFromRequest: res.cmfr, customers: res.cmfs }
        });
        setOnLoad(false);
    }).catch((error: any) => {
        if (error.name !== 'AbortError') {
            setOnLoad(false);
            console.error(error);
            let error_ = "Sembra che ci sia stato un problema nel recuperare i dati dei clienti, perfavore contatta l'assistenza"
            error_ = sbloccoError(error, error_);
            return enqueueSnackbar(error_, {
                title: 'Ops..',
                type: 'error',
            });
        };
    });
}