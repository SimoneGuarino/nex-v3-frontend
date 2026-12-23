import { useEffect, useState, useRef, type ReactNode } from "react";
import { subscribeSessionSnapshot } from "@nex/shared-platform";
import { useUserContext } from "context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { FDButton } from "@nex/fd-ui";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { cofaceIdentity, resolveCofaceAccess, type CofaceAccess } from "./authority";
import { cofaceResponse, isCofaceSessionCurrent } from "./api/session";
import type { UserState } from "types/UserContext";

export function CofaceSessionGate({ children }: { children: (access: CofaceAccess, user: UserState, key: string) => ReactNode }) {
    const [user] = useUserContext();
    const { hasCap, isReady } = useAuthz();
    const identity = cofaceIdentity(user), key = identity?.key ?? "";
    const token = user?.token;
    const [revision, setRevision] = useState(0);
    const [attempt, retry] = useState(0);
    const lastSession = useRef({ key, token });
    useEffect(() => subscribeSessionSnapshot(snapshot => {
        const next = { key: cofaceIdentity(snapshot as UserState | null)?.key ?? "", token: snapshot?.token };
        if (next.key !== lastSession.current.key || next.token !== lastSession.current.token) {
            lastSession.current = next;
            setRevision(v => v + 1);
        }
    }), []);
    const [grant, setGrant] = useState<{ key: string; token: string; revision: number; attempt: number; access?: CofaceAccess; unavailable?: boolean } | null>(null);
    useEffect(() => {
        if (!identity || !token || !user || !hasCap("ui.panel.sinistri_coface.view")) return;
        const controller = new AbortController();
        const captured = identity;
        const stamp = { key, token, revision, attempt };
        void (async () => {
            try {
                const base = import.meta.env.VITE_AUTH_API_ENDPOINT ?? import.meta.env.VITE_API_AUTH ?? "";
                if (!base) throw new Error("Auth non configurato");
                const value = await cofaceResponse(base.replace(/\/$/, "") + "/entitlements?tenant=Focelda",
                    { method: "GET" }, response => response.json(), controller, user);
                if (!controller.signal.aborted && isCofaceSessionCurrent(user)) setGrant({ ...stamp, access: resolveCofaceAccess(value, captured, hasCap) });
            } catch (error: any) {
                if (!controller.signal.aborted && isCofaceSessionCurrent(user))
                    setGrant({ ...stamp, unavailable: error?.status !== 403 && error?.status !== 401 });
            }
        })();
        return () => controller.abort();
    }, [key, token, revision, attempt, hasCap]);
    const current = Boolean(identity && token && isCofaceSessionCurrent(user));
    const verified = current && grant && grant.key === key && grant.token === token && grant.revision === revision && grant.attempt === attempt;
    if (verified && grant?.access?.canView && user) return <>{children(grant.access, user, JSON.stringify([key, revision, attempt]))}</>;
    const waiting = !isReady || (current && hasCap("ui.panel.sinistri_coface.view") && !verified);
    return <DashboardLayout>
        <div className="rounded-2xl border nex-op-border nex-op-panel-surface nex-op-text p-6 text-sm shadow-sm">
            {waiting ? "Caricamento autorizzazioni Sinistri COFACE..." : verified && grant?.unavailable ?
                "Verifica autorizzazioni Sinistri COFACE non disponibile." : "Non sei autorizzato a consultare Sinistri COFACE con il gruppo attivo."}
            {!waiting && verified && grant?.unavailable && <FDButton onClick={() => retry(v => v + 1)}>Riprova</FDButton>}
        </div>
    </DashboardLayout>;
}
