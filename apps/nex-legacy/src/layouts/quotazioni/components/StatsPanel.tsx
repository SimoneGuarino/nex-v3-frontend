import { useEffect, useMemo, useRef, useState } from "react";
import PannelloQuotazioni from "./statisticsCards/PannelloQuotazioni";
import MostRequestedProduct from "./statisticsCards/mostRequestedProduct";
import PannelloTopOperator from "./statisticsCards/PannelloTopOperator";
import PannelloTopCustomer from "./statisticsCards/PannelloTopCustomer";

import { getKpiQuotazioni } from "../fetchdata/kpis/quotazioni";
import { getKpiDomanda } from "../fetchdata/kpis/domanda";
import { getKpiTopOperator } from "../fetchdata/kpis/topOperator";
import { getKpiTopCustomer } from "../fetchdata/kpis/topCustomer";

import type { KpiQuotazioniResponse } from "../fetchdata/kpis/quotazioni";
import type { KpiDomandaResponse } from "../fetchdata/kpis/domanda";
import type { KpiTopOperatorResponse } from "../fetchdata/kpis/topOperator";
import type { KpiTopCustomerResponse } from "../fetchdata/kpis/topCustomer";

import { FDBox } from "@nex/fd-ui";
import { FiBarChart2, FiChevronDown, FiTrendingUp } from "react-icons/fi";
import { useTour } from "tour/TourProvider";

import type { KpiCommonQuery } from "../fetchdata/kpis/common";

const getMonthName = (): string => {
    const months = [
        "Gennaio",
        "Febbraio",
        "Marzo",
        "Aprile",
        "Maggio",
        "Giugno",
        "Luglio",
        "Agosto",
        "Settembre",
        "Ottobre",
        "Novembre",
        "Dicembre",
    ];
    const currentMonth = new Date().getMonth();
    return months[currentMonth];
};

interface StatsPanelProps {
    userDetails?: any;

    /**
     * Filtri realmente applicati alla lista.
     * Non contiene le modifiche ancora presenti nel form.
     */
    filters: KpiCommonQuery;
}

export function StatsPanel({ userDetails, filters }: StatsPanelProps) {
    const mese = getMonthName();

    const userKey: string | undefined = userDetails?.id ?? userDetails?._id;
    const ruolo: string = String(userDetails?.ruolo ?? "").trim();

    const [isStatsPanelCollapsed, setIsStatsPanelCollapsed] = useState<boolean>(false);
    const [showAgent, setShowAgent] = useState<boolean>(false);

    const [showQuotazioniChart, setShowQuotazioniChart] = useState<boolean>(false);
    const [showDomandaChart, setShowDomandaChart] = useState<boolean>(false);
    const [showTopChart, setShowTopChart] = useState<boolean>(false);
    const [showClienteChart, setShowClienteChart] = useState<boolean>(false);

    const [kpiQuotazioni, setKpiQuotazioni] = useState<KpiQuotazioniResponse | null>(null);
    const [kpiDomanda, setKpiDomanda] = useState<KpiDomandaResponse | null>(null);
    const [kpiTopOperator, setKpiTopOperator] = useState<KpiTopOperatorResponse | null>(null);
    const [kpiTopCustomer, setKpiTopCustomer] = useState<KpiTopCustomerResponse | null>(null);

    const [loadingQuotazioni, setLoadingQuotazioni] = useState<boolean>(false);
    const [loadingDomanda, setLoadingDomanda] = useState<boolean>(false);
    const [loadingTopOperator, setLoadingTopOperator] = useState<boolean>(false);
    const [loadingTopCustomer, setLoadingTopCustomer] = useState<boolean>(false);

    const abortQuotazioniRef = useRef<AbortController | null>(null);
    const abortDomandaRef = useRef<AbortController | null>(null);
    const abortTopOperatorRef = useRef<AbortController | null>(null);
    const abortTopCustomerRef = useRef<AbortController | null>(null);
    const { isOpen: isTourOpen } = useTour();

    const closeAllCharts = () => {
        setShowQuotazioniChart(false);
        setShowDomandaChart(false);
        setShowTopChart(false);
        setShowClienteChart(false);
    };

    const toggleStatsPanel = () => {
        if (isTourOpen) return;
        setIsStatsPanelCollapsed((current) => {
            const next = !current;

            if (next) {
                closeAllCharts();
            }

            return next;
        });
    };

    const toggleAgentView = () => setShowAgent((prev) => !prev);

    const resolvedTopOperatorView = useMemo<"agent" | "buyer">(() => {
        if (ruolo === "Buyer") return "agent";
        return showAgent ? "agent" : "buyer";
    }, [ruolo, showAgent]);

    // 1) KPI quotazioni
    useEffect(() => {
        // Guard minimale: per i fetch KPI ci basta la presenza dell'id utente.
        if (!userKey) return;

        try {
            abortQuotazioniRef.current?.abort();
        } catch { }
        const ac = new AbortController();
        abortQuotazioniRef.current = ac;

        setLoadingQuotazioni(true);

        getKpiQuotazioni({
            abortController: ac,
            query: {
                ...filters,
            },
            HandleComplete: (payload) => setKpiQuotazioni(payload),
            HandleError: (msg) => {
                console.error("[StatsPanel] KPI quotazioni:", msg);
                setKpiQuotazioni(null);
            },
            ChangeLoadStatus: ({ bool }) => setLoadingQuotazioni(bool),
        });

        return () => {
            try {
                ac.abort();
            } catch { }
        };
    }, [userKey, filters]);

    // 2) KPI domanda
    useEffect(() => {
        // Guard minimale: per i fetch KPI ci basta la presenza dell'id utente.
        if (!userKey) return;

        try {
            abortDomandaRef.current?.abort();
        } catch { }
        const ac = new AbortController();
        abortDomandaRef.current = ac;

        setLoadingDomanda(true);

        getKpiDomanda({
            abortController: ac,
            query: {
                ...filters,
                topN: 10,
            },
            HandleComplete: (payload) => setKpiDomanda(payload),
            HandleError: (msg) => {
                console.error("[StatsPanel] KPI domanda:", msg);
                setKpiDomanda(null);
            },
            ChangeLoadStatus: ({ bool }) => setLoadingDomanda(bool),
        });

        return () => {
            try {
                ac.abort();
            } catch { }
        };
    }, [userKey, filters]);

    // 3) KPI top operator
    useEffect(() => {
        // Guard minimale: per i fetch KPI ci basta la presenza dell'id utente.
        if (!userKey) return;

        try {
            abortTopOperatorRef.current?.abort();
        } catch { }
        const ac = new AbortController();
        abortTopOperatorRef.current = ac;

        setLoadingTopOperator(true);

        getKpiTopOperator({
            abortController: ac,
            query: {
                ...filters,
                view: resolvedTopOperatorView,
            },
            HandleComplete: (payload) => setKpiTopOperator(payload),
            HandleError: (msg) => {
                console.error("[StatsPanel] KPI top operator:", msg);
                setKpiTopOperator(null);
            },
            ChangeLoadStatus: ({ bool }) => setLoadingTopOperator(bool),
        });

        return () => {
            try {
                ac.abort();
            } catch { }
        };
    }, [userKey, resolvedTopOperatorView, filters]);

    // 4) KPI top customer
    useEffect(() => {
        // Guard minimale: per i fetch KPI ci basta la presenza dell'id utente.
        if (!userKey) return;

        try {
            abortTopCustomerRef.current?.abort();
        } catch { }
        const ac = new AbortController();
        abortTopCustomerRef.current = ac;

        setLoadingTopCustomer(true);

        getKpiTopCustomer({
            abortController: ac,
            query: {
                ...filters,
            },
            HandleComplete: (payload) => setKpiTopCustomer(payload),
            HandleError: (msg) => {
                console.error("[StatsPanel] KPI top customer:", msg);
                setKpiTopCustomer(null);
            },
            ChangeLoadStatus: ({ bool }) => setLoadingTopCustomer(bool),
        });

        return () => {
            try {
                ac.abort();
            } catch { }
        };
    }, [userKey, filters]);

    useEffect(() => {
        if (isTourOpen) setIsStatsPanelCollapsed(false);
    }, [isTourOpen]);

    return (
        <FDBox
            radius="xl"
            border
            className="
                relative mb-2 w-full shrink-0 overflow-hidden
                border-slate-200/80
                bg-gradient-to-br from-white via-white to-blue-50/60
                p-3
                dark:border-white/10
                dark:from-neutral-950 dark:via-neutral-950 dark:to-blue-950/25
            "
            data-tour="quotazioni-statistiche"
        >
            {/* Elementi decorativi del gradiente */}
            <div className="pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-24 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />

            <div className="relative flex flex-col gap-4">
                <button
                    type="button"
                    disabled={isTourOpen}
                    className={`
                      flex w-full items-center gap-3 rounded-xl text-left
                      focus:outline-none
                      focus-visible:ring-2 focus-visible:ring-blue-500
                      focus-visible:ring-offset-2
                      dark:focus-visible:ring-offset-neutral-950
                      ${isTourOpen ? "cursor-default" : "cursor-pointer"}
                    `}
                    aria-expanded={!isStatsPanelCollapsed}
                    aria-controls="quotation-statistics-content"
                    onClick={toggleStatsPanel}
                >
                    {/* Icona principale */}
                    <div
                        className="
                          grid h-10 w-10 shrink-0 place-items-center rounded-2xl
                          bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100
                          dark:bg-blue-500/15 dark:text-blue-300
                          dark:ring-blue-500/20
                        "
                    >
                        {FiTrendingUp({
                            className: "text-xl",
                            "aria-hidden": true,
                        })}
                    </div>

                    {/* Titolo, badge e descrizione */}
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                                Andamento delle quotazioni
                            </h3>

                            <span
                                className="
                inline-flex items-center gap-1 rounded-full
                bg-blue-100 px-2 py-0.5
                text-[10px] font-bold uppercase tracking-wide text-blue-700
                dark:bg-blue-500/15 dark:text-blue-200
              "
                            >
                                {FiBarChart2({ "aria-hidden": true })}
                                Statistiche filtrate
                            </span>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Consulta l'andamento delle quotazioni, i prodotti più richiesti e le statistiche di
                            operatori e clienti.
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Le statistiche riflettono tutti i filtri applicati alla lista, ad eccezione
                            dell'intervallo temporale; ogni pannello mantiene il proprio periodo predefinito.
                        </p>
                    </div>

                    {/* Toggle a destra */}
                    <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-300">
                        <span className="hidden sm:inline">
                            {isStatsPanelCollapsed ? "Mostra" : "Nascondi"}
                        </span>

                        {FiChevronDown({
                            className: `
              text-lg transition-transform duration-200
              ${isStatsPanelCollapsed ? "" : "rotate-180"}
            `,
                            "aria-hidden": true,
                        })}
                    </span>
                </button>

                {!isStatsPanelCollapsed && (
                    <div
                        id="quotation-statistics-content"
                        className="grid w-full grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4"
                    >
                        <PannelloQuotazioni
                            mese={mese}
                            showChart={showQuotazioniChart}
                            onShowChart={() => setShowQuotazioniChart(true)}
                            onHideChart={() => setShowQuotazioniChart(false)}
                            kpi={kpiQuotazioni?.kpi}
                            loading={loadingQuotazioni}
                        />

                        <MostRequestedProduct
                            mese={mese}
                            showChart={showDomandaChart}
                            onShowChart={() => setShowDomandaChart(true)}
                            onHideChart={() => setShowDomandaChart(false)}
                            kpi={kpiDomanda?.kpi}
                            loading={loadingDomanda}
                        />

                        <PannelloTopOperator
                            mese={mese}
                            userDetails={userDetails}
                            showAgent={showAgent}
                            onToggleAgent={toggleAgentView}
                            showChart={showTopChart}
                            onShowChart={() => setShowTopChart(true)}
                            onHideChart={() => setShowTopChart(false)}
                            kpi={kpiTopOperator?.kpi}
                            loading={loadingTopOperator}
                        />

                        <PannelloTopCustomer
                            mese={mese}
                            showChart={showClienteChart}
                            onShowChart={() => setShowClienteChart(true)}
                            onHideChart={() => setShowClienteChart(false)}
                            kpi={kpiTopCustomer?.kpi}
                            loading={loadingTopCustomer}
                        />
                    </div>
                )}
            </div>
        </FDBox>
    );
}

export default StatsPanel;
