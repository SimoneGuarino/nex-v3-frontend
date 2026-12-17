import React, { useState, useMemo, useCallback, useEffect, memo, useRef } from "react";
import FilterSelect, { CompareFilterOption } from "./FilterSelect";

import { useUserContext } from "context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { useSearchData } from "context/SearchDataContext";

import { SendFilters } from "../virtualziedTable/fetchData/sendFilters";
import { ExcludeElements } from "../virtualziedTable/fetchData/excludeElements";
import { ComposeFilters } from "./composeFilters";

import { WarehouseData } from "layouts/compare/virtualziedTable/fetchData/warehouse";
import { CategoriesData } from "layouts/compare/virtualziedTable/fetchData/categories";

import { SearchDataContextLike } from "layouts/compare";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";

//ICONS
import { GoNote } from "react-icons/go";
import { IoSearch, IoPricetagOutline } from "react-icons/io5";
import { CiBoxes } from "react-icons/ci";
import { LuEuro, LuPercent } from "react-icons/lu";
import { IoIosArrowRoundDown, IoIosArrowRoundUp } from "react-icons/io";
import { HiOutlineSearch } from "react-icons/hi";
import { IoCloseOutline } from "react-icons/io5";

import { FDSelect } from "@nex/fd-ui";
import { BrandNode, BrandPrefixNode, FamilyNode, GroupNode, LineNode } from "../types/types";
import { Buyer, useGeneralDataContext } from "context/GeneralDataContext";


// ——————————————————————————————————————————————————————————
// CONSTANTS
// ——————————————————————————————————————————————————————————
const SearchIcon = IoSearch as React.FC<{ size?: number; className?: string }>;
const NoteIcon = GoNote as React.FC<{ size?: number; className?: string }>;
const BoxesIcon = CiBoxes as React.FC<{ size?: number; className?: string }>;
const EuroIcon = LuEuro as React.FC<{ size?: number; className?: string }>;
const ArrowUpIcon = IoIosArrowRoundUp as React.FC<{ size?: number; className?: string }>;
const ArrowDownIcon = IoIosArrowRoundDown as React.FC<{ size?: number; className?: string }>;
const PriceIcon = IoPricetagOutline as React.FC<{ size?: number; className?: string }>;
const PercentIcon = LuPercent as React.FC<{ size?: number; className?: string }>;
const GeneralSearchIcon = HiOutlineSearch as React.FC<{ size?: number; className?: string }>;
const CloseIcon = IoCloseOutline as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES AND INTERFACES
// ——————————————————————————————————————————————————————————
type PriceListLike = {
    codice?: string | number;
    descrizione?: string;
} & Record<string, unknown>;

type CodiceListino = { codice?: string | number } | null;

/*type FilterProps = {
    searchDataContext: any;
    ExcludeElementsAPI: () => void;
    categoriesLoading?: boolean;

    // promo/listino
    codicePromo: string;
    setCodicePromo: React.Dispatch<React.SetStateAction<string>>;
    codiceListino: PriceListLike | null;
    setCodiceListino: React.Dispatch<React.SetStateAction<PriceListLike | null>>;

    // toggle € / %
    dfValue: boolean;
    setdfValue: React.Dispatch<React.SetStateAction<boolean>>;

    // per popolare “Prefissi” e “Gruppo” (possono anche essere stringhe/null)
    brandSelected?: { PrefissiFornitore?: string[] } | string | null;
    categorySelected?: { SubCategory?: unknown[] } | string | null;

    // props extra (passate dal pannello; le accetto per compatibilità)
    brandPrefix?: string | null;
    setBrandPrefix?: React.Dispatch<React.SetStateAction<string | null>>;
    setSubCategorySelected?: React.Dispatch<React.SetStateAction<any>>;
    setCategorySelected?: React.Dispatch<React.SetStateAction<any>>;
    setBrandSelected?: React.Dispatch<React.SetStateAction<any>>;
    setBuyerTarget?: React.Dispatch<React.SetStateAction<string | null>>;
    priceFilter?: number;
    setStatus?: React.Dispatch<React.SetStateAction<boolean>>;
    status?: boolean;
    setDispWithout0?: React.Dispatch<React.SetStateAction<boolean>>;
};*/

type FiltersPanelProps = {
    isAdmin: boolean;

    ChangeFilterPanelStatus: () => void;
    loadStatus: { [key: string]: any };
    ChangeLoadStatus: (params: { from: string; bool: boolean }) => void;
    codicePromo: string;
    setCodicePromo: React.Dispatch<React.SetStateAction<string>>;
    codiceListino: CodiceListino;
    setCodiceListino: React.Dispatch<React.SetStateAction<CodiceListino>>;
    offset: React.MutableRefObject<number>;
    brandSelected: BrandNode | null;
    setBrandSelected: React.Dispatch<React.SetStateAction<BrandNode | null>>;
    brandPrefix: BrandPrefixNode | null;
    setBrandPrefix: React.Dispatch<React.SetStateAction<BrandPrefixNode | null>>;
    categorySelected: LineNode | null;
    setCategorySelected: React.Dispatch<React.SetStateAction<LineNode | null>>;
    subcategorySelected: GroupNode | null;
    setSubCategorySelected: React.Dispatch<React.SetStateAction<GroupNode | null>>;
    DispWithout0: any;
    setDispWithout0: any;
    noteWith: any;
    setNoteWith: any;
    priceFilter: any;
    zeroPriceFilterActive: boolean;
    setPriceFilter: any;
    dfValue: any;
    setdfValue: any;
    setPanelMode: any;
    familySelected: FamilyNode | null;
    setFamilySelected: React.Dispatch<React.SetStateAction<FamilyNode | null>>;

    buyerTarget: Buyer | null;
    setBuyerTarget: React.Dispatch<React.SetStateAction<Buyer | null>>;
};

// stato locale per gli input prezzo (logica originale)
type DFValueLocalState = {
    negativeValue?: number | string;
    positiveValue?: number | string;
};

type FlatRow = {
    brand: BrandNode;
    brandValue: string;
    prefix: string | null;
    line: LineNode | null;
    lineValue: string | null;
    lineLabel: string | null;
    group: GroupNode | null;
    groupValue: string | null;
    groupLabel: string | null;
    family: FamilyNode | null;
    familyValue: string | null;
    familyLabel: string | null;
};

type MatchFilters = {
    brand?: string | null;
    prefix?: string | null;
    line?: string | null;
    group?: string | null;
    family?: string | null;
};

type SelectOptionWithPayload<T> = CompareFilterOption & {
    payload: T;
};


// ——————————————————————————————————————————————————————————
// HELPER FUNCTIONS
// ——————————————————————————————————————————————————————————
function cleanText(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
}

function normalizeBrandInput(value: unknown): string | null {
    if (typeof value === "string") return cleanText(value);
    if (!value || typeof value !== "object") return null;
    const v = value as Record<string, unknown>;
    return cleanText(v.Marca) ?? cleanText(v.Brand);
}

function normalizeLineInput(value: unknown): string | null {
    if (typeof value === "string") return cleanText(value);
    if (!value || typeof value !== "object") return null;
    return cleanText((value as Record<string, unknown>).Linea);
}

function normalizeGroupInput(value: unknown): string | null {
    if (typeof value === "string") return cleanText(value);
    if (!value || typeof value !== "object") return null;
    return cleanText((value as Record<string, unknown>).Gruppo);
}

function normalizeFamilyInput(value: unknown): string | null {
    if (typeof value === "string") return cleanText(value);
    if (!value || typeof value !== "object") return null;
    return cleanText((value as Record<string, unknown>).famiglia);
}

function toUniqueStrings(input: unknown): string[] {
    if (!Array.isArray(input)) return [];
    return Array.from(
        new Set(
            input
                .map((value) => cleanText(value))
                .filter((value): value is string => Boolean(value))
        )
    );
}

function flattenCategoryTree(brands: BrandNode[]): FlatRow[] {
    const rows: FlatRow[] = [];

    for (const brand of brands) {
        const brandValue = normalizeBrandInput(brand);
        if (!brandValue) continue;

        const prefixes = toUniqueStrings(brand.PrefissiFornitore);
        const prefixRows = prefixes.length > 0 ? prefixes : [null];
        const categories = Array.isArray(brand.Categories) ? brand.Categories : [];

        if (categories.length === 0) {
            for (const prefix of prefixRows) {
                rows.push({
                    brand,
                    brandValue,
                    prefix,
                    line: null,
                    lineValue: null,
                    lineLabel: null,
                    group: null,
                    groupValue: null,
                    groupLabel: null,
                    family: null,
                    familyValue: null,
                    familyLabel: null,
                });
            }
            continue;
        }

        for (const line of categories) {
            const lineValue = cleanText(line?.Linea);
            const lineLabel = cleanText(line?.DescrizioneLinea) ?? lineValue;
            const groups = Array.isArray(line.SubCategory) ? line.SubCategory : [];

            if (groups.length === 0) {
                for (const prefix of prefixRows) {
                    rows.push({
                        brand,
                        brandValue,
                        prefix,
                        line,
                        lineValue,
                        lineLabel,
                        group: null,
                        groupValue: null,
                        groupLabel: null,
                        family: null,
                        familyValue: null,
                        familyLabel: null,
                    });
                }
                continue;
            }

            for (const group of groups) {
                const groupValue = cleanText(group?.Gruppo);
                const groupLabel = cleanText(group?.DescrizioneGruppo) ?? groupValue;
                const families = Array.isArray(group.famiglie) ? group.famiglie : [];

                if (families.length === 0) {
                    for (const prefix of prefixRows) {
                        rows.push({
                            brand,
                            brandValue,
                            prefix,
                            line,
                            lineValue,
                            lineLabel,
                            group,
                            groupValue,
                            groupLabel,
                            family: null,
                            familyValue: null,
                            familyLabel: null,
                        });
                    }
                    continue;
                }

                for (const family of families) {
                    const familyValue = cleanText(family?.famiglia);
                    const familyLabel = cleanText(family?.descrizioneFamiglia) ?? familyValue;

                    for (const prefix of prefixRows) {
                        rows.push({
                            brand,
                            brandValue,
                            prefix,
                            line,
                            lineValue,
                            lineLabel,
                            group,
                            groupValue,
                            groupLabel,
                            family,
                            familyValue,
                            familyLabel,
                        });
                    }
                }
            }
        }
    }

    return rows;
}

function rowMatches(row: FlatRow, filters: MatchFilters): boolean {
    if (filters.brand && row.brandValue !== filters.brand) return false;
    if (filters.prefix && row.prefix !== filters.prefix) return false;
    if (filters.line && row.lineValue !== filters.line) return false;
    if (filters.group && row.groupValue !== filters.group) return false;
    if (filters.family && row.familyValue !== filters.family) return false;
    return true;
}

function sortOptions<T>(options: SelectOptionWithPayload<T>[]): SelectOptionWithPayload<T>[] {
    return [...options].sort((a, b) =>
        a.label.localeCompare(b.label, "it", { sensitivity: "base" })
    );
}

function buildOptions<T>({
    rows,
    getValue,
    getLabel,
    getPayload,
}: {
    rows: FlatRow[];
    getValue: (row: FlatRow) => string | null;
    getLabel: (row: FlatRow) => string | null;
    getPayload: (row: FlatRow) => T;
}): SelectOptionWithPayload<T>[] {
    const dedup = new Map<string, SelectOptionWithPayload<T>>();

    for (const row of rows) {
        const value = getValue(row);
        if (!value || dedup.has(value)) continue;

        dedup.set(value, {
            value,
            label: getLabel(row) ?? value,
            payload: getPayload(row),
        });
    }

    return sortOptions(Array.from(dedup.values()));
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
function Filter({
    isAdmin,
    codicePromo,
    codiceListino,
    offset,
    loadStatus,
    ChangeLoadStatus,
    setCodicePromo,
    ChangeFilterPanelStatus,
    setCodiceListino,
    brandSelected,
    setBrandSelected,
    brandPrefix,
    setBrandPrefix,
    categorySelected,
    setCategorySelected,
    subcategorySelected,
    setSubCategorySelected,
    familySelected, setFamilySelected,
    DispWithout0,
    setDispWithout0,
    noteWith,
    setNoteWith,
    priceFilter,
    zeroPriceFilterActive,
    setPriceFilter,
    buyerTarget,
    dfValue,
    setdfValue,
    setPanelMode,
    setBuyerTarget,
}: FiltersPanelProps) {
    const [searchDataContext, setSearchDataContext] = useSearchData() as unknown as [
        SearchDataContextLike,
        React.Dispatch<React.SetStateAction<SearchDataContextLike>>
    ];
    const [userContext] = useUserContext();
    const { hasCap } = useAuthz();
    const canReadExclusions = hasCap(CAPS.COMPARATORE_VIEW) &&
        (hasCap(CAPS.COMPARATORE_BUYER_MODE) || hasCap(CAPS.COMPARATORE_ADMIN_FILTERS_VIEW));
    const exclusionBuyerRef = useRef(buyerTarget?._id ?? null);
    exclusionBuyerRef.current = buyerTarget?._id ?? null;
    const { globalData } = useGeneralDataContext();

    const [, setdfvalue] = useState<DFValueLocalState>({
        negativeValue: 0,
        positiveValue: 0,
    });

    const categoriesLoading = Boolean(loadStatus?.categories);
    const abortController = useRef<AbortController | null>(null);


    // ——————————————————————————————————————————————————————————
    // MEMO
    // ——————————————————————————————————————————————————————————
    const brandsTree = useMemo<BrandNode[]>(() => {
        const raw: any[] = Array.isArray(searchDataContext?.categoryTree)
            ? searchDataContext.categoryTree
            : Array.isArray(searchDataContext?.brand)
                ? searchDataContext.brand
                : [];

        return raw
            .map((brand: BrandNode) => {
                const brandName = normalizeBrandInput(brand);
                return {
                    ...brand,
                    Brand: brandName,
                    Marca: brandName,
                    Categories: Array.isArray(brand?.Categories) ? brand.Categories : [],
                    PrefissiFornitore: toUniqueStrings(brand?.PrefissiFornitore),
                };
            })
            .filter((brand: BrandNode) => Boolean(normalizeBrandInput(brand)));
    }, [searchDataContext]);

    const rows = useMemo(() => flattenCategoryTree(brandsTree), [brandsTree]);

    const selectedBrandValue = useMemo(() => normalizeBrandInput(brandSelected), [brandSelected]);
    const selectedPrefixValue = useMemo(() => cleanText(brandPrefix), [brandPrefix]);
    const selectedLineValue = useMemo(() => normalizeLineInput(categorySelected), [categorySelected]);
    const selectedGroupValue = useMemo(() => normalizeGroupInput(subcategorySelected), [subcategorySelected]);
    const selectedFamilyValue = useMemo(() => normalizeFamilyInput(familySelected), [familySelected]);

    const brandRows = useMemo(
        () =>
            rows.filter((row) =>
                rowMatches(row, {
                    prefix: selectedPrefixValue,
                    line: selectedLineValue,
                    group: selectedGroupValue,
                    family: selectedFamilyValue,
                })
            ),
        [rows, selectedPrefixValue, selectedLineValue, selectedGroupValue, selectedFamilyValue]
    );

    const prefixRows = useMemo(
        () =>
            rows.filter((row) =>
                rowMatches(row, {
                    brand: selectedBrandValue,
                    line: selectedLineValue,
                    group: selectedGroupValue,
                    family: selectedFamilyValue,
                })
            ),
        [rows, selectedBrandValue, selectedLineValue, selectedGroupValue, selectedFamilyValue]
    );

    const lineRows = useMemo(
        () =>
            rows.filter((row) =>
                rowMatches(row, {
                    brand: selectedBrandValue,
                    prefix: selectedPrefixValue,
                    group: selectedGroupValue,
                    family: selectedFamilyValue,
                })
            ),
        [rows, selectedBrandValue, selectedPrefixValue, selectedGroupValue, selectedFamilyValue]
    );

    const groupRows = useMemo(
        () =>
            rows.filter((row) =>
                rowMatches(row, {
                    brand: selectedBrandValue,
                    prefix: selectedPrefixValue,
                    line: selectedLineValue,
                    family: selectedFamilyValue,
                })
            ),
        [rows, selectedBrandValue, selectedPrefixValue, selectedLineValue, selectedFamilyValue]
    );

    const familyRows = useMemo(
        () =>
            rows.filter((row) =>
                rowMatches(row, {
                    brand: selectedBrandValue,
                    prefix: selectedPrefixValue,
                    line: selectedLineValue,
                    group: selectedGroupValue,
                })
            ),
        [rows, selectedBrandValue, selectedPrefixValue, selectedLineValue, selectedGroupValue]
    );

    // Options
    const brandOptions = useMemo(
        () =>
            buildOptions({
                rows: brandRows,
                getValue: (row) => row.brandValue,
                getLabel: (row) => row.brandValue,
                getPayload: (row) => row.brand,
            }),
        [brandRows]
    );

    const prefixOptions = useMemo(
        () =>
            buildOptions({
                rows: prefixRows,
                getValue: (row) => row.prefix,
                getLabel: (row) => row.prefix,
                getPayload: (row) => row.prefix,
            }),
        [prefixRows]
    );

    const lineOptions = useMemo(
        () =>
            buildOptions({
                rows: lineRows,
                getValue: (row) => row.lineValue,
                getLabel: (row) => row.lineLabel ?? row.lineValue,
                getPayload: (row) =>
                    row.line ?? {
                        Linea: row.lineValue,
                        DescrizioneLinea: row.lineLabel ?? row.lineValue,
                    },
            }),
        [lineRows]
    );

    const groupOptions = useMemo(
        () =>
            buildOptions({
                rows: groupRows,
                getValue: (row) => row.groupValue,
                getLabel: (row) => row.groupLabel ?? row.groupValue,
                getPayload: (row) =>
                    row.group ?? {
                        Gruppo: row.groupValue,
                        DescrizioneGruppo: row.groupLabel ?? row.groupValue,
                    },
            }),
        [groupRows]
    );

    const familyOptions = useMemo(
        () =>
            buildOptions({
                rows: familyRows,
                getValue: (row) => row.familyValue,
                getLabel: (row) => row.familyLabel ?? row.familyValue,
                getPayload: (row) =>
                    row.family ?? {
                        famiglia: row.familyValue,
                        descrizioneFamiglia: row.familyLabel ?? row.familyValue,
                    },
            }),
        [familyRows]
    );

    const buyersOptions = useMemo<{ value: string, label: string, payload: any }[]>(() =>
        Array.isArray(globalData?.buyers) ? globalData.buyers.map((buyer) => ({
            value: typeof buyer._id === "string" ? buyer._id : String(buyer?._id ?? ""),
            label: `${buyer.nome} ${buyer.cognome}`,
            payload: buyer,
        }))
            : []
        ,
        [globalData.buyers]
    );


    // ——————————————————————————————————————————————————————————
    // USEEFFECT's
    // ——————————————————————————————————————————————————————————
    /*useEffect(() => {
        if (categoriesLoading) return;
        if (selectedBrandValue && !brandOptions.some((option) => option.value === selectedBrandValue)) {
            setBrandSelected(null as any);
        }
    }, [categoriesLoading, selectedBrandValue, brandOptions, setBrandSelected]);*/

    useEffect(() => {
        if (categoriesLoading) return;
        if (selectedPrefixValue && !prefixOptions.some((option) => option.value === selectedPrefixValue)) {
            setBrandPrefix(null as any);
        }
    }, [categoriesLoading, selectedPrefixValue, prefixOptions, setBrandPrefix]);

    useEffect(() => {
        if (categoriesLoading) return;
        if (selectedLineValue && !lineOptions.some((option) => option.value === selectedLineValue)) {
            setCategorySelected(null as any);
        }
    }, [categoriesLoading, selectedLineValue, lineOptions, setCategorySelected]);

    useEffect(() => {
        if (categoriesLoading) return;
        if (selectedGroupValue && !groupOptions.some((option) => option.value === selectedGroupValue)) {
            setSubCategorySelected(null as any);
        }
    }, [categoriesLoading, selectedGroupValue, groupOptions, setSubCategorySelected]);

    useEffect(() => {
        if (categoriesLoading) return;
        if (selectedFamilyValue && !familyOptions.some((option) => option.value === selectedFamilyValue)) {
            setFamilySelected(null);
        }
    }, [categoriesLoading, selectedFamilyValue, familyOptions]);


    // ——————————————————————————————————————————————————————————
    // CALLBACK
    // ——————————————————————————————————————————————————————————
    const handleBrandChange = useCallback((value: string | null) => {
        const selected = !value ? { payload: null } : brandOptions.find((option) => option.value === value);
        return setBrandSelected((selected?.payload ?? null) as any);
    }, [brandOptions, setBrandSelected]);

    const handlePrefixChange = useCallback((value: string | null) => {
        setBrandPrefix((value ?? null) as any);
    },
        [setBrandPrefix]);

    const handleLineChange = useCallback((value: string | null) => {
        if (!value) {
            setCategorySelected(null as any);
            return;
        }

        const selected = lineOptions.find((option) => option.value === value);
        setCategorySelected((selected?.payload ?? null) as any);
    },
        [lineOptions, setCategorySelected]);

    const handleGroupChange = useCallback((value: string | null) => {
        if (!value) {
            setSubCategorySelected(null as any);
            return;
        }

        const selected = groupOptions.find((option) => option.value === value);
        setSubCategorySelected((selected?.payload ?? null) as any);
    },
        [groupOptions, setSubCategorySelected]);

    const handleFamilyChange = useCallback((value: string | null) => {
        if (!value) {
            setFamilySelected(null);
            return;
        }

        const selected = familyOptions.find((option) => option.value === value);
        setFamilySelected((selected?.payload ?? null) as FamilyNode | null);
    },
        [familyOptions]);

    const handleChangeNumber = useCallback((tp: "negativeValue", e: string) => {
        const onlyDashes = /^-*$/.test(e);
        if (onlyDashes) {
            setdfvalue(() => ({ [tp]: Math.abs(0) }));
            setPriceFilter(0);
            return;
        }

        const isValidInput = /^-?\d*\.?\d*$/.test(e) || e === "0";
        setdfvalue((prev) => ({ ...prev, [tp]: isValidInput ? e : prev[tp] }));
        if (!isValidInput) return;

        const parsed = parseFloat(e);
        setPriceFilter(Number.isNaN(parsed) ? 0 : -Math.abs(parsed));
    },
        [setPriceFilter]);

    const composeFiltersFunc = () => {
        const query = ComposeFilters({
            brandSelected,
            brandPrefix,
            categorySelected,
            subcategorySelected,
            familySelected,
            priceFilter,
            zeroPriceFilterActive,
            DispWithout0,
            dfValue,
            noteWith,
            codicePromo,
            codiceListino
        });
        SendFiltersAPI(query);
    };

    const CategoriesRetriveData = useCallback((queryColumns: unknown) => {
        CategoriesData({
            setSearchDataContext,
            userContext,
            buyerTarget: buyerTarget?._id ?? null,
            abortController,
            queryColumns,
            ChangeLoadStatus,
        });
    },
        [userContext, buyerTarget, setSearchDataContext]);

    const WarehouseRetriveData = useCallback(({ query, queryColumns }
        : { query: string; queryColumns: { Name: string }[] }) => {
        ChangeLoadStatus({ from: "warehouse", bool: true });
        WarehouseData({
            userContext: (userContext as unknown) as { token: string; details?: any | null },
            buyerTarget: buyerTarget?._id ?? null,
            abortController,
            query,
            queryColumns,
            setSearchDataContext,
            CategoriesRetriveData,
        });
    },
        [userContext, buyerTarget, setSearchDataContext, CategoriesRetriveData]);

    const SendFiltersAPI = useCallback((query: string) => {
        offset.current = 0;
        ChangeLoadStatus({ from: "table", bool: true });
        SendFilters({
            setSearchDataContext,
            userContext: (userContext as unknown) as { token: string; details?: any | null },
            buyerTarget: buyerTarget?._id ?? null,
            query,
            abortController,
            setPanelMode,
            WarehouseRetriveData,
            ChangeLoadStatus,
            offset,
        });
        ChangeFilterPanelStatus();
    },
        [userContext, buyerTarget, setPanelMode, setSearchDataContext, offset]);

    const ExcludeElementsAPI = useCallback(async () => {
        if (!canReadExclusions) return;
        ChangeFilterPanelStatus();
        ChangeLoadStatus({ from: "table", bool: true });
        const selected = buyerTarget?._id ?? null;

        try {
            await ExcludeElements(
                setSearchDataContext as any,
                userContext!,
                buyerTarget?._id ?? null,
                abortController,
                setPanelMode,
                () => exclusionBuyerRef.current === selected
            );
        } catch (e) {
            // opzionale: notifica errore
        } finally {
            ChangeLoadStatus({ from: "table", bool: false });
        }
    }, [
        userContext,
        buyerTarget,
        setPanelMode,
        setSearchDataContext,
        ChangeLoadStatus,
        canReadExclusions,
    ]);


    // ——————————————————————————————————————————————————————————
    // MEMO RENDER
    // ——————————————————————————————————————————————————————————
    // memo per evitare render inutili
    // Render del filtro (brand, prefissi, categorie, gruppo)
    const filterRender = useMemo(
        () => (

            <div className="grid grid-cols-2 gap-2">
                <FilterSelect
                    label="Brand"
                    options={brandOptions}
                    value={selectedBrandValue}
                    onChange={handleBrandChange}
                    loading={categoriesLoading}
                    disabled={!categoriesLoading && brandOptions.length === 0}
                    fullWidth={true}
                    className="col-span-2"
                />
                <FilterSelect
                    label="Prefissi"
                    options={prefixOptions}
                    value={selectedPrefixValue}
                    onChange={handlePrefixChange}
                    loading={categoriesLoading}
                    disabled={!categoriesLoading && prefixOptions.length === 0}
                />
                <FilterSelect
                    label="Linea"
                    options={lineOptions}
                    value={selectedLineValue}
                    onChange={handleLineChange}
                    loading={categoriesLoading}
                    disabled={!categoriesLoading && lineOptions.length === 0}
                />
                <FilterSelect
                    label="Gruppo"
                    options={groupOptions}
                    value={selectedGroupValue}
                    onChange={handleGroupChange}
                    loading={categoriesLoading}
                    disabled={!categoriesLoading && groupOptions.length === 0}
                />
                <FilterSelect
                    label="Famiglia"
                    options={familyOptions}
                    value={selectedFamilyValue}
                    onChange={handleFamilyChange}
                    loading={categoriesLoading}
                    disabled={!categoriesLoading && familyOptions.length === 0}
                />
            </div>
        ),
        [
            brandOptions,
            selectedBrandValue,
            categoriesLoading,
            prefixOptions,
            selectedPrefixValue,
            lineOptions,
            selectedLineValue,
            groupOptions,
            selectedGroupValue,
            familyOptions,
            selectedFamilyValue,
        ]
    );


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (
        <div className="p-2 overflow-auto flex flex-col gap-6 max-h-[70vh]" translate="no" data-tour="filters-panel">
            {/* Header */}
            <div className="text-sm font-medium">Filter</div>
            <FDIconButton variant="dark" icon={<CloseIcon size={20} />} onClick={ChangeFilterPanelStatus} className="absolute right-2 top-2" dataTour="filters-close" />

            {/* body scrollabile */}
            <div className="flex flex-col min-h-0 overflow-y-auto pr-1 -mr-1 gap-10">
                {/* blocco filtri (brand/prefissi/categorie/gruppo) */}
                <div className="w-full" data-tour="filters-panel-brand-cat">{filterRender}</div>

                {/* blocco: doppi input prezzo (€/%), mantiene MUI ma aggiunge classi */}
                <div
                    data-tour="filters-panel-var"
                    className="flex flex-col w-full gap-3">
                    <p className="text-xs nex-op-muted" translate="no">
                        Impostando il prezzo in euro o in percentuale, potrai filtrare i prodotti che hanno un
                        prezzo Focelda più alto o più basso di una certa soglia rispetto al prezzo di listino.
                    </p>

                    <div className="flex gap-2">
                        <div className="flex items-center gap-2 border nex-op-field-border rounded-md px-2 h-fit"
                            data-tooltip-id="general-compare-tooltip"
                            data-tooltip-content={"Prezzo Focelda più alto del " + (dfValue ? "valore in euro" : "valore in percentuale") + " inserito rispetto al prezzo di listino"}>
                            <FDIconButton
                                variant="dark"
                                size="small"
                                icon={dfValue ? <EuroIcon size={20} /> : <PercentIcon size={20} />}
                                onClick={() => setdfValue((v: any) => !v)}
                            />
                            <FDInput
                                label={
                                    <div >
                                        <PriceIcon className="inline nex-op-muted" size={20} />
                                        <ArrowUpIcon className="inline nex-op-muted" size={25} />
                                    </div>
                                }

                                value={priceFilter > 0 ? priceFilter : 0}
                                variant="text"
                                color="dark"
                                className="!ring-0"
                                type="number"
                                onChange={(e) => {
                                    setdfvalue(() => ({ positiveValue: e.target.value }));
                                    setPriceFilter(Math.abs(Number(e.target.value)));
                                }}
                            />
                        </div>

                        <div className="flex items-center gap-2 border nex-op-field-border rounded-md px-2 h-fit"
                            data-tooltip-id="general-compare-tooltip"
                            data-tooltip-content={"Prezzo Focelda più basso del " + (dfValue ? "valore in euro" : "valore in percentuale") + " inserito rispetto al prezzo di listino"}>
                            <FDIconButton
                                variant="dark"
                                size="small"
                                icon={dfValue ? <EuroIcon size={20} /> : <PercentIcon size={20} />}
                                onClick={() => setdfValue((v: any) => !v)}
                            />
                            <FDInput
                                label={
                                    <div >
                                        <PriceIcon className="inline nex-op-muted" size={20} />
                                        <ArrowDownIcon className="inline nex-op-muted" size={25} />
                                    </div>
                                }

                                value={priceFilter < 0 ? priceFilter : 0}
                                variant="text"
                                color="dark"
                                className="!ring-0"
                                type="number"
                                onChange={(e) => handleChangeNumber("negativeValue", e.target.value)}
                                onClick={() => setdfvalue(() => ({ positiveValue: 0 }))}
                            />
                        </div>
                    </div>
                    {zeroPriceFilterActive && (
                        <FDButton size="small" variant="outline" color="dark" onClick={() => setPriceFilter(0)}>
                            Rimuovi filtro prezzo &gt; 0 {dfValue ? "€" : "%"}
                        </FDButton>
                    )}

                </div>

                <div className="space-y-2 w-full">
                    <div className="shrink-0 flex items-center gap-2 justify-between w-full">
                        <span className="flex gap-2 items-center">
                            <BoxesIcon />
                            <p className="text-xs nex-op-muted" translate="no">
                                Visualizza tutti i prodotti che hanno disponibilità Focelda diversa da zero
                            </p>
                        </span>
                        <FDSwitch checked={DispWithout0} onChange={() => setDispWithout0((v: any) => !v)} ariaLabel="Visualizza elementi senza disponibilità" />
                    </div>

                    <div className="shrink-0 flex items-center gap-2 justify-between w-full">
                        <span className="flex gap-2 items-center">
                            <NoteIcon />
                            <p className="text-xs nex-op-muted" translate="no">
                                Visualizza tutti i prodotti che hanno almeno 1 nota attiva
                            </p>
                        </span>
                        <FDSwitch checked={noteWith} onChange={() => setNoteWith((v: any) => !v)} ariaLabel="Visualizza elementi con note" />
                    </div>

                    <div className="shrink-0 flex items-center gap-2 justify-between w-full">
                        <span className="flex gap-2 items-center">
                            <NoteIcon />
                            <p className="text-xs nex-op-muted" translate="no">
                                Visualizza tutti i prodotti esclusi dalla lista
                            </p>
                        </span>
                        <FDButton variant="outline" color="primary" size="small" disabled={!canReadExclusions} onClick={ExcludeElementsAPI} dataTooltipId="general-compare-tooltip" dataTooltipContent="Per tornare alla visualizzazione normale basterà eseguire Applica Filtri">
                            Visualizza Esclusi
                        </FDButton>
                    </div>
                </div>

                {/* input promo a tutta larghezza */}
                <div className="flex flex-col col-span-full gap-1" data-tour="filters-panel-cod">
                    <span className="flex gap-2 items-center">
                        <GeneralSearchIcon />
                        <p className="text-xs nex-op-muted" translate="no">Cerca un Codice Promo del listino 03</p>
                    </span>
                    <FDInput
                        label="Codice Promo"
                        value={codicePromo}
                        onChange={(e) => setCodicePromo(e.target.value?.toUpperCase())}
                        variant="outline"
                        color="dark"
                        size="sm"
                        radius="md"
                        helperText="inserendo il codice promo verranno mostrati solo i prodotti che hanno quel codice promo attivo"
                        fullWidth
                    />
                </div>

                {isAdmin && <div>
                    <div className="flex flex-col">
                        <h6 className="text-sm" translate="no">Filtri per Admin</h6>
                        <p className="text-xs nex-op-muted" translate="no">
                            Impersona un buyer selezionandolo dalla lista, in modo tale da vedere i
                            prodotti assegnati
                        </p>
                    </div>
                    <FDSelect
                        options={buyersOptions}
                        value={buyerTarget?._id ?? null}
                        onChange={(nextValue: any) => setBuyerTarget(buyersOptions.find((option) => option.value === nextValue)?.payload ?? null)}
                        placeholder={"Seleziona.."}
                        size="sm"
                        radius="md"
                        color="dark"
                        variant="outline"
                        searchable={true}
                        clearable
                        disabled={false}
                        fullWidth={true}
                        menuMaxHeight={260}
                    />
                </div>}
            </div>

            {/* footer fisso con CTA */}
            <div className="flex items-center justify-between" data-tour="filters-panel-cerca">
                <FDButton size="small" variant="outline" color="dark" onClick={() => {
                    setBrandSelected(null as any);
                    setBrandPrefix(null as any);
                    setCategorySelected(null as any);
                    setSubCategorySelected(null as any);
                    setFamilySelected(null);
                    setPriceFilter(0);
                    setDispWithout0(false);
                    setNoteWith(false);
                    setCodicePromo("");
                    setCodiceListino(null);
                    setBuyerTarget(null);
                }}>
                    Reset
                </FDButton>

                <FDButton size="small" color="primary"
                    icon={<SearchIcon />}
                    onClick={composeFiltersFunc}
                >
                    Applica Filtri
                </FDButton>
            </div>
        </div>
    );
}

export default memo(Filter);
