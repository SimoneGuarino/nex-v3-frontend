export type ShipmentCostsTab = "MATCHED" | "UNMATCHED";
export type ShipmentCostsUnmatchedType = "fornitore" | "interno";
// Il warning server-side resta distinto dal tipo di pannello usato dalla UI.
export type ShipmentCostsInternalWarning =
    | "MISSING_SUPPLIER_MATCH"
    | "AS400_CARRIER_NOT_CONFIGURED"
    | "TRANSPORT_NOT_PAID_BY_FOCELDA";

