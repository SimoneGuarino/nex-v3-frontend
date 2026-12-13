import { useMemo, useState } from "react";
import { FiCheckCircle, FiLayers, FiTrendingUp } from "react-icons/fi";
import type { AnalyticsSectionState, BrandConversionItem, BrandsConversionResponse } from "../../types/analytics";
import { AnalyticsEntityCollection, type AnalyticsEntityListItem } from "./AnalyticsEntityCollection";
import { AnalyticsEntitySidePanel, type AnalyticsEntityMetric } from "./AnalyticsEntitySidePanel";
import { analyticsFormatters } from "./shared";

type AnalyticsBrandsSectionProps = {
    state: AnalyticsSectionState<BrandsConversionResponse>;
    onRetry: () => void;
};

/** Riconosce i bucket tecnici senza brand: restano nei KPI aggregati ma non sono una classifica commerciale. */
export function isUnassignedBrandName(value: string | null | undefined): boolean {
    const normalized = String(value ?? "").trim().toLocaleUpperCase("it-IT");
    return ["", "N/A", "NA", "N.D.", "ND", "UNKNOWN", "NON DISPONIBILE", "NON VALORIZZATO", "SENZA BRAND"].includes(normalized);
}

/** Raccoglie nel pannello laterale tutti i valori disponibili per il brand scelto. */
function buildBrandSidePanelMetrics(brand: BrandConversionItem): AnalyticsEntityMetric[] {
    return [
        { label: "Valore collegato", value: analyticsFormatters.currency(brand.linkedQuotedValue), helper: "Valore delle righe vinte e collegate", group: "summary" },
        { label: "Conversione collegata", value: analyticsFormatters.percent(brand.linkedConversionRate), helper: "Righe vinte e collegate", group: "summary" },
        { label: "Righe richieste", value: analyticsFormatters.integer(brand.requestedRows), helper: `${analyticsFormatters.integer(brand.completedRows)} completate`, group: "summary" },
        { label: "Righe OK", value: analyticsFormatters.integer(brand.okRows), helper: `${analyticsFormatters.integer(brand.linkedWonRows)} collegate`, group: "detail" },
        { label: "Copertura OK", value: analyticsFormatters.percent(brand.winRate), helper: "OK rispetto alle righe richieste", group: "detail" },
        { label: "Valore quotato", value: analyticsFormatters.currency(brand.quotedValue), helper: "Valore economico proposto", group: "detail" },
    ];
}

/** Converte il brand nel formato compatto usato dall'elenco condiviso. */
function toBrandListItem(brand: BrandConversionItem): AnalyticsEntityListItem {
    return {
        key: brand.brand,
        label: brand.brand,
        helper: `${analyticsFormatters.integer(brand.completedRows)} righe completate`,
        metrics: [
            { label: "Valore collegato", value: analyticsFormatters.currency(brand.linkedQuotedValue), sortValue: brand.linkedQuotedValue, tone: "success" },
            { label: "Conversione", value: analyticsFormatters.percent(brand.linkedConversionRate), sortValue: brand.linkedConversionRate, tone: "info" },
            { label: "Richieste", value: analyticsFormatters.integer(brand.requestedRows), sortValue: brand.requestedRows, tone: "neutral" },
        ],
    };
}

/** Ordina i brand per conversione collegata, rendendo leggibili gli estremi senza duplicare record. */
export function sortBrandsByLinkedConversion(items: BrandConversionItem[]): BrandConversionItem[] {
    return [...items].sort((left, right) => (
        right.linkedConversionRate - left.linkedConversionRate
        || right.linkedQuotedValue - left.linkedQuotedValue
        || right.requestedRows - left.requestedRows
        || left.brand.localeCompare(right.brand, "it")
    ));
}

/**
 * Costruisce la popolazione realmente classificabile applicando la stessa soglia usata dal backend.
 * I bucket tecnici N/A restano nei totali ma non possono essere presentati come "miglior brand".
 */
export function selectRankedBrands(data: BrandsConversionResponse | null): BrandConversionItem[] {
    if (!data) return [];
    const minRequestedRows = Math.max(1, Number(data.filters?.minRequestedRows ?? 5));
    return sortBrandsByLinkedConversion(
        (data.items ?? []).filter((item) => (
            item.requestedRows >= minRequestedRows
            && !isUnassignedBrandName(item.brand)
        )),
    );
}

/** Usa il record esplicito del backend quando appartiene alla popolazione realmente classificabile. */
export function selectFeaturedBrand(data: BrandsConversionResponse | null): BrandConversionItem | undefined {
    const rankedBrands = selectRankedBrands(data);
    const backendTop = data?.topConverted?.[0];
    if (!backendTop || isUnassignedBrandName(backendTop.brand)) return rankedBrands[0];

    return rankedBrands.find((item) => item.brand === backendTop.brand) ?? rankedBrands[0];
}

/** Mostra KPI operativi e un elenco progressivo con il miglior brand valorizzato evidenziato. */
export function AnalyticsBrandsSection({ state, onRetry }: AnalyticsBrandsSectionProps) {
    const [selectedBrand, setSelectedBrand] = useState<BrandConversionItem | null>(null);
    const sortedBrands = useMemo(
        () => selectRankedBrands(state.data),
        [state.data],
    );
    const items = useMemo(() => sortedBrands.map(toBrandListItem), [sortedBrands]);
    const topBrand = selectFeaturedBrand(state.data);
    const totals = state.data?.totals;
    const metrics = totals ? [
        { label: "Righe richieste", value: analyticsFormatters.integer(totals.requestedRows), helper: `${analyticsFormatters.integer(totals.completedRows)} completate`, tone: "neutral" as const, icon: <FiLayers size={18} /> },
        { label: "Copertura OK", value: analyticsFormatters.percent(totals.winRate), helper: `${analyticsFormatters.integer(totals.okRows)} righe OK`, tone: "success" as const, icon: <FiCheckCircle size={18} /> },
        { label: "Conversione collegata", value: analyticsFormatters.percent(totals.linkedConversionRate), helper: `${analyticsFormatters.integer(totals.linkedWonRows)} righe collegate`, tone: "info" as const, icon: <FiTrendingUp size={18} /> },
    ] : [];
    const hasUnassignedBrandBucket = Boolean(state.data?.items?.some((item) => isUnassignedBrandName(item.brand)));

    return (
        <>
            <AnalyticsEntityCollection
                loading={state.loading}
                unauthorized={state.unauthorized}
                error={state.error}
                metrics={metrics}
                items={items}
                featured={topBrand ? {
                    title: "Migliore conversione",
                    item: toBrandListItem(topBrand),
                    helper: `${analyticsFormatters.percent(topBrand.linkedConversionRate)} conversione · ${analyticsFormatters.currency(topBrand.linkedQuotedValue)} collegato`,
                } : undefined}
                detailTitle={state.data
                    ? `Classifica brand · almeno ${analyticsFormatters.integer(state.data.filters.minRequestedRows)} richieste`
                    : "Classifica brand"}
                detailDescription={hasUnassignedBrandBucket
                    ? "Classifica sui brand valorizzati che raggiungono la soglia minima. Le righe senza brand restano nei KPI aggregati ma sono escluse dal ranking."
                    : "Classifica sui brand valorizzati che raggiungono la soglia minima del periodo selezionato."}
                entityColumnLabel="Brand"
                searchPlaceholder="Cerca brand..."
                emptyMessage="Non ci sono brand valorizzati che raggiungono la soglia minima di richieste con i filtri attuali."
                selectedKey={selectedBrand?.brand}
                onSelect={(brandName) => {
                    setSelectedBrand(sortedBrands.find((brand) => brand.brand === brandName) ?? topBrand ?? null);
                }}
                onRetry={onRetry}
            />
            <AnalyticsEntitySidePanel
                open={Boolean(selectedBrand)}
                title={selectedBrand?.brand ?? "Dettaglio brand"}
                subtitle="Performance del brand nel periodo e con i filtri già applicati."
                onClose={() => setSelectedBrand(null)}
                metrics={selectedBrand ? buildBrandSidePanelMetrics(selectedBrand) : []}
            />
        </>
    );
}

export default AnalyticsBrandsSection;
