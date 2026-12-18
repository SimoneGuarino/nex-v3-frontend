import { authenticatedFetch, readSharedSessionSnapshot } from "@nex/shared-platform";
import { getAuthToken } from "utils/auth/authToken";
import type { UserState } from "types/UserContext";
import { buyerAssistantScopeKey, type BuyerAssistantRequestContext } from "../scope";

export function isBuyerAssistantCurrent(context: BuyerAssistantRequestContext, request?: AbortController): boolean {
    if (!context.lifetime.active || request?.signal.aborted || getAuthToken() !== context.token) return false;
    const snapshot = readSharedSessionSnapshot();
    if (snapshot?.token !== context.token) return false;
    const user = snapshot as unknown as UserState;
    const caps = user.details?.authz?.caps ?? [];
    return buyerAssistantScopeKey(user, cap => caps.includes(cap)) === context.scope;
}

export function assertBuyerAssistantCurrent(context: BuyerAssistantRequestContext, request?: AbortController) {
    if (!isBuyerAssistantCurrent(context, request)) throw new DOMException("Scope Buyer Assistant non corrente", "AbortError");
}

export async function BuyerAssistantFetch<T = unknown>(
    context: BuyerAssistantRequestContext, url: string, method: string, body: unknown, request: AbortController
): Promise<T> {
    assertBuyerAssistantCurrent(context, request);
    try {
        const response = await authenticatedFetch(url, {
            method, cache: "no-store", signal: request.signal,
            headers: { Authorization: `Bearer ${context.token}`, ...(body != null ? { "Content-Type": "application/json" } : {}) },
            body: body != null ? JSON.stringify(body) : undefined,
        }, { source: "buyer-assistant", invalidateOnAuthFailure: false });
        assertBuyerAssistantCurrent(context, request);
        const data = await response.json();
        assertBuyerAssistantCurrent(context, request);
        return data as T;
    } catch (error) {
        assertBuyerAssistantCurrent(context, request);
        throw error;
    }
}

export async function BuyerAssistantGlossary(
    context: BuyerAssistantRequestContext, url: string, format: string, request: AbortController
) {
    assertBuyerAssistantCurrent(context, request);
    try {
        const response = await authenticatedFetch(url, {
            method: "POST", cache: "no-store", signal: request.signal,
            headers: { Authorization: `Bearer ${context.token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ format }),
        }, { source: "buyer-assistant", invalidateOnAuthFailure: false });
        assertBuyerAssistantCurrent(context, request);
        const contentType = response.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) throw new Error("Risposta export glossario non valida");
        const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(response.headers.get("content-disposition") ?? "");
        const filename = match ? decodeURIComponent(match[1]) : null;
        const blob = await response.blob();
        assertBuyerAssistantCurrent(context, request);
        return { filename, blob };
    } catch (error) {
        assertBuyerAssistantCurrent(context, request);
        throw error;
    }
}
