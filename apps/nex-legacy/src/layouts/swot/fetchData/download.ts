import { authenticatedFetch, readSharedSessionSnapshot } from "@nex/shared-platform";
import { getAuthToken } from "utils/auth/authToken";
import type { UserState } from "types/UserContext";
import { swotScopeKey } from "../scope";
import { downloadFile } from "utils/dwdFile";

export async function downloadSwotFile(url: string, name: string, token: string, scope: string,
    request: AbortController, method = "GET", expectedType?: string) {
    const assertCurrent = () => {
        const snapshot = readSharedSessionSnapshot() as unknown as UserState | null;
        const caps = snapshot?.details?.authz?.caps ?? [];
        if (request.signal.aborted || getAuthToken() !== token || snapshot?.token !== token ||
            swotScopeKey(snapshot, cap => caps.includes(cap)) !== scope) {
            throw new DOMException("Scope SWOT non corrente", "AbortError");
        }
    };
    assertCurrent();
    const response = await authenticatedFetch(url, {
        method, signal: request.signal, cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, ...(method === "POST" ? { "Content-Type": "application/json" } : {}) },
        body: method === "POST" ? "{}" : undefined,
    }, { source: "swot", invalidateOnAuthFailure: false });
    assertCurrent();
    if (!response.ok || (expectedType && !response.headers.get("content-type")?.includes(expectedType)))
        throw new Error("Risposta download SWOT non valida");
    const blob = await response.blob();
    assertCurrent();
    await downloadFile(blob, name);
}
