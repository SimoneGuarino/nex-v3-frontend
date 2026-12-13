import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { useUserContext } from "context/UserContext";
import { SupplierUnmatchedShippingCostItem, getSupplierUnmatchedData } from "../../fetchdata/supplierUnmatchedData"
import { FDIconButton } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import InfoDialog from "../dialogs/InfoDialog";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { FDSkeleton } from "@nex/fd-ui";
import { normalizeShipmentTableRow, type ShipmentRowWithExtras } from "../../helpers/tableRows";
import {
    DEFAULT_SHIPMENT_TABLE_SORT_STATE,
    HeaderSortPayload,
    normalizeShipmentTableSort,
} from "../../helpers/tableSort";
import { usePaginatedShipmentRows } from "../../hooks/usePaginatedShipmentRows";
import { areShipmentFiltersEqual } from "../../helpers/performance";
import { getInternalWarningPresentation } from "../../helpers/internalWarnings";
// Le colonne condivise replicano esattamente i dettagli AS400 già disponibili nella tabella Matched.
import { SHIPMENT_INTERNAL_ORDER_COLUMNS } from "../../helpers/internalOrderColumns";
import { FDButton } from "@nex/fd-ui";

import { MdCompress, MdOutlineExpand } from "react-icons/md";
import { FiAlertCircle, FiInfo, FiSlash } from "react-icons/fi";
import { IoIosMore } from "react-icons/io";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type SupplierTableRow = ShipmentRowWithExtras<SupplierUnmatchedShippingCostItem>;

interface SupplierUnmatchedTableProps {
    filters: ShipmentCostsFilters;
    hasCap: boolean;
    onOpenOptionsMenu: (row: SupplierTableRow, anchor: HTMLButtonElement) => void;
    lockInteractions: boolean
    // rowRemoval segnala una compilazione monetaria conclusa da togliere dalla vista corrente.
    rowRemoval?: { sequence: number; reconciliationId: string } | null;
}

const SUPPLIER_UNMATCHED_SORT_FIELD_BY_COLUMN_KEY: Record<string, string> = {
    // Numero ordine viene inviato al backend per ordinare tutti gli ordini interni AS400.
    ordernumber: "orderNumber",
    // Fornitore viene ordinato sul dataset completo prima dell'applicazione dell'offset.
    supplier: "supplier",
    competencemonth: "competenceMonth",
    competencemonthlabel: "competenceMonth",
    nolo: "nolo",
    ttras: "ttras",
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function SupplierUnmatchedTable({ filters, onOpenOptionsMenu, lockInteractions, rowRemoval }: SupplierUnmatchedTableProps) {
    const [userContext] = useUserContext();
    const [openInfoDialog, setOpenInfoDialog] = useState(false); //state apertura Info Dialog
    const [expanded, setExpanded] = useState(true);
    const [sortState, setSortState] = useState<HeaderSortPayload>(DEFAULT_SHIPMENT_TABLE_SORT_STATE);
    const normalizedSort = useMemo(
        () => normalizeShipmentTableSort(sortState, SUPPLIER_UNMATCHED_SORT_FIELD_BY_COLUMN_KEY),
        [sortState]
    );
    const query = useMemo(
        () => ({ ...toShippingCostsQuery(filters), ...normalizedSort }),
        [filters, normalizedSort]
    );//prepara i filtri per la fetch

    /**
     * recupera i dati di "Supplier Unmatched"
     */
    const fetchPageData = useCallback(
        (args: { offset: number; query: ReturnType<typeof toShippingCostsQuery>; abortController: AbortController }) =>
            getSupplierUnmatchedData(args),
        []
    );

    const {
        rows,
        setRows,
        total,
        loading,
        loadingMore,
        tableResults,
        infiniteOffsetRef,
        loadMore,
        // removeRows aggiorna la lista già caricata senza richiamare l'endpoint Unmatched.
        removeRows,
    } = usePaginatedShipmentRows({
        enabled: Boolean(userContext?.token),
        query,
        fetchPageData,
        mapItem: normalizeShipmentTableRow,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei costi spedizione matched. Per favore contatta un tecnico.",
    });

    /** Recepisce il completamento monetario rimuovendo soltanto l'ordine appena concluso. */
    useEffect(() => {
        // In assenza di un nuovo evento la tabella conserva integralmente lo stato corrente.
        if (!rowRemoval) return;
        // L'id MongoDB identifica la stessa riconciliazione fotografata all'apertura del form.
        removeRows((row) => String(row._id ?? "").trim() === rowRemoval.reconciliationId);
        // sequence garantisce che due completamenti distinti vengano elaborati anche in successione.
    }, [removeRows, rowRemoval]);

    /**
     * definisce le colonne della tabella
     */
    const [columns, setColumns] = useState<any[]>([
        {
            label: "Opzioni",
            sort: false,
            type: "custom",
            width: 100,
            render: ({ row }: { row: SupplierTableRow }) => (
                <FDIconButton
                    icon={IoIosMore({})}
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpenOptionsMenu(row, event.currentTarget as HTMLButtonElement);
                    }}
                    dataTour="shipment-internal-options"
                    disabled={lockInteractions}
                />
            ),
        },
        // Il sort di Numero ordine resta affidabile anche quando sono disponibili più di cinquanta risultati.
        { key: "orderNumber", label: "Numero ordine", sort: true, sortType: "string", width: 170 },
        // Il sort di Fornitore viene delegato alla query backend e non alla sola pagina renderizzata.
        { key: "supplier", label: "Fornitore", sort: true, sortType: "string", width: 130 },
        {
            // Nella UI Unmatched la motivazione descrive perché l'ordine è ancora aperto; non è la nota audit della compilazione Matched.
            key: "unmatchedType",
            // La stessa etichetta dell'XLSX viene derivata dai warning tecnici tramite la presentazione condivisa.
            label: "Motivazione",
            sort: false,
            type: "custom",
            width: 230,
            render: ({ row }: { row: SupplierTableRow }) => {
                // Il badge usa esclusivamente la classificazione esplicita ricevuta dall'API.
                const presentation = getInternalWarningPresentation(row.unmatchedType, row.warnings);
                return (
                    <span
                        aria-label={presentation.tooltip}
                        data-tooltip-id="shipment-costs-tooltip"
                        data-tooltip-content={presentation.tooltip}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${presentation.className}`}
                    >
                        {presentation.icon === "unconfigured"
                            ? FiSlash({ "aria-hidden": true })
                            : presentation.icon === "external"
                                ? FiInfo({ "aria-hidden": true })
                                : FiAlertCircle({ "aria-hidden": true })}
                        {presentation.label}
                    </span>
                );
            },
        },
        { key: "competenceMonthLabel", label: "Mese competenza", sort: true, sortType: "string", width: 150 },
        { key: "nolo", label: "Nolo", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "ttras", label: "Trasporto", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "real", label: "Reale", sort: false, sortType: "number", type: "eur", width: 120 },
        { key: "commercialCode", label: "Cod. commerciale", sort: false, sortType: "string", width: 140 },
        { key: "commercialName", label: "Commerciale", sort: false, sortType: "string", width: 200, onHover: true },
        // Lo spread usa la stessa definizione della griglia Matched e aggiunge in coda i 27 dettagli AS400.
        ...SHIPMENT_INTERNAL_ORDER_COLUMNS,
    ]);

    /**
     * handler che gestisce il sort della tabella
     */
    const handleSortChange = useCallback(
        ({ columnKey, sortDirection }: HeaderSortPayload) => {
            setSortState((prev) => {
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
            <div className="flex w-full flex-col gap-1" data-tour="shipment-unmatched-internal">
                <FDBox
                    pad="md"
                    radius="lg"
                    fullWidth
                    className="flex justify-between"
                >
                    <div className="flex items-center gap-2">
                        <span className="font-semibold">Ordini AS400 senza riga corriere</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 dark:bg-white/10 dark:text-slate-300">
                            {total.toLocaleString("it-IT")}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <FDIconButton
                            icon={expanded ? MdCompress({}) : MdOutlineExpand({})}
                            size="medium"
                            variant="outline"
                            ariaLabel="Maggiori informazioni"
                            dataTooltipId="shipment-costs-tooltip"
                            aria-label={expanded ? "Comprimi ordini AS400" : "Espandi ordini AS400"}
                            aria-expanded={expanded}
                            aria-controls="shipment-unmatched-internal-table"
                            dataTooltipContent={expanded ? "Comprimi ordini AS400" : "Espandi ordini AS400"}
                            onClick={() => setExpanded((current) => !current)}
                            disabled={lockInteractions}
                        />
                        <FDIconButton
                            icon={FiInfo({})}
                            size="medium"
                            variant="outline"
                            ariaLabel="Maggiori informazioni"
                            dataTooltipId="shipment-costs-tooltip"
                            dataTooltipContent="Maggiori informazioni"
                            onClick={() => setOpenInfoDialog(true)}
                            disabled={lockInteractions}
                        />
                    </div>
                </FDBox>
                {/* Il contenuto resta montato quando viene compresso: paginazione e ordinamento non si azzerano. */}
                <div id="shipment-unmatched-internal-table" hidden={!expanded}>
                    {loading ? (
                        <FDSkeleton className="h-full min-h-[400px] w-full" />
                    ) : (
                        <div className="min-h-[580px] w-full min-w-0">
                            {/* L'altezza minima include corpo e footer nella stessa card, così gli angoli inferiori restano arrotondati su ogni viewport. */}
                            <TableVirtualized
                                data={rows}
                                setData={setRows as any}
                                columns={columns}
                                className="h-full"
                                setColumns={setColumns}
                                results={tableResults}
                                loadStatus={loading}
                                tableType='grid'
                                whereToFindData={false}
                                textCenter
                                infiniteScroll={{
                                    func: loadMore,
                                    loadStatus: loadingMore,
                                    offset: infiniteOffsetRef,
                                    numberToFetch: 1,
                                }}
                                headerSettings={{
                                    onSortChange: handleSortChange,
                                    sortState,
                                }}
                                lockInteractions={lockInteractions}
                            />
                        </div>
                    )}
                </div>

                <InfoDialog
                    open={openInfoDialog}
                    onClose={() => setOpenInfoDialog(false)}
                    title="Ordini AS400 senza riga corriere"
                    descrizione="Questa tabella contiene gli ordini presenti in AS400 che non sono ancora stati riconciliati con una riga dei file corriere. “Nessun match nel file corriere” indica che il corriere è integrato, ma non è stata trovata una riga compatibile. “Corriere non configurato” indica invece che il confronto non è stato eseguito perché non esiste ancora un'integrazione con quel corriere. Quando un ordine viene associato a una riga corriere o completato manualmente, non compare più in questa tabella e confluisce nei Matched."
                />
            </div >
        </>
    );
}

export default memo(SupplierUnmatchedTable, (previous, next) => previous.hasCap === next.hasCap && previous.lockInteractions === next.lockInteractions && previous.onOpenOptionsMenu === next.onOpenOptionsMenu && previous.rowRemoval === next.rowRemoval && areShipmentFiltersEqual(previous.filters, next.filters));
