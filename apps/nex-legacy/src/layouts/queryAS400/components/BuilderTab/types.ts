import type { QueryParamDef } from "../../types";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
export interface BuilderParamDraft extends QueryParamDef {
    id: number;
    required: boolean;
}

export interface BuilderMetadataDraft {
    titolo: string;
    descrizione: string;
    tags: string[];
    params: BuilderParamDraft[];
    paramKeys: string[];
}

// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
/**
 * Factory parametro vuoto per il builder metadata/params.
 * @param id
 * @returns
 */
export function createEmptyBuilderParam(id: number): BuilderParamDraft {
    return {
        id,
        key: "",
        label: "",
        type: "STRING",
        required: true,
        description: null,
    };
}
