/**
 * Barrel file del tour Sinistri COFACE.
 *
 * A cosa serve:
 * - raccoglie in un solo punto tutti gli export del tour di sezione;
 * - evita import lunghi e sparsi tra `actions`, `steps` e hook UI;
 * - rende più semplice evolvere la struttura interna della cartella `tour`
 *   senza dover aggiornare tutti i file che la consumano.
 *
 * Uso tipico:
 * i componenti esterni importano da qui (`./tour`) invece di puntare
 * direttamente ai singoli file interni.
 */
export { buildSinistriCofaceTourActions } from "./actions";
export { sinistriCustomerPanelInteractionLockConfig } from "./customerPanelInteractionLockConfig";
export {
    buildSinistriCofaceTourSteps,
    SINISTRI_COFACE_MAIN_STEPS,
    SINISTRI_COFACE_RESTART_STEPS,
    SINISTRI_COFACE_TOUR_SELECTORS,
} from "./steps";
export {
    DEFAULT_SINISTRI_COFACE_TOUR_PERMISSIONS,
    type SinistriCofaceTourPermissions,
} from "./types";
export { useSinistriCofaceTourUi } from "./useSinistriCofaceTourUi";
