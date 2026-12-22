import { useEffect, useState } from "react";
import { useUserContext } from "context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { CAPS } from "authz/caps";
import { authenticatedFetch } from "@nex/shared-platform";
import type { FbProgram } from "./fbReadContract";

export type FbAgent = { nome: string; cognome: string; codici: { agente: string | null } };
export type FbChannel = { CodiceCanale: string | number; Canale: string };

type Result<T> = { key: string; options: T[]; loading: boolean; error: boolean };

export function useFbSessionKey() {
    const [user] = useUserContext();
    const details = user?.details;
    return JSON.stringify([details?._id ?? details?.id, details?.authz?.activeGroupId,
        details?.authz?.tenant, details?.authz?.version, [...(details?.authz?.caps ?? [])].sort()]);
}

function useFbOptions<T>(url: string, enabled: boolean, sessionKey: string) {
    const key = JSON.stringify([sessionKey, url, enabled]);
    const [state, setState] = useState<Result<T>>({ key: "", options: [], loading: false, error: false });
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        setState({ key, options: [], loading: true, error: false });
        authenticatedFetch(url, { method: "GET", signal: controller.signal }, { source: "legacy-fb-filters" })
            .then(response => response.json()).then((response) => {
            if (controller.signal.aborted) return;
            if (response?.ok !== true || !Array.isArray(response.data)) throw new Error("Risposta filtri non valida");
            setState({ key, options: response.data, loading: false, error: false });
        }).catch(() => {
            if (!controller.signal.aborted) setState({ key, options: [], loading: false, error: true });
        });
        return () => controller.abort();
    }, [key, url, enabled]);
    return enabled && state.key === key ? state : { key, options: [] as T[], loading: enabled, error: false };
}

export function useFbAccess(program: FbProgram) {
    const [user] = useUserContext();
    const { hasCap, isReady } = useAuthz();
    const panel = program === "expiring" ? "ui.panel.fb.view" : "ui.panel.fb_cnr.view";
    const manage = program === "expiring" ? CAPS.ORDINI_FB_MANAGE : CAPS.ORDINI_FB_CNR_MANAGE;
    const ready = Boolean(isReady && user?.token && (user.details?._id ?? user.details?.id) && user.details?.authz?.activeGroupId);
    const canView = ready && hasCap(panel);
    const canManage = canView && hasCap(manage);
    return { ready, canView, canManage };
}

export function useFbFilterOptions(program: FbProgram) {
    const { canView, canManage } = useFbAccess(program);
    const sessionKey = useFbSessionKey();
    const base = import.meta.env.VITE_API_ORDER;
    const agents = useFbOptions<FbAgent>(base + "orders/fb-agents?program=" + program, canManage, sessionKey);
    const channels = useFbOptions<FbChannel>(base + "get-channels", canView && program === "cnr", sessionKey);
    return { canManage, agents, channels };
}
