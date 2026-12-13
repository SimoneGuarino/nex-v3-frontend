import type { BrandFiltersOut } from "./BrandsPanel";

/**
 * Selezione visuale del menu Fatturati.
 * I codici Marca NON coincidono con i PRF usati dalle API: vanno conservati
 * separatamente per poter ricostruire fedelmente i select dopo il remount.
 */
export type BrandFilterSelection = {
    brand: string[];
    linea: string[];
    gruppo: string[];
    famiglia: string[];
};

export type BrandFilterDocument = {
    Marca: string;
    PrefissiFornitore?: string[];
    Categories?: Array<{ Linea: string }>;
};

export type BrandFilterField = keyof BrandFilterSelection;

export function emptyBrandFilterSelection(): BrandFilterSelection {
    return { brand: [], linea: [], gruppo: [], famiglia: [] };
}

/** Applica atomicamente il cambio di un livello e invalida i soli discendenti. */
export function updateBrandFilterSelection(
    previous: BrandFilterSelection,
    field: BrandFilterField,
    value: string[],
    brands: readonly BrandFilterDocument[]
): BrandFilterSelection {
    switch (field) {
        case "brand": {
            const selectedBrands = new Set(value);
            const validLines = new Set(
                brands
                    .filter((item) => selectedBrands.has(item.Marca))
                    .flatMap((item) => (item.Categories ?? []).map((category) => category.Linea))
            );
            return {
                brand: value,
                linea: value.length
                    ? previous.linea.filter((line) => validLines.has(line))
                    : previous.linea,
                gruppo: [],
                famiglia: [],
            };
        }
        case "linea": {
            const lines = new Set(value);
            return {
                brand: value.length
                    ? previous.brand.filter((code) => brands.some((item) =>
                        item.Marca === code && (item.Categories ?? []).some((category) => lines.has(category.Linea))
                    ))
                    : previous.brand,
                linea: value,
                gruppo: [],
                famiglia: [],
            };
        }
        case "gruppo":
            return { ...previous, gruppo: value, famiglia: [] };
        case "famiglia":
            return { ...previous, famiglia: value };
    }
}

/** Deriva il contratto API dal modello visuale, senza alterarlo. */
export function toBusinessBrandFilters(
    selection: BrandFilterSelection,
    brands: readonly BrandFilterDocument[]
): BrandFiltersOut {
    const selectedBrands = new Set(selection.brand);
    const prefixes = new Set<string>();
    brands.forEach((item) => {
        if (!selectedBrands.has(item.Marca)) return;
        (item.PrefissiFornitore ?? []).forEach((prefix) => {
            const normalized = String(prefix ?? "").trim();
            if (normalized) prefixes.add(normalized);
        });
    });
    return {
        ...(prefixes.size ? { PRF: Array.from(prefixes) } : {}),
        ...(selection.linea.length ? { LIP: selection.linea } : {}),
        ...(selection.gruppo.length ? { GRU: selection.gruppo } : {}),
        ...(selection.famiglia.length ? { FAM: selection.famiglia } : {}),
    };
}
