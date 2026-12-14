import { FDDialog } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { useMemo, useState } from "react";
import {
  IoBusinessOutline,
  IoCarOutline,
  IoCheckmarkCircleOutline,
  IoCloseOutline,
  IoCubeOutline,
  // IoCreateOutline identifica l'audit della compilazione monetaria manuale.
  IoCreateOutline,
  IoDocumentTextOutline,
  IoInformationCircleOutline,
  IoNewspaperOutline,
  IoPersonOutline,
  IoPricetagOutline,
  IoReceiptOutline,
} from "react-icons/io5";
import { FDButton } from "@nex/fd-ui";
import { CustomersPanel } from "components/UI/panels/customersPanel";
import { FDSkeleton } from "@nex/fd-ui";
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
import { TabKey } from "layouts/shipmentCosts";
import { useUserContext } from "context/UserContext";
import { formatISODateWithoutTimezone } from "utils/date/getDate";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface OrderDetailsPanelProp {
  open: boolean;
  setOpen: (nextOpen: boolean) => void;
  orderNumber: string;
  detailTab: TabKey;
  setDetailTab: (detailTab: TabKey) => void
}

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

// toItalianDateTime presenta il timestamp audit nel fuso e nel formato dell'utente.
function toItalianDateTime(value: unknown): string {
  // Un timestamp assente non viene sostituito con una data inventata.
  if (!value) return "N.D.";
  // Date accetta sia stringhe ISO sia istanze ricevute dal read model.
  const parsed = new Date(value as string | Date);
  // Un valore non interpretabile resta esplicitamente non disponibile.
  if (Number.isNaN(parsed.getTime())) return "N.D.";
  // Il formato include data e ora come richiesto dai dettagli Matched.
  return new Intl.DateTimeFormat("it-IT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

function getMatchTone(status: string): VisualTone {
  if (status === "MATCHED") return "success";
  if (status === "PARTIAL") return "warning";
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
      card: "nex-op-border nex-op-panel-surface",
      icon: "nex-op-panel-subtle nex-op-secondary",
      text: "nex-op-text",
      pill: "nex-op-border nex-op-panel-subtle nex-op-secondary",
    },
    success: {
      card: "nex-op-product-success-border nex-op-product-success-bg",
      icon: "nex-op-product-success-fill",
      text: "nex-op-product-success-text",
      pill: "nex-op-product-success-border nex-op-product-success-bg nex-op-product-success-text",
    },
    danger: {
      card: "nex-op-product-danger-border nex-op-product-danger-bg",
      icon: "nex-op-product-danger-fill",
      text: "nex-op-product-danger-text",
      pill: "nex-op-product-danger-border nex-op-product-danger-bg nex-op-product-danger-text",
    },
    warning: {
      card: "nex-op-product-warning-border nex-op-product-warning-bg",
      icon: "nex-op-product-warning-fill",
      text: "nex-op-product-warning-text",
      pill: "nex-op-product-warning-border nex-op-product-warning-bg nex-op-product-warning-text",
    },
    info: {
      card: "nex-op-product-info-border nex-op-product-info-bg",
      icon: "nex-op-product-info-fill",
      text: "nex-op-product-info-text",
      pill: "nex-op-product-info-border nex-op-product-info-bg nex-op-product-info-text",
    },
  };

  return map[tone];
}

function normalizeStatus(status: string) {
  return status || "N.D.";
}

// ——————————————————————————————————————————————————————————
// PRESENTATIONAL COMPONENTS
// ——————————————————————————————————————————————————————————
function StatusBadge({ status }: { status: string }) {
  const classes = toneClasses(getMatchTone(status));

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.12em] ${classes.pill}`}
    >
      {IoCheckmarkCircleOutline({ className: "text-[0.82rem]" })}
      {normalizeStatus(status)}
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
          <p className="min-h-8 text-[0.66rem] font-bold uppercase leading-4 tracking-[0.18em] nex-op-muted">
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
      <p className="mt-2 truncate text-[0.72rem] font-medium nex-op-muted">
        {hint}
      </p>
    </article>
  );
}

function DialogHeader({
  orderNumber,
  status,
  onClose,
}: {
  orderNumber: string;
  status: string;
  onClose: () => void;
}) {
  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-base font-extrabold nex-op-text">
            Ordine {orderNumber}
          </span>
          <StatusBadge status={status} />
        </div>
        <p className="mt-0.5 truncate text-xs font-medium nex-op-muted">
          Dettaglio logistico, riconciliazione corriere e informazioni cliente
        </p>
      </div>
      <FDIconButton
        icon={IoCloseOutline({})}
        onClick={onClose}
        variant="danger"
        size="medium"
        rounded="full"
        ariaLabel="Chiudi dettaglio ordine"
        className="shrink-0"
        dataTour="shipment-orderDetails-close"
      />
    </div>
  );
}

function TabButton({
  active,
  icon,
  children,
  onClick,
  dataTour,
}: {
  active: boolean;
  icon: any;
  children: string;
  onClick: () => void;
  dataTour?: string
}) {
  return (
    <button
      data-tour={dataTour}
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${active
        ? "nex-op-neg-submit shadow-sm"
        : "nex-op-muted nex-op-hover nex-op-hover-text"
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

function ExpandableText({ text, limit = 100 }: { text: string; limit?: number }) {
  const [expanded, setExpanded] = useState(false);
  const shouldCollapse = text.length > limit;
  const displayedText = shouldCollapse && !expanded
    ? `${text.slice(0, limit).trimEnd()}…`
    : text;

  return (
    <div className="min-w-0 max-w-full">
      <p className="whitespace-pre-wrap break-words text-left leading-5">
        {displayedText}
      </p>
      {shouldCollapse && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="mt-1 text-xs font-bold nex-op-product-info-text hover:underline focus:outline-none focus-visible:ring-2 nex-op-ship-focus focus-visible:ring-offset-2"
        >
          {expanded ? "Riduci" : "Leggi tutto"}
        </button>
      )}
    </div>
  );
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
export function OrderDetailsPanel({
  open,
  setOpen,
  orderNumber,
  detailTab,
  setDetailTab
}: OrderDetailsPanelProp) {

  const [userContext] = useUserContext();
  const [openSchedaCliente, setOpenSchedaCliente] = useState(false);
  // Il correlation ID è un riferimento tecnico di troubleshooting e resta visibile solo ai Dev.
  const isDev = String(userContext?.details?.ruolo ?? "").trim().toLowerCase() === "dev";

  const { details, loading, error } = useShippingCostDetails({
    enabled: open,
    orderNumber,
    fallbackErrorMessage:
      "Sembra che ci sia stato un problema nel recupero del dettaglio ordine. Per favore contatta un tecnico.",
  });

  const report = details?.normalizedRows?.[0] as any;
  const component = useMemo(() => getReportComponents(details), [details]);
  const supplierCode = String(
    details?.internalOrder?.supplier ?? details?.supplier ?? "",
  )
    .trim()
    .toUpperCase();
  const logoSrc = getSupplierLogo(supplierCode || undefined);
  const matchStatus = String(details?.matchStatus ?? "")
    .trim()
    .toUpperCase();
  const diffValue = toNumber(details?.reconciliation?.diffFt);
  const diffTone: DetailTone =
    diffValue === null ? "neutral" : diffValue < 0 ? "danger" : "success";
  const statusTone: DetailTone =
    matchStatus === "MATCHED"
      ? "success"
      : matchStatus === "PARTIAL"
        ? "neutral"
        : "danger";

  const orderRowsBase: DetailRow[] = [
    {
      label: "Tipo Documento",
      value: toDocumentType(details?.internalOrder?.tipoDocumento),
    },
    {
      label: "Data Ordine",
      value: formatISODateWithoutTimezone(
        details?.internalOrder?.dataOrdine ?? undefined,
        { includeTime: false },
      ),
    },
    {
      label: "Data Bolla",
      value: formatISODateWithoutTimezone(
        details?.internalOrder?.dataBolla ?? undefined,
        { includeTime: false },
      ),
    },
    {
      label: "Numero Bolla",
      value: toText(details?.internalOrder?.numeroBolla),
    },
    {
      label: "Data Fattura",
      value: formatISODateWithoutTimezone(
        details?.internalOrder?.dataFattura ?? undefined,
        { includeTime: false },
      ),
    },
    {
      label: "Numero Fattura",
      value: toText(details?.internalOrder?.numeroFattura),
    },
  ];

  const orderRowsLogistics: DetailRow[] = [
    {
      label: "Codice Magazzino",
      value: toText(details?.internalOrder?.codiceMagazzino),
    },
    {
      label: "Modalita Consegna",
      value: toText(details?.internalOrder?.codiceModalitaConsegna),
    },
    {
      label: "Modalita Pagamento",
      value: toText(details?.internalOrder?.codiceModalitaPagamento),
    },
    {
      label: "Modalita Spedizione",
      value: toText(details?.internalOrder?.codiceModalitaSpedizione),
    },
    {
      label: "Contrassegno",
      value: toYesNo(details?.internalOrder?.contrassegno),
    },
    {
      label: "Valore Contrassegno",
      value: toCurrencyEuro(details?.internalOrder?.valoreContrassegno, "0€"),
    },
    { label: "Numero Colli", value: toText(details?.internalOrder?.colli) },
    { label: "Peso in KG", value: toText(details?.internalOrder?.pesoKg) },
    { label: "Volume in M3", value: toText(details?.internalOrder?.volumeM3) },
  ];

  const orderRowsEconomic: DetailRow[] = [
    {
      label: "Nolo ordine interno",
      value: toCurrencyEuro(details?.internalOrder?.nolo, "0€"),
    },
    {
      label: "Valore Trasporto",
      value: toCurrencyEuro(details?.internalOrder?.valoreTrasporto, "0€"),
    },
    {
      label: "Valore Trasporto Intero",
      value: toCurrencyEuro(
        details?.internalOrder?.valoreTrasportoIntero,
        "0€",
      ),
    },
    {
      label: "Valore Trasporto %",
      value: toCurrencyEuro(
        details?.internalOrder?.valoreTrasportoPercentuale,
        "0€",
      ),
    },
    {
      label: "Sconto Trasporto",
      value: toPercent(details?.internalOrder?.percentualeScontoTrasporto),
    },
  ];

  const reportRowsInvoice: DetailRow[] = [
    {
      label: "Numero Fattura Rif.",
      value: toText(report?.normalizedPayload?.invoiceNumber),
    },
    {
      label: "Data Fattura Rif.",
      value: typeof report?.normalizedPayload?.invoiceDate === "string"
        ? formatISODateWithoutTimezone(
          report.normalizedPayload.invoiceDate,
          { includeTime: false },
        )
        : "/",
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
      value: toCurrencyEuro(component.fuelSurcharge, "N.D."),
    },
    {
      label: "Diritto Assegno",
      value: toCurrencyEuro(component.dirittoAssegno, "N.D."),
    },
    {
      label: "Importo Varie",
      value: toCurrencyEuro(component.importoVarie, "N.D."),
    },
    {
      label: "Nolo fatturato dal corriere",
      value: toCurrencyEuro(component.nolo, "N.D."),
    },
    {
      label: "Giorni Giacenza",
      value: toText(component.giorniGiacenza, "N.D."),
    },
    {
      label: "Costo Giacenza",
      value: toCurrencyEuro(component.costoGiacenza, "N.D."),
    },
  ];

  const reportRowsRecon: DetailRow[] = [
    {
      label: "Stato Match",
      value: toText(details?.matchStatus, "N.D."),
      tone: statusTone,
    },
    {
      label: "Costo Reale",
      value: toCurrencyEuro(details?.reconciliation?.real, "/"),
    },
    {
      label: "Nolo ordine (AS400)",
      value: toCurrencyEuro(details?.reconciliation?.nolo, "/"),
    },
    {
      label: "Trasporto (TTras)",
      value: toCurrencyEuro(details?.reconciliation?.ttras, "/"),
    },
    {
      label: "Differenza FT",
      value: toCurrencyEuro(details?.reconciliation?.diffFt, "0€"),
      tone: diffTone,
    },
  ];

  // manualCompletion punta ai metadata audit inclusi nella stessa riconciliazione.
  const manualCompletion = details?.reconciliation?.manualCompletion;
  const manualCompletionReason = toText(manualCompletion?.reason, "N.D.");
  const hasLongManualCompletionReason = manualCompletionReason.length > 100;
  // I dati operativi dell'audit restano disponibili a tutti gli utenti autorizzati ai dettagli.
  const manualCompletionRows: DetailRow[] = [
    // La motivazione documenta la decisione dell'operatore.
    {
      label: "Motivazione",
      value: hasLongManualCompletionReason ? (
        <ExpandableText
          key={String(manualCompletion?.reason ?? "")}
          text={manualCompletionReason}
        />
      ) : manualCompletionReason,
      layout: hasLongManualCompletionReason ? "stacked" : "inline",
    },
    // L'etichetta operatore è derivata dal backend e non da input client.
    { label: "Operatore", value: toText(manualCompletion?.actorLabel, "N.D.") },
    // Data e ora rendono collocabile l'azione nell'audit.
    { label: "Data e ora", value: toItalianDateTime(manualCompletion?.completedAt) },
    // Il correlationId permette ai Dev di rintracciare richiesta, log e transazione.
    ...(isDev
      ? [{ label: "Correlation ID", value: toText(manualCompletion?.correlationId, "N.D.") }]
      : []),
  ];

  const customerRowsIdentity: DetailRow[] = [
    {
      label: "Codice Cliente",
      value: toText(details?.internalOrder?.codiceCliente),
    },
    {
      label: "Ragione Sociale",
      value: toText(details?.internalOrder?.ragioneSocialeCliente),
    },
    {
      label: "Localita Cliente",
      value: toText(details?.internalOrder?.localitaCliente),
    },
    {
      label: "Provincia Cliente",
      value: toText(details?.internalOrder?.provinciaCliente),
    },
    {
      label: "Area Geografica",
      value: toText(details?.internalOrder?.areaGeografica),
    },
    {
      label: "Canale Vendita",
      value: toText(details?.internalOrder?.canaleVenditaScorte),
    },
    {
      label: "",
      value: (
        <FDButton
          size="small"
          radius="md"
          color="primary"
          dataTour="shipment-orderDetails-customer-schedaCliente"
          onClick={() => {
            setOpenSchedaCliente(true);
            setOpen(false);
          }}
        >
          Apri scheda cliente
        </FDButton>
      ),
    },
  ];

  const customerRowsCommercial: DetailRow[] = [
    {
      label: "Commerciale",
      value: toText(details?.internalOrder?.commerciale),
    },
    {
      label: "Codice Agente",
      value: toText(details?.internalOrder?.codiceAgente),
    },
    {
      label: "Descrizione Agente",
      value: toText(details?.internalOrder?.descrizioneAgente, "N.D."),
    },
    {
      label: "Corriere",
      value: toText(details?.internalOrder?.supplier ?? details?.supplier),
    },
    { label: "Numero Ordine", value: toText(details?.orderNumber) },
    {
      label: "Mese Competenza",
      value: details?.competenceMonth
        ? formatISODateWithoutTimezone(details.competenceMonth, {
          includeTime: false,
          includeDay: false,
        })
        : "/",
    },
  ];

  function renderBottomContent() {
    if (loading) {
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

    if (error) return <StateBox tone="danger">{error}</StateBox>;

    if (!details)
      return (
        <StateBox tone="neutral">
          Nessun dettaglio disponibile per questo ordine.
        </StateBox>
      );

    if (detailTab === "ORDINE") {
      return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 " data-tour="shipment-orderDetails-internal">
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

    if (detailTab === "REPORT") {
      return (
        <div className="grid grid-cols-1 gap-3" data-tour="shipment-orderDetails-report">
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
            title="Esito Riconciliazione"
            subtitle="Confronto tra ordine interno e costo reale"
            rows={reportRowsRecon}
          />
          {/* L'audit compare soltanto per una riconciliazione completata manualmente con valori monetari. */}
          {manualCompletion && (
            <DetailsCard
              // L'icona distingue questa card dai dati automatici del report.
              icon={IoCreateOutline({})}
              // Il titolo coincide con la classificazione mostrata nella tabella Matched.
              title="Compilazione manuale"
              // Il sottotitolo chiarisce che i dati provengono dall'audit backend.
              subtitle="Motivazione e tracciabilità della chiusura monetaria"
              // Il correlationId si aggiunge a motivazione, operatore e data/ora soltanto per i Dev.
              rows={manualCompletionRows}
            />
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-tour="shipment-orderDetails-customer">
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

  return (
    <>
      <FDDialog
        open={open}
        onClose={() => setOpen(false)}
        hideActions
        size="2xl"
        overflow
        disableBackdropClose
        className="md:!max-w-[760px] overflow-hidden"
        dataTour="shipment-orderdetails"
        title={
          <DialogHeader
            orderNumber={orderNumber}
            status={matchStatus}
            onClose={() => setOpen(false)}
          />
        }
      >
        <div className="flex min-h-0 flex-col gap-4">
          <section className="rounded-3xl border nex-op-border nex-op-ship-preview-gradient-info p-4 shadow-sm">
            <div className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] gap-4">
              <div className="grid h-[4.5rem] w-[4.5rem] place-items-center overflow-hidden rounded-2xl border nex-op-border nex-op-panel-surface shadow-sm">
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
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] nex-op-muted">
                  {supplierCode || "Corriere"}
                </p>
                <h3 className="mt-1 truncate text-lg font-extrabold nex-op-text">
                  {toText(
                    details?.internalOrder?.ragioneSocialeCliente,
                    "Cliente non disponibile",
                  )}
                </h3>
                <div className="mt-2 flex min-w-0 flex-wrap gap-2 text-[0.72rem] font-semibold nex-op-muted">
                  <span className="rounded-full nex-op-panel-surface px-2 py-1 shadow-sm">
                    Cliente{" "}
                    {toText(details?.internalOrder?.codiceCliente, "N.D.")}
                  </span>
                  <span className="rounded-full nex-op-panel-surface px-2 py-1 shadow-sm">
                    Mese {details?.competenceMonth
                      ? formatISODateWithoutTimezone(details.competenceMonth, {
                        includeTime: false,
                        includeDay: false,
                      })
                      : "N.D."}
                  </span>
                  <span className="rounded-full nex-op-panel-surface px-2 py-1 shadow-sm">
                    Comm. {toText(details?.internalOrder?.codiceAgente, "N.D.")}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MetricCard
                label={manualCompletion ? "Nolo ordine" : "Nolo fatturato"}
                value={toCurrencyEuro(
                  manualCompletion
                    ? details?.reconciliation?.nolo ?? details?.internalOrder?.nolo
                    : component.nolo,
                  "N.D.",
                )}
                hint={manualCompletion ? "dato interno AS400" : "report corriere"}
                icon={IoCarOutline({})}
                tone="info"
              />
              <MetricCard
                label={manualCompletion ? "Costo reale aggiornato" : "Costo reale"}
                value={toCurrencyEuro(
                  manualCompletion
                    ? details?.reconciliation?.real
                    : report?.normalizedPayload?.normalizedTotal,
                  "/",
                )}
                hint={manualCompletion ? "compilazione manuale" : "fattura corriere"}
                icon={IoReceiptOutline({})}
                tone={manualCompletion ? "success" : "neutral"}
              />
              <MetricCard
                label="Trasporto"
                value={toCurrencyEuro(
                  details?.internalOrder?.valoreTrasporto,
                  "0€",
                )}
                hint="addebito cliente"
                icon={IoPricetagOutline({})}
                tone="warning"
              />
              <MetricCard
                label="Differenza"
                value={toCurrencyEuro(details?.reconciliation?.diffFt, "0€")}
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

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border nex-op-border nex-op-panel-subtle p-2">
            <div className="flex min-w-0 flex-wrap gap-1">
              <TabButton
                active={detailTab === "ORDINE"}
                icon={IoDocumentTextOutline({})}
                onClick={() => setDetailTab("ORDINE")}
              >
                Ordine
              </TabButton>
              <TabButton
                active={detailTab === "REPORT"}
                icon={IoNewspaperOutline({})}
                onClick={() => setDetailTab("REPORT")}
                dataTour="shipment-orderDetails-reportBtn"
              >
                Report
              </TabButton>
              <TabButton
                active={detailTab === "CLIENTE"}
                icon={IoPersonOutline({})}
                onClick={() => setDetailTab("CLIENTE")}
                dataTour="shipment-orderDetails-customerBtn"
              >
                Cliente
              </TabButton>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[0.68rem] font-bold uppercase tracking-wide nex-op-muted">
              <span className="rounded-full border nex-op-border nex-op-panel-surface px-2 py-1">
                Read-only
              </span>
              <span className="rounded-full border nex-op-border nex-op-panel-surface px-2 py-1">
                Dati riconciliati
              </span>
            </div>
          </div>

          <div className="min-h-0 pr-1">
            {renderBottomContent()}
          </div>
        </div>
      </FDDialog>

      <CustomersPanel
        openFor={openSchedaCliente}
        onClose={() => {
          setOpenSchedaCliente(false);
          setOpen(true);
        }}
        cliente={toText(details?.internalOrder?.codiceCliente)}
      />
    </>
  );
}

export default OrderDetailsPanel;
