/**
 * Contiene la logica di caricamento delle opzioni dei filtri warehouse
 * in base alle selezioni effettuate nei livelli superiori.
 *
 * Il reset dei livelli inferiori viene eseguito direttamente dagli onChange delle rispettive select.
 */

import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from "react";

import {
    fetchWarehouseFilters,
    type WarehouseFiltersResponse,
    type WarehouseSearchFilters,
} from "../fetchdatas/promos/warehouseData";



type UseWarehouseCascadeFiltersParams = {
    searchMode: "PROMO" | "WAREHOUSE";
    expanded: boolean;
    warehouseDraftFilters: WarehouseSearchFilters;
    warehouseDetailFilters: WarehouseSearchFilters;
    warehouseFiltersAbortController: MutableRefObject<AbortController | null>;
    setWarehouseFiltersLoading: Dispatch<SetStateAction<boolean>>;
    setWarehouseFiltersOptions: Dispatch<SetStateAction<WarehouseFiltersResponse["filters"] | null>>;
};

/**
 * Carica le opzioni warehouse disponibili in base ai filtri superiori
 * attualmente selezionati.
 *
 * Il reset completo dei livelli inferiori è gestito dalle select:
 * - modifica dei brand => reset di linee, gruppi e famiglie;
 * - modifica delle linee => reset di gruppi e famiglie;
 * - modifica dei gruppi => reset delle famiglie.
 */
export function useWarehouseCascadeFilters({
    searchMode,
    expanded,
    warehouseDraftFilters,
    warehouseDetailFilters,
    warehouseFiltersAbortController,
    setWarehouseFiltersLoading,
    setWarehouseFiltersOptions,
}: UseWarehouseCascadeFiltersParams) {
  const sourceFilters =
    searchMode === "WAREHOUSE" ? (expanded ? warehouseDetailFilters : warehouseDraftFilters) : {};

  const brandsKey = (sourceFilters.brands ?? []).join(",");
  const linesKey = (sourceFilters.lines ?? []).join(",");
  const groupsKey = (sourceFilters.groups ?? []).join(",");

  useEffect(() => {
    if (searchMode !== "WAREHOUSE") {
      warehouseFiltersAbortController.current?.abort();
      setWarehouseFiltersLoading(false);
      return;
    }

    const split = (key: string) => (key ? key.split(",") : []);

    const controller = new AbortController();

    warehouseFiltersAbortController.current?.abort();
    warehouseFiltersAbortController.current = controller;

    const isCurrent = () => warehouseFiltersAbortController.current === controller;

    setWarehouseFiltersLoading(true);

    fetchWarehouseFilters({
      abortController: warehouseFiltersAbortController,
      filters: {
        brands: split(brandsKey),
        lines: split(linesKey),
        groups: split(groupsKey),
      },
    })
      .then((res) => {
        if (!isCurrent()) return;

        setWarehouseFiltersOptions(res.filters);

        setWarehouseFiltersLoading(false);
      })
      .catch((err: any) => {
        if (err?.name === "AbortError" || !isCurrent()) return;
        console.error(err);
        setWarehouseFiltersOptions(null);
        setWarehouseFiltersLoading(false);
      });
    return () => {
      if (isCurrent()) {
        controller.abort();
      }
    };
  }, [
    searchMode,
    brandsKey,
    linesKey,
    groupsKey,
    warehouseFiltersAbortController,
    setWarehouseFiltersLoading,
    setWarehouseFiltersOptions
  ]);
}
