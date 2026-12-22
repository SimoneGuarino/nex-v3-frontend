import React, { useEffect, useState } from 'react';
import { useUserContext } from 'context/UserContext';
import { useAuthz } from 'authz/useAuthz';
import { resolveTesisAccess } from 'authz/policies/tesis';
import DashboardLayout from 'examples/LayoutContainers/DashboardLayout';
import TesisForm from './components/Form';
import { FDBox, FDButton } from '@nex/fd-ui';
import InfoPanel from './components/InfoPanel';
import { checkTesisAuthorization } from './fetchdata';

function TesisWorkspace({ access, token, email }: {
    access: ReturnType<typeof resolveTesisAccess>; token: string; email: string;
}) {
    const [status, setStatus] = useState<"checking" | "allowed" | "denied" | "error">("checking");
    const [attempt, setAttempt] = useState(0);
    const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
    useEffect(() => {
        if (!access.canInsert) return;
        const controller = new AbortController();
        setStatus("checking");
        checkTesisAuthorization(access, token, controller.signal).then(allowed => {
            if (!controller.signal.aborted) { setVerifiedToken(token); setStatus(allowed ? "allowed" : "denied"); }
        }).catch(() => {
            if (!controller.signal.aborted) { setVerifiedToken(token); setStatus("error"); }
        });
        return () => controller.abort();
    }, [access.canInsert, access.userId, access.groupId, access.groupKey, token, attempt]);

    if (!access.canView) return <FDBox fullWidth radius="lg" pad="sm"><p role="status">Accesso al pannello non consentito nel gruppo attivo.</p></FDBox>;
    return <>
        {!access.canInsert || (status === "denied" && verifiedToken === token) ? (
            <FDBox fullWidth radius="lg" pad="sm"><p role="status">Consultazione delle istruzioni consentita. Non disponi dei permessi di inserimento ordini in Tesis.</p></FDBox>
        ) : (status === "checking" || verifiedToken !== token) ? (
            <FDBox fullWidth radius="lg" pad="sm"><p role="status">Verifica dei permessi in corso…</p></FDBox>
        ) : status === "error" ? (
            <FDBox fullWidth radius="lg" pad="sm">
                <p role="alert">Impossibile verificare i permessi. Nessun ordine può essere inviato.</p>
                <FDButton variant="solid" color="primary" onClick={() => setAttempt(n => n + 1)}>Verifica nuovamente</FDButton>
            </FDBox>
        ) : <TesisForm email={email} token={token} />}
        <InfoPanel />
    </>;
}

export function InserimentoFBOF() {
    const [userContext] = useUserContext();
    const { hasCap, isReady } = useAuthz();
    const access = resolveTesisAccess(userContext, hasCap);
    return (
        <DashboardLayout>
            <div className='w-full h-full flex flex-col gap-2'>
                <FDBox fullWidth radius='lg' pad='sm'><h1>Inserimento ordini FB | OF</h1></FDBox>
                {!isReady ? <p role="status">Caricamento dei permessi…</p> :
                    <TesisWorkspace key={access.key} access={access} token={userContext?.token ?? ""} email={userContext?.details?.username ?? ""} />}
            </div>
        </DashboardLayout>
    );
}

export default InserimentoFBOF;
