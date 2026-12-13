/**
 * contiene tutta la logica IntersectionObserver della griglia
stesso lock anti-doppio load e stesse soglie usate prima, ma spostate in un hook dedicato per alleggerire `index.tsx` e isolare questa logica "non visiva" in un posto unico e riusabile.
 */

import { useEffect, type MutableRefObject } from "react";

import type { PromoDetailsResponse } from "../fetchdatas/promos/detailsData";

type UseGridInfiniteScrollParams = {
    expanded: boolean;
    hasMore: boolean;
    promoDetails: PromoDetailsResponse | null;
    view: "grid" | "list";
    scrollContainerRef: MutableRefObject<HTMLDivElement | null>;
    endRef: MutableRefObject<HTMLDivElement | null>;
    loadMoreLockRef: MutableRefObject<boolean>;
    loadMore: () => Promise<boolean>;
};

/**
 * Gestisce l'infinite scroll in vista griglia.
 *
 * Motivazione refactor:
 * - in `index.tsx` c'era molta logica di orchestration mescolata al rendering;
 * - questo effect non ha dipendenze di UI "visiva", quindi vive meglio in un hook
 *   dedicato e riusabile.
 *
 * Comportamento invariato:
 * - stesso trigger IntersectionObserver;
 * - stesso lock anti-chiamate duplicate;
 * - stessa soglia/rootMargin usata prima.
 */
export function useGridInfiniteScroll({
    expanded,
    hasMore,
    promoDetails,
    view,
    scrollContainerRef,
    endRef,
    loadMoreLockRef,
    loadMore,
}: UseGridInfiniteScrollParams) {
    useEffect(() => {
        if (!expanded || !hasMore || !promoDetails || view !== "grid") return;

        const root = scrollContainerRef.current;
        const target = endRef.current;
        if (!root || !target) return;

        const io = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !loadMoreLockRef.current) {
                    loadMoreLockRef.current = true;
                    Promise.resolve(loadMore()).finally(() => {
                        requestAnimationFrame(() => {
                            loadMoreLockRef.current = false;
                        });
                    });
                }
            },
            { root, rootMargin: "0px 0px 400px 0px", threshold: 0.01 }
        );

        io.observe(target);
        return () => io.disconnect();
    }, [
        expanded,
        hasMore,
        promoDetails,
        view,
        scrollContainerRef,
        endRef,
        loadMoreLockRef,
        loadMore,
    ]);
}
