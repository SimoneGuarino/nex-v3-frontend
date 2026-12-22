import { useEffect, useState, type ReactNode } from "react";
import { authenticatedFetch, subscribeSessionSnapshot } from "@nex/shared-platform";
import { useUserContext } from "context/UserContext";
import { useAuthz } from "authz/useAuthz";
import { fidoIdentity, resolveFidoAuthority, type FidoAuthority } from "authz/policies/fido";
import { isFidoSessionCurrent } from "./fidoTransport";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import { Stack, CircularProgress, Button } from "@mui/material";

export function FidoSessionGate({ kind, children }: { kind: "read" | "queue"; children: (authority: FidoAuthority, scopeKey: string) => ReactNode }) {
    const [user] = useUserContext();
    const { hasCap, caps } = useAuthz();
    const identity = fidoIdentity(user);
    const key = identity?.key ?? "";
    const token = user?.token;
    const capKey = JSON.stringify([...caps].sort());
    const [attempt, retry] = useState(0);
    const [sessionRevision, setSessionRevision] = useState(0);
    useEffect(() => subscribeSessionSnapshot(() => setSessionRevision(v => v + 1)), []);
    const [grant, setGrant] = useState<{key: string; token: string; capKey: string; authority: FidoAuthority | null} | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        if (!identity || !token || !user) return;
        const captured = identity;
        const scopeUser = user;
        setGrant(null);
        void (async () => {
            try {
                const base = import.meta.env.VITE_AUTH_API_ENDPOINT ?? import.meta.env.VITE_API_AUTH ?? "";
                if (!base || !isFidoSessionCurrent(scopeUser)) throw new Error("Sessione non disponibile");
                const response = await authenticatedFetch(base.replace(/\/$/, "") + "/entitlements?tenant=Focelda",
                    { method: "GET", signal: controller.signal, cache: "no-store", headers: { Authorization: `Bearer ${token}` } },
                    { source: "fido-authority", invalidateOnAuthFailure: false });
                const value = await response.json();
                if (controller.signal.aborted || !isFidoSessionCurrent(scopeUser)) return;
                setGrant({ key, token, capKey, authority: resolveFidoAuthority(value, captured, hasCap) });
            } catch {
                if (!controller.signal.aborted) setGrant({key, token, capKey, authority: null});
            }
        })();
        return () => controller.abort();
    }, [key, token, capKey, attempt, hasCap, sessionRevision]);
    const verified = !!identity && !!grant && grant.key === key && grant.token === token && grant.capKey === capKey &&
        isFidoSessionCurrent(user);
    const authority = verified ? grant?.authority : null;
    if (authority?.[kind]) return <>{children(authority, key)}</>;
    const waiting = !!identity && !verified && !(grant && grant.key === key && grant.token === token && grant.capKey === capKey);
    return <DashboardLayout><Stack alignItems="center" justifyContent="center" gap={2} sx={{ minHeight: 180 }}>
        {waiting ? <CircularProgress size={26}/> : <>
            <span>Accesso Fido non disponibile nel gruppo attivo.</span>
            <Button onClick={() => retry(v => v + 1)}>Riprova</Button>
        </>}
    </Stack></DashboardLayout>;
}
