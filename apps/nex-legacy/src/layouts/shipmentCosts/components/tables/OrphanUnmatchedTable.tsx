import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { useUserContext } from "context/UserContext";
import { OrphanUnmatchedShippingCostItem, SupplierColumnCatalogItem, getOrphanSupplierColumnCatalog, getOrphanUnmatchedData } from "../../fetchdata/orphanUnmatchedData"
import { FDIconButton } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import InfoDialog from "../dialogs/InfoDialog";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { FDSkeleton } from "@nex/fd-ui";
import { type ShipmentRowWithExtras } from "../../helpers/tableRows";
import {
    DEFAULT_SHIPMENT_TABLE_SORT_STATE,
    HeaderSortPayload,
    normalizeShipmentTableSort,
} from "../../helpers/tableSort";
import { usePaginatedShipmentRows } from "../../hooks/usePaginatedShipmentRows";
import { areShipmentFiltersEqual } from "../../helpers/performance";
// Il builder delle colonne e il normalizzatore stabile condividono il contratto dei file corriere.
import { buildSelectedSupplierFileColumns, buildSupplierColumnCatalogFromRows, mergeSupplierColumnCatalog, normalizeOrphanSupplierTableRow } from "../../helpers/supplierFileColumns";
// SupplierFieldsHeaderMenu attiva interi gruppi di colonne mantenendo corto il menu.
import SupplierFieldsHeaderMenu from "./SupplierFieldsHeaderMenu";

import { MdCompress, MdOutlineExpand } from "react-icons/md";
import { IoIosMore } from "react-icons/io";
import { FiInfo } from "react-icons/fi";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type OrphanTableRow = ShipmentRowWithExtras<OrphanUnmatchedShippingCostItem>;

interface OrphanUnmatchedTableProps {
    filters: ShipmentCostsFilters;
    hasCap: boolean;
    onOpenOptionsMenu: (row: OrphanTableRow, anchor: HTMLButtonElement) => void;
    lockInteractions: boolean
}

const ORPHAN_SORT_FIELD_BY_COLUMN_KEY: Record<string, string> = {
    // Fornitore viene ordinato dal backend prima che le pagine raggiungano l'infinite scroll.
    supplier: "supplier",
    competencemonth: "competenceMonth",
    competencemonthlabel: "competenceMonth",
    real: "real",
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function OrphanUnmatchedTable({ filters, onOpenOptionsMenu, lockInteractions }: OrphanUnmatchedTableProps) {
    const [userContext] = useUserContext();
    const [expanded, setExpanded] = useState(true);
    const [openInfoDialog, setOpenInfoDialog] = useState(false) //state che dichiara se InfoDialog è aperto o no
    const [sortState, setSortState] = useState<HeaderSortPayload>(DEFAULT_SHIPMENT_TABLE_SORT_STATE);
    // supplierColumnCatalog contiene soltanto supplier e intestazioni disponibili nel periodo.
    const [supplierColumnCatalog, setSupplierColumnCatalog] = useState<SupplierColumnCatalogItem[]>([]);
    // selectedSuppliers parte vuoto per mostrare inizialmente soltanto le quattro colonne operative.
    const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
    // loadingSupplierCatalog alimenta il feedback del menu senza bloccare la tabella paginata.
    const [loadingSupplierCatalog, setLoadingSupplierCatalog] = useState(false);
    const normalizedSort = useMemo(
        () => normalizeShipmentTableSort(sortState, ORPHAN_SORT_FIELD_BY_COLUMN_KEY),
        [sortState]
    );
    // catalogQuery esclude il sort perché intestazioni e corrieri dipendono soltanto dai filtri.
    const catalogQuery = useMemo(
        // toShippingCostsQuery mantiene identici periodo e supplier tra catalogo e righe.
        () => toShippingCostsQuery(filters),
        // Un cambio filtro richiede un catalogo coerente con il nuovo risultato.
        [filters]
    );
    const query = useMemo(
        () => ({ ...toShippingCostsQuery(filters), ...normalizedSort }),
        [filters, normalizedSort]
    );//prepara i filtri per la fetch

    /**
     * recupera i dati di "Orphan"
     */
    const fetchPageData = useCallback(
        (args: { offset: number; query: ReturnType<typeof toShippingCostsQuery>; abortController: AbortController }) =>
            getOrphanUnmatchedData(args),
        []
    );

    const {
        rows,
        setRows,
        loading,
        loadingMore,
        tableResults,
        infiniteOffsetRef,
        loadMore,
    } = usePaginatedShipmentRows({
        enabled: Boolean(userContext?.token),
        query,
        fetchPageData,
        // Il riferimento di modulo resta identico tra i render e impedisce il ciclo continuo di reload della tabella.
        mapItem: normalizeOrphanSupplierTableRow,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei costi spedizione matched. Per favore contatta un tecnico.",
    });

    /**
     * definisce le colonne della tabella
     */
    const [columns, setColumns] = useState<any[]>([
        {
            label: "Opzioni",
            sort: false,
            type: "custom",
            width: 100,
            render: ({ row }: { row: OrphanTableRow }) => (
                <FDIconButton
                    icon={IoIosMore({})}
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpenOptionsMenu(row, event.currentTarget as HTMLButtonElement);
                    }}
                    dataTour="shipment-orphan-options"
                    disabled={lockInteractions}
                />
            ),
        },
        // Le righe fornitore possono esporre identificativi tecnici o sintetici: ordinarli non aiuterebbe l'utente a trovare un ordine AS400.
        { key: "orderNumber", label: "Numero ordine", sort: false, sortType: "string", width: 170 },
        // L'intestazione abilita il sort globale per Fornitore.
        { key: "supplier", label: "Fornitore", sort: true, sortType: "string", width: 130 },
        { key: "competenceMonthLabel", label: "Mese competenza", sort: true, sortType: "string", width: 150 },
        { key: "real", label: "Reale", sort: true, sortType: "number", type: "eur", width: 120 },
        // Le colonne fornitore vengono aggiunte dagli effetti successivi dopo queste colonne operative.
    ]);

    // Un cambio dei filtri ripristina lo stato iniziale ed evita colonne appartenenti al dataset precedente.
    useEffect(() => {
        // Nessun corriere resta attivo quando cambiano periodo o filtro supplier.
        setSelectedSuppliers([]);
        // Il catalogo precedente viene rimosso prima della nuova risposta.
        setSupplierColumnCatalog([]);
        // Le colonne operative e il controllo dell'header restano invariati.
        setColumns((currentColumns) => currentColumns.filter((column) => column.key !== "supplierFileTable"));
    }, [filters]);

    // Il catalogo leggero rende disponibili tutti i corrieri prima dello scorrimento delle pagine.
    useEffect(() => {
        // abortController annulla la richiesta precedente durante cambi rapidi dei filtri.
        const abortController = new AbortController();
        // Il menu mostra un feedback indipendente dallo skeleton della tabella.
        setLoadingSupplierCatalog(true);
        // La rotta trasferisce soltanto metadati di colonna e non duplica i valori paginati.
        getOrphanSupplierColumnCatalog(catalogQuery, abortController)
            // Il catalogo backend viene messo prima dell'eventuale fallback scoperto nelle righe.
            .then((response) => setSupplierColumnCatalog((current) => mergeSupplierColumnCatalog(Array.isArray(response?.items) ? response.items : [], current)))
            // Un errore lascia disponibile il fallback progressivo ricavato dalle pagine caricate.
            .catch((error) => {
                // AbortError è previsto quando cambiano filtri o il componente viene smontato.
                if (error?.name === "AbortError") return;
                // Il log aiuta la diagnosi senza bloccare l'uso delle quattro colonne operative.
                console.error("Impossibile caricare il catalogo dei campi fattura", error);
            })
            // Il loader viene chiuso soltanto se la richiesta corrente non è stata annullata.
            .finally(() => {
                // signal.aborted impedisce a una richiesta precedente di modificare il nuovo menu.
                if (!abortController.signal.aborted) setLoadingSupplierCatalog(false);
            });
        // Il cleanup impedisce risposte obsolete dopo un cambio filtro.
        return () => abortController.abort();
    }, [catalogQuery]);

    // Le pagine già caricate costituiscono un fallback se il catalogo backend non è disponibile.
    useEffect(() => {
        // pageCatalog legge soltanto supplier e chiavi presenti nelle righe correnti.
        const pageCatalog = buildSupplierColumnCatalogFromRows(rows);
        // Nessun aggiornamento è richiesto finché i dati legacy non espongono originalFields.
        if (pageCatalog.length === 0) return;
        // La fusione aggiunge eventuali intestazioni senza cambiare quelle già note.
        setSupplierColumnCatalog((current) => mergeSupplierColumnCatalog(current, pageCatalog));
    }, [rows]);

    // La selezione dei corrieri determina l'unico gruppo di colonne aggiunto alla griglia.
    useEffect(() => {
        // selectedColumns riunisce i campi comuni e specifici dei supplier attivi.
        const selectedColumns = buildSelectedSupplierFileColumns(supplierColumnCatalog, selectedSuppliers);
        // Le colonne dinamiche precedenti vengono sostituite per gestire anche la deselezione.
        setColumns((currentColumns) => [...currentColumns.filter((column) => column.key !== "supplierFileTable"), ...selectedColumns]);
    }, [selectedSuppliers, supplierColumnCatalog]);

    // availableSuppliers riduce il catalogo a una voce ordinata per corriere.
    const availableSuppliers = useMemo(() => [...new Set(supplierColumnCatalog.map((item) => item.supplier))], [supplierColumnCatalog]);
    // toggleSupplier attiva o disattiva tutte le colonne di un solo corriere.
    const toggleSupplier = useCallback((supplier: string) => {
        // L'aggiornamento funzionale evita dipendenze instabili nel renderer dell'header.
        setSelectedSuppliers((current) => current.includes(supplier) ? current.filter((item) => item !== supplier) : [...current, supplier]);
    }, []);
    // selectAllSuppliers rende visibili tutti i file disponibili nel periodo filtrato.
    const selectAllSuppliers = useCallback(() => setSelectedSuppliers(availableSuppliers), [availableSuppliers]);
    // clearSelectedSuppliers ripristina immediatamente le sole colonne operative.
    const clearSelectedSuppliers = useCallback(() => setSelectedSuppliers([]), []);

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
        <div className="flex w-full flex-col gap-1" data-tour="shipment-unmatched-orphan">
            <FDBox
                pad="md"
                radius="lg"
                fullWidth
                className="flex justify-between"
            >
                <span className="font-semibold">Righe corriere senza ordine AS400</span>
                <div className="flex items-center gap-1">
                    {/* Il selettore resta vicino agli altri comandi della sezione e non occupa una colonna vuota. */}
                    <SupplierFieldsHeaderMenu catalog={supplierColumnCatalog} selectedSuppliers={selectedSuppliers} loading={loadingSupplierCatalog} disabled={lockInteractions} onToggle={toggleSupplier} onSelectAll={selectAllSuppliers} onClear={clearSelectedSuppliers} />
                    <FDIconButton
                        icon={expanded ? MdCompress({}) : MdOutlineExpand({})}
                        size="medium"
                        variant="outline"
                        ariaLabel="Maggiori informazioni"
                        dataTooltipId="shipment-costs-tooltip"
                        aria-label={expanded ? "Comprimi righe corriere" : "Espandi righe corriere"}
                        aria-expanded={expanded}
                        aria-controls="shipment-unmatched-orphan-table"
                        dataTooltipContent={expanded ? "Comprimi righe corriere" : "Espandi righe corriere"}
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
            {/* Il contenuto resta montato anche quando è compresso per conservare righe e stato della tabella. */}
            <div id="shipment-unmatched-orphan-table" hidden={!expanded}>
                {loading ? (
                    <FDSkeleton className="h-full min-h-[400px] w-full" />
                ) : (
                    <div className="min-h-[580px] w-full min-w-0">
                        {/* L'altezza resta minima e non fissa: la griglia conserva i suoi 530px e il footer può occupare spazio senza essere tagliato. */}
                        {/* Il menu compatto nella testata della sezione sostituisce il selettore generico delle singole colonne. */}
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
                            // Il selettore generico viene disabilitato perché questa tabella usa il menu compatto per corriere.
                            footerSettings={{ showColSettings: false }}
                            lockInteractions={lockInteractions}
                        />
                    </div>
                )}
            </div>


            <InfoDialog
                open={openInfoDialog}
                onClose={() => setOpenInfoDialog(false)}
                title="Righe corriere senza ordine AS400"
                descrizione="Questa tabella contiene le righe presenti nei file inviati dai corrieri che non sono state riconciliate con un ordine interno AS400. Sono quindi elementi disponibili lato corriere, ma privi di una corrispondenza interna. Quando una riga viene associata manualmente a un ordine AS400, non compare più in questa tabella e la riconciliazione confluisce nei Matched."
            />
        </div >
    );
}

export default memo(OrphanUnmatchedTable, (previous, next) => previous.hasCap === next.hasCap && previous.lockInteractions === next.lockInteractions && previous.onOpenOptionsMenu === next.onOpenOptionsMenu && areShipmentFiltersEqual(previous.filters, next.filters));
