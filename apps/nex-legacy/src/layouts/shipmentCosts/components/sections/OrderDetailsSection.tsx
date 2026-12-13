import { FDBox } from "@nex/fd-ui";
import KV from "../UI/KeyValue";
import { useShippingCostDetails } from "../../hooks/useShippingCostDetails";
import {
    getReportComponents,
    toDocumentType,
    toNumber,
    toPercent,
    toText,
    toYesNo,
} from "../../helpers/details";
import {
    IoBusinessOutline,
    IoCarOutline,
    IoCubeOutline,
    IoDocumentTextOutline,
    IoInformationCircleOutline,
    IoReceiptOutline,
} from "react-icons/io5";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface OrderDetailsSectionProps {
    unmatchedType: "fornitore" | "interno" | undefined;
    orderNumber: string;
    openAssociationPanel: boolean;
}


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function cx(...classes: Array<string | false | null | undefined>) {
    return classes.filter(Boolean).join(" ");
}

/**
 * converte un valore a un numero con massimo 2 decimali, in seguito viene convertito a stringa e aggiunto "€" alla fine
 * @param value 
 * @param fallback 
 * @returns 
 */
function toLegacyEuro(value: unknown, fallback: string): string {
    const parsed = toNumber(value);
    if (parsed === null) return fallback;
    return `${parsed.toFixed(2)}€`;
}

function InfoPill({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "blue" | "amber" }) {
    return (
        <div
            className={cx(
                "rounded-2xl border px-3 py-2",
                tone === "neutral" && "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950",
                tone === "blue" && "border-sky-200 bg-sky-50 dark:border-sky-500/25 dark:bg-sky-500/10",
                tone === "amber" && "border-amber-200 bg-amber-50 dark:border-amber-500/25 dark:bg-amber-500/10",
            )}
        >
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-neutral-400">{label}</p>
            <p className="mt-1 truncate text-sm font-black text-neutral-950 dark:text-white">{value}</p>
        </div>
    );
}

function DetailGroup({
    title,
    subtitle,
    icon,
    children,
}: {
    title: string;
    subtitle?: string;
    icon: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="mb-3 flex items-start gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                    {icon}
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-black text-neutral-950 dark:text-white">{title}</p>
                    {subtitle && <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{subtitle}</p>}
                </div>
            </div>
            <div className="flex flex-col gap-1 text-xs">{children}</div>
        </div>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function OrderDetailsSection({ unmatchedType, orderNumber, openAssociationPanel }: OrderDetailsSectionProps) {
    /**
     * recupera i dettagli dell'ordine
     */
    const { details } = useShippingCostDetails({
        enabled: openAssociationPanel,
        orderNumber,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero del dettaglio ordine. Per favore contatta un tecnico.",
    });

    const report = details?.normalizedRows?.[0] as any;
    const component = getReportComponents(details);//restituisce i campi normalizzati per facile accesso

    const isSupplierUnmatched = unmatchedType === "fornitore";
    const isInternalUnmatched = unmatchedType === "interno";

    return (
        <section data-tour="shipment-association-details" className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="border-b border-neutral-200 bg-gradient-to-r from-slate-50 to-white px-4 py-4 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
                                {isSupplierUnmatched ? <IoReceiptOutline size={18} /> : <IoDocumentTextOutline size={18} />}
                            </span>
                            <div>
                                <h2 className="text-base font-black tracking-tight text-neutral-950 dark:text-white">
                                    Dettaglio ordine sorgente
                                </h2>
                                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                    Dati letti per guidare la riconciliazione manuale.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                            {isSupplierUnmatched ? "Report corriere" : isInternalUnmatched ? "Ordine interno" : "N.D."}
                        </span>
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
                            {orderNumber || "N.D."}
                        </span>
                    </div>
                </div>

                {isSupplierUnmatched && (
                    <div className="mt-4 grid gap-2 sm:grid-cols-4">
                        <InfoPill label="Fattura rif." value={toText(report?.normalizedPayload?.invoiceNumber)} tone="blue" />
                        <InfoPill label="Data fattura" value={toText(report?.normalizedPayload?.invoiceDate)} />
                        <InfoPill label="Movimento" value={toText(report?.normalizedPayload?.metadata?.movementDate)} />
                        <InfoPill label="Importo totale" value={toLegacyEuro(report?.normalizedPayload?.normalizedTotal, "/")} tone="amber" />
                    </div>
                )}

                {isInternalUnmatched && (
                    <div className="mt-4 grid gap-2 sm:grid-cols-4">
                        <InfoPill label="Cliente" value={toText(details?.internalOrder?.codiceCliente)} tone="blue" />
                        <InfoPill label="Commerciale" value={toText(details?.internalOrder?.commerciale)} />
                        <InfoPill label="Corriere" value={toText(details?.internalOrder?.supplier)} />
                        <InfoPill label="Trasporto" value={toLegacyEuro(details?.internalOrder?.valoreTrasporto, "0€")} tone="amber" />
                    </div>
                )}
            </div>

            <div className="p-4">
                {isSupplierUnmatched ? (
                    <div className="grid gap-3 md:grid-cols-2">
                        <DetailGroup
                            title="Documento fornitore"
                            subtitle="Riferimenti fattura e movimento"
                            icon={<IoReceiptOutline size={16} />}
                        >
                            <KV label="Numero Fattura di Riferimento:" value={toText(report?.normalizedPayload?.invoiceNumber)} />
                            <KV label="Data Fattura di Riferimento:" value={toText(report?.normalizedPayload?.invoiceDate)} />
                            <KV label="Data Movimento:" value={toText(report?.normalizedPayload?.metadata?.movementDate)} />
                            <KV label="Importo Totale:" value={toLegacyEuro(report?.normalizedPayload?.normalizedTotal, "/")} />
                        </DetailGroup>

                        <DetailGroup
                            title="Componenti costo"
                            subtitle="Dettaglio economico normalizzato"
                            icon={<IoCarOutline size={16} />}
                        >
                            <KV label="Fuel Surcharge:" value={toLegacyEuro(component.fuelSurcharge, "N.D.")} />
                            <KV label="Diritto Assegno:" value={toLegacyEuro(component.dirittoAssegno, "N.D.")} />
                            <KV label="Importo Varie:" value={toLegacyEuro(component.importoVarie, "N.D.")} />
                            <KV label="Nolo:" value={toLegacyEuro(component.nolo, "N.D.")} />
                            <KV label="Giorni di Giacenza:" value={toText(component.giorniGiacenza, "N.D.")} />
                            <KV label="Costo Giacenza:" value={toLegacyEuro(component.costoGiacenza, "N.D.")} />
                        </DetailGroup>
                    </div>
                ) : isInternalUnmatched ? (
                    <div className="grid gap-3 md:grid-cols-3">
                        <DetailGroup
                            title="Cliente"
                            subtitle="Anagrafica commerciale"
                            icon={<IoBusinessOutline size={16} />}
                        >
                            <KV label="Area Geografica:" value={toText(details?.internalOrder?.areaGeografica)} />
                            <KV label="Canale Vendita:" value={toText(details?.internalOrder?.canaleVenditaScorte)} />
                            <KV label="Codice Agente:" value={toText(details?.internalOrder?.codiceAgente)} />
                            <KV label="Commerciale:" value={toText(details?.internalOrder?.commerciale)} />
                            <KV label="Codice Cliente:" value={toText(details?.internalOrder?.codiceCliente)} />
                            <KV label="Ragione Sociale:" value={toText(details?.internalOrder?.ragioneSocialeCliente)} />
                            <KV label="Provincia Cliente:" value={toText(details?.internalOrder?.provinciaCliente)} />
                            <KV label="Localita Cliente:" value={toText(details?.internalOrder?.localitaCliente)} />
                        </DetailGroup>

                        <DetailGroup
                            title="Spedizione"
                            subtitle="Dati logistici ordine"
                            icon={<IoCubeOutline size={16} />}
                        >
                            <KV label="Codice Magazzino:" value={toText(details?.internalOrder?.codiceMagazzino)} />
                            <KV label="Codice Modalita Consegna:" value={toText(details?.internalOrder?.codiceModalitaConsegna)} />
                            <KV label="Codice Modalita Pagamento:" value={toText(details?.internalOrder?.codiceModalitaPagamento)} />
                            <KV label="Codice Modalita Spedizione:" value={toText(details?.internalOrder?.codiceModalitaSpedizione)} />
                            <KV label="Contrassegno:" value={toYesNo(details?.internalOrder?.contrassegno)} />
                            <KV label="Valore Contrassegno:" value={toLegacyEuro(details?.internalOrder?.valoreContrassegno, "0€")} />
                            <KV label="Numero di Colli:" value={toText(details?.internalOrder?.colli)} />
                            <KV label="Peso in KG:" value={toText(details?.internalOrder?.pesoKg)} />
                            <KV label="Volume in M3:" value={toText(details?.internalOrder?.volumeM3)} />
                        </DetailGroup>

                        <DetailGroup
                            title="Documento e valori"
                            subtitle="Dati amministrativi"
                            icon={<IoDocumentTextOutline size={16} />}
                        >
                            <KV label="Tipo Documento:" value={toDocumentType(details?.internalOrder?.tipoDocumento)} />
                            <KV label="Data Bolla:" value={toText(details?.internalOrder?.dataBolla)} />
                            <KV label="Numero Bolla:" value={toText(details?.internalOrder?.numeroBolla)} />
                            <KV label="Data Fattura:" value={toText(details?.internalOrder?.dataFattura)} />
                            <KV label="Numero Fattura:" value={toText(details?.internalOrder?.numeroFattura)} />
                            <KV label="Data Ordine:" value={toText(details?.internalOrder?.dataOrdine)} />
                            <KV label="Percentuale Sconto Trasporto:" value={toPercent(details?.internalOrder?.percentualeScontoTrasporto)} />
                            <KV label="Corriere:" value={toText(details?.internalOrder?.supplier)} />
                            <KV label="Valore Nolo:" value={toLegacyEuro(details?.internalOrder?.nolo, "0€")} />
                            <KV label="Valore Trasporto:" value={toLegacyEuro(details?.internalOrder?.valoreTrasporto, "0€")} />
                            <KV label="Valore Trasporto Intero:" value={toLegacyEuro(details?.internalOrder?.valoreTrasportoIntero, "0€")} />
                            <KV label="Valore Trasporto Percentuale:" value={toLegacyEuro(details?.internalOrder?.valoreTrasportoPercentuale, "0€")} />
                        </DetailGroup>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-5 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
                        <div className="flex gap-3">
                            <IoInformationCircleOutline size={20} className="shrink-0" />
                            <span>
                                Nessun dettaglio trovato. Prova a contattare il supporto tecnico a{" "}
                                <a href="mailto:helpdesk@focelda.it" className="font-bold text-blue-500 hover:underline">
                                    helpdesk@focelda.it
                                </a>
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

export default OrderDetailsSection;
