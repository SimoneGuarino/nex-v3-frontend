import { paymentsIdentity } from "layouts/stocks/payments/authority";
import { isPaymentsSessionCurrent, paymentsJson } from "layouts/stocks/payments/api/session";
import type { UserState } from "types/UserContext";
import type { PaymentsSortField, PaymentsSortDirection } from "layouts/stocks/payments/types";
import type { PaymentsDetailsPayload } from "../types";

export const CUSTOMER_PAYMENTS_PAGE_SIZE = 50;
export type CustomerPaymentsFailure = "forbidden" | "unavailable" | "error";
export function customerPaymentsFailure(error: unknown): CustomerPaymentsFailure {
    const status = (error as { status?: number } | null)?.status;
    return status === 401 || status === 403 ? "forbidden" : status === 503 ? "unavailable" : "error";
}
export const customerPaymentsFailureText = (failure: CustomerPaymentsFailure) =>
    failure === "forbidden" ? "Pagamenti non autorizzati per il gruppo attivo." :
    failure === "unavailable" ? "Servizio pagamenti temporaneamente non disponibile." : "Errore nel caricamento pagamenti.";

export function customerPaymentsScope(user: UserState | null, customerCode: string | number): string | null {
    const identity = paymentsIdentity(user);
    const code = String(customerCode ?? "").trim();
    return identity && /^\d{1,32}$/.test(code) && isPaymentsSessionCurrent(user) ? JSON.stringify([identity.key, code]) : null;
}

export async function readCustomerPayments(user: UserState | null, base: string, customerCode: string | number,
    controller: AbortController, ofs = 0, sort?: { sortField?: PaymentsSortField; sortDirection?: PaymentsSortDirection }): Promise<PaymentsDetailsPayload> {
    const scopeKey = customerPaymentsScope(user, customerCode);
    if (!scopeKey || controller.signal.aborted) throw new DOMException("Sessione Pagamenti non più attiva", "AbortError");
    if (!base || !Number.isSafeInteger(ofs) || ofs < 0) throw new Error("Richiesta pagamenti non valida");
    const code = String(customerCode).trim();
    const query = new URLSearchParams({ ccli: code, ofs: String(ofs), limit: String(CUSTOMER_PAYMENTS_PAGE_SIZE) });
    if (sort?.sortField) query.set("sortField", sort.sortField);
    if (sort?.sortDirection) query.set("sortDirection", sort.sortDirection);
    const response = await paymentsJson(base.replace(/\/+$/, "") + "/pagamenti?" + query, "GET", null, controller, user);
    if (controller.signal.aborted || customerPaymentsScope(user, customerCode) !== scopeKey)
        throw new DOMException("Sessione Pagamenti non più attiva", "AbortError");
    if (!response || !Array.isArray(response.items) || response.offset !== ofs || response.limit !== CUSTOMER_PAYMENTS_PAGE_SIZE ||
        !Number.isSafeInteger(response.total) || response.total < 0 || response.items.length > CUSTOMER_PAYMENTS_PAGE_SIZE ||
        (response.items.length > 0 && response.total < ofs + response.items.length) ||
        (response.items.length === 0 && ofs < response.total) ||
        response.items.some((row: any) => !row || String(row.CDCLI ?? row.CLIFO ?? "").trim() !== code ||
            typeof row.IMPMO !== "number" || !Number.isFinite(row.IMPMO)))
        throw new Error("Risposta pagamenti non valida");
    return { scopeKey, sort, total: response.total, items: response.items, nextOfs: ofs + response.items.length };
}
