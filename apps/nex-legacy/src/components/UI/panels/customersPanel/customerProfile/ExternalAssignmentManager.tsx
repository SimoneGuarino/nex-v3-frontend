import React from "react";
import { FiRefreshCw, FiUserCheck, FiUserPlus, FiUserX } from "react-icons/fi";

import { FDButton } from "@nex/fd-ui";
import { FDConfirmationDialog } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

import { extractProfileApiMessage, searchExternalAssignmentCandidates } from "./api";
import type {
    CustomerProfileExternalAssignment,
    CustomerProfileExternalCandidate,
} from "./types";

function assigneeLabel(candidate: CustomerProfileExternalCandidate): string {
    const fullName = [candidate.nome, candidate.cognome].filter(Boolean).join(" ").trim();
    return fullName || candidate.username || candidate.id;
}

function currentAssigneeLabel(assignment: CustomerProfileExternalAssignment | null): string {
    const current = assignment?.assignees?.[0];
    if (!current) return "Nessun commerciale assegnato";
    const fullName = [current.snapshot?.nome, current.snapshot?.cognome].filter(Boolean).join(" ").trim();
    return fullName || current.snapshot?.username || current.userId || "Commerciale assegnato";
}

export const ExternalAssignmentManager: React.FC<{
    customerCode: string;
    assignment: CustomerProfileExternalAssignment | null;
    canManage: boolean;
    onAssign: (assigneeUserIds: string[], expectedVersion: number) => Promise<CustomerProfileExternalAssignment | null>;
    onRevoke: (expectedVersion: number) => Promise<CustomerProfileExternalAssignment | null>;
}> = ({ customerCode, assignment, canManage, onAssign, onRevoke }) => {

    const [dialogOpen, setDialogOpen] = React.useState(false);
    const [revokeOpen, setRevokeOpen] = React.useState(false);
    const [search, setSearch] = React.useState("");
    const [candidates, setCandidates] = React.useState<CustomerProfileExternalCandidate[]>([]);
    const [selected, setSelected] = React.useState<CustomerProfileExternalCandidate | null>(null);
    const [loadingCandidates, setLoadingCandidates] = React.useState(false);
    const [saving, setSaving] = React.useState(false);

    const loadCandidates = React.useCallback(async (query: string) => {
        if (!customerCode || !canManage) return;
        const abortController = new AbortController();
        setLoadingCandidates(true);
        try {
            const result = await searchExternalAssignmentCandidates({
                query,
                limit: 25,
                abortController,
            });
            setCandidates(result.items ?? []);
        } catch (error) {
            enqueueSnackbar(
                extractProfileApiMessage(error, "Impossibile recuperare i commerciali assegnabili"),
                { title: "Ops..", type: "error" }
            );
            setCandidates([]);
        } finally {
            setLoadingCandidates(false);
        }
    }, [canManage, customerCode]);

    React.useEffect(() => {
        if (!dialogOpen) return;
        const timeout = window.setTimeout(() => {
            void loadCandidates(search);
        }, search.trim() ? 280 : 0);
        return () => window.clearTimeout(timeout);
    }, [dialogOpen, loadCandidates, search]);

    if (!canManage) return null;

    const isActive = assignment?.status === "ACTIVE";
    const expectedVersion = Number(assignment?.version ?? 0);

    const handleAssign = async () => {
        if (!selected) return;
        setSaving(true);
        try {
            await onAssign([selected.id], expectedVersion);
            enqueueSnackbar(
                isActive ? "Profilazione esterna riassegnata" : "Profilazione esterna assegnata",
                { title: "Ok", type: "success" }
            );
            setDialogOpen(false);
            setSelected(null);
            setSearch("");
        } catch (error) {
            enqueueSnackbar(
                extractProfileApiMessage(error, "Impossibile aggiornare l'assegnazione esterna"),
                { title: "Ops..", type: "error" }
            );
        } finally {
            setSaving(false);
        }
    };

    const handleRevoke = async () => {
        setSaving(true);
        try {
            await onRevoke(expectedVersion);
            enqueueSnackbar("Incarico di profilazione esterna revocato", { title: "Ok", type: "success" });
            setRevokeOpen(false);
        } catch (error) {
            enqueueSnackbar(
                extractProfileApiMessage(error, "Impossibile revocare l'incarico esterno"),
                { title: "Ops..", type: "error" }
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <div className="rounded-2xl border border-sky-100 dark:border-sky-900/40 bg-sky-50/70 dark:bg-sky-950/20 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            <FiUserCheck />
                            Gestione incarico esterno
                        </div>
                        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                            {currentAssigneeLabel(assignment)}
                        </p>
                        {assignment && (
                            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">
                                Stato {assignment.status ?? "—"} · versione {assignment.version}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <FDButton
                            size="small"
                            variant="outline"
                            color="primary"
                            icon={isActive ? <FiRefreshCw /> : <FiUserPlus />}
                            onClick={() => setDialogOpen(true)}
                        >
                            {isActive ? "Riassegna" : "Assegna"}
                        </FDButton>
                        {isActive && (
                            <FDButton
                                size="small"
                                variant="outline"
                                color="error"
                                icon={<FiUserX />}
                                onClick={() => setRevokeOpen(true)}
                            >
                                Revoca
                            </FDButton>
                        )}
                    </div>
                </div>
            </div>

            <FDDialog
                open={dialogOpen}
                onClose={() => !saving && setDialogOpen(false)}
                title={isActive ? "Riassegna profilazione esterna" : "Assegna profilazione esterna"}
                size="lg"
                hideActions
                disableBackdropClose={saving}
            >
                <div className="space-y-4">
                    <FDInput
                        label="Cerca commerciale"
                        size="sm"
                        radius="md"
                        fullWidth
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Nome, cognome o username"
                    />

                    <div className="max-h-72 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
                        {loadingCandidates ? (
                            <div className="p-4 text-sm text-neutral-500">Ricerca in corso...</div>
                        ) : candidates.length === 0 ? (
                            <div className="p-4 text-sm text-neutral-500">Nessun commerciale assegnabile trovato.</div>
                        ) : candidates.map((candidate) => {
                            const active = selected?.id === candidate.id;
                            return (
                                <button
                                    key={candidate.id}
                                    type="button"
                                    className={`w-full px-4 py-3 text-left transition ${active ? "bg-sky-50 dark:bg-sky-950/30" : "hover:bg-neutral-50 dark:hover:bg-neutral-800/60"}`}
                                    onClick={() => setSelected(candidate)}
                                >
                                    <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                        {assigneeLabel(candidate)}
                                    </div>
                                    <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                        {candidate.username ?? "—"}
                                        {candidate.agentCodes?.length ? ` · ${candidate.agentCodes.join(", ")}` : ""}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800 pt-4">
                        <FDButton variant="outline" color="neutral" onClick={() => setDialogOpen(false)} disabled={saving}>
                            Annulla
                        </FDButton>
                        <FDButton
                            variant="solid"
                            color="primary"
                            onClick={() => void handleAssign()}
                            loading={saving}
                            disabled={!selected}
                        >
                            {isActive ? "Conferma riassegnazione" : "Conferma assegnazione"}
                        </FDButton>
                    </div>
                </div>
            </FDDialog>

            <FDConfirmationDialog
                open={revokeOpen}
                onClose={() => setRevokeOpen(false)}
                onConfirm={handleRevoke}
                title="Revoca profilazione esterna"
                description="Il commerciale assegnato perderà immediatamente l'accesso alla scheda esterna. I dati già compilati e lo storico non verranno cancellati."
                confirmText="Revoca incarico"
                tone="danger"
                loading={saving}
            />
        </>
    );
};
