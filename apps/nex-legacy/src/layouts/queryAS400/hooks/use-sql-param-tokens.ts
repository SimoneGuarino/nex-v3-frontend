import {
    useCallback,
    useEffect,
    useRef,
    type Dispatch,
    type RefObject,
    type SetStateAction,
} from "react";
import { removeParamTokensFromSql } from "../components/shared/sql-params-utils";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseSqlParamTokensReturn {
    codeEditorRef: RefObject<HTMLTextAreaElement>;
    insertParamTokenAtCursor: (paramKey: string) => void;
}

interface UseSqlParamTokensArgs {
    paramKeys: string[];
    setSql: Dispatch<SetStateAction<string>>;
    onSqlChange?: () => void;
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Gestisce i token parametrici nel SQL del code editor:
 * - rimozione automatica token quando il parametro viene eliminato
 * - inserimento token alla posizione cursore
 * @param args
 * @returns
 */
export function useSqlParamTokens({
    paramKeys,
    setSql,
    onSqlChange,
}: UseSqlParamTokensArgs): UseSqlParamTokensReturn {
    // snapshot keys precedente per individuare token rimossi
    const prevParamKeysRef = useRef<string[]>(paramKeys);
    // ref alla textarea interna del code editor
    const codeEditorRef = useRef<HTMLTextAreaElement | null>(null);

    /**
     * Rimuove dal SQL i token associati ai parametri non piu presenti.
     * Trigger: cambia paramKeys.
     */
    useEffect(() => {
        const previousKeys = prevParamKeysRef.current;
        const removedKeys = previousKeys.filter(
            (key) => key && !paramKeys.includes(key)
        );

        if (removedKeys.length > 0) {
            setSql((prevSql) =>
                removedKeys.reduce(
                    (nextSql, removedKey) => removeParamTokensFromSql(nextSql, removedKey),
                    prevSql
                )
            );
            onSqlChange?.();
        }

        prevParamKeysRef.current = paramKeys;
    }, [onSqlChange, paramKeys, setSql]);

    /**
     * Inserisce {{paramKey}} nel punto cursore corrente.
     * Se editor non disponibile, appende in fondo.
     * @param paramKey
     */
    const insertParamTokenAtCursor = useCallback(
        (paramKey: string) => {
            const key = paramKey.trim();
            if (!key) return;

            const token = `{{${key}}}`;
            const editor = codeEditorRef.current;

            if (!editor) {
                setSql((prevSql) => `${prevSql}${token}`);
                onSqlChange?.();
                return;
            }

            const start = editor.selectionStart ?? editor.value.length;
            const end = editor.selectionEnd ?? editor.value.length;
            const currentValue = editor.value;
            const nextValue = `${currentValue.slice(0, start)}${token}${currentValue.slice(end)}`;
            const cursorPosition = start + token.length;

            setSql(nextValue);
            onSqlChange?.();

            requestAnimationFrame(() => {
                const currentEditor = codeEditorRef.current;
                if (!currentEditor) return;
                currentEditor.focus();
                currentEditor.setSelectionRange(cursorPosition, cursorPosition);
            });
        },
        [onSqlChange, setSql]
    );

    return {
        codeEditorRef: codeEditorRef as unknown as RefObject<HTMLTextAreaElement>,
        insertParamTokenAtCursor,
    };
}

export default useSqlParamTokens;