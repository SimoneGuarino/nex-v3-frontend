import { FDButton } from "@nex/fd-ui";
import { FDCodeEditor } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import type { MediaQueryKey } from "../../hooks/useMediaQueryKey";
import {
    forwardRef,
    type ChangeEvent,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useState,
} from "react";
import { IoAddOutline } from "react-icons/io5";
import type { RoleOption } from "utils/ruoli";
import type { QueryAS400, QueryParamDef } from "../../types";
import ParamItem from "../shared/ParamItem";
import type { BuilderParamDraft } from "../BuilderTab/types";
import {
    toBuilderDraftParams,
    useBuilderParamsDraft,
} from "../../hooks/use-builder-params-draft";
import { useSqlParamTokens } from "../../hooks/use-sql-param-tokens";
import { validateSelectParamUsageInSql } from "../shared/sql-params-utils";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface EditQueryProps {
    mediaQuery: MediaQueryKey;
    initial: Pick<QueryAS400, "titolo" | "query" | "descrizione" | "tags" | "params">;
    rolesOptions?: RoleOption[];
    onSubmit: (patch: {
        titolo: string;
        query: string;
        descrizione: string | null;
        tags: string[];
        params: QueryParamDef[];
    }) => void | Promise<void>;
}

export interface EditQueryHandle {
    submit: () => void;
}

type EditTab = "metadatas" | "params";

type EditErrors = {
    titolo?: string;
    query?: string;
};

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Verifica che il testo SQL inizi con SELECT.
 * @param v
 * @returns
 */
const startsWithSelect = (v: string) => /^\s*select\b/i.test(v || "");
const AddIcon = IoAddOutline as React.FC<{ size?: number; className?: string }>;

/**
 * Deduplica e ripulisce i tags prima del submit.
 * @param raw
 * @returns
 */
function cleanTags(raw: string[] = []): string[] {
    return Array.from(new Set(raw.map((tag) => tag.trim()).filter(Boolean)));
}

/**
 * Converte draft params (con id UI) in shape backend (senza id).
 * @param params
 * @returns
 */
function toQueryParams(params: BuilderParamDraft[]): QueryParamDef[] {
    return params.map(({ id, ...param }) => ({
        ...param,
        required: param.required ?? true,
    }));
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Form di modifica query salvata (SQL + metadata + params) usato nel dialog parent.
 * Espone `submit()` via ref per consentire conferma dal pulsante del dialog.
 * @returns
 */
export const EditQuery = forwardRef<EditQueryHandle, EditQueryProps>(function EditQuery(
    { mediaQuery, initial, rolesOptions = [], onSubmit },
    ref
) {
    // params iniziali trasformati in draft UI (id locale)
    const initialBuilderParams = useMemo(
        () => toBuilderDraftParams(initial.params ?? []),
        [initial.params]
    );

    // tab laterale attiva (metadata o params)
    const [tab, setTab] = useState<EditTab>("metadatas");
    // stato campi form metadata/sql
    const [titolo, setTitolo] = useState(initial.titolo ?? "");
    const [sql, setSql] = useState(initial.query ?? "");
    const [descrizione, setDescrizione] = useState(initial.descrizione ?? "");
    const [tags, setTags] = useState<string[]>(initial.tags ?? []);
    // stato parametri + helper CRUD (riusato dal builder)
    const {
        params,
        paramKeys,
        addParam,
        removeParam,
        updateParam,
        replaceParams,
    } = useBuilderParamsDraft(initialBuilderParams);
    // errori validazione form
    const [errors, setErrors] = useState<EditErrors>({});
    // ref editor + inserimento token parametro a cursore
    const { codeEditorRef, insertParamTokenAtCursor } = useSqlParamTokens({
        paramKeys,
        setSql,
    });

    /**
     * Reinizializza l'intero form quando cambia `initial`.
     * Trigger: apertura dialog su query diversa o refresh dati query.
     */
    useEffect(() => {
        const nextParams = toBuilderDraftParams(initial.params ?? []);

        setTab("metadatas");
        setTitolo(initial.titolo ?? "");
        setSql(initial.query ?? "");
        setDescrizione(initial.descrizione ?? "");
        setTags(Array.isArray(initial.tags) ? initial.tags : []);
        replaceParams(nextParams);
        setErrors({});
    }, [initial, replaceParams]);

    // opzioni ruoli per la select tags
    const tagOptions = useMemo<FDSelectOption<string>[]>(
        () =>
            rolesOptions.map((role) => ({
                value: String(role.id),
                label: `${role.ruolo} (${role.id})`,
            })),
        [rolesOptions]
    );

    /**
     * Aggiunge un nuovo parametro e porta l'utente nella tab "params".
     */
    const handleAddParam = useCallback(() => {
        addParam();
        setTab("params");
    }, [addParam]);

    /**
     * Valida campi obbligatori e formato SQL.
     * @returns true se il form e valido
     */
    const validate = useCallback(() => {
        const nextErrors: EditErrors = {};
        const normalizedSql = sql.trim();
        const normalizedParams = toQueryParams(params);

        if (!titolo.trim()) {
            nextErrors.titolo = "Titolo obbligatorio";
        }

        if (!normalizedSql) {
            nextErrors.query = "Query obbligatoria";
        } else if (!startsWithSelect(normalizedSql)) {
            nextErrors.query = "La query deve iniziare con SELECT";
        } else {
            const selectUsageError = validateSelectParamUsageInSql(normalizedSql, normalizedParams);
            if (selectUsageError) nextErrors.query = selectUsageError;
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    }, [params, sql, titolo]);

    /**
     * Prepara payload di patch e invoca callback submit parent.
     */
    const submit = useCallback(() => {
        if (!validate()) return;

        onSubmit({
            titolo: titolo.trim(),
            query: sql.trim(),
            descrizione: descrizione.trim() ? descrizione.trim() : null,
            tags: cleanTags(tags),
            params: toQueryParams(params),
        });
    }, [descrizione, onSubmit, params, sql, tags, titolo, validate]);

    // espone il metodo submit al parent tramite ref imperativa
    useImperativeHandle(
        ref,
        () => ({
            submit,
        }),
        [submit]
    );

    return (
        <div className="w-full lg:overflow-y-hidden grid grid-cols-12 overflow-x-hidden">
            <div className="p-2 col-span-12 lg:col-span-8 lg:border-r lg:border-r-neutral-300 lg:dark:border-r-neutral-700 flex flex-col gap-2">
                <FDCodeEditor
                    ref={codeEditorRef}
                    language="SQL"
                    value={sql}
                    error={errors.query}
                    helperText={!errors.query ? "Inserisci una query SQL che inizi con SELECT." : undefined}
                    rows={mediaQuery === "sm" || mediaQuery === "md" ? 10 : 17}
                    onValueChange={(nextValue) => {
                        setSql(nextValue);
                        if (errors.query) {
                            setErrors((prevErrors) => ({ ...prevErrors, query: undefined }));
                        }
                    }}
                />
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col relative min-h-0">
                <div className="sticky top-0 flex items-center justify-between gap-1 pb-1 border-b border-b-neutral-300 dark:border-b-neutral-700">
                    <div className="flex items-center gap-1">
                        <FDButton
                            size="small"
                            variant={tab === "metadatas" ? "underline" : "text"}
                            onClick={() => setTab("metadatas")}
                            className="ml-1"
                        >
                            Metadatas
                        </FDButton>
                        <FDButton
                            size="small"
                            variant={tab === "params" ? "underline" : "text"}
                            onClick={() => setTab("params")}
                        >
                            Parametri
                        </FDButton>
                    </div>
                    {tab === "params" && (
                        <FDButton
                            size="small"
                            variant="outline"
                            color="success"
                            onClick={handleAddParam}
                        >
                            <AddIcon size={14} />
                        </FDButton>
                    )}

                </div>
                {tab === "metadatas" ? (
                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-1 pl-1 pt-1">
                        <FDInput
                            placeholder="Titolo *"
                            size="sm"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            value={titolo}
                            error={errors.titolo}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                setTitolo(event.target.value);
                                if (errors.titolo) {
                                    setErrors((prevErrors) => ({ ...prevErrors, titolo: undefined }));
                                }
                            }}
                        />

                        <FDSelect
                            placeholder="Ruoli (vuoto per tutti)"
                            options={tagOptions}
                            size="sm"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            multiple
                            searchable
                            value={tags}
                            onChange={(value) => setTags((value as string[]) ?? [])}
                        />

                        <FDTextArea
                            rows={6}
                            size="sm"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            containerClassName="col-span-2 lg:col-span-1"
                            autoResize={false}
                            placeholder="Descrizione facoltativa..."
                            value={descrizione}
                            onChange={(event) => setDescrizione(event.target.value)}
                        />
                    </div>
                ) : params.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-1 md:gap-4 lg:gap-1 px-2 pt-1 min-h-0 overflow-y-auto max-h-[500px]">
                        {params.map((param) => (
                            <ParamItem
                                key={param.id}
                                param={param}
                                onChange={(nextParam) => updateParam(param.id, nextParam)}
                                onRemove={() => removeParam(param.id)}
                                onAdd={() => insertParamTokenAtCursor(param.key)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="p-4 text-sm text-neutral-500 dark:text-neutral-400">
                        Nessun parametro configurato.
                    </div>
                )}
            </div>
        </div>
    );
});

export default EditQuery;
