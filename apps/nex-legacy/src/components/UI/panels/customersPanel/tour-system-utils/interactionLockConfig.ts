import type { CustomersPanelInteractionLockConfig } from "./types";
import {
    CUSTOMER_PANEL_CLOSE_STEP_SELECTOR,
    CUSTOMER_PANEL_CONTENT_STEP_SELECTORS,
} from "./tours";

/**
 * Factory condivisa per il lock interazioni della scheda cliente nei tour.
 *
 * Perché esiste:
 * - evita di duplicare la stessa config in piu layout;
 * - mantiene allineati lock e step usando i selector condivisi;
 * - lascia ai singoli layout solo la scelta della `tourKey`.
 *
 * In pratica:
 * - ogni layout dice solo "questa config vale per il tour X";
 * - il comportamento del lock resta sempre uguale e centralizzato qui.
 */
export function buildCustomerPanelInteractionLockConfig(
    tourKey: string,
): CustomersPanelInteractionLockConfig {
    return {
        enabled: true,
        byTourKey: {
            [tourKey]: [
                {
                    /**
                     * Durante gli step di contenuto della scheda cliente:
                     * - blocchiamo il body del pannello;
                     * - blocchiamo la X principale;
                     * - blocchiamo chiusura via backdrop ed ESC.
                     *
                     * Questo evita che l'utente chiuda o modifichi il pannello
                     * mentre il tour sta spiegando la scheda.
                     */
                    stepSelectors: CUSTOMER_PANEL_CONTENT_STEP_SELECTORS,
                    lockBodyInteractions: true,
                    disablePrimaryClose: true,
                    blockBackdropClose: true,
                    blockEscClose: true,
                },
                {
                    /**
                     * Durante lo step finale di chiusura:
                     * - il contenuto resta bloccato;
                     * - la X viene riabilitata;
                     * - backdrop ed ESC restano disabilitati.
                     *
                     * In questo modo il tour obbliga la chiusura dal punto giusto:
                     * il bottone X mostrato nello step dedicato.
                     */
                    stepSelectors: [CUSTOMER_PANEL_CLOSE_STEP_SELECTOR],
                    lockBodyInteractions: true,
                    disablePrimaryClose: false,
                    blockBackdropClose: true,
                    blockEscClose: true,
                },
            ],
        },
    };
}
