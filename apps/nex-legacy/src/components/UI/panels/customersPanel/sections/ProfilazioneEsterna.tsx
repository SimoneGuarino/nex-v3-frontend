import React from "react";
import { FiAlertCircle, FiLock, FiRefreshCw } from "react-icons/fi";
import { TbEdit } from "react-icons/tb";

import { FDButton } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

import {
    SectionBlock,
    SectionContainer,
    SectionHeader,
    SectionPill,
} from "../components/sectionUi";
import { ExternalAssignmentManager } from "../customerProfile/ExternalAssignmentManager";
import { CUSTOMER_PROFILE_FIELD_HELP } from "../customerProfile/fieldHelp";
import { ExternalProfileReadOnlyView } from "../customerProfile/ExternalProfileReadOnlyView";
import { canWriteExternalVisits } from "../customerProfile/workspaceAccess";
import { ExternalVisitsPanel } from "../customerProfile/ExternalVisitsPanel";
import type {
    CustomerProfileConflict,
    CustomerProfileExternalAssignment,
    CustomerProfileExternalContent,
    CustomerProfileExternalOptions,
    CustomerProfileExternalResponse,
    CustomerProfileSummary,
} from "../customerProfile/types";
import {
    cloneExternalProfile,
    profileStatusLabel,
    profileStatusTone,
} from "../customerProfile/utils";

function nullableString(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim().replace(/\s+/g, " ");
    return normalized || null;
}


export const ProfilazioneEsterna: React.FC<{
    customerCode: string;
    profile: CustomerProfileExternalResponse | null;
    optionsData: CustomerProfileExternalOptions | null;
    summary: CustomerProfileSummary | null;
    assignment: CustomerProfileExternalAssignment | null;
    onSave?: (
        draft: CustomerProfileExternalContent,
        expectedVersion: number
    ) => Promise<CustomerProfileExternalResponse>;
    onReload?: () => Promise<CustomerProfileExternalResponse | null>;
    onAssign?: (
        assigneeUserIds: string[],
        expectedVersion: number
    ) => Promise<CustomerProfileExternalAssignment | null>;
    onRevoke?: (expectedVersion: number) => Promise<CustomerProfileExternalAssignment | null>;
}> = ({
    customerCode,
    profile,
    optionsData,
    summary,
    assignment,
    onSave,
    onReload,
    onAssign,
    onRevoke,
}) => {
    const canEdit = Boolean(profile?.access?.canWriteExternal);
    const canEditVisits = canWriteExternalVisits(profile?.access);
    const canManageAssignments = Boolean(profile?.access?.canManageExternalAssignments);
    const [editingGeneral, setEditingGeneral] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const [reloading, setReloading] = React.useState(false);
    const [conflict, setConflict] = React.useState<CustomerProfileConflict | null>(null);
    const [draft, setDraft] = React.useState<CustomerProfileExternalContent>(() => cloneExternalProfile(profile?.profile));
    const [baseline, setBaseline] = React.useState<CustomerProfileExternalContent>(() => cloneExternalProfile(profile?.profile));

    React.useEffect(() => {
        const next = cloneExternalProfile(profile?.profile);
        setDraft(next);
        setBaseline(cloneExternalProfile(profile?.profile));
        setEditingGeneral(false);
        setConflict(null);
    }, [customerCode, profile?.version]);

    const hasGeneralChanges = (draft.general.note ?? null) !== (baseline.general.note ?? null);
    const effectiveStatus = profile?.status ?? summary?.external?.status ?? "DA_PROFILARE";

    const handleSaveGeneral = React.useCallback(async () => {
        if (!onSave || !canEdit || saving || !hasGeneralChanges) return;
        setSaving(true);
        setConflict(null);
        try {
            const payload = cloneExternalProfile(profile?.profile);
            payload.general.note = draft.general.note;
            const saved = await onSave(payload, Number(profile?.version ?? 0));
            setDraft(cloneExternalProfile(saved.profile));
            setBaseline(cloneExternalProfile(saved.profile));
            setEditingGeneral(false);
            enqueueSnackbar("Nota generale aggiornata", { title: "Ok", type: "success" });
        } catch (error: any) {
            const maybeConflict = error?.profileConflict as CustomerProfileConflict | undefined;
            if (maybeConflict) setConflict(maybeConflict);
        } finally {
            setSaving(false);
        }
    }, [canEdit, draft.general.note, hasGeneralChanges, onSave, profile?.profile, profile?.version, saving]);

    const handleReload = React.useCallback(async () => {
        if (!onReload) return;
        setReloading(true);
        try {
            const latest = await onReload();
            if (!latest) return;
            setDraft(cloneExternalProfile(latest.profile));
            setBaseline(cloneExternalProfile(latest.profile));
            setConflict(null);
            setEditingGeneral(false);
        } finally {
            setReloading(false);
        }
    }, [onReload]);

    return (
        <div className="space-y-4">
            {onAssign && onRevoke && (
                <ExternalAssignmentManager
                    customerCode={customerCode}
                    assignment={assignment}
                    canManage={canManageAssignments}
                    onAssign={onAssign}
                    onRevoke={onRevoke}
                />
            )}

            <SectionContainer>
                <SectionHeader
                    title="Profilazione esterna"
                    description="Contesto generale e storico delle visite commerciali effettuate sul cliente"
                    dotClassName={effectiveStatus === "PROFILATO" ? "bg-emerald-500" : effectiveStatus === "IN_CORSO" ? "bg-amber-500" : "bg-neutral-400"}
                    rightContent={
                        <div className="flex flex-wrap items-center gap-2">
                            <SectionPill tone={profileStatusTone(effectiveStatus)}>{profileStatusLabel(effectiveStatus)}</SectionPill>
                            <SectionPill tone="neutral">Gestita per visite</SectionPill>
                        </div>
                    }
                />

                <div className="p-4 space-y-4">
                    {editingGeneral && conflict && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/20">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">Versione più recente disponibile</p>
                                    <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">Il contesto esterno è cambiato mentre stavi modificando la nota.</p>
                                </div>
                                <FDButton size="small" variant="outline" color="warning" icon={<FiRefreshCw />} loading={reloading} onClick={() => void handleReload()}>Ricarica versione</FDButton>
                            </div>
                        </div>
                    )}

                    {!canEdit && (
                        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-[11px] text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300">
                            <div className="flex items-center gap-2"><FiLock /> {canEditVisits ? "Contesto generale in sola lettura. Puoi registrare le visite commerciali." : "Profilazione esterna in sola lettura."}</div>
                        </div>
                    )}

                    {editingGeneral ? (
                        <SectionBlock title="Contesto generale">
                            <FDTextArea
                                label="Nota generale"
                                helperText={CUSTOMER_PROFILE_FIELD_HELP.externalGeneralNote}
                                size="sm"
                                radius="md"
                                rows={4}
                                fullWidth
                                disabled={saving}
                                maxLength={3000}
                                showCount
                                value={draft.general.note ?? ""}
                                onChange={(event) => setDraft((prev) => ({ ...prev, general: { note: nullableString(event.target.value) } }))}
                            />
                            <div className="mt-4 flex justify-end gap-2">
                                <FDButton variant="outline" color="neutral" disabled={saving} onClick={() => { setDraft(cloneExternalProfile(baseline)); setEditingGeneral(false); setConflict(null); }}>Annulla</FDButton>
                                <FDButton color="primary" loading={saving} disabled={!hasGeneralChanges || saving} onClick={() => void handleSaveGeneral()}>Salva nota</FDButton>
                            </div>
                        </SectionBlock>
                    ) : (
                        <ExternalProfileReadOnlyView
                            profile={baseline}
                            action={canEdit && onSave ? (
                                <FDButton size="small" variant="outline" color="primary" icon={<TbEdit />} onClick={() => setEditingGeneral(true)}>
                                    Modifica nota generale
                                </FDButton>
                            ) : undefined}
                        />
                    )}

                    {!optionsData?.configured && canEditVisits && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                            <div className="flex items-center gap-2 font-semibold"><FiAlertCircle /> Tassonomie visite in configurazione</div>
                            <p className="mt-1">Classificazione, esito e prossima azione sono governati dal Registry.</p>
                        </div>
                    )}

                    <ExternalVisitsPanel
                        customerCode={customerCode}
                        canEdit={canEditVisits}
                        canEditLegacy={canEdit}
                        optionsData={optionsData}
                        onProfileChanged={onReload}
                    />
                </div>
            </SectionContainer>
        </div>
    );
};
