import React from "react";
import { motion } from "framer-motion";

import { FDBox } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";

import TopBar from "./TopBar";
import ProductDetailsPanel from "./ProductDetailsPanel";
import PromoProductCard from "./ProductCards";
import ProductTable from "./ProductTable";
import type {
    PromoDetailsResponse,
    PromoPeriod,
} from "../fetchdatas/promos/detailsData";
import type { PromoListPeriod } from "../fetchdatas/promos/listData";
import type { FDSelectOption } from "@nex/fd-ui";
import { FDSkeletonLayout, FDSkeletonSwitch } from "@nex/fd-ui";
import type { WarehouseCustomerSelection } from "../fetchdatas/promos/warehouseData";

type HeaderSortPayload = {
    columnKey: string;
    sortDirection: number;
};

type Props = {
  searchMode: "PROMO" | "WAREHOUSE";
  expanded: boolean;
  period: PromoPeriod | null;
  listPeriod: PromoListPeriod | null;
  listCustomFrom: string;
  listCustomTo: string;
  promoOptions: FDSelectOption<string>[];
  loadingPromos: boolean;
  selectedPromoCode: string | null;
  activeFiltersLabels: string[];
  promoDetails: PromoDetailsResponse | null;
  detailsLoading: boolean;
  promoInfiniteScrollLoading: boolean;
  warehouseSearchLoading: boolean;
  warehouseInfiniteScrollLoading: boolean;
  detailsError: string | null;
  loadedCount: number;
  view: "grid" | "list";
  filteredProducts: PromoDetailsResponse["products"];
  totalCount: number;
  productsSortState: HeaderSortPayload;
  isFirstResultsRender: boolean;
  gridVariants: Record<string, any>;
  cardVariants: Record<string, any>;
  scrollContainerRef: React.MutableRefObject<HTMLDivElement | null>;
  endRef: React.MutableRefObject<HTMLDivElement | null>;
  downloadBtnRef: React.MutableRefObject<HTMLDivElement | null>;
  filterBtnRef: React.MutableRefObject<HTMLDivElement | null>;
  sortBtnRef: React.MutableRefObject<HTMLDivElement | null>;
  onSwitchModeFromResults: (nextMode: "PROMO" | "WAREHOUSE") => void;
  onPromoChange: (value: string | null) => void;
  onPeriodChange: (value: PromoPeriod) => void;
  onListPeriodChange: (value: PromoListPeriod) => void;
  onListCustomRangeChange: (range: { from?: string; to?: string }) => void;
  onSubmit: () => void;
  onOpenFilters: () => void;
  onOpenAdvancedSearch: () => void;
  onOpenSort: () => void;
  onOpenDownloadMenu: () => void;
  onProductsSortChange: (payload: HeaderSortPayload) => void;
  onOpenWarehouseDialog: (payload: any) => void;
  loadMore: () => Promise<boolean>;
  exportLoading: boolean;
  selectedCustomer: WarehouseCustomerSelection | null; // Cliente applicato all'ultima ricerca magazzino. Null nel flusso Promo/Listini o quando non è selezionato.
};

/**
 * Sezione risultati (step LIST) estratta da index.
 *
 * Scopo del refactor:
 * - alleggerire `index.tsx` separando il rendering "pesante" della UI;
 * - mantenere invariati dati, callback e comportamento.
 */
export default function StepListContent({
    searchMode,
    expanded,
    period,
    listPeriod,
    listCustomFrom,
    listCustomTo,
    promoOptions,
    loadingPromos,
    selectedPromoCode,
    activeFiltersLabels,
    promoDetails,
    detailsLoading, promoInfiniteScrollLoading,
    warehouseSearchLoading, warehouseInfiniteScrollLoading,
    detailsError,
    loadedCount,
    view,
    filteredProducts,
    totalCount,
    productsSortState,
    isFirstResultsRender,
    gridVariants,
    cardVariants,
    scrollContainerRef,
    endRef,
    downloadBtnRef,
    filterBtnRef,
    sortBtnRef,
    onSwitchModeFromResults,
    onPromoChange,
    onPeriodChange,
    onListPeriodChange,
    onListCustomRangeChange,
    onSubmit,
    onOpenFilters,
    onOpenAdvancedSearch,
    onOpenSort,
    onOpenDownloadMenu,
    onProductsSortChange,
    onOpenWarehouseDialog,
    loadMore,
    exportLoading,
    selectedCustomer
}: Props) {

    const gridLayout = {
        type: "grid",
        columns: 4,
        gap: 0.5,
        children: Array.from({ length: 12 }).map((_, i) => ({
            type: "block" as const,
            key: `cell-${i}`,
            className: "h-72 w-full",
        })),
    } as const;

    return (
      <>
        <div className="mt-2 mb-2">
          <FDBox
            variant="gradient-simple"
            border={true}
            radius="md"
            pad="md"
            className="flex items-center gap-4 w-max"
          >
            <span
              className={`text-sm font-medium ${
                searchMode === "WAREHOUSE"
                  ? "text-neutral-800 dark:text-neutral-200"
                  : "text-neutral-500"
              }`}
            >
              Interroga magazzino
            </span>

            <FDSwitch
              data-tour="listiniPromo-mode-switch"
              checked={searchMode === "PROMO"}
              onChange={(checked) => {
                onSwitchModeFromResults(checked ? "PROMO" : "WAREHOUSE");
              }}
              size="md"
              color="primary"
              ariaLabel="Cambia modalità di ricerca"
            />

            <span
              className={`text-sm font-medium ${
                searchMode === "PROMO"
                  ? "text-neutral-800 dark:text-neutral-200"
                  : "text-neutral-500"
              }`}
            >
              Promo/Listini
            </span>
          </FDBox>
        </div>

        {searchMode === "PROMO" && (
          <div className={expanded ? "mt-4" : "flex flex-1 justify-center items-center"}>
            <TopBar
              expanded={expanded}
              period={(period ?? "ATTUALI") as PromoPeriod}
              listPeriod={listPeriod}
              listCustomFrom={listCustomFrom}
              listCustomTo={listCustomTo}
              promoOptions={promoOptions}
              loadingPromos={loadingPromos}
              selectedPromoCode={selectedPromoCode}
              onPromoChange={onPromoChange}
              onPeriodChange={onPeriodChange}
              onListPeriodChange={onListPeriodChange}
              onListCustomRangeChange={onListCustomRangeChange}
              onSubmit={onSubmit}
              forceEmptySelectors={false}
              submitLoading={detailsLoading} // Impedisce nuove applicazioni mentre la richiesta è in corso.
            />
          </div>
        )}

        {expanded && promoDetails && (
          <ProductDetailsPanel
            details={promoDetails}
            activeFiltersLabels={activeFiltersLabels}
            selectedCustomer={selectedCustomer}
            downloadBtnRef={downloadBtnRef}
            filterBtnRef={filterBtnRef}
            sortBtnRef={sortBtnRef}
            onOpenFilters={onOpenFilters}
            onOpenAdvancedSearch={onOpenAdvancedSearch}
            onOpenSort={onOpenSort}
            onOpenDownloadMenu={onOpenDownloadMenu}
            exportLoading={exportLoading}
            actionsLoading={detailsLoading || warehouseSearchLoading} // Blocca le azioni mentre cambia il dataset.
            canExport={totalCount > 0} // Consente l'export solamente quando il risultato contiene prodotti.
          />
        )}

        {(warehouseSearchLoading ||
          promoInfiniteScrollLoading ||
          warehouseInfiniteScrollLoading ||
          (detailsLoading && loadedCount === 0)) && (
          <div className="text-sm text-neutral-500 px-2 mt-4 mb-2 flex items-center gap-2">
            <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-700 dark:border-gray-500 dark:border-t-white rounded-full animate-spin" />
            <span>Caricamento degli elementi...</span>
          </div>
        )}

        {!!detailsError && <div className="text-sm text-red-600 px-2">{detailsError}</div>}

        <FDSkeletonSwitch
          loading={view === "grid" ? detailsLoading || warehouseSearchLoading : false}
          skeleton={view === "grid" ? <FDSkeletonLayout layout={gridLayout} /> : null}
          className="flex-1 w-full min-h-0 overflow-hidden"
        >
          {view === "grid" && (
            <div
              ref={scrollContainerRef}
              className="h-full min-h-0 w-full overflow-y-auto overflow-x-hidden pt-4"
            >
              <motion.div
                className="grid auto-rows-fr grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                variants={gridVariants}
                initial={isFirstResultsRender ? "hidden" : "visible"}
                animate="visible"
                layout
              >
                {filteredProducts.map((product) => (
                  <motion.div
                    key={`${product.productCode}-${product.denominazioneUscita}`}
                    variants={cardVariants}
                    layout
                    className="h-full"
                  >
                    <PromoProductCard
                      product={product}
                      mode={searchMode}
                      onOpenWarehouseDialog={onOpenWarehouseDialog}
                    />
                  </motion.div>
                ))}
              </motion.div>

              <div ref={endRef} className="h-1 w-full" />
            </div>
          )}

          {view === "list" && (
            <div className="h-full min-h-0 overflow-hidden pt-4">
              <ProductTable
                products={filteredProducts}
                loading={(detailsLoading || warehouseSearchLoading) && loadedCount === 0}
                loadMore={loadMore}
                totalCount={totalCount}
                sortState={productsSortState}
                onSortChange={onProductsSortChange}
                onOpenWarehouseDialog={onOpenWarehouseDialog}
                mode={searchMode}
                showCustomerPriceColumn={searchMode === "WAREHOUSE" && selectedCustomer !== null}
              />
            </div>
          )}
        </FDSkeletonSwitch>
      </>
    );
}
