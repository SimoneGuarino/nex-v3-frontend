import React from "react";
import { enqueueSnackbar } from "components/MessageBox";
import type { BackordersBody, BackordersLoader } from "./api";

// Each request has exactly one owner. A superseded response cannot commit data or loading state.
export function createBackordersPager(load: BackordersLoader, body: BackordersBody, commit: (page: Awaited<ReturnType<BackordersLoader>>, offset: number) => void,
    status: (loading: boolean, first: boolean) => void, failure: (error: unknown) => void) {
    let offset = 0, finished = false, disposed = false;
    let active: AbortController | null = null;
    return {
        async next(): Promise<boolean> {
            if (disposed || active || finished) return false;
            const controller = new AbortController();
            active = controller;
            const requested = offset;
            status(true, requested === 0);
            try {
                const page = await load(body, requested, controller.signal);
                if (disposed || active !== controller || controller.signal.aborted) return false;
                commit(page, requested);
                offset = requested + page.items.length;
                finished = page.items.length === 0 || offset >= page.total;
                return true;
            } catch (error) {
                if (!disposed && active === controller && !controller.signal.aborted) { finished = true; failure(error); }
                return false;
            } finally {
                if (!disposed && active === controller) {
                    active = null;
                    status(false, requested === 0);
                }
            }
        },
        dispose() {
            disposed = true;
            active?.abort();
            active = null;
        },
    };
}

export function useBackordersPages(load: BackordersLoader, body: BackordersBody, enabled: boolean, sessionKey: string,
    onStatus?: (loading: boolean, first: boolean) => void, refreshKey?: unknown) {
    const [rows, setRows] = React.useState<any[]>([]);
    const [total, setTotal] = React.useState(0);
    const [loading, setLoading] = React.useState(false);
    const statusRef = React.useRef(onStatus);
    statusRef.current = onStatus;
    const pager = React.useRef<ReturnType<typeof createBackordersPager> | null>(null);
    const bodyKey = JSON.stringify(body);
    React.useLayoutEffect(() => {
        setRows([]); setTotal(0); setLoading(false);
        if (!enabled) return;
        const instance = createBackordersPager(load, JSON.parse(bodyKey), (page, offset) => {
            setRows(prev => offset === 0 ? page.items : [...prev, ...page.items]);
            setTotal(page.total);
        }, (value, first) => {
            setLoading(value);
            statusRef.current?.(value, first);
        }, error => {
            // On a denied or failed page, do not retain previously authorized rows.
            setRows([]); setTotal(0);
            enqueueSnackbar(error instanceof Error ? error.message : "Impossibile caricare i Backorders", { title: "Ops..", type: "error" });
        });
        pager.current = instance;
        void instance.next();
        return () => {
            instance.dispose();
            if (pager.current === instance) pager.current = null;
            statusRef.current?.(false, true);
            statusRef.current?.(false, false);
        };
    }, [load, bodyKey, enabled, sessionKey, refreshKey]);
    const next = React.useCallback(() => pager.current?.next() ?? Promise.resolve(false), []);
    return { rows, setRows, total, loading, next };
}
