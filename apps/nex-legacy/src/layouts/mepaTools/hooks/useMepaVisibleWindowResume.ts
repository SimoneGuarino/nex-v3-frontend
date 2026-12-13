import { useEffect, useRef } from "react";

/**
 * Coalesces browser focus + visibilitychange into one visible-page resume signal.
 *
 * Chromium commonly emits both events for a single tab return. Without a small
 * debounce, feature controllers can issue duplicate synchronization requests a
 * few milliseconds apart. The callback is never invoked while the document is
 * hidden and pending work is cancelled on unmount.
 */
export function useMepaVisibleWindowResume(
    callback: () => void,
    options: { enabled?: boolean; debounceMs?: number } = {},
) {
    const callbackRef = useRef(callback);
    const enabled = options.enabled !== false;
    const debounceMs = Math.max(0, Math.min(options.debounceMs ?? 250, 2_000));

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!enabled) return undefined;
        let timeoutId: number | null = null;

        const schedule = () => {
            if (document.hidden) return;
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            timeoutId = window.setTimeout(() => {
                timeoutId = null;
                if (!document.hidden) callbackRef.current();
            }, debounceMs);
        };

        window.addEventListener("focus", schedule);
        document.addEventListener("visibilitychange", schedule);

        return () => {
            if (timeoutId !== null) window.clearTimeout(timeoutId);
            window.removeEventListener("focus", schedule);
            document.removeEventListener("visibilitychange", schedule);
        };
    }, [debounceMs, enabled]);
}
