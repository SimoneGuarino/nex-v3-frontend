import React, { useMemo } from "react";
import { FiSearch, FiUsers, FiRepeat, FiCpu, FiCheckCircle, FiAlertCircle, FiClock } from "react-icons/fi";
import { IoReload } from "react-icons/io5";
import type { PortfolioCoverage, PortfolioView, PortfolioDashboard, PortfolioFilters } from "../../collaboration/contracts";
import { VIEWS } from "../../collaboration/policy";
import type { TenderListRow } from "../../hooks/useMepaTenderListController";
import { StatusPill } from "../../components/StatusPill";
import Tooltip from "@mui/material/Tooltip";
import { portfolioExecutionPresentation, portfolioEconomicPresentation } from "./portfolioWorkspacePresentation";
import { TenderPortfolioIndicators, TenderPortfolioFiltersMenu } from "./TenderPortfolioControls";
import { OperationalDeadlineSummary } from "../../components/shared/OperationalDeadlineSummary";
import { useGeneralDataContext } from "context/GeneralDataContext";
import { useUserContext } from "context/UserContext";
import { buildTenderAvatarDirectory, tenderAvatarLabel } from "./teamAvatarDirectory";
import { TenderResponsibleAvatarCell, TenderParticipantsAvatarCell } from "./TenderTeamAvatarCell";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";


const IoReloadIcon = IoReload as React.FC<{ size?: number; className?: string }>;


export type TenderListScreenProps = {
    isDev: boolean;
    tenders: TenderListRow[];
    mode: 'PROBING' | 'M3' | 'LEGACY' | 'BLOCKED';
    view: PortfolioView;
    availableViews: PortfolioView[];
    onChangeView: (next: PortfolioView) => void;
    total: number;
    coverage: PortfolioCoverage | null;
    loading: boolean;
    error: string | null;
    canLoadMore: boolean;
    onLoadMore: () => void;
    onOpenDelegations?: () => void;
    filters: PortfolioFilters;
    onChangeFilters: (next: PortfolioFilters) => void;
    dashboard: PortfolioDashboard | null;
    query: string;
    setQuery: (value: string) => void;
    onOpenWorkspace: (tender: TenderListRow) => void;
    onRefresh: () => void;
};

/**
 * Read-only tender portfolio screen.
 *
 * The list computes only lightweight KPI values and delegates workspace opening
 * to the page container. Keeping it pure makes it safe to memoize later and
 * prevents portfolio rendering from depending on workspace-level state.
 */
/**
 * Landing screen for MEPA tenders.
 *
 * This component is deliberately stateless with respect to data fetching: it
 * receives the list, search query and callbacks from useMepaTenderListController.
 * That separation allows the list UI to stay cheap and memoizable while the
 * controller owns polling, refresh and rate-limit behavior.
 */
export function TenderListScreen(props: TenderListScreenProps) {
    const { tenders, query, setQuery, onOpenWorkspace, onRefresh, mode, view, availableViews,
        onChangeView, total, coverage, loading, error, canLoadMore, onLoadMore, onOpenDelegations, filters, onChangeFilters, dashboard } = props;
    const { globalData, usersOnline } = useGeneralDataContext();
    const [currentUser] = useUserContext();
    const serverMemberProfiles = useMemo(() => Object.assign({}, ...tenders.map(tender => tender.memberProfiles ?? {})), [tenders]);
    const memberDirectory = useMemo(() => buildTenderAvatarDirectory({
        agents: globalData.agents, buyers: globalData.buyers, usersOnline,
        currentUser: currentUser?.details,
    }, serverMemberProfiles), [globalData.agents, globalData.buyers, usersOnline, currentUser?.details, serverMemberProfiles]);
    // Derived dashboard counters for the list header. They are memoized because
    // the list can grow over time and these aggregations should not be repeated
    // on every keystroke unrelated to the tender collection.
    const kpis = useMemo(() => {
        const active = tenders.filter((item) => item.status !== "CLOSED").length;
        const running = tenders.filter((item) => portfolioExecutionPresentation(item).status === "PROCESSING").length;
        const review = tenders.filter((item) => portfolioExecutionPresentation(item).status === "READY").length;
        const converted = tenders.filter((item) => item.status === "QUOTATION_CREATED").length;
        return [["Gare attive caricate", active, "Pagina corrente / caricate"], ["In analisi AI", running, "Orchestratore in corso"], ["Workspace pronti", review, "Elaborazione terminata"], ["Convertite", converted, "Quotazioni collegate"]];
    }, [tenders]);

    return (
        <>
            {mode === 'M3' ? <TenderPortfolioIndicators dashboard={dashboard} filters={filters} loading={loading} onChange={onChangeFilters} /> : mode === 'LEGACY' ? <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                {kpis.map(([label, value, desc]) => (
                    <div key={String(label)} className="rounded-2xl border border-white/70 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                        <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">{label}</p>
                        <p className="mt-2 text-3xl font-semibold">{value}</p>
                        <p className="mt-1 text-xs text-slate-500">{desc}</p>
                    </div>
                ))}
            </div> : null}

            <section className="rounded-[28px] border border-white/70 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Visibilità gare">
                        {mode === 'M3' && VIEWS.filter(option => option.key !== 'DEPARTMENT' && availableViews.includes(option.key)).map(option =>
                            <button type="button" role="tab" key={option.key} aria-selected={view === option.key}
                                onClick={() => onChangeView(option.key)}
                                className={`rounded-xl px-4 py-2 text-sm font-semibold ${view === option.key ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 dark:border-neutral-700 dark:text-slate-300'}`}>{option.label}</button>)}
                        {mode === 'LEGACY' && <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">Lista legacy — filtri di assegnazione non ancora attivi</span>}
                        {mode === 'PROBING' && <span role="status" className="px-2 py-2 text-sm text-slate-500">Verifica accessi…</span>}
                    </div>
                    {onOpenDelegations && (
                        <FDButton
                            size="small"
                            radius="lg"
                            color={"neutral"}
                            variant="outline"
                            icon={<FiUsers />}
                            dataTooltipId="general-mepa-ai-tooltip"
                            onClick={onOpenDelegations}
                        >
                            <span className="flex items-center gap-2">
                                <span>Sostituzioni</span>
                            </span>
                        </FDButton>
                    )}
                </div>
                
                {mode === 'M3' && <div className="mb-4 flex flex-wrap gap-3 text-sm text-slate-500"><span>{total} gare nel perimetro selezionato · {tenders.length} caricate</span>
                    {coverage === 'DIRECT_MEMBERSHIPS_ONLY_M5_PENDING' && <span className="text-amber-700 dark:text-amber-300">Le gare accessibili via sostituzione saranno incluse con M5.</span>}</div>}
                {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-[280px] flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950">
                        <FiSearch className="text-slate-400" />
                        <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={mode === 'M3' ? 80 : undefined} placeholder={mode === 'M3' ? "Cerca per numero gara, ente, titolo, CIG o RDO..." : "Cerca per numero gara, CIG, RDO, ente o titolo..."} className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
                    </div>
                    {mode === 'M3' && <TenderPortfolioFiltersMenu dashboard={dashboard} filters={filters} onChange={onChangeFilters} loading={loading} />}
                    <FDIconButton
                        variant="outline"
                        rounded="md"
                        data-tour="quotazioni-ricerca-mirata"
                        dataTooltipContent="Ricerca mirata - Filtra le quotazioni ricercando per Cliente, Prodotto, Brand, ID, Titolo o altri criteri.."
                        dataTooltipId="general-quotations-tooltip"
                        size="small"
                        onClick={onRefresh}
                        icon={<IoReloadIcon size={18} />}
                    />
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-neutral-800">
                    <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-[0.08em] text-slate-400 dark:bg-neutral-950">
                            <tr>
                                <th className="w-[104px] whitespace-nowrap px-4 py-3 font-semibold">N° gara</th>
                                <th className="px-4 py-3 font-semibold">Gara</th>
                                {mode === 'M3' && <th className="w-[195px] px-4 py-3 font-semibold">Responsabile</th>}
                                {mode === 'M3' && <th className="w-[155px] px-4 py-3 font-semibold">Partecipanti</th>}
                                <th className="px-4 py-3 font-semibold">CIG / RDO</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Valore gara</th>
                                <th className="px-4 py-3 font-semibold">Scadenza</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Stato workspace</th>
                                {mode === 'LEGACY' && <th className="px-4 py-3 font-semibold">GO</th>}
                                {mode === 'LEGACY' && <th className="px-4 py-3 font-semibold">Prodotti</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {tenders.map((tender) => (
                                <tr key={tender._id} onClick={() => onOpenWorkspace(tender)} className="cursor-pointer border-t border-slate-100 transition hover:bg-blue-50/40 dark:border-neutral-800 dark:hover:bg-blue-950/20">
                                    <td className="whitespace-nowrap px-4 py-4 align-top">
                                        {tender.prog_num ? (
                                            <span
                                                className="inline-flex min-w-[56px] items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:bg-neutral-800 dark:text-neutral-200"
                                                title={`Numero progressivo gara ${tender.prog_num}`}
                                            >
                                                {tender.prog_num}
                                            </span>
                                        ) : (
                                            <span className="text-slate-400" title="Numero progressivo non ancora assegnato">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-4">
                                        <p className="font-semibold">{tender.title}</p>
                                        <p className="mt-1 text-xs text-slate-500">{tender.ente ?? "Ente non valorizzato"}{mode === 'LEGACY' ? ` · ${tender.ownerName ?? 'Ufficio Gare'}` : ''}</p>
                                    </td>
                                    {mode === 'M3' && <td className="px-4 py-3 align-middle"><TenderResponsibleAvatarCell
                                        userId={tender.responsibleUserId} directory={memberDirectory} />
                                        {/* All authorized viewers see the same informational substitution context. */}
                                        {(tender.substitutions ?? []).map(d => {
                                            const principal = tenderAvatarLabel(d.principalUserId, memberDirectory);
                                            const delegate = tenderAvatarLabel(d.delegateUserId, memberDirectory);
                                            const scheduled = d.status === 'UPCOMING';
                                            const period = [d.validFrom, d.validTo].map(date => new Date(date).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
                                            return <div key={`${d.principalUserId}:${d.delegateUserId}:${d.validFrom}:${d.validTo}`} className="mt-1.5 max-w-[220px] rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] leading-snug text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-300"
                                                title={`${scheduled ? 'Sostituzione programmata' : 'Sostituzione attiva'}: ${period[0]} – ${period[1]} (fine esclusa)`}>
                                                <div className="flex items-center gap-1 font-semibold"><FiRepeat size={11} className="shrink-0" aria-hidden="true" />{scheduled ? 'Sostituzione programmata' : 'Sostituzione'}</div>
                                                <div className="mt-0.5 break-words">{delegate} {scheduled ? 'sostituirà' : 'sostituisce'} {principal}</div>
                                                {scheduled && <div className="mt-0.5">Dal {period[0]}</div>}
                                            </div>;
                                        })}
                                        {/* Rolling deployment: preserve the old actor-only badge if the new projection is absent. */}
                                        {tender.substitutions === undefined && view === 'MY' && (tender.delegatedPrincipalUserIds ?? []).map(id => (
                                            <span key={id} className="mt-1 inline-flex max-w-[195px] items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-300"
                                                title={`Stai sostituendo ${tenderAvatarLabel(id, memberDirectory)} per questa gara`}>
                                                <FiRepeat size={11} className="shrink-0" aria-hidden="true" />
                                                <span className="min-w-0 break-words">Sostituzione · {tenderAvatarLabel(id, memberDirectory)}</span>
                                            </span>
                                        ))}</td>}
                                    {mode === 'M3' && <td className="px-4 py-3 align-middle"><TenderParticipantsAvatarCell
                                        userIds={tender.participantUserIds} directory={memberDirectory} /></td>}
                                    <td className="px-4 py-4 text-xs align-middle">
                                        {tender.cig || tender.rdo ? <div className="space-y-1">
                                            {tender.cig && <div><span className="mr-1 text-[10px] text-slate-500">CIG</span><span className="font-mono break-all font-medium">{tender.cig}</span></div>}
                                            {tender.rdo && <div><span className="mr-1 text-[10px] text-slate-500">RDO</span><span className="font-mono break-all font-medium">{tender.rdo}</span></div>}
                                        </div> : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="px-4 py-4 align-middle"><PortfolioEconomicCell summary={tender.economicSummary} /></td>
                                    <td className="px-4 py-4 text-sm">{mode === 'M3' ? (tender.deadlineAt && Number.isFinite(Date.parse(tender.deadlineAt))
                                        ? <span title="Scadenza dal portfolio; controllare precisione e attestazione nel dettaglio">{new Date(tender.deadlineAt).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                        : <span className="text-slate-500">Da verificare</span>)
                                        : <OperationalDeadlineSummary deadline={tender.operationalDeadline} compact />}</td>
                                    <td className="px-4 py-4 align-middle"><PortfolioExecutionCell tender={tender} /></td>
                                    {mode === 'LEGACY' && <td className="px-4 py-4"><StatusPill value={tender.goNoGo ?? "PENDING"} /></td>}
                                    {mode === 'LEGACY' && <td className="px-4 py-4 font-semibold">{tender.extractedItemsCount ?? 0}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {mode === 'BLOCKED' && <p className="mt-4 text-sm text-slate-500">Il portfolio non è stato caricato perché l'autorizzazione non è disponibile. Nessuna lista alternativa viene mostrata.</p>}
                {mode === 'M3' && canLoadMore && <div className="mt-4 flex justify-center"><button type="button" disabled={loading} onClick={onLoadMore}
                    className="rounded-xl border border-slate-200 px-5 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40 dark:border-neutral-700 dark:hover:bg-neutral-800">{loading ? 'Caricamento…' : 'Carica altre gare'}</button></div>}
                {tenders.length === 0 && !loading && mode !== 'PROBING' && !error && <p className="mt-4 text-center text-sm text-slate-500">Nessuna gara trovata.</p>}
            </section>
        </>
    );
}

const workspaceTones: Record<string, string> = {
    blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300",
    neutral: "border-slate-200 bg-slate-50 text-slate-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-slate-300",
    red: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-300",
    amber: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
};
function PortfolioExecutionCell({ tender }: { tender: TenderListRow }) {
    const state = portfolioExecutionPresentation(tender);
    const Icon = state.status === 'PROCESSING' ? FiCpu : state.status === 'READY' ? FiCheckCircle : state.status === 'FAILED' || state.status === 'UPDATE_REQUIRED' ? FiAlertCircle : FiClock;
    return <Tooltip title={state.tooltip} describeChild arrow placement="top">
        <span tabIndex={0} className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap ${workspaceTones[state.tone]}`}>
            <Icon aria-hidden="true" className="shrink-0" />{state.label}
        </span>
    </Tooltip>;
}
function PortfolioEconomicCell({ summary }: { summary: TenderListRow['economicSummary'] }) {
    const amount = portfolioEconomicPresentation(summary);
    return <div className="min-w-[116px] space-y-0.5">
        <div className="whitespace-nowrap font-semibold tabular-nums text-sm">{amount.value}</div>
        <div className="text-[11px] text-slate-500">{amount.label}</div>
        {amount.secondary && <div className="text-[11px] text-slate-500">{amount.secondary}</div>}
    </div>;
}
