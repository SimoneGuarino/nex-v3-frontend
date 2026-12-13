import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";
import { type ChangeEvent } from "react";
import { toBackendParamKey, type QueryParamDef, type QueryParamSelectOption } from "../../types";
import { IoCloseOutline, IoAddOutline } from "react-icons/io5";
import type { BuilderParamDraft } from "../BuilderTab/types";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface ParamItemProps {
    param: BuilderParamDraft;
    onChange: (next: BuilderParamDraft) => void;
    onRemove?: () => void;
    onAdd?: () => void;
}

// opzioni tipo parametro disponibili nel builder
const typeOptions: FDSelectOption<QueryParamDef["type"]>[] = [
    { value: "STRING", label: "STRING" },
    { value: "NUMBER", label: "NUMBER" },
    { value: "DATE", label: "DATE" },
    { value: "SELECT", label: "SELECT" },
];


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Card editor di un singolo parametro runtime.
 * Gestisce tipo, label, key, obbligatorieta e opzioni select/date format.
 * @returns
 */
export function ParamItem({ param, onChange, onRemove, onAdd }: ParamItemProps) {
    /**
     * Applica una patch parziale al parametro corrente.
     * @param patch
     */
    const patchParam = (patch: Partial<BuilderParamDraft>) =>
        onChange({ ...param, ...patch });

    /**
     * Cambia tipo parametro e riallinea campi dipendenti:
     * - DATE => dateFormat default + reset selectOptions
     * - SELECT => init selectOptions + reset dateFormat
     * - altri => reset campi specifici
     * @param nextType
     */
    const setType = (nextType: QueryParamDef["type"]) => {
        if (nextType === "DATE") {
            patchParam({
                type: nextType,
                dateFormat: param.dateFormat ?? "YYYYMMDD",
                dateValueType: param.dateValueType ?? "STRING",
                multiOptions: undefined,
                selectOptions: undefined,
            });
            return;
        }

        if (nextType === "SELECT") {
            patchParam({
                type: nextType,
                dateFormat: undefined,
                dateValueType: undefined,
                multiOptions: param.multiOptions ?? false,
                selectOptions:
                    param.selectOptions && param.selectOptions.length > 0
                        ? param.selectOptions
                        : [{ value: "", label: "" }],
            });
            return;
        }

        patchParam({
            type: nextType,
            dateFormat: undefined,
            dateValueType: undefined,
            multiOptions: undefined,
            selectOptions: undefined,
        });
    };

    /**
     * Aggiunge una nuova opzione vuota per parametri SELECT.
     */
    const addSelectOption = () => {
        patchParam({
            selectOptions: [...(param.selectOptions ?? []), { value: "", label: "" }],
        });
    };

    /**
     * Rimuove un'opzione select per indice.
     * @param optionIdx
     */
    const removeSelectOption = (optionIdx: number) => {
        patchParam({
            selectOptions: (param.selectOptions ?? []).filter((_, idx) => idx !== optionIdx),
        });
    };

    /**
     * Aggiorna value/label di una opzione select esistente.
     * @param optionIdx
     * @param patch
     */
    const updateSelectOption = (optionIdx: number, patch: Partial<QueryParamSelectOption>) => {
        const next = [...(param.selectOptions ?? [])];
        next[optionIdx] = { ...(next[optionIdx] ?? { value: "", label: "" }), ...patch };
        patchParam({ selectOptions: next });
    };


    return (
        <FDBox
            radius="xl"
            pad="sm"
            variant="outline"
            color="neutral"
            className="flex flex-col gap-2 relative mt-2 h-fit"
        >
            <FDIconButton
                variant="danger"
                icon={IoCloseOutline({})}
                className="absolute -top-2 -right-2"
                size="small"
                onClick={onRemove}
            />
            {onAdd && (
                <FDIconButton
                    icon={IoAddOutline({})}
                    className="absolute -top-2 -left-2"
                    size="small"
                    onClick={onAdd}
                    variant="primary"
                />
            )}

            <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col">
                    <span className="text-sm">Key</span>
                    <FDInput
                        variant="outline"
                        color="neutral"
                        size="sm"
                        radius="md"
                        type="text"
                        placeholder="Nome della chiave"
                        value={param.key}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const raw = event.target.value;
                            patchParam({
                                key: raw.trim() ? toBackendParamKey(raw) : "",
                            });
                        }}
                    />
                </div>
                <div className="flex flex-col">
                    <span className="text-sm">Tipo</span>
                    <FDSelect
                        variant="outline"
                        color="neutral"
                        size="sm"
                        radius="md"
                        options={typeOptions}
                        placeholder="Tipologia"
                        value={param.type}
                        onChange={(value) => setType(value as QueryParamDef["type"])}
                    />
                </div>
            </div>

            <div className="w-full flex flex-col">
                <span className="text-sm">Label</span>
                <FDInput
                    variant="outline"
                    color="neutral"
                    size="sm"
                    radius="md"
                    type="text"
                    placeholder="Nome Visualizzato dall'utente"
                    value={param.label}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        patchParam({ label: event.target.value })
                    }
                />
            </div>

            {param.type === "DATE" && (
                <div className="w-full flex flex-col">
                    <span className="text-sm">Formato Data</span>
                    <FDInput
                        variant="outline"
                        color="neutral"
                        size="sm"
                        radius="md"
                        type="text"
                        placeholder="es. YYYYMMDD"
                        value={param.dateFormat ?? ""}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            patchParam({ dateFormat: event.target.value.toUpperCase() })
                        }
                    />
                </div>
            )}

            {param.type === "DATE" && (
                <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm">Valore SQL numerico</span>
                        <FDSwitch
                            size="sm"
                            checked={param.dateValueType === "NUMBER"}
                            onChange={(checked) =>
                                patchParam({ dateValueType: checked ? "NUMBER" : "STRING" })
                            }
                        />
                    </div>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {param.dateValueType === "NUMBER"
                            ? "Senza apici: per colonne DECIMAL/NUMERIC (es. 261001). Formato senza separatori."
                            : "Con apici: per colonne CHAR/VARCHAR (es. '261001')."}
                    </span>
                </div>
            )}

            {param.type === "SELECT" && (
                <div className="col-span-2 flex flex-col gap-2">
                    <span className="text-sm font-semibold">Opzioni Select</span>
                    {(param.selectOptions ?? []).map((option, optionIdx) => (
                        <div key={`${param.id}-select-option-${optionIdx}`} className="flex flex-col w-full gap-1 border border-neutral-200 rounded-xl p-2">
                            <div className="w-full flex flex-col">
                                <span className="text-sm">Valore</span>
                                <FDInput
                                    variant="outline"
                                    color="neutral"
                                    size="sm"
                                    radius="md"
                                    type="text"
                                    placeholder="valore inviato nella query"
                                    value={option.value}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                        updateSelectOption(optionIdx, { value: event.target.value })
                                    }
                                />
                            </div>

                            <div className="w-full flex flex-col">
                                <span className="text-sm">Label</span>
                                <FDInput
                                    variant="outline"
                                    color="neutral"
                                    size="sm"
                                    radius="md"
                                    type="text"
                                    placeholder="Valore visualizzato all'utente"
                                    value={option.label}
                                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                        updateSelectOption(optionIdx, { label: event.target.value })
                                    }
                                />
                            </div>

                            <div className="col-span-2 flex justify-between">
                                <span className="text-xs text-neutral-500">Opzione {optionIdx + 1}</span>
                                <FDButton
                                    size="small"
                                    variant="outline"
                                    color="error"
                                    radius="md"
                                    onClick={() => removeSelectOption(optionIdx)}
                                >
                                    Rimuovi
                                </FDButton>
                            </div>
                        </div>
                    ))}

                    <FDButton
                        size="small"
                        variant="outline"
                        radius="md"
                        onClick={addSelectOption}
                    >
                        Aggiungi opzione
                    </FDButton>
                </div>
            )}

            <div className="col-span-2 flex flex-col gap-1">
                {param.type === "SELECT" && (
                    <div className="ml-auto flex items-center gap-1">
                        <span className="text-sm">Più opzioni</span>
                        <FDSwitch
                            size="sm"
                            checked={Boolean(param.multiOptions)}
                            onChange={(nextChecked) => patchParam({ multiOptions: nextChecked })}
                        />
                    </div>
                )}
                <div className="ml-auto flex items-center gap-1">
                    <span className="text-sm">Facoltativo</span>
                    <FDSwitch
                        size="sm"
                        checked={!param.required}
                        onChange={(nextOptional) => patchParam({ required: !nextOptional })}
                    />
                </div>
            </div>
        </FDBox>
    );
}

export default ParamItem;
