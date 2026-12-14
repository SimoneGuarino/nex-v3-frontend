import React from "react";
import {
    FiAlertTriangle,
    FiCheckCircle,
    FiRefreshCw,
    FiSearch,
    FiUsers,
} from "react-icons/fi";

import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";
import {
    extractProfileApiMessage,
    getExternalAssignmentsBatchContext,
    putExternalAssignmentsBatch,
    searchExternalAssignmentCandidates,
} from "components/UI/panels/customersPanel/customerProfile/api";
import {
    buildExternalAssignmentBatchItemsFromContext,
    buildExternalAssignmentRetryItems,
    chunkExternalAssignmentItems,
    customerCodeFromRow,
    customerNameFromRow,
    mergeExternalAssignmentResults,
    summarizeExternalAssignmentPlan,
    uniqueExternalAssignmentCustomerCodes,
} from "components/UI/panels/customersPanel/customerProfile/externalAssignmentBulk";
import type {
    CustomerProfileBatchAssignmentItemResult,
    CustomerProfileBatchAssignmentStatus,
    CustomerProfileExternalAssignmentContextItem,
    CustomerProfileExternalCandidate,
} from "components/UI/panels/customersPanel/customerProfile/types";
import { newRequestId } from "components/UI/panels/customersPanel/customerProfile/utils";

function candidateLabel(candidate: CustomerProfileExternalCandidate): string {
    const fullName = [candidate.nome, candidate.cognome].filter(Boolean).join(" ").trim();
    return fullName || candidate.username || candidate.id;
}

function resultTone(status: CustomerProfileBatchAssignmentItemResult["status"]): string {
    if (status === "SUCCESS") return "nex-op-panel-success-text";
    if (status === "UNCHANGED") return "nex-op-info";
    if (status === "CONFLICT") return "nex-op-warning";
    return "nex-op-danger";
}

function resultLabel(status: CustomerProfileBatchAssignmentStatus): string {
    switch (status) {
        case "SUCCESS": return "Assegnato";
        case "UNCHANGED": return "Già assegnato";
        case "FORBIDDEN": return "Non autorizzato";
        case "CONFLICT": return "Conflitto";
        case "INVALID": return "Non valido";
        default: return "Errore";
    }
}

function countResults(results: CustomerProfileBatchAssignmentItemResult[]) {
    return results.reduce<Record<CustomerProfileBatchAssignmentStatus, number>>((acc, item) => {
        acc[item.status] += 1;
        return acc;
    }, { SUCCESS: 0, UNCHANGED: 0, FORBIDDEN: 0, CONFLICT: 0, INVALID: 0, ERROR: 0 });
}

export const ExternalProfileBulkAssignmentDialog: React.FC<{
    open: boolean;
    rows: Record<string, any>[];
    onClose: () => void;
    onCompleted?: () => void | Promise<void>;
}> = ({ open, rows, onClose, onCompleted }) => {
    const customerCodes = React.useMemo(
        () => uniqueExternalAssignmentCustomerCodes(rows),
        [rows]
    );
    const customerCodesKey = React.useMemo(() => customerCodes.join("|"), [customerCodes]);

    const [search, setSearch] = React.useState("");
    const [candidates, setCandidates] = React.useState<CustomerProfileExternalCandidate[]>([]);
    const [selected, setSelected] = React.useState<CustomerProfileExternalCandidate | null>(null);
    const [loadingCandidates, setLoadingCandidates] = React.useState(false);
    const [candidateError, setCandidateError] = React.useState<string | null>(null);
    const [contexts, setContexts] = React.useState<CustomerProfileExternalAssignmentContextItem[]>([]);
    const [loadingContexts, setLoadingContexts] = React.useState(false);
    const [contextError, setContextError] = React.useState<string | null>(null);
    const [saving, setSaving] = React.useState(false);
    const [results, setResults] = React.useState<CustomerProfileBatchAssignmentItemResult[]>([]);
    const [progress, setProgress] = React.useState<{ completed: number; total: number } | null>(null);
    const [operationCompleted, setOperationCompleted] = React.useState(false);

    React.useEffect(() => {
        if (open) return;
        setSearch("");
        setSelected(null);
        setCandidates([]);
        setCandidateError(null);
        setContexts([]);
        setContextError(null);
        setResults([]);
        setProgress(null);
        setOperationCompleted(false);
    }, [open]);

    const loadContexts = React.useCallback(async (abortController?: AbortController) => {
        if (!customerCodes.length) {
            setContexts([]);
            setContextError(null);
            return;
        }

        setLoadingContexts(true);
        setContextError(null);
        try {
            const next: CustomerProfileExternalAssignmentContextItem[] = [];
            for (const codesChunk of chunkExternalAssignmentItems(customerCodes)) {
                const response = await getExternalAssignmentsBatchContext(codesChunk, abortController);
                next.push(...(response.items ?? []));
            }
            setContexts(next);
        } catch (error: any) {
            if (error?.name === "AbortError") return;
            const message = extractProfileApiMessage(
                error,
                "Impossibile verificare gli incarichi correnti dei clienti selezionati"
            );
            setContextError(message);
            setContexts([]);
        } finally {
            setLoadingContexts(false);
        }
    }, [customerCodesKey]); // eslint-disable-line react-hooks/exhaustive-deps

    React.useEffect(() => {
        if (!open || !customerCodes.length) return;
        const abortController = new AbortController();
        void loadContexts(abortController);
        return () => abortController.abort();
    }, [customerCodesKey, loadContexts, open]);

    React.useEffect(() => {
        if (!open) return;

        const normalizedSearch = search.trim();

        // Typeahead intenzionale: due caratteri + debounce evitano richieste inutili
        // mentre il backend ricerca direttamente tra i commerciali attivi per
        // username, nome, cognome e codice agente.
        if (normalizedSearch.length < 2) {
            setLoadingCandidates(false);
            setCandidates([]);
            setCandidateError(null);
            return;
        }

        const abortController = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoadingCandidates(true);
            setCandidateError(null);
            try {
                const response = await searchExternalAssignmentCandidates({
                    query: normalizedSearch,
                    limit: 25,
                    abortController,
                });
                setCandidates(response.items ?? []);
            } catch (error: any) {
                if (error?.name === "AbortError") return;
                setCandidates([]);
                setCandidateError(extractProfileApiMessage(
                    error,
                    "Impossibile caricare i commerciali assegnabili"
                ));
            } finally {
                setLoadingCandidates(false);
            }
        }, 400);

        return () => {
            window.clearTimeout(timer);
            abortController.abort();
        };
    }, [open, search]);

    const allItems = React.useMemo(
        () => buildExternalAssignmentBatchItemsFromContext(contexts),
        [contexts]
    );
    const retryItems = React.useMemo(
        () => buildExternalAssignmentRetryItems(contexts, results),
        [contexts, results]
    );
    const plan = React.useMemo(
        () => summarizeExternalAssignmentPlan(contexts, selected?.id),
        [contexts, selected?.id]
    );

    const execute = React.useCallback(async (
        items: Array<{ customerCode: string; expectedVersion: number }>,
        mergeWithExisting = false
    ) => {
        if (!selected || !items.length) return;

        setSaving(true);
        setOperationCompleted(false);
        const unavailableResults: CustomerProfileBatchAssignmentItemResult[] = mergeWithExisting
            ? []
            : contexts
                .filter((item) => !item.available)
                .map((item) => ({
                    customerCode: item.customerCode,
                    status: "INVALID" as const,
                    error: {
                        code: "CUSTOMER_PROFILE_CUSTOMER_NOT_AVAILABLE",
                        message: "Cliente non disponibile nel dominio Profilazione NEX",
                    },
                }));

        let aggregate = mergeWithExisting
            ? [...results]
            : unavailableResults;
        setResults(aggregate);
        setProgress({ completed: 0, total: items.length });

        try {
            const chunks = chunkExternalAssignmentItems(items);
            let completed = 0;

            for (let index = 0; index < chunks.length; index += 1) {
                const chunk = chunks[index];
                try {
                    const response = await putExternalAssignmentsBatch({
                        requestId: newRequestId(`customer-profile-external-bulk-${index + 1}`),
                        assigneeUserIds: [selected.id],
                        items: chunk,
                    });
                    aggregate = mergeExternalAssignmentResults(aggregate, response.items ?? []);
                } catch (error) {
                    const message = extractProfileApiMessage(
                        error,
                        "Errore di comunicazione durante l'assegnazione del blocco"
                    );
                    aggregate = mergeExternalAssignmentResults(
                        aggregate,
                        chunk.map((item) => ({
                            customerCode: item.customerCode,
                            status: "ERROR" as const,
                            error: {
                                code: "CUSTOMER_PROFILE_BATCH_TRANSPORT_ERROR",
                                message,
                            },
                        }))
                    );
                }

                completed += chunk.length;
                setResults([...aggregate]);
                setProgress({ completed, total: items.length });
            }

            const counts = countResults(aggregate);
            const failures = counts.FORBIDDEN + counts.CONFLICT + counts.INVALID + counts.ERROR;
            enqueueSnackbar(
                `${counts.SUCCESS} assegnati, ${counts.UNCHANGED} invariati${failures ? `, ${failures} da verificare` : ""}`,
                {
                    title: failures ? "Assegnazione completata con esiti" : "Assegnazione completata",
                    type: failures ? "warning" : "success",
                }
            );
            if (counts.SUCCESS > 0) await onCompleted?.();
        } finally {
            setSaving(false);
            setOperationCompleted(true);
        }
    }, [contexts, onCompleted, results, selected]);

    const previewRows = React.useMemo(() => rows.slice(0, 8), [rows]);
    const hasContexts = !loadingContexts && !contextError && contexts.length > 0;
    const canConfirm = Boolean(
        selected
        && hasContexts
        && allItems.length > 0
        && !operationCompleted
        && !saving
    );

    return (
        <FDDialog
            open={open}
            onClose={() => !saving && onClose()}
            title="Assegna profilazione esterna"
            size="2xl"
            hideActions
            disableBackdropClose={saving}
            titleIcon={<FiUsers />}
        >
            <div className="space-y-5">
                <div className="rounded-xl border nex-op-border nex-op-panel-subtle px-4 py-3">
                    <div className="text-sm font-semibold nex-op-text">
                        {customerCodes.length} clienti selezionati
                    </div>
                    <p className="mt-1 text-[11px] nex-op-muted">
                        L'operazione viene suddivisa automaticamente in blocchi tecnici da massimo 50 clienti. Ogni cliente mantiene autorizzazione, versionamento e transazione indipendenti.
                    </p>
                    {previewRows.length > 0 && (
                        <div className="mt-3 grid gap-1 text-[11px] nex-op-secondary sm:grid-cols-2">
                            {previewRows.map((row) => {
                                const code = customerCodeFromRow(row);
                                const name = customerNameFromRow(row);
                                return (
                                    <div key={code} className="truncate">
                                        <span className="font-semibold">{code}</span>{name ? ` · ${name}` : ""}
                                    </div>
                                );
                            })}
                            {customerCodes.length > previewRows.length && (
                                <div className="font-medium nex-op-muted">
                                    + {customerCodes.length - previewRows.length} altri clienti
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {loadingContexts ? (
                    <div className="rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-4 py-3 text-sm nex-op-info">
                        Verifica incarichi correnti in corso...
                    </div>
                ) : contextError ? (
                    <div className="rounded-xl border nex-op-panel-danger-border nex-op-panel-danger-bg px-4 py-3">
                        <div className="flex items-start gap-2 text-sm nex-op-danger">
                            <FiAlertTriangle className="mt-0.5 shrink-0" />
                            <span>{contextError}</span>
                        </div>
                        <div className="mt-3">
                            <FDButton
                                size="small"
                                variant="outline"
                                color="neutral"
                                icon={<FiRefreshCw />}
                                onClick={() => void loadContexts()}
                            >
                                Riprova verifica
                            </FDButton>
                        </div>
                    </div>
                ) : null}

                <div>
                    <FDInput
                        label="Cerca commerciale esterno"
                        size="sm"
                        radius="md"
                        fullWidth
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Nome, cognome, username o codice agente"
                        disabled={operationCompleted}
                    />
                    <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border nex-op-border divide-y nex-op-profile-divider">
                        {candidateError ? (
                            <div className="p-4">
                                <div className="flex items-start gap-2 text-sm nex-op-danger">
                                    <FiAlertTriangle className="mt-0.5 shrink-0" />
                                    <span>{candidateError}</span>
                                </div>
                            </div>
                        ) : search.trim().length < 2 ? (
                            <div className="p-4 text-sm nex-op-muted">
                                Digita almeno 2 caratteri per cercare un commerciale.
                            </div>
                        ) : loadingCandidates ? (
                            <div className="p-4 text-sm nex-op-muted"><FiSearch className="inline mr-2" />Ricerca in corso...</div>
                        ) : candidates.length === 0 ? (
                            <div className="p-4 text-sm nex-op-muted">Nessun commerciale assegnabile trovato.</div>
                        ) : candidates.map((candidate) => {
                            const active = selected?.id === candidate.id;
                            return (
                                <button
                                    key={candidate.id}
                                    type="button"
                                    disabled={operationCompleted}
                                    onClick={() => setSelected(candidate)}
                                    className={`w-full px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${active ? "nex-op-shared-accent-bg" : "nex-op-hover"}`}
                                >
                                    <div className="text-sm font-semibold nex-op-text">
                                        {candidateLabel(candidate)}
                                    </div>
                                    <div className="mt-1 text-[11px] nex-op-muted">
                                        {candidate.username ?? "—"}{candidate.agentCodes?.length ? ` · ${candidate.agentCodes.join(", ")}` : ""}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {selected && hasContexts && (
                    <div className="space-y-3 rounded-xl border nex-op-border px-4 py-3">
                        <div className="text-xs font-semibold nex-op-text">
                            Anteprima assegnazione a {candidateLabel(selected)}
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <div className="rounded-lg nex-op-panel-success-bg px-3 py-2">
                                <div className="text-lg font-bold nex-op-panel-success-text">{plan.withoutActiveAssignment}</div>
                                <div className="text-[10px] nex-op-panel-success-text">senza incarico attivo</div>
                            </div>
                            <div className="rounded-lg nex-op-panel-warning-bg px-3 py-2">
                                <div className="text-lg font-bold nex-op-warning">{plan.reassignments}</div>
                                <div className="text-[10px] nex-op-warning">riassegnazioni</div>
                            </div>
                            <div className="rounded-lg nex-op-panel-info-bg px-3 py-2">
                                <div className="text-lg font-bold nex-op-info">{plan.unchanged}</div>
                                <div className="text-[10px] nex-op-info">già assegnati</div>
                            </div>
                            <div className="rounded-lg nex-op-panel-subtle px-3 py-2">
                                <div className="text-lg font-bold nex-op-text">{plan.unavailable}</div>
                                <div className="text-[10px] nex-op-secondary">non disponibili</div>
                            </div>
                        </div>
                        {plan.reassignments > 0 && (
                            <div className="flex items-start gap-2 rounded-lg nex-op-panel-warning-bg px-3 py-2 text-[11px] nex-op-warning">
                                <FiAlertTriangle className="mt-0.5 shrink-0" />
                                <span>
                                    {plan.reassignments} incarichi attivi verranno sostituiti. Lo storico delle assegnazioni e delle profilazioni rimane preservato.
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {progress && saving && (
                    <div className="rounded-xl border nex-op-panel-info-border nex-op-panel-info-bg px-4 py-3">
                        <div className="flex items-center justify-between text-xs font-semibold nex-op-info">
                            <span>Assegnazione in corso</span>
                            <span>{progress.completed} / {progress.total}</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full nex-op-progress-track">
                            <div
                                className="h-full rounded-full nex-op-progress-active transition-all"
                                style={{ width: `${progress.total ? Math.round((progress.completed / progress.total) * 100) : 0}%` }}
                            />
                        </div>
                    </div>
                )}

                {results.length > 0 && (
                    <div className="rounded-xl border nex-op-border overflow-hidden">
                        <div className="px-4 py-2.5 nex-op-panel-subtle text-xs font-semibold nex-op-text">
                            Esiti per cliente
                        </div>
                        <div className="max-h-64 overflow-y-auto divide-y nex-op-profile-divider">
                            {results.map((result) => (
                                <div key={result.customerCode} className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs">
                                    <span className="font-medium nex-op-text">{result.customerCode}</span>
                                    <div className="text-right">
                                        <span className={`font-semibold ${resultTone(result.status)}`}>{resultLabel(result.status)}</span>
                                        {result.error?.message && (
                                            <div className="mt-0.5 max-w-sm text-[10px] nex-op-muted">{result.error.message}</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t nex-op-border pt-4">
                    <FDButton variant="outline" color="neutral" onClick={onClose} disabled={saving}>
                        {operationCompleted ? "Chiudi" : "Annulla"}
                    </FDButton>
                    {retryItems.length > 0 && operationCompleted && (
                        <FDButton
                            variant="outline"
                            color="warning"
                            icon={<FiRefreshCw />}
                            loading={saving}
                            disabled={!selected}
                            onClick={() => void execute(retryItems, true)}
                        >
                            Riprova conflitti/errori ({retryItems.length})
                        </FDButton>
                    )}
                    {!operationCompleted && (
                        <FDButton
                            variant="solid"
                            color="primary"
                            icon={<FiCheckCircle />}
                            loading={saving}
                            disabled={!canConfirm}
                            onClick={() => void execute(allItems)}
                        >
                            Conferma assegnazione
                        </FDButton>
                    )}
                </div>
            </div>
        </FDDialog>
    );
};
