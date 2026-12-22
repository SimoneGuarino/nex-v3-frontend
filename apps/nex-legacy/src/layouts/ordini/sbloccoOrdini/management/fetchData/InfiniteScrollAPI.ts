import type { UserState } from 'types/UserContext';
import { postSblocco, searchBody } from '../../api';
import type { RequestRef, SearchParam } from '../../api';

interface InfiniteScrollAPIProps {
    userContext: UserState;
    abortController: RequestRef;
    searchParam?: SearchParam;
    offset: number;
    setErr: (prev: boolean) => void;
    setTableData: (prev: any) => void;
}

export async function InfiniteScrollAPI({ userContext, abortController, setTableData,
    searchParam, offset }: InfiniteScrollAPIProps): Promise<boolean> {
    if (!userContext.details) return false;
    const res = await postSblocco('gt-rq', searchBody(searchParam ?? { stato: 0 }, offset, true, false), abortController);
    if (!Array.isArray(res?.data)) throw new Error("Risposta lista non valida");
    setTableData((prev: any[]) => [...prev, ...res.data]);
    return true;
}
