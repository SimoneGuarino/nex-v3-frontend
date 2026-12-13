// useEffect applica alla riga visibile il risultato del salvataggio senza ricaricare l'intera tabella.
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { TableVirtualized } from "components/Virtualized/table";
import { useUserContext } from "context/UserContext";
import {
    getMatchedData,
    MatchedShippingCostItem,
} from "../../fetchdata/matchedData";
import { IoIosMore } from "react-icons/io";
import { FDIconButton } from "@nex/fd-ui";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import { normalizeShipmentTableRow, type ShipmentRowWithExtras } from "../../helpers/tableRows";
import {
    DEFAULT_SHIPMENT_TABLE_SORT_STATE,
    HeaderSortPayload,
    normalizeShipmentTableSort,
} from "../../helpers/tableSort";
import { usePaginatedShipmentRows } from "../../hooks/usePaginatedShipmentRows";
import { areShipmentFiltersEqual, SHIPMENT_CONTAINED_REGION_STYLE } from "../../helpers/performance";
// La presentazione condivisa distingue automatico, associazione manuale e compilazione monetaria.
import { getMatchedOriginPresentation } from "../../helpers/manualCompletion";
// La definizione condivisa impedisce divergenze di campo, ordine o formato rispetto alla tabella Unmatched interna.
import { SHIPMENT_INTERNAL_ORDER_COLUMNS } from "../../helpers/internalOrderColumns";
// Le icone aggiungono una distinzione accessibile oltre al colore del badge.
import { FiCheckCircle, FiEdit3, FiLink } from "react-icons/fi";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
type MatchedTableRow = ShipmentRowWithExtras<MatchedShippingCostItem>;

interface MatchedTableProps {
    filters: ShipmentCostsFilters;
    refreshRevision: number;
    // rowUpdate contiene soltanto la riconciliazione già salvata che deve sostituire la riga visibile.
    rowUpdate?: { sequence: number; reconciliationId: string; reconciliation: MatchedShippingCostItem } | null;
    hasCap: boolean;
    onOpenOptionsMenu: (row: MatchedTableRow, anchor: HTMLButtonElement) => void;
    lockInteractions: boolean
}

const MATCHED_SORT_FIELD_BY_COLUMN_KEY: Record<string, string> = {
    // Numero ordine viene tradotto nel campo MongoDB usato dal backend prima della paginazione.
    ordernumber: "orderNumber",
    // Fornitore usa il valore reale della riconciliazione e non ordina soltanto le righe già caricate.
    supplier: "supplier",
    competencemonth: "competenceMonth",
    competencemonthlabel: "competenceMonth",
    nolo: "nolo",
    ttras: "ttras",
    real: "real",
    diffft: "diffFt",
};

// Il precedente formatter locale è stato rimosso: le date ora seguono la normalizzazione condivisa delle righe.


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
// rowUpdate permette di aggiornare una correzione Matched in memoria, evitando una nuova richiesta della prima pagina.
export function MatchedTable({ filters, refreshRevision, rowUpdate, onOpenOptionsMenu, lockInteractions }: MatchedTableProps) {
    const [userContext] = useUserContext();
    const [sortState, setSortState] = useState<HeaderSortPayload>(DEFAULT_SHIPMENT_TABLE_SORT_STATE);
    const normalizedSort = useMemo(
        () => normalizeShipmentTableSort(sortState, MATCHED_SORT_FIELD_BY_COLUMN_KEY),
        [sortState]
    );
    const query = useMemo(
        () => ({ ...toShippingCostsQuery(filters), ...normalizedSort }),
        [filters, normalizedSort]
    ); //prepara i filtri per la fetch

    /**
     * recupera i dati di "Matched"
     */
    const fetchPageData = useCallback(
        (args: { offset: number; query: ReturnType<typeof toShippingCostsQuery>; abortController: AbortController }) =>
            getMatchedData(args),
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
        refreshKey: refreshRevision,
        fetchPageData,
        mapItem: normalizeShipmentTableRow,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dei costi spedizione matched. Per favore contatta un tecnico.",
    });

    // La risposta del salvataggio viene applicata soltanto alla riconciliazione realmente modificata.
    useEffect(() => {
        // Senza un aggiornamento concluso non c'è alcuna riga locale da modificare.
        if (!rowUpdate) return;
        // La funzione di stato usa sempre l'elenco più recente, anche durante l'infinite scroll.
        setRows((currentRows) => currentRows.map((currentRow) => {
            // Il confronto accetta sia l'id MongoDB sia l'alias esposto da alcuni read model.
            const currentId = String(currentRow._id ?? currentRow.reconciliationId ?? "").trim();
            // Le altre righe mantengono la stessa identità React e non vengono ridisegnate inutilmente.
            if (currentId !== rowUpdate.reconciliationId) return currentRow;
            // Il merge conserva i campi già caricati se la risposta contiene soltanto i valori aggiornati.
            return normalizeShipmentTableRow({ ...currentRow, ...rowUpdate.reconciliation });
        }));
    // sequence permette di applicare anche due salvataggi consecutivi che producono dati formalmente uguali.
    }, [rowUpdate, setRows]);

    /**
     * definisce le colonne della tabella
     */
    const [columns, setColumns] = useState<any[]>([
        {
            key: "orderNumber",
            label: "Opzioni",
            sort: false,
            type: "custom",
            width: 100,
            render: ({ row }: { row: MatchedTableRow }) => (
                <FDIconButton
                    icon={IoIosMore({})}
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpenOptionsMenu(row, event.currentTarget as HTMLButtonElement);
                    }}
                    dataTour="shipment-table-options"
                />
            ),
        },
        // Il sort server-side mantiene Numero ordine coerente anche durante l'infinite scroll.
        { key: "orderNumber", label: "Numero ordine", sort: true, sortType: "string", width: 170 },
        // Il sort server-side raggruppa tutti i risultati per Fornitore, non soltanto la pagina visibile.
        { key: "supplier", label: "Fornitore", sort: true, sortType: "string", width: 130 },
        {
            // origin è una colonna puramente visuale derivata dalla classificazione backend.
            key: "origin",
            // La label descrive come è stata conclusa la riconciliazione.
            label: "Origine match",
            // L'origine non introduce un ordinamento non supportato dal backend.
            sort: false,
            // custom permette di mostrare testo, icona e tooltip insieme.
            type: "custom",
            // La larghezza evita di troncare le due etichette manuali.
            width: 210,
            // Il renderer usa soltanto warning e flag espliciti del documento.
            render: ({ row }: { row: MatchedTableRow }) => {
                // presentation centralizza testo, significato e classi dark mode.
                const presentation = getMatchedOriginPresentation(row.warnings, row.manualMatch);
                // L'icona viene scelta dal significato e non dal colore.
                const icon = presentation.origin === "MONETARY_COMPLETION"
                    ? FiEdit3({ "aria-hidden": true })
                    : presentation.origin === "ROW_ASSOCIATION"
                        ? FiLink({ "aria-hidden": true })
                        : FiCheckCircle({ "aria-hidden": true });
                // Il badge rimane comprensibile con screen reader e tooltip testuale.
                return (
                    <span
                        // aria-label espone direttamente la spiegazione completa.
                        aria-label={presentation.tooltip}
                        // Il tooltip usa l'istanza già presente nella pagina.
                        data-tooltip-id="shipment-costs-tooltip"
                        // Il contenuto non dipende dal colore.
                        data-tooltip-content={presentation.tooltip}
                        // Le classi comuni e semantiche gestiscono anche il dark mode.
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${presentation.className}`}
                    >
                        {/* L'icona rafforza la classificazione senza sostituire il testo. */}
                        {icon}
                        {/* L'etichetta è sempre visibile nella tabella. */}
                        {presentation.label}
                    </span>
                );
            },
        },
        { key: "competenceMonthLabel", label: "Mese competenza", sort: true, sortType: "string", width: 150 },
        { key: "nolo", label: "Nolo", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "ttras", label: "Trasporto", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "real", label: "Reale", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "diffFt", label: "Differenza", sort: true, sortType: "number", type: "eur", width: 120 },
        { key: "commercialCode", label: "Cod. commerciale", sort: false, sortType: "string", width: 140 },
        { key: "commercialName", label: "Commerciale", sort: false, sortType: "string", width: 200, onHover: true },
        // Lo stesso array alimenta entrambe le griglie e mantiene identici i valori letti da internalOrder e le tre date normalizzate.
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
        <div style={SHIPMENT_CONTAINED_REGION_STYLE} data-tour="shipment-table">
            <TableVirtualized
                data={rows}
                setData={setRows as any}
                columns={columns}
                className="h-full"
                tableType='grid'
                setColumns={setColumns}
                results={tableResults}
                loadStatus={loading}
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
    );
}

// Il confronto include rowUpdate perché una nuova correzione deve raggiungere la tabella memoizzata.
export default memo(MatchedTable, (previous, next) => previous.hasCap === next.hasCap && previous.refreshRevision === next.refreshRevision && previous.rowUpdate === next.rowUpdate && previous.onOpenOptionsMenu === next.onOpenOptionsMenu && areShipmentFiltersEqual(previous.filters, next.filters));
