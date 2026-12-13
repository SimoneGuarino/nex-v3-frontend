import React, { useEffect, useRef, useState } from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import {
    buildOperationalTaskCreateInput, createEmptyOperationalDraft, updateOperationalDraftState,
    type OperationalTaskDraft, type OperationalDraftState,
} from "../operationalDraft";
import type { WorkplaneOptions, WorkplaneProject, WorkplaneTask } from "../types";
import UserPicker from "./UserPicker";
import WorkplaneOperationalFields from "./WorkplaneOperationalFields";
import { FDBox } from "@nex/fd-ui";
import { RiUserSearchLine } from "react-icons/ri";
import { FiAlertCircle, FiX } from "react-icons/fi";

type Props = {
    open: boolean; options: WorkplaneOptions; projects: WorkplaneProject[]; canAssign: boolean;
    onClose: () => void; onCreated: (task: WorkplaneTask) => void;
};

const makeOperationalState = (): OperationalDraftState => ({
    draft: createEmptyOperationalDraft(), idempotencyKey: crypto.randomUUID(),
});

/** The operational form is the only new-practice entrypoint. Historical v1 tasks remain readable. */
export default function TaskCreateDialog({ open, options, projects, canAssign, onClose, onCreated }: Props) {
    const [operational, setOperational] = useState<OperationalDraftState>(makeOperationalState);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);

    useEffect(() => {
        if (!open) return;
        setOperational(makeOperationalState()); setError("");
    }, [open]);

    const updateV2 = (changes: Partial<OperationalTaskDraft>) => {
        if (submitting.current) return;
        setOperational((current) => updateOperationalDraftState(current, changes, () => crypto.randomUUID()));
        setError("");
    };
    const close = () => { if (!submitting.current) onClose(); };
    const submit = async () => {
        if (submitting.current) return;
        let input;
        try {
            input = buildOperationalTaskCreateInput(operational.draft, canAssign);
        } catch (reason) { setError(normalizeWorkplaneError(reason)); return; }
        submitting.current = true; setBusy(true); setError("");
        try {
            const task = await workplaneApi.createTask(input, operational.idempotencyKey);
            onCreated(task); onClose();
        } catch (reason) { setError(normalizeWorkplaneError(reason)); }
        finally { submitting.current = false; setBusy(false); }
    };

    return (
        <FDDialog open={open} onClose={close} title="Nuova pratica" size="2xl" confirmText="Crea pratica"
            onConfirm={() => { void submit(); }} loading={busy} disableBackdropClose={busy} backdropPressGuard>
            <div className="min-w-0 space-y-4">
                {error && (
                    <div role="alert" className="sticky top-0 z-30 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 shadow-md dark:border-red-800 dark:bg-red-950 dark:text-red-100">
                        <FiAlertCircle aria-hidden="true" className="mt-0.5 shrink-0" />
                        <span className="min-w-0 flex-1 break-words">{error}</span>
                        <button type="button" aria-label="Chiudi errore" title="Chiudi errore" onClick={() => setError("")}
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:hover:bg-red-900">
                            <FiX aria-hidden="true" />
                        </button>
                    </div>
                )}
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2"><FDSelect label="Progetto" animatedLabel={false} placeholder="Seleziona il progetto" fullWidth searchable menuPortal
                        value={operational.draft.projectId || undefined} disabled={busy}
                        options={projects.filter(p => p.status === "ACTIVE").map(p => ({ value: p.id, label: p.name }))}
                        onChange={value => {
                            const projectId = typeof value === "string" ? value : "";
                            const nextType = projects.find(p => p.id === projectId)?.partyType ?? "CUSTOMER";
                            updateV2({ projectId, partyType: nextType, customerId: "" });
                        }} /></div>
                    <div className="sm:col-span-2"><FDInput label="Titolo" value={operational.draft.title} maxLength={240} required fullWidth disabled={busy}
                        onChange={event => updateV2({ title: event.target.value })} /></div>
                    <FDSelect label="Priorità" fullWidth menuPortal disabled={busy} value={operational.draft.priority} options={options.priority} clearable={false}
                        onChange={value => updateV2({ priority: typeof value === "string" ? value : "NORMAL" })} />
                    <FDSelect label="Contesto" fullWidth menuPortal disabled={busy} value={operational.draft.context} options={options.context} clearable={false}
                        onChange={value => updateV2({ context: typeof value === "string" ? value : "WORK" })} />
                    <FDSelect label="Visibilità" fullWidth menuPortal disabled={busy} value={operational.draft.visibility} clearable={false}
                        options={canAssign ? options.visibility : options.visibility.filter(v => v.value === "INTERNAL")}
                        onChange={value => updateV2({ visibility: value === "PRIVATE" && canAssign ? "PRIVATE" : "INTERNAL" })} />
                    {canAssign ? <div className="sm:col-span-2">
                        <FDBox variant="solid" color="light" radius="xl" border shadow="sm" className="min-w-0 border-slate-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
                            <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-neutral-700 sm:px-5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><RiUserSearchLine aria-hidden="true" size={21} /></span>
                                <div className="min-w-0"><h3 className="text-sm font-bold text-slate-900 dark:text-white">Seleziona Responsabile</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Dati separati dal titolo per filtri e statistiche future</p></div>
                            </header>
                            <UserPicker label="Responsabile" value={operational.draft.ownerId} disabled={busy || !open} extraClass="sm:p-5"
                                onChange={ownerId => updateV2({ ownerId })} />
                        </FDBox>
                        <p className="mt-1 text-xs text-slate-500">Obbligatorio per una pratica privata.</p>
                    </div>
                        : <p className="sm:col-span-2 text-xs text-slate-500">La creazione non attribuisce il permesso di assegnare un responsabile.</p>}
                </div>
                <WorkplaneOperationalFields draft={operational.draft} onChange={updateV2} disabled={busy || !open} />
                <FDTextArea label="Note operative / descrizione" value={operational.draft.description} rows={4} maxLength={20000} fullWidth disabled={busy}
                    onChange={event => updateV2({ description: event.target.value })} />
            </div>
        </FDDialog>
    );
}
