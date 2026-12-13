import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FDBox } from "@nex/fd-ui";
import { FiActivity, FiArrowLeft, FiCalendar, FiCheckCircle, FiClipboard, 
    FiClock, FiEdit3, FiEye, FiFileText, FiFlag, FiFolder, FiHash, FiMessageSquare, 
    FiPaperclip, FiRotateCcw, FiShield, FiTrash2, FiUser, FiUserPlus, FiUsers } from "react-icons/fi";
import { SidePanelShell } from "@nex/fd-ui";
import { NumberToEuro } from "utils/numberToEuro";
import { FDButton } from "@nex/fd-ui";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import { traceWorkplaneDialog } from "../dialogDiagnostics";
import { formatWorkplaneDate, optionLabel, priorityBadgeClass, formatOperationalBoolean, formatOperationalText, productDispositionLabel, productAnomalyLabel, carrierLabel } from "../presentation";
import { workplaneProgressVisual } from "../workplaneProgress";
import { addParticipantsSequentially, ParticipantBatchError } from "../participantBatch";
import type { WorkplaneOptions, WorkplaneProject, WorkplaneTaskDetail, WorkplaneTaskPatch } from "../types";
import UserPicker from "./UserPicker";
import TaskEditPanel from "./TaskEditPanel";
import CommentsTab from "./CommentsTab";
import AttachmentsTab from "./AttachmentsTab";
import HistoryTab from "./HistoryTab";
import WorkplanePerson, { WorkplaneParticipantGroup, WorkplaneParticipantList } from "./WorkplanePerson";

type Tab = "comments" | "attachments" | "history";
type Mode = "edit" | "assign" | "participant" | null;
interface Props {
    taskId: string | null;
    onClose: () => void;
    onChanged: () => void;
    options: WorkplaneOptions;
    projects: WorkplaneProject[];
}

/** Format the declared amount for display without changing the stored decimal string. */
function formatDeclaredValueEuro(value: string | null | undefined): string {
    if (value == null || value.trim() === "") return "—";
    const normalized = value.trim().replace(",", ".");
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) return formatOperationalText(value);
    const amount = Number(normalized);
    return Number.isFinite(amount) ? NumberToEuro({ convert: amount }) : formatOperationalText(value);
}

/** A compact definition-list row; cards belong to topics rather than individual values. */
function PracticeField({ label, value, icon, tone = "default" }: { label: string; value: React.ReactNode; icon: React.ReactNode; tone?: "default" | "priority" }) {
    return (
        <div className="flex min-w-0 items-start gap-2.5 py-1">
            <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl [&>svg]:h-5 [&>svg]:w-5 ${tone === "priority" ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400" : "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"}`}>{icon}</span>
            <div className="min-w-0 flex-1">
                <dt className="break-words text-xs font-medium leading-4 text-slate-500 dark:text-slate-400">{label}</dt>
                <dd className="mt-0.5 min-w-0 break-words text-sm font-semibold leading-5 text-slate-900 dark:text-neutral-100">{value}</dd>
            </div>
        </div>
    );
}

type PracticeSectionProps = {
    title: string;
    description: string;
    icon: React.ReactNode;
    children: React.ReactNode;
};

/** Shared section anatomy for the request/customer-style Workplane detail only. */
function PracticeSection({ title, description, icon, children }: PracticeSectionProps) {
    return (
        <section aria-label={title} className="min-w-0">
            <FDBox variant="solid" color="light" border radius="xl" shadow="sm"
                className="min-w-0 overflow-hidden border-slate-200/90 bg-white/95 dark:border-neutral-700 dark:bg-neutral-900/90">
                <header className="flex min-w-0 items-start gap-3 border-b border-slate-100 px-4 py-3 dark:border-neutral-700/80 sm:px-5">
                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 text-xl [&>svg]:h-6 [&>svg]:w-6 dark:bg-sky-950/60 dark:text-sky-300">{icon}</span>
                    <div className="min-w-0">
                        <h4 className="text-sm font-bold leading-5 text-slate-900 dark:text-neutral-100">{title}</h4>
                        {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}
                    </div>
                </header>
                <div className="min-w-0 px-4 py-3 sm:px-5">{children}</div>
            </FDBox>
        </section>
    );
}

/** Standalone operation header: the information cards are not present while editing. */
function WorkplaneOperationHeader({ mode, title, onClick, disabled }: {
    mode: Exclude<Mode, null>; title: string; onClick: () => void; disabled: boolean;
}) {
    const config = mode === "edit"
        ? { title: "Modifica pratica", description: "Aggiorna i dati e le impostazioni", icon: <FiEdit3 size={24} /> }
        : mode === "assign"
            ? { title: "Assegna responsabile", description: "Seleziona un utente dalla rubrica NEX", icon: <FiUser size={24} /> }
            : { title: "Aggiungi partecipante", description: "Scegli una persona da coinvolgere", icon: <FiUserPlus size={24} /> };
    return (
        <FDBox variant="solid" color="light" border radius="xl" shadow="sm"
            className="min-w-0 border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4 dark:border-sky-900/50 dark:from-sky-950/40 dark:to-neutral-900 sm:p-5">
            <button type="button" onClick={onClick} disabled={disabled}
                className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 dark:text-sky-300 dark:hover:bg-sky-950"
                aria-label="Torna al dettaglio della pratica"><FiArrowLeft aria-hidden="true" />Torna al dettaglio</button>
            <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-900/70 dark:text-sky-200">{config.icon}</span>
                <div className="min-w-0">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{config.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{config.description}</p>
                    <p className="mt-1 truncate text-xs font-medium text-slate-700 dark:text-slate-300" title={title}>{title}</p>
                </div>
            </div>
        </FDBox>
    );
}

/** Resource-specific actions come from Logistics; FE PEX checks are additional UI gates, never security. */
export default function TaskDetailDialog({ taskId, onClose, onChanged, options, projects }: Props) {
    const { isReady, hasCap } = useAuthz();
    // The selected ID changes synchronously, before its effects reset state. Never display
    // a previous practice (including its actions) during that intervening render.
    const [loadedTask, setLoadedTask] = useState<{ taskId: string; detail: WorkplaneTaskDetail } | null>(null);
    const task = loadedTask?.taskId === taskId ? loadedTask.detail : null;
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const inFlight = useRef(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [conflict, setConflict] = useState(false);
    const [revision, setRevision] = useState(0);
    const [activeTab, setActiveTab] = useState<Tab | null>(null);
    const reduceMotion = useReducedMotion();
    const [mode, setMode] = useState<Mode>(null);
    const [selectedUser, setSelectedUser] = useState("");
    const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
    const [participantsExpanded, setParticipantsExpanded] = useState(false);
    const [confirmClose, setConfirmClose] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    // Retain this key across network retries: the backend may have committed despite a lost response.
    const deletionKey = useRef("");

    useEffect(() => {
        traceWorkplaneDialog('detail-mounted');
        return () => traceWorkplaneDialog('detail-unmounted');
    }, []);
    useEffect(() => { traceWorkplaneDialog('detail-open-state', { open: Boolean(taskId) }); }, [taskId]);

    useEffect(() => {
        setLoadedTask(null); setMode(null); setActiveTab(null); setError("");
        setNotice(""); setConflict(false); setSelectedUser(""); setSelectedParticipants([]);
        setParticipantsExpanded(false); setConfirmClose(false);
        setConfirmDelete(false); deletionKey.current = "";
    }, [taskId]);

    useEffect(() => {
        if (!taskId) return;
        const controller = new AbortController();
        setLoading(true);
        traceWorkplaneDialog('detail-fetch-start');
        workplaneApi.task(taskId, controller.signal)
            .then((value) => { if (!controller.signal.aborted) { traceWorkplaneDialog('detail-fetch-success'); setLoadedTask({ taskId, detail: value }); } })
            .catch((reason) => { if (!controller.signal.aborted) { traceWorkplaneDialog('detail-fetch-error'); setError(normalizeWorkplaneError(reason)); } })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => { traceWorkplaneDialog('detail-fetch-aborted'); controller.abort(); };
    }, [taskId, revision]);

    const projectName = useMemo(() => projects.find((project) => project.id === task?.projectId)?.name ?? task?.projectId ?? "—", [projects, task?.projectId]);

    const safeClose = useCallback((reason: "dismiss" | "footer" = "dismiss") => {
        if (inFlight.current) { traceWorkplaneDialog('detail-close-blocked', { reason }); return; }
        traceWorkplaneDialog('detail-close-accepted', { reason });
        onClose();
    }, [onClose]);

    const dismiss = useCallback((reason: "escape" | "backdrop") => {
        traceWorkplaneDialog('detail-dismiss-reason', { reason });
        // Escape/backdrop return to read mode without unmounting the drawer and losing its scroll context.
        if (mode && !inFlight.current) { setMode(null); setSelectedUser(""); setSelectedParticipants([]); setError(""); return; }
        safeClose("dismiss");
    }, [safeClose, mode]);

    // AttachmentPreviewDialog captures Escape before bubbling, so only the topmost view closes.
    useEffect(() => {
        if (!taskId) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            dismiss("escape");
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [taskId, dismiss]);

    const actions = task?.allowedActions;
    const canAssign = Boolean(isReady && task && actions?.assign &&
        (hasCap(CAPS.WORKPLANE_ASSIGN) || hasCap(CAPS.WORKPLANE_TASKS_MANAGE_VISIBLE)));
    const canReopen = Boolean(isReady && task && actions?.reopen && hasCap(CAPS.WORKPLANE_REOPEN));
    const canDelete = Boolean(isReady && task && actions?.delete);
    const locked = busy || loading;
    const progressVisual = workplaneProgressVisual(task?.progress ?? 0);
    const participants = task?.people?.participants ?? task?.participantIds.map((id) => ({ id, user: null })) ?? [];

    const returnToDetail = () => {
        if (inFlight.current) return;
        setMode(null); setSelectedUser(""); setSelectedParticipants([]); setError("");
    };

    const refreshAfterCollaboration = () => {
        if (!taskId) return;
        setRevision((value) => value + 1);
        onChanged();
    };

    const mutate = async (operation: () => Promise<unknown>, success: string) => {
        if (!task || !taskId || inFlight.current) return;
        inFlight.current = true; setBusy(true); setError(""); setConflict(false);
        let saved = false;
        try {
            await operation(); saved = true;
            setMode(null); setSelectedUser(""); setConfirmClose(false);
            setNotice(success);
            // Mutation DTO is intentionally not reused: GET detail alone contains the authoritative allowedActions.
            setRevision((value) => value + 1);
            onChanged();
        } catch (reason) {
            const versionConflict = (reason as { status?: number })?.status === 409;
            setConflict(versionConflict);
            setError(versionConflict
                ? "Pratica modificata da un altro utente. Nessuna modifica è stata applicata: copia eventuali dati non salvati e scegli «Ricarica dettaglio»."
                : normalizeWorkplaneError(reason));
            if (saved) setNotice("Operazione registrata; ricarica il dettaglio per verificare i dati aggiornati.");
        } finally { inFlight.current = false; setBusy(false); }
    };

    const addSelectedParticipants = async () => {
        if (!task || !taskId || mode !== "participant" || !actions?.addParticipant || !selectedParticipants.length || inFlight.current || loading) return;
        // The directory and the backend both enforce eligibility; this filter also prevents stale selections.
        const excluded = new Set([task.createdBy, task.ownerId, ...task.participantIds].filter(Boolean));
        const pending = [...new Set(selectedParticipants.filter((id) => !excluded.has(id)))];
        if (!pending.length) { setError("Gli utenti selezionati sono già coinvolti nella pratica. Ricarica il dettaglio."); return; }
        inFlight.current = true; setBusy(true); setError(""); setNotice(""); setConflict(false);
        try {
            const result = await addParticipantsSequentially(task.id, pending, task.version, workplaneApi.addParticipant);
            setNotice(`${result.addedIds.length} ${result.addedIds.length === 1 ? "partecipante aggiunto" : "partecipanti aggiunti"}.`);
            setSelectedParticipants([]); setMode(null);
            setRevision((value) => value + 1); onChanged();
        } catch (reason) {
            const added = reason instanceof ParticipantBatchError ? reason.addedIds.length : 0;
            const underlying = reason instanceof ParticipantBatchError ? reason.cause : reason;
            setError(`${added} di ${pending.length} aggiunti con conferma. Operazione interrotta: ${normalizeWorkplaneError(underlying)}. Verifica l'elenco aggiornato prima di riprovare; una risposta persa può aver registrato anche l'ultima richiesta.`);
            setSelectedParticipants([]); setMode(null);
            // Refresh even with zero acknowledged successes: the last request may have committed before a lost response.
            setRevision((value) => value + 1); onChanged();
        } finally { inFlight.current = false; setBusy(false); }
    };

    /** DELETE only acknowledges a durable job; never imply that physical cleanup has finished. */
    const requestDeletion = async () => {
        if (!task || !taskId || !canDelete || !confirmDelete || inFlight.current) return;
        inFlight.current = true; setBusy(true); setError(""); setConflict(false);
        try {
            const result = await workplaneApi.deleteTask(task.id, task.version, deletionKey.current);
            if (result.deletion !== "ACCEPTED") throw new Error("Risposta di cancellazione non valida: verificare lo stato della pratica.");
            // The backend immediately hides DELETING tasks; refresh the list and close this detail.
            traceWorkplaneDialog('detail-close-accepted', { reason: 'delete' });
            onClose();
            onChanged();
        } catch (reason) {
            if ((reason as { status?: number })?.status === 409) {
                setConflict(true);
                setConfirmDelete(false);
                deletionKey.current = "";
                setError("Pratica modificata da un altro utente. Ricarica il dettaglio prima di richiedere la cancellazione.");
            } else {
                // Preserve the idempotency key on timeouts: retrying must not enqueue a second job.
                setError(normalizeWorkplaneError(reason));
            }
        } finally { inFlight.current = false; setBusy(false); }
    };

    const showInitialPlaceholder = Boolean(taskId && !task && !error);
    return (
        <AnimatePresence initial={false}>
            {taskId && (
                <motion.button key="workplane-detail-backdrop" type="button"
                    aria-label="Chiudi dettaglio pratica" onClick={() => dismiss("backdrop")}
                    className="fixed inset-0 z-40 cursor-default bg-black/35 dark:bg-black/55"
                    initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.16 } }}
                    exit={{ opacity: 0, transition: { duration: 0.16 } }} />
            )}
            {taskId && (
                <motion.div key="workplane-detail-layer"
                    className="pointer-events-none fixed inset-0 z-40 flex justify-end"
                    initial={false} animate={{ x: 0 }}
                    exit={{ x: "100%", transition: { duration: 0.22, ease: "easeInOut" } }}>
                    <aside className="relative ml-auto h-full w-full max-w-3xl pointer-events-auto"
                        role="dialog" aria-modal="true" aria-label="Dettaglio pratica Workplane">
                        <SidePanelShell title={mode === "edit" ? "Modifica pratica" : mode === "assign" ? "Assegna responsabile" : mode === "participant" ? "Aggiungi partecipante" : "Dettaglio pratica Workplane"}
                            onClose={() => mode ? returnToDetail() : safeClose("dismiss")} closeDisabled={busy} bodyScrollable
                            bodyClassName="min-h-0 overscroll-contain"
                            footer={
                                mode === null && !canDelete && !actions?.close ? undefined : (
                                    <footer aria-label="Azioni finali pratica"
                                        className="max-h-[55vh] shrink-0 overflow-y-auto border-t border-slate-200 bg-white/95 p-3 dark:border-slate-700 dark:bg-neutral-900/95 sm:p-4">
                                        {mode === null ? (
                                            <>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    {canDelete && task && <FDButton asMotion={false} type="button" color="error" size="sm" variant="outline" disabled={locked}
                                                        onClick={() => {
                                                            if (!deletionKey.current) deletionKey.current = crypto.randomUUID();
                                                            setConfirmDelete(true); setConfirmClose(false); setError("");
                                                        }}><FiTrash2 aria-hidden="true" className="mr-1.5 inline" />Elimina pratica</FDButton>}
                                                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                                                        {actions?.close && task && <FDButton asMotion={false} type="button" color="warning" size="sm" disabled={locked}
                                                            onClick={() => { setConfirmClose(true); setConfirmDelete(false); setError(""); }}><FiCheckCircle aria-hidden="true" className="mr-1.5 inline" />Chiudi pratica</FDButton>}
                                                    </div>
                                                </div>
                                                {confirmClose && actions?.close && task && (
                                                    <div role="group" aria-label="Conferma chiusura pratica"
                                                        className="mt-3 grid min-w-0 gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                                                        <p className="min-w-0 text-xs leading-relaxed sm:text-sm">Confermi la chiusura? I contenuti saranno consultabili in sola lettura e la percentuale rimarrà invariata.</p>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <FDButton asMotion={false} type="button" variant="outline" size="sm" disabled={locked} onClick={() => setConfirmClose(false)}>Annulla</FDButton>
                                                            <FDButton asMotion={false} type="button" color="warning" size="sm" loading={busy} disabled={locked}
                                                                onClick={() => void mutate(() => workplaneApi.closeTask(task.id, task.version), "Pratica chiusa.")}>Conferma chiusura</FDButton>
                                                        </div>
                                                    </div>
                                                )}
                                                {confirmDelete && canDelete && task && (
                                                    <div role="group" aria-label="Conferma cancellazione definitiva"
                                                        className="mt-3 grid min-w-0 gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-100 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                                                        <p className="min-w-0 text-xs leading-relaxed sm:text-sm">Saranno eliminati la pratica, i commenti, gli allegati e la cronologia. La richiesta viene presa in carico e completata in modo asincrono. L'operazione è irreversibile. Confermi?</p>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <FDButton asMotion={false} type="button" variant="outline" size="sm" disabled={locked}
                                                                onClick={() => setConfirmDelete(false)}>Annulla</FDButton>
                                                            <FDButton asMotion={false} type="button" color="error" size="sm" loading={busy} disabled={locked}
                                                                onClick={() => void requestDeletion()}>Conferma cancellazione definitiva</FDButton>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="flex flex-wrap justify-end gap-2">
                                                <FDButton asMotion={false} type="button" variant="outline" disabled={locked} onClick={returnToDetail}>Annulla</FDButton>
                                                {mode === "edit" && actions?.edit && <FDButton asMotion={false} type="submit" form="workplane-edit-form" color="primary" loading={busy} disabled={locked}>Salva modifiche</FDButton>}
                                                {mode === "assign" && canAssign && task && <FDButton asMotion={false} type="button" color="primary" loading={busy}
                                                    disabled={!selectedUser || selectedUser === task.ownerId || locked}
                                                    onClick={() => void mutate(() => workplaneApi.assignTask(task.id, { ownerId: selectedUser, expectedVersion: task.version }), "Responsabile assegnato.")}>Conferma assegnazione</FDButton>}
                                                {mode === "participant" && actions?.addParticipant && task && <FDButton asMotion={false} type="button" color="primary" loading={busy}
                                                    disabled={!selectedParticipants.length || locked}
                                                    onClick={() => void addSelectedParticipants()}>Aggiungi partecipanti ({selectedParticipants.length})</FDButton>}
                                            </div>
                                        )}
                                    </footer>
                                )
                            }>
                            <div className="min-w-0 space-y-3 pb-4 text-sm text-slate-700 dark:text-slate-200 sm:space-y-4">
                                {showInitialPlaceholder && <p role="status" className="text-xs text-slate-500">Caricamento pratica...</p>}
                                {loading && task && <p role="status" className="text-xs text-slate-500">Aggiornamento pratica...</p>}
                                {error && (
                                    <div role="alert" className="space-y-2 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950/30 dark:text-red-300">
                                        <p>{error}</p>
                                        {conflict && <FDButton asMotion={false} size="sm" variant="outline" disabled={locked}
                                            onClick={() => { setMode(null); setConflict(false); setError(""); setRevision((value) => value + 1); }}>
                                            Ricarica dettaglio (scarta modifiche locali)
                                        </FDButton>}
                                    </div>
                                )}
                                {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</p>}
                                {task && (mode === null ? (
                                    <>
                                        <FDBox variant="solid" color="light" border radius="xl" shadow="sm"
                                            className="min-w-0 border-sky-100 bg-gradient-to-br from-sky-50/90 to-white p-4 dark:border-sky-900/50 dark:from-sky-950/40 dark:to-neutral-900 sm:p-5">
                                            <header className="flex min-w-0 items-start gap-3">
                                                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-xl text-sky-700 dark:bg-sky-900/70 dark:text-sky-200"><FiClipboard /></span>
                                                <div className="min-w-0 flex-1 space-y-1.5">
                                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                        <span className="inline-flex min-w-0 items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                                                            <FiHash aria-hidden="true" className="shrink-0" /> <span className="break-all">Pratica {task.id}</span>
                                                        </span>
                                                        <span className={task.status === "OPEN"
                                                            ? "inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                                                            : "inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-neutral-700 dark:text-neutral-100"}>
                                                            <FiCheckCircle aria-hidden="true" />{task.status === "OPEN" ? "Aperta" : "Chiusa"}
                                                        </span>
                                                    </div>
                                                    <h3 className="break-words text-lg font-bold leading-snug tracking-tight text-slate-900 dark:text-white sm:text-xl">{task.title}</h3>
                                                    <p className="flex min-w-0 items-center gap-1.5 break-words text-xs text-slate-600 dark:text-slate-400">
                                                        <FiCalendar aria-hidden="true" className="shrink-0" />Creata il {formatWorkplaneDate(task.createdAt)}
                                                    </p>
                                                </div>
                                            </header>
                                            <div className="mt-4 border-t border-sky-100 pt-3 dark:border-sky-900/60">
                                                <div className="mb-2 flex items-center justify-between gap-2">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"><FiActivity aria-hidden="true" />Avanzamento</span>
                                                    <span className="flex items-center gap-2">
                                                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${progressVisual.badge}`}>{progressVisual.label}</span>
                                                        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{progressVisual.value}%</span>
                                                    </span>
                                                </div>
                                                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-700">
                                                    <motion.div role="progressbar" aria-label="Avanzamento pratica" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressVisual.value}
                                                        className={`h-full rounded-full ${progressVisual.bar}`} initial={false}
                                                        animate={{ width: `${progressVisual.value}%` }}
                                                        transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: "easeOut" }} />
                                                </div>
                                            </div>
                                            <div className="mt-4 flex flex-wrap gap-2" aria-label="Azioni pratica">
                                                {actions?.edit && <FDButton asMotion={false} variant="outline" size="sm" disabled={locked}
                                                    onClick={() => { setMode(mode === "edit" ? null : "edit"); setError(""); }}><FiEdit3 aria-hidden="true" className="mr-1.5 inline" />Modifica dati</FDButton>}
                                                {canAssign && <FDButton asMotion={false} variant="outline" size="sm" disabled={locked}
                                                    onClick={() => { setMode(mode === "assign" ? null : "assign"); setSelectedUser(""); setError(""); }}><FiUser aria-hidden="true" className="mr-1.5 inline" />Assegna</FDButton>}
                                                {actions?.addParticipant && <FDButton asMotion={false} variant="outline" size="sm" disabled={locked}
                                                    onClick={() => { setMode(mode === "participant" ? null : "participant"); setSelectedParticipants([]); setError(""); }}><FiUserPlus aria-hidden="true" className="mr-1.5 inline" />Aggiungi partecipante</FDButton>}
                                                {canReopen && <FDButton asMotion={false} color="primary" size="sm" disabled={locked}
                                                    onClick={() => void mutate(() => workplaneApi.reopenTask(task.id, task.version), "Pratica riaperta.")}><FiRotateCcw aria-hidden="true" className="mr-1.5 inline" />Riapri pratica</FDButton>}
                                            </div>
                                        </FDBox>
                                        {task.status === "CLOSED" && (
                                            <p className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-100">Pratica chiusa: sola lettura fino alla riapertura autorizzata.</p>
                                        )}
                                        <PracticeSection title="Informazioni generali" description="Dati principali e impostazioni della pratica" icon={<FiClipboard />}>
                                            <dl className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-0">
                                                <PracticeField icon={<FiFolder />} label="Progetto" value={projectName} />
                                                <PracticeField icon={<FiFlag />} label="Priorità" tone="priority" value={<span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeClass(task.priority)}`}>{optionLabel(options.priority, task.priority)}</span>} />
                                                <PracticeField icon={<FiClipboard />} label="Contesto" value={optionLabel(options.context, task.context)} />
                                                <PracticeField icon={<FiEye />} label="Visibilità" value={optionLabel(options.visibility, task.visibility)} />
                                                <PracticeField icon={<FiShield />} label="Assegnazione" value={task.assignmentStatus === "PENDING" ? "Da assegnare" : "Assegnata"} />

                                            </dl>
                                        </PracticeSection>

                                        {task.dataVersion !== 2 && (
                                            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                                <strong>Dati operativi da completare.</strong> Questa pratica storica conserva la descrizione originale; cliente, spedizione e prodotti non vengono ricostruiti automaticamente.
                                            </p>
                                        )}
                                        <PracticeSection title={task.supplier ? "Fornitore e spedizione" : "Cliente e spedizione"} description="Dati operativi strutturati della pratica" icon={<FiFolder />}>
                                            <dl className="grid min-w-0 grid-cols-1 gap-x-5 sm:grid-cols-2">
                                                <PracticeField icon={<FiUser />} label={task.supplier ? "Codice fornitore" : "Codice cliente"}
                                                    value={formatOperationalText(task.supplier?.supplierCode ?? task.customer?.customerCode)} />
                                                <PracticeField icon={<FiUsers />} label={task.supplier ? "Fornitore" : "Cliente"}
                                                    value={formatOperationalText(task.supplier?.supplierName ?? task.customer?.customerName)} />
                                                <PracticeField icon={<FiHash />} label="Numero spedizione" value={formatOperationalText(task.shipmentNumber)} />
                                                <PracticeField icon={<FiFlag />} label="Corriere" value={carrierLabel(task.carrier)} />
                                                <PracticeField icon={<FiClipboard />} label="Numero pratica" value={formatOperationalText(task.practiceReference)} />
                                                <PracticeField icon={<FiShield />} label="Assicurazione" value={formatOperationalBoolean(task.insured)} />
                                            </dl>
                                        </PracticeSection>
                                        <PracticeSection title="Prodotti della spedizione" description="Valori dichiarati per riga e destinazione operativa; REL non indica ricondizionamento completato" icon={<FiClipboard />}>
                                            {task.products && task.products.length > 0 ? (
                                                <ul className="grid min-w-0 grid-cols-1 gap-3" aria-label="Prodotti della pratica">
                                                    {task.products.map((line) => (
                                                        <li key={line.lineId} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-neutral-700 dark:bg-neutral-800/70 sm:p-4">
                                                            <div className="mb-2 min-w-0 border-b border-slate-200 pb-2 dark:border-neutral-700">
                                                                <p className="break-all text-sm font-bold text-slate-900 dark:text-white">{formatOperationalText(line.productCode)}</p>
                                                                <p className="break-words text-xs text-slate-600 dark:text-slate-300">{formatOperationalText(line.productDescription)}</p>
                                                            </div>
                                                            <dl className="grid min-w-0 grid-cols-1 gap-x-4 sm:grid-cols-2">
                                                                <PracticeField icon={<FiHash />} label="Quantità" value={formatOperationalText(line.quantity)} />
                                                                <PracticeField icon={<FiClipboard />} label="Valore dichiarato (per riga)" value={formatDeclaredValueEuro(line.declaredValue)} />
                                                                <PracticeField icon={<FiHash />} label="Seriale" value={formatOperationalText(line.serialNumber)} />
                                                                <PracticeField icon={<FiShield />} label="Tipo anomalia" value={productAnomalyLabel(line.anomalyType, line.damaged)} />
                                                                <PracticeField icon={<FiFlag />} label="Destinazione" value={productDispositionLabel(line.disposition)} />
                                                            </dl>
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : <p className="text-sm text-amber-700 dark:text-amber-300">Nessun prodotto registrato: verificare i dati della pratica.</p>}
                                        </PracticeSection>

                                        <PracticeSection title="Persone coinvolte" description="Responsabilità e partecipazione alla pratica" icon={<FiUsers />}>
                                            <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-3 md:divide-x md:divide-slate-200 md:dark:divide-neutral-700">
                                                <div className="min-w-0 space-y-2">
                                                    <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Creatore</h5>
                                                    <WorkplanePerson user={task.people?.creator} />
                                                </div>
                                                <div className="min-w-0 space-y-2 md:pl-4">
                                                    <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Responsabile</h5>
                                                    {task.ownerId ? <WorkplanePerson user={task.people?.owner} /> : <p className="text-sm text-slate-500">Non assegnato</p>}
                                                </div>
                                                <div className="min-w-0 space-y-2 md:pl-4">
                                                    <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Partecipanti</h5>
                                                    <WorkplaneParticipantGroup participants={participants} expanded={participantsExpanded} onToggle={() => setParticipantsExpanded((value) => !value)} />
                                                </div>
                                            </div>
                                            {participantsExpanded && participants.length > 0 && <WorkplaneParticipantList participants={participants} />}
                                        </PracticeSection>

                                        <PracticeSection title="Tracciabilità" description="Versione, assegnazioni e cronologia delle modifiche" icon={<FiClock />}>
                                            <dl className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-0">
                                                <PracticeField icon={<FiUser />} label="Creata da" value={<WorkplanePerson user={task.people?.creator} compact />} />
                                                <PracticeField icon={<FiHash />} label="Versione" value={task.version} />
                                                <PracticeField icon={<FiCalendar />} label="Creata il" value={formatWorkplaneDate(task.createdAt)} />
                                                <PracticeField icon={<FiEdit3 />} label="Modificata il" value={formatWorkplaneDate(task.updatedAt)} />
                                                <PracticeField icon={<FiActivity />} label="Ultima attività" value={formatWorkplaneDate(task.lastActivityAt)} />
                                                <PracticeField icon={<FiUserPlus />} label="Assegnata da" value={task.assignedBy ? <WorkplanePerson user={task.people?.assignedBy} compact /> : "—"} />
                                                <PracticeField icon={<FiCalendar />} label="Assegnata il" value={formatWorkplaneDate(task.assignedAt)} />
                                                {task.status === "CLOSED" && <>
                                                    <PracticeField icon={<FiCheckCircle />} label="Chiusa da" value={task.closedBy ? <WorkplanePerson user={task.people?.closedBy} compact /> : "—"} />
                                                    <PracticeField icon={<FiCalendar />} label="Chiusa il" value={formatWorkplaneDate(task.closedAt)} />
                                                </>}
                                            </dl>
                                        </PracticeSection>

                                        <PracticeSection title="Descrizione della pratica" description="Contesto e informazioni operative" icon={<FiFileText />}>
                                            <p className="min-w-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-200">{task.description || "Nessuna descrizione."}</p>
                                        </PracticeSection>

                                        <PracticeSection title="Collaborazione" description="Commenti, documenti e storico degli eventi" icon={<FiMessageSquare />}>
                                            <nav role="tablist" aria-label="Dettaglio della pratica" className="flex min-w-0 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
                                                {([
                                                    ["comments", `Commenti (${task.commentCount})`, <FiMessageSquare aria-hidden="true" />],
                                                    ["attachments", `Allegati (${task.attachmentCount})`, <FiPaperclip aria-hidden="true" />],
                                                    ["history", "Cronologia", <FiClock aria-hidden="true" />],
                                                ] as const).map(([tab, label, icon]) => (
                                                    <button key={tab} id={`workplane-tab-${tab}`} type="button"
                                                        className={`inline-flex min-w-max flex-1 items-center justify-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors sm:text-sm ${activeTab === tab ? "border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}
                                                        role="tab" aria-controls="workplane-collab-panel" aria-selected={activeTab === tab} disabled={locked}
                                                        tabIndex={activeTab === null ? (tab === "comments" ? 0 : -1) : activeTab === tab ? 0 : -1}
                                                        onKeyDown={(event) => {
                                                            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
                                                            event.preventDefault();
                                                            const tabs: Tab[] = ["comments", "attachments", "history"];
                                                            const index = tabs.indexOf(tab);
                                                            const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[2] : tabs[(index + (event.key === "ArrowRight" ? 1 : 2)) % tabs.length];
                                                            setActiveTab(next);
                                                            event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`#workplane-tab-${next}`)?.focus();
                                                        }}
                                                        onClick={() => setActiveTab(tab)}><span aria-hidden="true" className="inline-flex text-base">{icon}</span>{label}</button>
                                                ))}
                                            </nav>
                                            <div id="workplane-collab-panel" role="tabpanel" aria-labelledby={activeTab ? `workplane-tab-${activeTab}` : undefined} className="min-w-0 pt-3">
                                                {activeTab === null && (
                                                    <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500 dark:bg-neutral-800 dark:text-slate-400">
                                                        Seleziona Commenti, Allegati o Cronologia per consultare i dettagli.
                                                    </p>
                                                )}
                                                {activeTab === "comments" && <CommentsTab key={task.id} taskId={task.id} canWrite={Boolean(actions?.comment)} onChanged={refreshAfterCollaboration} />}
                                                {activeTab === "attachments" && <AttachmentsTab key={task.id} taskId={task.id} canUpload={Boolean(actions?.upload)} onChanged={refreshAfterCollaboration} />}
                                                {activeTab === "history" && <HistoryTab key={task.id} taskId={task.id} />}
                                            </div>
                                        </PracticeSection>
                                    </>
                                ) : (
                                    <div className="min-w-0 space-y-4" aria-label="Vista operativa pratica">
                                        <WorkplaneOperationHeader mode={mode} title={task.title} onClick={returnToDetail} disabled={locked} />
                                        {mode === "edit" && actions?.edit && <TaskEditPanel key={task.id} task={task} options={options} projects={projects} busy={busy}
                                            onCancel={returnToDetail} onSave={(changes: WorkplaneTaskPatch) => void mutate(() => workplaneApi.updateTask(task.id, changes), "Pratica modificata.")} />}
                                        {mode === "assign" && canAssign && (
                                            <PracticeSection title="Seleziona il responsabile" description="La persona selezionata sarà responsabile della pratica" icon={<FiUser />}>
                                                <UserPicker label="Nuovo responsabile" value={selectedUser} disabled={locked}
                                                    onChange={setSelectedUser} excluded={task.ownerId ? [task.ownerId] : []} />
                                            </PracticeSection>
                                        )}
                                        {mode === "participant" && actions?.addParticipant && (
                                            <PracticeSection title="Seleziona i partecipanti" description="Scegli più persone e conferma una sola volta" icon={<FiUserPlus />}>
                                                <UserPicker label="Partecipanti" mode="multiple" value={selectedParticipants} disabled={locked}
                                                    excluded={[task.createdBy, task.ownerId, ...task.participantIds].filter((value): value is string => Boolean(value))}
                                                    onChange={setSelectedParticipants} />
                                            </PracticeSection>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </SidePanelShell>
                    </aside>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
