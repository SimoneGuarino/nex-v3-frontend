/**
 * Riconosce le domande con esattamente due risposte YES/NO.
 * È intenzionalmente indipendente dall'ID della domanda: copre v5+ (MEPA)
 * e v7+ (Business Unit) senza alterare i template versionati.
 */
export function hasExclusiveYesNoOptions(
    options: ReadonlyArray<{ value: string }>,
    multiple: boolean
): boolean {
    return !multiple && options.length === 2
        && options.some((option) => option.value === "YES")
        && options.some((option) => option.value === "NO");
}
