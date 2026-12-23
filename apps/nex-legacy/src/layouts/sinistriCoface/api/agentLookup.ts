import type { UserState } from "types/UserContext";
import { cofaceJson } from "./session";

export type CofaceAgentLookupRow = { _id: string; nome?: string; cognome?: string; codici: { agente: string } };

export async function searchCofaceAgents(query: string, controller: AbortController, user: UserState): Promise<CofaceAgentLookupRow[]> {
    const q = query.trim();
    if (q.length < 2) return [];
    const base = String(import.meta.env.VITE_API_ADMIN || "").replace(/\/+$/, "");
    const url = new URL(`${base}/glbs-rt/agents/search`, window.location.origin);
    url.searchParams.set("query", q);
    url.searchParams.set("limit", "20");
    const result = await cofaceJson<{ items: CofaceAgentLookupRow[] }>(url.toString(), "GET", null, controller, user);
    return Array.isArray(result?.items) ? result.items.filter(row => typeof row?.codici?.agente === "string" && Boolean(row.codici.agente.trim())) : [];
}
