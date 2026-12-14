import React from "react";
import {
    FiActivity,
    FiChevronDown,
    FiClock,
    FiEdit2,
    FiMinusCircle,
    FiPlusCircle,
    FiRefreshCw,
    FiShield,
    FiUser,
    FiUserCheck,
} from "react-icons/fi";

import { FDButton } from "@nex/fd-ui";
import {
    getCustomerProfileHistory,
    getExternalAssignmentHistory,
    getCustomerProfileHistoryAuthors,
    getExternalAssignmentHistoryAuthors,
    extractProfileApiMessage,
} from "./api";
import type {
    CustomerProfileExternalOptions,
    CustomerProfileHistoryItem,
    CustomerProfileHistoryAuthor,
    CustomerProfileHistoryAuthorsResponse,
    CustomerProfileHistoryKind,
    CustomerProfileHistoryResponse,
    CustomerProfileInternalOptions,
    CustomerProfileLinkedCustomerRef,
} from "./types";
import {
    historyActorLabel,
    historyOperationLabel,
    presentHistoryChanges,
} from "./historyPresentation";
import { formatProfileDateTime } from "./utils";

const AUTHOR_PAGE_SIZE = 5;
const EVENT_PAGE_SIZE = 5;

type HistoryState = {
    authors: CustomerProfileHistoryAuthor[];
    totalAuthors: number;
    totalEvents: number;
    eventsByAuthor: Record<string, AuthorEventsState>;
    loading: boolean;
    loaded: boolean;
    error: string | null;
};

function initialStates(): Record<CustomerProfileHistoryKind, HistoryState> {
    const empty = (): HistoryState => ({
        authors: [], totalAuthors: 0, totalEvents: 0, eventsByAuthor: {},
        loading: false, loaded: false, error: null,
    });
    return { INTERNAL: empty(), EXTERNAL: empty(), ASSIGNMENT: empty() };
}

const SCOPE_META: Record<CustomerProfileHistoryKind, {
    label: string;
    description: string;
    icon: React.ReactNode;
}> = {
    INTERNAL: {
        label: "Interna",
        description: "Modifiche alla profilazione commerciale interna",
        icon: <FiShield />,
    },
    EXTERNAL: {
        label: "Esterna",
        description: "Modifiche alla profilazione compilata tramite incarico esterno",
        icon: <FiUserCheck />,
    },
    ASSIGNMENT: {
        label: "Incarichi",
        description: "Assegnazioni, riassegnazioni e revoche degli incarichi esterni",
        icon: <FiUser />,
    },
};

function scopeButtonClass(active: boolean): string {
    return [
        "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition",
        active
            ? "nex-op-progress-active nex-op-profile-action-text shadow-sm"
            : "nex-op-panel-subtle nex-op-secondary nex-op-hover",
    ].join(" ");
}

function operationTone(operation: string): string {
    if (operation === "CREATE_PROFILE" || operation === "ASSIGN_EXTERNAL") {
        return "nex-op-panel-success-border nex-op-panel-success-bg nex-op-panel-success-text";
    }
    if (operation === "REVOKE_EXTERNAL") {
        return "nex-op-panel-danger-border nex-op-panel-danger-bg nex-op-danger";
    }
    if (operation === "REASSIGN_EXTERNAL") {
        return "nex-op-panel-warning-border nex-op-panel-warning-bg nex-op-warning";
    }
    return "nex-op-panel-info-border nex-op-panel-info-bg nex-op-info";
}

function HistoryEvent({
    item,
    internalOptions,
    externalOptions,
    linkedCustomerRefs,
}: {
    item: CustomerProfileHistoryItem;
    internalOptions: CustomerProfileInternalOptions | null;
    externalOptions: CustomerProfileExternalOptions | null;
    linkedCustomerRefs: readonly CustomerProfileLinkedCustomerRef[];
}) {
    const changes = presentHistoryChanges(item.changes, { internalOptions, externalOptions, linkedCustomerRefs });
    const when = formatProfileDateTime(item.createdAt) ?? "Data non disponibile";
    const addedCount = changes.filter((change) => change.kind === "ADDED").length;
    const removedCount = changes.filter((change) => change.kind === "REMOVED").length;
    const updatedCount = changes.length - addedCount - removedCount;

    return (
        <details className="group/event rounded-xl border nex-op-border nex-op-panel-surface">
            <summary className="cursor-pointer list-none px-3 py-3 transition nex-op-hover">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${operationTone(item.operation)}`}>
                                {historyOperationLabel(item.operation)}
                            </span>
                            {addedCount > 0 && <span className="text-[10px] nex-op-panel-success-text">+{addedCount} inseriti</span>}
                            {updatedCount > 0 && <span className="text-[10px] nex-op-info">{updatedCount} modificati</span>}
                            {removedCount > 0 && <span className="text-[10px] nex-op-danger">{removedCount} rimossi</span>}
                        </div>
                        {changes.length > 0 && (
                            <p className="max-w-full truncate text-[10px] nex-op-secondary" title={changes.map((change) => change.label).join(", ")}>
                                {changes.slice(0, 3).map((change) => change.label).join(" · ")}
                                {changes.length > 3 ? ` · +${changes.length - 3}` : ""}
                            </p>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-[11px] nex-op-muted">
                            <FiClock aria-hidden="true" /> {when}
                        </span>
                    </div>
                    <FiChevronDown aria-hidden="true" className="shrink-0 nex-op-muted transition-transform group-open/event:rotate-180" />
                </div>
            </summary>
            <div className="space-y-2 border-t nex-op-border px-3 py-3">
                {changes.length > 0 ? changes.map((change, index) => (
                    <div key={`${item.id}:${change.path}:${index}`} className="rounded-lg nex-op-panel-subtle px-3 py-2.5">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold nex-op-text">{change.label}</span>
                            {change.kind === "ADDED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium nex-op-panel-success-text"><FiPlusCircle aria-hidden="true" /> Inserito</span>
                            ) : change.kind === "REMOVED" ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium nex-op-danger"><FiMinusCircle aria-hidden="true" /> Rimosso</span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium nex-op-info"><FiEdit2 aria-hidden="true" /> Modificato</span>
                            )}
                        </div>
                        <div className="grid grid-cols-1 items-center gap-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                            <div className="min-w-0 rounded-lg border nex-op-border nex-op-panel-surface px-3 py-2">
                                <p className="text-[9px] font-semibold uppercase tracking-wide nex-op-muted">Prima</p>
                                <p className="mt-1 break-words whitespace-pre-wrap text-[11px] nex-op-secondary">{change.before}</p>
                            </div>
                            <span aria-hidden="true" className="hidden nex-op-muted md:block">→</span>
                            <div className="min-w-0 rounded-lg border nex-op-panel-info-border nex-op-panel-info-bg px-3 py-2">
                                <p className="text-[9px] font-semibold uppercase tracking-wide nex-op-info">Dopo</p>
                                <p className="mt-1 break-words whitespace-pre-wrap text-[11px] nex-op-text">{change.after}</p>
                            </div>
                        </div>
                    </div>
                )) : (
                    <p className="text-[11px] nex-op-muted">
                        Operazione registrata senza modifiche ai campi visibili.
                    </p>
                )}
                <details className="pt-1">
                    <summary className="cursor-pointer text-[10px] font-medium nex-op-muted nex-op-hover-text">Dettagli tecnici e revisioni</summary>
                    <p className="mt-1 font-mono text-[10px] nex-op-muted">
                        Versione {item.versionFrom} → {item.versionTo}
                        {item.requestId ? ` · requestId: ${item.requestId}` : ""}
                    </p>
                </details>
            </div>
        </details>
    );
}

type AuthorEventsState = {
    items: CustomerProfileHistoryItem[];
    linkedCustomerRefs: CustomerProfileLinkedCustomerRef[];
    total: number;
    loading: boolean;
    loaded: boolean;
    error: string | null;
};

const EMPTY_AUTHOR_EVENTS: AuthorEventsState = {
    items: [], linkedCustomerRefs: [], total: 0, loading: false, loaded: false, error: null,
};

function AuthorHistoryGroup({
    author,
    page,
    initiallyOpen,
    onLoad,
    internalOptions,
    externalOptions,
}: {
    author: CustomerProfileHistoryAuthor;
    page: AuthorEventsState | undefined;
    initiallyOpen: boolean;
    onLoad: (append?: boolean) => void;
    internalOptions: CustomerProfileInternalOptions | null;
    externalOptions: CustomerProfileExternalOptions | null;
}) {
    const [open, setOpen] = React.useState(initiallyOpen);
    const active = page ?? EMPTY_AUTHOR_EVENTS;

    React.useEffect(() => {
        if (open && !active.loaded && !active.loading && !active.error) onLoad();
    }, [open, active.loaded, active.loading, active.error, onLoad]);

    const displayedTotalEvents = active.loaded ? active.total : author.totalEvents;
    const canLoadMore = active.loaded && active.items.length < active.total;
    const lastActivity = formatProfileDateTime(author.latestAt) ?? "Data non disponibile";
    return (
        <section className="overflow-hidden rounded-2xl border nex-op-border nex-op-panel-translucent shadow-sm">
            <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition nex-op-hover"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl nex-op-panel-info-bg nex-op-info">
                        <FiUser aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                        <span className="block break-words text-xs font-semibold nex-op-text">
                            {historyActorLabel({ actor: author.actor })}
                        </span>
                        <span className="mt-1 block text-[10px] nex-op-muted">
                            {author.totalEvents} {author.totalEvents === 1 ? "evento" : "eventi"} · Ultima attività: {lastActivity}
                        </span>
                    </span>
                </span>
                <FiChevronDown aria-hidden="true" className={`shrink-0 nex-op-muted transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <div className="space-y-2 border-t nex-op-border nex-op-panel-subtle p-3">
                    {active.loading && !active.items.length && (
                        <p className="py-4 text-center text-xs nex-op-muted">Caricamento eventi...</p>
                    )}
                    {active.items.map((item) => (
                        <HistoryEvent
                            key={item.id}
                            item={item}
                            internalOptions={internalOptions}
                            externalOptions={externalOptions}
                            linkedCustomerRefs={active.linkedCustomerRefs}
                        />
                    ))}
                    {active.error && (
                        <div className="rounded-xl border nex-op-panel-danger-border nex-op-panel-danger-bg p-3">
                            <p className="text-[11px] nex-op-danger">{active.error}</p>
                            <FDButton size="small" variant="outline" color="neutral" onClick={() => onLoad(active.items.length > 0)}>
                                Riprova
                            </FDButton>
                        </div>
                    )}
                    {active.loaded && !active.error && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
                            <span className="text-[11px] nex-op-muted">
                                Visualizzati {active.items.length} di {displayedTotalEvents} eventi
                            </span>
                            {canLoadMore && (
                                <FDButton
                                    size="small"
                                    variant="outline"
                                    color="neutral"
                                    loading={active.loading}
                                    disabled={active.loading}
                                    onClick={() => onLoad(true)}
                                >
                                    Carica altri eventi
                                </FDButton>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

export const CustomerProfileHistoryPanel: React.FC<{
    customerCode: string;
    internalOptions: CustomerProfileInternalOptions | null;
    externalOptions: CustomerProfileExternalOptions | null;
    allowedScopes: readonly CustomerProfileHistoryKind[];
}> = ({ customerCode, internalOptions, externalOptions, allowedScopes }) => {
    const [requestedScope, setScope] = React.useState<CustomerProfileHistoryKind>(allowedScopes[0] ?? "INTERNAL");
    const scope = allowedScopes.includes(requestedScope) ? requestedScope : allowedScopes[0] ?? "INTERNAL";
    const [states, setStates] = React.useState<Record<CustomerProfileHistoryKind, HistoryState>>(() => initialStates());
    const activeRequests = React.useRef<Map<string, AbortController>>(new Map());
    const generation = React.useRef(0);

    React.useEffect(() => {
        generation.current += 1;
        activeRequests.current.forEach((controller) => controller.abort());
        activeRequests.current.clear();
        setScope(allowedScopes[0] ?? "INTERNAL");
        setStates(initialStates());
    }, [customerCode]);

    React.useEffect(() => () => {
        generation.current += 1;
        activeRequests.current.forEach((controller) => controller.abort());
        activeRequests.current.clear();
    }, []);

    const loadAuthors = React.useCallback(async (
        target: CustomerProfileHistoryKind,
        { append = false, force = false }: { append?: boolean; force?: boolean } = {}
    ) => {
        if (!allowedScopes.includes(target)) return;
        const current = states[target];
        if (current.loading) return;
        if (!force && !append && current.loaded) return;
        const key = `${target}:authors`;
        activeRequests.current.get(key)?.abort();
        if (force) {
            activeRequests.current.forEach((controller, requestKey) => {
                if (requestKey.startsWith(`${target}:events:`)) controller.abort();
            });
        }
        const controller = new AbortController();
        activeRequests.current.set(key, controller);
        const requestGeneration = generation.current;
        const offset = append ? current.authors.length : 0;
        setStates((prev) => ({
            ...prev,
            [target]: {
                ...prev[target],
                loading: true,
                error: null,
                ...(append ? {} : { authors: [], totalAuthors: 0, totalEvents: 0, eventsByAuthor: {} }),
            },
        }));
        try {
            const response: CustomerProfileHistoryAuthorsResponse = target === "ASSIGNMENT"
                ? await getExternalAssignmentHistoryAuthors({ customerCode, offset, limit: AUTHOR_PAGE_SIZE, abortController: controller })
                : await getCustomerProfileHistoryAuthors({ customerCode, type: target, offset, limit: AUTHOR_PAGE_SIZE, abortController: controller });
            if (controller.signal.aborted || requestGeneration !== generation.current) return;
            setStates((prev) => {
                const previous = prev[target];
                const existing = append ? previous.authors : [];
                const seen = new Set(existing.map((entry) => entry.key));
                const additions = response.authors.filter((entry) => !seen.has(entry.key));
                return {
                    ...prev,
                    [target]: {
                        ...previous,
                        authors: [...existing, ...additions],
                        totalAuthors: response.totalAuthors,
                        totalEvents: response.totalEvents,
                        loading: false,
                        loaded: true,
                        error: null,
                    },
                };
            });
        } catch (error: any) {
            if (controller.signal.aborted || requestGeneration !== generation.current) return;
            setStates((prev) => ({
                ...prev,
                [target]: {
                    ...prev[target],
                    loading: false,
                    loaded: true,
                    error: extractProfileApiMessage(error, "Impossibile recuperare gli autori dello storico."),
                },
            }));
        } finally {
            if (activeRequests.current.get(key) === controller) activeRequests.current.delete(key);
        }
    }, [customerCode, states, allowedScopes]);

    const loadActorEvents = React.useCallback(async (
        target: CustomerProfileHistoryKind,
        author: CustomerProfileHistoryAuthor,
        append = false
    ) => {
        if (!allowedScopes.includes(target)) return;
        const current = states[target];
        const page = current.eventsByAuthor[author.key] ?? EMPTY_AUTHOR_EVENTS;
        if (page.loading || (!append && page.loaded)) return;
        const requestKey = `${target}:events:${author.key}`;
        activeRequests.current.get(requestKey)?.abort();
        const controller = new AbortController();
        activeRequests.current.set(requestKey, controller);
        const requestGeneration = generation.current;
        const offset = append ? page.items.length : 0;
        setStates((prev) => ({
            ...prev,
            [target]: {
                ...prev[target],
                eventsByAuthor: {
                    ...prev[target].eventsByAuthor,
                    [author.key]: { ...(prev[target].eventsByAuthor[author.key] ?? EMPTY_AUTHOR_EVENTS), loading: true, error: null },
                },
            },
        }));
        try {
            const response: CustomerProfileHistoryResponse = target === "ASSIGNMENT"
                ? await getExternalAssignmentHistory({ customerCode, offset, limit: EVENT_PAGE_SIZE, actorId: author.key, abortController: controller })
                : await getCustomerProfileHistory({ customerCode, type: target, offset, limit: EVENT_PAGE_SIZE, actorId: author.key, abortController: controller });
            if (controller.signal.aborted || requestGeneration !== generation.current) return;
            setStates((prev) => {
                const previous = prev[target].eventsByAuthor[author.key] ?? EMPTY_AUTHOR_EVENTS;
                const seen = new Set(append ? previous.items.map((item) => item.id) : []);
                const newItems = response.items.filter((item) => !seen.has(item.id));
                const refMap = new Map<string, CustomerProfileLinkedCustomerRef>();
                if (append) previous.linkedCustomerRefs.forEach((ref) => refMap.set(ref.id, ref));
                (response.linkedCustomerRefs ?? []).forEach((ref) => refMap.set(ref.id, ref));
                return {
                    ...prev,
                    [target]: {
                        ...prev[target],
                        eventsByAuthor: {
                            ...prev[target].eventsByAuthor,
                            [author.key]: {
                                items: [...(append ? previous.items : []), ...newItems],
                                linkedCustomerRefs: [...refMap.values()],
                                total: response.total,
                                loaded: true,
                                loading: false,
                                error: null,
                            },
                        },
                    },
                };
            });
        } catch (error: any) {
            if (controller.signal.aborted || requestGeneration !== generation.current) return;
            setStates((prev) => ({
                ...prev,
                [target]: {
                    ...prev[target],
                    eventsByAuthor: {
                        ...prev[target].eventsByAuthor,
                        [author.key]: {
                            ...(prev[target].eventsByAuthor[author.key] ?? EMPTY_AUTHOR_EVENTS),
                            loading: false,
                            error: extractProfileApiMessage(error, "Impossibile recuperare gli eventi di questo utente."),
                        },
                    },
                },
            }));
        } finally {
            if (activeRequests.current.get(requestKey) === controller) activeRequests.current.delete(requestKey);
        }
    }, [customerCode, states, allowedScopes]);

    React.useEffect(() => {
        if (!states[scope].loaded && !states[scope].loading) void loadAuthors(scope);
    }, [loadAuthors, scope, states]);

    if (!allowedScopes.length) return null;
    const current = states[scope];
    const hasMoreAuthors = current.authors.length < current.totalAuthors;

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border nex-op-border nex-op-panel-translucent p-2 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-2">
                        {allowedScopes.map((key) => (
                            <button key={key} type="button" className={scopeButtonClass(scope === key)} onClick={() => setScope(key)}>
                                {SCOPE_META[key].icon}
                                {SCOPE_META[key].label}
                                {states[key].loaded && (
                                    <span className={scope === key ? "nex-op-profile-action-text" : "nex-op-muted"}>
                                        {states[key].totalEvents}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                    <FDButton size="small" variant="outline" color="neutral" icon={<FiRefreshCw />} loading={current.loading} onClick={() => void loadAuthors(scope, { force: true })}>
                        Aggiorna
                    </FDButton>
                </div>
                <p className="mt-2 px-1 text-[11px] nex-op-muted">
                    {SCOPE_META[scope].description}. Autori ordinati per ultima attività; eventi di ciascun autore dal più recente.
                </p>
            </div>

            {current.loading && !current.authors.length ? (
                <div className="rounded-2xl border nex-op-border nex-op-panel-translucent px-4 py-10 text-center">
                    <FiActivity className="mx-auto animate-pulse text-xl nex-op-info" />
                    <p className="mt-2 text-xs nex-op-muted">Caricamento autori...</p>
                </div>
            ) : current.error && !current.authors.length ? (
                <div className="rounded-2xl border nex-op-panel-danger-border nex-op-panel-danger-bg px-4 py-4">
                    <p className="text-xs font-semibold nex-op-danger">Storico non disponibile</p>
                    <p className="mt-1 text-[11px] nex-op-danger">{current.error}</p>
                    <div className="mt-3"><FDButton size="small" variant="outline" color="neutral" onClick={() => void loadAuthors(scope, { force: true })}>Riprova</FDButton></div>
                </div>
            ) : !current.authors.length ? (
                <div className="rounded-2xl border border-dashed nex-op-field-border nex-op-panel-subtle px-4 py-10 text-center">
                    <FiClock className="mx-auto text-xl nex-op-muted" />
                    <p className="mt-2 text-xs font-semibold nex-op-secondary">Nessun evento registrato</p>
                </div>
            ) : (
                <>
                    <div className="space-y-3">
                        {current.authors.map((author, index) => (
                            <AuthorHistoryGroup
                                key={`${scope}:${author.key}`}
                                author={author}
                                page={current.eventsByAuthor[author.key]}
                                initiallyOpen={index === 0}
                                onLoad={(append) => void loadActorEvents(scope, author, append)}
                                internalOptions={internalOptions}
                                externalOptions={externalOptions}
                            />
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border nex-op-border nex-op-panel-subtle px-4 py-3">
                        <p className="text-[11px] nex-op-muted">
                            Visualizzati {current.authors.length} di {current.totalAuthors} autori · {current.totalEvents} eventi registrati
                        </p>
                        {hasMoreAuthors && (
                            <FDButton size="small" variant="outline" color="neutral" loading={current.loading} disabled={current.loading} onClick={() => void loadAuthors(scope, { append: true })}>
                                Carica altri utenti
                            </FDButton>
                        )}
                    </div>
                    {current.error && <p className="text-xs nex-op-danger">{current.error}</p>}
                </>
            )}
        </div>
    );
};
