import { useSyncExternalStore } from "react";

type MotionPreferenceStore = {
    getSnapshot: () => boolean;
    subscribe: (listener: () => void) => () => void;
};
const MOTION_KEY = Symbol.for("@nex/theme-system/motion-preference/v1");
type MotionDocument = Document & { [MOTION_KEY]?: MotionPreferenceStore };
const serverSnapshot = () => true;
const staticStore: MotionPreferenceStore = { getSnapshot: serverSnapshot, subscribe: () => () => {} };

export function getMotionPreferenceStore(doc = typeof document === "undefined" ? undefined : document): MotionPreferenceStore {
    if (!doc?.defaultView?.matchMedia) return staticStore;
    const owner = doc as MotionDocument;
    if (owner[MOTION_KEY]) return owner[MOTION_KEY]!;
    const query = doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new Set<() => void>();
    const notify = () => { for (const listener of [...listeners]) listener(); };
    const modern = typeof query.addEventListener === "function";
    const store: MotionPreferenceStore = {
        getSnapshot: () => query.matches,
        subscribe: listener => {
            // Unique wrapper also supports two subscriptions using the same callback.
            const subscription = () => listener();
            if (!listeners.size) {
                if (modern) query.addEventListener("change", notify);
                else query.addListener(notify);
            }
            listeners.add(subscription);
            return () => {
                if (!listeners.delete(subscription) || listeners.size) return;
                if (modern) query.removeEventListener("change", notify);
                else query.removeListener(notify);
            };
        },
    };
    owner[MOTION_KEY] = store;
    return store;
}

/** Live OS preference; no storage, no provider dependency and no re-mount of consumers. */
export function useNexReducedMotion(): boolean {
    const store = getMotionPreferenceStore();
    return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);
}
