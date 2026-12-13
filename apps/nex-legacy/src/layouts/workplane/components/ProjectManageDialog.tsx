import React, { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiEdit2, FiFolder, FiTrash2 } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import ProjectAudienceEditor from "./ProjectAudienceEditor";
import type { WorkplaneProjectAudienceMode } from "../types";
import { FDTextArea } from "@nex/fd-ui";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import type { WorkplaneProject } from "../types";

type Props = {
    open: boolean;
    onClose: () => void;
    onProjectChanged: (project: WorkplaneProject) => void;
    onProjectDeleted: (projectId: string) => void;
};

const sortProjects = (items: WorkplaneProject[]) => [...items].sort((a, b) => a.name.localeCompare(b.name, "it"));

/**
 * Dedicated project administration surface. The server remains authoritative:
 * deletion is refused while even one practice still references the project.
 */
export default function ProjectManageDialog({ open, onClose, onProjectChanged, onProjectDeleted }: Props) {
    const [projects, setProjects] = useState<WorkplaneProject[]>([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const moreBusy = useRef(false);

    const [editing, setEditing] = useState<WorkplaneProject | null>(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editSupplierMode, setEditSupplierMode] = useState(false);
    const [editAudienceMode, setEditAudienceMode] = useState<WorkplaneProjectAudienceMode>("ALL");
    const [editAudienceUserIds, setEditAudienceUserIds] = useState<string[]>([]);
    const [userLabels, setUserLabels] = useState<Record<string, string>>({});
    const [editBusy, setEditBusy] = useState(false);
    const [editError, setEditError] = useState("");

    const [deleting, setDeleting] = useState<WorkplaneProject | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        setLoading(true); setError(""); setNotice("");
        setEditing(null); setDeleting(null);
        workplaneApi.managedProjects(1, controller.signal)
            .then((result) => {
                if (controller.signal.aborted) return;
                setProjects(result.items);
                setPage(result.page);
                setTotal(result.total);
            })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [open]);

    const loadMore = useCallback(async () => {
        if (moreBusy.current || loadingMore || projects.length >= total) return;
        moreBusy.current = true; setLoadingMore(true); setError("");
        try {
            const result = await workplaneApi.managedProjects(page + 1);
            setProjects((existing) => {
                const byId = new Map(existing.map((project) => [project.id, project]));
                result.items.forEach((project) => byId.set(project.id, project));
                return sortProjects(Array.from(byId.values()));
            });
            setPage(result.page);
            setTotal(result.total);
        } catch (reason) { setError(normalizeWorkplaneError(reason)); }
        finally { moreBusy.current = false; setLoadingMore(false); }
    }, [loadingMore, page, projects.length, total]);

    const beginEdit = (project: WorkplaneProject) => {
        setEditing(project);
        setEditName(project.name);
        setEditDescription(project.description ?? "");
        setEditSupplierMode(project.partyType === "SUPPLIER");
        setEditAudienceMode(project.audienceMode ?? "ALL");
        setEditAudienceUserIds(project.audienceUserIds ?? []);
        setUserLabels({});
        const ids = project.audienceUserIds ?? [];
        // Bounded requests keep URL length predictable with large project audiences.
        void Promise.all(Array.from({ length: Math.ceil(ids.length / 50) }, (_, n) => workplaneApi.projectAudienceUsers(ids.slice(n * 50, n * 50 + 50))))
            .then(results => {
                const labels: Record<string, string> = {};
                for (const user of results.flatMap(result => result.items)) labels[user.id] = [user.nome, user.cognome].filter(Boolean).join(" ") || user.email || "Utente selezionato";
                setUserLabels(labels);
            }).catch(() => { /* Fail closed on save via server-side ID validation; cached names are decorative. */ });
        setEditError("");
        setNotice("");
    };

    const saveEdit = async () => {
        if (!editing || editBusy) return;
        const name = editName.trim();
        if (!name) { setEditError("Inserisci il nome del progetto."); return; }
        if (editAudienceMode !== "ALL" && editAudienceUserIds.length === 0) { setEditError("Seleziona almeno un utente."); return; }
        setEditBusy(true); setEditError("");
        try {
            const updated = await workplaneApi.updateProject(editing.id, {
                name,
                description: editDescription.trim() || null,
                partyType: editSupplierMode ? "SUPPLIER" : "CUSTOMER",
                audienceMode: editAudienceMode, audienceUserIds: editAudienceUserIds,
                expectedVersion: editing.version,
            });
            // The managed list remains available even if the editor excludes themselves.
            setProjects((current) => sortProjects(current.map((project) => project.id === updated.id ? updated : project)));
            onProjectChanged(updated);
            setEditing(null);
            setNotice(`Progetto “${updated.name}” aggiornato correttamente.`);
            try {
                const refreshed = await workplaneApi.managedProjects(1);
                setProjects(refreshed.items); setPage(refreshed.page); setTotal(refreshed.total);
            } catch { setNotice("Modifica salvata. Aggiorna la pagina per ricaricare la gestione progetti."); }
        } catch (reason) { setEditError(normalizeWorkplaneError(reason)); }
        finally { setEditBusy(false); }
    };

    const beginDelete = (project: WorkplaneProject) => {
        setDeleting(project);
        setDeleteError("");
        setNotice("");
    };

    const confirmDelete = async () => {
        if (!deleting || deleteBusy) return;
        setDeleteBusy(true); setDeleteError("");
        try {
            await workplaneApi.deleteProject(deleting.id, deleting.version);
            const deletedId = deleting.id;
            const deletedName = deleting.name;
            setProjects((current) => current.filter((project) => project.id !== deletedId));
            setTotal((current) => Math.max(0, current - 1));
            onProjectDeleted(deletedId);
            setDeleting(null);
            setNotice(`Progetto “${deletedName}” eliminato correttamente.`);
        } catch (reason) { setDeleteError(normalizeWorkplaneError(reason)); }
        finally { setDeleteBusy(false); }
    };

    const handleClose = () => {
        if (editBusy || deleteBusy) return;
        if (editing) { setEditing(null); setEditError(""); return; }
        if (deleting) { setDeleting(null); setDeleteError(""); return; }
        onClose();
    };

    const title = editing ? "Modifica progetto" : deleting ? "Elimina progetto" : "Gestione progetti";
    const actions = editing ? (
        <>
            <FDButton asMotion={false} variant="outline" color="neutral" onClick={handleClose} disabled={editBusy}>Annulla</FDButton>
            <FDButton asMotion={false} color="primary" onClick={() => void saveEdit()} loading={editBusy}>Salva modifiche</FDButton>
        </>
    ) : deleting ? (
        <>
            <FDButton asMotion={false} variant="outline" color="neutral" onClick={handleClose} disabled={deleteBusy}>Annulla</FDButton>
            <FDButton asMotion={false} color="error" onClick={() => void confirmDelete()} loading={deleteBusy}>Elimina progetto</FDButton>
        </>
    ) : (
        <FDButton asMotion={false} variant="outline" color="neutral" onClick={handleClose}>Chiudi</FDButton>
    );

    return (
        <FDDialog open={open} onClose={handleClose} title={title} titleIcon={<FiFolder />} size="2xl"
            customActions={actions} disableBackdropClose={editBusy || deleteBusy}>
            {editing ? (
                <div className="space-y-5 py-2">
                    <button type="button" onClick={handleClose} disabled={editBusy}
                        className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-50 dark:text-sky-300 dark:hover:bg-sky-950/40">
                        <FiArrowLeft aria-hidden="true" /> Torna ai progetti
                    </button>
                    <FDInput label="Nome progetto" value={editName} maxLength={160} required fullWidth
                        onChange={(event) => setEditName(event.target.value)} />
                    <FDTextArea label="Descrizione (facoltativa)" value={editDescription} maxLength={4000} rows={3}
                        onChange={(event) => setEditDescription(event.target.value)} fullWidth />
                    <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-neutral-700">
                        <input type="checkbox" checked={editSupplierMode} disabled={editBusy} onChange={event => setEditSupplierMode(event.target.checked)}
                            className="h-4 w-4 accent-sky-600" />
                        <span><strong>Selezione fornitori</strong><span className="block text-xs text-slate-500 dark:text-slate-400">Influenza le nuove pratiche; non modifica gli snapshot storici.</span></span>
                    </label>
                    <ProjectAudienceEditor mode={editAudienceMode} userIds={editAudienceUserIds} disabled={editBusy}
                        selectedLabels={userLabels} onChange={(mode, ids) => { setEditAudienceMode(mode); setEditAudienceUserIds(ids); }} />
                    {editError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{editError}</p>}
                </div>
            ) : deleting ? (
                <div className="space-y-3 text-sm">
                    <button type="button" onClick={handleClose} disabled={deleteBusy}
                        className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-50 dark:text-sky-300 dark:hover:bg-sky-950/40">
                        <FiArrowLeft aria-hidden="true" /> Torna ai progetti
                    </button>
                    <p>Stai per eliminare <strong>{deleting.name}</strong>.</p>
                    <p>Il sistema consentirà l'operazione soltanto se il progetto è completamente vuoto. Se contiene ancora pratiche, devi eliminarle prima e attendere il completamento della loro cancellazione.</p>
                    <p className="font-medium text-rose-700 dark:text-rose-300">Le pratiche non verranno mai lasciate senza progetto.</p>
                    {deleteError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950/30 dark:text-red-300">{deleteError}</p>}
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-slate-300">
                        Puoi modificare nome, descrizione, tipo di anagrafica e utenti autorizzati dei progetti. Un progetto può essere eliminato solo quando non contiene più alcuna pratica: le pratiche non vengono spostate o scollegate automaticamente.
                    </div>
                    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{notice}</p>}
                    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
                    {loading && <p role="status" className="py-6 text-center text-sm text-slate-500">Caricamento progetti...</p>}
                    {!loading && !error && projects.length === 0 && (
                        <p role="status" className="py-8 text-center text-sm text-slate-500">Nessun progetto attivo disponibile.</p>
                    )}
                    {!loading && projects.length > 0 && (
                        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-neutral-700 dark:border-neutral-700">
                            {projects.map((project) => (
                                <div key={project.id} className="flex flex-col gap-3 bg-white p-4 dark:bg-neutral-900 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">{project.name}</p>
                                        <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">{project.partyType === "SUPPLIER" ? "Fornitori" : "Clienti"} · {project.audienceMode === "ONLY" ? `Solo ${(project.audienceUserIds ?? []).length} utenti` : project.audienceMode === "ALL_EXCEPT" ? `Tutti tranne ${(project.audienceUserIds ?? []).length} utenti` : "Tutti gli utenti"}</p>
                                        <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
                                            {project.description?.trim() || "Nessuna descrizione"}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <FDIconButton asMotion={false} variant="text" size="medium" ariaLabel={`Modifica ${project.name}`}
                                            dataTooltipId="general-workplane-tooltip" dataTooltipContent="Modifica progetto"
                                            onClick={() => beginEdit(project)} icon={<FiEdit2 size={18} />} />
                                        <FDIconButton asMotion={false} variant="danger" size="medium" ariaLabel={`Elimina ${project.name}`}
                                            dataTooltipId="general-workplane-tooltip" dataTooltipContent="Elimina progetto"
                                            onClick={() => beginDelete(project)} icon={<FiTrash2 size={18} />} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {projects.length < total && (
                        <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                            <span>Progetti caricati: {projects.length} di {total}</span>
                            <FDButton asMotion={false} size="sm" variant="outline" loading={loadingMore} onClick={() => void loadMore()}>
                                Carica altri
                            </FDButton>
                        </div>
                    )}
                </div>
            )}
        </FDDialog>
    );
}
