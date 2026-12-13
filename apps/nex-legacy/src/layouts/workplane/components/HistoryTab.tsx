import React, { useEffect, useState } from "react";
import { FDButton } from "@nex/fd-ui";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import { formatWorkplaneDate } from "../presentation";
import type { WorkplanePage, WorkplaneEvent } from "../types";
import WorkplanePerson from "./WorkplanePerson";

interface Props { taskId: string }
const empty: WorkplanePage<WorkplaneEvent> = { items: [], page: 1, limit: 25, total: 0 };
const labels: Record<string, string> = {
    TASK_CREATED: "Pratica creata", TASK_UPDATED: "Pratica modificata",
    TASK_ASSIGNED: "Responsabile assegnato", TASK_PARTICIPANT_ADDED: "Partecipante aggiunto",
    TASK_CLOSED: "Pratica chiusa", TASK_REOPENED: "Pratica riaperta",
    COMMENT_ADDED: "Nuovo commento", ATTACHMENT_ADDED: "Allegato caricato",
};

/** Chronology is read only, server paged and mounted only when its tab is selected. */
export default function HistoryTab({ taskId }: Props) {
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<WorkplanePage<WorkplaneEvent>>(empty);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => setPage(1), [taskId]);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true); setError("");
        workplaneApi.events(taskId, page, controller.signal)
            .then((data) => { if (!controller.signal.aborted) setResult(data); })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [taskId, page]);
    const totalPages = Math.max(1, Math.ceil(result.total / 25));
    return (
        <section aria-label="Cronologia della pratica" className="space-y-4">
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {loading && <p role="status" className="text-sm text-slate-500">Caricamento cronologia...</p>}
            {!loading && !result.items.length && !error && <p className="text-sm text-slate-500">Nessun evento registrato.</p>}
            <ol className="space-y-2">
                {result.items.map((event) => (
                    <li key={event.id} className="rounded-xl border border-slate-200 dark:border-neutral-700 p-3">
                        <p className="font-medium text-sm">{labels[event.type] ?? event.type}</p>
                        <p className="text-xs text-slate-500">{formatWorkplaneDate(event.occurredAt)} · Versione {event.version}</p>
                        <div className="mt-2">{event.actorId ? <WorkplanePerson user={event.actor} compact /> : <span className="text-xs text-slate-500">Sistema</span>}</div>
                    </li>
                ))}
            </ol>
            <nav aria-label="Paginazione cronologia" className="flex justify-between items-center gap-2">
                <FDButton asMotion={false} variant="outline" size="sm" disabled={page <= 1 || loading}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}>Precedente</FDButton>
                <span className="text-xs text-slate-500">{page} / {totalPages}</span>
                <FDButton asMotion={false} variant="outline" size="sm" disabled={page >= totalPages || loading}
                    onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Successiva</FDButton>
            </nav>
        </section>
    );
}
