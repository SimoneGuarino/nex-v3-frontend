import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { enqueueSnackbar } from "components/MessageBox";
import { ExecAdHocQueryAPI, ExecSavedQueryAPI } from "../fetchData/execQuery";
import type {
    AdhocQueryExecutionTarget,
    AbortLike,
    ExecResult,
    QueryExecutionTarget,
    QueryExecutionValues,
    QueryAS400 as QueryAS400Type,
    QueryParamDef,
    SavedQueryExecutionTarget,
} from "../types";
import { QUERY_AS400_ADHOC_EXECUTION_ID } from "../types";
import {
    filterParamsUsedInSql,
    resolveSqlRuntimeParams,
} from "../components/shared/sql-params-utils";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseQueryAS400ExecutionReturn {
    execLoading: string | null;
    result: ExecResult;
    execDialogOpen: boolean;
    setExecDialogOpen: Dispatch<SetStateAction<boolean>>;
    execTarget: QueryExecutionTarget | null;
    execSaved: (query: QueryAS400Type) => Promise<void>;
    runSavedWithValues: (
        target: SavedQueryExecutionTarget,
        values: QueryExecutionValues
    ) => Promise<void>;
    execAdhoc: (args: {
        sql: string;
        titolo: string;
        params: QueryParamDef[];
    }) => Promise<void>;
    runAdhocWithValues: (
        target: AdhocQueryExecutionTarget,
        values: QueryExecutionValues
    ) => Promise<void>;
    setResult: Dispatch<SetStateAction<ExecResult>>;
}

interface UseQueryAS400ExecutionArgs {
    abortLike: AbortLike;
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Incapsula i flussi di esecuzione query:
 * - query salvata senza params (run diretto)
 * - query salvata con params (apertura dialog + submit valori)
 * - query ad-hoc con o senza params
 * @param args
 * @returns
 */
export function useQueryAS400Execution({
    abortLike,
}: UseQueryAS400ExecutionArgs): UseQueryAS400ExecutionReturn {
    // id query in esecuzione; "__adhoc__" per esecuzione editor
    const [execLoading, setExecLoading] = useState<string | null>(null);
    // ultimo risultato ottenuto (saved o adhoc)
    const [result, setResult] = useState<ExecResult>(null);
    // visibilita dialog compilazione parametri runtime
    const [execDialogOpen, setExecDialogOpen] = useState<boolean>(false);
    // query target per dialog runtime params
    const [execTarget, setExecTarget] = useState<QueryExecutionTarget | null>(null);

    /**
     * Esegue una query salvata:
     * - se ha params apre il dialog
     * - altrimenti chiama subito l'API di esecuzione
     * @param query
     */
    const execSaved = useCallback(
        async (query: QueryAS400Type) => {
            const usedParams = filterParamsUsedInSql(query.query, query.params);

            if (usedParams.length > 0) {
                setExecTarget({
                    mode: "saved",
                    id: query.id,
                    titolo: query.titolo,
                    query: query.query,
                    params: usedParams,
                });
                setExecDialogOpen(true);
                return;
            }

            setExecLoading(query.id);
            try {
                const response = await ExecSavedQueryAPI({ id: query.id, abortLike });
                if (response) {
                    setResult({
                        mode: "saved",
                        ...(query.titolo ? { titolo: query.titolo, title: query.titolo } : {}),
                        ...response,
                    });
                } else {
                    enqueueSnackbar("Impossibile eseguire il report salvato", {
                        title: "Ops...",
                        type: "error",
                    });
                }
            } catch (err) {
                console.error("ExecSavedQueryAPI error:", err);
                enqueueSnackbar("Errore durante l'esecuzione del report", {
                    title: "Errore",
                    type: "error",
                });
            } finally {
                setExecLoading(null);
            }
        },
        [abortLike]
    );

    /**
     * Esegue una query salvata con valori runtime confermati dal dialog.
     * @param target
     * @param values
     */
    const runSavedWithValues = useCallback(
        async (target: SavedQueryExecutionTarget, values: QueryExecutionValues) => {
            setExecLoading(target.id);
            setExecDialogOpen(false);

            try {
                const response = await ExecSavedQueryAPI({
                    id: target.id,
                    values,
                    abortLike,
                });

                if (response) {
                    setResult({
                        mode: "saved",
                        ...(target.titolo ? { titolo: target.titolo, title: target.titolo } : {}),
                        ...response,
                    });
                }
            } finally {
                setExecLoading(null);
            }
        },
        [abortLike]
    );

    /**
     * Esegue il test della query ad-hoc:
     * - se ha params apre il dialog
     * - altrimenti chiama subito l'API di esecuzione
     * @param args
     */
    const execAdhoc = useCallback(
        async ({
            sql,
            titolo,
            params,
        }: {
            sql: string;
            titolo: string;
            params: QueryParamDef[];
        }) => {
            if (params.length > 0) {
                setExecTarget({
                    mode: "adhoc",
                    id: QUERY_AS400_ADHOC_EXECUTION_ID,
                    titolo,
                    query: sql,
                    params,
                });
                setExecDialogOpen(true);
                return;
            }

            setExecLoading(QUERY_AS400_ADHOC_EXECUTION_ID);
            const response = await ExecAdHocQueryAPI({
                sql,
                abortLike,
            });
            setExecLoading(null);

            if (response) {
                setResult({ mode: "adhoc", ...response });
            }
        },
        [abortLike]
    );

    /**
     * Risolve i placeholder runtime e poi esegue il SQL ad-hoc.
     * Mantiene aperto il dialog se la risoluzione client fallisce.
     * @param target
     * @param values
     */
    const runAdhocWithValues = useCallback(
        async (target: AdhocQueryExecutionTarget, values: QueryExecutionValues) => {
            let resolvedSql = "";

            try {
                resolvedSql = resolveSqlRuntimeParams(target.query, target.params, values);
            } catch (err) {
                enqueueSnackbar(
                    err instanceof Error
                        ? err.message
                        : "Impossibile preparare la query per l'esecuzione",
                    {
                        title: "Ops...",
                        type: "error",
                    }
                );
                return;
            }

            setExecLoading(target.id);
            setExecDialogOpen(false);

            try {
                const response = await ExecAdHocQueryAPI({
                    sql: resolvedSql,
                    abortLike,
                });

                if (response) {
                    setResult({ mode: "adhoc", ...response });
                }
            } finally {
                setExecLoading(null);
            }
        },
        [abortLike]
    );

    return {
        execLoading,
        result,
        execDialogOpen,
        setExecDialogOpen,
        execTarget,
        execSaved,
        runSavedWithValues,
        execAdhoc,
        runAdhocWithValues,
        setResult,
    };
}

export default useQueryAS400Execution;
