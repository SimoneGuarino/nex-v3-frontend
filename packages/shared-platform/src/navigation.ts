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
