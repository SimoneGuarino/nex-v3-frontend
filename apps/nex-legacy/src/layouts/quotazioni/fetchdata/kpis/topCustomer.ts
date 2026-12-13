// src/layouts/quotazioni/fetchdata/kpis/topCustomer.ts
import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";
import { appendKpiCommonQuery, type KpiCommonQuery } from "./common";

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export type KpiTopCustomerQuery = KpiCommonQuery;

export interface KpiTopCustomerResponse {
    period: { label: string; from: string; to: string; prevFrom: string; prevTo: string };
    scope: any;
    kpi: {
        customer: null | {
            code: string;
            name: string | null;
            label: string | null;
            quotations: number;
            maxValue: number;
            avgValue: number;
            totalValue: number;
            previousQuotations: number;
            previousTotalValue: number;
            trendPct: number | null;
            okQuotations: number;
            previousOkQuotations: number;
        };
        topCustomers: Array<{
            code: string;
            quotations: number;
            totalValue: number;
            maxValue: number;
            avgValue: number;
            okQuotations: number;
        }>;
    };
}

export interface GetKpiTopCustomerProps {
    abortController: AbortLike;
    user?: UserState | null;
    query?: KpiTopCustomerQuery;
    HandleComplete: (payload: KpiTopCustomerResponse) => void;
    HandleError: (errorMessage: string) => void;
    ChangeLoadStatus?: (args: { from: string; bool: boolean }) => void;
}

const isObjectId = (v: unknown): v is string =>
    typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v.trim());

const buildUrl = (base: string, query?: KpiTopCustomerQuery) => {
    const url = new URL(`${base}quotations/kpis/top-customer`);

    if (!query) return url;
    appendKpiCommonQuery(url, query);

    return url;
};

export async function getKpiTopCustomer({
    abortController,
    query,
    HandleComplete,
    HandleError,
    ChangeLoadStatus,
}: GetKpiTopCustomerProps): Promise<void> {
    const FROM = "getKpiTopCustomer";
    try {
        ChangeLoadStatus?.({ from: FROM, bool: true });

        if (query?.agenteId && !isObjectId(query.agenteId)) {
            HandleError("agenteId non valido.");
            return;
        }

        const base = import.meta.env.VITE_API_ORDERS ?? import.meta.env.VITE_API_ORDER ?? "";
        const url = buildUrl(base, query);

        const res = await FetchData<KpiTopCustomerResponse>(
            url.toString(),
            "GET",
            null,
            abortController
        );

        HandleComplete(res);
    } catch (err: unknown) {
        const e = err as { name?: string; message?: any };
        if (e?.name !== "AbortError") {
            const backendMsg =
                typeof e?.message === "string"
                    ? e.message
                    : e?.message?.msg || "Errore durante il recupero KPI cliente più quotato.";
            console.error("[getKpiTopCustomer] error:", err);
            HandleError(backendMsg);
        }
    } finally {
        ChangeLoadStatus?.({ from: FROM, bool: false });
    }
}