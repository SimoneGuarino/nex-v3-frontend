// src/layouts/compare/virtualziedTable/fetchData/excludeElements.ts
import type { Dispatch, SetStateAction, MutableRefObject } from 'react';
import { enqueueSnackbar } from 'components/MessageBox';
import { FetchData } from 'examples/Fetch';
import { getAuthToken } from 'utils/auth/authToken';
import type { SearchDataShape } from './sendFilters';

type UserDetails = { username?: string };

// 🔧 token reso opzionale per allinearsi a UserState
type UserContextLike = {
    token?: string;
    details?: UserDetails;
};

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

type ExcludeResponse = {
    dati: unknown[];
    dataLength: number;
};

export async function ExcludeElements<S extends SearchDataShape>(
    setSearchDataContext: Dispatch<SetStateAction<S>>,
    userContext: UserContextLike,
    buyerTarget: string | null,
    abortController: AbortLike,
    setPanelMode: Dispatch<SetStateAction<number>>,
    isCurrent: () => boolean = () => true,
): Promise<void> {
    const token = getAuthToken();
    if (!userContext.details || !token || !isCurrent()) return;
    const current = () => getAuthToken() === token && isCurrent();

    const base = import.meta.env.VITE_API_PRODUCTS ?? '';
    const url = `${base}exclude/read/items`;

    try {
        const res = await FetchData<ExcludeResponse>(url, 'POST',
            {
                byid: buyerTarget,
            },
            abortController
        );

        if (!current()) return;
        if (!Array.isArray(res?.dati) || typeof res.dataLength !== 'number') throw new Error('Risposta non valida');
        setSearchDataContext((prev) => current() ? ({
            ...prev,
            dati: res.dati,
            dataLength: res.dataLength,
        }) : prev);

        setPanelMode(1);
    } catch (error) {
        if (!current() || (error as any)?.name === 'AbortError') return;
        console.error(error);
        enqueueSnackbar(
            'Sembra che ci sia stato un problema con il retrive dei Dati, perfavore contatta un tecnico.',
            { title: 'Ops..', type: 'error' }
        );
    }
}
