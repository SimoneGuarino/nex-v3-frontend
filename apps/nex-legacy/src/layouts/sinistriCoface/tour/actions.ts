import {
    CUSTOMER_PANEL_GLOBAL_CLOSE_STEP,
    CUSTOMER_PANEL_GLOBAL_OPEN_STEP,
} from "components/UI/panels/customersPanel/tour-system-utils/tours";
import type { Step } from "tour/types";
import { SINISTRI_COFACE_TOUR_SELECTORS } from "./steps";
import type {
    SinistriCofaceModPanelTab,
    SinistriCofacePracticeInfoTab,
} from "./useSinistriCofaceTourUi";

type TourActionFn = (
    currStep?: number,
    skip?: (to: number) => void,
    reqFromBack?: boolean
) => void;

/**
 * Parametri semantici usati dalle actions del tour.
 *
 * Le actions non conoscono i dettagli del DOM: chiedono al controller UI di
 * aprire o chiudere i pannelli corretti e il resto della pagina resta ignaro.
 */
type BuildSinistriCofaceTourActionsParams = {
    // Apertura/chiusura pannello filtri.
    openFilters: () => void;
    closeFilters: () => void;
    // Apertura/chiusura pannello export.
    openExport: () => void;
    closeExport: () => void;
    // Apertura/chiusura menu metriche trend.
    openMetricsMenu: () => void;
    closeMetricsMenu: () => void;
    // Cambio tab della card pratica, usato dagli step tour della board.
    setPracticeInfoTab: (tab: SinistriCofacePracticeInfoTab) => void;
    // Riapertura/chiusura scheda cliente durante gli step dedicati.
    openCustomerPanelForTour: () => void;
    closeCustomerPanel: () => void;
    // Apertura/chiusura scheda modifiche durante gli step dedicati.
    // Il parametro `tab` serve a riaprire la modale gia sul contenuto giusto.
    openModPanel: (tab?: SinistriCofaceModPanelTab) => void;
    closeModPanel: () => void;
    // Reset completo della scena guidata quando il tour parte.
    resetTourScene: () => void;
    /**
     * Sequenza finale degli step già filtrata dai permessi.
     *
     * La usiamo per allineare le actions agli indici reali del tour corrente.
     */
    steps: Step[];
};

/**
 * Factory delle actions del tour Sinistri COFACE.
 *
 * Scelta chiave:
 * non usiamo più indici hardcoded come 19, 20, 21.
 * Quando un blocco viene saltato per permessi, quegli indici cambiano.
 * Per evitare regressioni, associamo prima le actions ai selector logici e poi
 * costruiamo la mappa finale leggendo l'ordine reale degli step runtime.
 */
export function buildSinistriCofaceTourActions({
    openFilters,
    closeFilters,
    openExport,
    closeExport,
    openMetricsMenu,
    closeMetricsMenu,
    setPracticeInfoTab,
    openCustomerPanelForTour,
    closeCustomerPanel,
    openModPanel,
    closeModPanel,
    resetTourScene,
    steps,
}: BuildSinistriCofaceTourActionsParams): Record<number, TourActionFn> {
    const actionsBySelector: Partial<Record<string, TourActionFn>> = {
        [SINISTRI_COFACE_TOUR_SELECTORS.welcome]: () => { resetTourScene(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.filtersButton]: () => { closeFilters(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.filtersPanel]: () => { openFilters(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.exportButton]: () => { closeFilters(); closeExport(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.exportPanel]: () => { openExport(); },
        // Lo step del bottone create deve partire da una scena pulita:
        // la modale resta chiusa finché l'utente non clicca davvero il pulsante.
        [SINISTRI_COFACE_TOUR_SELECTORS.createButton]: () => { closeExport(); closeModPanel(); },
        // Quando il tour entra nella creazione, riportiamo sempre la modale
        // sulla prima tab per offrire un punto di ingresso coerente.
        [SINISTRI_COFACE_TOUR_SELECTORS.createPanel]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.boxes]: () => { closeExport(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.trendButton]: () => { closeMetricsMenu(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.trendPanel]: () => { openMetricsMenu(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.praticheBarChart]: () => { closeMetricsMenu(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.infoPractice]: () => { setPracticeInfoTab("summary"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeEconomics]: () => { setPracticeInfoTab("summary"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeEconomics]: () => { setPracticeInfoTab("economics"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.tabPracticeDetails]: () => { setPracticeInfoTab("economics"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.infoPracticeDetails]: () => { setPracticeInfoTab("details"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.clientiButton]: () => { closeCustomerPanel(); },
        [CUSTOMER_PANEL_GLOBAL_OPEN_STEP.selector ?? ""]: () => { openCustomerPanelForTour(); },
        [CUSTOMER_PANEL_GLOBAL_CLOSE_STEP.selector ?? ""]: () => { openCustomerPanelForTour(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modificheButton]: () => { closeModPanel(); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modifichePanel]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modDatiPratica]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modClienteAgente]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modDettPratica]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.tabValoriEconomici]: () => { openModPanel("practice"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.tabNoteEAllegati]: () => { openModPanel("economic"); },
        // Il bottone di chiusura del create vive nella tab Note e Allegati,
        // quindi prima di evidenziarlo ricostruiamo sempre quella scena.
        [SINISTRI_COFACE_TOUR_SELECTORS.createPanelClose]: () => { openModPanel("notes"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.modPanelClose]: () => { openModPanel("notes"); },
        [SINISTRI_COFACE_TOUR_SELECTORS.deleteButtonPractice]: () => { closeModPanel(); },
    };

    return steps.reduce<Record<number, TourActionFn>>((acc, step, index) => {
        if (!step.selector) {
            return acc;
        }

        const action = actionsBySelector[step.selector];
        if (action) {
            acc[index] = action;
        }

        return acc;
    }, {});
}
