import React from "react";
import UserPicker from "./UserPicker";
import type { WorkplaneProjectAudienceMode } from "../types";

type Props = {
    mode: WorkplaneProjectAudienceMode;
    userIds: string[];
    onChange: (mode: WorkplaneProjectAudienceMode, userIds: string[]) => void;
    disabled?: boolean;
    selectedLabels?: Record<string, string>;
};

const MODES: Array<{ value: WorkplaneProjectAudienceMode; title: string; description: string }> = [
    { value: "ALL", title: "Tutti gli utenti", description: "Comportamento predefinito: nessuna restrizione aggiuntiva sul progetto." },
    { value: "ONLY", title: "Solo utenti selezionati", description: "Il progetto e le sue pratiche saranno accessibili esclusivamente agli utenti indicati." },
    { value: "ALL_EXCEPT", title: "Tutti tranne utenti selezionati", description: "Gli utenti indicati non vedranno il progetto né le sue pratiche." },
];

/** Selection is by immutable user ID; emails are labels, never authorization keys. */
export default function ProjectAudienceEditor({ mode, userIds, onChange, disabled = false, selectedLabels }: Props) {
    return <fieldset className="rounded-xl border border-slate-200 p-3 dark:border-neutral-700" disabled={disabled}>
        <legend className="px-1 text-sm font-semibold text-slate-900 dark:text-white">Chi può visualizzare il progetto?</legend>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Questa regola limita anche la selezione del progetto e tutte le pratiche collegate, indipendentemente dai PEX concessi.</p>
        <div className="space-y-2 mb-3">
            {MODES.map(item => <label key={item.value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-neutral-700">
                <input type="radio" name="workplane-project-audience" checked={mode === item.value} disabled={disabled}
                    onChange={() => onChange(item.value, [])} className="mt-1 h-4 w-4 accent-sky-600" />
                <span className="min-w-0"><span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{item.title}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{item.description}</span></span>
            </label>)}
        </div>
        {mode !== "ALL" && <UserPicker mode="multiple" label="Utenti del progetto" value={userIds}
            onChange={ids => onChange(mode, ids)} disabled={disabled} selectedLabels={selectedLabels} />}
        {mode !== "ALL" && userIds.length === 0 && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">Seleziona almeno un utente per salvare questa modalità.</p>}
    </fieldset>;
}
