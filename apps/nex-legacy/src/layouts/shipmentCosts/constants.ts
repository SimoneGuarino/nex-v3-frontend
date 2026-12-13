/**
 * const per la select dei corrieri
 */
export const SHIPMENT_COSTS_CARRIER_OPTIONS = [
    { label: "BRT", value: "BRT" },
    { label: "GLS", value: "GLS" },
    { label: "TNT", value: "TNT" },
] as const;

/**
 * const per la select degli anni
 */
export const SHIPMENT_COSTS_YEAR_OPTIONS = [{ label: "2026", value: "2026" }] as const;

/**
 * const per la select dei mesi
 */
export const SHIPMENT_COSTS_MONTH_OPTIONS = [
    { label: "GEN", value: "01" },
    { label: "FEB", value: "02" },
    { label: "MAR", value: "03" },
    { label: "APR", value: "04" },
    { label: "MAG", value: "05" },
    { label: "GIU", value: "06" },
    { label: "LUG", value: "07" },
    { label: "AGO", value: "08" },
    { label: "SET", value: "09" },
    { label: "OTT", value: "10" },
    { label: "NOV", value: "11" },
    { label: "DIC", value: "12" },
] as const;

/**
 * const per una select di top N
 */
export const SHIPMENT_COSTS_TOP_N_OPTIONS = [
    { label: "20", value: "20" },
    { label: "15", value: "15" },
    { label: "10", value: "10" },
    { label: "5", value: "5" },
    { label: "3", value: "3" },
] as const;

export const DEFAULT_SHIPMENT_COSTS_YEAR = "2026";

