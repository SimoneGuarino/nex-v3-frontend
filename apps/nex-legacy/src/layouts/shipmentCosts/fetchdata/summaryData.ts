/**
 * Contratto del riepilogo funzionale introdotto dalla Fase 1.
 */
import { FetchData } from "examples/Fetch";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../filters";

// I nomi corrispondono alle misure definite nel requisito utente.
export interface ShipmentCostsSummary {
    totalInternalOrders: number;
    matchedAutomaticOrders: number;
    matchedManualOrders: number;
    missingSupplierMatchOrders: number;
    unconfiguredCarrierOrders: number;
    supplierOrphanRows: number;
    realCoverageRate: number;
    integratedCarrierCoverageRate: number;
}

/**
 * Recupera il summary senza modificare i contratti dei KPI economici esistenti.
 */
export function getShipmentCostsSummary(
    filters: ShipmentCostsFilters,
    abortController?: AbortController
): Promise<ShipmentCostsSummary> {
    const query = toShippingCostsQuery(filters);
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
        if (value != null && String(value).trim() !== "") {
            params.set(key, String(value));
        }
    });
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/kpis/summary?${params.toString()}`;
    return FetchData<ShipmentCostsSummary>(url, "GET", null, abortController);
}
