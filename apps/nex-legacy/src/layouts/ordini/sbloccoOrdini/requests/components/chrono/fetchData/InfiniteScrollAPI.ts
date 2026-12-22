import type { UserState } from 'types/UserContext';
import { postSblocco, searchBody } from '../../../../api';
import type { RequestRef, SearchParam } from '../../../../api';

interface InfiniteScrollAPIProps {
    userContext: UserState;
    abortController: RequestRef;
    searchParam?: SearchParam;
    offset: number;
    setErr: (prev: boolean) => void;
    setData: (prev: any) => void;
}

export async function InfiniteScrollAPI({ userContext, abortController, setData,
    searchParam, offset }: InfiniteScrollAPIProps): Promise<boolean> {
    if (!userContext.details) return false;
    const res = await postSblocco('gt-rq', searchBody(searchParam ?? { stato: 0 }, offset, false, false), abortController);
    if (!Array.isArray(res?.data)) throw new Error("Risposta lista non valida");
    setData((prev: any[]) => [...prev, ...res.data]);
    return true;
}
