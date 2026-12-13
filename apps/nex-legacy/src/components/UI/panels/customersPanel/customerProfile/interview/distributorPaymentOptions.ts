export interface DistributorPaymentOption { value: string; label: string; }

/** Existing interviews can contain free text or legacy codes. Display only the
 * current row's historical value, without adding it to the shared catalog. */
export function distributorPaymentOptions(
    options: DistributorPaymentOption[], value: string | null
): DistributorPaymentOption[] {
    if (!value || options.some((option) => option.value === value)) return options;
    return [...options, { value, label: `${value} (valore storico)` }];
}

/** UI-only choice: never persist this token as a payment term. Avoid collisions
 * even if the catalog or a historical response happens to contain the token. */
export function distributorPaymentSelection(
    catalog: DistributorPaymentOption[], value: string | null,
    manualRequested: boolean, catalogReady: boolean,
) {
    let otherValue = "__NEX_CUSTOM_PAYMENT__";
    while (otherValue === value || catalog.some((option) => option.value === otherValue)) otherValue += "_";
    const manual = manualRequested || (catalogReady && !!value && !catalog.some((option) => option.value === value));
    return {
        manual,
        otherValue,
        value: manual ? otherValue : value,
        options: [
            { value: otherValue, label: "Altro (inserimento manuale)" },
            ...(manual ? catalog : distributorPaymentOptions(catalog, value)),
        ],
    };
}

/** Row indexes are used by the existing editor. Remap UI-only state on removal. */
export function removeManualPaymentRow(rows: ReadonlySet<number>, removed: number): Set<number> {
    return new Set(Array.from(rows).filter((index) => index !== removed)
        .map((index) => index > removed ? index - 1 : index));
}
