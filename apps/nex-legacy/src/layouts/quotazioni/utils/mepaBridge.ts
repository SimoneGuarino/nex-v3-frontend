import type { QuotazioneDTO } from "../types/quotations";

/**
 * Riconosce una quotazione creata realmente dal bridge Gare MEPA AI.
 * Il marker `integration` è quello corrente; `mepaBridge` mantiene compatibili
 * le quotazioni create dalla precedente implementazione dello stesso bridge.
 */
export function isMepaAiBridgeQuotation(
    quotation: Pick<QuotazioneDTO, "integration" | "mepaBridge"> | null | undefined,
): boolean {
    // Il marker corrente viene scritto da Orders quando consuma l'handoff firmato dal Tender Assistant.
    const hasCurrentBridgeMarker =
        quotation?.integration?.mepa?.source?.type === "MEPA_TENDER_ASSISTANT";

    // Il fallback vale solo per il vecchio bridge condiviso, non per una generica tipologia MEPA.
    const hasLegacyBridgeMarker =
        quotation?.mepaBridge?.source === "MEPA_TOOL" && quotation?.mepaBridge?.shared === true;

    return hasCurrentBridgeMarker || hasLegacyBridgeMarker;
}
