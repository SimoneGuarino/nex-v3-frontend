import React, { useEffect, useMemo, useState, useRef } from "react";
import { FiEye } from "react-icons/fi";
import { TbWorldShare } from "react-icons/tb";
import { TableVirtualized } from "components/Virtualized/table";
import { FDIconButton } from "@nex/fd-ui";
import MDTypography from "components/MDTypography"; 
import type { PromotionProduct, WarehouseAvailability } from "../fetchdatas/promos/detailsData";
import type { WarehouseProductListino } from "../fetchdatas/promos/warehouseData";
import { formatPromoPeriod } from "../utils/formatDate";
import ProductImage from "./ProductImage";

const FiEyeIcon = FiEye as React.FC<{ size?: number; className?: string }>;
const WorldShareIcon = TbWorldShare as React.FC<{ size?: number; className?: string }>;

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

type OpenWarehouseDialogPayload = {
    mode: "availability" | "price";
    productCode?: string;
    productDescription?: string;
    magazzini?: WarehouseAvailability[] | null;
    listini?: WarehouseProductListino[] | null;
    showListiniSection: boolean;
    showAvailabilitySection: boolean;
};

type ProductTableProps = {
    products: PromotionProduct[];
    loading: boolean;
    loadMore: () => Promise<boolean>;
    totalCount: number;
    sortState: HeaderSortPayload;
    onSortChange: (sort: HeaderSortPayload) => void;
    onOpenWarehouseDialog: (payload: OpenWarehouseDialogPayload) => void;
    mode?: "PROMO" | "WAREHOUSE";
    showCustomerPriceColumn?: boolean; // Mostra la colonna prezzo cliente solamente quando la ricerca magazzino è stata eseguita con un cliente applicato.
};

type ListinoCellProps = {
  product: PromotionProduct;
  onOpenWarehouseDialog: (payload: OpenWarehouseDialogPayload) => void;
};

type PriceCellProps = {
    product: PromotionProduct;
    mode?: "PROMO" | "WAREHOUSE";
};

type CustomerPriceCellProps = {
  product: PromotionProduct;
};

type AvailabilityCellProps = {
    productCode?: string;
    productDescription?: string;
    totalAvailability?: number | null;
    incomingTotal?: number | null; // Quantità in arrivo totale da mostrare accanto al totale disponibile (null = nessun dato).
    magazzini?: WarehouseAvailability[] | null;
    listini?: PromotionProduct["listini"];
    onOpenWarehouseDialog: (payload: OpenWarehouseDialogPayload) => void;
};

type ColumnLayout = {
  percentage: number;
  minWidth: number;
};

function formatPrice(value: number | null): string {
    if (value == null) return "-";
    return value.toLocaleString("it-IT", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function getAvailabilityTotal(
    total?: number | null,
    magazzini?: WarehouseAvailability[] | null
): number | null {
    if (typeof total === "number") return total;

    const numericValues = (magazzini ?? [])
        .map((item) => item.disponibilita)
        .filter((value): value is number => value !== null && value !== undefined);

    if (numericValues.length === 0) return null;

    return numericValues.reduce((sum, value) => sum + value, 0);
}

/**
 * Quantità in arrivo mostrata sotto la disponibilità totale.
 * Stessa logica di getAvailabilityTotal: si usa il valore calcolato dal BE
 * (quantitaInArrivoTotale) e, se manca, si somma la quantitaInArrivo dei singoli magazzini.
 * Ritorna null quando non c'è nessun dato numerico: la cella mostrerà "-".
 */
function getIncomingTotal(
    total?: number | null,
    magazzini?: WarehouseAvailability[] | null
): number | null {
    if (typeof total === "number") return total;

    const numericValues = (magazzini ?? [])
        .map((item) => item.quantitaInArrivo)
        .filter((value): value is number => value !== null && value !== undefined);

    if (numericValues.length === 0) return null;

    return numericValues.reduce((sum, value) => sum + value, 0);
}

function buildPriceDetailRows(product: PromotionProduct): WarehouseProductListino[] {
    if ((product.listini ?? []).length > 0) return product.listini ?? [];

    return [
        {
            promoCode: "",
            promoDescription: "",
            startDate: null,
            endDate: null,
            codiceListino: product.codiceListino ?? "",
            descrizioneListino: product.descrizioneListino ?? "",
            firstTierPrice: product.firstTierPrice ?? null,
            firstTierQtyFrom: null,
            firstTierQtyTo: null,
            firstTierDiscount: null,
            secondTierPrice: null,
            secondTierQtyFrom: null,
            secondTierQtyTo: null,
            secondTierDiscount: null,
        },
    ];
}

/**
 * Colonna Listino: codice e descrizione del listino con pulsante dettaglio.
 * - Il pulsante si trova a destra del testo.
 * - Se la descrizione manca, viene mostrato solamente il codice listino.
 * - Il testo viene troncato quando supera lo spazio disponibile.
 */
const ListinoCell: React.FC<ListinoCellProps> = ({ product, onOpenWarehouseDialog }) => {
  const listinoLabel =
    [product.codiceListino, product.descrizioneListino].filter(Boolean).join(" - ") || "-";

  const detailRows = useMemo(() => buildPriceDetailRows(product), [product]);

  return (
    <div className="mx-auto flex w-full max-w-[190px] min-w-0 items-center gap-2">
      <span className="flex h-7 min-w-0 flex-1 items-center" title={listinoLabel}>
        <MDTypography
          component="span"
          variant="body2"
          sx={{
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            lineHeight: 1.2,
            fontSize: "min(calc(0.50vw + 0.50vh), 15px)",
          }}
        >
          {listinoLabel}
        </MDTypography>
      </span>

      <div className="shrink-0">
        <FDIconButton
          icon={<FiEyeIcon size={14} />}
          variant="outline"
          size="small"
          rounded="md"
          ariaLabel="Vedi listini prodotto"
          dataTooltipId="ListiniPromo-tooltip"
          dataTooltipContent="Vedi listini prodotto"
          disabled={detailRows.length === 0}
          onClick={() =>
            onOpenWarehouseDialog({
              mode: "price",
              productCode: product.productCode,
              productDescription: product.descrizioneArticolo || product.denominazioneUscita,
              magazzini: [],
              listini: detailRows,
              showListiniSection: true,
              showAvailabilitySection: false,
            })
          }
        />
      </div>
    </div>
  );
};

/**
 * Colonna Prezzo (allineata a destra):
 * - in modalità Warehouse mostra il listino oppure listino barrato e promo;
 * - in modalità Promo/Listini mostra il prezzo promo restituito dal backend.
 */
const PriceCell: React.FC<PriceCellProps> = ({ product, mode = "PROMO" }) => {
  const hasActivePromoPrice =
    mode === "WAREHOUSE" && product.hasActivePromo === true && product.selectedPromoPrice != null;

  const listinoOrPromoPrice = product.firstTierPrice ?? null;

  const promoLabel =
    [product.activePromoCode, product.activePromoDescription].filter(Boolean).join(" - ") ||
    "Promo attiva";
  const promoPeriod = formatPromoPeriod(product.activePromoStartDate, product.activePromoEndDate);

  return (
    <div className="mx-auto w-[100px]">
      <div className="flex flex-col items-end justify-center gap-[3px] whitespace-nowrap tabular-nums">
        {hasActivePromoPrice && (
          <span
            className="h-3.5 max-w-[160px] truncate text-[11px] font-semibold leading-[14px] text-amber-900 dark:text-amber-200"
            title={promoLabel}
          >
            {promoLabel}
          </span>
        )}

        <div className="flex h-5 items-baseline justify-end gap-2">
          {hasActivePromoPrice ? (
            <>
              {listinoOrPromoPrice != null && (
                <span className="text-xs text-neutral-500 line-through decoration-1">
                  {formatPrice(listinoOrPromoPrice)}
                </span>
              )}
              <span className="text-sm font-bold text-red-700 dark:text-red-400">
                {formatPrice(product.selectedPromoPrice ?? null)}
              </span>
            </>
          ) : listinoOrPromoPrice != null ? (
            <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {formatPrice(listinoOrPromoPrice)}
            </span>
          ) : (
            <span className="text-xs text-neutral-500">Prezzo non disponibile</span>
          )}
        </div>

        {hasActivePromoPrice && (
          <span className="h-3.5 text-[11px] leading-[14px] text-neutral-500 dark:text-neutral-400">
            {promoPeriod || "\u00A0"}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Colonna Prezzo cliente (allineata a destra):
 * Mostra esclusivamente il prezzo cliente.
 * Quando il prezzo cliente non esiste, la cella mostra "Prezzo non disponibile".
 * In presenza di promo il prezzo cliente viene barrato, coerentemente con la rappresentazione utilizzata nelle card.
 */
const CustomerPriceCell: React.FC<CustomerPriceCellProps> = ({ product }) => {
  const customerPrice = product.selectedCustomerPrice ?? null;

  const hasActivePromoPrice = product.hasActivePromo === true && product.selectedPromoPrice != null;

  if (customerPrice == null) {
    return (
      <span className="mx-auto flex w-[100px] justify-end whitespace-nowrap text-xs text-neutral-500">
        Prezzo non disponibile
      </span>
    );
  }

  return (
    <span
      className={`mx-auto flex w-[100px] justify-end whitespace-nowrap tabular-nums ${
        hasActivePromoPrice
          ? "text-sm text-neutral-500 line-through decoration-1"
          : "text-sm font-bold text-sky-800 dark:text-sky-200"
      }`}
    >
      {formatPrice(customerPrice)}
    </span>
  );
};

const AvailabilityCell: React.FC<AvailabilityCellProps> = ({
  productCode,
  productDescription,
  totalAvailability,
  incomingTotal,
  magazzini,
  listini,
  onOpenWarehouseDialog,
}) => {
  const rows = magazzini ?? [];
  const hasAvailabilityRows = rows.length > 0;
  const totalToShow = getAvailabilityTotal(totalAvailability, rows);

  return (
    <div className="mx-auto flex w-full max-w-[125px] items-center justify-end gap-2.5">
      <div className="flex flex-col items-end justify-center tabular-nums">
        <span className="h-5 text-sm font-bold leading-5">
          {totalToShow === null ? "-" : totalToShow.toLocaleString("it-IT")}
        </span>
        <span className="h-3.5 text-[11px] leading-[14px] text-neutral-500 dark:text-neutral-400">
          {incomingTotal == null
            ? "In arrivo: -"
            : `+${incomingTotal.toLocaleString("it-IT")} in arrivo`}
        </span>
      </div>

      <FDIconButton
        icon={<FiEyeIcon size={15} />}
        variant="outline"
        size="small"
        rounded="md"
        ariaLabel="Vedi disponibilita e quantità in arrivo per magazzino"
        dataTooltipId="ListiniPromo-tooltip"
        dataTooltipContent="Vedi disponibilita e quantità in arrivo per magazzino"
        disabled={!hasAvailabilityRows}
        onClick={() =>
          onOpenWarehouseDialog({
            mode: "availability",
            productCode,
            productDescription,
            magazzini: rows,
            listini,
            showListiniSection: false,
            showAvailabilitySection: true,
          })
        }
      />
    </div>
  );
};

const ProductTable: React.FC<ProductTableProps> = ({
  products,
  loading,
  loadMore,
  totalCount,
  sortState,
  onSortChange,
  onOpenWarehouseDialog,
  mode = "PROMO",
  showCustomerPriceColumn = false,
}) => {
  const [tableData, setTableData] = useState<any[]>(products.map((p) => ({ ...p })));

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const [tableWidth, setTableWidth] = useState(0);

  useEffect(() => {
    const element = tableContainerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setTableWidth(entry.contentRect.width);
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

 /**
  * Le percentuali sommano a 1, cioè al 100% della tabella.
  * minWidth garantisce la leggibilità sugli schermi piccoli:
  * se la somma delle larghezze minime supera lo spazio disponibile, TableVirtualized mostrerà lo scroll orizzontale.
  */
  const columnLayout = useMemo<Partial<Record<string, ColumnLayout>>>(
    () =>
      showCustomerPriceColumn
        ? {
            azioni: { percentage: 0.05, minWidth: 100 },
            immagine: { percentage: 0.05, minWidth: 100 },
            productCode: { percentage: 0.07, minWidth: 110 },
            denominazioneUscita: { percentage: 0.17, minWidth: 170 },
            descrizioneArticolo: { percentage: 0.2, minWidth: 200 },
            codiceListino: { percentage: 0.12, minWidth: 190 },
            firstTierPrice: { percentage: 0.14, minWidth: 230 },
            customerPrice: { percentage: 0.08, minWidth: 140 },
            disponibilita: { percentage: 0.12, minWidth: 160 },
          }
        : {
            azioni: { percentage: 0.05, minWidth: 100 },
            immagine: { percentage: 0.06, minWidth: 100 },
            productCode: { percentage: 0.08, minWidth: 110 },
            denominazioneUscita: { percentage: 0.18, minWidth: 170 },
            descrizioneArticolo: { percentage: 0.21, minWidth: 200 },
            codiceListino: { percentage: 0.12, minWidth: 190 },
            firstTierPrice: { percentage: 0.15, minWidth: 230 },
            disponibilita: { percentage: 0.15, minWidth: 160 },
          },
    [showCustomerPriceColumn]
  );

  useEffect(() => {
    setTableData(products.map((p) => ({ ...p })));
  }, [products]);

  const [columns, setColumns] = useState([
    {
      key: "azioni",
      label: "Azioni",
      type: "custom",
      width: 100,
      render: ({ elm, row }: { elm?: any; row?: any }) => {
        const product = elm ?? row;
        const searchValue = String(product?.denominazioneUscita ?? "").trim();

        if (!searchValue) return null;

        return (
          <a
            href={`https://www.focelda.com/vendita?cerca=${encodeURIComponent(searchValue)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto inline-flex"
          >
            <FDIconButton
              icon={<WorldShareIcon size={17} />}
              variant="outline"
              size="small"
              rounded="md"
              ariaLabel="Vai al sito Focelda"
              dataTooltipId="ListiniPromo-tooltip"
              dataTooltipContent="Vai al sito Focelda"
            />
          </a>
        );
      },
    },
    {
      key: "immagine",
      label: "Immagine",
      type: "custom",
      width: 90,
      render: ({ elm, row }: { elm?: any; row?: any }) => (
        <ProductImage product={(elm ?? row) as PromotionProduct} variant="thumb" />
      ),
    },
    { label: "Codice", key: "productCode", sort: true, sortType: "string" as const, width: 130 },
    {
      label: "Denominazione uscita",
      key: "denominazioneUscita",
      sort: true,
      sortType: "string" as const,
      width: 250,
    },
    {
      label: "Descrizione articolo",
      key: "descrizioneArticolo",
      sort: true,
      sortType: "string" as const,
      width: 280,
    },
    {
      label: "Listino",
      key: "codiceListino",
      sort: true,
      sortType: "string" as const,
      width: 260,
      type: "custom",
      render: ({ elm, row }: { elm?: any; row?: any }) => (
        <ListinoCell
          product={(elm ?? row) as PromotionProduct}
          onOpenWarehouseDialog={onOpenWarehouseDialog}
        />
      ),
    },
    {
      label: mode === "WAREHOUSE" ? "Prezzo" : "Prezzo promo",
      key: "firstTierPrice",
      sort: true,
      sortType: "number" as const,
      width: 220,
      type: "custom",
      render: ({ elm, row }: { elm?: any; row?: any }) => (
        <PriceCell product={(elm ?? row) as PromotionProduct} mode={mode} />
      ),
    },
    {
      key: "disponibilita",
      label: "Disponibilit\u00E0 totale",
      type: "custom",
      width: 190,
      render: ({ elm, row }: { elm?: any; row?: any; index: number }) => {
        const product = elm ?? row;
        return (
          <AvailabilityCell
            productCode={product?.productCode}
            productDescription={product?.descrizioneArticolo ?? product?.denominazioneUscita}
            magazzini={product?.disponibilitaMagazzini}
            totalAvailability={product?.disponibilitaTotale}
            incomingTotal={getIncomingTotal(
              product?.quantitaInArrivoTotale,
              product?.disponibilitaMagazzini
            )}
            listini={product?.listini}
            onOpenWarehouseDialog={onOpenWarehouseDialog}
          />
        );
      },
    },
  ]);

  const columnsWithModeLabel = useMemo(() => {
    const baseColumns = columns
      .filter((column) => column.key !== "customerPrice")
      .map((column) => {
        if (column.key !== "firstTierPrice") return column;

        return {
          ...column,
          label: mode === "WAREHOUSE" ? "Prezzo" : "Prezzo promo",

          render: ({ elm, row }: { elm?: any; row?: any }) => (
            <PriceCell product={(elm ?? row) as PromotionProduct} mode={mode}/>
          ),
        };
      });

    if (mode !== "WAREHOUSE" || !showCustomerPriceColumn) return baseColumns;

    const customerPriceColumn = {
      key: "customerPrice",
      label: "Prezzo cliente",
      sort: true,
      sortType: "number" as const,
      width: 150,
      type: "custom",
      render: ({ elm, row }: { elm?: any; row?: any }) => (
        <CustomerPriceCell product={(elm ?? row) as PromotionProduct} />
      ),
    };

    return baseColumns.flatMap((column) =>
      column.key === "firstTierPrice" ? [column, customerPriceColumn] : [column]
    );
  }, [columns, mode, showCustomerPriceColumn]);

  const responsiveColumns = useMemo(() => {
    if (tableWidth <= 0) return columnsWithModeLabel;

    return columnsWithModeLabel.map((column) => {
      const layout = columnLayout[String(column.key)];

      if (!layout) return column;

      return {
        ...column,
        width: Math.max(layout.minWidth, Math.floor(tableWidth * layout.percentage)), // Usa la percentuale quando c'è spazio sufficiente, altrimenti mantiene la larghezza minima.
      };
    });
  }, [columnsWithModeLabel, tableWidth, columnLayout]);

  return (
    <div ref={tableContainerRef} className="h-full min-h-0 w-full min-w-0 overflow-hidden">
      <TableVirtualized
        data={tableData}
        setData={setTableData}
        columns={responsiveColumns}
        setColumns={setColumns}
        results={totalCount}
        loadStatus={loading}
        tableType="bottom-line"
        className="h-full min-h-0 overflow-hidden text-center !grid !grid-rows-[minmax(0,1fr)_auto] [&>div:first-child]:!h-full [&>div:first-child]:!min-h-0"
        height="100%"
        footer={true}
        infiniteScroll={{
          func: loadMore,
          numberToFetch: 20,
        }}
        headerSettings={{
          onSortChange,
          sortState,
        }}
      />
    </div>
  );
};

export default ProductTable;
