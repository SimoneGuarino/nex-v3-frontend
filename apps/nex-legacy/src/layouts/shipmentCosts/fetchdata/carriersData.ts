/**
 * Contratto dell'elenco dinamico dei vettori presenti negli ordini AS400.
 */
import { FetchData } from "examples/Fetch";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../filters";

// Ogni opzione informa anche se esiste un'integrazione corriere configurata.
export interface ShipmentCarrierOption {
    value: string;
    label: string;
    configured: boolean;
}

/**
 * Recupera le opzioni usando periodo e scope selezionati dall'utente.
 */
export function getShipmentCarriersData(
    filters: ShipmentCostsFilters,
    abortController?: AbortController
): Promise<ShipmentCarrierOption[]> {
    // Il backend applica gli stessi alias e le stesse validazioni delle altre liste.
    const query = toShippingCostsQuery(filters);
    const params = new URLSearchParams();
    params.set("year", query.year);
    if (query.month) params.set("month", query.month);
    if (query.agentCode) params.set("agentCode", query.agentCode);
    // Il filtro supplier viene escluso per permettere all'utente di cambiare selezione.
    const url = `${import.meta.env.VITE_API_LOGISTICS}shipping-costs/carriers?${params.toString()}`;
    return FetchData<ShipmentCarrierOption[]>(url, "GET", null, abortController);
}
