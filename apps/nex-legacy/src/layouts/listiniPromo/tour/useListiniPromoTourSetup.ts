import { useEffect, useMemo, useRef } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useSectionTour } from "tour/useSectionTour";
import type { Role } from "tour/types";
import { useTour } from "tour/TourProvider";
import {
    buildListiniPromoTourActions,
    LISTINI_PROMO_TOUR_FAKE_PRODUCT_CODE,
    buildListiniPromoTourMockWarehouseSearchResponse,
    shouldUseListiniPromoTourWarehouseMockSearch,
} from "./actions";
import { useListiniPromoTourRuntime } from "./useListiniPromoTourRuntime";
import type { WarehouseFiltersResponse, WarehouseSearchFilters, WarehouseSearchResponse } from "../fetchdatas/promos/warehouseData";

type SearchMode = "PROMO" | "WAREHOUSE";
type StepMode = "PERIOD" | "LIST";

type UseListiniPromoTourSetupParams = {
    userId?: string;
    userRole?: Role;
    searchMode: SearchMode;
    promoDetails: any;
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
    setCsvMenuOpen: Dispatch<SetStateAction<boolean>>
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
 * Setup completo del tour Listini/Promo.
 *
 * Obiettivo:
 * - concentrare in un solo hook tutta la regia tour della pagina;
 * - lasciare `index.tsx` focalizzata su UI e logica business.
 */
export function useListiniPromoTourSetup(params: UseListiniPromoTourSetupParams): {
    lockInteractions: boolean;
    warehouseFiltersOptionsForPanel: WarehouseFiltersResponse["filters"] | null;
    applyTourWarehouseMockSearchIfNeeded: (filters: WarehouseSearchFilters) => boolean;
} {
    const {
        userId,
        userRole,
        searchMode,
        promoDetails,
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

    const { isOpen, activeStepSelector } = useTour();
    const lockInteractions = isOpen && (activeStepSelector === '[data-tour="listiniPromo-wel"]' || activeStepSelector === '[data-tour="interroga-magazzino"]');

    const {
        warehouseFiltersOptionsForPanel,
        restoreWarehouseTourSegmentScene,
        restoreInitialTourStartScene,
    } = useListiniPromoTourRuntime({
        isTourOpen: isOpen,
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
    });

    const lastStepRef = useRef(0);
    const listiniPromoTourActions = useMemo(() => buildListiniPromoTourActions({
        setExpanded,
        setPromoDetails,
        setFiltersOpen,
        setSortOpen,
        setAdvancedOpen,
        setDownloadMenuOpen,
        setWarehouseDialogOpen,
        setCsvMenuOpen,
        setStep,
        lastStepRef,
        restoreWarehouseTourSegmentScene,
        restoreInitialTourStartScene,
    }), [setExpanded, setPromoDetails, setFiltersOpen, setSortOpen, setAdvancedOpen, setDownloadMenuOpen, setCsvMenuOpen, setWarehouseDialogOpen, setStep, restoreWarehouseTourSegmentScene, restoreInitialTourStartScene]);

    useSectionTour({
        id: "nex_v2_listiniPromo",
        version: "2.0.0",
        user: {
            id: userId ?? "",
            role: userRole ?? "Tester",
        },
        keys: "listiniPromo",
        actions: listiniPromoTourActions,
    });

    /**
     * Helper tour-only per il branch mock della ricerca magazzino.
     *
     * In questo modo `index.tsx` non deve conoscere `activeStepSelector`
     * né i dettagli del segmento tour warehouse.
     */
    const shouldUseTourWarehouseMockSearch = (filters: WarehouseSearchFilters) =>
        shouldUseListiniPromoTourWarehouseMockSearch({
            isTourOpen: isOpen,
            activeStepSelector,
            filters,
        });

    /**
     * Esegue il branch mock della ricerca magazzino solo quando serve.
     *
     * Ritorna:
     * - `true`  => branch tour gestito (la index deve fare early-return)
     * - `false` => proseguire con fetch reale
     */
    const applyTourWarehouseMockSearchIfNeeded = (filters: WarehouseSearchFilters): boolean => {
        if (!shouldUseTourWarehouseMockSearch(filters)) return false;

        const mockResponse = buildListiniPromoTourMockWarehouseSearchResponse(filters, pageSize);
        const nextWarehouseListinoOptions = toWarehouseListinoOptions(mockResponse.items);
        const requestedListino = Array.isArray(filters.listino)
            ? filters.listino[0]
            : filters.listino;

        const normalizedRequestedListino = String(requestedListino ?? "").trim();
        const defaultFilters = buildDefaultWarehouseFilters();

        const defaultListino = Array.isArray(defaultFilters.listino)
            ? defaultFilters.listino[0]
            : defaultFilters.listino;

        const normalizedDefaultListino = String(defaultListino ?? "").trim();

        const nextFilters: WarehouseSearchFilters = {
            ...filters,
            listino: normalizedRequestedListino || undefined,
        };

        /**
         * Il badge resta visibile solamente se:
         * - il listino era ancora considerato una preselezione automatica;
         * - la ricerca ha effettivamente utilizzato il listino predefinito.
         *
         * Se l'utente ha cancellato o modificato il listino, `current`  è già false e non viene riattivato.
         * La modifia al momento serve solo per rendere il codice robusto nel caso in cui il mock venga chiamato con un listino vuoto o modificato.
         */

        setWarehouseListinoPresetAuto((current) => current && normalizedRequestedListino !== "" && normalizedRequestedListino === normalizedDefaultListino);
        setWarehouseListinoOptions(nextWarehouseListinoOptions);
        setWarehouseAppliedFilters(nextFilters);
        setWarehouseDraftFilters(nextFilters);
        setWarehouseDetailFilters(nextFilters);
        setSelectedPromoCode(null);
        setListPeriod(null);
        setPeriod(null);
        setPromoDetails(mapWarehouseResponseToPromoDetails(mockResponse));
        setExpanded(true);
        setStep("LIST");
        setHasAnimatedResults(false);
        return true;
    };

    useEffect(() => {
        /**
         * Cleanup esplicito alla chiusura tour:
         * se la pagina sta mostrando il prodotto demo del tour, lo rimuoviamo.
         *
         * Nota:
         * - usiamo il codice prodotto fake come marker stabile;
         * - se non c'è il fake, non tocchiamo i risultati reali.
         */
        if (isOpen) return;

        const products = Array.isArray(promoDetails?.products) ? promoDetails.products : [];
        const hasFakeProduct = products.some(
            (item: any) => String(item?.productCode ?? "").trim() === LISTINI_PROMO_TOUR_FAKE_PRODUCT_CODE
        );

        if (!hasFakeProduct) return;

        /**
         * Richiesta UX:
         * quando il tour si chiude e stiamo mostrando il prodotto fake,
         * non dobbiamo tornare alla schermata "vuota" con solo switch.
         *
         * Manteniamo quindi il "secondo screen" (step LIST) in modalità
         * Interroga magazzino, ma con risultati reali svuotati.
         */
        setSearchMode("WAREHOUSE");
        setStep("LIST");
        setExpanded(true);
        setPromoDetails({
            promoCode: "MAGAZZINO",
            description: "Interrogazione magazzino",
            startDate: null,
            endDate: null,
            classification: null,
            visibility: null,
            productsCount: 0,
            products: [],
            pagination: {
                offset: 0,
                limit: pageSize,
                total: 0,
            },
            metadata: {
                generatedAt: new Date().toISOString(),
                partial: false,
            },
        });
    }, [isOpen, promoDetails, pageSize, setPromoDetails, setExpanded, setSearchMode, setStep]);

    return {
        lockInteractions,
        warehouseFiltersOptionsForPanel,
        applyTourWarehouseMockSearchIfNeeded,
    };
}
