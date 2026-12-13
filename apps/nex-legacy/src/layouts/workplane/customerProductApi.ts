import { getAuthToken } from "utils/auth/authToken";
import type { WorkplaneCustomerOption, WorkplaneProductOption } from "./types";

const ID = /^[a-f\d]{24}$/i;
const MAX_QUERY = 120;

export class WorkplaneLookupError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "WorkplaneLookupError";
  }
}

function lookupBase(raw: string | undefined, label: string): string {
  if (!raw || typeof raw !== "string" || !raw.trim()) {
    throw new WorkplaneLookupError(503, `${label} non configurata.`);
  }
  const base = raw.trim();
  if (base.startsWith("//") || !(base.startsWith("/") || /^https?:\/\//i.test(base))) {
    throw new WorkplaneLookupError(503, `${label} non configurata correttamente.`);
  }
  let parsed: URL;
  try { parsed = new URL(base, "https://nex.invalid/"); }
  catch { throw new WorkplaneLookupError(503, `${label} non valida.`); }
  if (!(["http:", "https:"].includes(parsed.protocol)) || parsed.username || parsed.password ||
      parsed.search || parsed.hash) {
    throw new WorkplaneLookupError(503, `${label} non valida.`);
  }
  return base.replace(/\/*$/, "/");
}

function searchTerm(raw: string): string {
  if (typeof raw !== "string") throw new WorkplaneLookupError(400, "Testo di ricerca non valido.");
  const term = raw.trim();
  if (term.length > MAX_QUERY) throw new WorkplaneLookupError(400, "Testo di ricerca troppo lungo.");
  return term;
}

function searchLimit(raw: number | undefined, max: number): number {
  if (raw === undefined) return 20;
  if (!Number.isSafeInteger(raw) || raw < 1) throw new WorkplaneLookupError(400, "Limite di ricerca non valido.");
  return Math.min(raw, max);
}

async function authenticatedLookup(url: string, signal?: AbortSignal): Promise<unknown> {
  const token = getAuthToken();
  if (!token) throw new WorkplaneLookupError(401, "Sessione non disponibile. Accedi nuovamente.");
  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      redirect: "error", signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new WorkplaneLookupError(503, "Ricerca temporaneamente non disponibile.");
  }
  if (!response.ok) {
    if (response.status === 401) throw new WorkplaneLookupError(401, "Sessione scaduta. Accedi nuovamente.");
    if (response.status === 403) throw new WorkplaneLookupError(403, "Permesso di ricerca non disponibile.");
    if (response.status === 503 || response.status >= 500) {
      throw new WorkplaneLookupError(503, "Ricerca temporaneamente non disponibile.");
    }
    throw new WorkplaneLookupError(response.status, "Impossibile completare la ricerca.");
  }
  try { return await response.json(); }
  catch { throw new WorkplaneLookupError(502, "Risposta della ricerca non valida."); }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Fido endpoint returns {items}, NOT Quotazioni's response shape. */
export function normalizeWorkplaneCustomers(raw: unknown): WorkplaneCustomerOption[] {
  if (!record(raw) || !Array.isArray(raw.items)) {
    throw new WorkplaneLookupError(502, "Risposta anagrafica clienti non valida.");
  }
  const found = new Set<string>();
  const results: WorkplaneCustomerOption[] = [];
  for (const item of raw.items) {
    if (!record(item) || typeof item.id !== "string" || !ID.test(item.id) ||
      typeof item.codiceCliente !== "string" || typeof item.ragioneSociale !== "string") continue;
    const id = item.id.toLowerCase();
    const codiceCliente = item.codiceCliente.trim();
    const ragioneSociale = item.ragioneSociale.trim();
    if (found.has(id) || !codiceCliente || !ragioneSociale || codiceCliente.length > 100 || ragioneSociale.length > 300) continue;
    found.add(id);
    results.push({ id, codiceCliente, ragioneSociale });
  }
  return results;
}

/** The dedicated Workplane route returns IDs from Mongo Products; Icecat only enriches metadata. */
export function normalizeWorkplaneProducts(raw: unknown): WorkplaneProductOption[] {
  if (!record(raw) || !Array.isArray(raw.items) || !record(raw.pagination)) {
    throw new WorkplaneLookupError(502, "Risposta catalogo prodotti non valida.");
  }
  const found = new Set<string>();
  const results: WorkplaneProductOption[] = [];
  for (const item of raw.items) {
    if (!record(item) || typeof item._id !== "string" || !ID.test(item._id) ||
      typeof item.codiceProduttore !== "string") continue;
    const id = item._id.toLowerCase();
    const code = item.codiceProduttore.trim();
    const description = typeof item.descrizione === "string" ? item.descrizione.trim() : "";
    if (found.has(id) || !code || code.length > 160 || description.length > 1000) continue;
    found.add(id);
    results.push({ id, code, description, ...(typeof item.disabilitato === "boolean" ? { disabled: item.disabilitato } : {}) });
  }
  return results;
}

export async function searchWorkplaneCustomers(
  raw: string, options: {signal?: AbortSignal; limit?: number} = {},
): Promise<WorkplaneCustomerOption[]> {
  const term = searchTerm(raw);
  if (term.length < 2) return [];
  const base = lookupBase(import.meta.env.VITE_API_CUSTOMERSFIDO, "API clienti");
  const query = new URLSearchParams({query: term, limit: String(searchLimit(options.limit, 50))});
  return normalizeWorkplaneCustomers(await authenticatedLookup(`${base}v2/workplane/customers/search?${query}`, options.signal));
}

/** Workplane-only endpoint is guarded by VIEW; existing Products search remains unchanged. */
export interface WorkplaneProductSearchPage {
  items: WorkplaneProductOption[];
  nextOffset: number | null;
  hasMore: boolean;
}

export async function searchWorkplaneProductsPage(
  raw: string, options: { signal?: AbortSignal; limit?: number; offset?: number } = {},
): Promise<WorkplaneProductSearchPage> {
  const term = searchTerm(raw);
  if (term.length < 2) return { items: [], nextOffset: null, hasMore: false };
  const offset = options.offset ?? 0;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) {
    throw new WorkplaneLookupError(400, "Pagina prodotti non valida.");
  }
  const base = lookupBase(import.meta.env.VITE_API_PRODUCTS || import.meta.env.VITE_API_PRODUCTS, "API prodotti");
  const query = new URLSearchParams({
    sstr: term, limit: String(searchLimit(options.limit, 20)), ofs: String(offset),
  });
  const rawResult = await authenticatedLookup(`${base}v1/workplane/search?${query}`, options.signal);
  const items = normalizeWorkplaneProducts(rawResult);
  const pagination = (rawResult as { pagination: Record<string, unknown> }).pagination;
  if (typeof pagination.hasMore !== "boolean") {
    throw new WorkplaneLookupError(502, "Paginazione catalogo non valida.");
  }
  const nextOffset = pagination.hasMore ? pagination.nextOffset : null;
  if (pagination.hasMore && (!Number.isSafeInteger(nextOffset) || (nextOffset as number) <= offset)) {
    throw new WorkplaneLookupError(502, "Paginazione catalogo non valida.");
  }
  return { items, hasMore: pagination.hasMore, nextOffset: nextOffset as number | null };
}

/** Compatibility helper for callers that need only the first page. */
export async function searchWorkplaneProducts(
  raw: string, options: {signal?: AbortSignal; limit?: number} = {},
): Promise<WorkplaneProductOption[]> {
  return (await searchWorkplaneProductsPage(raw, options)).items;
}

/** Server-side supplier lookup is scoped to Logistics/Workplane VIEW and Focelda AS400 master. */
export async function searchWorkplaneSuppliers(
  raw: string, options: { signal?: AbortSignal; limit?: number } = {},
): Promise<WorkplaneCustomerOption[]> {
  const term = searchTerm(raw);
  if (term.length < 2) return [];
  const base = lookupBase(import.meta.env.VITE_API_LOGISTICS, "API Logistics");
  const params = new URLSearchParams({ q: term, limit: String(searchLimit(options.limit, 50)) });
  const payload = await authenticatedLookup(`${base}workplane/suppliers/search?${params}`, options.signal);
  if (!record(payload) || payload.success !== true || !record(payload.data) || !Array.isArray(payload.data.items)) {
    throw new WorkplaneLookupError(502, "Risposta anagrafica fornitori non valida.");
  }
  const found = new Set<string>();
  const items: WorkplaneCustomerOption[] = [];
  for (const entry of payload.data.items) {
    if (!record(entry) || typeof entry.id !== "string" || !ID.test(entry.id) ||
        typeof entry.codiceFornitore !== "string" || !/^[A-Z0-9]{6}$/.test(entry.codiceFornitore) ||
        typeof entry.ragioneSociale !== "string" || !entry.ragioneSociale.trim()) continue;
    const id = entry.id.toLowerCase();
    if (found.has(id)) continue;
    found.add(id);
    items.push({ id, codiceCliente: entry.codiceFornitore, ragioneSociale: entry.ragioneSociale.trim() });
  }
  return items;
}
