import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import type { MediaQueryKey } from "../../hooks/useMediaQueryKey";
import { type ChangeEvent, type FC, useEffect, useMemo, useRef, useState } from "react";
import { CgNotes } from "react-icons/cg";
import { IoAddOutline, IoExpandOutline } from "react-icons/io5";
import { LiaCompressArrowsAltSolid } from "react-icons/lia";
import { TbBookmarkEdit, TbFaceIdError } from "react-icons/tb";
import type { RoleOption } from "utils/ruoli";
import type { QueryParamDef } from "../../types";
import ParamItem from "../shared/ParamItem";
import {
    type BuilderMetadataDraft,
} from "./types";
import {
    toBuilderDraftParams,
    useBuilderParamsDraft,
} from "../../hooks/use-builder-params-draft";

// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const NoteIcon = CgNotes as FC<{ size?: number; className?: string }>;
const BookmarkIcon = TbBookmarkEdit as FC<{ size?: number; className?: string }>;
const FaceErrorIcon = TbFaceIdError as FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface MetadatasProps {
    rolesOptions?: RoleOption[];
    onChange?: (draft: BuilderMetadataDraft) => void;
    mediaQuery: MediaQueryKey;
    resetSignal?: number;
    initialTitolo?: string;
    initialTags?: string[];
    initialDescrizione?: string;
    initialParams?: QueryParamDef[];
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Metadatas:
 * pannello metadata della query ad-hoc (titolo, descrizione, tags) e gestione parametri runtime.
 * Espone il draft al parent tramite callback `onChange`.
 * @returns
 */
export function Metadatas({
    rolesOptions = [],
    onChange,
    mediaQuery,
    resetSignal,
    initialTitolo = "",
    initialTags = [],
    initialDescrizione = "",
    initialParams = [],
}: MetadatasProps) {
    // stato espansione blocco metadata
    const [expand, setExpand] = useState(true);

    // draft campi metadata query
    const [titolo, setTitolo] = useState(() => initialTitolo);
    const [tags, setTags] = useState<string[]>(() => initialTags);
    const [descrizione, setDescrizione] = useState(() => initialDescrizione);
    // snapshot parametri iniziali usato una sola volta in mount
    const initialBuilderParamsRef = useRef(toBuilderDraftParams(initialParams));
    // stato parametri runtime + helper CRUD
    const {
        params,
        paramKeys,
        addParam,
        removeParam,
        updateParam,
        resetParams,
    } = useBuilderParamsDraft(initialBuilderParamsRef.current);
    // ref callback per evitare dipendenza diretta di onChange nell'effect di publish
    const onChangeRef = useRef(onChange);

    // sincronizza ref callback al variare della prop
    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    /**
     * Reset completo metadati e parametri quando cambia il segnale esterno.
     * Trigger: resetSignal.
     */
    useEffect(() => {
        if (resetSignal === undefined) return;
        setTitolo("");
        setTags([]);
        setDescrizione("");
        resetParams();
    }, [resetParams, resetSignal]);

    // opzioni select ruoli costruite da rolesOptions
    const tagOptions = useMemo<FDSelectOption<string>[]>(
        () =>
            rolesOptions.map((role) => ({
                value: String(role.id),
                label: `${role.ruolo} (${role.id})`,
            })),
        [rolesOptions]
    );

    /**
     * Propaga al parent ogni variazione del draft corrente.
     * Trigger: metadata + params + keys.
     */
    useEffect(() => {
        onChangeRef.current?.({
            titolo,
            descrizione,
            tags,
            params,
            paramKeys,
        });
    }, [descrizione, paramKeys, params, tags, titolo]);

    return (
        <FDBox
            variant="gradient-simple"
            border={true}
            radius="lg" pad="md"
            className="flex flex-col col-span-12 lg:col-span-3 w-full h-auto lg:h-full min-h-0 max-h-[600px] lg:max-h-none overflow-hidden gap-2"
        >
            <div className="flex items-center w-full justify-between">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <NoteIcon className="text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10" />
                        <div>
                            <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                                Query Metadata
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Compila i campi per salvare la query e renderla disponibile agli altri utenti
                            </p>
                        </div>
                    </div>
                </div>

                {mediaQuery !== "lg" ? (
                    <FDButton
                        rightIcon={expand ? LiaCompressArrowsAltSolid({}) : IoExpandOutline({})}
                        radius="md"
                        size="small"
                        variant="outline"
                        color="neutral"
                        onClick={() => setExpand((prev) => !prev)}
                    >
                        {expand ? "Riduci" : "Espandi"}
                    </FDButton>
                ) : (
                    <FDIconButton
                        icon={expand ? LiaCompressArrowsAltSolid({}) : IoExpandOutline({})}
                        size="small"
                        onClick={() => setExpand((prev) => !prev)}
                    />
                )}
            </div>

            {expand && (
                <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-1">
                        <FDInput
                            placeholder="Titolo *"
                            size="sm"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            value={titolo}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                setTitolo(event.target.value)
                            }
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
                </div>
            )}

            <div className="flex min-h-0 flex-1 flex-col gap-2">
                <div className="flex items-center w-full justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <BookmarkIcon className="text-lg h-9 w-9 min-w-[34px] p-1.5 flex items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm dark:bg-white/10" />
                            <div>
                                <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                                    Parametri
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Aggiungi i parametri runtime per la query
                                </p>
                            </div>
                        </div>
                    </div>
                    {mediaQuery !== "lg" ? (
                        <FDButton
                            radius="md"
                            size="small"
                            variant="outline"
                            color="success"
                            rightIcon={IoAddOutline({})}
                            onClick={addParam}
                        >
                            Aggiungi
                        </FDButton>
                    ) : (
                        <FDIconButton
                            icon={IoAddOutline({})}
                            size="small"
                            onClick={addParam}
                            variant="success"
                        />
                    )}
                </div>

                {params.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 h-fit gap-2  min-h-0 overflow-y-auto max-h-[400px] lg:max-h-none overflow-x-hidden pr-2 pb-1">
                        {params.map((param) => (
                            <ParamItem
                                key={param.id}
                                param={param}
                                onChange={(nextParam) => updateParam(param.id, nextParam)}
                                onRemove={() => removeParam(param.id)}
                            />
                        ))}
                    </div>
                ) : (
                    <div
                        className="p-4 flex items-center justify-center gap-2 space-y-2
                                    bg-blue-100/50 dark:bg-blue-800/10 text-blue-500 dark:text-blue-400
                                    border border-blue-500 border-dashed
                                    rounded-md"
                    >
                        <FaceErrorIcon size={40} />
                        <span>Nessun parametro aggiunto</span>
                    </div>
                )}
            </div>
        </FDBox>
    );
}

export default Metadatas;
