import { DEFAULT_SHIPMENT_COSTS_YEAR } from "./constants";

export interface ShipmentCostsFilters {
    orderNumber: string;
    supplier: string;
    year: string;
    month: string;
    agentCode: string;
}

/**
 * preimposta i filtri di default
 */
export const DEFAULT_SHIPMENT_COSTS_FILTERS: ShipmentCostsFilters = {
    orderNumber: "",
    supplier: "",
    year: DEFAULT_SHIPMENT_COSTS_YEAR,
    month: "",
    agentCode: "",
};

/**
 * Crea i due stati coerenti necessari a un vero reset dei filtri.
 * La bozza controlla i campi del menu, mentre i filtri applicati controllano i risultati caricati.
 */
export function createShipmentCostsFilterReset(): {
    // draftFilters svuota immediatamente i controlli visibili nel menu.
    draftFilters: ShipmentCostsFilters;
    // appliedFilters ricarica KPI, tabelle e download usando i valori predefiniti.
    appliedFilters: ShipmentCostsFilters;
} {
    // Due copie distinte evitano che una successiva modifica della bozza alteri i filtri già applicati.
    return {
        // La prima copia appartiene esclusivamente ai campi modificabili dall'utente.
        draftFilters: { ...DEFAULT_SHIPMENT_COSTS_FILTERS },
        // La seconda copia appartiene esclusivamente alle query che producono i risultati.
        appliedFilters: { ...DEFAULT_SHIPMENT_COSTS_FILTERS },
    };
}

/**
 * normalizza il tipo di una const a stringa
 * @param value 
 * @returns 
 */
function normalizeText(value: unknown): string {
    return String(value ?? "").trim();
}

/**
 * normalizza l'anno a stringa 2026 => "2026"
 * @param value 
 * @returns 
 */
function normalizeYear(value: unknown): string | null {
    const normalized = normalizeText(value);
    return /^\d{4}$/.test(normalized) ? normalized : null;
}

/**
 * normalizza il mese a stringa 03 => "03"
 * @param value 
 * @returns 
 */
function normalizeMonth(value: unknown): string | null {
    const normalized = normalizeText(value);
    if (!normalized) return null;
    if (/^(0[1-9]|1[0-2])$/.test(normalized)) return normalized;

    const numeric = Number.parseInt(normalized, 10);
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 12) return null;
    return String(numeric).padStart(2, "0");
}

/**
 * normalizza i filtri disponibili in modo da farli arrivare al backend nella maniera attesa
 * @param filters 
 * @returns 
 */
export function toShippingCostsQuery(filters: ShipmentCostsFilters): {
    orderNumber?: string;
    supplier?: string;
    year: string;
    month?: string;
    agentCode?: string;
} {
    const year = normalizeYear(filters?.year) ?? DEFAULT_SHIPMENT_COSTS_FILTERS.year;
    const month = normalizeMonth(filters?.month);
    const orderNumber = normalizeText(filters?.orderNumber);
    const supplier = normalizeText(filters?.supplier).toUpperCase();
    const agentCode = normalizeText(filters?.agentCode).toUpperCase();

    return {
        year,
        ...(month ? { month } : {}),
        ...(orderNumber ? { orderNumber } : {}),
        ...(supplier ? { supplier } : {}),
        ...(agentCode ? { agentCode } : {}),
    };
}
