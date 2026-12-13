import type { MutableRefObject } from 'react';

export type AbortLike = MutableRefObject<AbortController | null> | AbortController;
export interface JsonRequestOptions {
    /** Opt-in: legacy calls keep their existing deadline; 0 disables the deadline. */
    timeoutMs?: number;
}
export const PAGE_TIMEOUT_MS = 60_000;
export const isAbortError = (error: unknown): boolean =>
    !!error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError';

export class HttpRequestError extends Error {
    constructor(public readonly status: number, public readonly payload: unknown) {
        const details = payload as any;
        const candidate = typeof payload === 'string'
            ? payload
            : details?.msg ?? details?.message?.msg ?? details?.message;
        super(typeof candidate === 'string' && candidate.trim()
            ? candidate
            : `Richiesta HTTP non riuscita (${status}).`);
        this.name = 'HttpRequestError';
    }
}

export function getErrorMessage(error: unknown, fallback = 'Impossibile completare la richiesta. Riprova.'): string {
    if (typeof error === 'string') return error || fallback;
    const e = error as any;
    const value = e?.payload?.msg ?? e?.payload?.message?.msg ?? e?.payload?.message ?? e?.message?.msg ?? e?.message ?? e?.msg;
    return typeof value === 'string' && value.trim() ? value : fallback;
}
export const abortError = () => new DOMException('Richiesta annullata.', 'AbortError');
export function getController(abortLike?: AbortLike): AbortController {
    if (!abortLike) return new AbortController();
    if ('current' in abortLike) {
        // Refs commonly outlive a view. Never reuse a signal that was already
        // cancelled during the previous view/request lifecycle.
        if (!abortLike.current || abortLike.current.signal.aborted) {
            abortLike.current = new AbortController();
        }
        return abortLike.current;
    }
    return abortLike;
}

/** Capture the owner, never revive a cancelled signal or overwrite a live owner. */
export function captureRequestOwner(abortLike?: AbortLike) {
    const controller = getController(abortLike);
    return {
        controller,
        isCurrent: () => !controller.signal.aborted &&
            (!abortLike || !('current' in abortLike) || abortLike.current === controller),
    };
}

/** Shared transport: no retries, no cross-request cancellation, timeout includes body consumption. */
export async function requestJson<T = unknown>(
    url: string | URL | RequestInfo,
    init: RequestInit,
    abortLike?: AbortLike,
    options: JsonRequestOptions = {},
): Promise<T> {
    const owner = captureRequestOwner(abortLike);
    const timeoutMs = options.timeoutMs ?? 0;
    if (!Number.isFinite(timeoutMs) || timeoutMs < 0) throw new RangeError('timeoutMs non valido.');
    if (!owner.isCurrent()) throw abortError();
    const child = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    const forwardAbort = () => child.abort();
    owner.controller.signal.addEventListener('abort', forwardAbort, { once: true });
    if (timeoutMs > 0) timer = setTimeout(() => { timedOut = true; child.abort(); }, timeoutMs);
    try {
        const response = await fetch(url, { ...init, signal: child.signal });
        if (!owner.isCurrent()) throw abortError();
        if (!response.ok) {
            // Consume the body once. res.json() followed by res.text() cannot recover a consumed body.
            const text = await response.text();
            let message: unknown = text || null;
            if (text) { try { message = JSON.parse(text); } catch { /* plain text/HTML error */ } }
            throw new HttpRequestError(response.status, message);
        }
        let result: T;
        try { result = await response.json() as T; }
        catch (error) {
            if (isAbortError(error) || child.signal.aborted) throw error;
            throw new Error('La risposta non è JSON.');
        }
        if (!owner.isCurrent()) throw abortError();
        if (child.signal.aborted) throw abortError();
        return result;
    } catch (error) {
        if (!owner.isCurrent()) throw abortError();
        if (timedOut) {
            const timeout = new Error('Il server non ha risposto entro il tempo previsto. Riprova quando la connessione è disponibile.');
            timeout.name = 'TimeoutError';
            throw timeout;
        }
        throw error;
    } finally {
        if (timer !== undefined) clearTimeout(timer);
        owner.controller.signal.removeEventListener('abort', forwardAbort);
    }
}
