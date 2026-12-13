import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDDate } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";

import WarehouseSearchPanel from "./WarehouseSearchPanel";
import type { PromoListPeriod } from "../fetchdatas/promos/listData";
import type {
    WarehouseFiltersResponse,
    WarehouseSearchFilters,
} from "../fetchdatas/promos/warehouseData";

type Props = {
    searchMode: "PROMO" | "WAREHOUSE";
    periodSelectOptions: FDSelectOption<PromoListPeriod>[];
    pendingListPeriod: PromoListPeriod | null;
    pendingCustomFrom: string;
    pendingCustomTo: string;
    promoOptions: FDSelectOption<string>[];
    selectedPromoCode: string | null;
    loadingPromos: boolean;
    error: string | null;
    warehouseError: string | null;
    warehouseSearchLoading: boolean;
    warehouseFiltersLoading: boolean;
    warehouseFiltersOptionsForPanel: WarehouseFiltersResponse["filters"] | null;
    warehouseDraftFilters: WarehouseSearchFilters;
    lockInteractions: boolean;
    onSetPendingListPeriod: (next: PromoListPeriod | null) => void;
    onSetSelectedPromoCode: (value: string | null) => void;
    onSetError: (value: string | null) => void;
    onSetListPeriod: (value: PromoListPeriod | null) => void;
    onSetListCustomFrom: (value: string) => void;
    onSetListCustomTo: (value: string) => void;
    onSetPendingCustomFrom: (value: string) => void;
    onSetPendingCustomTo: (value: string) => void;
    onResetPromoDetailFilters: () => void;
    onPeriodConfirm: () => void;
    onWarehouseDraftChange: (filters: WarehouseSearchFilters) => void;
    onWarehouseSearch: (filters: WarehouseSearchFilters) => void;
    onWarehouseReset: () => void;
    promoOnlyAvailable: boolean; //  Bozza del filtro disponibilità Promo/Listini.
    onPromoOnlyAvailableChange: (value: boolean) => void; //  Aggiorna la bozza del filtro disponibilità.
};

/**
 * Sezione iniziale (step PERIOD) estratta da index.
 *
 * Obiettivo:
 * - separare il rendering della schermata iniziale dalla logica di orchestration;
 * - mantenere invariati comportamento e callback.
 */
export default function StepPeriodContent({
    searchMode,
    periodSelectOptions,
    pendingListPeriod,
    pendingCustomFrom,
    pendingCustomTo,
    promoOptions,
    selectedPromoCode,
    loadingPromos,
    error,
    warehouseError,
    warehouseSearchLoading,
    warehouseFiltersLoading,
    warehouseFiltersOptionsForPanel,
    warehouseDraftFilters,
    lockInteractions,
    onSetPendingListPeriod,
    onSetSelectedPromoCode,
    onSetError,
    onSetListPeriod,
    onSetListCustomFrom,
    onSetListCustomTo,
    onSetPendingCustomFrom,
    onSetPendingCustomTo,
    onResetPromoDetailFilters,
    onPeriodConfirm,
    onWarehouseDraftChange,
    onWarehouseSearch,
    onWarehouseReset,
    promoOnlyAvailable,
    onPromoOnlyAvailableChange,
}: Props) {
    return (
      <div className="flex flex-col gap-4">
        {searchMode === "PROMO" && (
          <FDBox className="w-full" variant="gradient-simple" border={true} radius="md" pad="md">
            <div className="text-lg font-semibold">Promo/Listini</div>
            <div className="text-sm text-neutral-500 py-3">
              Cerca prodotti e disponibilità selezionando il periodo promo e la promo effettiva.
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col md:flex-row gap-2 items-stretch">
                <div className="flex-1">
                  <FDSelect
                    options={periodSelectOptions}
                    value={pendingListPeriod ?? null}
                    onChange={(v) => {
                      const nextPeriod = (
                        typeof v === "string" ? (v as PromoListPeriod) : null
                      ) as PromoListPeriod | null;
                      onSetPendingListPeriod(nextPeriod);
                      onSetSelectedPromoCode(null);
                      onSetError(null);

                      if (!nextPeriod) {
                        onSetListPeriod(null);
                        onSetListCustomFrom("");
                        onSetListCustomTo("");
                        return;
                      }

                      onSetListPeriod(nextPeriod);
                      if (nextPeriod !== "CUSTOM") {
                        onSetListCustomFrom("");
                        onSetListCustomTo("");
                      }
                    }}
                    placeholder="Scegli il periodo delle promo"
                    fullWidth
                    searchable={false}
                    clearable
                    radius="md"
                  />
                </div>

                {pendingListPeriod === "CUSTOM" && (
                  <div className="flex-1 min-w-[360px]">
                    <FDDate
                      range
                      value={{
                        from: pendingCustomFrom || undefined,
                        to: pendingCustomTo || undefined,
                      }}
                      onChange={(range) => {
                        onSetPendingCustomFrom(range.from ?? "");
                        onSetPendingCustomTo(range.to ?? "");
                        onSetListCustomFrom(range.from ?? "");
                        onSetListCustomTo(range.to ?? "");
                      }}
                      size="md"
                      radius="md"
                      variant="outline"
                      color="neutral"
                      fullWidth
                    />
                  </div>
                )}

                {pendingListPeriod && (
                  <div className="flex-1">
                    <FDSelect
                      options={promoOptions}
                      value={selectedPromoCode}
                      onChange={(value) => {
                        onSetSelectedPromoCode(typeof value === "string" ? value : null);
                        onResetPromoDetailFilters();
                      }}
                      placeholder={loadingPromos ? "Caricamento promo..." : "Scegli la promo"}
                      disabled={
                        !pendingListPeriod ||
                        (pendingListPeriod === "CUSTOM" && (!pendingCustomFrom || !pendingCustomTo))
                      }
                      fullWidth
                      clearable
                      radius="md"
                      searchable
                    />
                  </div>
                )}
              </div>

              {!!error && <div className="text-sm text-red-600 px-1">{error}</div>}
              <div className="flex items-center justify-between relative">
                <div className="flex items-center gap-3">
                  <FDSwitch
                    disabled={lockInteractions}
                    checked={promoOnlyAvailable}
                    onChange={onPromoOnlyAvailableChange}
                    size="md"
                    color="primary"
                    ariaLabel={
                      promoOnlyAvailable
                        ? "Mostra anche i prodotti non disponibili"
                        : "Mostra solo i prodotti disponibili"
                    }
                  />

                  <span
                    className={`text-sm font-medium ${promoOnlyAvailable ? "text-neutral-800 dark:text-neutral-200" : "text-neutral-500"}`}
                  >
                    Solo disponibili
                  </span>
                </div>
                <FDButton
                  data-tour="listiniPromo-scegliPeriodo-search"
                  variant="solid"
                  color="primary"
                  size="medium"
                  disabled={
                    loadingPromos ||
                    !pendingListPeriod ||
                    (pendingListPeriod === "CUSTOM" && (!pendingCustomFrom || !pendingCustomTo)) ||
                    !selectedPromoCode
                  }
                  onClick={onPeriodConfirm}
                >
                  Applica
                </FDButton>
                {lockInteractions && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      inset: 0,
                      zIndex: 10,
                      pointerEvents: "auto",
                    }}
                    onClickCapture={(e) => e.stopPropagation()}
                  />
                )}
              </div>
            </div>
          </FDBox>
        )}

        {searchMode === "WAREHOUSE" && (
          <WarehouseSearchPanel
            loading={warehouseSearchLoading || warehouseFiltersLoading}
            filterOptions={warehouseFiltersOptionsForPanel}
            value={warehouseDraftFilters}
            onChange={onWarehouseDraftChange}
            onSearch={onWarehouseSearch}
            onReset={onWarehouseReset}
          />
        )}

        {!!warehouseError && searchMode === "WAREHOUSE" && (
          <div className="text-sm text-red-600 px-1">{warehouseError}</div>
        )}
      </div>
    );
}