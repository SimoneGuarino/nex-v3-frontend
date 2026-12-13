import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { QueryParamDef } from "../types";
import { createEmptyBuilderParam, type BuilderParamDraft } from "../components/BuilderTab/types";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseBuilderParamsDraftReturn {
    params: BuilderParamDraft[];
    paramKeys: string[];
    setParams: Dispatch<SetStateAction<BuilderParamDraft[]>>;
    addParam: () => void;
    removeParam: (paramId: number) => void;
    updateParam: (paramId: number, nextParam: BuilderParamDraft) => void;
    replaceParams: (nextParams: BuilderParamDraft[]) => void;
    resetParams: () => void;
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Converte i parametri backend in draft UI aggiungendo id progressivo.
 * @param params
 * @returns
 */
export function toBuilderDraftParams(params: QueryParamDef[] = []): BuilderParamDraft[] {
    return params.map((param, index) => ({
        ...param,
        id: index + 1,
        required: param.required ?? true,
    }));
}

/**
 * Estrae le chiavi parametri uniche e non vuote (usate per token SQL).
 * @param params
 * @returns
 */
export function extractBuilderParamKeys(params: BuilderParamDraft[]): string[] {
    return Array.from(
        new Set(
            params
                .map((param) => param.key.trim())
                .filter(Boolean)
        )
    );
}

/**
 * Calcola il prossimo id disponibile partendo dal massimo id presente.
 * @param params
 * @returns
 */
function getNextParamId(params: BuilderParamDraft[]): number {
    return (
        params.reduce((maxId, param) => Math.max(maxId, Number(param.id) || 0), 0) + 1
    );
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Gestione centralizzata del draft parametri nel builder:
 * mantiene sincronizzati elenco parametri e set chiavi token.
 * @param initialParams
 * @returns
 */
export function useBuilderParamsDraft(
    initialParams: BuilderParamDraft[] = []
): UseBuilderParamsDraftReturn {
    // array draft parametri mostrati in UI
    const [params, setParams] = useState<BuilderParamDraft[]>(initialParams);
    // chiavi uniche correnti per autocompletamento/inserimento token
    const [paramKeys, setParamKeys] = useState<string[]>(() =>
        extractBuilderParamKeys(initialParams)
    );
    // progressivo id stabile per nuovi parametri
    const nextParamIdRef = useRef<number>(getNextParamId(initialParams));

    /**
     * Aggiorna params e riallinea paramKeys in un unico passaggio atomico.
     * @param nextParamsOrUpdater
     */
    const syncParams = useCallback(
        (
            nextParamsOrUpdater:
                | BuilderParamDraft[]
                | ((prevParams: BuilderParamDraft[]) => BuilderParamDraft[])
        ) => {
            setParams((prevParams) => {
                const nextParams =
                    typeof nextParamsOrUpdater === "function"
                        ? nextParamsOrUpdater(prevParams)
                        : nextParamsOrUpdater;
                setParamKeys(extractBuilderParamKeys(nextParams));
                return nextParams;
            });
        },
        []
    );

    /**
     * Aggiunge un parametro vuoto con id progressivo.
     */
    const addParam = useCallback(() => {
        const newParamId = nextParamIdRef.current;
        nextParamIdRef.current += 1;
        syncParams((prevParams) => [...prevParams, createEmptyBuilderParam(newParamId)]);
    }, [syncParams]);

    /**
     * Rimuove un parametro per id.
     * @param paramId
     */
    const removeParam = useCallback(
        (paramId: number) => {
            syncParams((prevParams) => prevParams.filter((param) => param.id !== paramId));
        },
        [syncParams]
    );

    /**
     * Sostituisce il draft di un parametro esistente.
     * @param paramId
     * @param nextParam
     */
    const updateParam = useCallback(
        (paramId: number, nextParam: BuilderParamDraft) => {
            syncParams((prevParams) =>
                prevParams.map((param) => (param.id === paramId ? nextParam : param))
            );
        },
        [syncParams]
    );

    /**
     * Sostituisce interamente la lista e resetta il progressivo id.
     * @param nextParams
     */
    const replaceParams = useCallback((nextParams: BuilderParamDraft[]) => {
        setParams(nextParams);
        setParamKeys(extractBuilderParamKeys(nextParams));
        nextParamIdRef.current = getNextParamId(nextParams);
    }, []);

    /**
     * Reset completo parametri.
     */
    const resetParams = useCallback(() => {
        replaceParams([]);
    }, [replaceParams]);

    return {
        params,
        paramKeys,
        setParams,
        addParam,
        removeParam,
        updateParam,
        replaceParams,
        resetParams,
    };
}

export default useBuilderParamsDraft;
