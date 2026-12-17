import { captureCompareRead } from "./readLifetime";
// src/layouts/compare/virtualziedTable/fetchData/warehouse.ts
import { FetchData } from "examples/Fetch";
import type { Dispatch, SetStateAction, MutableRefObject } from "react";

interface WarehouseDataProps {
    userContext: UserContextLike;
    abortController: AbortLike;
    query?: string | null;

    buyerTarget: string | null;
    queryColumns?: SupplierFilter[] | unknown;

    ChangeLoadStatus?: (params: { from: string; bool: boolean }) => void;
    CategoriesRetriveData: CategoriesRetriveFn | null;
    setLastDateDist?: Dispatch<SetStateAction<Record<string, unknown>>> | null;
    setSearchDataContext: Dispatch<SetStateAction<SearchDataShape>>;
}

// ---- tipi minimi utili ----
type SearchDataShape = {
    dati?: unknown[];
    dataLength?: number;
    warehouseToT?: number | string;
    [k: string]: unknown;
};

// token opzionale (allineato a UserState)
type UserContextLike = {
    token?: string;
    details?: { username?: string } | null | undefined;
} | null;

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

type SupplierFilter = { Name: string };

type WarehouseResponse = {
    warehouseToT: number | string;
    totalfound: number;
    lastRetrieve?: unknown;
};

//type CategoriesRetriveFn = (queryColumns: unknown) => void;
type CategoriesRetriveFn = (queryColumns: unknown, opt?: { buyerFilterValue?: string }) => void;

export async function WarehouseData({
    userContext, buyerTarget, abortController, query = null, queryColumns = [],
    CategoriesRetriveData, ChangeLoadStatus, setLastDateDist = null, setSearchDataContext,
}: WarehouseDataProps): Promise<void> {
    if (userContext?.details === undefined) return;

    const link =
        query == null
            ? `${import.meta.env.VITE_API_PRODUCTS}tabletotal`
            : `${import.meta.env.VITE_API_PRODUCTS}tabletotal?${query}`;

    const { controller, isCurrent } = captureCompareRead(abortController);
    if (!isCurrent()) return;

    try {
        const res = await FetchData<WarehouseResponse>(link, "POST",
            {
                byid: buyerTarget,
                __dist: queryColumns,
            },
            controller
        );
        if (!isCurrent()) return;

        setSearchDataContext((prev) => isCurrent() ? ({
            ...prev,
            warehouseToT: res.warehouseToT,
            dataLength: res.totalfound,
        }) : prev);

        if (setLastDateDist) {
            const lastRetrieve = res.lastRetrieve;
            setLastDateDist(
                lastRetrieve && typeof lastRetrieve === 'object' && !Array.isArray(lastRetrieve)
                    ? lastRetrieve as Record<string, unknown>
                    : {}
            );
        }
        if (ChangeLoadStatus) ChangeLoadStatus({ from: "warehouse", bool: false });
        //if (CategoriesRetriveData) CategoriesRetriveData(queryColumns as unknown);
        if (CategoriesRetriveData) {
            let params: { queryColumns: unknown; opt?: { buyerFilterValue: string } } = {
                queryColumns,
            };

            if (buyerTarget) {
                params.opt = { buyerFilterValue: (buyerTarget as string) };
            };
            
            CategoriesRetriveData(params)

        };
    } catch (error) {
        if (!isCurrent()) return;
        console.error(error);
    }
}