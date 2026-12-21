import React from "react";
import { CustomerProfileWorkspace } from "./CustomerProfileWorkspace";
import * as api from "./api";
import { newRequestId } from "./utils";
import { loadExternalProfileData } from "./limitedLoader";
import type { AnyRecord, CustomerAccessContext } from "../types";
import type { CustomerProfileSummary } from "./types";
import type { CustomerProfileWorkspaceTab } from "./workspaceAccess";

import { loadFullProfile, type ProfileData } from "./fullProfileLoader";

type Props = {
    customerCode: string;
    accessContext: CustomerAccessContext;
    initialTab?: CustomerProfileWorkspaceTab;
    anagrafica?: AnyRecord | null;
    creditsProfile?: AnyRecord | null;
    creditSafe?: AnyRecord | null;
    customerSnapshot?: AnyRecord | null;
    onSummaryChange?: (code: string, summary: CustomerProfileSummary) => void;
};

export const ProfilePanelContent: React.FC<Props> = ({ customerCode, accessContext, initialTab = "INTERVIEW", anagrafica, creditsProfile, creditSafe, customerSnapshot, onSummaryChange }) => {
    const [data, setData] = React.useState<ProfileData | null>(null);
    const [error, setError] = React.useState("");
    const [revision, retry] = React.useReducer((n: number) => n + 1, 0);
    const lifetime = React.useRef<AbortController | null>(null);
    const reloadSeq = React.useRef(0);
    const externalOnly = accessContext !== "OWN";
    React.useEffect(() => {
        const controller = new AbortController();
        lifetime.current = controller;
        setData(null); setError("");
        const task = externalOnly
            ? loadExternalProfileData({ customerCode, customerSnapshot, abortController: controller })
            : loadFullProfile(customerCode, controller);
        task.then(result => { if (!controller.signal.aborted) setData(result); })
            .catch(err => { if (!controller.signal.aborted) setError(api.extractProfileApiMessage(err, "Profilazione non disponibile")); });
        return () => { controller.abort(); lifetime.current = null; };
    }, [customerCode, externalOnly, customerSnapshot, revision]);
    const active = () => {
        const controller = lifetime.current;
        if (!controller || controller.signal.aborted) throw new DOMException("Richiesta annullata", "AbortError");
        return controller;
    };
    const reload = async (controller: AbortController) => {
        const seq = ++reloadSeq.current;
        try {
            const result = externalOnly
                ? await loadExternalProfileData({customerCode, customerSnapshot, abortController: controller})
                : await loadFullProfile(customerCode, controller);
            if (!controller.signal.aborted && seq === reloadSeq.current) {
                setData(result); setError("");
                if (result.customerProfileSummary) onSummaryChange?.(customerCode, result.customerProfileSummary);
            }
            return result;
        } catch (err) {
            if (!controller.signal.aborted && seq === reloadSeq.current) { setData(null); setError(api.extractProfileApiMessage(err, "Profilazione non disponibile")); }
            throw err;
        }
    };
    const mutate = async <T,>(operation: (controller: AbortController) => Promise<T>): Promise<T> => {
        const controller = active();
        try {
            const saved = await operation(controller);
            // A successful mutation remains successful even if the subsequent read fails.
            if (!controller.signal.aborted) await reload(controller).catch(() => undefined);
            return saved;
        } catch (err) {
            const conflict = api.extractProfileConflict(err);
            if (conflict && err && typeof err === "object") Object.assign(err, { profileConflict: conflict });
            throw err;
        }
    };
    if (error) return <div className="p-4 text-sm"><p>{error}</p><button className="mt-3 underline" onClick={retry}>Riprova</button></div>;
    if (!data) return <p className="p-4 text-sm">Caricamento profilazione...</p>;
    const internal = data.customerProfileInternal;
    const external = data.customerProfileExternal;
    return <CustomerProfileWorkspace
        customerCode={customerCode} accessContext={accessContext}
        anagrafica={externalOnly ? data.anagrafica : anagrafica}
        creditsProfile={externalOnly ? null : creditsProfile}
        creditSafe={externalOnly ? null : creditSafe}
        internalProfile={internal} internalOptions={data.customerProfileInternalOptions}
        externalProfile={external} externalOptions={data.customerProfileExternalOptions}
        externalAssignment={data.customerProfileExternalAssignment} summary={data.customerProfileSummary}
        initialTab={externalOnly ? "EXTERNAL" : initialTab}
        onSaveInternal={internal?.access?.canWriteInternal === true ? (profile, expectedVersion, confirmation) => mutate(abortController => api.putInternalCustomerProfile({customerCode, profile, expectedVersion, registrationPotentialConfirmation: confirmation, requestId: newRequestId("customer-profile-internal"), abortController})) : undefined}
        onLifecycleInternal={internal?.access?.canWriteInternal === true ? (action, expectedVersion, reason) => mutate(abortController => api.postInternalCustomerProfileLifecycle({customerCode, action, expectedVersion, reason, requestId: newRequestId("customer-profile-lifecycle"), abortController})) : undefined}
        onReloadInternal={internal?.access?.canRead === true ? async () => reload(active()).then(result => result.customerProfileInternal).catch(() => null) : undefined}
        onSaveExternal={external?.access?.canWriteExternal === true ? (profile, expectedVersion) => mutate(abortController => api.putExternalCustomerProfile({customerCode, profile, expectedVersion, requestId: newRequestId("customer-profile-external"), abortController})) : undefined}
        onReloadExternal={external?.access?.canRead === true ? async () => reload(active()).then(result => result.customerProfileExternal).catch(() => null) : undefined}
        onAssignExternal={external?.access?.canManageExternalAssignments === true ? async (assigneeUserIds, expectedVersion) => (await mutate(abortController => api.putExternalAssignment({customerCode, assigneeUserIds, expectedVersion, requestId: newRequestId("customer-profile-assignment"), abortController}))).assignment ?? null : undefined}
        onRevokeExternal={external?.access?.canManageExternalAssignments === true ? async expectedVersion => (await mutate(abortController => api.revokeExternalAssignment({customerCode, expectedVersion, requestId: newRequestId("customer-profile-revoke"), abortController}))).assignment ?? null : undefined}
    />;
};
