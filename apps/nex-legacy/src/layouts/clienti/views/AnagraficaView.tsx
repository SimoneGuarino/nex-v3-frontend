import React from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { getData as getAnagraficaData } from "../fetchData/anagrafica/getData";
import type { ViewComponentProps, SearchParams } from "../types/view";
import { useCustomerOptionsMenu } from "../components/useCustomerOptionsMenu";
import { CustomerProfileCompletionCell } from "../components/CustomerProfileCompletionCell";
import { ExternalProfileBulkAssignmentDialog } from "../components/ExternalProfileBulkAssignmentDialog";
import { FDButton } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FiUserPlus, FiX } from "react-icons/fi";
import { normalizeCustomerAccessContext } from "components/UI/panels/customersPanel/customerProfile/access";
import type { CustomerProfileSummary } from "components/UI/panels/customersPanel/customerProfile/types";
import {
    externalAssignmentSelectionFromRow,
    updateLoadedExternalAssignmentSelection,
} from "components/UI/panels/customersPanel/customerProfile/externalAssignmentBulk";

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

type AnagraficaSortField = "ragioneSociale" | "partitaIva" | "codiceCliente" | "dataUltimoContatto" | "descrUltimoContatto";
type AnagraficaSortDirection = "asc" | "desc";

const SORT_FIELD_BY_COLUMN_KEY: Record<string, AnagraficaSortField> = {
    CODICE_CLIENTE: "codiceCliente",
    RAGIONE_SOCIALE: "ragioneSociale",
    PARTITA_IVA: "partitaIva",
    DATA_ULTIMO_CONTATTO: "dataUltimoContatto",
    DESCR_ULTIMO_CONTATTO: "descrUltimoContatto"
};

function normalizeAnagraficaSort(sort: HeaderSortPayload): {
    sortField?: AnagraficaSortField;
    sortDirection?: AnagraficaSortDirection;
} {
    const field = SORT_FIELD_BY_COLUMN_KEY[String(sort.columnKey || "").trim()];
    if (!field) return {};

    if (sort.sortDirection === 1) {
        return { sortField: field, sortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { sortField: field, sortDirection: "desc" };
    }

    return {};
}

export const AnagraficaView: React.FC<ViewComponentProps> = ({
    userContext,
    params,
    onNavigateToCustomerView,
    loadStatus,
    ChangeLoadStatus,
    canManageExternalAssignments = false,
    externalAssignmentModeActive = false,
    onExternalAssignmentModeChange,
    onAnagraficaExportSortChange,
}) => {
    const [rows, setRows] = React.useState<any[]>([]);
    const [total, setTotal] = React.useState<number>(0);
    const [loading, setLoading] = React.useState(false);
    const [serverSort, setServerSort] = React.useState<HeaderSortPayload>({
        columnKey: "",
        sortDirection: 0,
    });
    React.useEffect(() => {
        onAnagraficaExportSortChange?.(normalizeAnagraficaSort(serverSort));
        return () => onAnagraficaExportSortChange?.({});
    }, [serverSort, onAnagraficaExportSortChange]);
    const assignmentModeActive = Boolean(
        canManageExternalAssignments && externalAssignmentModeActive
    );
    const [selectedRowsByCode, setSelectedRowsByCode] = React.useState<Map<string, any>>(() => new Map());
    const [bulkAssignmentOpen, setBulkAssignmentOpen] = React.useState(false);
    const [bulkAssignmentRefreshRequired, setBulkAssignmentRefreshRequired] = React.useState(false);

    const offsetRef = React.useRef(0);
    const abortController = React.useRef<AbortController | null>(null);

    React.useEffect(() => {
        return () => {
            abortController.current?.abort();
            abortController.current = null;
        };
    }, []);

    /**
     * Aggiornamento write-through della summary Profilazione NEX.
     *
     * Il CustomersPanel riceve dal Registry la summary aggiornata subito dopo
     * una mutation. Invece di rifare la query Anagrafica (50 righe + batch
     * summary) aggiorniamo esclusivamente il record coinvolto nella griglia.
     * In questo modo la percentuale cambia immediatamente senza F5 e senza
     * perdere posizione di scroll, filtri o stato della tabella virtualizzata.
     */
    const handleCustomerProfileSummaryChange = React.useCallback((
        customerCode: string,
        summary: CustomerProfileSummary
    ) => {
        const normalizedCode = String(customerCode ?? "").trim();
        if (!normalizedCode || !summary) return;

        setRows((currentRows) => {
            let changed = false;
            const nextRows = currentRows.map((row) => {
                const rowCode = String(row?.CODICE_CLIENTE ?? "").trim();
                if (rowCode !== normalizedCode) return row;

                changed = true;
                return {
                    ...row,
                    profilingSummary: summary,
                };
            });

            return changed ? nextRows : currentRows;
        });
    }, []);

    const { renderOptionsTrigger, optionsOverlays } = useCustomerOptionsMenu({
        currentView: "anagrafica",
        userContext,
        companySelected: params.common.companySelected,
        agentCodes: params.common.agentCodes ?? [],
        onCustomerProfileSummaryChange: handleCustomerProfileSummaryChange,
        onNavigateToCustomerView,
    });

    const selectedRows = React.useMemo(
        () => Array.from(selectedRowsByCode.values()),
        [selectedRowsByCode]
    );

    const selectableLoadedRows = React.useMemo(
        () => rows
            .map((row) => externalAssignmentSelectionFromRow(row))
            .filter((row): row is Record<string, any> => Boolean(row)),
        [rows]
    );

    const selectedLoadedCount = React.useMemo(
        () => selectableLoadedRows.reduce(
            (count, row) => count + (selectedRowsByCode.has(String(row.customerCode)) ? 1 : 0),
            0
        ),
        [selectableLoadedRows, selectedRowsByCode]
    );

    const allLoadedSelected = selectableLoadedRows.length > 0
        && selectedLoadedCount === selectableLoadedRows.length;
    const someLoadedSelected = selectedLoadedCount > 0 && !allLoadedSelected;

    const toggleLoadedSelection = React.useCallback(() => {
        setSelectedRowsByCode((prev) => updateLoadedExternalAssignmentSelection(
            prev,
            selectableLoadedRows,
            !allLoadedSelected
        ));
    }, [allLoadedSelected, selectableLoadedRows]);

    const exitAssignmentMode = React.useCallback(() => {
        setSelectedRowsByCode(new Map());
        setBulkAssignmentRefreshRequired(false);
        setBulkAssignmentOpen(false);
        onExternalAssignmentModeChange?.(false);
    }, [onExternalAssignmentModeChange]);

    React.useEffect(() => {
        if (assignmentModeActive) return;
        setSelectedRowsByCode((prev) => (prev.size > 0 ? new Map() : prev));
        setBulkAssignmentRefreshRequired(false);
        setBulkAssignmentOpen(false);
    }, [assignmentModeActive]);

    const columns = React.useMemo(
        () => [
            ...(canManageExternalAssignments && assignmentModeActive ? [{
                key: "externalAssignmentSelection",
                label: "Seleziona",
                type: "custom",
                width: 100,
                headerRender: () => (
                    <input
                        type="checkbox"
                        aria-label={allLoadedSelected ? "Deseleziona tutti i clienti caricati" : "Seleziona tutti i clienti caricati"}
                        title={allLoadedSelected ? "Deseleziona clienti caricati" : "Seleziona clienti caricati"}
                        disabled={selectableLoadedRows.length === 0}
                        checked={allLoadedSelected}
                        ref={(node) => {
                            if (node) node.indeterminate = someLoadedSelected;
                        }}
                        className="h-4 w-4 cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-30"
                        onChange={toggleLoadedSelection}
                        onClick={(event) => event.stopPropagation()}
                    />
                ),
                render: ({ row }: { row: any }) => {
                    const codice = String(row?.CODICE_CLIENTE ?? "").trim();
                    const selectable = Boolean(codice);
                    const checked = selectedRowsByCode.has(codice);
                    return (
                        <div className="w-full h-full flex items-center justify-center">
                            <input
                                type="checkbox"
                                aria-label={selectable ? `Seleziona cliente ${codice}` : `Cliente ${codice} non assegnabile`}
                                disabled={!selectable}
                                checked={checked}
                                className="h-4 w-4 cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-30"
                                onChange={(event) => {
                                    event.stopPropagation();
                                    setSelectedRowsByCode((prev) => {
                                        const next = new Map(prev);
                                        if (event.target.checked) {
                                            const snapshot = externalAssignmentSelectionFromRow(row);
                                            if (snapshot) next.set(codice, snapshot);
                                        } else {
                                            next.delete(codice);
                                        }
                                        return next;
                                    });
                                }}
                                onClick={(event) => event.stopPropagation()}
                            />
                        </div>
                    );
                },
            }] : []),
            {
                key: "opzioni",
                label: "Opzioni",
                type: "custom",
                width: 180,
                render: ({ row, index }: { row: any; index: number }) => {
                    const codice = String(row?.CODICE_CLIENTE ?? "").trim() || "";
                    const denominazione = String(row?.RAGIONE_SOCIALE ?? "").trim() || "";

                    return renderOptionsTrigger({
                        codice,
                        denominazione,
                        rowKey: `${codice}:${index}`,
                        accessContext: normalizeCustomerAccessContext(row?.accessContext),
                        rowSnapshot: row,
                    });
                },
            },
            {
                key: "CODICE_CLIENTE",
                label: "Cod. cliente",
                sort: true,
                sortType: "number",
                type: "string",
                width: 150,
                sx: { alignItems: "center" },
            },
            {
                key: "RAGIONE_SOCIALE",
                label: "Rag. sociale",
                sort: true,
                sortType: "string",
                type: "string",
                width: 250,
                sx: { alignItems: "center" },
            },
            {
                key: "PARTITA_IVA",
                label: "Partita IVA",
                sort: true,
                sortType: "number",
                type: "string",
                width: 160,
                sx: { alignItems: "center" },
            },
            {
                key: "CODICE_FISCALE",
                label: "Codice fiscale",
                sort: false,
                width: 160,
                sx: { alignItems: "center" },
            },
            {
                key: "NOME_COGNOME_AGENTE",
                label: "Agente",
                type: "custom",
                sort: false,
                width: 245,
                sx: { alignItems: "center" },
                render: ({ row }: { row: any }) => {
                    const codice = String(row?.CODICE_AGENTE ?? "").trim();
                    const nominativo = String(row?.NOME_COGNOME_AGENTE ?? "").trim();
                    return (
                        <span className="text-sm font-light" title={[codice, nominativo].filter(Boolean).join(" - ")}>
                            {[codice, nominativo].filter(Boolean).join(" - ") || "—"}
                        </span>
                    );
                },
            },
            {
                key: "STATO_AMMINISTRATIVO",
                label: "Stato amm.",
                sort: false,
                width: 180,
                sx: { alignItems: "center" },
            },
            {
                key: "STATO_COMMERCIALE",
                label: "Stato comm.",
                sort: false,
                width: 180,
                sx: { alignItems: "center" },
            },
            {
                key: "PROFILING_SUMMARY",
                label: "Profilazione %",
                sort: false,
                type: "custom",
                width: 180,
                sx: { alignItems: "center" },
                render: ({ row }: { row: any }) => (
                    <CustomerProfileCompletionCell summary={row?.profilingSummary} />
                ),
            },
            {
                key: "DATA_ULTIMO_CONTATTO",
                label: "Data ultimo contatto",
                type: "date",
                dateType: "YYYYMMDD",
                sort: true,
                sortType: "string",
                width: 180,
                sx: { alignItems: "center" },
            },
            {
                key: "DESCR_ULTIMO_CONTATTO",
                label: "Descr. ultimo contatto",
                sort: true,
                sortType: "string",
                width: 260,
                sx: { alignItems: "center" },
            },
        ],
        [
            renderOptionsTrigger,
            canManageExternalAssignments,
            assignmentModeActive,
            selectedRowsByCode,
            allLoadedSelected,
            someLoadedSelected,
            selectableLoadedRows.length,
            toggleLoadedSelection,
        ]
    );

    const makeBody = React.useCallback(
        (p: SearchParams<any>) => {
            const c = p.common;
            const body: any = {
                cmp: c.companySelected,
                piva: c.piva,
                ragsoc: c.ragSoc,
                statoCliente: c.statoCliente,
                statoCommerciale: c.statoCommerciale,
                microSettore: c.microSettore,
                macroSettore: c.macroSettore,
                canaleVendita: c.canaleVendita,
                areaGeografica: c.areaGeografica,
                categoriaSconto: c.categoriaSconto,
                brand: c.brand,
                partnership: c.partnership,
                linee: c.linee,
                gruppi: c.gruppi,
                province: c.province,
                microSettoreAgg: c.microSettoreAgg,
                clientelaRif: c.clientelaRif,
            };

            if (c.agentCodes?.length) body.agentCodes = c.agentCodes;

            if (c.clientFilterCodes?.length) {
                body.cst = 1;
                body.ccli = c.clientFilterCodes.map((customer) => ({
                    codice: customer.codiceCliente,
                }));
            }

            const normalizedSort = normalizeAnagraficaSort(serverSort);
            if (normalizedSort.sortField && normalizedSort.sortDirection) {
                body.sortField = normalizedSort.sortField;
                body.sortDirection = normalizedSort.sortDirection;
            }

            return body;
        },
        [serverSort]
    );

    const handleServerSortChange = React.useCallback(
        ({ columnKey, sortDirection }: HeaderSortPayload) => {
            setServerSort((prev) => {
                if (prev.columnKey === columnKey && prev.sortDirection === sortDirection) {
                    return prev;
                }
                return { columnKey, sortDirection };
            });
        },
        []
    );

    const fetchFirstPage = React.useCallback(async () => {
        if (!userContext?.token) return;

        setLoading(true);
        offsetRef.current = 0;
        setRows([]);
        setSelectedRowsByCode(new Map());

        await getAnagraficaData({
            userContext,
            abortController,
            body: makeBody(params),
            offset: offsetRef,
            setData: setRows,
            setErr: () => { },
            ChangeLoadStatus,
            setTotal,
        });

        setLoading(false);
    }, [userContext?.token, params, makeBody, ChangeLoadStatus]);

    React.useEffect(() => {
        fetchFirstPage().catch(() => { });
    }, [fetchFirstPage]);

    const infiniteScroll = React.useCallback(() => {
        if (!userContext?.token) return Promise.resolve(false);
        if (loading || (total && rows.length >= total)) return Promise.resolve(false);

        ChangeLoadStatus({ from: "infiniteScroll", bool: true });

        return getAnagraficaData({
            userContext,
            abortController,
            body: makeBody(params),
            offset: offsetRef,
            setData: setRows,
            setErr: () => { },
            ChangeLoadStatus,
            setTotal,
        }) as unknown as Promise<any>;
    }, [userContext?.token, params, makeBody, rows.length, total, loading]);

    const closeBulkAssignment = React.useCallback(() => {
        setBulkAssignmentOpen(false);
        if (!bulkAssignmentRefreshRequired) return;
        setBulkAssignmentRefreshRequired(false);
        void fetchFirstPage();
    }, [bulkAssignmentRefreshRequired, fetchFirstPage]);

    return (
        <>
            {canManageExternalAssignments && assignmentModeActive && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2 dark:border-sky-900/50 dark:bg-sky-950/20">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <FDIconButton
                            size="small"
                            variant="outline"
                            rounded="md"
                            icon={<FiX size={16} />}
                            ariaLabel="Esci dalla modalità assegnazione profilazione esterna"
                            dataTooltipId="customers-tooltip"
                            dataTooltipContent="Esci dalla modalità assegnazione"
                            className="h-7 w-7 shrink-0 border-sky-200 hover:bg-sky-100 dark:border-sky-800 dark:hover:bg-sky-950/50"
                            onClick={exitAssignmentMode}
                        />
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="text-xs font-semibold text-sky-900 dark:text-sky-100">
                                    Modalità assegnazione profilazione esterna
                                </div>
                                <span className="rounded-full border border-sky-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
                                    Attiva
                                </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-sky-700 dark:text-sky-300">
                                {selectedRows.length} selezionati · {selectableLoadedRows.length} clienti caricati
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {selectedRows.length > 0 && (
                            <FDButton
                                size="small"
                                variant="outline"
                                color="neutral"
                                icon={<FiX />}
                                onClick={() => setSelectedRowsByCode(new Map())}
                            >
                                Deseleziona tutto
                            </FDButton>
                        )}
                        <FDButton
                            size="small"
                            variant="solid"
                            color="primary"
                            icon={<FiUserPlus />}
                            disabled={selectedRows.length === 0}
                            onClick={() => {
                                setBulkAssignmentRefreshRequired(false);
                                setBulkAssignmentOpen(true);
                            }}
                        >
                            Assegna profilazione esterna
                        </FDButton>
                    </div>
                </div>
            )}

            <TableVirtualized
                key="anagrafica"
                data={rows}
                setData={setRows}
                columns={columns}
                setColumns={() => { }}
                results={total}
                loadStatus={loading}
                whereToFindData={false}
                footer
                footerSettings={{
                    showColSettings: !assignmentModeActive,
                }}
                infiniteScroll={{
                    func: infiniteScroll,
                    loadStatus: loadStatus.infiniteScroll,
                }}
                headerSettings={{
                    onSortChange: handleServerSortChange,
                    sortState: serverSort,
                }}
                bodySettings={assignmentModeActive ? {
                    variant: "default",
                    isSelected: (row: any) => {
                        const codice = String(row?.CODICE_CLIENTE ?? "").trim();
                        return Boolean(codice) && selectedRowsByCode.has(codice);
                    },
                } : undefined}
                className="h-full"
            />

            <ExternalProfileBulkAssignmentDialog
                open={bulkAssignmentOpen}
                rows={selectedRows}
                onClose={closeBulkAssignment}
                onCompleted={() => setBulkAssignmentRefreshRequired(true)}
            />

            {optionsOverlays}
        </>
    );
};
