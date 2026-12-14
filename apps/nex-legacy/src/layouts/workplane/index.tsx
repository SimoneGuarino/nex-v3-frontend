import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
import { FiEdit3, FiFilter, FiPlus, FiRefreshCw, FiFolderPlus, FiEye } from "react-icons/fi";
import { workplaneApi } from "./api";
import { buildTaskQuery, EMPTY_TASK_FILTERS, normalizeWorkplaneError, WORKPLANE_MAX_PAGE, WORKPLANE_PAGE_SIZE } from "./query";
import type { TaskFilters } from "./query";
import { formatOperationalText, optionLabel } from "./presentation";
import { WorkplanePriorityBadge, WorkplaneProgressCell } from "./components/WorkplaneRowVisuals";
import type { WorkplaneOptions, WorkplanePage, WorkplaneProject, WorkplaneTask } from "./types";
import FiltersPanel from "./components/FiltersPanel";
import TaskCreateDialog from "./components/TaskCreateDialog";
import ProjectCreateDialog from "./components/ProjectCreateDialog";
import ProjectManageDialog from "./components/ProjectManageDialog";
import TaskDetailDialog from "./components/TaskDetailDialog";
import { traceWorkplaneDialog } from "./dialogDiagnostics";
import { type FilterChip } from "@nex/fd-ui";
import { Tooltip } from "react-tooltip";
import { FDIconButton } from "@nex/fd-ui";

const EMPTY_RESULT: WorkplanePage<WorkplaneTask> = { items: [], page: 1, limit: WORKPLANE_PAGE_SIZE, total: 0 };

/**
 * Workplane M3b: server-scoped list and lazy collaborative detail.
 * Backend remains authoritative for every permission, visibility rule and mutation.
 * Limited server pages make windowing unnecessary; only 25 rows are rendered at once.
 */
export default function Workplane() {
    const { isReady, hasCap } = useAuthz();
    const canView = isReady && hasCap(CAPS.WORKPLANE_VIEW);
    const canCreate = canView && hasCap(CAPS.WORKPLANE_CREATE);
    const canManageProjects = canView && hasCap(CAPS.WORKPLANE_PROJECTS_MANAGE);
    const canAssign = canView && hasCap(CAPS.WORKPLANE_ASSIGN);

    const [options, setOptions] = useState<WorkplaneOptions | null>(null);
    const [projects, setProjects] = useState<WorkplaneProject[]>([]);
    const [projectPage, setProjectPage] = useState(1);
    const [projectTotal, setProjectTotal] = useState(0);
    const [projectLoading, setProjectLoading] = useState(false);
    const projectBusyRef = useRef(false);
    const [bootstrapError, setBootstrapError] = useState("");
    const [bootstrapLoading, setBootstrapLoading] = useState(false);

    const [searchInput, setSearchInput] = useState("");
    const [draftFilters, setDraftFilters] = useState<TaskFilters>({ ...EMPTY_TASK_FILTERS });
    const [appliedFilters, setAppliedFilters] = useState<TaskFilters>({ ...EMPTY_TASK_FILTERS });
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [list, setList] = useState<WorkplanePage<WorkplaneTask>>(EMPTY_RESULT);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const filtersAnchor = useRef<HTMLButtonElement | any | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [projectOpen, setProjectOpen] = useState(false);
    const [projectManageOpen, setProjectManageOpen] = useState(false);
    const [detailId, setDetailId] = useState<string | null>(null);

    useEffect(() => {
        traceWorkplaneDialog('workplane-mounted');
        return () => traceWorkplaneDialog('workplane-unmounted');
    }, []);
    useEffect(() => {
        traceWorkplaneDialog('detail-selection', {
            open: Boolean(detailId), optionsReady: Boolean(options), authzReady: isReady, canView,
        });
    }, [detailId, options, isReady, canView]);

    /** Options and the first project page are fetched once per authorization snapshot. */
    useEffect(() => {
        if (!canView) { setOptions(null); setProjects([]); setBootstrapError(""); return; }
        const controller = new AbortController();
        setBootstrapError(""); setBootstrapLoading(true);
        Promise.all([workplaneApi.options(controller.signal), workplaneApi.projects(1, controller.signal)])
            .then(([availableOptions, projectList]) => {
                if (controller.signal.aborted) return;
                setOptions(availableOptions);
                setProjects(projectList.items);
                setProjectTotal(projectList.total);
                setProjectPage(1);
            })
            .catch((reason) => { if (!controller.signal.aborted) setBootstrapError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setBootstrapLoading(false); });
        return () => controller.abort();
    }, [canView]);

    /** Debounce only the free-text filter. A filter-select change does not send a request until Apply. */
    useEffect(() => {
        const timer = window.setTimeout(() => {
            const q = searchInput.trim();
            setAppliedFilters((current) => current.q === q ? current : { ...current, q });
            setPage((current) => current === 1 ? current : 1);
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const query = useMemo(() => buildTaskQuery(appliedFilters, page).toString(), [appliedFilters, page]);

    /** Abort on unmount, filter changes or permission revocation; never show an obsolete response. */
    useEffect(() => {
        if (!canView) { setList(EMPTY_RESULT); setError(""); setLoading(false); return; }
        const controller = new AbortController();
        setLoading(true); setError("");
        workplaneApi.tasks(new URLSearchParams(query), controller.signal)
            .then((result) => { if (!controller.signal.aborted) setList(result); })
            .catch((reason) => { if (!controller.signal.aborted) setError(normalizeWorkplaneError(reason)); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [canView, query, revision]);

    const projectNames = useMemo(() => new Map(projects.map((project) => [project.id, project.name])), [projects]);
    const totalPages = Math.min(WORKPLANE_MAX_PAGE, Math.max(1, Math.ceil(list.total / WORKPLANE_PAGE_SIZE)));
    const visibleCount = list.items.length;
    const hasActiveFilters = Object.entries(appliedFilters).some(([key, value]) => key !== "sort" && Boolean(value));

    // chips per i filtri attivi
    // derivati dai filtri controllati
    // usati sia in TopBar che in DocumentsSearch
    const chips: FilterChip[] = [
        ...(draftFilters.q ? [{ key: "q", value: `Ricerca: ${draftFilters.q.length > 12 ? draftFilters.q.slice(0, 12) + "..." : draftFilters.q}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, q: "" })) }] : []),
        ...(draftFilters.projectId ? [{ key: "projectId", value: `projectId: ${draftFilters.projectId}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, projectId: "" })) }] : []),
        ...(draftFilters.priority ? [{ key: "priority", value: `Priorità: ${draftFilters.priority}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, priority: "" })) }] : []),
        ...(draftFilters.context ? [{ key: "context", value: `Contesto: ${draftFilters.context}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, context: "" })) }] : []),
        ...(draftFilters.visibility ? [{ key: "visibility", value: `Visibilità: ${draftFilters.visibility}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, visibility: "" })) }] : []),
        ...(draftFilters.status ? [{ key: "status", value: `Stato: ${draftFilters.status}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, status: "" })) }] : []),
        ...(draftFilters.assignmentStatus ? [{ key: "assignmentStatus", value: `Assegnazione: ${draftFilters.assignmentStatus}`, onRemove: () => setDraftFilters((filters) => ({ ...filters, assignmentStatus: "" })) }] : []),
    ];

    const applyFilters = useCallback(() => {
        setAppliedFilters({ ...draftFilters, q: searchInput.trim() });
        setPage(1); setFiltersOpen(false);
    }, [draftFilters, searchInput]);
    const resetFilters = useCallback(() => {
        setSearchInput("");
        setDraftFilters({ ...EMPTY_TASK_FILTERS });
        setAppliedFilters({ ...EMPTY_TASK_FILTERS });
        setPage(1); setFiltersOpen(false);
    }, []);

    const loadMoreProjects = async () => {
        if (projectBusyRef.current || projectLoading || projects.length >= projectTotal) return;
        projectBusyRef.current = true; setProjectLoading(true); setBootstrapError("");
        try {
            const result = await workplaneApi.projects(projectPage + 1);
            setProjects((existing) => {
                const map = new Map(existing.map((item) => [item.id, item]));
                result.items.forEach((project) => map.set(project.id, project));
                return Array.from(map.values());
            });
            setProjectTotal(result.total);
            setProjectPage(result.page);
        } catch (reason) { setBootstrapError(normalizeWorkplaneError(reason)); }
        finally { projectBusyRef.current = false; setProjectLoading(false); }
    };

    if (!isReady) return <DashboardLayout><div role="status" className="p-6">Caricamento autorizzazioni...</div></DashboardLayout>;
    if (!canView) return <DashboardLayout><div role="alert" className="p-6 text-red-700 dark:text-red-300">Non hai il permesso per accedere al Workplane.</div></DashboardLayout>;

    return (
        <DashboardLayout>
            <section className="flex min-w-0 flex-col gap-4 pb-8" aria-label="Workplane">
                <header className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 p-4 sm:p-5">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Workplane</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Gestione delle pratiche e dei progetti della Logistica</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {canManageProjects && (
                            <>
                                <FDButton asMotion={false} variant="outline" size="sm" icon={<FiEdit3 />} onClick={() => setProjectManageOpen(true)}>
                                    Gestisci progetti
                                </FDButton>
                                <FDButton asMotion={false} variant="outline" size="sm" icon={<FiFolderPlus />} onClick={() => setProjectOpen(true)}>
                                    Nuovo progetto
                                </FDButton>
                            </>
                        )}
                        {canCreate && (
                            <FDButton asMotion={false} color="primary" size="sm" icon={<FiPlus />}
                                disabled={!options || projects.length === 0} onClick={() => setCreateOpen(true)}>
                                Nuova pratica
                            </FDButton>
                        )}
                    </div>
                </header>

                {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{notice}</p>}
                {bootstrapError && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300">{bootstrapError}</p>}
                {bootstrapLoading && <p role="status" className="text-sm text-slate-500">Caricamento progetti e opzioni...</p>}
                {canCreate && !bootstrapLoading && options && projects.length === 0 && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                        Non sono disponibili progetti. Un utente con il PEX di gestione progetti deve crearne uno prima di inserire pratiche.
                    </p>
                )}

                <div className="rounded-2xl border border-slate-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 p-4 space-y-4">
                    <div className="flex flex-wrap items-end gap-2">
                        <div className="min-w-[210px] flex-1">
                            <FDInput label="Cerca pratiche" placeholder="Titolo o contenuto" fullWidth size="sm" value={searchInput}
                                maxLength={120} onChange={(event) => setSearchInput(event.target.value)} />
                        </div>
                        <FDButton
                            data-tour="quotazioni-products-filters-2"
                            icon={<FiFilter />}
                            variant="outline"
                            color="neutral"
                            size="small"
                            ref={filtersAnchor}
                            onClick={() => { setDraftFilters(appliedFilters); setFiltersOpen((current) => !current); }}
                            dataTooltipId="general-workplane-tooltip"
                            dataTooltipContent="Filtri che vengono applicati ai risultati della ricerca"
                        >
                            Filtri{" "}
                            {chips.length > 0 && (
                                <span
                                    data-tooltip-id="general-workplane-tooltip"
                                    data-tooltip-content={`${chips.length} filtr${chips.length > 1 ? "i" : "o"} attiv${chips.length > 1 ? "i" : "o"} - ${chips.map((c) => c.label).join(", ")}`}
                                    className="ml-1 text-xs font-bold text-sky-500"
                                >
                                    ({chips.length})
                                </span>
                            )}
                        </FDButton>

                        <FDIconButton size="small" disabled={loading}
                            variant="text"
                            dataTooltipContent="Ricerca mirata globale prodotti"
                            dataTooltipId="general-workplane-tooltip"
                            onClick={() => setRevision((value) => value + 1)}
                            icon={<FiRefreshCw size={19} />}
                        />
                        <ContextMenu panelPresentation="adaptive" openFor={filtersOpen} pos={filtersAnchor} onClose={() => setFiltersOpen(false)} placement="bottom-end"
                            panel={options ? <FiltersPanel draft={draftFilters} onChange={setDraftFilters} onApply={applyFilters}
                                onReset={resetFilters} options={options} projects={projects} /> : <p role="status">Caricamento filtri...</p>} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{loading ? "Aggiornamento elenco..." : `${list.total} pratiche autorizzate${hasActiveFilters ? " (filtrate)" : ""}`}</span>
                        <span>Pagina {page} di {totalPages} · {visibleCount} righe</span>
                    </div>
                    {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</div>}
                    {!loading && !error && visibleCount === 0 && (
                        <p className="p-8 text-center text-sm text-slate-500" role="status">Nessuna pratica trovata nel perimetro autorizzato.</p>
                    )}

                    {/* 25 paginated records: semantic table for desktop, accessible cards for narrow screens. */}
                    {visibleCount > 0 && (
                        <>
                            <div className="hidden md:block min-w-0 overflow-x-auto">
                                <table className="w-full text-sm text-left" aria-label="Pratiche Workplane">
                                    <thead className="bg-slate-50 dark:bg-neutral-800 text-xs uppercase text-slate-500 dark:text-slate-300">
                                        <tr>
                                            <th scope="col" className="px-3 py-3">Pratica / progetto</th>
                                            <th scope="col" className="px-3 py-3">Priorità</th>
                                            <th scope="col" className="px-3 py-3">Cliente / fornitore / spedizione</th>
                                            <th scope="col" className="px-3 py-3">Avanzamento</th>
                                            <th scope="col" className="px-3 py-3">Stato</th>
                                            <th scope="col" className="px-3 py-3">Interazioni</th>
                                            <th scope="col" className="px-3 py-3">Azione</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-neutral-700">
                                        {list.items.map((task) => (
                                            <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-neutral-800">
                                                <td className="px-3 py-3 max-w-[300px]">
                                                    <div className="font-medium break-words text-slate-800 dark:text-slate-100">{task.title}</div>
                                                    <div className="text-xs text-slate-500 break-words">{projectNames.get(task.projectId) ?? "Progetto non caricato"}</div>
                                                </td>
                                                <td className="px-3 py-3"><WorkplanePriorityBadge priority={task.priority} label={optionLabel(options?.priority, task.priority)} /></td>
                                                <td className="px-3 py-3 max-w-[260px]">
                                                    {task.supplier
                                                        ? <div className="break-words text-xs font-semibold text-slate-800 dark:text-slate-100">Fornitore: {task.supplier.supplierCode} · {task.supplier.supplierName}</div>
                                                        : task.customer
                                                            ? <div className="break-words text-xs font-semibold text-slate-800 dark:text-slate-100">{formatOperationalText(task.customer?.customerCode)} · {formatOperationalText(task.customer.customerName)}</div>
                                                            : <div className="text-xs text-amber-700 dark:text-amber-300">Anagrafica da definire</div>}
                                                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 break-all">Spedizione: {formatOperationalText(task.shipmentNumber)}</div>
                                                </td>
                                                <td className="px-3 py-3"><WorkplaneProgressCell progress={task.progress} /></td>
                                                <td className="px-3 py-3">{task.status === "OPEN" ? "Aperta" : "Chiusa"}<span className="block text-xs text-slate-500">{task.assignmentStatus === "PENDING" ? "Da assegnare" : "Assegnata"}</span></td>
                                                <td className="px-3 py-3">{task.commentCount} commenti · {task.attachmentCount} file</td>
                                                <td className="px-3 py-3">
                                                    <FDButton asMotion={false} size="sm" variant="outline" icon={<FiEye />} onClick={() => { traceWorkplaneDialog('detail-open-request'); setDetailId(task.id); }}>
                                                        Dettagli
                                                    </FDButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="md:hidden grid grid-cols-1 gap-3">
                                {list.items.map((task) => (
                                    <article key={task.id} className="rounded-xl border border-slate-200 dark:border-neutral-700 p-3 space-y-2">
                                        <h2 className="font-semibold break-words text-slate-900 dark:text-white">{task.title}</h2>
                                        <p className="text-xs text-slate-500">{projectNames.get(task.projectId) ?? "Progetto non caricato"}</p>
                                        <div className="flex flex-wrap items-center justify-between gap-2"><WorkplanePriorityBadge priority={task.priority} label={optionLabel(options?.priority, task.priority)} /><span className="text-xs font-medium text-slate-600 dark:text-slate-300">{task.status === "OPEN" ? "Aperta" : "Chiusa"}</span></div>
                                        <div className="min-w-0 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                            {task.supplier ? <p className="break-words">Fornitore: {task.supplier.supplierCode} · {task.supplier.supplierName}</p>
                                                : task.customer ? <p className="break-words">Cliente: {formatOperationalText(task.customer?.customerCode)} · {formatOperationalText(task.customer.customerName)}</p>
                                                : <p className="text-amber-700 dark:text-amber-300">Anagrafica da definire</p>}
                                            <p className="break-all">Spedizione: {formatOperationalText(task.shipmentNumber)}</p>
                                        </div>
                                        <WorkplaneProgressCell progress={task.progress} />
                                        <FDButton asMotion={false} size="sm" variant="outline" fullWidth icon={<FiEye />} onClick={() => { traceWorkplaneDialog('detail-open-request'); setDetailId(task.id); }}>Dettagli</FDButton>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                    <nav aria-label="Paginazione Workplane" className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-neutral-700 pt-4">
                        <FDButton asMotion={false} variant="outline" size="sm" disabled={page <= 1 || loading}
                            onClick={() => setPage((current) => Math.max(1, current - 1))}>Precedente</FDButton>
                        <span className="text-xs text-slate-500">{page} / {totalPages}</span>
                        <FDButton asMotion={false} variant="outline" size="sm" disabled={page >= totalPages || loading}
                            onClick={() => setPage((current) => Math.min(WORKPLANE_MAX_PAGE, current + 1))}>Successiva</FDButton>
                    </nav>
                    {list.total > WORKPLANE_MAX_PAGE * WORKPLANE_PAGE_SIZE && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">Per consultare ulteriori risultati, restringi i filtri: il backend limita la paginazione a 100 pagine.</p>
                    )}
                </div>
                {projectTotal > projects.length && (
                    <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
                        <span>Progetti caricati: {projects.length} di {projectTotal}</span>
                        <FDButton asMotion={false} size="sm" variant="outline" loading={projectLoading} onClick={() => void loadMoreProjects()}>
                            Carica altri progetti
                        </FDButton>
                    </div>
                )}
            </section>
            {options && canCreate && (
                <TaskCreateDialog open={createOpen} onClose={() => setCreateOpen(false)} options={options} projects={projects} canAssign={canAssign}
                    onCreated={(task) => { setNotice("Pratica creata correttamente."); setPage(1); setRevision((current) => current + 1); traceWorkplaneDialog('detail-open-request'); setDetailId(task.id); }} />
            )}
            {canManageProjects && (
                <>
                    <ProjectCreateDialog open={projectOpen} onClose={() => setProjectOpen(false)}
                        onCreated={() => {
                            void workplaneApi.projects(1).then(result => {
                                setProjects(result.items); setProjectPage(result.page); setProjectTotal(result.total);
                            }).catch(reason => setBootstrapError(normalizeWorkplaneError(reason)));
                            setNotice("Progetto creato correttamente.");
                        }} />
                    <ProjectManageDialog open={projectManageOpen} onClose={() => setProjectManageOpen(false)}
                        onProjectChanged={() => {
                            // Audience updates may revoke this actor; never retain optimistic stale options.
                            setProjects([]);
                            setDraftFilters((filters) => ({ ...filters, projectId: "" }));
                            setAppliedFilters((filters) => ({ ...filters, projectId: "" }));
                            setPage(1); setRevision(n => n + 1);
                            void workplaneApi.projects(1).then(result => {
                                setProjects(result.items); setProjectPage(result.page); setProjectTotal(result.total);
                            }).catch(reason => setBootstrapError(normalizeWorkplaneError(reason)));
                            setNotice("Progetto aggiornato correttamente.");
                        }}
                        onProjectDeleted={(projectId) => {
                            // An administrator can archive a project absent from their operational list.
                            // Refetch instead of decrementing a count that may not include that project.
                            setProjects([]); setProjectPage(1); setProjectTotal(0);
                            setDraftFilters((filters) => filters.projectId === projectId ? { ...filters, projectId: "" } : filters);
                            setAppliedFilters((filters) => filters.projectId === projectId ? { ...filters, projectId: "" } : filters);
                            setPage(1); setRevision(n => n + 1);
                            void workplaneApi.projects(1).then(result => {
                                setProjects(result.items); setProjectPage(result.page); setProjectTotal(result.total);
                            }).catch(reason => setBootstrapError(normalizeWorkplaneError(reason)));
                            setNotice("Progetto eliminato correttamente.");
                        }} />
                </>
            )}
            {options && <TaskDetailDialog taskId={detailId} onClose={() => { traceWorkplaneDialog('detail-parent-close'); setDetailId(null); }} onChanged={() => setRevision((current) => current + 1)} options={options} projects={projects} />}

            <Tooltip id="general-workplane-tooltip" place="bottom" className="max-w-[15vw] min-w-[150px] !text-xs text-center z-50 !rounded-md" />
        </DashboardLayout>
    );
}
