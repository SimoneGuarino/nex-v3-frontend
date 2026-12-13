/**
 * Client HTTP tipizzato del dominio Allegati Cliente (NEX -> Drive).
 * Responsabilita: comporre endpoint, trasportare Bearer token e serializzare payload;
 * non calcola ownership o customerScope: tali controlli appartengono esclusivamente a Drive.
 * La rappresentazione restituita mantiene codice cliente, metadati e permessi server-side.
 */

import { getAuthToken } from "utils/auth/authToken";
import { buildAttachmentSearchParams, type AttachmentFilters } from "./attachmentSearch";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Contratti pubblici consumati da hook, card, filtri e pannello di dettaglio.

/**
 * Tassonomia di classificazione del documento: indipendente dall’estensione fisica.
 */
export type AttachmentCategory = "ALTRO" | "CONTRATTO" | "COMMERCIALE" | "AMMINISTRATIVO" | "TECNICO";
/**
 * Metadati di un allegato restituiti dal servizio Drive. Non contiene byte o URL pubblici.
 */
export type CustomerAttachment = {
  id: string;
  customerCode: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: AttachmentCategory;
  uploadedBy: string;
  createdAt: string;
};
/**
 * Pagina server-side comprensiva di totale filtrato e permessi risolti per il cliente.
 */
export type CustomerAttachmentsPage = {
  items: CustomerAttachment[];
  total: number;
  page: number;
  limit: number;
  permissions: { canUpload: boolean; canManageAll: boolean; actorId: string | null };
};



// ——————————————————————————————————————————————————————————
// ENDPOINT CONFIGURATION & AUTHENTICATION
// ——————————————————————————————————————————————————————————
// L’URL è costruito a runtime dal gateway Drive esistente; nessuna nuova base API FE.

/**
 * @param code Codice cliente NEX, URL-encoded per impedire segmenti arbitrari.
 * @throws Error se il gateway Drive non è configurato.
 */
function attachmentBase(code: string): string {
  if (!code.trim()) throw new Error("Codice cliente non valido");
  const base = String(import.meta.env.VITE_API_PDF_READER ?? "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("Gateway Drive non configurato");
  return `${base}/customer-attachments/v1/customers/${encodeURIComponent(code)}`;
}

/**
 * Inietta il token NEX e impone cache no-store per documenti riservati.
 * Trasforma risposte non 2xx in errori leggibili dalla UI, senza simulare successo.
 */
async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  if (!token) throw new Error("Sessione non disponibile");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || body?.message || `Errore HTTP ${response.status}`);
  }
  return response;
}
/**
 * Verifica l’envelope applicativo { success, data, error } delle API Drive.
 */
async function unwrap<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!body?.success) throw new Error(body?.error || "Risposta Drive non valida");
  return body.data as T;
}



// ——————————————————————————————————————————————————————————
// READ OPERATIONS
// ——————————————————————————————————————————————————————————
// Query e filtri server-side: l’elenco non va filtrato sul solo set di una pagina.

/**
 * Carica una pagina. `signal` consente l’abort quando cliente o filtri cambiano.
 * Parametri facoltativi preservano il comportamento dei client precedenti.
 */
export async function listCustomerAttachments(code: string, page = 1, signal?: AbortSignal, limit = 20, name = "", filters?: AttachmentFilters) {
  const query = filters ? buildAttachmentSearchParams(page, limit, name, filters) : new URLSearchParams({ page: String(page), limit: String(limit) });
  const url = `${attachmentBase(code)}?${query}`;
  return unwrap<CustomerAttachmentsPage>(await authFetch(url, { signal }));
}



// ——————————————————————————————————————————————————————————
// WRITE OPERATIONS
// ——————————————————————————————————————————————————————————
// Gestione multipart e mutazioni documentali; ogni endpoint rivalida i permessi.

/**
 * Carica un file e la sua categoria usando FormData.
 * L’Idempotency-Key distinta per richiesta supporta il replay sicuro lato Drive.
 */
export async function uploadCustomerAttachment(code: string, file: File, category: AttachmentCategory) {
  const body = new FormData();
  body.append("file", file);
  body.append("category", category);
  const key = crypto.randomUUID();
  const response = await authFetch(attachmentBase(code), { method: "POST", body, headers: { "Idempotency-Key": key } });
  return unwrap<{ item: CustomerAttachment; replayed: boolean }>(response);
}

/**
 * Modifica soltanto la categoria: non sostituisce il contenuto binario né il nome.
 */
export async function updateCustomerAttachmentCategory(code: string, id: string, category: AttachmentCategory) {
  return unwrap<{ item: CustomerAttachment }>(await authFetch(`${attachmentBase(code)}/${encodeURIComponent(id)}`, {
    method: "PATCH", body: JSON.stringify({ category }), headers: { "Content-Type": "application/json" },
  }));
}

/**
 * Richiede la cancellazione logica del documento, preservandone lo storico di audit.
 */
export async function deleteCustomerAttachment(code: string, id: string) {
  return unwrap<{ deleted: boolean }>(await authFetch(`${attachmentBase(code)}/${encodeURIComponent(id)}`, { method: "DELETE" }));
}



// ——————————————————————————————————————————————————————————
// PRIVATE BINARY DELIVERY
// ——————————————————————————————————————————————————————————
// I byte transitano via GET autenticata; gli object URL non sono link permanenti.

/**
 * Scarica l’originale creando un object URL temporaneo nel browser.
 * La revoca differita concede al browser tempo per avviare la navigazione di download.
 */
export async function downloadCustomerAttachment(code: string, item: CustomerAttachment) {
  if (item.customerCode !== code) throw new Error("Allegato non associato al cliente corrente");
  const blob = await readCustomerAttachmentBlob(code, item.id);
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = item.originalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Revoke asynchronously to allow the browser to start the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

/** Recupero binario autenticato utilizzabile anche dalle anteprime private. */
/**
 * Riutilizzata sia dal download sia dall’anteprima privata.
 * @returns Blob del file autorizzato: non espone path dello storage.
 */
export async function readCustomerAttachmentBlob(code: string, id: string, signal?: AbortSignal): Promise<Blob> {
  const response = await authFetch(`${attachmentBase(code)}/${encodeURIComponent(id)}/content`, { signal });
  return response.blob();
}
