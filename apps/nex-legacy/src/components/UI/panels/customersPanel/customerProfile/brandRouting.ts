/** Routing UX: le opzioni arrivano esclusivamente dal Registry (Mongo focus / AS400 PRF). */
export type BrandOption = { value: string; label: string };
export type BrandEntry = { label: string; source?: "AS400_FOCELDA" | "SHARED" };
export interface BrandFields {
    foceldaFocusBrands: string[];
    otherFoceldaBrands: string[];
    nonFoceldaBrands: string[];
}

const identity = (input: unknown): string => String(input ?? "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleUpperCase("it").replace(/[^A-Z0-9]/g, "");

const aliases = (input: string): Set<string> => {
    const result = new Set<string>();
    for (const value of [input, input.replace(/\([^)]*\)/g, " "),
        ...Array.from(input.matchAll(/\(([^)]+)\)/g), (match) => match[1])]) {
        const normalized = identity(value);
        if (normalized) result.add(normalized);
    }
    return result;
};

const findOption = (label: string, options: readonly BrandOption[]): BrandOption | undefined => {
    const key = identity(label);
    const exact = options.find((option) => identity(option.value) === key || identity(option.label) === key);
    if (exact) return exact;
    return options.find((option) => aliases(option.value).has(key) || aliases(option.label).has(key));
};

/**
 * Instradamento atomico in React setState: deduplica, conserva la priorità
 * degli Altri brand Focelda e non accetta un brand PRF senza tassonomia valida.
 */
export function routeSelectedBrand(
    existing: BrandFields,
    selected: BrandEntry,
    focusOptions: readonly BrandOption[],
    otherOptions: readonly BrandOption[]
): BrandFields {
    const focus = findOption(selected.label, focusOptions);
    const other = focus ? undefined : findOption(selected.label, otherOptions);
    if (!focus && !other && selected.source === "AS400_FOCELDA") {
        throw new Error("Catalogo brand Focelda non allineato: aggiornare la profilazione prima di selezionare il brand.");
    }
    const target = focus ? "foceldaFocusBrands" : other ? "otherFoceldaBrands" : "nonFoceldaBrands";
    const value = focus?.value ?? other?.value ?? selected.label;
    const canonicalKeys = new Set([identity(selected.label), identity(value)]);
    const result: BrandFields = {
        foceldaFocusBrands: existing.foceldaFocusBrands.filter((item) => !canonicalKeys.has(identity(item))),
        otherFoceldaBrands: existing.otherFoceldaBrands.filter((item) => !canonicalKeys.has(identity(item))),
        nonFoceldaBrands: existing.nonFoceldaBrands.filter((item) => !canonicalKeys.has(identity(item))),
    };
    // Se era già selezionato nella categoria giusta non alteriamo l'ordine.
    const alreadySelected = existing[target].some((item) => canonicalKeys.has(identity(item)));
    if (alreadySelected) {
        const original = existing[target].find((item) => canonicalKeys.has(identity(item)))!;
        const position = existing[target].findIndex((item) => canonicalKeys.has(identity(item)));
        // Il valore nell'opzione ufficiale è comunque quello canonico.
        const retained = result[target];
        retained.splice(Math.min(position, retained.length), 0, value || original);
    } else {
        result[target].push(value);
    }
    return result;
}
