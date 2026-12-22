import React from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { getData as getBackordersData } from "../fetchData/backorders/getData";
import { buildBackordersBody } from "../fetchData/backorders/api";
import { useBackordersPages } from "../fetchData/backorders/useBackordersPages";
import type { ViewComponentProps } from "../types/view";
import { useCustomerOptionsMenu } from "../components/useCustomerOptionsMenu";

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

type BackordersSortField =
    | "codiceAgente"
    | "codiceCliente"
    | "ragioneSociale"
    | "ragioneSociale2"
    | "partitaIva"
    | "totale"
    | "residuo"
    | "consegna";

type BackordersSortDirection = "asc" | "desc";

const BACKORDERS_SORT_FIELD_BY_COLUMN_KEY: Record<string, BackordersSortField> = {
    CODICE_AGENTE: "codiceAgente",
    CODICE_CLIENTE: "codiceCliente",
    RAGIONE_SOCIALE: "ragioneSociale",
    RAGIONE_SOCIALE_2: "ragioneSociale2",
    PARTITA_IVA: "partitaIva",
    RESIDUO: "residuo",
    CONSEGNA: "consegna",
    TOTALE: "totale",
};

function normalizeBackordersSort(sort: HeaderSortPayload): {
    backordersSortField?: BackordersSortField;
    backordersSortDirection?: BackordersSortDirection;
} {
    const field = BACKORDERS_SORT_FIELD_BY_COLUMN_KEY[String(sort.columnKey || "").trim()];
    if (!field) return {};

    if (sort.sortDirection === 1) {
        return { backordersSortField: field, backordersSortDirection: "asc" };
    }

    if (sort.sortDirection === 2) {
        return { backordersSortField: field, backordersSortDirection: "desc" };
    }

    return {};
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * View Backorders:
 * - renderizza una tabella virtualizzata con la situazione backorders per cliente
 * - gestisce paginazione/infinite scroll tramite getBackordersData
 * - popola la lista clienti per la select condivisa in Topbar (FiltersMenu)
 * - aggiunge una colonna "Opzioni" con shortcut verso Anagrafica/Fido/Fatturati + pannello dettagli backorders
 * @returns
 */
export const BackordersView: React.FC<ViewComponentProps> = ({
    userContext,
    params,
    onNavigateToCustomerView,
    loadStatus,
    ChangeLoadStatus,
    customerOptionsMenuOpen,
    setCustomerOptionsMenuOpen,
    onBackordersExportSortChange,
}) => {
    const [serverSort, setServerSort] = React.useState<HeaderSortPayload>({
        columnKey: "",
        sortDirection: 0,
    });

    const { renderOptionsTrigger, optionsOverlays } = useCustomerOptionsMenu({
        currentView: "backorders",
        userContext,
        companySelected: params.common.companySelected,
        agentCodes: params.common.agentCodes ?? [],
        onNavigateToCustomerView,
        customerOptionsMenuOpen,
        setCustomerOptionsMenuOpen,
    });

    const columns = React.useMemo(
        () => [
            {
                key: "OPZIONI",
                label: "Opzioni",
                sort: false,
                width: 180,
                sx: { alignItems: "center" },
            },
            {
                key: "CODICE_AGENTE",
                label: "Codice Agente",
                sort: true,
                sortType: "string",
                type: "string",
                width: 200,
                sx: { alignItems: "center" },
            },
            {
                key: "CODICE_CLIENTE",
                label: "Codice Cliente",
                sort: true,
                sortType: "number",
                type: "string",
                width: 200,
                sx: { alignItems: "center" },
            },
            {
                key: "RAGIONE_SOCIALE",
                label: "Ragione Sociale",
                sort: true,
                sortType: "string",
                type: "string",
                width: 250,
                sx: { alignItems: "center" },
            },
            {
                key: "RAGIONE_SOCIALE_2",
                label: "Ragione Sociale 2",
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
                width: 220,
                sx: { alignItems: "center" },
            },
            {
                key: "RESIDUO",
                label: "Residuo",
                sort: true,
                sortType: "number",
                type: "string",
                width: 200,
                sx: { alignItems: "center" },
            },
            {
                key: "CONSEGNA",
                label: "In Consegna",
                sort: true,
                sortType: "number",
                type: "string",
                width: 200,
                sx: { alignItems: "center" },
            },
            {
                key: "TOTALE",
                label: "Totale",
                type: "eur",
                sort: true,
                sortType: "number",
                width: 260,
                sx: { alignItems: "center" },
            },
        ],
        []
    );

    const sort = normalizeBackordersSort(serverSort);
    React.useLayoutEffect(() => {
        onBackordersExportSortChange?.(normalizeBackordersSort(serverSort));
    }, [serverSort, onBackordersExportSortChange]);
    const body = buildBackordersBody(params.common, sort);
    const authz = userContext?.details?.authz;
    const sessionKey = JSON.stringify([userContext?.details?._id ?? userContext?.details?.id, authz?.tenant, authz?.activeGroupId, authz?.version, authz?.caps, authz?.denied]);
    const { rows, setRows, total, loading, next: infiniteScroll } = useBackordersPages(getBackordersData, body, Boolean(userContext?.token && authz?.activeGroupId), sessionKey,
        (value, first) => ChangeLoadStatus({ from: first ? "search" : "infiniteScroll", bool: value }), params);
    const rowsWithOptions = React.useMemo(() => rows.map((row, index) => {
        const codice = String(row?.CODICE_CLIENTE ?? "").trim();
        const denominazione = String(row?.RAGIONE_SOCIALE ?? row?.RAGIONE_SOCIALE_2 ?? "").trim();
        return { ...row, OPZIONI: renderOptionsTrigger({ codice, denominazione, rowKey: `${codice}:${index}` }) };
    }), [rows, renderOptionsTrigger]);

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

    return (
        <>
            <TableVirtualized
                key="backordersList"
                data={rowsWithOptions}
                setData={setRows}
                columns={columns}
                setColumns={() => { }}
                results={total}
                loadStatus={loading}
                whereToFindData={false}
                footer
                infiniteScroll={{
                    func: infiniteScroll,
                    loadStatus: loadStatus.infiniteScroll,
                }}
                headerSettings={{
                    onSortChange: handleServerSortChange,
                    sortState: serverSort,
                }}
                className="h-full"
            />

            {optionsOverlays}
        </>
    );
};
