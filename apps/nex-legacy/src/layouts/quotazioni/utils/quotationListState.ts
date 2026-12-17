import type { QuotationFilterValues } from "../components/main/filters";
import type { QuotationVisibilityMode } from "../types/quotations";

type QuotationOwnerLike = {
  details?: {
    _id?: unknown;
    authz?: { tenant?: unknown; activeGroupId?: unknown; caps?: unknown } | null;
    codici?: { buyer?: unknown; agente?: unknown; ulterioriAgente?: unknown } | null;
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
 * Cambiando identità, tenant, gruppo, capability o codici operativi, la workspace deve ripartire dallo stato iniziale.
 * Non include token o versione AuthZ perché il rinnovo della sessione non deve
 * azzerare i filtri se il perimetro operativo resta invariato.
 */
export function buildQuotationWorkspaceKey(userState: QuotationOwnerLike): string {
  const details = userState?.details;
  const sorted = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === "string"))].sort() : [];
  return JSON.stringify([
    String(details?._id ?? ""),
    String(details?.authz?.tenant ?? ""),
    String(details?.authz?.activeGroupId ?? ""),
    sorted(details?.authz?.caps),
    String(details?.codici?.buyer ?? ""),
    String(details?.codici?.agente ?? ""),
    sorted(details?.codici?.ulterioriAgente),
  ]);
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
