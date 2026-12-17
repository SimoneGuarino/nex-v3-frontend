//src\tour\useSectionTour.tsx
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useTour } from "./TourProvider";
import { getStepsFor, TourKey, Role } from "./tours";
import { useAuthz } from "authz/useAuthz";
import type { Step } from "./types";

export function useSectionTour({
    id, version, user, keys, autoStart = false, autoStartDelay = 800, steps: stepsOverride, actions
}: {
    id: string;
    version: string;
    user: { id: string; role: Role };
    keys: TourKey[] | TourKey;        // qui passi "dashboard" o ["dashboard","comparator"]
    autoStart?: boolean;
    autoStartDelay?: number;
    steps?: Step[];
    actions?: { [stepIndex: number]: (currStep?: number, skip?: (to: number) => void) => void };
}) {
    const tour = useTour();
    const { pathname } = useLocation();
    const { hasCap } = useAuthz();

    const steps: any = useMemo(() => (stepsOverride ?? getStepsFor(keys, user.role, hasCap)).filter(s => !s.requiredCap || hasCap(s.requiredCap)).map(s => ({
        selector: s.selector,
        title: s.title,
        description: s.description,
        hint: s.hint,
        important: s.important,
        side: s.side,
        advanceOn: s.advanceOn,
        afterAdvanceWaitFor: s.afterAdvanceWaitFor,
        blockNextUntilAdvance: s.blockNextUntilAdvance,
        enterWaitFor: s.enterWaitFor,
        enterDelayMs: s.enterDelayMs,
        onEnter: s.onEnter,
        onLeave: s.onLeave,
    })), [stepsOverride, keys, user.role, hasCap]);

    useEffect(() => {
        if (!autoStart) return;
        tour.startIfNeeded({ id, version, user, steps, keys, autoStart, autoStartDelay, actions });
    }, [id, version, user.id, user.role, steps, autoStart, autoStartDelay, actions]);

    // The navbar also uses React Router's pathname, relative to the Legacy
    // basename. Never compare it with window.location.pathname (/legacy/...).
    useLayoutEffect(() => {
        if (typeof window === "undefined" || !steps.length) return;
        const w = window as any;
        const restart = () => {
            tour.reset(id, version, user.id);
            tour.open({ id, version, user, steps, actions, keys });
        };
        w.__fdCurrentTourRestart = restart;
        w.__fdCurrentTourPath = pathname;

        return () => {
            // A newer section may already own the bridge.
            if (w.__fdCurrentTourRestart !== restart) return;
            delete w.__fdCurrentTourRestart;
            delete w.__fdCurrentTourPath;
        };
    }, [pathname, id, version, user.id, user.role, steps, actions, keys, tour.reset, tour.open]);

    return {
        start: () => tour.open({ id, version, user, steps, keys, actions: actions }),
        reset: () => tour.reset(id, version, user.id),
        isOpen: tour.isOpen,
        index: tour.index,
    };
}
