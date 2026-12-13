import { FDBox } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect } from "@nex/fd-ui";
import { useUserContext } from "context/UserContext";
import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { getOrphanUnmatchedData } from "../../fetchdata/orphanUnmatchedData";
import { getSupplierUnmatchedData } from "../../fetchdata/supplierUnmatchedData";
import { ShipmentCostsFilters, toShippingCostsQuery } from "../../filters";
import KV from "../UI/KeyValue";
import {
    DEFAULT_SHIPMENT_COSTS_YEAR,
    SHIPMENT_COSTS_MONTH_OPTIONS,
    SHIPMENT_COSTS_YEAR_OPTIONS,
} from "../../constants";
import {
    getReportComponents,
    toDocumentType,
    toNumber,
    toPercent,
    toText,
    toYesNo,
} from "../../helpers/details";
import { getShipmentRowSelectionKey, normalizeShipmentTableRow } from "../../helpers/tableRows";
import { usePaginatedShipmentRows } from "../../hooks/usePaginatedShipmentRows";
import { useShipmentAgentOptions } from "../../hooks/useShipmentAgentOptions";
import { useShippingCostDetails } from "../../hooks/useShippingCostDetails";
import {
    IoBusinessOutline,
    IoCarOutline,
    IoCheckmarkCircleOutline,
    IoDocumentTextOutline,
    IoFilterOutline,
    IoInformationCircleOutline,
    IoReceiptOutline,
    IoSearchOutline,
} from "react-icons/io5";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface FindMatchSectionProps {
    unmatchedType: "fornitore" | "interno" | undefined
    selectedCarrier?: string | null;
    restoredSelection?: FindMatchSelection | null;
    onSelectionChange?: (selection: FindMatchSelection | null) => void;
}


export interface FindMatchSelection {
    key: string;
    orderNumber: string;
    supplier?: string | null;
    competenceMonth?: string | null;
    real?: number | null;
    nolo?: number | null;
    ttras?: number | null;
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

/**
 * converte un valore a numero con massimo 2 decimali, poi lo inserisce in una stringa con " EUR" alla fine
 * se null, fallback a "/"
 * @param value 
 * @param fallback 
 * @returns 
 */
function toAmount(value: unknown, fallback = "/"): string {
    const parsed = toNumber(value);
    if (parsed === null) return fallback;
    return `${parsed.toFixed(2)} EUR`;
}

/**
 * converte un valore a numero con massimo 2 decimali, poi lo inserisce in una stringa con " EUR" alla fine
 * se null, fallback a "N.D."
 * @param value 
 * @param fallback 
 * @returns 
 */
function toAmountOrText(value: unknown, fallback = "N.D."): string {
    if (value == null) return fallback;
    const parsed = toNumber(value);
    if (parsed !== null) return `${parsed.toFixed(2)} EUR`;
    return toText(value, fallback);
}

function DetailBlock({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="rounded-2xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                    {icon}
                </span>
                <span className="text-xs font-black text-neutral-950 dark:text-white">{title}</span>
            </div>
            <div className="flex flex-col gap-1 text-xs">{children}</div>
        </div>
    );
}

function CandidateSkeleton() {
    return (
        <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
            Caricamento candidati...
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function FindMatchSection({ unmatchedType, selectedCarrier, restoredSelection, onSelectionChange }: FindMatchSectionProps) {
    const [userContext] = useUserContext();
    const agentOptions = useShipmentAgentOptions(); //recupera la lista agenti

    // Filter state
    const [filterOrderNumber, setFilterOrderNumber] = useState<string>("");//state per filtro locale per numero ordine
    const [filterAgentCode, setFilterAgentCode] = useState<string>("");//satate per filtro locale per codice agente
    const [filterYear, setFilterYear] = useState<string>(DEFAULT_SHIPMENT_COSTS_YEAR);//state per filtro ANNO con default 2026
    const [filterMonth, setFilterMonth] = useState<string>("");//state per filtro MESE

    // Data state
    const [selectedRowKey, setSelectedRowKey] = useState<string>(() => restoredSelection?.key ?? "");//state con cui salviamo l'ordine selezionato

    // Refs
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);

    /**
     * memo con cui registriamo il tipo di umatched appartenente all'ordine inizialmente selezionato (quello che selezioniamo in tabella)
     * restituisce il tipo opposto
     */
    const oppositeUnmatchedType = useMemo<"fornitore" | "interno" | undefined>(() => {
        if (unmatchedType === "fornitore") return "interno";
        if (unmatchedType === "interno") return "fornitore";
        return undefined;
    }, [unmatchedType]);

    /**
     * memorizza il corriere dell'ordine inizialmente selezionato (quello che selezioniamo in tabella)
     */
    const autoSupplierFilter = useMemo(() => String(selectedCarrier ?? "").trim().toUpperCase(), [selectedCarrier]);

    /**
     * memorizza i filtri selezionati
     */
    const currentFilters = useMemo(() => {
        const filters: ShipmentCostsFilters = {
            orderNumber: filterOrderNumber,
            supplier: autoSupplierFilter,
            year: filterYear,
            month: filterMonth,
            agentCode: filterAgentCode,
        };
        return filters;
    }, [autoSupplierFilter, filterOrderNumber, filterYear, filterMonth, filterAgentCode]);

    /**
     * prepara i filtri da passare alla fetch
     */
    const query = useMemo(() => toShippingCostsQuery(currentFilters), [currentFilters]);

    /**
     * callback che recupera la lista di unmatched in base ai filtri e al tipo di unmatched
     */
    const fetchPageData = useCallback(
        (args: { offset: number; query: ReturnType<typeof toShippingCostsQuery>; abortController: AbortController }) => {
            if (oppositeUnmatchedType === "fornitore") {
                return getOrphanUnmatchedData(args);
            }
            if (oppositeUnmatchedType === "interno") {
                return getSupplierUnmatchedData(args);
            }
            return Promise.resolve({ items: [], total: 0, hasMore: false });
        },
        [oppositeUnmatchedType]
    );

    const {
        rows,
        total,
        loading,
        loadingMore,
        hasMore,
        loadMore,
    } = usePaginatedShipmentRows({
        enabled: Boolean(userContext?.token && oppositeUnmatchedType),
        query,
        fetchPageData,
        mapItem: normalizeShipmentTableRow,
        fallbackErrorMessage: "Sembra che ci sia stato un problema nel recupero dei dati. Per favore contatta un tecnico.",
    });

    const selectedRow = useMemo(() => {
        if (!selectedRowKey) return null;

        return rows.find((row, idx) => getShipmentRowSelectionKey(row, idx) === selectedRowKey) ?? null;
    }, [rows, selectedRowKey]);

    const hasRestoredSelectedRow = Boolean(restoredSelection?.key && restoredSelection.key === selectedRowKey);
    const selectedRowOrderNumber = String(selectedRow?.orderNumber ?? (hasRestoredSelectedRow ? restoredSelection?.orderNumber : "") ?? "").trim();
    const selectedRowSupplier = String(selectedRow?.supplier ?? (hasRestoredSelectedRow ? restoredSelection?.supplier : "") ?? "").trim();
    const selectedRowCompetenceMonth = String(selectedRow?.competenceMonth ?? (hasRestoredSelectedRow ? restoredSelection?.competenceMonth : "") ?? "").trim();

    const {
        details: selectedDetails,
        loading: detailsLoading,
        error: detailsError,
    } = useShippingCostDetails({
        enabled: Boolean(selectedRowOrderNumber),
        orderNumber: selectedRowOrderNumber,
        supplier: selectedRowSupplier || undefined,
        competenceMonth: selectedRowCompetenceMonth || undefined,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero del dettaglio ordine. Per favore contatta un tecnico.",
    });

    const selectedReport = selectedDetails?.normalizedRows?.[0] as any;
    /**
     * memorizza e sanifica la response per un più facile accesso
     */
    const reportComponents = useMemo(() => getReportComponents(selectedDetails), [selectedDetails]);

    /**
     * resetta la riga selezionata al cambio dei filtri
     */
    const skipInitialSelectionResetRef = useRef(true);
    useEffect(() => {
        if (skipInitialSelectionResetRef.current) {
            skipInitialSelectionResetRef.current = false;
            return;
        }
        setSelectedRowKey("");
    }, [oppositeUnmatchedType, query]);

    useEffect(() => {
        if (!onSelectionChange) return;

        if ((!selectedRow || !selectedRowOrderNumber) && hasRestoredSelectedRow) return;

        if (!selectedRow || !selectedRowOrderNumber) {
            onSelectionChange(null);
            return;
        }

        onSelectionChange({
            key: selectedRowKey,
            orderNumber: selectedRowOrderNumber,
            supplier: String(selectedRow?.supplier ?? "").trim() || null,
            competenceMonth: String(selectedRow?.competenceMonth ?? "").trim() || null,
            real: Number.isFinite(Number(selectedRow?.real)) ? Number(selectedRow?.real) : null,
            nolo: Number.isFinite(Number(selectedRow?.nolo)) ? Number(selectedRow?.nolo) : null,
            ttras: Number.isFinite(Number(selectedRow?.ttras)) ? Number(selectedRow?.ttras) : null,
        });
    }, [hasRestoredSelectedRow, onSelectionChange, selectedRow, selectedRowKey, selectedRowOrderNumber]);

    // Infinite scroll handler
    const handleScroll = useCallback(() => {
        if (!scrollContainerRef.current) return;

        const container = scrollContainerRef.current;
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;

        if (isNearBottom && !loading && !loadingMore && hasMore) {
            loadMore();
        }
    }, [loading, loadingMore, hasMore, loadMore]);

    return (
        <section data-tour="shipment-association-candidate" className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="border-b border-neutral-200 bg-gradient-to-r from-neutral-50 to-white px-4 py-4 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white">
                            <IoSearchOutline size={18} />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-base font-black tracking-tight text-neutral-950 dark:text-white">
                                Ricerca candidato
                            </h3>
                            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                Filtra, seleziona una riga e verifica i dettagli prima della preview.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                            {oppositeUnmatchedType === "fornitore" ? "Report corriere" : "Ordini interni"}
                        </span>
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
                            {rows.length} / {total}
                        </span>
                    </div>
                </div>

                <div className="mt-4 grid gap-2 md:grid-cols-4">
                    <FDInput
                        type="text"
                        radius="md"
                        size="sm"
                        color="light"
                        placeholder="Numero ordine FB..."
                        value={filterOrderNumber}
                        onChange={(e) => setFilterOrderNumber(e?.target?.value ?? "")}
                    />

                    <FDSelect
                        options={agentOptions}
                        radius="md"
                        size="sm"
                        color="light"
                        placeholder="Commerciale"
                        searchable
                        disabled={oppositeUnmatchedType === "fornitore"}
                        value={filterAgentCode || undefined}
                        onChange={(value) => setFilterAgentCode(typeof value === "string" ? value : "")}
                    />
                    <FDSelect
                        options={[...SHIPMENT_COSTS_YEAR_OPTIONS]}
                        clearable={false}
                        radius="md"
                        size="sm"
                        color="light"
                        placeholder="Anno"
                        value={filterYear}
                        onChange={(value) => setFilterYear(typeof value === "string" ? value : DEFAULT_SHIPMENT_COSTS_YEAR)}
                    />

                    <FDSelect
                        options={[...SHIPMENT_COSTS_MONTH_OPTIONS]}
                        radius="md"
                        size="sm"
                        color="light"
                        placeholder="Mese"
                        value={filterMonth || undefined}
                        onChange={(value) => setFilterMonth(typeof value === "string" ? value : "")}
                    />
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-2xl border border-neutral-200 bg-white/80 px-3 py-2 text-xs text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-400">
                    <IoFilterOutline size={16} className="mt-0.5 shrink-0" />
                    <span>
                        Il corriere viene ereditato dall'ordine sorgente:{" "}
                        <b className="text-neutral-900 dark:text-neutral-100">{autoSupplierFilter || "N.D."}</b>.
                    </span>
                </div>
            </div>

            <div className="flex min-h-[420px] max-h-[600px] gap-0">
                <div className="flex-[40%] flex min-h-0 flex-col border-b border-neutral-200 bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-900/20 lg:border-b-0 lg:border-r">
                    <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
                        <div>
                            <p className="text-xs font-black text-neutral-950 dark:text-white">Candidati disponibili</p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Selezione singola</p>
                        </div>
                        {selectedRowKey && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                                <IoCheckmarkCircleOutline size={13} />
                                selezionato
                            </span>
                        )}
                    </div>

                    <div
                        ref={scrollContainerRef}
                        onScroll={handleScroll}
                        className="min-h-0 flex-1 overflow-y-auto p-3"
                        data-tour="shipment-association-candidate-list"
                    >
                        {loading && rows.length === 0 ? (
                            <CandidateSkeleton />
                        ) : rows.length === 0 ? (
                            <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                                <IoInformationCircleOutline size={24} className="mb-2" />
                                Nessun dato trovato
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {rows.map((row, idx) => {
                                    const rowKey = getShipmentRowSelectionKey(row, idx);
                                    const isSelected = selectedRowKey === rowKey;

                                    return (
                                        <button
                                            key={row?._id || rowKey}
                                            type="button"
                                            className={cx(
                                                "w-full rounded-2xl border p-3 text-left transition-all",
                                                isSelected
                                                    ? "border-sky-300 bg-sky-50 shadow-sm ring-2 ring-sky-200/60 dark:border-sky-500/50 dark:bg-sky-500/10 dark:ring-sky-500/20"
                                                    : "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700 dark:hover:bg-neutral-900",
                                            )}
                                            onClick={() => setSelectedRowKey(rowKey)}
                                            data-tour="shipment-association-candidate-pickCandidate"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-black text-neutral-950 dark:text-white">
                                                        {row?.orderNumber || "N/A"}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                                                        {row?.supplier || autoSupplierFilter || "N.D."}
                                                        {row?.competenceMonth ? ` · ${row.competenceMonth}` : ""}
                                                    </p>
                                                </div>
                                                <span
                                                    className={cx(
                                                        "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                                                        isSelected
                                                            ? "border-sky-600 bg-sky-600 text-white"
                                                            : "border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-950",
                                                    )}
                                                >
                                                    {isSelected && <IoCheckmarkCircleOutline size={14} />}
                                                </span>
                                            </div>

                                            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                                                <div>
                                                    <p className="font-bold text-neutral-400">REAL</p>
                                                    <p className="font-black text-neutral-900 dark:text-neutral-100">{toAmount(row?.real)}</p>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-neutral-400">NOLO</p>
                                                    <p className="font-black text-neutral-900 dark:text-neutral-100">{toAmount(row?.nolo)}</p>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-neutral-400">TTRAS</p>
                                                    <p className="font-black text-neutral-900 dark:text-neutral-100">{toAmount(row?.ttras)}</p>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                                {loadingMore && (
                                    <div className="rounded-2xl border border-neutral-200 bg-white p-3 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                                        Caricamento altri dati...
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div data-tour="shipment-association-candidate-details" className="flex-[60%] flex min-h-0 flex-col bg-white dark:bg-neutral-950">
                    <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
                        <div>
                            <p className="text-xs font-black text-neutral-950 dark:text-white">Dettaglio candidato</p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Controllo rapido dei dati selezionati</p>
                        </div>
                        {detailsLoading && (
                            <span className="rounded-full bg-neutral-100 px-2 py-1 text-[10px] font-bold text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
                                caricamento
                            </span>
                        )}
                    </div>

                    {!selectedRowKey ? (
                        <div className="m-3 flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
                            <IoSearchOutline size={26} className="mb-2" />
                            Seleziona una riga per visualizzare il dettaglio.
                        </div>
                    ) : detailsLoading ? (
                        <CandidateSkeleton />
                    ) : detailsError ? (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                            {detailsError}
                        </div>
                    ) : selectedDetails ? (
                        <div className="flex flex-col gap-3 p-3 overflow-y-auto max-h-[530px]">
                            <DetailBlock title="Sintesi" icon={<IoInformationCircleOutline size={15} />}>
                                <KV label="Numero Ordine:" value={toText(selectedDetails.orderNumber)} />
                                <KV label="Corriere:" value={toText(selectedDetails.supplier)} />
                                <KV label="Mese Competenza:" value={toText(selectedDetails.competenceMonth)} />
                            </DetailBlock>

                            {selectedDetails.internalOrder && (
                                <DetailBlock title="Ordine Interno" icon={<IoBusinessOutline size={15} />}>
                                    <KV label="Area Geografica:" value={toText(selectedDetails.internalOrder.areaGeografica)} />
                                    <KV label="Canale Vendita:" value={toText(selectedDetails.internalOrder.canaleVenditaScorte)} />
                                    <KV label="Codice Agente:" value={toText(selectedDetails.internalOrder.codiceAgente)} />
                                    <KV label="Commerciale:" value={toText(selectedDetails.internalOrder.commerciale)} />
                                    <KV label="Codice Cliente:" value={toText(selectedDetails.internalOrder.codiceCliente)} />
                                    <KV label="Ragione Sociale:" value={toText(selectedDetails.internalOrder.ragioneSocialeCliente)} />
                                    <KV label="Provincia Cliente:" value={toText(selectedDetails.internalOrder.provinciaCliente)} />
                                    <KV label="Localita Cliente:" value={toText(selectedDetails.internalOrder.localitaCliente)} />
                                    <KV label="Codice Magazzino:" value={toText(selectedDetails.internalOrder.codiceMagazzino)} />
                                    <KV label="Cod. Modalita Consegna:" value={toText(selectedDetails.internalOrder.codiceModalitaConsegna)} />
                                    <KV label="Cod. Modalita Pagamento:" value={toText(selectedDetails.internalOrder.codiceModalitaPagamento)} />
                                    <KV label="Cod. Modalita Spedizione:" value={toText(selectedDetails.internalOrder.codiceModalitaSpedizione)} />
                                    <KV label="Contrassegno:" value={toYesNo(selectedDetails.internalOrder.contrassegno)} />
                                    <KV label="Valore Contrassegno:" value={toAmount(selectedDetails.internalOrder.valoreContrassegno, "0.00 EUR")} />
                                    <KV label="Tipo Documento:" value={toDocumentType(selectedDetails.internalOrder.tipoDocumento)} />
                                    <KV label="Data Bolla:" value={toText(selectedDetails.internalOrder.dataBolla)} />
                                    <KV label="Numero Bolla:" value={toText(selectedDetails.internalOrder.numeroBolla)} />
                                    <KV label="Data Fattura:" value={toText(selectedDetails.internalOrder.dataFattura)} />
                                    <KV label="Numero Fattura:" value={toText(selectedDetails.internalOrder.numeroFattura)} />
                                    <KV label="Data Ordine:" value={toText(selectedDetails.internalOrder.dataOrdine)} />
                                    <KV label="Sconto Trasporto %:" value={toPercent(selectedDetails.internalOrder.percentualeScontoTrasporto)} />
                                    <KV label="Numero Colli:" value={toText(selectedDetails.internalOrder.colli)} />
                                    <KV label="Peso KG:" value={toText(selectedDetails.internalOrder.pesoKg)} />
                                    <KV label="Volume M3:" value={toText(selectedDetails.internalOrder.volumeM3)} />
                                    <KV label="Corriere:" value={toText(selectedDetails.internalOrder.supplier)} />
                                    <KV label="Nolo:" value={toAmount(selectedDetails.internalOrder.nolo, "0.00 EUR")} />
                                    <KV label="Valore Trasporto:" value={toAmount(selectedDetails.internalOrder.valoreTrasporto, "0.00 EUR")} />
                                    <KV label="Valore Trasp. Intero:" value={toAmount(selectedDetails.internalOrder.valoreTrasportoIntero, "0.00 EUR")} />
                                    <KV label="Valore Trasp. %:" value={toAmount(selectedDetails.internalOrder.valoreTrasportoPercentuale, "0.00 EUR")} />
                                </DetailBlock>
                            )}

                            {!!selectedDetails.normalizedRows?.length && (
                                <DetailBlock title="Report Corriere" icon={<IoReceiptOutline size={15} />}>
                                    <KV label="Numero Fattura Rif.:" value={toText(selectedReport?.normalizedPayload?.invoiceNumber)} />
                                    <KV label="Data Fattura Rif.:" value={toText(selectedReport?.normalizedPayload?.invoiceDate)} />
                                    <KV label="Data Movimento:" value={toText(selectedReport?.normalizedPayload?.metadata?.movementDate)} />
                                    <KV label="Importo Totale:" value={toAmount(selectedReport?.normalizedPayload?.normalizedTotal)} />
                                    <KV label="Fuel Surcharge:" value={toAmountOrText(reportComponents.fuelSurcharge)} />
                                    <KV label="Diritto Assegno:" value={toAmountOrText(reportComponents.dirittoAssegno)} />
                                    <KV label="Importo Varie:" value={toAmountOrText(reportComponents.importoVarie)} />
                                    <KV label="Nolo:" value={toAmountOrText(reportComponents.nolo)} />
                                    <KV label="Giorni Giacenza:" value={toText(reportComponents.giorniGiacenza, "N.D.")} />
                                    <KV label="Costo Giacenza:" value={toAmountOrText(reportComponents.costoGiacenza)} />
                                </DetailBlock>
                            )}
                        </div>
                    ) : (
                        <div className="p-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
                            Nessun dettaglio disponibile per l'ordine selezionato.
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default FindMatchSection
