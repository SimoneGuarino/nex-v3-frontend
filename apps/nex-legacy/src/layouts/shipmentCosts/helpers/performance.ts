import type { CSSProperties } from "react";
import type { ShipmentCostsFilters } from "../filters";

export const SHIPMENT_CONTAINED_REGION_STYLE: CSSProperties = {
    contain: "layout paint style",
};

export const SHIPMENT_CONTENT_VISIBILITY_STYLE: CSSProperties = {
    contain: "layout paint style",
    contentVisibility: "auto",
    containIntrinsicSize: "720px",
};

export function areShipmentFiltersEqual(
    left?: ShipmentCostsFilters | null,
    right?: ShipmentCostsFilters | null
): boolean {
    if (left === right) return true;
    if (!left || !right) return false;

    return (
        left.orderNumber === right.orderNumber &&
        left.month === right.month &&
        left.year === right.year &&
        left.supplier === right.supplier &&
        left.agentCode === right.agentCode
    );
}

export function areShipmentKpiPropsEqual<
    T extends {
        filters: ShipmentCostsFilters;
        extended?: boolean;
        hasCap?: boolean;
        lockInteractions?: boolean;
        commercialsOpen?: boolean;
        refreshRevision?: number;
    }
>(
    previous: T,
    next: T
): boolean {
    return (
        previous.extended === next.extended &&
        previous.hasCap === next.hasCap &&
        previous.lockInteractions === next.lockInteractions &&
        previous.commercialsOpen === next.commercialsOpen &&
        previous.refreshRevision === next.refreshRevision &&
        areShipmentFiltersEqual(previous.filters, next.filters)
    );
}
