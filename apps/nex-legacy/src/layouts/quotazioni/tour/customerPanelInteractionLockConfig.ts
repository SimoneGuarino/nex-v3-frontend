import { buildCustomerPanelInteractionLockConfig } from "components/UI/panels/customersPanel/tour-system-utils/interactionLockConfig";

/**
 * Config lock per la scheda cliente nel tour "quotazioni".
 *
 * Manteniamo questo file come entry point locale del layout quotazioni,
 * ma la definizione reale delle regole vive ora nella factory condivisa.
 *
 * Vantaggio pratico:
 * se in futuro cambiamo la logica di lock della CustomersPanel,
 * aggiorniamo un solo punto e sia quotazioni sia altri tour restano allineati.
 */
export const quotazioniCustomerPanelInteractionLockConfig =
    buildCustomerPanelInteractionLockConfig("quotazioni");

