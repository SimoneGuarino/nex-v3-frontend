import { authenticatedFetch, isApiHttpError, readToken } from "@nex/shared-platform";
import { hasTesisGlobalAccess } from "authz/policies/tesis";

export interface OrdineOFFB {
    tipo: "OF" | "FB";
    numero: number;
    quantita: number;
    email: string;
    descrizione: string;
    note: string;
}

export type InsertOFFBResponse =
    | { kind: "success" | "auditPending"; message: string }
    | { kind: "invalid" | "forbidden" | "conflict" | "unknown"; message: string };

export function isPositiveOrderInteger(value: string): boolean {
    return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) &&
        Number(value) > 0 && Number(value) <= 2147483647;
}

type Scope = { userId: string; groupId: string; groupKey: string };
export async function checkTesisAuthorization(scope: Scope, token: string, signal: AbortSignal): Promise<boolean> {
    const base = import.meta.env.VITE_AUTH_API_ENDPOINT ?? import.meta.env.VITE_API_AUTH ?? "";
    if (!base) throw new Error("Auth endpoint unavailable");
    if (readToken() !== token) return false;
    const url = base.replace(/\/$/, "") + "/entitlements?tenant=Focelda";
    const response = await authenticatedFetch(url, { method: "GET", signal, cache: "no-store" }, { source: "tesis-authority" });
    return readToken() === token && hasTesisGlobalAccess(await response.json(), scope);
}

const uncertain = (): InsertOFFBResponse => ({
    kind: "unknown",
    message: "Esito dell’inserimento non confermato. Verifica la presenza dell’ordine in Tesis prima di riprovare.",
});

export async function insertOrdineOFFB(ordine: OrdineOFFB, signal: AbortSignal, token: string): Promise<InsertOFFBResponse> {
    if (!token || readToken() !== token) return { kind: "forbidden", message: "Sessione cambiata. Riapri il pannello nel gruppo attivo." };
    try {
        const response = await authenticatedFetch(
            import.meta.env.VITE_API_ORDER + "fb/instss/is-dt",
            { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ordine }), signal },
            { source: "tesis-insert" },
        );
        const data = await response.json();
        if (response.status !== 200 || !data || typeof data.msg !== "string" || !data.msg.trim()) return uncertain();
        if (data.code === "TESIS_AUDIT_PENDING") return { kind: "auditPending", message: "Ordine inserito in Tesis. Audit MongoDB non confermato: contatta il servizio tecnico, non reinviare l’ordine." };
        if (data.code === undefined && data.msg === "Richiesta completata con successo") return { kind: "success", message: "Ordine inserito con successo in Tesis." };
        return uncertain();
    } catch (error) {
        if (!isApiHttpError(error)) return uncertain();
        const body = error.body as { code?: string } | null;
        if ([401, 403, 419].includes(error.status)) return { kind: "forbidden", message: "Accesso non consentito nel gruppo attivo. Verifica i permessi e riapri il pannello." };
        if (error.status === 409 && body?.code === "TESIS_ORDER_EXISTS") return { kind: "conflict", message: "Ordine già presente in Tesis. Non è stato reinserito." };
        if (error.status === 409 && body?.code === "TESIS_ORDER_BUSY") return { kind: "conflict", message: "Ordine in elaborazione. Verificane la presenza in Tesis prima di riprovare." };
        if (error.status === 400) return { kind: "invalid", message: "Dati ordine non validi: verifica i campi." };
        if (error.status === 404 && body?.code === "TESIS_ORDER_EMPTY") return { kind: "invalid", message: "Ordine inesistente o privo di articoli." };
        if (error.status === 422 && body?.code === "TESIS_ORDER_INVALID") return { kind: "invalid", message: "Dati ordine IBM i incoerenti. Contatta il servizio tecnico." };
        return uncertain();
    }
}
