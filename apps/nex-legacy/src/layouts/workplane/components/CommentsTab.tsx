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
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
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
                            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-neutral-800"><FiUser /></span>
                        )}
                        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1 shadow-sm focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 dark:border-neutral-700 dark:bg-neutral-900">
                            <textarea aria-label="Scrivi un commento" placeholder="Aggiungi un commento..." value={body}
                                maxLength={10000} rows={1} disabled={busy}
                                className="min-h-9 min-w-0 flex-1 resize-y bg-transparent px-2 py-1.5 text-sm leading-5 text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                                onChange={(event) => { if (!busy) { setBody(event.target.value); idempotencyKey.current = crypto.randomUUID(); } }}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void submit(); }
                                }} />
                            <button type="button" aria-label="Invia commento" title="Invia commento (Ctrl+Invio)"
                                disabled={busy || !body.trim()} onClick={() => void submit()}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sky-600 transition-colors hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:text-slate-300 dark:text-sky-400 dark:hover:bg-sky-950/40 dark:disabled:text-neutral-600">
                                <FiSend aria-hidden="true" className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {loading && <p role="status" className="text-sm text-slate-500">Caricamento commenti...</p>}
            {!loading && items.length === 0 && !error && <p className="text-sm text-slate-500">Nessun commento presente.</p>}
            <ol className="divide-y divide-slate-200 dark:divide-neutral-700" aria-label="Elenco commenti">
                {items.map((item) => (
                    <li key={item.id} className="min-w-0 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <WorkplanePerson user={item.author} compact /><time dateTime={item.createdAt}>{formatWorkplaneDate(item.createdAt)}</time>
                        </div>
                        <div className="ml-12 mt-1 min-w-0 space-y-1.5">
                            {item.parentId && <p className="text-xs text-sky-700 dark:text-sky-300">In risposta a un commento</p>}
                            <p className="whitespace-pre-wrap break-words text-sm leading-5 text-slate-800 dark:text-slate-200">{item.body}</p>
                            {canWrite && <button type="button" disabled={busy}
                                className="text-xs font-medium text-sky-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:opacity-50 dark:text-sky-300"
                                onClick={() => { setParentId(item.id); idempotencyKey.current = crypto.randomUUID(); }}>Rispondi</button>}
                        </div>
                    </li>
                ))}
            </ol>
            {nextCursor && <FDButton asMotion={false} size="sm" variant="outline" loading={moreLoading}
                onClick={() => void loadMore()}>Carica commenti precedenti</FDButton>}
            {!canWrite && <p className="text-xs text-slate-500">Pratica chiusa: commenti disponibili in sola lettura.</p>}
        </section>
    );
}
