import {
    THEME_STORAGE_KEY,
    defaultThemePreferences,
    getSemanticThemeTokens,
    isThemeAccent,
    type ThemePreferences,
} from "./tokens";

type Listener = () => void;
type ThemeStore = {
    getSnapshot: () => ThemePreferences;
    subscribe: (listener: Listener) => () => void;
    activate: () => void;
    update: (change: (current: ThemePreferences) => Partial<ThemePreferences>) => void;
};

// A module singleton is not enough: separate Vite MFE bundles can each contain
// this package. The document is the ownership boundary, not a React root.
const STORE_KEY = Symbol.for("@nex/theme-system/document-store/v1");
type ThemeDocument = Document & { [STORE_KEY]?: ThemeStore };
const initialPreferences = Object.freeze({ ...defaultThemePreferences });

function normalize(value: unknown, fallback: ThemePreferences): ThemePreferences {
    const input = value && typeof value === "object" && !Array.isArray(value)
        ? value as Partial<ThemePreferences> : {};
    return {
        mode: input.mode === "dark" || input.mode === "light" ? input.mode : fallback.mode,
        accent: isThemeAccent(input.accent)
            ? input.accent : fallback.accent,
    };
}

function decode(raw: string | null): ThemePreferences {
    try {
        return normalize(raw === null ? null : JSON.parse(raw), initialPreferences);
    } catch {
        return { ...initialPreferences };
    }
}

function createDocumentStore(doc: Document): ThemeStore {
    const view = doc.defaultView;
    const read = (fallback: ThemePreferences): ThemePreferences => {
        try {
            return view ? decode(view.localStorage.getItem(THEME_STORAGE_KEY)) : fallback;
        } catch {
            return fallback;
        }
    };
    let snapshot: ThemePreferences = Object.freeze(read(initialPreferences));
    let active = false;
    const listeners = new Set<Listener>();

    function applyRoot() {
        const root = doc.documentElement;
        root.classList.toggle("dark", snapshot.mode === "dark");
        root.dataset.themeMode = snapshot.mode;
        root.dataset.themeAccent = snapshot.accent;
        root.style.colorScheme = snapshot.mode;
        for (const [key, value] of Object.entries(getSemanticThemeTokens(snapshot))) {
            root.style.setProperty(key, value);
        }
    }

    function publish(next: ThemePreferences, persist: boolean) {
        if (next.mode === snapshot.mode && next.accent === snapshot.accent) return;
        snapshot = Object.freeze(next);
        applyRoot();
        if (persist) {
            try {
                view?.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(snapshot));
            } catch {
                // Storage may be disabled or full. Keep the live document usable.
            }
        }
        for (const listener of [...listeners]) listener();
    }

    function onStorage(event: StorageEvent) {
        if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
        try {
            if (event.storageArea !== view?.localStorage) return;
        } catch {
            return;
        }
        // Read the latest value rather than replaying a potentially stale event.
        publish(read(snapshot), false);
    }

    function activate() {
        if (active) return;
        active = true;
        // Exactly one listener for the document lifetime. MFE unmount must not
        // remove it or reset the root preference while other roots are active.
        view?.addEventListener("storage", onStorage);
        // Reconcile changes between render and the first committed provider.
        const latest = read(snapshot);
        if (latest.mode === snapshot.mode && latest.accent === snapshot.accent) applyRoot();
        else publish(latest, false);
    }

    return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
            listeners.add(listener);
            activate();
            return () => { listeners.delete(listener); };
        },
        activate,
        update: (change) => {
            activate();
            publish(normalize(change(snapshot), snapshot), true);
        },
    };
}

// SSR fallback is immutable and never holds user-specific mutable state.
export const getServerThemeSnapshot = () => initialPreferences;
const serverStore: ThemeStore = {
    getSnapshot: getServerThemeSnapshot,
    subscribe: () => () => {},
    activate: () => {},
    update: () => {},
};

export function getDocumentThemeStore(doc = typeof document === "undefined" ? undefined : document): ThemeStore {
    if (!doc) return serverStore;
    const owner = doc as ThemeDocument;
    if (!owner[STORE_KEY]) owner[STORE_KEY] = createDocumentStore(doc);
    return owner[STORE_KEY]!;
}
