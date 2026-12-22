import { enqueueSnackbar } from 'components/MessageBox';
import type { UserState } from 'types/UserContext';
import { postSblocco, restartSbloccoRequest, searchBody, sbloccoError } from '../../api';
import type { RequestRef, SearchParam } from '../../api';
export type { SearchParam } from '../../api';

interface ListProps {
    userContext: UserState;
    abortController: RequestRef;
    searchParam?: SearchParam;
    ofs: { current: number };
    setErr: (prev: boolean) => void;
    setOnLoad: (prev: boolean) => void;
    setTableData: (prev: any) => void;
    setTableTotalData: (prev: number) => void;
    setTableEuroTotal: (prev: number) => void;
    onSuccess?: () => void;
}

export function TableDataAPI({ userContext, abortController, setTableData, setOnLoad,
    setTableTotalData, setTableEuroTotal, searchParam, ofs, onSuccess }: ListProps): void {
    if (!userContext.details) return;
    restartSbloccoRequest(abortController);
    setOnLoad(true);
    postSblocco('gt-rq', searchBody(searchParam ?? { stato: 0 }, 0, true, true), abortController)
        .then(res => {
            if (!Array.isArray(res?.data)) throw new Error("Risposta lista non valida");
            setTableData(res.data);
            setTableTotalData(res.total ?? 0);
            setTableEuroTotal(res.euroTotal ?? 0);
            ofs.current = 1;
            onSuccess?.();
            setOnLoad(false);
        })
        .catch(error => {
            if (error.name === 'AbortError') return;
            setOnLoad(false);
            enqueueSnackbar(sbloccoError(error, "Impossibile recuperare le richieste di sblocco"), { title: 'Ops..', type: 'error' });
        });
}
