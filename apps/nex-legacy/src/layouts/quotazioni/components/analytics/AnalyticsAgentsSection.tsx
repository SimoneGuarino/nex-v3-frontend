import { useMemo, useState } from "react";
import { FiActivity, FiClock } from "react-icons/fi";
import type {
    AgentConversionItem,
    AgentsConversionResponse,
    AnalyticsSectionState,
    AppliedAnalyticsFilters,
} from "../../types/analytics";
import { AnalyticsEntityCollection, type AnalyticsEntityListItem } from "./AnalyticsEntityCollection";
import { AnalyticsEntitySidePanel, type AnalyticsEntityMetric } from "./AnalyticsEntitySidePanel";
import { AnalyticsEntityTrend, useAnalyticsEntityTrend } from "./AnalyticsEntityTrend";
import { analyticsFormatters } from "./shared";

type AnalyticsAgentsSectionProps = {
    state: AnalyticsSectionState<AgentsConversionResponse>;
    appliedFilters: AppliedAnalyticsFilters;
    includeMinRequestedRows: boolean;
    onRetry: () => void;
};

/** Restituisce un testo esplicito quando il backend non dispone di campioni temporali. */
function getTimingHelperLabel(samples: number | undefined) {
    return Number(samples ?? 0) > 0
        ? analyticsFormatters.sampleLabel(samples)
        : "Nessun campione valido";
}

/** Prepara tutte le informazioni utili dell'agente per il pannello migliorato della Fase 2. */
function buildAgentSidePanelMetrics(agent: AgentConversionItem): AnalyticsEntityMetric[] {
    return [
        { label: "Create", value: analyticsFormatters.integer(agent.createdQuotes), helper: `${analyticsFormatters.integer(agent.pendingQuotes)} pendenti`, group: "summary" },
        { label: "Chiuse", value: analyticsFormatters.integer(agent.closedQuotes), helper: `${analyticsFormatters.integer(agent.okQuotes)} OK · ${analyticsFormatters.integer(agent.koQuotes)} KO · ${analyticsFormatters.integer(agent.annullate)} annullate`, group: "summary" },
        { label: "Win rate commerciale", value: analyticsFormatters.percent(agent.winRate), helper: "OK rispetto agli esiti commerciali", group: "summary" },
        { label: "Tasso di chiusura", value: analyticsFormatters.percent(agent.closeRate), helper: "Chiuse rispetto alle create", group: "summary" },
        { label: "Valore quotato", value: analyticsFormatters.currency(agent.quotedValue), helper: "Valore economico proposto", group: "detail" },
        { label: "Valore con esito OK", value: analyticsFormatters.currency(agent.wonQuotedValue), helper: "Valore delle quotazioni concluse con esito positivo", group: "detail" },
        { label: "Valore collegato", value: analyticsFormatters.currency(agent.linkedQuotedValue), helper: "Valore attribuito ai collegamenti completati", group: "detail" },
        { label: "Valore medio", value: analyticsFormatters.currency(agent.avgQuoteValue), helper: "Media per quotazione creata", group: "detail" },
        { label: "Tempo risposta", value: analyticsFormatters.duration(agent.avgResponseTimeMs, agent.responseSamples), helper: getTimingHelperLabel(agent.responseSamples), group: "detail" },
        { label: "Durata quotazione", value: analyticsFormatters.duration(agent.avgQuotationDurationMs, agent.quotationDurationSamples), helper: getTimingHelperLabel(agent.quotationDurationSamples), group: "detail" },
    ];
}

/** Converte il payload tecnico nell'unico modello visivo condiviso dalle sezioni operative. */
function toAgentListItem(agent: AgentConversionItem): AnalyticsEntityListItem {
    return {
        key: agent.agentId,
        label: agent.label,
        helper: `Risposta media ${analyticsFormatters.duration(agent.avgResponseTimeMs, agent.responseSamples)}`,
        metrics: [
            { label: "Valore collegato", value: analyticsFormatters.currency(agent.linkedQuotedValue), sortValue: agent.linkedQuotedValue, tone: "success" },
            { label: "Win rate commerciale", value: analyticsFormatters.percent(agent.winRate), sortValue: agent.winRate, tone: "info" },
            { label: "Create", value: analyticsFormatters.integer(agent.createdQuotes), sortValue: agent.createdQuotes, tone: "neutral" },
        ],
    };
}

/** Mostra KPI operativi e un elenco progressivo con il miglior agente evidenziato. */
export function AnalyticsAgentsSection({
    state,
    appliedFilters,
    includeMinRequestedRows,
    onRetry,
}: AnalyticsAgentsSectionProps) {
    // L'entità selezionata resta locale e non modifica i filtri applicati alla dashboard.
    const [selectedAgent, setSelectedAgent] = useState<AgentConversionItem | null>(null);
    // La conversione viene ripetuta soltanto quando cambia il payload ricevuto dal backend.
    const items = useMemo(
        () => (state.data?.items ?? []).map(toAgentListItem),
        [state.data?.items],
    );
    // Il primo elemento della risposta è già ordinato come miglior risultato collegato.
    const topAgent = state.data?.items?.[0];
    // I soli KPI aggregati rimasti aggiungono informazioni operative assenti dalla Panoramica.
    const totals = state.data?.totals;
    const metrics = totals ? [
        { label: "Tempo risposta medio", value: analyticsFormatters.duration(totals.avgResponseTimeMs, totals.responseSamples), helper: getTimingHelperLabel(totals.responseSamples), tone: "info" as const, icon: <FiClock size={18} /> },
        { label: "Durata media quotazione", value: analyticsFormatters.duration(totals.avgQuotationDurationMs, totals.quotationDurationSamples), helper: getTimingHelperLabel(totals.quotationDurationSamples), tone: "warning" as const, icon: <FiActivity size={18} /> },
    ] : [];
    // Il grafico usa una richiesta locale e non modifica la Panoramica o i filtri visibili.
    const selectedAgentTrend = useAnalyticsEntityTrend({
        entityKind: "agent",
        entityKey: selectedAgent?.agentId ?? null,
        appliedFilters,
        includeMinRequestedRows,
    });

    return (
        <>
            <AnalyticsEntityCollection
                loading={state.loading}
                unauthorized={state.unauthorized}
                error={state.error}
                metrics={metrics}
                items={items}
                featured={topAgent ? {
                    title: "Miglior valore collegato",
                    item: items[0],
                    helper: `${analyticsFormatters.currency(topAgent.linkedQuotedValue)} collegato · ${analyticsFormatters.percent(topAgent.winRate)} win rate commerciale`,
                } : undefined}
                detailTitle="Tutti gli agenti"
                entityColumnLabel="Agente"
                searchPlaceholder="Cerca agente..."
                emptyMessage="Non ci sono risultati per gli agenti con i filtri attuali."
                selectedKey={selectedAgent?.agentId}
                onSelect={(agentId) => {
                    // Cerca il record completo già caricato prima di aprire il dettaglio.
                    setSelectedAgent(state.data?.items.find((agent) => agent.agentId === agentId) ?? null);
                }}
                onRetry={onRetry}
            />
            <AnalyticsEntitySidePanel
                open={Boolean(selectedAgent)}
                title={selectedAgent?.label ?? "Dettaglio agente"}
                subtitle="Performance dell'agente nel periodo e con i filtri già applicati."
                onClose={() => setSelectedAgent(null)}
                metrics={selectedAgent ? buildAgentSidePanelMetrics(selectedAgent) : []}
            >
                {/* Il miglioramento recupera il grafico storico nel solo pannello dell'agente. */}
                {selectedAgent && <AnalyticsEntityTrend entityLabel={selectedAgent.label} state={selectedAgentTrend} />}
            </AnalyticsEntitySidePanel>
        </>
    );
}
