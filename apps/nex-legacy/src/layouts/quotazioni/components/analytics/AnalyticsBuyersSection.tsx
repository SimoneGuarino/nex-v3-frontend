import { useMemo, useState } from "react";
import { FiCheckCircle, FiTarget, FiTrendingUp } from "react-icons/fi";
import type {
    AnalyticsSectionState,
    AppliedAnalyticsFilters,
    BuyerConversionItem,
    BuyersConversionResponse,
} from "../../types/analytics";
import { AnalyticsEntityCollection, type AnalyticsEntityListItem } from "./AnalyticsEntityCollection";
import { AnalyticsEntitySidePanel, type AnalyticsEntityMetric } from "./AnalyticsEntitySidePanel";
import { AnalyticsEntityTrend, useAnalyticsEntityTrend } from "./AnalyticsEntityTrend";
import { analyticsFormatters } from "./shared";

type AnalyticsBuyersSectionProps = {
    state: AnalyticsSectionState<BuyersConversionResponse>;
    appliedFilters: AppliedAnalyticsFilters;
    includeMinRequestedRows: boolean;
    onRetry: () => void;
};

/** Restituisce un testo comprensibile anche quando non esistono campioni temporali. */
function getTimingHelperLabel(samples: number | undefined) {
    return Number(samples ?? 0) > 0
        ? analyticsFormatters.sampleLabel(samples)
        : "Nessun campione valido";
}

/** Prepara tutte le informazioni utili del buyer per il pannello migliorato della Fase 2. */
function buildBuyerSidePanelMetrics(buyer: BuyerConversionItem): AnalyticsEntityMetric[] {
    return [
        { label: "Righe assegnate", value: analyticsFormatters.integer(buyer.assignedRows), helper: `${analyticsFormatters.integer(buyer.completedRows)} completate`, group: "summary" },
        { label: "Completamento", value: analyticsFormatters.percent(buyer.completionRate), helper: "Completate rispetto alle assegnate", group: "summary" },
        { label: "Accettazione", value: analyticsFormatters.percent(buyer.acceptanceRate), helper: `${analyticsFormatters.integer(buyer.acceptedRows)} accettate · ${analyticsFormatters.integer(buyer.rejectedRows)} rifiutate`, group: "summary" },
        { label: "Conversione collegata", value: analyticsFormatters.percent(buyer.linkedConversionRate), helper: `${analyticsFormatters.integer(buyer.linkedWonRows)} righe collegate`, group: "summary" },
        { label: "Controproposte", value: analyticsFormatters.integer(buyer.rowsWithCounterproposal), helper: `${analyticsFormatters.integer(buyer.acceptedCounterproposalRows)} accettate`, group: "detail" },
        { label: "Valore quotato", value: analyticsFormatters.currency(buyer.quotedValue), helper: "Valore economico proposto", group: "detail" },
        { label: "Valore collegato", value: analyticsFormatters.currency(buyer.linkedQuotedValue), helper: `${analyticsFormatters.integer(buyer.linkedWonRows)} righe collegate`, group: "detail" },
        { label: "Tempo risposta", value: analyticsFormatters.duration(buyer.avgResponseTimeMs, buyer.responseSamples), helper: getTimingHelperLabel(buyer.responseSamples), group: "detail" },
        { label: "Durata quotazione", value: analyticsFormatters.duration(buyer.avgQuotationDurationMs, buyer.quotationDurationSamples), helper: getTimingHelperLabel(buyer.quotationDurationSamples), group: "detail" },
    ];
}

/** Traduce il buyer nel formato compatto condiviso con agenti e brand. */
function toBuyerListItem(buyer: BuyerConversionItem): AnalyticsEntityListItem {
    return {
        key: buyer.buyerCode,
        label: buyer.label,
        helper: `Risposta media ${analyticsFormatters.duration(buyer.avgResponseTimeMs, buyer.responseSamples)}`,
        metrics: [
            { label: "Valore collegato", value: analyticsFormatters.currency(buyer.linkedQuotedValue), sortValue: buyer.linkedQuotedValue, tone: "success" },
            { label: "Conversione", value: analyticsFormatters.percent(buyer.linkedConversionRate), sortValue: buyer.linkedConversionRate, tone: "info" },
            { label: "Accettazione", value: analyticsFormatters.percent(buyer.acceptanceRate), sortValue: buyer.acceptanceRate, tone: "neutral" },
        ],
    };
}

/** Mostra KPI operativi e un elenco progressivo con il miglior buyer evidenziato. */
export function AnalyticsBuyersSection({
    state,
    appliedFilters,
    includeMinRequestedRows,
    onRetry,
}: AnalyticsBuyersSectionProps) {
    // Il buyer selezionato è uno stato locale usato esclusivamente dal pannello laterale.
    const [selectedBuyer, setSelectedBuyer] = useState<BuyerConversionItem | null>(null);
    // La lista visuale viene ricostruita soltanto quando cambiano i dati del backend.
    const items = useMemo(
        () => (state.data?.items ?? []).map(toBuyerListItem),
        [state.data?.items],
    );
    // Il primo buyer rappresenta il miglior risultato secondo l'ordinamento restituito.
    const topBuyer = state.data?.items?.[0];
    // I KPI aggregati descrivono il flusso del buyer senza ripetere i valori della Panoramica.
    const totals = state.data?.totals;
    const metrics = totals ? [
        { label: "Completamento", value: analyticsFormatters.percent(totals.completionRate), helper: `${analyticsFormatters.integer(totals.completedRows)} su ${analyticsFormatters.integer(totals.assignedRows)} righe`, tone: "neutral" as const, icon: <FiTarget size={18} /> },
        { label: "Accettazione", value: analyticsFormatters.percent(totals.acceptanceRate), helper: `${analyticsFormatters.integer(totals.acceptedRows)} accettate`, tone: "success" as const, icon: <FiCheckCircle size={18} /> },
        { label: "Conversione collegata", value: analyticsFormatters.percent(totals.linkedConversionRate), helper: `${analyticsFormatters.integer(totals.linkedWonRows)} righe collegate`, tone: "info" as const, icon: <FiTrendingUp size={18} /> },
    ] : [];
    // Il grafico usa una richiesta locale e non modifica la Panoramica o i filtri visibili.
    const selectedBuyerTrend = useAnalyticsEntityTrend({
        entityKind: "buyer",
        entityKey: selectedBuyer?.buyerCode ?? null,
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
                featured={topBuyer ? {
                    title: "Miglior valore collegato",
                    item: items[0],
                    helper: `${analyticsFormatters.currency(topBuyer.linkedQuotedValue)} collegato · ${analyticsFormatters.percent(topBuyer.linkedConversionRate)} conversione`,
                } : undefined}
                detailTitle="Tutti i buyer"
                entityColumnLabel="Buyer"
                searchPlaceholder="Cerca buyer..."
                emptyMessage="Non ci sono risultati per i buyer con i filtri attuali."
                selectedKey={selectedBuyer?.buyerCode}
                onSelect={(buyerCode) => {
                    // Recupera il buyer dalla risposta già in memoria senza ricaricare la dashboard.
                    setSelectedBuyer(state.data?.items.find((buyer) => buyer.buyerCode === buyerCode) ?? null);
                }}
                onRetry={onRetry}
            />
            <AnalyticsEntitySidePanel
                open={Boolean(selectedBuyer)}
                title={selectedBuyer?.label ?? "Dettaglio buyer"}
                subtitle="Performance del buyer nel periodo e con i filtri già applicati."
                onClose={() => setSelectedBuyer(null)}
                metrics={selectedBuyer ? buildBuyerSidePanelMetrics(selectedBuyer) : []}
            >
                {/* Il miglioramento recupera il grafico storico nel solo pannello del buyer. */}
                {selectedBuyer && <AnalyticsEntityTrend entityLabel={selectedBuyer.label} state={selectedBuyerTrend} />}
            </AnalyticsEntitySidePanel>
        </>
    );
}

export default AnalyticsBuyersSection;
