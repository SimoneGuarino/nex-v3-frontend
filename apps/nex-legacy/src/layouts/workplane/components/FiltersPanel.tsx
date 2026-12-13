import React from "react";
import { FDButton } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import type { TaskFilters } from "../query";
import type { WorkplaneOptions, WorkplaneProject } from "../types";

interface Props {
    draft: TaskFilters;
    onChange: React.Dispatch<React.SetStateAction<TaskFilters>>;
    onApply: () => void;
    onReset: () => void;
    options: WorkplaneOptions;
    projects: WorkplaneProject[];
}

/** Draft changes are isolated from applied query state to prevent a fetch per select interaction. */
export default function FiltersPanel({ draft, onChange, onApply, onReset, options, projects }: Props) {
    const set = (field: keyof TaskFilters, value: string) => onChange((prev) => ({ ...prev, [field]: value }));
    const fields: Array<{ field: keyof TaskFilters; label: string; items: { value: string; label: string }[] }> = [
        { field: "projectId", label: "Progetto", items: projects.map((p) => ({ value: p.id, label: p.name })) },
        { field: "priority", label: "Priorità", items: options.priority },
        { field: "context", label: "Contesto", items: options.context },
        { field: "visibility", label: "Visibilità", items: options.visibility },
        { field: "status", label: "Stato", items: [{ value: "OPEN", label: "Aperta" }, { value: "CLOSED", label: "Chiusa" }] },
        { field: "assignmentStatus", label: "Assegnazione", items: [{ value: "PENDING", label: "Da assegnare" }, { value: "ASSIGNED", label: "Assegnata" }] },
        {
            field: "sort", label: "Ordina per", items: [
                { value: "updatedAt", label: "Ultima modifica" }, { value: "createdAt", label: "Data creazione" },
                { value: "title", label: "Titolo" },
            ]
        },
    ];
    return (
        <div className="w-[min(88vw,380px)] max-h-[min(75vh,680px)] overflow-y-auto space-y-4 p-2" aria-label="Filtri Workplane">
            {/* Header */}
            <div className="text-sm font-medium">Filtra le pratiche</div>

            {fields.map(({ field, label, items }) => (
                <div key={field}>
                    <div className="flex items-center justify-between text-xs mb-1">
                        <span className="opacity-80">{label}</span>
                    </div>
                    <FDSelect
                        // key={field}
                        value={draft[field] || undefined}
                        options={[{ value: "", label: "Tutti" }, ...items]}
                        onChange={(value) => set(field, typeof value === "string" ? value : "")}
                        size="sm"
                        radius="md"
                        variant="outline" color="dark"
                        menuPortal
                        searchable={field === "projectId"}
                        clearable
                        fullWidth
                    />
                </div>
            ))}

            {/* Footer actions */}
            <div className="flex items-center justify-end pt-1">
                <FDButton asMotion={false} variant="outline" color="dark" size="sm" onClick={onReset}>Ripristina</FDButton>
                <FDButton asMotion={false} color="primary" size="sm" onClick={onApply}>Applica</FDButton>
            </div>
        </div>
    );
}
