// src/layouts/quotazioni/fetchdata/kpis/topOperator.ts
import { FetchData } from "examples/Fetch";
import type { MutableRefObject } from "react";
import type { UserState } from "types/UserContext";
import { appendKpiCommonQuery, type KpiCommonQuery } from "./common";

type AbortLike = MutableRefObject<AbortController | null> | AbortController;

export interface KpiTopOperatorQuery extends KpiCommonQuery {
    view?: "agent" | "buyer";
}

export interface KpiTopOperatorResponse {
    period: { label: string; from: string; to: string; prevFrom: string; prevTo: string };
    scope: any;
    view: "agent" | "buyer";
    kpi: {
        totalValue: number;
        previousTotalValue: number;
        trendPct: number | null;
        topByQuotations: null | {
            id: string;
            label: string;
            quotations: number;
            completed: number;
            value: number;
        };
        topByCompleted: null | {
            id: string;
            label: string;
            quotations: number;
            completed: number;
            value: number;
        };
        ranking: Array<{
            id: string;
            label: string;
            quotations: number;
            completed: number;
            value: number;
        }>;
    };
}

export interface GetKpiTopOperatorProps {
    abortController: AbortLike;
    user?: UserState | null;
    query?: KpiTopOperatorQuery;
    HandleComplete: (payload: KpiTopOperatorResponse) => void;
    HandleError: (errorMessage: string) => void;
    ChangeLoadStatus?: (args: { from: string; bool: boolean }) => void;
}

const isObjectId = (v: unknown): v is string =>
    typeof v === "string" && /^[0-9a-fA-F]{24}$/.test(v.trim());

const buildUrl = (base: string, query?: KpiTopOperatorQuery) => {
    const url = new URL(`${base}quotations/kpis/top-operator`);

    if (!query) return url;

    appendKpiCommonQuery(url, query);

    if (query.view === "agent" || query.view === "buyer") url.searchParams.set("view", query.view);

    return url;
};

export async function getKpiTopOperator({
    abortController,
    query,
    HandleComplete,
    HandleError,
    ChangeLoadStatus,
}: GetKpiTopOperatorProps): Promise<void> {
    const FROM = "getKpiTopOperator";
    try {
        ChangeLoadStatus?.({ from: FROM, bool: true });

        if (query?.agenteId && !isObjectId(query.agenteId)) {
            HandleError("agenteId non valido.");
            return;
        }

        const base = import.meta.env.VITE_API_ORDERS ?? import.meta.env.VITE_API_ORDER ?? "";
        const url = buildUrl(base, query);

        const res = await FetchData<KpiTopOperatorResponse>(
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
                    : e?.message?.msg || "Errore durante il recupero KPI top operator.";
            console.error("[getKpiTopOperator] error:", err);
            HandleError(backendMsg);
        }
    } finally {
        ChangeLoadStatus?.({ from: FROM, bool: false });
    }
}