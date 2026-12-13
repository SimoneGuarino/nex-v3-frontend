import { useEffect } from "react";
import { clearQuotationListSnapshot } from "../utils/quotationListState";

/**
 * Gestione temporanea dello stato della lista Quotazioni.
 *
 * I filtri applicati e la modalità di visibilità vengono conservati
 * esclusivamente in memoria tramite `quotationListState.ts`.
 *
 * Comportamento previsto:
 * - lo stato viene mantenuto durante le navigazioni interne al workflow
 *   Quotazioni, ad esempio lista → dettaglio → revisione → lista;
 * - lo stato viene cancellato quando si naviga verso un’altra sezione;
 * - lo stato viene automaticamente perso al refresh o alla chiusura
 *   della scheda, perché non viene usato alcun sistema di persistenza.
 *
 * Se in futuro viene aggiunta una nuova route appartenente al workflow:
 * 1. aggiungere il relativo pathname a `isQuotationWorkflowRoute`;
 * 2. utilizzare `useQuotationWorkflowExit()` nella nuova pagina,
 *    se questa è una route autonoma;
 * 3. includere nello snapshot eventuali nuovi filtri applicati.
 *
 * Non è necessario propagare lo snapshot tramite `navigate` o
 * `location.state`: tutte le pagine del workflow condividono lo stesso
 * stato temporaneo a livello di modulo.
 *
 * Alla dismissione della pagina controlla la destinazione corrente:
 * lo snapshot viene mantenuto nelle navigazioni interne a Quotazioni
 * e cancellato quando si passa a un’altra sezione.
 */

function isQuotationWorkflowRoute(pathname: string): boolean {
    return (
        pathname === "/commerciale/quotazioni" ||
        pathname.startsWith("/commerciale/quotazioni/") ||
        pathname.startsWith("/quotazioni/")
    );
}

export function useQuotationWorkflowExit(): void {
    useEffect(() => {
        return () => {
            if (!isQuotationWorkflowRoute(window.location.pathname)) {
                clearQuotationListSnapshot();
            }
        };
    }, []);
}