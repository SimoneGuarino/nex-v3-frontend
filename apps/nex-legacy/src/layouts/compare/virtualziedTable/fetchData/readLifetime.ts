import { getAuthToken } from "utils/auth/authToken";

type AbortLike = AbortController | { current: AbortController | null };

/** Capture the controller and bearer once, never follow a replaced mutable ref. */
export function captureCompareRead(abortLike: AbortLike) {
    const ref = "current" in abortLike ? abortLike : null;
    const controller = ref ? (ref.current ?? (ref.current = new AbortController())) : abortLike as AbortController;
    const token = getAuthToken();
    const isCurrent = () => Boolean(token) && getAuthToken() === token &&
        !controller.signal.aborted && (!ref || ref.current === controller);
    return { controller, isCurrent };
}
