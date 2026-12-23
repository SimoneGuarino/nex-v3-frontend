import React from "react";
import { useUserContext } from "context/UserContext";
import { isPaymentsSessionCurrent } from "layouts/stocks/payments/api/session";
import { CUSTOMER_PAYMENTS_PAGE_SIZE, readCustomerPayments, customerPaymentsFailure, customerPaymentsFailureText, customerPaymentsScope, type CustomerPaymentsFailure } from "../helpers/paymentsDetailAccess";
import { TableVirtualized } from "components/Virtualized/table";
import type { PaymentsSortDirection, PaymentsSortField } from "layouts/stocks/payments/types";
import type { PanelMode, PaymentsDetailsPayload } from "../types";
import { cn, formatCurrencyIt, formatNumberIt, toDisplayText } from "../helpers/panelUtils";
import {
    SectionActionButton,
    SectionContainer,
    SectionHeader,
} from "../components/sectionUi";
import { FaPlus } from "react-icons/fa";

function makeDetailsColumns() {
    return [
        {
            key: "DAMOV",
            label: "Data",
            sort: true,
            sortType: "date",
            type: "default",
            width: 140,
            sx: { alignItems: "center" },
        },
        {
            key: "NUMOV",
            label: "Movimento",
            sort: true,
            sortType: "Number",
            type: "default",
            width: 130,
            sx: { alignItems: "center" },
        },
        {
            key: "CAUSA",
            label: "Causale",
            sort: true,
            sortType: "String",
            type: "default",
            width: 120,
            sx: { alignItems: "center" },
        },
        {
            key: "DERIG",
            label: "Descrizione",
            sort: true,
            sortType: "String",
            type: "default",
            width: 320,
            sx: { alignItems: "center" },
            onHover: true,
            sxText: {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                height: 'auto !important',
                textOverflow: "ellipsis",
                WebkitLineClamp: "1"
            }
        },
        {
            key: "CDAGE",
            label: "Agente",
            sort: true,
            sortType: "String",
            type: "default",
            width: 120,
            sx: { alignItems: "center" },
        },
        {
            key: "IMPMO",
            label: "Imponibile",
            sort: true,
            sortType: "Number",
            type: "eur",
            width: 170,
            sx: { alignItems: "center" },
        },
    ];
}

const TableCell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <td className={cn("px-3 py-2 text-[12px] nex-op-secondary", className)}>
        {children}
    </td>
);

const TableHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <th className={cn("px-3 py-2 text-left text-[11px] font-semibold nex-op-secondary nex-op-panel-subtle", className)}>
        {children}
    </th>
);

const PAGE_SIZE = CUSTOMER_PAYMENTS_PAGE_SIZE;

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

function normalizePaymentsSort(sort: HeaderSortPayload): {
    sortField?: PaymentsSortField;
    sortDirection?: PaymentsSortDirection;
} {
    const token = String(sort.columnKey || "").trim().toLowerCase();
    let field: PaymentsSortField | undefined;

    switch (token) {
        case "damov":
        case "damov_ref":
        case "data":
        case "data_movimento":
            field = "DAMOV";
            break;
        case "numov":
        case "movimento":
        case "numero_movimento":
            field = "NUMOV";
            break;
        case "causa":
        case "causale":
            field = "CAUSA";
            break;
        case "derig":
        case "descrizione":
            field = "DERIG";
            break;
        case "cdage":
        case "agente":
            field = "CDAGE";
            break;
        case "impmo":
        case "imponibile":
        case "importo":
            field = "IMPMO";
            break;
        default:
            field = undefined;
            break;
    }

    if (!field) return {};

    if (sort.sortDirection === 1) {
        return { sortField: field, sortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { sortField: field, sortDirection: "desc" };
    }

    return {};
}

const headerSortFromDetails = (details?: PaymentsDetailsPayload | null): HeaderSortPayload => ({
    columnKey: details?.sort?.sortField ?? "",
    sortDirection: details?.sort?.sortDirection === "asc" ? 1 : details?.sort?.sortDirection === "desc" ? 2 : 0,
});

export type PaymentsFooterStats = {
    scopeKey?: string;
    total: number | null;
    shown: number | null;
    imponibile: number | null;
};

type PaymentsProps = {
    mode: PanelMode;
    customerCode: string | number;
    details?: PaymentsDetailsPayload | null;
    onOpenDetails?: () => void;
    reloadToken?: number;
    onLoadingChange?: (loading: boolean) => void;
    onStatsChange?: (stats: PaymentsFooterStats) => void;
    onDataChange?: (payload: PaymentsDetailsPayload) => void;
};

export const Payments: React.FC<PaymentsProps> = (props) => {
    const [user] = useUserContext();
    const scopeKey = customerPaymentsScope(user, props.customerCode);
    if (props.details && !props.details.scopeKey) return <ScopedPayments key="tour-mock" {...props} />;
    if (!scopeKey || !props.details || props.details.scopeKey !== scopeKey) return null;
    return <ScopedPayments key={scopeKey} {...props} />;
};

const ScopedPayments: React.FC<PaymentsProps> = ({
    mode,
    customerCode,
    details,
    onOpenDetails,
    reloadToken,
    onLoadingChange,
    onStatsChange,
    onDataChange,
}) => {
        const isSummary = mode === "summary";
        const [userContext] = useUserContext();
        const scopeKey = customerPaymentsScope(userContext, customerCode) ?? undefined;
        const base = import.meta.env.VITE_API_STOCKS;

        const [loading, setLoading] = React.useState(false);
        const [tableLoading, setTableLoading] = React.useState(false);
        const [failure, setFailure] = React.useState<CustomerPaymentsFailure | undefined>(details?.failure);
        const pending = React.useRef<AbortController | null>(null);
        const requestSeqRef = React.useRef(0);
        const cursorRef = React.useRef(details?.nextOfs ?? 0);

        const [items, setItems] = React.useState(() => details?.items ?? []);
        const [total, setTotal] = React.useState(() => details?.total ?? 0);
        const [ofs, setOfs] = React.useState(() => details?.nextOfs ?? 0);
        const [tableColumns, setTableColumns] = React.useState<any[]>(() => makeDetailsColumns());
        const [serverSort, setServerSort] = React.useState<HeaderSortPayload>(() => headerSortFromDetails(details));

        React.useEffect(() => {
            pending.current?.abort();
            pending.current = null;
            ++requestSeqRef.current;
            setItems(details?.items ?? []);
            setTotal(details?.total ?? 0);
            cursorRef.current = details?.nextOfs ?? 0;
            setOfs(cursorRef.current);
            setFailure(details?.failure);
            setServerSort(headerSortFromDetails(details));
            setLoading(false);
            setTableLoading(false);
            return () => {
                ++requestSeqRef.current;
                pending.current?.abort();
                pending.current = null;
            };
        }, [details, userContext, customerCode]);

        const loadPage = React.useCallback(async (nextOfs: number, sort?: HeaderSortPayload): Promise<boolean> => {
            // Tour payloads are intentionally offline. Only scoped live datasets can reload.
            if (isSummary || !scopeKey || !details?.scopeKey || !isPaymentsSessionCurrent(userContext)) return false;
            const isReset = nextOfs === 0;
            if (!isReset && (pending.current || failure || nextOfs !== cursorRef.current || nextOfs >= total)) return false;
            if (isReset) pending.current?.abort();
            const controller = new AbortController();
            pending.current = controller;
            const requestSeq = ++requestSeqRef.current;
            const isCurrent = () => requestSeq === requestSeqRef.current && pending.current === controller &&
                !controller.signal.aborted && isPaymentsSessionCurrent(userContext);
            setLoading(true);
            if (isReset) {
                setTableLoading(true);
                setItems([]);
                setTotal(0);
                cursorRef.current = 0;
                setOfs(0);
            }
            setFailure(undefined);
            const normalizedSort = normalizePaymentsSort(sort ?? serverSort);
            try {
                const page = await readCustomerPayments(userContext, base, customerCode, controller, nextOfs,
                    normalizedSort);
                if (!isCurrent()) return false;
                setTotal(page.total);
                setItems(prev => isReset ? page.items : [...prev, ...page.items]);
                cursorRef.current = page.nextOfs;
                setOfs(page.nextOfs);
                if (isReset) onDataChange?.(page);
                return page.items.length > 0;
            } catch (error: any) {
                if (!isCurrent() || error?.name === "AbortError") return false;
                const nextFailure = customerPaymentsFailure(error);
                setFailure(nextFailure);
                onDataChange?.({ scopeKey, failure: nextFailure, sort: normalizedSort, total: 0, items: [], nextOfs: 0 });
                // No prior rows/totals remain visible after a failed or revoked read.
                setItems([]);
                setTotal(0);
                cursorRef.current = 0;
                setOfs(0);
                return false;
            } finally {
                if (pending.current === controller && requestSeq === requestSeqRef.current) {
                    pending.current = null;
                    setLoading(false);
                    setTableLoading(false);
                }
            }
        }, [base, customerCode, details?.scopeKey, failure, isSummary, scopeKey, serverSort, total, userContext, onDataChange]);

        const imponibileTotale = React.useMemo(
            () => items.reduce((sum, row) => sum + (Number(row?.IMPMO ?? 0) || 0), 0),
            [items]
        );

        React.useEffect(() => {
            onLoadingChange?.(loading);
        }, [loading, onLoadingChange]);

        React.useEffect(() => {
            onStatsChange?.({
                scopeKey,
                total: failure || tableLoading ? null : total,
                shown: failure || tableLoading ? null : items.length,
                imponibile: failure || tableLoading ? null : imponibileTotale,
            });
        }, [scopeKey, failure, tableLoading, total, items.length, imponibileTotale, onStatsChange]);

        const prevReloadTokenRef = React.useRef<number | undefined>(reloadToken);
        React.useEffect(() => {
            if (mode !== "details") return;
            if (reloadToken === undefined) return;
            if (prevReloadTokenRef.current === reloadToken) return;
            prevReloadTokenRef.current = reloadToken;
            void loadPage(0);
        }, [mode, reloadToken, loadPage]);

        const handleServerSortChange = React.useCallback(
            ({ columnKey, sortDirection }: HeaderSortPayload) => {
                if (serverSort.columnKey === columnKey && serverSort.sortDirection === sortDirection) return;
                setServerSort({ columnKey, sortDirection });
                void loadPage(0, { columnKey, sortDirection });
            },
            [loadPage, serverSort]
        );

        if (isSummary) {
            // The preview reads the parent payload directly; never paint prior rows after a failed reload.
            const previewFailure = details?.failure;
            const previewItems = details?.items ?? [];
            const previewTotal = details?.total ?? 0;
            return (
                <SectionContainer dataTour="scheda-cliente-pagamenti">
                    <SectionHeader
                        title="Pagamenti"
                        description={previewFailure ? "Dati pagamenti non disponibili" : `${formatNumberIt(previewTotal)} pagamenti totali`}
                        rightContent={
                            details ? (
                                <SectionActionButton
                                    rightIcon={FaPlus({})}
                                    onClick={onOpenDetails}>
                                    Dettagli
                                </SectionActionButton>
                            ) : null
                        }
                    />

                    {previewFailure ? (
                        <p className="p-4 text-[12px] nex-op-danger">{customerPaymentsFailureText(previewFailure)}</p>
                    ) : previewItems.length > 0 ? (
                        <div className="p-4">
                            <div className="overflow-x-auto">
                                <table className="w-full text-[12px]">
                                    <thead>
                                        <tr className="border-b nex-op-border">
                                            <TableHeader>Data</TableHeader>
                                            <TableHeader>Movimento</TableHeader>
                                            <TableHeader>Causale</TableHeader>
                                            <TableHeader className="text-right">Imponibile</TableHeader>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {previewItems.slice(0, 5).map((row, idx) => (
                                            <tr
                                                key={`${toDisplayText(row.NUMOV)}-${toDisplayText(row.DAMOV)}-${idx}`}
                                                className="border-b nex-op-border nex-op-hover transition"
                                            >
                                                <TableCell>{toDisplayText(row.DAMOV)}</TableCell>
                                                <TableCell>{toDisplayText(row.NUMOV)}</TableCell>
                                                <TableCell>{toDisplayText(row.CAUSA)}</TableCell>
                                                <TableCell className="text-right font-medium">
                                                    {formatCurrencyIt(row.IMPMO)}
                                                </TableCell>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="p-6 text-center">
                            <p className="text-[12px] nex-op-muted">
                                Nessun pagamento disponibile
                            </p>
                        </div>
                    )}
                </SectionContainer>
            );
        }

        return (
            <div className="h-full min-h-0 flex flex-col">
                {failure && (
                    <div className="shrink-0 m-4 rounded-2xl border nex-op-panel-danger-border nex-op-panel-danger-bg px-4 py-3">
                        <p className="text-[12px] font-semibold nex-op-danger">{customerPaymentsFailureText(failure)}</p>
                    </div>
                )}

                {loading && items.length === 0 && (
                    <div className="shrink-0 m-4 rounded-2xl border nex-op-border nex-op-panel-translucent p-4">
                        <div className="h-3 w-40 rounded nex-op-skeleton animate-pulse" />
                        <div className="mt-4 space-y-2">
                            <div className="h-2 w-full rounded nex-op-skeleton animate-pulse" />
                            <div className="h-2 w-5/6 rounded nex-op-skeleton animate-pulse" />
                        </div>
                    </div>
                )}

                {items.length > 0 && (
                    <div className="min-h-0 flex-1">
                        <TableVirtualized
                            data={items}
                            setData={setItems}
                            columns={tableColumns}
                            setColumns={setTableColumns}
                            results={total}
                            loadStatus={tableLoading}
                            footer={false}
                            whereToFindData={false}
                            minColWidth={110}
                            height="100%"
                            className="h-full border-0 rounded-none"
                            infiniteScroll={{
                                func: () => loadPage(ofs),
                                loadStatus: loading && !tableLoading,
                                numberToFetch: PAGE_SIZE,
                            }}
                            headerSettings={{
                                onSortChange: handleServerSortChange,
                                sortState: serverSort,
                            }}
                        />
                    </div>
                )}

                {!loading && items.length === 0 && !failure && (
                    <div className="h-full flex items-center justify-center rounded-lg border nex-op-border text-center nex-op-panel-subtle">
                        <p className="text-[12px] nex-op-muted">
                            Nessun pagamento disponibile per questo cliente
                        </p>
                    </div>
                )}
            </div>
        );
    };

