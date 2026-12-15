import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuthz } from 'authz/useAuthz';
import { useUserContext } from 'context/UserContext';
import { listMepaTenders } from '../fetchData/mepaAi';
import { getTenderPortfolio, getTenderPortfolioAccess, getTenderCollaborationRuntimeStatus, TenderCollaborationHttpError, collaborationErrorMessage } from '../fetchData/tenderCollaborationApi';
import type { PortfolioAccess, PortfolioCoverage, PortfolioDashboard, PortfolioFilters, PortfolioExecution, PortfolioSubstitution, PortfolioView, TenderMemberProfiles } from '../collaboration/contracts';
import { allowedPortfolioViews, portfolioTenderToLegacyRow, portfolioDelegatedPrincipals, portfolioSubstitutions } from '../collaboration/policy';
import type { MepaTenderListItem } from '../types';
import { isOperationalTenderWorkspace, normalizeTender } from '../utils/tender';

export type TenderListRow = MepaTenderListItem & {
    responsibleUserId?: string | null;
    participantCount?: number;
    participantUserIds?: string[];
    assignmentRevision?: number;
    memberProfiles?: TenderMemberProfiles;
    delegatedPrincipalUserIds?: string[];
    substitutions?: PortfolioSubstitution[];
    execution?: PortfolioExecution;
};
type Mode = 'PROBING' | 'M3' | 'LEGACY' | 'BLOCKED';

/** Reads only authorized M3 portfolio; no fallback to an unscoped legacy list. */
export function useMepaTenderListController(_params: {
    abortController: MutableRefObject<AbortController | null>;
}) {
    const [user] = useUserContext();
    const { version } = useAuthz();
    const [mode, setMode] = useState<Mode>('PROBING');
    const [access, setAccess] = useState<PortfolioAccess | null>(null);
    const [view, setView] = useState<PortfolioView>('MY');
    const [tenders, setTenders] = useState<TenderListRow[]>([]);
    const [query, setQuery] = useState('');
    const [filters,setFilters] = useState<PortfolioFilters>({});
    const [dashboard,setDashboard] = useState<PortfolioDashboard|null>(null);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [coverage, setCoverage] = useState<PortfolioCoverage | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [newTenderOpen, setNewTenderOpen] = useState(false);
    const listRequest = useRef<AbortController | null>(null);
    const epoch = useRef(0);

    const availableViews = useMemo<PortfolioView[]>(() => access ? allowedPortfolioViews(access).filter(v => v !== 'DEPARTMENT') : [], [access]);
    const filteredTenders = useMemo(() => {
        if (mode !== 'LEGACY') return tenders;
        const needle = query.trim().toLowerCase();
        return needle ? tenders.filter(tender => [tender.prog_num, tender.title, tender.cig, tender.rdo, tender.ente]
            .some(value => String(value ?? '').toLowerCase().includes(needle))) : tenders;
    }, [mode, query, tenders]);

    useEffect(() => {
        const controller = new AbortController();
        listRequest.current?.abort();
        setMode('PROBING'); setAccess(null); setTenders([]); setNextCursor(null); setError(null); setDashboard(null); setFilters({}); setTotal(0);
        void (async () => {
            try {
                const runtime = await getTenderCollaborationRuntimeStatus(controller.signal);
                if (!runtime.teamApiRegistered) {
                    setMode('BLOCKED');
                    setError(runtime.readinessReasons?.some(code => code.includes('LEGACY_ASSIGNMENTS'))
                        ? 'Portfolio bloccato: presenti assegnazioni legacy non migrate sulle gare. Nessuna lista non autorizzata viene mostrata.'
                        : 'Portfolio protetto non ancora disponibile sul Service AI collegato.');
                    return;
                }
                const response = await getTenderPortfolioAccess(controller.signal);
                if (controller.signal.aborted) return;
                const views = allowedPortfolioViews(response).filter(v => v !== 'DEPARTMENT');
                if (!views.length) { setMode('BLOCKED'); setError('Non hai alcuna vista Gare autorizzata.'); return; }
                setAccess(response); setView((previous: any) => views.includes(previous) ? previous : views[0]); setMode('M3');
            } catch (e) {
                if (controller.signal.aborted) return;
                // Never display the unscoped legacy list when M3 is missing.
                setMode('BLOCKED');
                setError(e instanceof TenderCollaborationHttpError && e.status === 404
                    ? 'Portfolio protetto non ancora disponibile sul Service AI collegato.'
                    : collaborationErrorMessage(e));
            }
        })();
        return () => { controller.abort(); listRequest.current?.abort(); };
    }, [user?.details?._id, user?.details?.ruolo, user?.details?.authz?.tenant, user?.details?.authz?.activeGroupId, version]);

    const loadTenders = useCallback(async (more = false) => {
        if (mode !== 'M3' && mode !== 'LEGACY') return;
        if (more && (mode !== 'M3' || !nextCursor)) return;
        listRequest.current?.abort();
        const controller = new AbortController();
        listRequest.current = controller;
        const generation = ++epoch.current;
        setLoading(true); setError(null);
        try {
            if (mode === 'M3') {
                const request = { view, query: query.trim(), after: more ? nextCursor ?? undefined : undefined, limit: 50, signal: controller.signal };
                let page;
                try { page = await getTenderPortfolio({ ...request, filters }); }
                catch (e) {
                    // Preserve the ordinary authorized list on a broad unfiltered search.
                    // Never substitute an unfiltered result for an active advanced filter.
                    if (!(e instanceof TenderCollaborationHttpError) || e.code !== 'M3_DASHBOARD_LIMIT' || Object.values(filters).some(Boolean) || controller.signal.aborted) throw e;
                    page = await getTenderPortfolio(request);
                }
                if (controller.signal.aborted || generation !== epoch.current) return;
                const incoming: TenderListRow[] = page.items.map(item => ({
                    ...normalizeTender(portfolioTenderToLegacyRow(item)),
                    // M3 has no productReview projection: preserve the authoritative backend status.
                    status: item.status as MepaTenderListItem['status'],
                    responsibleUserId: item.responsibleUserId, participantUserIds: [...item.participantUserIds],
                    participantCount: item.participantUserIds.length,
                    assignmentRevision: item.assignmentRevision,
                    delegatedPrincipalUserIds: view === 'MY' ? portfolioDelegatedPrincipals(item) : [],
                    substitutions: portfolioSubstitutions(item),
                    execution: item.execution,
                    memberProfiles: page.memberProfiles ?? {}
                }));
                setTenders(old => more ? [...old, ...incoming.filter(item => !old.some(o => o._id === item._id))] : incoming);
                setNextCursor(page.nextCursor); setTotal(page.total); setCoverage(page.coverage); setDashboard(page.dashboard??null);
            } else {
                const abortController = { current: controller };
                const result = await listMepaTenders({ abortController, q: query.trim(), limit: 50 });
                if (controller.signal.aborted || generation !== epoch.current) return;
                const rows = (result.data?.tenders ?? []).map(normalizeTender)
                    .filter(item => item._id && isOperationalTenderWorkspace(item));
                setTenders(rows); setTotal(rows.length); setNextCursor(null); setCoverage(null);
            }
        } catch (e) {
            if (!controller.signal.aborted && generation === epoch.current) {
                setError(collaborationErrorMessage(e));
                if (!more) {setTenders([]); setDashboard(null); setTotal(0); setNextCursor(null);}
            }
        } finally {
            if (generation === epoch.current) setLoading(false);
        }
    }, [mode, view, query, nextCursor, filters]);

    // Refresh on scope/search changes; a new page cursor must not refresh page one.
    useEffect(() => {
        if (mode !== 'M3' && mode !== 'LEGACY') return;
        listRequest.current?.abort();
        ++epoch.current;
        setTenders([]); setNextCursor(null); setTotal(0); setLoading(true);
        const timer = window.setTimeout(() => { void loadTenders(false); }, query ? 300 : 0);
        return () => window.clearTimeout(timer);
        // Deliberately exclude cursor: retrieving another page must not trigger another page-one query.
    }, [mode, view, query, filters]); // eslint-disable-line react-hooks/exhaustive-deps

    // Refresh the authorized MY scope on return to the tab (delegations may have changed).
    useEffect(() => {
        if (mode !== 'M3' || view !== 'MY') return;
        let lastRefresh = 0;
        const refresh = () => {
            if (document.visibilityState !== 'visible' || loading || Date.now() - lastRefresh < 1000) return;
            lastRefresh = Date.now();
            void loadTenders(false);
        };
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            window.removeEventListener('focus', refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [mode, view, loading, loadTenders]);

    return {
        filteredTenders, query, setQuery, filters, setFilters, dashboard, newTenderOpen, setNewTenderOpen,
        loadTenders: () => loadTenders(false), loadMore: () => loadTenders(true), nextCursor, total,
        mode, access, view, setView: (next: PortfolioView) => {
            if (!availableViews.includes(next) || next === view) return;
            listRequest.current?.abort();
            ++epoch.current;
            setTenders([]); setNextCursor(null); setTotal(0); setDashboard(null); setFilters({});
            setView(next);
        }, availableViews, coverage, loading, error,
    };
}
