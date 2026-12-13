import type { QuotationFilterValues } from "../components/main/filters";
import type { QuotationVisibilityMode } from "../types/quotations";

type QuotationOwnerLike = {
  details?: {
    _id?: unknown;
    ruolo?: unknown;
  } | null;
} | null;

export type QuotationListSnapshot = {
  ownerKey: string;
  filters: QuotationFilterValues;
  visibilityMode: QuotationVisibilityMode;
};

/**
 * Identifica il contesto funzionale della workspace Quotazioni.
 *
 * Cambiando utente o ruolo, la workspace deve ripartire dallo stato iniziale.
 * Non include token o versione AuthZ perché il rinnovo della sessione non deve
 * azzerare i filtri se il ruolo operativo resta invariato.
 */
export function buildQuotationWorkspaceKey(userState: QuotationOwnerLike): string {
  return [String(userState?.details?._id ?? ""), String(userState?.details?.ruolo ?? "")].join("|");
}

/**
 * Snapshot temporaneo della lista Quotazioni.
 *
 * Questo non è uno storage persistente:
 * - sopravvive allo smontaggio della pagina durante la navigazione SPA;
 * - viene cancellato uscendo dal workflow Quotazioni;
 * - viene perso al refresh e alla chiusura della scheda.
 *
 * Salvare qui solamente i filtri realmente applicati, non i valori
 * draft del pannello filtri o altri stati temporanei dell’interfaccia.
 */
let quotationListSnapshot: QuotationListSnapshot | null = null;

export function getQuotationListSnapshot(): QuotationListSnapshot | null {
  return quotationListSnapshot;
}

export function setQuotationListSnapshot(snapshot: QuotationListSnapshot): void {
  quotationListSnapshot = {
    ...snapshot,
    filters: {
      ...snapshot.filters,
    },
  };
}

export function clearQuotationListSnapshot(): void {
  quotationListSnapshot = null;
}
