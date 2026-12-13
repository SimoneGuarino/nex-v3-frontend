import React, { useEffect, useRef, useState } from "react";
import { FDDialog } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import ProjectAudienceEditor from "./ProjectAudienceEditor";
import type { WorkplaneProjectAudienceMode } from "../types";
import { FDTextArea } from "@nex/fd-ui";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import type { WorkplaneProject } from "../types";

type Props = { open: boolean; onClose: () => void; onCreated: (project: WorkplaneProject) => void };

/** A stable key survives a failed request, so a retry cannot create two projects. */
export default function ProjectCreateDialog({ open, onClose, onCreated }: Props) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [supplierMode, setSupplierMode] = useState(false);
    const [audienceMode, setAudienceMode] = useState<WorkplaneProjectAudienceMode>("ALL");
    const [audienceUserIds, setAudienceUserIds] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const key = useRef("");
    const submitting = useRef(false);
    useEffect(() => {
        if (!open) return;
        setName(""); setDescription(""); setSupplierMode(false); setAudienceMode("ALL"); setAudienceUserIds([]); setError("");
        key.current = crypto.randomUUID();
    }, [open]);

    const close = () => { if (!submitting.current) onClose(); };
    const submit = async () => {
        if (submitting.current) return;
        if (!name.trim()) { setError("Inserisci il nome del progetto."); return; }
        if (audienceMode !== "ALL" && audienceUserIds.length === 0) { setError("Seleziona almeno un utente per la visibilità del progetto."); return; }
        submitting.current = true; setBusy(true); setError("");
        try {
            const created = await workplaneApi.createProject({ name: name.trim(), description: description.trim(), partyType: supplierMode ? "SUPPLIER" : "CUSTOMER", audienceMode, audienceUserIds }, key.current);
            onCreated(created);
            onClose();
        } catch (err) { setError(normalizeWorkplaneError(err)); }
        finally { submitting.current = false; setBusy(false); }
    };

    return (
        <FDDialog open={open} onClose={close} title="Nuovo progetto" size="lg" confirmText="Crea progetto"
            onConfirm={() => { void submit(); }} loading={busy} disableBackdropClose={busy}>
            <div className="space-y-5 py-2">
                <FDInput label="Nome progetto" value={name} maxLength={160} required fullWidth
                    onChange={(event) => setName(event.target.value)} />
                <FDTextArea label="Descrizione (facoltativa)" value={description} maxLength={4000} rows={3}
                    onChange={(event) => setDescription(event.target.value)} fullWidth />
                <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-neutral-700">
                    <input type="checkbox" checked={supplierMode} disabled={busy} onChange={event => setSupplierMode(event.target.checked)}
                        className="h-4 w-4 accent-sky-600" />
                    <span><strong>Selezione fornitori</strong><span className="block text-xs text-slate-500 dark:text-slate-400">Se disattivata, le nuove pratiche selezionano i clienti.</span></span>
                </label>
                <ProjectAudienceEditor mode={audienceMode} userIds={audienceUserIds} disabled={busy} onChange={(mode, ids) => { setAudienceMode(mode); setAudienceUserIds(ids); }} />
                {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            </div>
        </FDDialog>
    );
}
