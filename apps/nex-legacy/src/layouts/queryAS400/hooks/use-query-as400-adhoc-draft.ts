import {
    useCallback,
    useState,
    type Dispatch,
    type RefObject,
    type SetStateAction,
} from "react";
import type { QueryParamDef } from "../types";
import { useSqlParamTokens } from "./use-sql-param-tokens";
import type { BuilderMetadataDraft } from "../components/BuilderTab/types";
import { enqueueSnackbar } from "components/MessageBox";
import { validateSelectParamUsageInSql } from "../components/shared/sql-params-utils";


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Verifica che la query inizi con SELECT (controllo base lato client).
 * @param value
 * @returns
 */
const startsWithSelect = (value: string) => /^\s*select\b/i.test(value || "");


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface UseQueryAS400AdhocDraftReturn {
    adhocSql: string;
    setAdhocSql: Dispatch<SetStateAction<string>>;
    adhocError: string | null;
    setAdhocError: Dispatch<SetStateAction<string | null>>;
    adhocTitolo: string;
    setAdhocTitolo: Dispatch<SetStateAction<string>>;
    adhocDescrizione: string;
    setAdhocDescrizione: Dispatch<SetStateAction<string>>;
    adhocTags: string[];
    setAdhocTags: Dispatch<SetStateAction<string[]>>;
    adhocParams: QueryParamDef[];
    setAdhocParams: Dispatch<SetStateAction<QueryParamDef[]>>;
    adhocParamKeys: string[];
    setAdhocParamKeys: Dispatch<SetStateAction<string[]>>;
    askConfirmSave: boolean;
    setAskConfirmSave: Dispatch<SetStateAction<boolean>>;
    saveLoading: boolean;
    setSaveLoading: Dispatch<SetStateAction<boolean>>;
    expandEditor: boolean;
    setExpandEditor: Dispatch<SetStateAction<boolean>>;
    codeEditorRef: RefObject<HTMLTextAreaElement>;
    insertParamTokenAtCursor: (paramKey: string) => void;
    clearEditorContent: () => void;
    getAdhocExecutableSql: () => string | null;
    submitAdhocSave: () => boolean;
    onMetadataDraftChange: (draft: BuilderMetadataDraft) => void;
}


// ——————————————————————————————————————————————————————————
// HOOK
// ——————————————————————————————————————————————————————————
/**
 * Stato e logica del builder ad-hoc:
 * - bozza SQL
 * - metadata (titolo/descrizione/tags)
 * - parametri runtime collegati ai token SQL
 * - validazione minima per esecuzione/salvataggio
 * @returns
 */
export function useQueryAS400AdhocDraft(): UseQueryAS400AdhocDraftReturn {
    // sql digitato nell'editor ad-hoc
    const [adhocSql, setAdhocSql] = useState<string>("");
    // messaggio errore validazione sql
    const [adhocError, setAdhocError] = useState<string | null>(null);
    // titolo bozza per salvataggio query
    const [adhocTitolo, setAdhocTitolo] = useState<string>("");
    // descrizione facoltativa bozza
    const [adhocDescrizione, setAdhocDescrizione] = useState<string>("");
    // ruoli/tag visibilita query salvata
    const [adhocTags, setAdhocTags] = useState<string[]>([]);
    // definizioni parametri runtime per il backend
    const [adhocParams, setAdhocParams] = useState<QueryParamDef[]>([]);
    // chiavi parametri usate per inserire/rimuovere token nel SQL
    const [adhocParamKeys, setAdhocParamKeys] = useState<string[]>([]);
    // visibilita dialog di conferma salvataggio
    const [askConfirmSave, setAskConfirmSave] = useState<boolean>(false);
    // loading submit salvataggio
    const [saveLoading, setSaveLoading] = useState<boolean>(false);
    // espansione editor SQL nella vista ad-hoc
    const [expandEditor, setExpandEditor] = useState<boolean>(true);

    // sincronizza token parametri nel SQL e fornisce inserimento a cursore
    const { codeEditorRef, insertParamTokenAtCursor } = useSqlParamTokens({
        paramKeys: adhocParamKeys,
        setSql: setAdhocSql,
        onSqlChange: () => setAdhocError(null),
    });

    /**
     * Pulisce contenuto editor e stato errore.
     */
    const clearEditorContent = useCallback(() => {
        setAdhocSql("");
        setAdhocError(null);
    }, []);

    /**
     * Valida SQL prima dell'esecuzione ad-hoc.
     * @returns query normalizzata o null se non valida
     */
    const getAdhocExecutableSql = useCallback(() => {
        setAdhocError(null);
        const normalizedSql = adhocSql.trim();

        if (!normalizedSql) {
            setAdhocError("query obbligatoria");
            return null;
        }

        if (!startsWithSelect(normalizedSql)) {
            setAdhocError("la query deve iniziare con SELECT");
            return null;
        }

        const selectUsageError = validateSelectParamUsageInSql(normalizedSql, adhocParams);
        if (selectUsageError) {
            setAdhocError(selectUsageError);
            return null;
        }

        return normalizedSql;
    }, [adhocParams, adhocSql]);

    /**
     * Valida metadata e SQL prima di aprire il dialog di conferma salvataggio.
     * @returns true se la bozza e salvabile
     */
    const validateAdhocForSave = useCallback(() => {
        let isValid = true;
        setAdhocError(null);

        if (!adhocTitolo.trim()) {
            enqueueSnackbar("Il titolo è obbligatorio per salvare la query", {
                title: 'Ops..',
                type: 'error',
            });
            isValid = false;
        }

        if (!adhocSql.trim()) {
            setAdhocError("la query è obbligatoria");
            isValid = false;
        } else if (!startsWithSelect(adhocSql)) {
            setAdhocError("la query deve iniziare con SELECT");
            isValid = false;
        } else {
            const selectUsageError = validateSelectParamUsageInSql(adhocSql.trim(), adhocParams);
            if (selectUsageError) {
                setAdhocError(selectUsageError);
                isValid = false;
            }
        }

        return isValid;
    }, [adhocParams, adhocSql, adhocTitolo]);

    /**
     * Trigger del flusso salvataggio:
     * se la validazione passa apre il dialog di conferma.
     * @returns true se il submit e stato accettato
     */
    const submitAdhocSave = useCallback(() => {
        if (!validateAdhocForSave()) return false;
        setAskConfirmSave(true);
        return true;
    }, [validateAdhocForSave]);

    /**
     * Riceve bozza metadata dal pannello Metadatas e riallinea lo stato locale.
     * @param draft
     */
    const onMetadataDraftChange = useCallback((draft: BuilderMetadataDraft) => {
        setAdhocTitolo(draft.titolo);
        setAdhocDescrizione(draft.descrizione);
        setAdhocTags(draft.tags);
        setAdhocParams(draft.params.map(({ id, ...param }) => param));
        setAdhocParamKeys(draft.paramKeys);
    }, []);


    // ——————————————————————————————————————————————————————————
    // RETURN HOOK
    // ——————————————————————————————————————————————————————————
    return {
        adhocSql,
        setAdhocSql,
        adhocError,
        setAdhocError,
        adhocTitolo,
        setAdhocTitolo,
        adhocDescrizione,
        setAdhocDescrizione,
        adhocTags,
        setAdhocTags,
        adhocParams,
        setAdhocParams,
        adhocParamKeys,
        setAdhocParamKeys,
        askConfirmSave,
        setAskConfirmSave,
        saveLoading,
        setSaveLoading,
        expandEditor,
        setExpandEditor,
        codeEditorRef,
        insertParamTokenAtCursor,
        clearEditorContent,
        getAdhocExecutableSql,
        submitAdhocSave,
        onMetadataDraftChange,
    };
}

export default useQueryAS400AdhocDraft;
