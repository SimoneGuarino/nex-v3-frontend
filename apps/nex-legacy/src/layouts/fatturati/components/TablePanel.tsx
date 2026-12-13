import { useEffect, useMemo, useRef, useState } from "react";
import { TableVirtualized } from "components/Virtualized/table";

import {
    FatturatiBreakdownDataAPI,
    extractBreakdownRevenueYearKeys,
    normalizeBreakdownRevenueYearValues,
    type FatturatiBreakdownResponse,
    type RevenueYearKey,
} from "../fetchdata/breakdown";
import {
    FATTURATI_FORBIDDEN_MESSAGE,
    hasCustomerOwnershipFilter,
    notifyFatturatiApiError,
    type CompareMode,
    type Dimension,
    type FatturatiBusinessFilters,
} from "../fetchdata/common";

export type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

type TablePanelProps = {
    breakdown: FatturatiBreakdownResponse | null;
    loading: boolean;
    canViewMargins: boolean;
    userState: any;
    dimension: Dimension;
    sysInfo: string;
    from: string;
    to: string;
    compareMode: CompareMode;
    compareFrom: string;
    compareTo: string;
    businessFilters: FatturatiBusinessFilters;
    isAgentOnly: boolean;
    assignedCustomersOnly: boolean;
    splitByAgent: boolean;
    breakdownSort?: string;
    sortState?: HeaderSortPayload;
    onSortChange?: (sort: HeaderSortPayload) => void;
    onForbidden?: () => void;
};

const BREAKDOWN_PAGE_SIZE = 50;
const FIXED_BREAKDOWN_COLUMNS = [
    { label: "Codice", key: "code", sort: true, sortType: "string", width: 150 },
    { label: "Descrizione", key: "label", sort: true, sortType: "string", width: 230 },
    { label: "Q.ta", key: "qta", sort: true, sortType: "number", width: 150 },
    {
        label: "Fatturato",
        key: "revenue",
        sort: true,
        sortType: "number",
        type: "eur",
        width: 230,
        sx: { alignItems: "center" },
    },
    {
        label: "Utile",
        key: "profit",
        sort: true,
        sortType: "number",
        type: "eur",
        width: 230,
        sx: { alignItems: "center" },
    },
    { label: "Margine %", key: "marginPct", sort: true, sortType: "number", width: 150 },
] as const;
const CLIENT_AGENT_CODES_COLUMN = {
    label: "Codici agente",
    key: "agentCodesDisplay",
    sort: false,
    sortType: "string",
    width: 220,
    onHover: true,
    sxText: {
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
        height: 'auto !important',
        textOverflow: "ellipsis",
        WebkitLineClamp: "2"
    },
} as const;

function buildRevenueYearColumn(key: RevenueYearKey) {
    return {
        label: String(key).slice("revenue_".length),
        key,
        sort: false,
        sortType: "number",
        type: "eur",
        width: 230,
        sx: { alignItems: "center" },
    };
}

function buildBreakdownColumns(
    yearKeys: RevenueYearKey[],
    dimension: Dimension,
    canViewMargins: boolean
) {
    const visibleFixedColumns = canViewMargins
        ? [...FIXED_BREAKDOWN_COLUMNS]
        : FIXED_BREAKDOWN_COLUMNS.filter(
            (column) => column.key !== "profit" && column.key !== "marginPct"
        );
    const fixedColumns =
        dimension === "CLIENT"
            ? [
                visibleFixedColumns[0],
                visibleFixedColumns[1],
                CLIENT_AGENT_CODES_COLUMN,
                ...visibleFixedColumns.slice(2),
            ]
            : visibleFixedColumns;
    const revenueIndex = fixedColumns.findIndex((column) => column.key === "revenue");
    if (revenueIndex < 0 || yearKeys.length === 0) return fixedColumns;

    const dynamicColumns = yearKeys.map(buildRevenueYearColumn);

    return [
        ...fixedColumns.slice(0, revenueIndex + 1),
        ...dynamicColumns,
        ...fixedColumns.slice(revenueIndex + 1),
    ];
}

function normalizeAgentCodes(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];

    return Array.from(
        new Set(
            raw
                .map((entry) => String(entry ?? "").trim())
                .filter(Boolean)
        )
    );
}

function normalizeBreakdownItems(
    rawItems: any[],
    splitByAgent: boolean,
    canViewMargins: boolean
): any[] {
    return (Array.isArray(rawItems) ? rawItems : []).map((raw) => {
        const code = String(raw.code ?? raw.CODE ?? "").trim();
        const backendLabelRaw = raw.label ?? raw.LABEL ?? "";
        const backendLabel = String(backendLabelRaw ?? "").trim();
        const label = backendLabel && backendLabel !== code ? backendLabel : "";
        const yearValues = normalizeBreakdownRevenueYearValues(raw as Record<string, unknown>);
        const agentCodes = normalizeAgentCodes(raw.agentCodes ?? raw.AGENTCODES);
        const normalizedAgentCode = String(raw.agentCode ?? raw.AGENTCODE ?? "").trim();
        const agentCode = normalizedAgentCode || agentCodes[0] || null;
        const agentCodesDisplay = splitByAgent
            ? agentCode ?? ""
            : agentCodes.join(", ");

        return {
            ...yearValues,
            code,
            label,
            agentCode,
            agentCodes,
            agentCodesDisplay,
            qta: Number(raw.qta ?? raw.QTA ?? 0),
            revenue: Number(raw.revenue ?? raw.REVENUE ?? 0),
            ...(canViewMargins
                ? {
                    profit: Number(raw.profit ?? raw.PROFIT ?? 0),
                    marginPct: Number(raw.marginPct ?? raw.MARGINPCT ?? 0),
                }
                : {}),
        };
    });
}

export default function TablePanel({
    breakdown,
    loading,
    canViewMargins,
    userState,
    dimension,
    sysInfo,
    from,
    to,
    compareMode,
    compareFrom,
    compareTo,
    businessFilters,
    isAgentOnly,
    assignedCustomersOnly,
    splitByAgent,
    breakdownSort,
    sortState,
    onSortChange,
    onForbidden,
}: TablePanelProps) {
    const [tableData, setTableData] = useState<any[]>([]);
    const [columns, setColumns] = useState<any[]>(() =>
        buildBreakdownColumns([], dimension, canViewMargins)
    );

    const [totalRows, setTotalRows] = useState<number | null>(null);
    const [page, setPage] = useState<number>(1);
    const [hasMore, setHasMore] = useState<boolean>(true);

    const nextPageRef = useRef<number>(2);
    const revenueYearKeys = useMemo(
        () => extractBreakdownRevenueYearKeys(breakdown),
        [breakdown]
    );

    useEffect(() => {
        setColumns(buildBreakdownColumns(revenueYearKeys, dimension, canViewMargins));
    }, [canViewMargins, dimension, revenueYearKeys]);

    useEffect(() => {
        if (!breakdown) {
            setTableData([]);
            setColumns(buildBreakdownColumns([], dimension, canViewMargins));
            setTotalRows(0);
            setPage(1);
            setHasMore(false);
            nextPageRef.current = 2;
            return;
        }

        const normalized = normalizeBreakdownItems(
            breakdown.items,
            splitByAgent,
            canViewMargins
        );
        const currentPage = breakdown.page ?? 1;
        const currentPageSize = breakdown.pageSize ?? BREAKDOWN_PAGE_SIZE;
        const totalServer = typeof breakdown.total === "number" ? breakdown.total : null;
        const loadedRows = normalized.length + (currentPage - 1) * currentPageSize;
        const isLastPage =
            totalServer != null
                ? loadedRows >= totalServer
                : normalized.length < currentPageSize;

        setTableData(normalized);
        setPage(currentPage);
        setTotalRows(totalServer ?? (isLastPage ? loadedRows : null));
        setHasMore(!isLastPage);
        nextPageRef.current = currentPage + 1;
    }, [breakdown, canViewMargins, dimension, splitByAgent]);

    const loadMoreBreakdownPage = async (): Promise<boolean> => {
        if (!hasMore) return false;

        const nextPage = nextPageRef.current;
        if (!nextPage || nextPage <= page || !userState?.token) return false;

        const ac = new AbortController();

        try {
            const res = await FatturatiBreakdownDataAPI({
                userContext: userState,
                abortController: ac,
                params: {
                    from,
                    to,
                    sysInfo,
                    dimension,
                    compareMode,
                    compareFrom,
                    compareTo,
                    page: nextPage,
                    pageSize: BREAKDOWN_PAGE_SIZE,
                    sort: breakdownSort,
                    assignedCustomersOnly,
                    splitByAgent: dimension === "CLIENT" ? splitByAgent : undefined,
                    filters: businessFilters,
                },
                setStatus: () => undefined,
            });

            if (!res) {
                setHasMore(false);
                return false;
            }

            const normalized = normalizeBreakdownItems(
                res.items,
                splitByAgent,
                canViewMargins
            );
            if (!normalized.length) {
                setHasMore(false);
                return false;
            }

            const totalServer = typeof res.total === "number" ? res.total : null;

            setTableData((prev) => {
                const merged = [...prev, ...normalized];
                const isLastPage =
                    totalServer != null
                        ? merged.length >= totalServer
                        : normalized.length < (res.pageSize ?? BREAKDOWN_PAGE_SIZE);

                setHasMore(!isLastPage);
                setPage(res.page ?? nextPage);
                setTotalRows((prevTotal) => {
                    if (totalServer != null) return totalServer;
                    if (isLastPage) return merged.length;
                    return prevTotal;
                });

                return merged;
            });

            nextPageRef.current = (res.page ?? nextPage) + 1;
            return true;
        } catch (errorState: any) {
            const serialized = notifyFatturatiApiError(
                errorState,
                "Sembra che ci sia stato un problema nel recupero del breakdown.",
                {
                    forbiddenMessage:
                        isAgentOnly && hasCustomerOwnershipFilter(businessFilters)
                            ? FATTURATI_FORBIDDEN_MESSAGE
                            : undefined,
                }
            );

            if (serialized.isForbidden) {
                setHasMore(false);
                onForbidden?.();
            }

            return false;
        }
    };

    if (!breakdown) return null;

    return (
        <span data-tour="fatturati-table" className="pb-6">
            <TableVirtualized
                data={tableData}
                setData={setTableData}
                columns={columns}
                setColumns={setColumns}
                cookie={
                    canViewMargins
                        ? "fatturati-breakdown-columns"
                        : "fatturati-breakdown-columns-masked"
                }
                results={totalRows ?? undefined}
                tableType="bottom-line"
                loadStatus={loading}
                footer
                whereToFindData={false}
                className="h-full text-center"
                infiniteScroll={{
                    func: loadMoreBreakdownPage,
                }}
                headerSettings={{
                    onSortChange,
                    sortState,
                }}
            />
        </span>
    );
}
