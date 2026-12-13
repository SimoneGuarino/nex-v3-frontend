import { useSyncExternalStore } from "react";

export type MediaQueryKey = "sm" | "md" | "lg" | "xl";

export function detectMediaQuery(width: number): MediaQueryKey {
    if (width >= 1280) return "xl";
    if (width >= 1024) return "lg";
    if (width >= 768) return "md";
    return "sm";
}

function subscribe(listener: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    window.addEventListener("resize", listener);
    return () => window.removeEventListener("resize", listener);
}

const getSnapshot = (): MediaQueryKey => typeof window === "undefined" ? "xl" : detectMediaQuery(window.innerWidth);
const getServerSnapshot = (): MediaQueryKey => "xl";

export function useMediaQueryKey(): MediaQueryKey {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
