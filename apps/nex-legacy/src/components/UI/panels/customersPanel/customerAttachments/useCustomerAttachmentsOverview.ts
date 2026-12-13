/**
 * Hook per il riepilogo Allegati Cliente nella scheda principale.
 * Interroga Drive con limit=1 perché al riepilogo servono conteggio e permessi,
 * non l’intero elenco. L’identità del cliente fa parte della chiave di validità.
 */

import React from "react";
import { listCustomerAttachments, type CustomerAttachmentsPage } from "./api";

/**
 * Lightweight customer-file overview for the primary customer sheet.
 * One-item request: the API still returns an authoritative total and permissions.
 * The response is keyed by customer to avoid showing the previous customer's data
 * during a rapid navigation. Restricted external-profiling views never request it.
 */


// ——————————————————————————————————————————————————————————
// CUSTOM HOOK & PUBLIC CONTRACT
// ——————————————————————————————————————————————————————————
// Interfaccia: enabled evita fetch per schede esterne/tour non autorizzati; refresh invalida la GET.

/**
 * Restituisce data, loading, error e refresh per il cliente corrente.
 * Una risposta ritardata di un cliente precedente non può essere resa nel riepilogo.
 */
export function useCustomerAttachmentsOverview(enabled: boolean, customerCode: string) {
  const code = String(customerCode ?? "").trim();


// ——————————————————————————————————————————————————————————
// STATE & REQUEST INVALIDATION
// ——————————————————————————————————————————————————————————
// version è un contatore di refresh; state registra anche il codice cliente proprietario.

/**
 * Incrementare version provoca un nuovo fetch senza alterare customerCode.
 */
  const [version, setVersion] = React.useState(0);
/**
 * Snapshot remoto con stato di caricamento ed errore associati a un codice cliente.
 */
  const [state, setState] = React.useState<{
    code: string; data: CustomerAttachmentsPage | null; loading: boolean; error: string;
  }>({ code: "", data: null, loading: false, error: "" });



// ——————————————————————————————————————————————————————————
// MEMOIZED CALLBACKS
// ——————————————————————————————————————————————————————————
// Callback stabile passata a card e pannello dettaglio.

  const refresh = React.useCallback(() => setVersion(v => v + 1), []);



// ——————————————————————————————————————————————————————————
// SIDE EFFECTS & CLEANUP
// ——————————————————————————————————————————————————————————
// Una sola GET autorevole per versione/cliente; AbortController evita aggiornamenti dopo unmount.

/**
 * Effettua l’hydration del riepilogo e azzera il dato quando disabled o senza cliente.
 */
  React.useEffect(() => {
    if (!enabled || !code) {
      setState({ code, data: null, loading: false, error: "" });
      return;
    }
    const controller = new AbortController();
    setState({ code, data: null, loading: true, error: "" });
    listCustomerAttachments(code, 1, controller.signal, 1)
      .then(data => {
        if (!controller.signal.aborted) setState({ code, data, loading: false, error: "" });
      })
      .catch(err => {
        if (!controller.signal.aborted) setState({ code, data: null, loading: false, error: err?.message ?? "Allegati non disponibili" });
      });
    return () => controller.abort();
  }, [enabled, code, version]);



// ——————————————————————————————————————————————————————————
// DERIVED STATE & RETURN VALUE
// ——————————————————————————————————————————————————————————
// La selezione del codice corrente prevale sullo snapshot eventualmente obsoleto.

  const current = enabled && state.code === code;
  return {
    data: current ? state.data : null,
    loading: enabled && Boolean(code) && (!current || state.loading),
    error: current ? state.error : "",
    refresh,
  };
}
