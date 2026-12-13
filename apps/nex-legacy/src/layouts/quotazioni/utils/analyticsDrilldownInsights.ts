/**
 * Miglioramento della Fase 2 per sintetizzare le serie dei pannelli della Panoramica.
 *
 * Il grafico conserva l'andamento completo; questa funzione estrae soltanto
 * indicatori aggiuntivi, evitando di ripetere tutti i punti in una seconda lista.
 */
import type { SummaryDrilldownSeriesItem } from "../types/analytics";
import { hasDrilldownSeriesActivity } from "./analyticsPerformance";

/** Informazioni sintetiche che aiutano a interpretare una serie temporale. */
export type AnalyticsDrilldownInsights<
    TItem extends SummaryDrilldownSeriesItem = SummaryDrilldownSeriesItem,
> = {
    activePeriods: number;
    totalPeriods: number;
    peak: TItem | null;
    latest: TItem | null;
};

/** Calcola copertura, picco e ultimo periodo utile conservando il tipo specifico dei punti ricevuti. */
export function buildAnalyticsDrilldownInsights<TItem extends SummaryDrilldownSeriesItem>(
    items: TItem[],
): AnalyticsDrilldownInsights<TItem> {
    // I periodi completamente vuoti non contribuiscono agli indicatori di lettura.
    const activeItems = items.filter(hasDrilldownSeriesActivity);
    // Il picco usa il valore principale, che rappresenta la metrica scelta dall'utente.
    const peak = activeItems.reduce<TItem | null>((currentPeak, item) => (
        !currentPeak || Number(item.value ?? 0) > Number(currentPeak.value ?? 0) ? item : currentPeak
    ), null);

    return {
        activePeriods: activeItems.length,
        totalPeriods: items.length,
        peak,
        latest: activeItems[activeItems.length - 1] ?? null,
    };
}
