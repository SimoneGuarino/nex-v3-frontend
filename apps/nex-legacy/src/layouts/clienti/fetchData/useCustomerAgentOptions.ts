import { useEffect, useState } from "react";
import { authenticatedFetch } from "@nex/shared-platform";
import type { ViewId } from "../types/view";

export type CustomerAgentOption = { value: string; label: string; codes: string[] };
type State = { key: string; options: CustomerAgentOption[]; loading: boolean; error: boolean };

export function parseCustomerAgentOptions(payload: unknown): CustomerAgentOption[] {
    const body = payload as { ok?: unknown; data?: unknown } | null;
    if (body?.ok !== true || !Array.isArray(body.data)) throw new Error("Risposta commerciali non valida");
    const seen = new Set<string>();
    return body.data.map((row: CustomerAgentOption) => {
        if (!row || typeof row.value !== "string" || !row.value || seen.has(row.value) ||
            typeof row.label !== "string" || !Array.isArray(row.codes) || !row.codes.length ||
            !row.codes.every(code => typeof code === "string" && /^[A-Z0-9_-]+$/.test(code))) {
            throw new Error("Commerciale non valido");
        }
        seen.add(row.value);
        return { value: row.value, label: row.label, codes: [...new Set(row.codes)] };
    });
}

export function useCustomerAgentOptions(view: ViewId, enabled: boolean, sessionKey: string, token?: string) {
    const active = Boolean(enabled && token);
    const key = JSON.stringify([sessionKey, view, active]);
    const [state, setState] = useState<State>({ key: "", options: [], loading: false, error: false });
    useEffect(() => {
        if (!active) {
            setState({ key, options: [], loading: false, error: false });
            return;
        }
        const controller = new AbortController();
        setState({ key, options: [], loading: true, error: false });
        const url = `${import.meta.env.VITE_API_CUSTOMERSFIDO}customers/filter-agents?view=${encodeURIComponent(view)}`;
        authenticatedFetch(url, { method: "GET", signal: controller.signal }, { source: "legacy-customer-agent-filters" })
            .then(response => response.json())
            .then(payload => {
                if (controller.signal.aborted) return;
                setState({ key, options: parseCustomerAgentOptions(payload), loading: false, error: false });
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({ key, options: [], loading: false, error: true });
            });
        return () => controller.abort();
    }, [key, active, token, view]);
    return active && state.key === key ? state : { key, options: [], loading: active, error: false };
}
