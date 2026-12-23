import type { UserState } from "types/UserContext";
import { paymentsJson } from "./session";

export type PaymentsAgentLookupRow = { _id: string; nome?: string; cognome?: string; codici: { agente: string } };

export async function searchPaymentsAgents(query: string, controller: AbortController, user: UserState): Promise<PaymentsAgentLookupRow[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const base = String(import.meta.env.VITE_API_ADMIN || "").replace(/\/+$/, "");
    const url = new URL(`${base}/glbs-rt/agents/search`, window.location.origin);
    url.searchParams.set("query", q);
    url.searchParams.set("limit", "20");
    url.searchParams.set("purpose", "payments");
    const result = await paymentsJson<{ items: PaymentsAgentLookupRow[] }>(url.toString(), "GET", null, controller, user);
    return Array.isArray(result?.items) ? result.items.filter(row => typeof row?.codici?.agente === "string" && Boolean(row.codici.agente.trim())) : [];
}

export function buildPaymentAgentOptions(rows: PaymentsAgentLookupRow[], selectedCode?: string | null, selectedLabel?: string) {
    const options = new Map<string, { value: string; label: string }>();
    for (const row of rows) {
        const code = row.codici.agente.trim().toUpperCase();
        if (!code || options.has(code)) continue;
        const name = `${row.nome ?? ""} ${row.cognome ?? ""}`.trim();
        options.set(code, { value: code, label: name ? `${code} - ${name}` : code });
    }
    const code = selectedCode?.trim().toUpperCase();
    if (code && !options.has(code)) options.set(code, { value: code, label: selectedLabel || code });
    return [...options.values()];
}
