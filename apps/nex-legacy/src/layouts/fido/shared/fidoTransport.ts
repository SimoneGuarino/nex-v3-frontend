import { authenticatedFetch, invalidateSharedSession, isApiHttpError, readToken, readSharedSessionSnapshot, subscribeSessionSnapshot } from "@nex/shared-platform";
import { fidoIdentity } from "authz/policies/fido";
import type { UserState } from "types/UserContext";

type ControllerRef = { current: AbortController | null };
const abortError = () => new DOMException("Sessione Fido non più attiva", "AbortError");

export function isFidoSessionCurrent(user: UserState | null | undefined): boolean {
    const expected = fidoIdentity(user);
    const snapshot = readSharedSessionSnapshot();
    // The shared snapshot follows the selected group; token alone is insufficient.
    const current = fidoIdentity(snapshot as UserState | null);
    return Boolean(expected && current && user?.token === readToken() &&
        user?.token === snapshot?.token && expected.key === current.key);
}

export async function fidoResponse(user: UserState | null, url: string, method: string,
    body: unknown, ref: ControllerRef, consume?: (response: Response) => Promise<unknown>,
    extraHeaders?: Record<string, string>): Promise<unknown> {
    if (!isFidoSessionCurrent(user)) throw abortError();
    if (!ref.current || ref.current.signal.aborted) ref.current = new AbortController();
    const controller = ref.current;
    const unsubscribe = subscribeSessionSnapshot(() => {
        if (!isFidoSessionCurrent(user)) controller.abort();
    });
    try {
        const headers = { ...extraHeaders, Authorization: `Bearer ${user!.token}`, ...(body != null ? { "Content-Type": "application/json" } : {}) };
        const response = await authenticatedFetch(url, { method, headers, signal: controller.signal,
            cache: "no-store", ...(body != null ? { body: JSON.stringify(body) } : {}) },
            { source: "fido", invalidateOnAuthFailure: false });
        const result = await (consume ? consume(response) : response.json());
        if (controller.signal.aborted || !isFidoSessionCurrent(user)) throw abortError();
        return result;
    } catch (error) {
        if (controller.signal.aborted || !isFidoSessionCurrent(user)) throw abortError();
        if (isApiHttpError(error) && error.isAuthInvalidation) {
            invalidateSharedSession({ reason: error.status === 419 ? "expired" : "unauthorized", source: "fido", status: error.status, url, message: error.message });
        }
        throw error;
    } finally { unsubscribe(); }
}

export async function fidoJson<T = any>(user: UserState | null, url: string, method: string,
    body: unknown, ref: ControllerRef): Promise<T> {
    return await fidoResponse(user, url, method, body, ref) as T;
}
