import React from "react";
import { motion } from "framer-motion";
import { FiClock, FiMessageCircle, FiShield, FiUserCheck } from "react-icons/fi";

import type { AnyRecord, CustomerAccessContext } from "../types";
import { ProfilazioneNex } from "../sections/ProfilazioneNex";
import { ProfilazioneEsterna } from "../sections/ProfilazioneEsterna";
import { CustomerProfileHistoryPanel } from "./CustomerProfileHistoryPanel";
import { CustomerProfileInterviewWorkspace } from "./interview/CustomerProfileInterviewWorkspace";
import type {
    CustomerProfileExternalAssignment,
    CustomerProfileExternalContent,
    CustomerProfileExternalOptions,
    CustomerProfileExternalResponse,
    CustomerProfileInternalContent,
    CustomerProfileInternalLifecycleAction,
    CustomerProfileInternalOptions,
    CustomerProfileInternalResponse,
    CustomerProfileRegistrationPotentialConfirmation,
    CustomerProfileSummary,
} from "./types";

import { resolveProfileWorkspaceAccess, resolveProfileWorkspaceTab, type CustomerProfileWorkspaceTab } from "./workspaceAccess";
export type { CustomerProfileWorkspaceTab } from "./workspaceAccess";

function tabClass(active: boolean): string {
    return [
        "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition",
        active
            ? "nex-op-profile-tab-active shadow-sm"
            : "nex-op-panel-subtle nex-op-secondary nex-op-hover",
    ].join(" ");
}

export const CustomerProfileWorkspace: React.FC<{
    customerCode: string;
    accessContext: CustomerAccessContext;
    anagrafica?: AnyRecord | null;
    creditsProfile?: AnyRecord | null;
    creditSafe?: AnyRecord | null;
    internalProfile: CustomerProfileInternalResponse | null;
    internalOptions: CustomerProfileInternalOptions | null;
    externalProfile: CustomerProfileExternalResponse | null;
    externalOptions: CustomerProfileExternalOptions | null;
    externalAssignment: CustomerProfileExternalAssignment | null;
    summary: CustomerProfileSummary | null;
    onSaveInternal?: (
        draft: CustomerProfileInternalContent,
        expectedVersion: number,
        confirmation?: CustomerProfileRegistrationPotentialConfirmation | null
    ) => Promise<CustomerProfileInternalResponse>;
    onLifecycleInternal?: (
        action: CustomerProfileInternalLifecycleAction,
        expectedVersion: number,
        reason?: string | null
    ) => Promise<CustomerProfileInternalResponse>;
    onReloadInternal?: () => Promise<CustomerProfileInternalResponse | null>;
    onSaveExternal?: (
        draft: CustomerProfileExternalContent,
        expectedVersion: number
    ) => Promise<CustomerProfileExternalResponse>;
    onReloadExternal?: () => Promise<CustomerProfileExternalResponse | null>;
    onAssignExternal?: (
        assigneeUserIds: string[],
        expectedVersion: number
    ) => Promise<CustomerProfileExternalAssignment | null>;
    onRevokeExternal?: (expectedVersion: number) => Promise<CustomerProfileExternalAssignment | null>;
    initialTab?: CustomerProfileWorkspaceTab;
}> = ({
    customerCode,
    accessContext,
    anagrafica = null,
    creditsProfile = null,
    creditSafe = null,
    internalProfile,
    internalOptions,
    externalProfile,
    externalOptions,
    externalAssignment,
    summary,
    onSaveInternal,
    onLifecycleInternal,
    onReloadInternal,
    onSaveExternal,
    onReloadExternal,
    onAssignExternal,
    onRevokeExternal,
    initialTab = "INTERVIEW",
}) => {
    const { externalOnly: externalAssignmentAccess, tabs, historyScopes } = resolveProfileWorkspaceAccess(
        accessContext, internalProfile?.access, externalProfile?.access
    );
    const [requestedTab, setTab] = React.useState<CustomerProfileWorkspaceTab>(initialTab);
    React.useEffect(() => {
        setTab(externalAssignmentAccess ? "EXTERNAL" : initialTab);
    }, [customerCode, initialTab, externalAssignmentAccess]);
    const tab = resolveProfileWorkspaceTab(tabs, requestedTab, externalAssignmentAccess);
    if (!tab) return <p className="p-4 text-xs nex-op-muted">Profilazione non disponibile o non autorizzata.</p>;

    return (
        <div className="flex h-full min-h-0 flex-col gap-4 pb-4">
            {externalAssignmentAccess && (
                <div className="shrink-0 rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg px-4 py-3">
                    <div className="flex items-start gap-3">
                        <FiShield className="mt-0.5 shrink-0 nex-op-info" />
                        <div>
                            <p className="text-xs font-semibold nex-op-info">
                                Accesso cliente tramite incarico esterno
                            </p>
                            <p className="mt-1 text-[11px] leading-5 nex-op-info">
                                Questo cliente è raggiunto tramite un incarico di profilazione esterna.
                                Puoi consultare le sezioni autorizzate dal Registry; la modifica resta limitata ai permessi effettivi.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex shrink-0 flex-wrap gap-2 rounded-2xl border nex-op-border nex-op-panel-translucent p-2">
                    {tabs.includes("INTERNAL") && <button
                        type="button"
                        className={tabClass(tab === "INTERNAL")}
                        onClick={() => setTab("INTERNAL")}
                    >
                        <FiShield /> Interna
                    </button>}
                    {tabs.includes("INTERVIEW") && (
                        <button
                            type="button"
                            className={tabClass(tab === "INTERVIEW")}
                            onClick={() => setTab("INTERVIEW")}
                        >
                            <FiMessageCircle /> Intervista
                        </button>
                    )}
                    {tabs.includes("EXTERNAL") && <button
                        type="button"
                        className={tabClass(tab === "EXTERNAL")}
                        onClick={() => setTab("EXTERNAL")}
                    >
                        <FiUserCheck /> Esterna
                    </button>}
                    {tabs.includes("HISTORY") && (
                        <button
                            type="button"
                            className={tabClass(tab === "HISTORY")}
                            onClick={() => setTab("HISTORY")}
                        >
                            <FiClock /> Storico
                        </button>
                    )}
            </div>

            <motion.div
                layoutScroll
                data-customer-profile-scroll-area
                className={[
                    "min-h-0 flex-1 overflow-y-auto overscroll-contain",
                    tab === "INTERNAL"
                        ? "pb-8 md:pb-10"
                        : tab === "INTERVIEW"
                            ? ""
                            : "pb-32 md:pb-40",
                ].join(" ")}
            >
            {tab === "INTERNAL" ? (
                <ProfilazioneNex
                    key={customerCode}
                    mode="details"
                    customerCode={customerCode}
                    profile={internalProfile}
                    options={internalOptions}
                    summary={summary}
                    onSave={onSaveInternal}
                    onLifecycle={onLifecycleInternal}
                    onReload={onReloadInternal}
                />
            ) : tab === "INTERVIEW" ? (
                <CustomerProfileInterviewWorkspace
                    key={customerCode}
                    customerCode={customerCode}
                    anagrafica={anagrafica}
                    creditsProfile={creditsProfile}
                    creditSafe={creditSafe}
                    internalProfile={internalProfile}
                    internalOptions={internalOptions}
                    onReloadInternal={onReloadInternal}
                />
            ) : tab === "EXTERNAL" ? (
                <ProfilazioneEsterna
                    key={customerCode}
                    customerCode={customerCode}
                    profile={externalProfile}
                    optionsData={externalOptions}
                    summary={summary}
                    assignment={externalAssignment}
                    onSave={onSaveExternal}
                    onReload={onReloadExternal}
                    onAssign={onAssignExternal}
                    onRevoke={onRevokeExternal}
                />
            ) : (
                <CustomerProfileHistoryPanel
                    key={`${customerCode}:${historyScopes.join(",")}`}
                    allowedScopes={historyScopes}
                    customerCode={customerCode}
                    internalOptions={internalOptions}
                    externalOptions={externalOptions}
                />
            )}
            </motion.div>
        </div>
    );
};
