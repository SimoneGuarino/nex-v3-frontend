import { buildCustomerPanelInteractionLockConfig } from "components/UI/panels/customersPanel/tour-system-utils/interactionLockConfig";

/**
 * Config lock della scheda cliente per il tour Sinistri COFACE.
 *
 * Manteniamo il file locale per avere un punto d'ingresso chiaro nel layout,
 * mentre la forma della config resta centralizzata nel modulo condiviso.
 *
 * Questo file non definisce più le regole a mano:
 * si limita a dichiarare che, in questo layout, il lock deve rispondere
 * alla tour key `sinistri`.
 */
export const sinistriCustomerPanelInteractionLockConfig =
    buildCustomerPanelInteractionLockConfig("sinistri");
