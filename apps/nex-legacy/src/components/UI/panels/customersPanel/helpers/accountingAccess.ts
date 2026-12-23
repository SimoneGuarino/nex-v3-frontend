import { fidoIdentity } from "authz/policies/fido";
import { fidoResponse, isFidoSessionCurrent } from "layouts/fido/shared/fidoTransport";
import type { UserState } from "types/UserContext";

const PANEL = "ui.panel.clienti.view";
const READ_ALL = "legacy.customers.accounting.read.all";
const EXPORT = "customers.accounting.deadlines.export";
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(v => typeof v === "string" && v.length > 0 && v.trim() === v);

export function resolveAccountingAccess(value: unknown, user: UserState | null) {
    const identity = fidoIdentity(user);
    const data = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const valid = identity && data.tenant === identity.tenant && data.userId === identity.userId &&
        data.activeGroupId === identity.groupId && data.activeGroupKey === identity.groupKey &&
        ["ALL", "OWNED", "OWNED_AND_MEPA_CHANNELS"].includes(String(data.customerScope)) &&
        strings(data.caps) && strings(data.globalCaps) && Array.isArray(data.denied) &&
        data.denied.every(d => d && typeof d.permission === "string");
    const caps = valid ? data.caps as string[] : [];
    const global = valid ? data.globalCaps as string[] : [];
    const denied = new Set(valid ? (data.denied as { permission: string }[]).map(d => d.permission) : []);
    const local = user?.details?.authz?.caps ?? [];
    const has = (cap: string) => Boolean(valid && local.includes(cap) && caps.includes(cap) && global.includes(cap) && !denied.has(cap));
    const read = has(PANEL) || (data.customerScope !== "OWNED_AND_MEPA_CHANNELS" && has(READ_ALL));
    return { read, exportDeadlines: read && has(EXPORT) };
}

export function assertAccountingSession(user: UserState | null, controller: AbortController) {
    if (controller.signal.aborted || !isFidoSessionCurrent(user))
        throw new DOMException("Sessione contabile non più attiva", "AbortError");
}

export async function accountingJson<T = any>(user: UserState | null, url: string, method: string, body: unknown, controller: AbortController): Promise<T> {
    assertAccountingSession(user, controller);
    const value = await fidoResponse(user, url, method, body, { current: controller });
    assertAccountingSession(user, controller);
    return value as T;
}

// Only concurrent statement GETs are shared. No response cache, no export/entitlement coalescing.
type PendingRead = { controller: AbortController; promise: Promise<unknown>; consumers: number };
const pendingReads = new WeakMap<UserState, Map<string, PendingRead>>();

export async function accountingStatementRead<T = any>(user: UserState | null, url: string, consumer: AbortController): Promise<T> {
    assertAccountingSession(user, consumer);
    if (!user) throw new DOMException("Sessione contabile non più attiva", "AbortError");
    const requests = pendingReads.get(user) ?? new Map<string, PendingRead>();
    pendingReads.set(user, requests);
    const identity = fidoIdentity(user);
    const key = JSON.stringify([identity?.key, user.token, url]);
    let pending = requests.get(key);
    if (!pending || pending.controller.signal.aborted) {
        const controller = new AbortController();
        const entry: PendingRead = {
            controller,
            consumers: 0,
            promise: accountingJson(user, url, "GET", null, controller),
        };
        requests.set(key, entry);
        const forget = () => { if (requests.get(key) === entry) requests.delete(key); };
        // Observe both outcomes without creating an unhandled rejected promise.
        void entry.promise.then(forget, forget);
        pending = entry;
    }
    const entry = pending;
    entry.consumers++;
    return new Promise<T>((resolve, reject) => {
        let finished = false;
        const release = () => {
            if (finished) return false;
            finished = true;
            consumer.signal.removeEventListener("abort", onAbort);
            entry.consumers--;
            if (entry.consumers === 0 && requests.get(key) === entry) {
                requests.delete(key);
                entry.controller.abort();
            }
            return true;
        };
        const onAbort = () => {
            if (release()) reject(new DOMException("Richiesta contabile annullata", "AbortError"));
        };
        consumer.signal.addEventListener("abort", onAbort, { once: true });
        entry.promise.then(value => {
            if (!release()) return;
            try {
                assertAccountingSession(user, consumer);
                resolve(value as T);
            } catch (error) { reject(error); }
        }, error => {
            if (!release()) return;
            try { assertAccountingSession(user, consumer); } catch (stale) { reject(stale); return; }
            reject(error);
        });
        if (consumer.signal.aborted) onAbort();
    });
}

export async function fetchAccountingAccess(user: UserState | null, authBase: string, controller: AbortController) {
    if (!authBase) throw new Error("Auth non configurato");
    const data = await accountingJson(user, authBase.replace(/\/+$/, "") + "/entitlements?tenant=Focelda", "GET", null, controller);
    return resolveAccountingAccess(data, user);
}

export type AccountingFailure = "forbidden" | "unavailable" | "error";
export function accountingFailure(error: unknown): AccountingFailure {
    const status = (error as { status?: number } | null)?.status;
    return status === 401 || status === 403 ? "forbidden" : status === 503 ? "unavailable" : "error";
}
export const accountingFailureText = (failure: AccountingFailure) => failure === "forbidden"
    ? "Dati contabili non autorizzati per il gruppo attivo."
    : failure === "unavailable" ? "Servizio contabile temporaneamente non disponibile."
    : "Errore durante il caricamento dei dati contabili.";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export async function downloadAccountingDeadlines(user: UserState | null, base: string, authBase: string,
    customerCode: string, business: "focelda" | "iot", controller: AbortController): Promise<{ blob: Blob; filename: string }> {
    if (!/^\d{1,32}$/.test(customerCode) || (business !== "focelda" && business !== "iot"))
        throw new Error("Cliente o azienda non validi");
    const access = await fetchAccountingAccess(user, authBase, controller);
    if (!access.exportDeadlines) throw Object.assign(new Error("Export scadenze non autorizzato"), { status: 403 });
    assertAccountingSession(user, controller);
    const url = base.replace(/\/+$/, "") + "/customers/deadlines/export?cmp=" + (business === "iot" ? "1" : "0");
    const result = await fidoResponse(user, url, "POST", { cliente: customerCode }, { current: controller }, async response => {
        if ((response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== XLSX)
            throw new Error("Risposta export non XLSX");
        const blob = await response.blob();
        if (!blob.size) throw new Error("File export vuoto");
        const match = /filename="([^"]+)"/i.exec(response.headers.get("content-disposition") ?? "");
        const filename = match?.[1] && /^[a-zA-Z0-9._-]+\.xlsx$/i.test(match[1]) ? match[1] : `customer_statement_${business}.xlsx`;
        return { blob, filename };
    });
    assertAccountingSession(user, controller);
    return result as { blob: Blob; filename: string };
}
