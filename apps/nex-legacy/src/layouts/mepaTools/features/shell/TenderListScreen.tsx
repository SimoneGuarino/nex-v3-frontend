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
                    <div key={String(label)} className="rounded-2xl border nex-op-border nex-op-panel-surface p-4 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-[0.12em] nex-op-muted">{label}</p>
                        <p className="mt-2 text-3xl font-semibold">{value}</p>
                        <p className="mt-1 text-xs nex-op-muted">{desc}</p>
                    </div>
                ))}
            </div> : null}

            <section className="rounded-[28px] border nex-op-border nex-op-panel-surface p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="nex-fd-evo-tablist flex flex-wrap gap-2" role="tablist" aria-label="Visibilità gare">
                        {mode === 'M3' && VIEWS.filter(option => option.key !== 'DEPARTMENT' && availableViews.includes(option.key)).map(option =>
                            <FDButton asMotion={false} type="button" role="tab" key={option.key} aria-selected={view === option.key}
                                onClick={() => onChangeView(option.key)}
                                color={view === option.key ? "primary" : "neutral"}
                                variant={view === option.key ? "solid" : "outline"}
                                className="nex-fd-evo-tab">{option.label}</FDButton>)}
                        {mode === 'LEGACY' && <span className="rounded-xl border nex-op-panel-warning-border nex-op-panel-warning-bg px-3 py-2 text-sm nex-op-warning">Lista legacy — filtri di assegnazione non ancora attivi</span>}
                        {mode === 'PROBING' && <span role="status" className="px-2 py-2 text-sm nex-op-muted">Verifica accessi…</span>}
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
                
                {mode === 'M3' && <div className="mb-4 flex flex-wrap gap-3 text-sm nex-op-muted"><span>{total} gare nel perimetro selezionato · {tenders.length} caricate</span>
                    {coverage === 'DIRECT_MEMBERSHIPS_ONLY_M5_PENDING' && <span className="nex-op-warning">Le gare accessibili via sostituzione saranno incluse con M5.</span>}</div>}
                {error && <p role="alert" className="mb-4 rounded-xl nex-op-panel-danger-bg p-3 text-sm nex-op-danger">{error}</p>}

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-[280px] flex-1 items-center gap-3 rounded-2xl border nex-op-border nex-op-panel-subtle px-4 py-3">
                        <FiSearch className="nex-op-muted" />
                        <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={mode === 'M3' ? 80 : undefined} placeholder={mode === 'M3' ? "Cerca per numero gara, ente, titolo, CIG o RDO..." : "Cerca per numero gara, CIG, RDO, ente o titolo..."} className="w-full bg-transparent text-sm outline-none nex-op-profile-placeholder" />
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

                <div className="overflow-x-auto rounded-2xl border nex-op-border">
                    <table className="nex-fd-evo-native-table w-full min-w-[1100px] border-collapse text-left text-sm">
                        <thead className="nex-op-panel-subtle text-xs uppercase tracking-[0.08em] nex-op-muted">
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
                                <tr key={tender._id} onClick={() => onOpenWorkspace(tender)} className="cursor-pointer border-t nex-op-border transition nex-op-hover">
                                    <td className="whitespace-nowrap px-4 py-4 align-top">
                                        {tender.prog_num ? (
                                            <span
                                                className="inline-flex min-w-[56px] items-center justify-center rounded-lg nex-op-panel-subtle px-2.5 py-1 font-mono text-xs font-semibold tabular-nums nex-op-secondary"
                                                title={`Numero progressivo gara ${tender.prog_num}`}
                                            >
                                                {tender.prog_num}
                                            </span>
                                        ) : (
                                            <span className="nex-op-muted" title="Numero progressivo non ancora assegnato">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-4">
                                        <p className="font-semibold">{tender.title}</p>
                                        <p className="mt-1 text-xs nex-op-muted">{tender.ente ?? "Ente non valorizzato"}{mode === 'LEGACY' ? ` · ${tender.ownerName ?? 'Ufficio Gare'}` : ''}</p>
                                    </td>
                                    {mode === 'M3' && <td className="px-4 py-3 align-middle"><TenderResponsibleAvatarCell
                                        userId={tender.responsibleUserId} directory={memberDirectory} />
                                        {/* All authorized viewers see the same informational substitution context. */}
                                        {(tender.substitutions ?? []).map(d => {
                                            const principal = tenderAvatarLabel(d.principalUserId, memberDirectory);
                                            const delegate = tenderAvatarLabel(d.delegateUserId, memberDirectory);
                                            const scheduled = d.status === 'UPCOMING';
                                            const period = [d.validFrom, d.validTo].map(date => new Date(date).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
                                            return <div key={`${d.principalUserId}:${d.delegateUserId}:${d.validFrom}:${d.validTo}`} className="mt-1.5 max-w-[220px] rounded-lg border nex-op-panel-warning-border nex-op-panel-warning-bg px-2 py-1 text-[10px] leading-snug nex-op-warning"
                                                title={`${scheduled ? 'Sostituzione programmata' : 'Sostituzione attiva'}: ${period[0]} – ${period[1]} (fine esclusa)`}>
                                                <div className="flex items-center gap-1 font-semibold"><FiRepeat size={11} className="shrink-0" aria-hidden="true" />{scheduled ? 'Sostituzione programmata' : 'Sostituzione'}</div>
                                                <div className="mt-0.5 break-words">{delegate} {scheduled ? 'sostituirà' : 'sostituisce'} {principal}</div>
                                                {scheduled && <div className="mt-0.5">Dal {period[0]}</div>}
                                            </div>;
                                        })}
                                        {/* Rolling deployment: preserve the old actor-only badge if the new projection is absent. */}
                                        {tender.substitutions === undefined && view === 'MY' && (tender.delegatedPrincipalUserIds ?? []).map(id => (
                                            <span key={id} className="mt-1 inline-flex max-w-[195px] items-center gap-1 rounded-full border nex-op-panel-warning-border nex-op-panel-warning-bg px-2 py-0.5 text-[10px] font-medium nex-op-warning"
                                                title={`Stai sostituendo ${tenderAvatarLabel(id, memberDirectory)} per questa gara`}>
                                                <FiRepeat size={11} className="shrink-0" aria-hidden="true" />
                                                <span className="min-w-0 break-words">Sostituzione · {tenderAvatarLabel(id, memberDirectory)}</span>
                                            </span>
                                        ))}</td>}
                                    {mode === 'M3' && <td className="px-4 py-3 align-middle"><TenderParticipantsAvatarCell
                                        userIds={tender.participantUserIds} directory={memberDirectory} /></td>}
                                    <td className="px-4 py-4 text-xs align-middle">
                                        {tender.cig || tender.rdo ? <div className="space-y-1">
                                            {tender.cig && <div><span className="mr-1 text-[10px] nex-op-muted">CIG</span><span className="font-mono break-all font-medium">{tender.cig}</span></div>}
                                            {tender.rdo && <div><span className="mr-1 text-[10px] nex-op-muted">RDO</span><span className="font-mono break-all font-medium">{tender.rdo}</span></div>}
                                        </div> : <span className="nex-op-muted">—</span>}
                                    </td>
                                    <td className="px-4 py-4 align-middle"><PortfolioEconomicCell summary={tender.economicSummary} /></td>
                                    <td className="px-4 py-4 text-sm">{mode === 'M3' ? (tender.deadlineAt && Number.isFinite(Date.parse(tender.deadlineAt))
                                        ? <span title="Scadenza dal portfolio; controllare precisione e attestazione nel dettaglio">{new Date(tender.deadlineAt).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                        : <span className="nex-op-muted">Da verificare</span>)
                                        : <OperationalDeadlineSummary deadline={tender.operationalDeadline} compact />}</td>
                                    <td className="px-4 py-4 align-middle"><PortfolioExecutionCell tender={tender} /></td>
                                    {mode === 'LEGACY' && <td className="px-4 py-4"><StatusPill value={tender.goNoGo ?? "PENDING"} /></td>}
                                    {mode === 'LEGACY' && <td className="px-4 py-4 font-semibold">{tender.extractedItemsCount ?? 0}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {mode === 'BLOCKED' && <p className="mt-4 text-sm nex-op-muted">Il portfolio non è stato caricato perché l'autorizzazione non è disponibile. Nessuna lista alternativa viene mostrata.</p>}
                {mode === 'M3' && canLoadMore && <div className="mt-4 flex justify-center"><button type="button" disabled={loading} onClick={onLoadMore}
                    className="rounded-xl border nex-op-border px-5 py-2 text-sm font-semibold nex-op-hover disabled:opacity-40">{loading ? 'Caricamento…' : 'Carica altre gare'}</button></div>}
                {tenders.length === 0 && !loading && mode !== 'PROBING' && !error && <p className="mt-4 text-center text-sm nex-op-muted">Nessuna gara trovata.</p>}
            </section>
        </>
    );
}

const workspaceTones: Record<string, string> = {
    blue: "nex-op-status-info",
    green: "nex-op-status-success",
    neutral: "nex-op-status-neutral",
    red: "nex-op-status-danger",
    amber: "nex-op-status-warning",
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
        <div className="text-[11px] nex-op-muted">{amount.label}</div>
        {amount.secondary && <div className="text-[11px] nex-op-muted">{amount.secondary}</div>}
    </div>;
}
