import { captureCompareRead } from "./readLifetime";
// src/layouts/compare/virtualziedTable/fetchData/categories.ts
import { FetchData } from "examples/Fetch";
import type { Dispatch, SetStateAction, MutableRefObject } from "react";

interface CategoriesDataProps {
    setSearchDataContext: Dispatch<SetStateAction<SearchDataShape>>,
    userContext: UserContextLike,
    buyerTarget: string | null,
    ChangeLoadStatus: (params: { from: string; bool: boolean }) => void,
    abortController: AbortLike,
    queryColumns?: unknown
}

// shape minimale dello stato tabella
type SearchDataShape = {
    brand?: unknown[];
    categories?: unknown[];
    [k: string]: unknown;
};

// user context minimale (token opzionale, come nel tuo UserState)
type UserContextLike = {
    token?: string;
    details?: { username?: string } | null | undefined;
} | null;

// tipo compatibile con FetchData
type AbortLike = MutableRefObject<AbortController | null> | AbortController;

type FamilyNode = {
    famiglia?: string | null;
    descrizioneFamiglia?: string | null;
    [k: string]: unknown;
};

type GroupNode = {
    Gruppo?: string | null;
    DescrizioneGruppo?: string | null;
    famiglie?: FamilyNode[];
    [k: string]: unknown;
};

type LineNode = {
    Linea?: string | null;
    DescrizioneLinea?: string | null;
    SubCategory?: GroupNode[];
    [k: string]: unknown;
};

type BrandNode = {
    Brand?: string | null;
    Marca?: string | null;
    PrefissiFornitore?: string[];
    Categories?: LineNode[];
    [k: string]: unknown;
};

type CategoriesResponse = BrandNode[];

function cleanString(input: unknown): string | null {
    if (typeof input !== "string") return null;
    const normalized = input.trim();
    return normalized.length > 0 ? normalized : null;
}

function normalizeStringArray(input: unknown): string[] {
    if (!Array.isArray(input)) return [];

    return Array.from(
        new Set(
            input
                .map((value) => cleanString(value))
                .filter((value): value is string => Boolean(value))
        )
    );
}

function normalizeBrands(data: CategoriesResponse): BrandNode[] {
    return data
        .map((brand) => {
            const brandName = cleanString(brand?.Marca) ?? cleanString(brand?.Brand) ?? "";
            const categories = Array.isArray(brand?.Categories) ? brand.Categories : [];

            return {
                ...brand,
                Brand: brandName,
                Marca: brandName,
                PrefissiFornitore: normalizeStringArray(brand?.PrefissiFornitore),
                Categories: categories,
            } as BrandNode;
        })
        .filter((brand) => Boolean(cleanString(brand.Marca)));
}

function buildLegacyCategories(brands: BrandNode[]): LineNode[] {
    const lineMap = new Map<string, LineNode>();

    for (const brand of brands) {
        const categories = Array.isArray(brand.Categories) ? brand.Categories : [];

        for (const line of categories) {
            const lineCode = cleanString(line?.Linea);
            if (!lineCode) continue;

            const existingLine = lineMap.get(lineCode);
            if (!existingLine) {
                lineMap.set(lineCode, {
                    Linea: lineCode,
                    DescrizioneLinea: cleanString(line?.DescrizioneLinea) ?? lineCode,
                    SubCategory: [],
                });
            }

            const lineRef = lineMap.get(lineCode);
            if (!lineRef) continue;

            const groups = Array.isArray(line.SubCategory) ? line.SubCategory : [];
            const groupsMap = new Map(
                (lineRef.SubCategory ?? [])
                    .map((group) => [cleanString(group?.Gruppo), group] as const)
                    .filter((entry): entry is [string, GroupNode] => Boolean(entry[0]))
            );

            for (const group of groups) {
                const groupCode = cleanString(group?.Gruppo);
                if (!groupCode || groupsMap.has(groupCode)) continue;

                groupsMap.set(groupCode, {
                    Gruppo: groupCode,
                    DescrizioneGruppo: cleanString(group?.DescrizioneGruppo) ?? groupCode,
                    famiglie: Array.isArray(group.famiglie) ? group.famiglie : [],
                });
            }

            lineRef.SubCategory = Array.from(groupsMap.values());
        }
    }

    return Array.from(lineMap.values()).sort((a, b) =>
        String(a.DescrizioneLinea ?? a.Linea ?? "").localeCompare(
            String(b.DescrizioneLinea ?? b.Linea ?? ""),
            "it",
            { sensitivity: "base" }
        )
    );
}

export async function CategoriesData({
    userContext,
    buyerTarget,
    abortController,
    queryColumns,
    setSearchDataContext,
    ChangeLoadStatus,
}: CategoriesDataProps): Promise<void> {
    if (userContext?.details === undefined) {
        if (ChangeLoadStatus) ChangeLoadStatus({ from: "categories", bool: false });
        return;
    }
    void buyerTarget;
    void queryColumns;

    const { controller, isCurrent } = captureCompareRead(abortController);
    if (!isCurrent()) return;

    try {
        const res = await FetchData<CategoriesResponse>(
            `${import.meta.env.VITE_API_PRODUCTS}v2/tableCategories`,
            "GET",
            null,
            controller
        );
        if (!isCurrent()) return;

        const categoriesTree = normalizeBrands(Array.isArray(res) ? res : []);
        const categories = buildLegacyCategories(categoriesTree);

        setSearchDataContext((prev) => isCurrent() ? ({
            ...prev,
            categoryTree: categoriesTree,
            categories,
            brand: categoriesTree,
        }) : prev);
    } catch (error) {
        if (!isCurrent()) return;
        console.error(error);
    } finally {
        if (isCurrent() && ChangeLoadStatus) ChangeLoadStatus({ from: "categories", bool: false });
    }
}
