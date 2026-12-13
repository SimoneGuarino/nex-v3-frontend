import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiBarChart2, FiGitBranch, FiLayers, FiStar, FiUsers } from "react-icons/fi";
import { LuCrown } from "react-icons/lu";
import { FaRegBuilding } from "react-icons/fa";
import { HiOutlineClipboardDocumentList } from "react-icons/hi2";
import {
    getQuotationsAnalyticsSummaryDrilldown,
    toAnalyticsRequestError,
} from "../../fetchdata/analytics";
import type {
    AnalyticsFocusChip,
    AnalyticsFocusFilterInput,
    AnalyticsSectionError,
    AnalyticsSectionState,
    AppliedAnalyticsFilters,
    SummaryByTipologiaItem,
    SummaryDrilldownResponse,
    SummaryDrilldownTarget,
    SummaryResponse,
    SummaryTopCustomerItem,
} from "../../types/analytics";
import type { Tipologia } from "../../types/quotations";
import { formatAnalyticsPeriodLabel } from "../../utils/analytics";
import { getAnalyticsQuotationStateBarClass } from "../../utils/analyticsColorSystem";
import { buildAnalyticsPerformance, buildAnalyticsPipeline } from "../../utils/analyticsPerformance";
import {
    type AnalyticsCacheEntry,
    readAnalyticsCache,
    writeAnalyticsCache,
} from "../../utils/analyticsLruCache";
import { AnalyticsDrilldownTray } from "./AnalyticsDrilldownTray";
import { AnalyticsCustomerParticipants } from "./AnalyticsCustomerParticipants";
import { AnalyticsPerformanceSection } from "./AnalyticsPerformanceSection";
import { AnalyticsEntitySidePanel, type AnalyticsEntityMetric } from "./AnalyticsEntitySidePanel";
import { AnalyticsEntityTrend, useAnalyticsEntityTrend } from "./AnalyticsEntityTrend";
import { AnalyticsTopCustomersList } from "./AnalyticsTopCustomersList";
import {
    AnalyticsErrorMessage,
    AnalyticsNotice,
    AnalyticsPanel,
    AnalyticsPill,
    AnalyticsSpotlightCard,
    AnalyticsTrendChart,
    analyticsFormatters,
} from "./shared";

const TrendIcon = FiBarChart2 as React.FC<{ size?: number; className?: string }>;
const PipelineIcon = FiGitBranch as React.FC<{ size?: number; className?: string }>;
const BreakdownIcon = FiLayers as React.FC<{ size?: number; className?: string }>;
const CustomerIcon = FiUsers as React.FC<{ size?: number; className?: string }>;
const HighlightIcon = FiStar as React.FC<{ size?: number; className?: string }>;
const CrownIcon = LuCrown as React.FC<{ size?: number; className?: string }>;
const BuildingIcon = FaRegBuilding as React.FC<{ size?: number; className?: string }>;
const DocumentListIcon = HiOutlineClipboardDocumentList as React.FC<{ size?: number; className?: string }>;

type DrilldownZone = "hero" | "support";

type AnalyticsOverviewProps = {
    state: AnalyticsSectionState<SummaryResponse>;
    appliedFilters: AppliedAnalyticsFilters;
    includeMinRequestedRows: boolean;
    focusChips: AnalyticsFocusChip[];
    breakdownExpanded: boolean;
    onToggleBreakdown: () => void;
    onToggleFocus: (filter: AnalyticsFocusFilterInput) => void | Promise<boolean>;
    isFocusActive: (filter: AnalyticsFocusFilterInput) => boolean;
    onOpenCustomerPanel: (customerCode: string) => void;
    onRetry: () => void;
    panelClassName?: string;
    panelBodyClassName?: string;
    embedded?: boolean;
    hideHeader?: boolean;
};

type OpenDrilldownState = {
    zone: DrilldownZone;
    target: SummaryDrilldownTarget;
    entityKey?: string | null;
    customerCode?: string | null;
};

type OverviewSpotlightItem = {
    title: string;
    value: string;
    helper: string;
    tone: "success" | "info";
    request: OpenDrilldownState | null;
};

// Il limite rende riutilizzabili i dettagli gia consultati senza far crescere la memoria per tutta la sessione.
const ANALYTICS_OVERVIEW_DRILLDOWN_CACHE_LIMIT = 20;

function getGranularityLabel(granularity: SummaryResponse["period"]["granularity"]) {
    if (granularity === "day") return "Giorno";
    if (granularity === "week") return "Settimana";
    return "Mese";
}

function buildTipologiaRows(items: SummaryByTipologiaItem[]) {
    return items.map((item) => ({
        rawTipologia: item.tipologia,
        tipologia: item.tipologia.replaceAll("_", " "),
        createdQuotes: analyticsFormatters.integer(item.createdQuotes),
        linkedQuotedValue: analyticsFormatters.currency(item.linkedQuotedValue),
        winRate: analyticsFormatters.percent(item.winRate),
        closeRate: analyticsFormatters.percent(item.closeRate),
    }));
}

function toTipologiaValue(value: string): Tipologia {
    return value as Tipologia;
}

/** Descrive in modo esplicito l'effetto del click su un filtro rapido. */
function formatFocusTooltip(label: string, active: boolean) {
    return `Clicca per ${active ? "rimuovere" : "applicare"} il filtro sulla tipologia ${label}`;
}

function buildDrilldownCacheKey(filters: AppliedAnalyticsFilters, request: OpenDrilldownState) {
    return JSON.stringify({
        filters,
        target: request.target,
        entityKey: request.entityKey ?? null,
        customerCode: request.customerCode ?? null,
    });
}

function isSameDrilldown(current: OpenDrilldownState | null, next: OpenDrilldownState) {
    return !!current
        && current.zone === next.zone
        && current.target === next.target
        && (current.entityKey ?? null) === (next.entityKey ?? null)
        && (current.customerCode ?? null) === (next.customerCode ?? null);
}

export function AnalyticsOverview({
    state,
    appliedFilters,
    includeMinRequestedRows,
    focusChips,
    breakdownExpanded,
    onToggleBreakdown,
    onToggleFocus,
    isFocusActive,
    onOpenCustomerPanel,
    onRetry,
    panelClassName,
    panelBodyClassName,
    embedded = false,
    hideHeader = false,
}: AnalyticsOverviewProps) {
    const navigate = useNavigate();
    const [chartMode, setChartMode] = useState<"volume" | "value">("volume");
    const [openDrilldown, setOpenDrilldown] = useState<OpenDrilldownState | null>(null);
    const [drilldownLoading, setDrilldownLoading] = useState(false);
    const [drilldownError, setDrilldownError] = useState<AnalyticsSectionError | null>(null);
    const [drilldownData, setDrilldownData] = useState<SummaryDrilldownResponse | null>(null);
    // Il cliente selezionato viene approfondito con dati gia presenti, senza applicare filtri globali.
    const [selectedCustomer, setSelectedCustomer] = useState<SummaryTopCustomerItem | null>(null);
    const drilldownAbortRef = useRef<AbortController | null>(null);
    const drilldownSeqRef = useRef(0);
    const drilldownCacheRef = useRef<Map<string, AnalyticsCacheEntry<SummaryDrilldownResponse>>>(new Map());
    const appliedFiltersKey = JSON.stringify(appliedFilters);
    const previousFiltersKeyRef = useRef(appliedFiltersKey);
    const previousSummaryLoadingRef = useRef(state.loading);
    // Il miglioramento estende al cliente il grafico locale gia usato per agente e buyer.
    const selectedCustomerTrend = useAnalyticsEntityTrend({
        entityKind: "customer",
        entityKey: selectedCustomer?.code ?? null,
        appliedFilters,
        includeMinRequestedRows,
    });

    const closeDrilldown = useCallback(() => {
        try {
            drilldownAbortRef.current?.abort();
        } catch {
            // ignore abort races
        }

        setOpenDrilldown(null);
        setDrilldownLoading(false);
        setDrilldownError(null);
        setDrilldownData(null);
    }, []);

    const loadDrilldown = useCallback(async (request: OpenDrilldownState, force = false) => {
        const cacheKey = buildDrilldownCacheKey(appliedFilters, request);

        // Ogni nuova selezione invalida subito la richiesta precedente, anche quando il nuovo dato e gia in cache.
        try {
            drilldownAbortRef.current?.abort();
        } catch {
            // ignore abort races
        }
        drilldownAbortRef.current = null;
        const seq = ++drilldownSeqRef.current;

        if (!force) {
            const cached = readAnalyticsCache(drilldownCacheRef.current, cacheKey);
            if (cached) {
                setDrilldownLoading(false);
                setDrilldownError(null);
                setDrilldownData(cached);
                return;
            }
        }

        const controller = new AbortController();
        drilldownAbortRef.current = controller;

        setDrilldownLoading(true);
        setDrilldownError(null);
        setDrilldownData(null);

        try {
            const response = await getQuotationsAnalyticsSummaryDrilldown(
                appliedFilters,
                request.target,
                {
                    customerCode: request.customerCode ?? null,
                    includeMinRequestedRows,
                },
                controller,
            );

            // Una richiesta annullata o superata non deve aggiornare il pannello attualmente visibile.
            if (controller.signal.aborted || seq !== drilldownSeqRef.current) return;

            // Il risultato meno recente viene eliminato prima di superare il limite della cache locale.
            writeAnalyticsCache(drilldownCacheRef.current, cacheKey, response, ANALYTICS_OVERVIEW_DRILLDOWN_CACHE_LIMIT);
            setDrilldownLoading(false);
            setDrilldownError(null);
            setDrilldownData(response);
        } catch (error) {
            if ((error as { name?: string })?.name === "AbortError") {
                return;
            }

            if (seq !== drilldownSeqRef.current) return;

            setDrilldownLoading(false);
            setDrilldownData(null);
            setDrilldownError(toAnalyticsRequestError(error));
        }
    }, [appliedFilters, includeMinRequestedRows]);

    useEffect(() => {
        const filtersChanged = previousFiltersKeyRef.current !== appliedFiltersKey;
        const summaryReloadStarted = !previousSummaryLoadingRef.current && state.loading;

        previousFiltersKeyRef.current = appliedFiltersKey;
        previousSummaryLoadingRef.current = state.loading;

        if (filtersChanged || summaryReloadStarted) {
            // Chiudere entrambi i dettagli evita di accostare metriche precedenti a un nuovo contesto globale.
            if (openDrilldown) closeDrilldown();
            setSelectedCustomer(null);
        }
    }, [appliedFiltersKey, closeDrilldown, openDrilldown, state.loading]);

    useEffect(() => {
        return () => {
            try {
                drilldownAbortRef.current?.abort();
            } catch {
                // ignore abort on unmount
            }
        };
    }, []);

    /** Apre il target richiesto e ne avvia il caricamento nello stesso evento, evitando un frame con dati precedenti. */
    const handleToggleDrilldown = (request: OpenDrilldownState) => {
        if (isSameDrilldown(openDrilldown, request)) {
            closeDrilldown();
            return;
        }

        setOpenDrilldown(request);
        void loadDrilldown(request, false);
    };

    const topCustomer = state.data?.topCustomers[0] ?? null;
    const topCustomerRequest = useMemo(() => (
        topCustomer
            ? {
                zone: "hero" as const,
                target: "topCustomer" as const,
                entityKey: topCustomer.code,
                customerCode: topCustomer.code,
            }
            : null
    ), [topCustomer]);
    /** Apre un cliente alternativo senza creare una cronologia intermedia difficile da seguire. */
    const handleSelectCustomer = useCallback((customer: SummaryTopCustomerItem) => {
        // Cliccare la riga gia selezionata non produce un aggiornamento o un nuovo caricamento.
        setSelectedCustomer((current) => current?.code === customer.code ? current : customer);
    }, []);

    /** Riporta esplicitamente il pannello al primo cliente senza applicare il comportamento toggle dell'hero action. */
    const handleOpenTopCustomer = useCallback(() => {
        if (!topCustomer) return;
        setSelectedCustomer(topCustomer);
    }, [topCustomer]);

    /** L'hero action del Top cliente apre o chiude il pannello locale senza usare l'icona informativa. */
    const handleToggleTopCustomer = useCallback(() => {
        if (!topCustomer) return;
        setSelectedCustomer((current) => current?.code === topCustomer.code ? null : topCustomer);
    }, [topCustomer]);

    /** Chiude il pannello e lascia la prossima apertura ancorata di nuovo al primo cliente. */
    const handleCloseCustomerPanel = useCallback(() => {
        setSelectedCustomer(null);
    }, []);
    if (state.loading && !state.data) {
        return (
            <AnalyticsPanel
                title="Panoramica"
                subtitle="Andamento generale, valori economici e principali risultati."
                embedded={embedded}
                hideHeader={hideHeader}
            >
                <AnalyticsNotice
                    kind="loading"
                    title="Caricamento panoramica"
                    message="Sto recuperando il riepilogo generale delle quotazioni."
                />
            </AnalyticsPanel>
        );
    }

    if (state.unauthorized) {
        return (
            <AnalyticsPanel
                title="Panoramica"
                subtitle="Andamento generale, valori economici e principali risultati."
                embedded={embedded}
                hideHeader={hideHeader}
            >
                <AnalyticsNotice
                    kind="unauthorized"
                    title="Sezione non autorizzata"
                    message="Non hai i permessi necessari per consultare questa panoramica delle quotazioni."
                />
            </AnalyticsPanel>
        );
    }

    if (state.error) {
        return (
            <AnalyticsPanel
                title="Panoramica"
                subtitle="Andamento generale, valori economici e principali risultati."
                embedded={embedded}
                hideHeader={hideHeader}
            >
                <AnalyticsErrorMessage error={state.error} onRetry={onRetry} />
            </AnalyticsPanel>
        );
    }

    if (!state.data) {
        return null;
    }

    const { period, funnel, values, breakdown, topCustomers, series } = state.data;
    const tipologiaRows = buildTipologiaRows(breakdown.byTipologia);
    const periodLabel = formatAnalyticsPeriodLabel(period.from, period.to);
    const chartSubtitle = chartMode === "volume"
        ? "Andamento delle quotazioni per volume."
        : "Andamento dei valori quotati, vinti e collegati.";
    const isValueMode = chartMode === "value";
    const highestQuotation = state.data.highlights?.highestQuotation ?? null;
    const performance = buildAnalyticsPerformance(funnel, values);

    // La pipeline contiene solo gli stati ancora lavorabili; gli esiti finali restano nella Performance.
    const pipeline = buildAnalyticsPipeline(funnel.statuses);
    const statusLabels: Record<(typeof pipeline.items)[number]["key"], string> = {
        VALIDAZIONE: "In validazione",
        APERTA: "Aperte",
        DA_CHIUDERE: "Da chiudere",
    };
    // La UI aggiunge testo e il colore canonico di Quotazioni ai valori già normalizzati.
    const statusBadges = pipeline.items.map((item) => ({
        ...item,
        label: statusLabels[item.key],
        barClassName: getAnalyticsQuotationStateBarClass(item.key),
    }));

    // Gli insight principali condividono lo stesso modello per mantenere card e azioni uniformi.
    const overviewSpotlights: OverviewSpotlightItem[] = [
        {
            title: "Top cliente",
            value: topCustomer?.label ?? "Nessun cliente",
            helper: topCustomer
                ? `${analyticsFormatters.currency(topCustomer.wonQuotedValue)} vinto`
                : "Nessuna vittoria registrata",
            tone: "success" as const,
            request: topCustomerRequest,
        },
        {
            title: "Quotazione di maggior valore",
            value: highestQuotation?.title || "Nessuna quotazione",
            helper: highestQuotation
                ? `${analyticsFormatters.currency(highestQuotation.quotedValue)} - ${highestQuotation.customerLabel}`
                : "Nessun record disponibile",
            tone: "info" as const,
            request: highestQuotation
                ? {
                    zone: "hero" as const,
                    target: "highestQuotation" as const,
                    entityKey: highestQuotation.quotationId,
                }
                : null,
        },
    ];
    // Una card senza record non viene mostrata e non lascia spazi vuoti nella terza colonna.
    const visibleOverviewSpotlights = overviewSpotlights.filter((
        spotlight,
    ): spotlight is OverviewSpotlightItem & { request: OpenDrilldownState } => spotlight.request !== null);
    // L'altezza viene suddivisa solo quando entrambe le card di approfondimento sono disponibili.
    const shouldBalanceOverviewSpotlights = visibleOverviewSpotlights.length > 1;
    // Le metriche del cliente aperto alimentano il pannello senza richiedere nuovi dati al backend.
    const selectedCustomerMetrics: AnalyticsEntityMetric[] = selectedCustomer ? [
        { label: "Quotazioni", value: analyticsFormatters.integer(selectedCustomer.quotations), helper: `${analyticsFormatters.integer(selectedCustomer.okQuotes)} concluse con esito OK` },
        { label: "Win rate", value: analyticsFormatters.percent(selectedCustomer.winRate), helper: "OK rispetto agli esiti commerciali" },
        { label: "Valore quotato", value: analyticsFormatters.currency(selectedCustomer.quotedValue), helper: "Valore economico proposto" },
        { label: "Valore vinto", value: analyticsFormatters.currency(selectedCustomer.wonQuotedValue), helper: "Valore delle quotazioni vinte" },
    ] : [];

    return (
        <AnalyticsPanel
            title={
                <div className="flex gap-2">
                    <span>Panoramica</span>
                    <div className="flex flex-wrap items-center gap-2">
                        {state.loading && <AnalyticsPill tone="neutral">Aggiornamento</AnalyticsPill>}
                        <AnalyticsPill tone="info">{getGranularityLabel(period.granularity)}</AnalyticsPill>
                        {!embedded && focusChips.length > 0 && <AnalyticsPill tone="warning">{focusChips.length} focus</AnalyticsPill>}
                    </div>
                </div>
            }
            subtitle={periodLabel || "Andamento generale, valori economici e principali risultati."}
            className={panelClassName}
            bodyClassName={panelBodyClassName}
            embedded={embedded}
            hideHeader={hideHeader}
        >
            <AnalyticsPerformanceSection
                performance={performance}
                periodLabel={periodLabel}
                loading={state.loading}
                activeTarget={openDrilldown?.target ?? null}
                onOpenMetric={(target) => handleToggleDrilldown({
                    zone: "hero",
                    target,
                    entityKey: target,
                })}
            />

            {openDrilldown?.zone === "hero" && (
                <AnalyticsDrilldownTray
                    loading={drilldownLoading}
                    error={drilldownError}
                    data={drilldownData}
                    requestedTarget={openDrilldown.target}
                    economicPerformance={performance}
                    onOpenEconomicMetric={(target) => handleToggleDrilldown({
                        zone: "hero",
                        target,
                        entityKey: target,
                    })}
                    onClose={closeDrilldown}
                    onRetry={() => {
                        if (!openDrilldown) return;
                        void loadDrilldown(openDrilldown, true);
                    }}
                    onOpenQuotation={(quotationId) => navigate(`/quotazioni/${quotationId}`)}
                />
            )}

            {/* La griglia non aggiunge una seconda cornice: le sole superfici sono i contenuti autonomi al suo interno. */}
            <section className="min-w-0 max-w-full" aria-label="Andamento, pipeline e risultati principali">
                {/* Il limite minimo a zero impedisce ai testi lunghi di allargare la griglia oltre il contenitore. */}
                <div className="grid min-w-0 max-w-full grid-cols-1 items-stretch gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.9fr)_minmax(300px,0.9fr)]">
                    {/* L'altezza completa allinea la card del grafico alle altre due colonne della stessa riga. */}
                    <FDBox variant="gradient-simple" border radius="xl" pad="md" shadow="sm" className="h-full min-w-0 border-neutral-200/80 bg-white/85 dark:border-neutral-800 dark:bg-neutral-950/60">
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-3">
                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                                    <TrendIcon size={18} />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-950 dark:text-neutral-50">Andamento nel tempo</h3>
                                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{chartSubtitle}</p>
                                </div>
                            </div>
                            <FDBox
                                variant="solid"
                                color="light"
                                border
                                radius="lg"
                                shadow="sm"
                                className="flex p-1 border-neutral-200/90 dark:border-neutral-700 dark:bg-neutral-900"
                                role="group"
                                aria-label="Metrica del grafico principale"
                            >
                                <FDButton
                                    size="small"
                                    radius="md"
                                    color={!isValueMode ? "success" : "neutral"}
                                    variant={!isValueMode ? "soft" : "text"}
                                    asMotion={false}
                                    aria-pressed={!isValueMode}
                                    onClick={() => setChartMode("volume")}
                                >
                                    Volumi
                                </FDButton>
                                <FDButton
                                    size="small"
                                    radius="md"
                                    color={isValueMode ? "success" : "neutral"}
                                    variant={isValueMode ? "soft" : "text"}
                                    asMotion={false}
                                    aria-pressed={isValueMode}
                                    onClick={() => setChartMode("value")}
                                >
                                    Valori
                                </FDButton>
                            </FDBox>
                        </div>
                        <AnalyticsTrendChart
                            granularity={period.granularity}
                            mode={chartMode}
                            series={series}
                            height={280}
                        />
                    </FDBox>

                    {/* Anche lo stato occupa tutta la riga, evitando il vuoto visivo mostrato sotto i progressivi. */}
                    <FDBox variant="gradient-simple" border radius="xl" pad="md" shadow="sm" className="h-full min-w-0 border-neutral-200/80 bg-white/85 dark:border-neutral-800 dark:bg-neutral-950/60">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                                    <PipelineIcon size={18} />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-950 dark:text-neutral-50">Pipeline corrente</h3>
                                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">Distribuzione delle quotazioni ancora da lavorare.</p>
                                </div>
                            </div>
                            <AnalyticsPill tone="neutral">{analyticsFormatters.integer(pipeline.total)} da lavorare</AnalyticsPill>
                        </div>
                        <div className="mt-6 space-y-4">
                            {statusBadges.map((status) => (
                                <div key={status.key}>
                                    <div className="flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-neutral-600 dark:text-neutral-300">{status.label}</span>
                                        <span className="font-bold text-neutral-950 dark:text-neutral-50">
                                            {analyticsFormatters.integer(status.value)}
                                            <span className="ml-1 font-medium text-neutral-400">· {analyticsFormatters.percent(status.percentage)}</span>
                                        </span>
                                    </div>
                                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                                        <div className={`h-full rounded-full transition-[width] duration-500 ${status.barClassName}`} style={{ width: `${Math.min(100, status.percentage)}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </FDBox>

                    {visibleOverviewSpotlights.length > 0 && (
                        /* Top cliente e quotazione maggiore condividono la terza colonna e restano impilati anche su desktop. */
                        <aside className={shouldBalanceOverviewSpotlights
                            ? "grid h-full min-w-0 auto-rows-fr content-stretch gap-4 [&>*]:h-full [&>*]:min-w-0"
                            : "grid min-w-0 content-start gap-4 [&>*]:min-w-0"}
                        >
                            {visibleOverviewSpotlights.map((spotlight) => {
                                const request = spotlight.request;
                                const isTopCustomerCard = spotlight.title === "Top cliente" && topCustomer;
                                return (
                                    // La (i) descrive la metrica; l'hero icon e il solo controllo che apre il dettaglio Analytics.
                                    <AnalyticsSpotlightCard
                                        key={spotlight.title}
                                        title={spotlight.title}
                                        icon={isTopCustomerCard ? <CrownIcon size={18} className="text-amber-500"/> : <HighlightIcon size={18} />}
                                        heroIcon={isTopCustomerCard ? <FaRegBuilding size={32} /> : <DocumentListIcon size={32} />}
                                        value={spotlight.value}
                                        helper={spotlight.helper}
                                        tone={spotlight.tone}
                                        expanded={isTopCustomerCard ? selectedCustomer?.code === topCustomer.code : isSameDrilldown(openDrilldown, request)}
                                        onClick={isTopCustomerCard ? handleToggleTopCustomer : () => handleToggleDrilldown(request)}
                                        infoContent={isTopCustomerCard
                                            ? "Cliente con il maggior valore vinto nel periodo e con i filtri applicati."
                                            : "Quotazione con il valore quotato più alto nel periodo e con i filtri applicati."}
                                        actionTooltipContent={isTopCustomerCard
                                            ? `${selectedCustomer?.code === topCustomer.code ? "Chiudi" : "Apri"} il dettaglio Analytics del top cliente`
                                            : `${isSameDrilldown(openDrilldown, request) ? "Chiudi" : "Apri"} il dettaglio della quotazione di maggior valore`}
                                        badgeLabel={isTopCustomerCard ? "Vedi top clienti" : "Vedi dettaglio"}
                                        expandedBadgeLabel="Aperto"
                                        secondaryAction={isTopCustomerCard && topCustomer?.code ? { label: "Apri scheda cliente", tooltipContent: "Apre la scheda cliente completa", onClick: () => onOpenCustomerPanel(topCustomer.code) } : undefined}
                                    />
                                );
                            })}
                        </aside>
                    )}
                </div>
            </section>

            <>
                <FDBox variant="gradient-simple" border radius="xl" pad="md" shadow="sm" className="border-neutral-200/80 bg-white/85 dark:border-neutral-800 dark:bg-neutral-950/60" aria-labelledby="analytics-type-breakdown-title">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"><BreakdownIcon size={16} /></span><h3 id="analytics-type-breakdown-title" className="text-sm font-bold text-neutral-950 dark:text-neutral-50">Dettaglio per tipologia</h3></div>
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                Il dettaglio segue le metriche e le percentuali gia disponibili nel report.
                            </p>
                        </div>

                        <FDButton
                            size="small"
                            radius="md"
                            color="neutral"
                            variant="outline"
                            asMotion={false}
                            aria-expanded={breakdownExpanded}
                            aria-controls="analytics-type-breakdown-content"
                            onClick={onToggleBreakdown}
                            dataTooltipId="general-quotations-tooltip"
                            dataTooltipContent={breakdownExpanded
                                ? "Nasconde il dettaglio per tipologia"
                                : "Mostra il dettaglio per tipologia"}
                        >
                            {breakdownExpanded ? "Nascondi dettaglio" : "Mostra dettaglio"}
                        </FDButton>
                    </div>

                    {/* Il contenuto nominato consente alle tecnologie assistive di collegare controllo e dettaglio. */}
                    <div id="analytics-type-breakdown-content">
                        {!breakdownExpanded ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {tipologiaRows.length === 0 ? (
                                    <AnalyticsPill tone="neutral">Nessuna tipologia</AnalyticsPill>
                                ) : (
                                    tipologiaRows.slice(0, 4).map((row) => (
                                        <AnalyticsPill
                                            key={row.rawTipologia}
                                            tone="info"
                                            active={isFocusActive({
                                                kind: "tipologia",
                                                value: toTipologiaValue(row.rawTipologia),
                                            })}
                                            tooltipContent={formatFocusTooltip(
                                                row.tipologia,
                                                isFocusActive({
                                                    kind: "tipologia",
                                                    value: toTipologiaValue(row.rawTipologia),
                                                }),
                                            )}
                                            onClick={() => {
                                                void onToggleFocus({
                                                    kind: "tipologia",
                                                    value: toTipologiaValue(row.rawTipologia),
                                                    label: row.tipologia,
                                                });
                                            }}
                                        >
                                            {row.tipologia} - {row.winRate}
                                        </AnalyticsPill>
                                    ))
                                )}
                            </div>
                        ) : tipologiaRows.length === 0 ? (
                            <div className="mt-4">
                                <AnalyticsNotice
                                    kind="empty"
                                    title="Dettaglio non disponibile"
                                    message="Nessuna tipologia disponibile per i filtri attuali."
                                    compact
                                />
                            </div>
                        ) : (
                            <div className="mt-4 overflow-x-auto overflow-y-hidden">
                                <table className="min-w-full border-separate border-spacing-y-2 text-sm text-center">
                                    <thead>
                                        <tr className="text-center text-[0.68rem] uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                                            <th className="px-3 py-2">Tipologia</th>
                                            <th className="px-3 py-2">Create</th>
                                            <th className="px-3 py-2">Valore collegato</th>
                                            <th className="px-3 py-2">Win rate</th>
                                            <th className="px-3 py-2">Tasso chiusura</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tipologiaRows.map((row) => {
                                            // Lo stato viene calcolato una sola volta per allineare sfondo, pulsante e tooltip.
                                            const tipologiaFilter = {
                                                kind: "tipologia" as const,
                                                value: toTipologiaValue(row.rawTipologia),
                                            };
                                            const tipologiaActive = isFocusActive(tipologiaFilter);

                                            return (
                                                <tr
                                                    key={row.rawTipologia}
                                                    className={`rounded-2xl ${tipologiaActive
                                                        ? "bg-sky-50 dark:bg-sky-950/20"
                                                        : "bg-neutral-50 dark:bg-neutral-900/60"}`}
                                                >
                                                    <td className="rounded-l-2xl px-3 py-3">
                                                        {/* Il solo nome applica il filtro, cosi i valori della riga restano puramente informativi. */}
                                                        <FDButton
                                                            size="small"
                                                            radius="sm"
                                                            color="info"
                                                            variant="underline"
                                                            asMotion={false}
                                                            aria-pressed={tipologiaActive}
                                                            className="!p-0 font-semibold"
                                                            dataTooltipId="general-quotations-tooltip"
                                                            dataTooltipContent={formatFocusTooltip(row.tipologia, tipologiaActive)}
                                                            onClick={() => {
                                                                void onToggleFocus({
                                                                    ...tipologiaFilter,
                                                                    label: row.tipologia,
                                                                });
                                                            }}
                                                        >
                                                            {row.tipologia}
                                                        </FDButton>
                                                    </td>
                                                    <td className="px-3 py-3 text-neutral-700 dark:text-neutral-200">{row.createdQuotes}</td>
                                                    <td className="px-3 py-3 text-neutral-700 dark:text-neutral-200">{row.linkedQuotedValue}</td>
                                                    <td className="px-3 py-3 text-neutral-700 dark:text-neutral-200">{row.winRate}</td>
                                                    <td className="rounded-r-2xl px-3 py-3 text-neutral-700 dark:text-neutral-200">{row.closeRate}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </FDBox>
                {/* Il top cliente raccoglie anche gli altri clienti senza duplicare una classifica nella pagina. */}
                <AnalyticsEntitySidePanel
                    open={Boolean(selectedCustomer)}
                    title={selectedCustomer?.label ?? "Dettaglio cliente"}
                    subtitle="Risultati del cliente nel periodo corrente."
                    metrics={selectedCustomerMetrics}
                    onClose={handleCloseCustomerPanel}
                    leadingContent={selectedCustomer ? (
                        // Il primo contenuto del pannello dichiara il cliente corrente e offre un solo percorso di ritorno.
                        <nav className={`rounded-2xl border p-4 ${selectedCustomer.code === topCustomer?.code ? "border-emerald-300 bg-emerald-50/75 dark:border-emerald-800/70 dark:bg-emerald-950/25" : "border-sky-300 bg-sky-50/75 dark:border-sky-800/70 dark:bg-sky-950/25"}`} aria-label="Navigazione dettaglio clienti">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0" aria-live="polite">
                                    <p className={`text-[10px] font-bold uppercase tracking-[0.12em] ${selectedCustomer.code === topCustomer?.code ? "text-emerald-800 dark:text-emerald-300" : "text-sky-800 dark:text-sky-300"}`}>Cliente visualizzato</p>
                                    <p className="mt-1 truncate text-sm font-semibold text-neutral-950 dark:text-neutral-50">{selectedCustomer.label}</p>
                                    {selectedCustomer.code === topCustomer?.code && <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">1° in classifica</p>}
                                </div>
                                {topCustomer && selectedCustomer.code !== topCustomer.code && (
                                    <FDButton size="small" radius="md" color="primary" variant="outline" asMotion={false} onClick={handleOpenTopCustomer}>
                                        Torna al 1° cliente
                                    </FDButton>
                                )}
                            </div>
                        </nav>
                    ) : undefined}
                >
                    {selectedCustomer && (
                        // Grafico locale e clienti alternativi aggiungono contesto senza ripetere le metriche superiori.
                        <div className="flex min-w-0 flex-col gap-4">
                            <AnalyticsEntityTrend
                                entityLabel={selectedCustomer.label}
                                state={selectedCustomerTrend}
                            />
                            {/* P1: i soggetti sono caricati lazy da un endpoint dedicato, separato dalla Summary del trend. */}
                            <AnalyticsCustomerParticipants
                                customerCode={selectedCustomer.code}
                                appliedFilters={appliedFilters}
                                includeMinRequestedRows={includeMinRequestedRows}
                            />
                            <AnalyticsTopCustomersList
                                customers={topCustomers}
                                selectedCode={selectedCustomer.code}
                                onSelect={handleSelectCustomer}
                            />
                        </div>
                    )}
                </AnalyticsEntitySidePanel>
            </>
        </AnalyticsPanel>
    );
}

export default AnalyticsOverview;
