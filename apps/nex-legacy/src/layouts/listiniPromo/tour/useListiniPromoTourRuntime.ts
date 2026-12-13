import { useCallback, useEffect, useMemo } from "react";
import type { Dispatch, SetStateAction } from "react";
import type {
    WarehouseFiltersResponse,
    WarehouseSearchFilters,
    WarehouseSearchResponse,
} from "../fetchdatas/promos/warehouseData";
import {
    buildListiniPromoTourMockWarehouseSearchResponse,
    isListiniPromoWarehouseTourSegment,
    LISTINI_PROMO_TOUR_FAKE_BRAND_CODE,
    withListiniPromoTourFakeBrand,
} from "./actions";

type SearchMode = "PROMO" | "WAREHOUSE";
type StepMode = "PERIOD" | "LIST";

type UseListiniPromoTourRuntimeParams = {
    isTourOpen: boolean;
    activeStepSelector?: string;
    searchMode: SearchMode;
    warehouseFiltersOptions: WarehouseFiltersResponse["filters"] | null;
    pageSize: number;
    buildDefaultWarehouseFilters: () => WarehouseSearchFilters;
    toWarehouseListinoOptions: (items: WarehouseSearchResponse["items"] | undefined) => any[];
    mapWarehouseResponseToPromoDetails: (response: WarehouseSearchResponse) => any;
    setStep: Dispatch<SetStateAction<StepMode>>;
    setSearchMode: Dispatch<SetStateAction<SearchMode>>;
    setExpanded: Dispatch<SetStateAction<boolean>>;
    setPromoDetails: Dispatch<SetStateAction<any>>;
    setFiltersOpen: Dispatch<SetStateAction<boolean>>;
    setSortOpen: Dispatch<SetStateAction<boolean>>;
    setAdvancedOpen: Dispatch<SetStateAction<boolean>>;
    setDownloadMenuOpen: Dispatch<SetStateAction<boolean>>;
    setCsvMenuOpen: Dispatch<SetStateAction<boolean>>;
    setWarehouseDialogOpen: Dispatch<SetStateAction<boolean>>;
    setWarehouseError: Dispatch<SetStateAction<string | null>>;
    setDetailsError: Dispatch<SetStateAction<string | null>>;
    setHasAnimatedResults: Dispatch<SetStateAction<boolean>>;
    setSelectedPromoCode: Dispatch<SetStateAction<string | null>>;
    setListPeriod: Dispatch<SetStateAction<any>>;
    setPeriod: Dispatch<SetStateAction<any>>;
    setWarehouseListinoOptions: Dispatch<SetStateAction<any[]>>;
    setWarehouseAppliedFilters: Dispatch<SetStateAction<WarehouseSearchFilters>>;
    setWarehouseDraftFilters: Dispatch<SetStateAction<WarehouseSearchFilters>>;
    setWarehouseDetailFilters: Dispatch<SetStateAction<WarehouseSearchFilters>>;
    setWarehouseListinoPresetAuto: Dispatch<SetStateAction<boolean>>;
};

/**
 * Runtime tour dedicato a Listini/Promo.
 *
 * Obiettivo:
 * - isolare in un file unico la logica tour-only della pagina;
 * - alleggerire `index.tsx` lasciando solo wiring e UI business.
 */
export function useListiniPromoTourRuntime(params: UseListiniPromoTourRuntimeParams): {
    warehouseFiltersOptionsForPanel: WarehouseFiltersResponse["filters"] | null;
    restoreWarehouseTourSegmentScene: () => void;
    restoreInitialTourStartScene: () => void;
} {
    const {
        isTourOpen,
        activeStepSelector,
        searchMode,
        warehouseFiltersOptions,
        pageSize,
        buildDefaultWarehouseFilters,
        toWarehouseListinoOptions,
        mapWarehouseResponseToPromoDetails,
        setStep,
        setSearchMode,
        setExpanded,
        setPromoDetails,
        setFiltersOpen,
        setSortOpen,
        setAdvancedOpen,
        setDownloadMenuOpen,
        setCsvMenuOpen,
        setWarehouseDialogOpen,
        setWarehouseError,
        setDetailsError,
        setHasAnimatedResults,
        setSelectedPromoCode,
        setListPeriod,
        setPeriod,
        setWarehouseListinoOptions,
        setWarehouseAppliedFilters,
        setWarehouseDraftFilters,
        setWarehouseDetailFilters,
        setWarehouseListinoPresetAuto,
    } = params;

    /**
     * Opzioni filtri da mostrare nel pannello magazzino durante il tour.
     *
     * Regola:
     * - nel segmento warehouse del tour aggiungiamo il brand demo;
     * - fuori da quel segmento torniamo alle opzioni reali senza alterazioni.
     */
    const warehouseFiltersOptionsForPanel = useMemo(() => {
        const isWarehouseTourSegmentActive =
            isTourOpen &&
            searchMode === "WAREHOUSE" &&
            isListiniPromoWarehouseTourSegment(activeStepSelector);

        if (!isWarehouseTourSegmentActive) return warehouseFiltersOptions;
        return withListiniPromoTourFakeBrand(warehouseFiltersOptions);
    }, [isTourOpen, searchMode, activeStepSelector, warehouseFiltersOptions]);

    /**
     * Ripristina la scena demo del segmento tour "Interroga magazzino".
     *
     * - quando si naviga backward tra `mode-switch` e gli step warehouse finali,
     *   vogliamo tornare sempre a stato coerente (WAREHOUSE + prodotto demo fake).
     * - centralizzare qui evita di duplicare setState nelle actions del tour.
     */
    const restoreWarehouseTourSegmentScene = useCallback(() => {
        const tourFilters: WarehouseSearchFilters = {
            ...buildDefaultWarehouseFilters(),
            brands: [LISTINI_PROMO_TOUR_FAKE_BRAND_CODE], // Il brand dimostrativo viene inserito come selezione multipla, usando la stessa struttura della ricerca reale.
        };
        const mockResponse = buildListiniPromoTourMockWarehouseSearchResponse(tourFilters, pageSize);
        const nextWarehouseListinoOptions = toWarehouseListinoOptions(mockResponse.items);
        const nextFilters = tourFilters;

        setSearchMode("WAREHOUSE");
        setStep("LIST");
        setExpanded(true);
        setSelectedPromoCode(null);
        setListPeriod(null);
        setPeriod(null);
        setWarehouseListinoOptions(nextWarehouseListinoOptions);
        setWarehouseAppliedFilters(nextFilters);
        setWarehouseDraftFilters(nextFilters);
        setWarehouseDetailFilters(nextFilters);
        setWarehouseListinoPresetAuto(true);
        setPromoDetails(mapWarehouseResponseToPromoDetails(mockResponse));
        setHasAnimatedResults(false);
    }, [
        buildDefaultWarehouseFilters,
        pageSize,
        toWarehouseListinoOptions,
        setSearchMode,
        setStep,
        setExpanded,
        setSelectedPromoCode,
        setListPeriod,
        setPeriod,
        setWarehouseListinoOptions,
        setWarehouseAppliedFilters,
        setWarehouseDraftFilters,
        setWarehouseDetailFilters,
        setWarehouseListinoPresetAuto,
        setPromoDetails,
        mapWarehouseResponseToPromoDetails,
        setHasAnimatedResults,
    ]);

    /**
     * Reset iniziale del tour listiniPromo.
     *
     * Obiettivo:
     * ogni avvio/riavvio deve ripartire dalla schermata index (`PERIOD`),
     * indipendentemente dal punto in cui l'utente si trovava prima.
     */
    const restoreInitialTourStartScene = useCallback(() => {
        const defaults = buildDefaultWarehouseFilters();
        setStep("PERIOD");
        setSearchMode("WAREHOUSE");
        setExpanded(false);
        setPromoDetails(null);
        setFiltersOpen(false);
        setSortOpen(false);
        setAdvancedOpen(false);
        setDownloadMenuOpen(false);
        setCsvMenuOpen(false);
        setWarehouseDialogOpen(false);
        setWarehouseError(null);
        setDetailsError(null);
        setHasAnimatedResults(false);

        // Manteniamo i filtri warehouse coerenti col default della sezione.
        setWarehouseAppliedFilters(defaults);
        setWarehouseDraftFilters(defaults);
        setWarehouseDetailFilters(defaults);
        setWarehouseListinoOptions([]);
        setWarehouseListinoPresetAuto(true);
    }, [
        buildDefaultWarehouseFilters,
        setStep,
        setSearchMode,
        setExpanded,
        setPromoDetails,
        setFiltersOpen,
        setSortOpen,
        setAdvancedOpen,
        setDownloadMenuOpen,
        setCsvMenuOpen,
        setWarehouseDialogOpen,
        setWarehouseError,
        setDetailsError,
        setHasAnimatedResults,
        setWarehouseAppliedFilters,
        setWarehouseDraftFilters,
        setWarehouseDetailFilters,
        setWarehouseListinoOptions,
        setWarehouseListinoPresetAuto,
    ]);

    /**
     * Cleanup del brand demo:
     * appena usciamo dal segmento tour warehouse, rimuoviamo il valore fake
     * dagli stati filtro per evitare che resti appeso nella fase promo/listini.
     */
    useEffect(() => {
        const isWarehouseTourSegmentActive =
            isTourOpen &&
            searchMode === "WAREHOUSE" &&
            isListiniPromoWarehouseTourSegment(activeStepSelector);

        if (isWarehouseTourSegmentActive) return;

        const clearFakeBrand = (filters: WarehouseSearchFilters): WarehouseSearchFilters => {
            const selectedBrands = filters.brands ?? [];

            // Se il brand demo non è selezionato, manteniamo lo stesso oggetto.
            if (!selectedBrands.includes(LISTINI_PROMO_TOUR_FAKE_BRAND_CODE)) return filters;

            // Rimuoviamo solamente il brand demo. Eventuali brand reali selezionati insieme al valore demo vengono mantenuti.
            return {
                ...filters,
                brands: selectedBrands.filter((brandCode) => brandCode !== LISTINI_PROMO_TOUR_FAKE_BRAND_CODE),
            };
        };

        setWarehouseDraftFilters((prev) => clearFakeBrand(prev));
        setWarehouseAppliedFilters((prev) => clearFakeBrand(prev));
        setWarehouseDetailFilters((prev) => clearFakeBrand(prev));
    }, [
        isTourOpen,
        searchMode,
        activeStepSelector,
        setWarehouseDraftFilters,
        setWarehouseAppliedFilters,
        setWarehouseDetailFilters,
    ]);

    return {
        warehouseFiltersOptionsForPanel,
        restoreWarehouseTourSegmentScene,
        restoreInitialTourStartScene,
    };
}
