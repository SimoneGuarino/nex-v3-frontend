import React, { useEffect, useRef, useState } from "react";
import { FiSend, FiUser } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";
import { UserAvatar } from "examples/Navbars/components/userInfo";
import { UserContext } from "context/UserContext";
import { workplaneApi } from "../api";
import { normalizeWorkplaneError } from "../query";
import { formatWorkplaneDate } from "../presentation";
import type { WorkplaneComment } from "../types";
import WorkplanePerson from "./WorkplanePerson";

interface Props { taskId: string; canWrite: boolean; onChanged: () => void }

/** One lazy mounted conversation: bounded cursor reads; never hydrate the whole thread on detail load. */
export default function CommentsTab({ taskId, canWrite, onChanged }: Props) {
    const currentUser = React.useContext(UserContext)?.[0]?.details;
    const [items, setItems] = useState<WorkplaneComment[]>([]);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [moreLoading, setMoreLoading] = useState(false);
    const [error, setError] = useState("");
    const [body, setBody] = useState("");
    const [parentId, setParentId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const inFlight = useRef(false);
    const sending = useRef(false);
    const idempotencyKey = useRef(crypto.randomUUID());
    const pageController = useRef<AbortController | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true); setItems([]); setNextCursor(null); setError("");
        workplaneApi.comments(taskId, null, controller.signal)
            .then((page) => {
                if (controller.signal.aborted) return;
                setItems(page.items); setNextCursor(page.nextCursor);
            })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => { controller.abort(); pageController.current?.abort(); };
    }, [taskId, revision]);

    const loadMore = async () => {
        if (!nextCursor || inFlight.current || loading) return;
        inFlight.current = true; setMoreLoading(true); setError("");
        const controller = new AbortController(); pageController.current = controller;
        try {
            const page = await workplaneApi.comments(taskId, nextCursor, controller.signal);
            if (controller.signal.aborted) return;
            setItems((previous) => {
                const seen = new Set(previous.map((item) => item.id));
                return [...previous, ...page.items.filter((item) => !seen.has(item.id))];
            });
            setNextCursor(page.nextCursor);
        } catch (reason) { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); }
        finally {
            inFlight.current = false;
            if (!controller.signal.aborted) setMoreLoading(false);
            if (pageController.current === controller) pageController.current = null;
        }
    };

    const submit = async () => {
        if (!canWrite || sending.current || !body.trim()) return;
        sending.current = true; setBusy(true); setError("");
        try {
            await workplaneApi.createComment(taskId, { body: body.trim(), parentId }, idempotencyKey.current);
            setBody(""); setParentId(null); idempotencyKey.current = crypto.randomUUID();
            setRevision((value) => value + 1); onChanged();
        } catch (reason) {
            setError(normalizeWorkplaneError(reason));
            if ((reason as { status?: number })?.status === 409) onChanged();
        } finally { sending.current = false; setBusy(false); }
    };

    return (
        <section aria-label="Commenti della pratica" className="space-y-3">
            {canWrite && (
                <div className="space-y-2">
                    {parentId && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs nex-op-secondary">
                            <span>Stai rispondendo a un commento</span>
                            <FDButton asMotion={false} size="sm" variant="outline" disabled={busy}
                                onClick={() => { setParentId(null); idempotencyKey.current = crypto.randomUUID(); }}>Annulla risposta</FDButton>
                        </div>
                    )}
                    <div className="flex min-w-0 items-center gap-2.5">
                        {currentUser ? (
                            <UserAvatar src={currentUser.immagini?.avatar ?? null} name={currentUser.nome} cognome={currentUser.cognome}
                                size={9} className="!h-9 !w-9 shrink-0 rounded-full [&>img]:!h-9 [&>img]:!w-9 [&>img]:rounded-full" />
                        ) : (
                            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full nex-op-status-neutral"><FiUser /></span>
                        )}
                        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-2xl border nex-op-border nex-op-panel-surface nex-op-collab-focus-within px-2 py-1 shadow-sm focus-within:ring-2">
                            <textarea aria-label="Scrivi un commento" placeholder="Aggiungi un commento..." value={body}
                                maxLength={10000} rows={1} disabled={busy}
                                className="min-h-9 min-w-0 flex-1 resize-y bg-transparent px-2 py-1.5 text-sm leading-5 nex-op-text nex-op-collab-placeholder outline-none disabled:opacity-60"
                                onChange={(event) => { if (!busy) { setBody(event.target.value); idempotencyKey.current = crypto.randomUUID(); } }}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void submit(); }
                                }} />
                            <button type="button" aria-label="Invia commento" title="Invia commento (Ctrl+Invio)"
                                disabled={busy || !body.trim()} onClick={() => void submit()}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full nex-op-accent nex-op-menu-action nex-op-profile-outline nex-op-profile-action-disabled-text transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed">
                                <FiSend aria-hidden="true" className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {error && <p role="alert" className="text-sm nex-op-danger">{error}</p>}
            {loading && <p role="status" className="text-sm nex-op-muted">Caricamento commenti...</p>}
            {!loading && items.length === 0 && !error && <p className="text-sm nex-op-muted">Nessun commento presente.</p>}
            <ol className="divide-y nex-op-workplane-divider" aria-label="Elenco commenti">
                {items.map((item) => (
                    <li key={item.id} className="min-w-0 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs nex-op-muted">
                            <WorkplanePerson user={item.author} compact /><time dateTime={item.createdAt}>{formatWorkplaneDate(item.createdAt)}</time>
                        </div>
                        <div className="ml-12 mt-1 min-w-0 space-y-1.5">
                            {item.parentId && <p className="text-xs nex-op-info">In risposta a un commento</p>}
                            <p className="whitespace-pre-wrap break-words text-sm leading-5 nex-op-text">{item.body}</p>
                            {canWrite && <button type="button" disabled={busy}
                                className="text-xs font-medium nex-op-accent nex-op-profile-outline hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
                                onClick={() => { setParentId(item.id); idempotencyKey.current = crypto.randomUUID(); }}>Rispondi</button>}
                        </div>
                    </li>
                ))}
            </ol>
            {nextCursor && <FDButton asMotion={false} size="sm" variant="outline" loading={moreLoading}
                onClick={() => void loadMore()}>Carica commenti precedenti</FDButton>}
            {!canWrite && <p className="text-xs nex-op-muted">Pratica chiusa: commenti disponibili in sola lettura.</p>}
        </section>
    );
}
