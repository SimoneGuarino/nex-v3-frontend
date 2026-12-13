import { FDDialog } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { FDSkeleton } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import { useEffect, useMemo, useState } from "react";
import {
    IoBusinessOutline,
    IoCarOutline,
    IoCheckmarkCircleOutline,
    IoCloseOutline,
    IoCubeOutline,
    IoDocumentTextOutline,
    IoInformationCircleOutline,
    IoNewspaperOutline,
    IoPersonOutline,
    IoPricetagOutline,
    IoReceiptOutline,
    IoSwapHorizontalOutline,
} from "react-icons/io5";
import type { FindMatchSelection } from "./FindMatchSection";
import { useShippingCostDetails } from "../../hooks/useShippingCostDetails";
import {
    getReportComponents,
    getSupplierLogo,
    toCurrency,
    toDocumentType,
    toNumber,
    toPercent,
    toText,
    toYesNo,
} from "../../helpers/details";
import DetailsCard, { DetailRow, DetailTone } from "../UI/DetailsCard";
import { AnimatePresence, motion } from "framer-motion";
import { SidePanelShell } from "layouts/quotazioni/sidePanel/SidePanelShell";


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface PreviewSectionProps {
    open: boolean;
    onClose: () => void;
    sourceOrderNumber: string;
    sourceCarrier?: string | null;
    selectedMatch: FindMatchSelection | null;
    lockInteractions: boolean
}

type PreviewTab = "ORDINE" | "REPORT" | "CLIENTE";
type VisualTone = "neutral" | "success" | "danger" | "warning" | "info";


// ——————————————————————————————————————————————————————————
// UTILS
// ——————————————————————————————————————————————————————————
function toCurrencyEuro(value: unknown, fallback = "N.D.") {
    return toCurrency(value, {
        fallback,
        suffix: "€",
    });
}

function getStatusTone(status: string): VisualTone {
    if (status.includes("MATCHED") && !status.includes("UNMATCHED"))
        return "success";
    if (status.includes("PARTIAL")) return "warning";
    if (!status) return "neutral";
    return "danger";
}

function getDiffTone(value: number | null): VisualTone {
    if (value === null) return "neutral";
    return value < 0 ? "danger" : "success";
}

function toneClasses(tone: VisualTone) {
    const map: Record<
        VisualTone,
        { card: string; icon: string; text: string; pill: string }
    > = {
        neutral: {
            card: "border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900/70",
            icon: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
            text: "text-neutral-900 dark:text-neutral-100",
            pill: "border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
        },
        success: {
            card: "border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-950/20",
            icon: "bg-emerald-500 text-white",
            text: "text-emerald-700 dark:text-emerald-300",
            pill: "border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
        },
        danger: {
            card: "border-rose-200 bg-rose-50/70 dark:border-rose-500/25 dark:bg-rose-950/20",
            icon: "bg-rose-500 text-white",
            text: "text-rose-700 dark:text-rose-300",
            pill: "border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
        },
        warning: {
            card: "border-amber-200 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-950/20",
            icon: "bg-amber-500 text-white",
            text: "text-amber-700 dark:text-amber-300",
            pill: "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
        },
        info: {
            card: "border-sky-200 bg-sky-50/70 dark:border-sky-500/25 dark:bg-sky-950/20",
            icon: "bg-sky-500 text-white",
            text: "text-sky-700 dark:text-sky-300",
            pill: "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
        },
    };

    return map[tone];
}


// ——————————————————————————————————————————————————————————
// PRESENTATIONAL COMPONENTS
// ——————————————————————————————————————————————————————————
function StatusBadge({ status }: { status: string }) {
    const classes = toneClasses(getStatusTone(status));

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.12em] ${classes.pill}`}
        >
            {IoCheckmarkCircleOutline({ className: "text-[0.82rem]" })}
            {status || "N.D."}
        </span>
    );
}

function MetricCard({
    label,
    value,
    hint,
    icon,
    tone = "neutral",
}: {
    label: string;
    value: string;
    hint: string;
    icon: any;
    tone?: VisualTone;
}) {
    const classes = toneClasses(tone);

    return (
        <article
            className={`min-w-0 rounded-2xl border p-3 shadow-sm ${classes.card}`}
        >
            <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate text-[0.66rem] font-bold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
                        {label}
                    </p>
                    <p
                        className={`mt-1 truncate text-[1.05rem] font-extrabold leading-none ${classes.text}`}
                    >
                        {value}
                    </p>
                </div>
                <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[0.92rem] ${classes.icon}`}
                >
                    {icon}
                </span>
            </div>
            <p className="mt-2 truncate text-[0.72rem] font-medium text-neutral-500 dark:text-neutral-400">
                {hint}
            </p>
        </article>
    );
}

function DialogHeader({
    status,
    onClose,
}: {
    status: string;
    onClose: () => void;
}) {
    return (
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
            <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 truncate text-base font-extrabold text-neutral-950 dark:text-neutral-50">
                        {IoSwapHorizontalOutline({ className: "text-neutral-500" })}
                        Anteprima associazione
                    </span>
                    <StatusBadge status={status} />
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Simulazione del match tra riga corriere e ordine interno selezionato
                </p>
            </div>
        </div>
    );
}

function TabButton({
    active,
    icon,
    children,
    onClick,
}: {
    active: boolean;
    icon: any;
    children: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${active
                ? "bg-neutral-950 text-white shadow-sm dark:bg-white dark:text-neutral-950"
                : "text-neutral-500 hover:bg-white hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                }`}
        >
            <span className="text-sm">{icon}</span>
            {children}
        </button>
    );
}

function StateBox({ tone, children }: { tone: VisualTone; children: string }) {
    const classes = toneClasses(tone);

    return (
        <div
            className={`rounded-2xl border p-4 text-sm font-medium ${classes.card} ${classes.text}`}
        >
            {children}
        </div>
    );
}

function OrderComparisonCard({
    title,
    order,
    carrier,
    month,
    internalOrder,
    reportOrigin,
}: {
    title: string;
    order: string;
    carrier: string;
    month: string;
    internalOrder: boolean;
    reportOrigin: boolean;
}) {
    return (
        <article className="rounded-2xl border border-neutral-200 bg-white/80 p-3 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/70">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
                        {title}
                    </p>
                    <h4 className="mt-1 truncate text-sm font-extrabold text-neutral-950 dark:text-neutral-50">
                        {order || "N.D."}
                    </h4>
                </div>
                <span
                    className={`rounded-full border px-2 py-1 text-[0.65rem] font-bold uppercase tracking-wide ${internalOrder || reportOrigin
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "border-neutral-200 bg-neutral-100 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                        }`}
                >
                    {internalOrder || reportOrigin ? "dati letti" : "in verifica"}
                </span>
            </div>

            <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400">Corriere</dt>
                    <dd className="font-bold text-neutral-800 dark:text-neutral-100">
                        {carrier || "N.D."}
                    </dd>
                </div>
                <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400">Mese</dt>
                    <dd className="font-bold text-neutral-800 dark:text-neutral-100">
                        {month || "N.D."}
                    </dd>
                </div>
                <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400">
                        Ordine interno
                    </dt>
                    <dd
                        className={
                            internalOrder
                                ? "font-bold text-emerald-600"
                                : "font-bold text-neutral-500"
                        }
                    >
                        {internalOrder ? "Presente" : "Assente"}
                    </dd>
                </div>
                <div className="flex justify-between gap-3">
                    <dt className="text-neutral-500 dark:text-neutral-400">
                        Report corriere
                    </dt>
                    <dd
                        className={
                            reportOrigin
                                ? "font-bold text-emerald-600"
                                : "font-bold text-neutral-500"
                        }
                    >
                        {reportOrigin ? "Presente" : "Assente"}
                    </dd>
                </div>
            </dl>
        </article>
    );
}


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function PreviewSection({
    open,
    onClose,
    sourceOrderNumber,
    sourceCarrier,
    selectedMatch,
    lockInteractions,
}: PreviewSectionProps) {
    const [tab, setTab] = useState<PreviewTab>("ORDINE");
    const sourceOrder = String(sourceOrderNumber ?? "").trim();
    const selectedOrder = String(selectedMatch?.orderNumber ?? "").trim();

    useEffect(() => {
        if (open) setTab("ORDINE");
    }, [open, sourceOrder, selectedOrder]);

    const {
        details: sourceDetails,
        loading: sourceLoading,
        error: sourceError,
    } = useShippingCostDetails({
        enabled: open && Boolean(sourceOrder && selectedOrder),
        orderNumber: sourceOrder,
        supplier: String(sourceCarrier ?? "").trim() || undefined,
        notifyOnError: false,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dell'anteprima ordine. Per favore contatta un tecnico.",
    });

    const {
        details: selectedDetails,
        loading: selectedLoading,
        error: selectedError,
    } = useShippingCostDetails({
        enabled: open && Boolean(sourceOrder && selectedOrder),
        orderNumber: selectedOrder,
        supplier: String(selectedMatch?.supplier ?? "").trim() || undefined,
        competenceMonth:
            String(selectedMatch?.competenceMonth ?? "").trim() || undefined,
        notifyOnError: false,
        fallbackErrorMessage:
            "Sembra che ci sia stato un problema nel recupero dell'anteprima ordine. Per favore contatta un tecnico.",
    });

    const previewError = sourceError || selectedError;

    useEffect(() => {
        if (!previewError) return;
        enqueueSnackbar(previewError, { title: "Ops..", type: "error" });
    }, [previewError]);

    const hasSourceInternal = Boolean(sourceDetails?.internalOrder);
    const hasSelectedInternal = Boolean(selectedDetails?.internalOrder);
    const hasSourceReport = (sourceDetails?.normalizedRows?.length ?? 0) > 0;
    const hasSelectedReport = (selectedDetails?.normalizedRows?.length ?? 0) > 0;

    const detailsWithInternal = useMemo(() => {
        if (sourceDetails?.internalOrder) return sourceDetails;
        if (selectedDetails?.internalOrder) return selectedDetails;
        return null;
    }, [selectedDetails, sourceDetails]);

    const detailsWithReport = useMemo(() => {
        if ((sourceDetails?.normalizedRows?.length ?? 0) > 0) return sourceDetails;
        if ((selectedDetails?.normalizedRows?.length ?? 0) > 0)
            return selectedDetails;
        return null;
    }, [selectedDetails, sourceDetails]);

    const internalOrder = detailsWithInternal?.internalOrder ?? null;
    const report = detailsWithReport?.normalizedRows?.[0] as any;
    const components = useMemo(
        () => getReportComponents(detailsWithReport),
        [detailsWithReport],
    );

    const hasInternal = Boolean(internalOrder);
    const hasReport = (detailsWithReport?.normalizedRows?.length ?? 0) > 0;

    const previewMatchStatus =
        hasInternal && hasReport
            ? "MATCHED PREVIEW"
            : hasInternal || hasReport
                ? "PARTIAL PREVIEW"
                : "UNMATCHED";
    const statusTone: DetailTone =
        hasInternal && hasReport
            ? "success"
            : hasInternal || hasReport
                ? "neutral"
                : "danger";

    const realValue = useMemo(() => {
        const reconciliationReal = toNumber(
            detailsWithReport?.reconciliation?.real,
        );
        if (reconciliationReal !== null) return reconciliationReal;
        return toNumber(report?.normalizedPayload?.normalizedTotal);
    }, [
        detailsWithReport?.reconciliation?.real,
        report?.normalizedPayload?.normalizedTotal,
    ]);

    const transportValue = useMemo(
        () => toNumber(internalOrder?.valoreTrasporto),
        [internalOrder?.valoreTrasporto],
    );

    const noloValue = useMemo(() => {
        const fromRecon = toNumber(detailsWithReport?.reconciliation?.nolo);
        if (fromRecon !== null) return fromRecon;
        return toNumber(components.nolo ?? internalOrder?.nolo);
    }, [
        components.nolo,
        detailsWithReport?.reconciliation?.nolo,
        internalOrder?.nolo,
    ]);

    const ttrasValue = useMemo(() => {
        const fromRecon = toNumber(detailsWithReport?.reconciliation?.ttras);
        if (fromRecon !== null) return fromRecon;
        return transportValue;
    }, [detailsWithReport?.reconciliation?.ttras, transportValue]);

    const diffValue = useMemo(() => {
        if (realValue === null || transportValue === null) return null;
        return transportValue - realValue;
    }, [transportValue, realValue]);

    const diffTone: DetailTone =
        diffValue === null ? "neutral" : diffValue < 0 ? "danger" : "success";

    const supplierCode = String(
        internalOrder?.supplier ??
        detailsWithReport?.supplier ??
        sourceCarrier ??
        selectedMatch?.supplier ??
        "",
    )
        .trim()
        .toUpperCase();
    const logoSrc = getSupplierLogo(supplierCode || undefined);

    const orderRowsBase: DetailRow[] = [
        {
            label: "Tipo Documento",
            value: toDocumentType(internalOrder?.tipoDocumento),
        },
        { label: "Data Ordine", value: toText(internalOrder?.dataOrdine) },
        { label: "Data Bolla", value: toText(internalOrder?.dataBolla) },
        { label: "Numero Bolla", value: toText(internalOrder?.numeroBolla) },
        { label: "Data Fattura", value: toText(internalOrder?.dataFattura) },
        { label: "Numero Fattura", value: toText(internalOrder?.numeroFattura) },
    ];

    const orderRowsLogistics: DetailRow[] = [
        {
            label: "Codice Magazzino",
            value: toText(internalOrder?.codiceMagazzino),
        },
        {
            label: "Modalita Consegna",
            value: toText(internalOrder?.codiceModalitaConsegna),
        },
        {
            label: "Modalita Pagamento",
            value: toText(internalOrder?.codiceModalitaPagamento),
        },
        {
            label: "Modalita Spedizione",
            value: toText(internalOrder?.codiceModalitaSpedizione),
        },
        { label: "Contrassegno", value: toYesNo(internalOrder?.contrassegno) },
        {
            label: "Valore Contrassegno",
            value: toCurrencyEuro(internalOrder?.valoreContrassegno, "0€"),
        },
        { label: "Numero Colli", value: toText(internalOrder?.colli) },
        { label: "Peso in KG", value: toText(internalOrder?.pesoKg) },
        { label: "Volume in M3", value: toText(internalOrder?.volumeM3) },
    ];

    const orderRowsEconomic: DetailRow[] = [
        { label: "Valore Nolo", value: toCurrencyEuro(internalOrder?.nolo, "0€") },
        {
            label: "Valore Trasporto",
            value: toCurrencyEuro(internalOrder?.valoreTrasporto, "0€"),
        },
        {
            label: "Valore Trasporto Intero",
            value: toCurrencyEuro(internalOrder?.valoreTrasportoIntero, "0€"),
        },
        {
            label: "Valore Trasporto %",
            value: toCurrencyEuro(internalOrder?.valoreTrasportoPercentuale, "0€"),
        },
        {
            label: "Sconto Trasporto",
            value: toPercent(internalOrder?.percentualeScontoTrasporto),
        },
    ];

    const reportRowsInvoice: DetailRow[] = [
        {
            label: "Numero Fattura Rif.",
            value: toText(report?.normalizedPayload?.invoiceNumber),
        },
        {
            label: "Data Fattura Rif.",
            value: toText(report?.normalizedPayload?.invoiceDate),
        },
        {
            label: "Data Movimento",
            value: toText(report?.normalizedPayload?.metadata?.movementDate),
        },
        {
            label: "Importo Totale",
            value: toCurrencyEuro(report?.normalizedPayload?.normalizedTotal),
        },
    ];

    const reportRowsComponents: DetailRow[] = [
        {
            label: "Fuel Surcharge",
            value: toCurrencyEuro(components.fuelSurcharge, "N.D."),
        },
        {
            label: "Diritto Assegno",
            value: toCurrencyEuro(components.dirittoAssegno, "N.D."),
        },
        {
            label: "Importo Varie",
            value: toCurrencyEuro(components.importoVarie, "N.D."),
        },
        { label: "Nolo", value: toCurrencyEuro(components.nolo, "N.D.") },
        {
            label: "Giorni Giacenza",
            value: toText(components.giorniGiacenza, "N.D."),
        },
        {
            label: "Costo Giacenza",
            value: toCurrencyEuro(components.costoGiacenza, "N.D."),
        },
    ];

    const reportRowsRecon: DetailRow[] = [
        { label: "Stato Match", value: previewMatchStatus, tone: statusTone },
        { label: "Costo Reale", value: toCurrencyEuro(realValue, "/") },
        { label: "Nolo", value: toCurrencyEuro(noloValue, "/") },
        { label: "Trasporto (TTras)", value: toCurrencyEuro(ttrasValue, "/") },
        {
            label: "Differenza FT",
            value: toCurrencyEuro(diffValue, "0€"),
            tone: diffTone,
        },
    ];

    const customerRowsIdentity: DetailRow[] = [
        { label: "Codice Cliente", value: toText(internalOrder?.codiceCliente) },
        {
            label: "Ragione Sociale",
            value: toText(internalOrder?.ragioneSocialeCliente),
        },
        {
            label: "Localita Cliente",
            value: toText(internalOrder?.localitaCliente),
        },
        {
            label: "Provincia Cliente",
            value: toText(internalOrder?.provinciaCliente),
        },
        { label: "Area Geografica", value: toText(internalOrder?.areaGeografica) },
        {
            label: "Canale Vendita",
            value: toText(internalOrder?.canaleVenditaScorte),
        },
    ];

    const customerRowsCommercial: DetailRow[] = [
        { label: "Commerciale", value: toText(internalOrder?.commerciale) },
        { label: "Codice Agente", value: toText(internalOrder?.codiceAgente) },
        {
            label: "Descrizione Agente",
            value: toText(internalOrder?.descrizioneAgente, "N.D."),
        },
        {
            label: "Corriere",
            value: toText(internalOrder?.supplier ?? supplierCode),
        },
        {
            label: "Numero Ordine",
            value: toText(detailsWithInternal?.orderNumber ?? selectedOrder),
        },
        {
            label: "Mese Competenza",
            value: toText(
                detailsWithInternal?.competenceMonth ?? selectedMatch?.competenceMonth,
            ),
        },
    ];

    function renderBottomContent() {
        if (!sourceOrder || !selectedOrder) {
            return (
                <StateBox tone="neutral">
                    Seleziona un ordine dalla lista per visualizzare l'anteprima.
                </StateBox>
            );
        }

        if (sourceLoading || selectedLoading) {
            return (
                <div className="space-y-3">
                    <FDSkeleton className="h-28 w-full rounded-2xl" />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <FDSkeleton className="h-56 w-full rounded-2xl" />
                        <FDSkeleton className="h-56 w-full rounded-2xl" />
                    </div>
                </div>
            );
        }

        if (previewError) return <StateBox tone="danger">{previewError}</StateBox>;

        if (!sourceDetails || !selectedDetails) {
            return (
                <StateBox tone="neutral">
                    Nessun dato disponibile per l'anteprima.
                </StateBox>
            );
        }

        if (tab === "ORDINE") {
            return (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <DetailsCard
                        icon={IoDocumentTextOutline({})}
                        title="Dettagli Documento"
                        subtitle="Date e riferimenti amministrativi"
                        rows={orderRowsBase}
                    />
                    <DetailsCard
                        icon={IoCarOutline({})}
                        title="Dettagli Spedizione"
                        subtitle="Parametri logistici della consegna"
                        rows={orderRowsLogistics}
                    />
                    <div className="md:col-span-2">
                        <DetailsCard
                            icon={IoPricetagOutline({})}
                            title="Valori Economici"
                            subtitle="Importi di trasporto lato ordine interno"
                            rows={orderRowsEconomic}
                        />
                    </div>
                </div>
            );
        }

        if (tab === "REPORT") {
            return (
                <div className="grid grid-cols-1 gap-3">
                    <DetailsCard
                        icon={IoReceiptOutline({})}
                        title="Fattura Corriere"
                        subtitle="Dati principali dal report normalizzato"
                        rows={reportRowsInvoice}
                    />
                    <DetailsCard
                        icon={IoCubeOutline({})}
                        title="Componenti Costo"
                        subtitle="Breakdown delle voci di addebito"
                        rows={reportRowsComponents}
                    />
                    <DetailsCard
                        icon={IoNewspaperOutline({})}
                        title="Esito Riconciliazione Preview"
                        subtitle="Simulazione del risultato post-associazione"
                        rows={reportRowsRecon}
                    />
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <DetailsCard
                    icon={IoBusinessOutline({})}
                    title="Anagrafica Cliente"
                    subtitle="Identificativi e contesto territoriale"
                    rows={customerRowsIdentity}
                />
                <DetailsCard
                    icon={IoPersonOutline({})}
                    title="Rete Commerciale"
                    subtitle="Referenti e ownership ordine"
                    rows={customerRowsCommercial}
                />
            </div>
        );
    }

    const isLoading = sourceLoading || selectedLoading;
    const sourceCarrierLabel = String(sourceCarrier ?? supplierCode ?? "")
        .trim()
        .toUpperCase();
    const selectedCarrierLabel = String(
        selectedMatch?.supplier ?? supplierCode ?? "",
    )
        .trim()
        .toUpperCase();


    // ——————————————————————————————————————————————————————————
    // RENDER
    // ——————————————————————————————————————————————————————————
    return (

        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        className="fixed inset-0 z-[1700] bg-black/45 dark:bg-black/60"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.16 } }}
                        exit={{ opacity: 0, transition: { duration: 0.16 } }}
                        onClick={onClose}
                    />

                    <div className="fixed inset-0 z-[1700] pointer-events-none flex justify-end" role="dialog" aria-modal="true">
                        <div className="relative ml-auto h-full w-full max-w-[95vw] lg:max-w-5xl xl:max-w-6xl pointer-events-none">
                            <div
                                className="absolute inset-y-0 right-0 z-20 w-full pointer-events-auto"
                                onClick={(event) => event.stopPropagation()}
                                data-tour="shipment-association-preview-details"
                            >
                                <SidePanelShell
                                    title={<DialogHeader status={previewMatchStatus} onClose={onClose} />}
                                    onClose={onClose}
                                    closeDisabled={lockInteractions}
                                >
                                    <div className="flex min-h-0 flex-col gap-4 overflow-hidden">
                                        <section className="rounded-3xl border border-neutral-200 bg-gradient-to-br from-white via-slate-50 to-emerald-50/60 p-4 shadow-sm dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-emerald-950/20">
                                            <div className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] gap-4">
                                                <div className="grid h-[4.5rem] w-[4.5rem] place-items-center overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-800">
                                                    {logoSrc ? (
                                                        <img
                                                            src={logoSrc}
                                                            alt={`Logo ${supplierCode || "corriere"}`}
                                                            className="h-full w-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <FDSkeleton className="h-full w-full" />
                                                    )}
                                                </div>

                                                <div className="min-w-0 self-center">
                                                    <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
                                                        Anteprima post match
                                                    </p>
                                                    <h3 className="mt-1 truncate text-lg font-extrabold text-neutral-950 dark:text-neutral-50">
                                                        {selectedOrder || "Ordine non selezionato"}
                                                    </h3>
                                                    <p className="mt-1 truncate text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                                                        Verifica comparativa tra ordine aperto e ordine selezionato
                                                        prima della conferma definitiva
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                                <MetricCard
                                                    label="Nolo"
                                                    value={toCurrencyEuro(noloValue, "0€")}
                                                    hint="ordine interno"
                                                    icon={IoCarOutline({})}
                                                    tone="info"
                                                />
                                                <MetricCard
                                                    label="Costo reale"
                                                    value={toCurrencyEuro(realValue, "/")}
                                                    hint="fattura corriere"
                                                    icon={IoReceiptOutline({})}
                                                    tone="neutral"
                                                />
                                                <MetricCard
                                                    label="Trasporto"
                                                    value={toCurrencyEuro(ttrasValue, "0€")}
                                                    hint="addebito cliente"
                                                    icon={IoPricetagOutline({})}
                                                    tone="warning"
                                                />
                                                <MetricCard
                                                    label="Differenza"
                                                    value={toCurrencyEuro(diffValue, "0€")}
                                                    hint={
                                                        diffValue !== null && diffValue < 0
                                                            ? "costo sopra fatt."
                                                            : "margine positivo"
                                                    }
                                                    icon={IoInformationCircleOutline({})}
                                                    tone={getDiffTone(diffValue)}
                                                />
                                            </div>
                                        </section>

                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                            <OrderComparisonCard
                                                title="Ordine aperto"
                                                order={sourceOrder}
                                                carrier={sourceCarrierLabel}
                                                month={toText(
                                                    sourceDetails?.competenceMonth,
                                                    selectedMatch?.competenceMonth ?? "N.D.",
                                                )}
                                                internalOrder={hasSourceInternal}
                                                reportOrigin={hasSourceReport}
                                            />
                                            <OrderComparisonCard
                                                title="Ordine selezionato"
                                                order={selectedOrder}
                                                carrier={selectedCarrierLabel}
                                                month={toText(
                                                    selectedMatch?.competenceMonth,
                                                    selectedDetails?.competenceMonth ?? "N.D.",
                                                )}
                                                internalOrder={hasSelectedInternal}
                                                reportOrigin={hasSelectedReport}
                                            />
                                        </div>

                                        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-2 dark:border-neutral-700 dark:bg-neutral-900/70">
                                            <div className="flex min-w-0 flex-wrap gap-1">
                                                <TabButton
                                                    active={tab === "ORDINE"}
                                                    icon={IoDocumentTextOutline({})}
                                                    onClick={() => setTab("ORDINE")}
                                                >
                                                    Ordine
                                                </TabButton>
                                                <TabButton
                                                    active={tab === "REPORT"}
                                                    icon={IoNewspaperOutline({})}
                                                    onClick={() => setTab("REPORT")}
                                                >
                                                    Report
                                                </TabButton>
                                                <TabButton
                                                    active={tab === "CLIENTE"}
                                                    icon={IoPersonOutline({})}
                                                    onClick={() => setTab("CLIENTE")}
                                                >
                                                    Cliente
                                                </TabButton>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 text-[0.68rem] font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                                <span className="rounded-full border border-neutral-200 bg-white px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800">
                                                    Simulazione
                                                </span>
                                                <span className="rounded-full border border-neutral-200 bg-white px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800">
                                                    {isLoading ? "Caricamento" : "Read-only"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-gutter:stable]">
                                            {renderBottomContent()}
                                        </div>
                                    </div>
                                </SidePanelShell>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}

export default PreviewSection;
