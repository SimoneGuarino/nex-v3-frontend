import { useMemo, useState, useEffect } from "react";
import { FDDialog } from "@nex/fd-ui";
import { TableVirtualized } from "components/Virtualized/table";
import type { WarehouseAvailability } from "../fetchdatas/promos/detailsData";
import type { WarehouseProductListino } from "../fetchdatas/promos/warehouseData";
import { FDIconButton } from "@nex/fd-ui";
import { IoCloseOutline } from "react-icons/io5";
import { formatDateIt } from "../utils/formatDate";

type WarehouseAvailabilityDialogProps = {
    open: boolean;
    onClose: () => void;
    productCode?: string;
    productDescription?: string;
    magazzini?: WarehouseAvailability[] | null;
    listini?: WarehouseProductListino[] | null;
    showListiniSection?: boolean;
    showAvailabilitySection?: boolean;
};

function formatDate(value?: string | null) {
      return formatDateIt(value) || "-"; // GG/MM/AAAA; "-" se assente o "0000-00-00"
}

function formatQuantity(value?: number | null) {
    if (value === null || value === undefined) return "-";
    return value.toLocaleString("it-IT");
}

/**
 * Trasforma i listini in righe pronte per TableVirtualized.
 *
 * Manteniamo i campi in forma testuale per una lettura immediata nel dettaglio,
 * senza cambiare il significato dei dati rispetto alla tabella HTML precedente.
 */
function mapListiniRows(listiniRows: WarehouseProductListino[]) {
    return listiniRows.map((row, index) => ({
        id: `${row.promoCode}-${row.codiceListino}-${index}`,
        promo: row.promoCode || "-",
        listino: `${row.codiceListino || "-"}${row.descrizioneListino ? ` - ${row.descrizioneListino}` : ""}`,
        periodo: `${formatDate(row.startDate)} / ${formatDate(row.endDate)}`,
        scaglione1: `${formatQuantity(row.firstTierQtyFrom)} - ${formatQuantity(row.firstTierQtyTo)}`,
        sconto1: formatQuantity(row.firstTierDiscount),
        prezzo1: formatQuantity(row.firstTierPrice),
        scaglione2: `${formatQuantity(row.secondTierQtyFrom)} - ${formatQuantity(row.secondTierQtyTo)}`,
        sconto2: formatQuantity(row.secondTierDiscount),
        prezzo2: formatQuantity(row.secondTierPrice),
    }));
}

/**
 * Trasforma le disponibilità magazzino in righe pronte per TableVirtualized.
 */
function mapAvailabilityRows(rows: WarehouseAvailability[]) {
    return rows.map((row, index) => {
        const validDeliveryDate = formatDateIt(row.dataConsegna) || null; // GG/MM/AAAA oppure null
        const hasIncomingQuantity = (row.quantitaInArrivo ?? 0) > 0; // Se c'è una quantità in arrivo ma nessuna data valida, lo diciamo esplicitamente.

        return {
            id: `${row.codiceMagazzino}-${index}`,
            magazzino: row.codiceMagazzino || "-",
            descrizione: row.descrizioneMagazzino || "-",
            disponibilita: formatQuantity(row.disponibilita),
            quantitaOrdinata: formatQuantity(row.quantitaOrdinata),
            quantitaInArrivo: formatQuantity(row.quantitaInArrivo),
            dataConsegna: validDeliveryDate ?? (hasIncomingQuantity ? "Non disponibile" : "-"),
        };
    });
}

export default function WarehouseAvailabilityDialog({
    open,
    onClose,
    productCode,
    productDescription,
    magazzini,
    listini,
    showListiniSection = true,
    showAvailabilitySection = true,
}: WarehouseAvailabilityDialogProps) {
    const rows = useMemo(
        () =>
            [...(magazzini ?? [])].sort((a, b) =>
                String(a.codiceMagazzino ?? "").localeCompare(
                    String(b.codiceMagazzino ?? ""),
                    "it-IT"
                )
            ),
        [magazzini]
    );

    const listiniRows = useMemo(
        () =>
            [...(listini ?? [])].sort((a, b) => {
                const byListino = String(a.codiceListino ?? "").localeCompare(
                    String(b.codiceListino ?? ""),
                    "it-IT"
                );
                if (byListino !== 0) return byListino;
                return String(a.promoCode ?? "").localeCompare(String(b.promoCode ?? ""), "it-IT");
            }),
        [listini]
    );

    const listiniTableRows = useMemo(() => mapListiniRows(listiniRows), [listiniRows]);
    const availabilityTableRows = useMemo(() => mapAvailabilityRows(rows), [rows]);

    /**
     * TableVirtualized richiede `data` + `setData` controllati.
     * Usiamo uno stato locale sincronizzato al contenuto memoizzato.
     */
    const [listiniData, setListiniData] = useState<any[]>(listiniTableRows);
    const [availabilityData, setAvailabilityData] = useState<any[]>(availabilityTableRows);

    useEffect(() => {
        setListiniData(listiniTableRows);
    }, [listiniTableRows]);

    useEffect(() => {
        setAvailabilityData(availabilityTableRows);
    }, [availabilityTableRows]);

    const listiniColumns = useMemo(
        () => [
            { key: "listino", label: "Listino", width: 310, sort: true, sortType: "string" as const },
            { key: "prezzo1", label: "Prezzo", width: 310, sort: true, sortType: "string" as const },
        ],
        []
    );

    const availabilityColumns = useMemo(
        () => [
            { key: "magazzino", label: "Magazzino", width: 100, sort: true, sortType: "string" as const },
            { key: "descrizione", label: "Descrizione", width: 200, sort: true, sortType: "string" as const },
            { key: "disponibilita", label: "Disponibilità", width: 150, sort: true, sortType: "string" as const },
            { key: "quantitaOrdinata", label: "Qta ordinata", width: 120, sort: true, sortType: "string" as const },
            { key: "quantitaInArrivo", label: "Qta in arrivo", width: 120, sort: true, sortType: "string" as const }, // Quantità in arrivo del singolo magazzino, accanto alla quantità ordinata
            { key: "dataConsegna", label: "Data consegna", width: 140, },
        ],
        []
    );

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={
                <div className="w-full flex justify-between items-center" >
                    <span>Dettaglio prodotto {productCode ? ` - ${productCode}` : ""}</span>
                    <FDIconButton
                        icon={IoCloseOutline({})}
                        variant="danger"
                        onClick={onClose}
                    />
                </div>
            }
            size="3xl"
            hideActions
            disableBackdropClose
        >
            <div className="flex flex-col gap-4" data-tour="listiniPromo-disp-magazzino-2">
                {productDescription && (
                    <div className="text-sm text-neutral-600 dark:text-neutral-300">
                        {productDescription}
                    </div>
                )}

                {showListiniSection && listiniRows.length > 0 && (
                    <div className="flex flex-col gap-2" data-tour="listiniPromo-prezzo-promo-2">
                        <div className="text-sm font-semibold" >Promo e listini</div>
                        <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden" >
                            <TableVirtualized
                                data={listiniData}
                                setData={setListiniData}
                                columns={listiniColumns}
                                results={listiniData.length}
                                loadStatus={false}
                                height={520}
                                footer={false}
                                textCenter={true}
                            />
                        </div>
                    </div>
                )}

                {showAvailabilitySection && (
                    <>
                        <div className="text-sm font-semibold">Disponibilità per magazzino</div>

                        {rows.length === 0 ? (
                            <div className="text-sm text-neutral-500">
                                Nessuna disponibilità per magazzino presente.
                            </div>
                        ) : (
                            <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden">
                                <TableVirtualized
                                    data={availabilityData}
                                    setData={setAvailabilityData}
                                    columns={availabilityColumns}
                                    results={availabilityData.length}
                                    loadStatus={false}
                                    height={520}
                                    footer={false}
                                    textCenter={true}
                                />
                            </div>
                        )}
                    </>
                )}
            </div>
        </FDDialog>
    );
}