import { notifyShellLoadingStart, type NexLoadingAppId } from "./loading";

export type NexAppId = "legacy" | "survey" | "login";

export const APP_ROUTES: Record<NexAppId, string> = {
    legacy: "/legacy",
    survey: "/survey-builder",
    login: "/login",
} as const;

export function getAppRoute(appId: NexAppId): string {
    return APP_ROUTES[appId];
}

// Match the application prefixes used by the Shell single-spa registry.
export function resolveLoadingApp(pathname: string): NexLoadingAppId {
  if (pathname.startsWith("/legacy")) return "legacy";
  if (pathname.startsWith("/survey-builder")) return "survey";
  if (pathname.startsWith("/access-builder")) return "access-builder";
  return "shell";
}

export function navigateToPath(path: string, options?: { replace?: boolean }): void {
  if (typeof window === "undefined") return;

  const currentPath = window.location.pathname + window.location.search + window.location.hash;
  if (currentPath === path) return;

  const target = new URL(path, window.location.href);
  // History API navigation is same-origin only. Do not signal a failed transition.
  if (target.origin !== window.location.origin) {
    throw new Error("NEX navigation requires a same-origin URL");
  }

  const currentApp = resolveLoadingApp(window.location.pathname);
  const targetApp = resolveLoadingApp(target.pathname);
  if (currentApp !== targetApp) {
    notifyShellLoadingStart({ app: targetApp, reason: "cross-app-navigation", label: "Cambio applicazione..." });
  }

  if (options?.replace) {
    window.history.replaceState(null, "", path);
  } else {
    window.history.pushState(null, "", path);
  }

  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function navigateToApp(appId: NexAppId, options?: { replace?: boolean }): void {
  navigateToPath(getAppRoute(appId), options);
}

// Cross-MFE, synchronous and cancelable; listener exists only while Access Builder is mounted.
const ACCESS_RETURN_REQUEST = "nex:access-builder:return-request";

export function registerAccessBuilderReturnGuard(pendingCount: number, busy: boolean): () => void {
  if (typeof window === "undefined") return () => {};
  const guard = (event: Event) => {
    if (busy) {
      event.preventDefault();
      window.alert("Attendi il completamento del salvataggio prima di tornare a NEX.");
    } else if (pendingCount > 0 && !window.confirm("Ci sono modifiche draft non pubblicate. Tornando a NEX verranno perse. Vuoi continuare?")) {
      event.preventDefault();
    }
  };
  window.addEventListener(ACCESS_RETURN_REQUEST, guard);
  return () => window.removeEventListener(ACCESS_RETURN_REQUEST, guard);
}

export function requestReturnToNex(): void {
  if (typeof window === "undefined" || resolveLoadingApp(window.location.pathname) !== "access-builder") return;
  if (window.dispatchEvent(new Event(ACCESS_RETURN_REQUEST, { cancelable: true }))) {
    navigateToApp("legacy");
  }
}
