import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { WarehouseFiltersResponse, WarehouseSearchResponse, WarehouseSearchFilters } from "../fetchdatas/promos/warehouseData";

type SetBoolean = Dispatch<SetStateAction<boolean>>;
type SetStep = Dispatch<SetStateAction<"PERIOD" | "LIST">>;
type TourActionFn = (currStep?: number, skip?: (to: number) => void, reqFromBack?: boolean) => void;

type BuildListiniPromoTourActionsParams = {
    setExpanded: SetBoolean;
    setPromoDetails: Dispatch<SetStateAction<any>>;
    setFiltersOpen: SetBoolean;
    setSortOpen: SetBoolean;
    setAdvancedOpen: SetBoolean;
    setDownloadMenuOpen: SetBoolean;
    setCsvMenuOpen: SetBoolean;
    setWarehouseDialogOpen: SetBoolean;
    setStep: SetStep;
    lastStepRef: MutableRefObject<number>;
    /**
     * Callback opzionale per ripristinare la scena warehouse demo del tour.
     *
     * Serve nei backward attorno allo step "mode-switch":
     * - tornando da `listiniPromo-prezzo-wel-2` a `listiniPromo-mode-switch`;
     * - tornando da `listiniPromo-mode-switch` a `listiniPromo-prezzo-promo-2`.
     */
    restoreWarehouseTourSegmentScene?: () => void;
    /**
     * Callback opzionale per forzare l'avvio tour dalla schermata index.
     *
     * Viene invocata allo step 0 (welcome) per garantire che ogni start/restart
     * del tour parta sempre dal contesto iniziale della pagina.
     */
    restoreInitialTourStartScene?: () => void;
};

/**
 * Codice brand demo usato esclusivamente nel segmento tour "Interroga magazzino".
 *
 * Nota:
 * - non viene mai inviato al backend;
 * - serve solo per avere una scelta brand sempre valida durante la demo guidata.
 */
export const LISTINI_PROMO_TOUR_FAKE_BRAND_CODE = "TB";

/**
 * Label leggibile del brand demo mostrato nella select.
 */
export const LISTINI_PROMO_TOUR_FAKE_BRAND_LABEL = "TOUR - Brand Demo";
/**
 * Codice prodotto demo usato nel mock della ricerca magazzino tour-only.
 *
 * Lo esportiamo per poter riconoscere in modo sicuro la riga fake durante
 * i cleanup (es. chiusura tour).
 */
export const LISTINI_PROMO_TOUR_FAKE_PRODUCT_CODE = "TOUR-LP-001";

/**
 * Selector che identifica lo step di switch modalità.
 * Da questo punto in poi il fake brand non deve più essere attivo.
 */
export const LISTINI_PROMO_TOUR_MODE_SWITCH_SELECTOR = '[data-tour="listiniPromo-mode-switch"]';

/**
 * Segmento selector-driven dove il fake deve restare attivo:
 * solo la prima parte del tour dedicata all'Interroga magazzino.
 */
const LISTINI_PROMO_TOUR_WAREHOUSE_SEGMENT_SELECTORS = new Set<string>([
    '[data-tour="listiniPromo-wel"]',
    '[data-tour="interroga-magazzino"]',
    '[data-tour="listiniPromo-select-brand"]',
    '[data-tour="listiniPromo-select-brand-menu"]',
    '[data-tour="listiniPromo-start-interrogazione"]',
    '[data-tour="listiniPromo-details"]',
    '[data-tour="listiniPromo-topbar-search"]',
    '[data-tour="listiniPromo-AS-panel"]',
    '[data-tour="listiniPromo-AS-close"]',
    '[data-tour="listiniPromo-filters"]',
    '[data-tour="listiniPromo-filters-panel"]',
    '[data-tour="listiniPromo-vista"]',
    '[data-tour="listiniPromo-download"]',
    '[data-tour="listiniPromo-download-menu"]',
    '[data-tour="listiniPromo-download-csv"]',
    '[data-tour="listiniPromo-download-warehouse"]',
    '[data-tour="listiniPromo-card"]',
    '[data-tour="listiniPromo-disp-magazzino"]',
    '[data-tour="listiniPromo-disp-magazzino-2"]',
    '[data-tour="listiniPromo-prezzo-promo"]',
    '[data-tour="listiniPromo-prezzo-promo-2"]',
    LISTINI_PROMO_TOUR_MODE_SWITCH_SELECTOR,
]);

/**
 * Verifica se il selector attivo appartiene al segmento warehouse del tour.
 */
export function isListiniPromoWarehouseTourSegment(activeStepSelector?: string): boolean {
    if (!activeStepSelector) return false;
    return LISTINI_PROMO_TOUR_WAREHOUSE_SEGMENT_SELECTORS.has(activeStepSelector);
}

/**
 * Inserisce il brand demo nelle opzioni disponibili.
 *
 * Implementazione idempotente:
 * se il brand è già presente non duplichiamo l'entry.
 */
export function withListiniPromoTourFakeBrand(
    filters: WarehouseFiltersResponse["filters"] | null
): WarehouseFiltersResponse["filters"] | null {
    if (!filters) return filters;

    const hasFakeBrand = (filters.brands ?? []).some((item) => item.code === LISTINI_PROMO_TOUR_FAKE_BRAND_CODE);
    if (hasFakeBrand) return filters;

    return {
        ...filters,
        brands: [
            {
                code: LISTINI_PROMO_TOUR_FAKE_BRAND_CODE,
                prefix: LISTINI_PROMO_TOUR_FAKE_BRAND_CODE,
                description: LISTINI_PROMO_TOUR_FAKE_BRAND_LABEL,
            },
            ...(filters.brands ?? []),
        ],
    };
}

/**
 * Verifica se la ricerca magazzino va gestita in mock tour-only.
 */
export function shouldUseListiniPromoTourWarehouseMockSearch(params: {
    isTourOpen: boolean;
    activeStepSelector?: string;
    filters: WarehouseSearchFilters;
}): boolean {
    const { isTourOpen, activeStepSelector, filters } = params;
    if (!isTourOpen) return false;
    if (!isListiniPromoWarehouseTourSegment(activeStepSelector)) return false;
    return (filters.brands ?? []).includes(LISTINI_PROMO_TOUR_FAKE_BRAND_CODE);
}

/**
 * Risposta mock minima e coerente con lo shape backend:
 * garantisce dati validi per tutti gli step successivi del blocco warehouse.
 */
export function buildListiniPromoTourMockWarehouseSearchResponse(
    filters: WarehouseSearchFilters,
    pageSize: number
): WarehouseSearchResponse {
    const nowIso = new Date().toISOString();
    const requestedListino = Array.isArray(filters.listino) ? filters.listino[0] : filters.listino;
    const listinoCode = String(requestedListino ?? "03").trim() || "03";

    return {
        items: [
            {
                productCode: LISTINI_PROMO_TOUR_FAKE_PRODUCT_CODE,
                denominazioneUscita: "Notebook Demo Tour",
                descrizioneArticolo: 'Notebook 14" demo per tour Interroga magazzino',
                brandPrefix: LISTINI_PROMO_TOUR_FAKE_BRAND_CODE,
                brandDescription: LISTINI_PROMO_TOUR_FAKE_BRAND_LABEL,
                lineCode: "NBNE",
                lineDescription: "NOTEBOOK ULTRABOOK TABLET",
                groupCode: "NB",
                groupDescription: "NOTEBOOK",
                familyCode: "NBP",
                familyDescription: 'NOTEBOOK DA 11.6" A 14"',
                disponibilitaTotale: 18,
                quantitaInArrivoTotale: 5,
                disponibilitaMagazzini: [
                    {
                        codiceMagazzino: "MI01",
                        descrizioneMagazzino: "Magazzino Milano",
                        disponibilita: 10,
                        quantitaOrdinata: 2,
                        quantitaInArrivo: 4,
                        dataConsegna: "2026-12-01",
                    },
                    {
                        codiceMagazzino: "RM01",
                        descrizioneMagazzino: "Magazzino Roma",
                        disponibilita: 8,
                        quantitaOrdinata: 1,
                        quantitaInArrivo: 1,
                        dataConsegna: "2027-06-12",
                    },
                ],
                listini: [
                    {
                        promoCode: "MAGAZZINO",
                        promoDescription: "Interrogazione magazzino",
                        startDate: null,
                        endDate: null,
                        codiceListino: listinoCode,
                        descrizioneListino: "Listino Demo Tour",
                        firstTierPrice: 999.9,
                        firstTierQtyFrom: 1,
                        firstTierQtyTo: null,
                        firstTierDiscount: 0,
                        secondTierPrice: null,
                        secondTierQtyFrom: null,
                        secondTierQtyTo: null,
                        secondTierDiscount: null,
                    },
                ],
                selectedListinoPrice: 999.9,
                selectedListinoCode: listinoCode,
                customerPriceRequested: Boolean(filters.customer?.code),
                selectedCustomerPrice: filters.customer ? 899.9 : null,
                selectedPromoPrice: null,
                hasActivePromo: false,
                activePromoCode: null,
                activePromoDescription: null,
                activePromoStartDate: null,
                activePromoEndDate: null,
            },
        ],
        pagination: {
            offset: 0,
            limit: pageSize,
            totalItems: 1,
            returnedItems: 1,
        },
        metadata: {
            generatedAt: nowIso,
            partial: false,
            filters: {
                brands: filters.brands ?? [],
                lines: filters.lines ?? [],
                groups: filters.groups ?? [],
                families: filters.families ?? [],
                productCode: String(filters.productCode ?? ""),
                description: String(filters.description ?? ""),
            },
            customerCode: filters.customer?.code ?? null,
            promoCode: null,
            period: null,
            listini: [listinoCode],
            warehouses: [],
        },
    };
}

/**
 * Factory delle actions del tour listiniPromo.
 *
 * Obiettivo:
 * - alleggerire `index.tsx` spostando solo la regia actions già esistente;
 * - mantenere inalterata la logica degli step.
 */
export function buildListiniPromoTourActions({
    setExpanded,
    setPromoDetails,
    setFiltersOpen,
    setSortOpen,
    setAdvancedOpen,
    setDownloadMenuOpen,
    setCsvMenuOpen,
    setWarehouseDialogOpen,
    setStep,
    lastStepRef,
    restoreWarehouseTourSegmentScene,
    restoreInitialTourStartScene,
}: BuildListiniPromoTourActionsParams): Record<number, TourActionFn> {
    const ensurePeriodScreen = () => {
        setStep("PERIOD");
        setExpanded(false);
        setPromoDetails(null);
        setFiltersOpen(false);
        setSortOpen(false);
        setAdvancedOpen(false);
    };

    return {
        /**
         * Start/restart tour:
         * forziamo sempre la scena iniziale index della sezione.
         */
        0: () => {
            lastStepRef.current = 0;
            restoreInitialTourStartScene?.();
        },
        4: () => { lastStepRef.current = 4; ensurePeriodScreen(); },
        /**
         * IMPORTANTE:
         * lo step 5 è `listiniPromo-details` (risultati interrogazione magazzino).
         *
         * In precedenza qui chiamavamo `ensurePeriodScreen()`, ma questo forzava
         * `step="PERIOD"` e riportava la UI alla schermata iniziale quando l'utente
         * tornava indietro dallo step 6 (`listiniPromo-topbar-search`) allo step 5.
         *
         * Qui lasciamo volutamente un no-op per non alterare il contesto LIST.
         */
        5: () => { lastStepRef.current = 5; },
        6: () => { setAdvancedOpen(false); },
        7: () => { setAdvancedOpen(true); },
        8: () => { setAdvancedOpen(true); },
        9: () => { setAdvancedOpen(false); setFiltersOpen(false); },
        10: () => { setFiltersOpen(true); },
        11: () => { setFiltersOpen(false); },
        12: () => { setDownloadMenuOpen(false); setCsvMenuOpen(false); },
        13: () => { setDownloadMenuOpen(true); setCsvMenuOpen(false); },
        14: () => { setDownloadMenuOpen(false); setCsvMenuOpen(true); },
        15: () => { setDownloadMenuOpen(false); setCsvMenuOpen(false); },
        16: () => { setWarehouseDialogOpen(false); },
        17: () => { setWarehouseDialogOpen(true); },
        18: () => { setWarehouseDialogOpen(false); },
        19: (_curr, _skip, reqFromBack) => {
            /**
             * Backward da "mode-switch" verso "prezzo-promo-2":
             * prima riallineiamo la scena warehouse demo, poi riapriamo la modale.
             */
            if (reqFromBack) {
                restoreWarehouseTourSegmentScene?.();
            }
            setWarehouseDialogOpen(true);
        },
        20: (_curr, _skip, reqFromBack) => {
            /**
             * Backward da "prezzo-wel-2" verso "mode-switch":
             * rimettiamo esplicitamente il contesto warehouse, così il click
             * sullo switch riporta a PROMO (e non rompe il tour).
             */
            if (reqFromBack) {
                restoreWarehouseTourSegmentScene?.();
            }
            setWarehouseDialogOpen(false);
        },

        27: () => { setAdvancedOpen(false); },
        28: () => { setAdvancedOpen(true); },
        29: () => { setAdvancedOpen(true); },
        30: () => { setAdvancedOpen(false); setFiltersOpen(false); },
        31: () => { setFiltersOpen(true); },
        32: () => { setFiltersOpen(false); },
        33: () => { setDownloadMenuOpen(false); setCsvMenuOpen(false); },
        34: () => { setDownloadMenuOpen(true); setCsvMenuOpen(false); },
        35: () => { setDownloadMenuOpen(false); setCsvMenuOpen(true) },
        36: () => { setDownloadMenuOpen(false); setCsvMenuOpen(false) },
        37: () => { setWarehouseDialogOpen(false); },
        38: () => { setWarehouseDialogOpen(true); },
        39: () => { setWarehouseDialogOpen(false); },
        40: () => { setWarehouseDialogOpen(true); },
        41: () => { setWarehouseDialogOpen(false); },
    };
}
