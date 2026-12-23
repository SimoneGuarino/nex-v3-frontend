import { authenticatedFetch, invalidateSharedSession, isApiHttpError, readSharedSessionSnapshot, readToken, subscribeSessionSnapshot } from "@nex/shared-platform";
import type { UserState } from "types/UserContext";
import { paymentsIdentity } from "../authority";

export function isPaymentsSessionCurrent(user: UserState | null | undefined): boolean {
    const expected = paymentsIdentity(user);
    const snapshot = readSharedSessionSnapshot() as UserState | null;
    const current = paymentsIdentity(snapshot);
    return Boolean(expected && current && expected.key === current.key && user?.token === snapshot?.token && user?.token === readToken());
}

export async function paymentsResponse<T>(url: string, init: RequestInit, consume: (response: Response) => Promise<T>,
    caller?: AbortController, user = readSharedSessionSnapshot() as UserState | null): Promise<T> {
    const abortError = () => new DOMException("Sessione Pagamenti non più attiva", "AbortError");
    if (!isPaymentsSessionCurrent(user) || caller?.signal.aborted) throw abortError();
    const controller = new AbortController();
    const abort = () => controller.abort();
    caller?.signal.addEventListener("abort", abort, { once: true });
    const unsubscribe = subscribeSessionSnapshot(() => { if (!isPaymentsSessionCurrent(user)) abort(); });
    try {
        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${user!.token}`);
        const response = await authenticatedFetch(url, { ...init, headers, signal: controller.signal, cache: "no-store" },
            { source: "payments", invalidateOnAuthFailure: false });
        const result = await consume(response);
        if (controller.signal.aborted || !isPaymentsSessionCurrent(user)) throw abortError();
        return result;
    } catch (error) {
        if (controller.signal.aborted || !isPaymentsSessionCurrent(user)) throw abortError();
        if (isApiHttpError(error) && error.isAuthInvalidation) {
            invalidateSharedSession({ reason: error.status === 419 ? "expired" : "unauthorized",
                source: "payments", status: error.status, url, message: error.message });
        }
        throw error;
    } finally { caller?.signal.removeEventListener("abort", abort); unsubscribe(); }
}

export function paymentsJson<T = any>(url: string, method: string, body: unknown, controller?: AbortController, user?: UserState | null): Promise<T> {
    return paymentsResponse(url, { method, ...(body != null ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) },
        response => response.json(), controller, user);
}
