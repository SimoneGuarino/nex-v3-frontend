import React, { useRef, useState } from "react";
import { FDBox } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { FiEdit3, FiSliders } from "react-icons/fi";
import { buildOperationalTaskPatch, draftFromTask, type OperationalTaskDraft } from "../operationalDraft";
import type { WorkplaneOptions, WorkplaneProject, WorkplaneTaskDetail, WorkplaneTaskPatch } from "../types";
import WorkplaneOperationalFields from "./WorkplaneOperationalFields";

interface Props {
    task: WorkplaneTaskDetail;
    options: WorkplaneOptions;
    projects: WorkplaneProject[];
    busy: boolean;
    onCancel: () => void;
    onSave: (changes: WorkplaneTaskPatch) => void;
}

/** Embedded operational form. SidePanelShell owns the persistent Cancel / Save footer. */
export default function TaskEditPanel({ task, options, projects, busy, onCancel: _onCancel, onSave }: Props) {
    const initialTask = useRef(task).current;
    const [operational, setOperational] = useState<OperationalTaskDraft>(() => draftFromTask(task, () => crypto.randomUUID()));
    const [error, setError] = useState("");
    const updateV2 = (changes: Partial<OperationalTaskDraft>) => {
        if (busy) return;
        setOperational(current => ({ ...current, ...changes }));
        setError("");
    };
    const save = () => {
        try { onSave(buildOperationalTaskPatch(operational, initialTask)); }
        catch (reason) { setError(reason instanceof Error ? reason.message : "Dati non validi."); }
    };

    return (
        <form id="workplane-edit-form" aria-label="Modifica pratica" className="min-w-0 space-y-4" onSubmit={(event) => { event.preventDefault(); save(); }}>
            <FDBox variant="solid" color="light" radius="xl" border shadow="sm" className="min-w-0 overflow-hidden nex-op-workplane-card">
                <header className="flex items-center gap-3 border-b nex-op-border px-4 py-3 sm:px-5">
                    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl nex-op-status-info"><FiEdit3 size={22} /></span>
                    <div><h4 className="text-sm font-bold nex-op-text">Dati principali</h4><p className="text-xs nex-op-muted">Titolo, descrizione e progetto della pratica</p></div>
                </header>
                <div className="grid min-w-0 grid-cols-1 gap-4 px-4 py-4 sm:px-5">
                    <FDInput label="Titolo" value={operational.title} maxLength={240} fullWidth required disabled={busy}
                        onChange={(event) => updateV2({ title: event.target.value })} />
                    <FDTextArea label="Descrizione" value={operational.description} rows={4} maxLength={20000} fullWidth disabled={busy}
                        onChange={(event) => updateV2({ description: event.target.value })} />
                    <FDSelect label="Progetto" fullWidth menuPortal searchable disabled={busy} value={operational.projectId}
                        options={projects.filter((project) => project.status === "ACTIVE" || project.id === task.projectId)
                            .map((project) => ({ value: project.id, label: project.name }))}
                        onChange={(value) => {
                            const projectId = typeof value === "string" ? value : task.projectId;
                            if (projectId === operational.projectId) return;
                            const nextType = projects.find(project => project.id === projectId)?.partyType ?? "CUSTOMER";
                            updateV2({ projectId, partyType: nextType, customerId: nextType === operational.partyType ? operational.customerId : "" });
                        }} />
                </div>
            </FDBox>

            <FDBox variant="solid" color="light" radius="xl" border shadow="sm" className="min-w-0 overflow-hidden nex-op-workplane-card">
                <header className="flex items-center gap-3 border-b nex-op-border px-4 py-3 sm:px-5">
                    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl nex-op-status-info"><FiSliders size={22} /></span>
                    <div><h4 className="text-sm font-bold nex-op-text">Impostazioni</h4><p className="text-xs nex-op-muted">Priorità, contesto, visibilità e avanzamento</p></div>
                </header>
                <div className="grid min-w-0 grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
                    <FDSelect label="Priorità" fullWidth menuPortal disabled={busy} value={operational.priority} options={options.priority}
                        onChange={(value) => updateV2({ priority: typeof value === "string" ? value : task.priority })} />
                    <FDSelect label="Contesto" fullWidth menuPortal disabled={busy} value={operational.context} options={options.context}
                        onChange={(value) => updateV2({ context: typeof value === "string" ? value : task.context })} />
                    <FDSelect label="Visibilità" fullWidth menuPortal disabled={busy} value={operational.visibility}
                        options={task.ownerId ? options.visibility : options.visibility.filter((option) => option.value === "INTERNAL")}
                        onChange={(value) => updateV2({ visibility: value === "PRIVATE" ? "PRIVATE" : "INTERNAL" })} />
                    <FDInput label="Avanzamento (%)" type="number" min={0} max={100} step={1} fullWidth disabled={busy}
                        value={operational.progress}
                        onChange={(event) => updateV2({ progress: Number(event.target.value) })} />
                </div>
            </FDBox>

            <WorkplaneOperationalFields draft={operational} onChange={updateV2} disabled={busy}
                initialCustomer={task.supplier
                    ? { id: task.supplier.supplierId, codiceCliente: task.supplier.supplierCode, ragioneSociale: task.supplier.supplierName }
                    : task.customer ? { id: task.customer.customerId, codiceCliente: task.customer.customerCode, ragioneSociale: task.customer.customerName } : null} />

            {error && <p role="alert" className="rounded-lg nex-op-status-danger p-3 text-sm">{error}</p>}
        </form>
    );
}
