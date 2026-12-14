import React from "react";
import { FiCalendar, FiChevronDown, FiChevronUp, FiPlus, FiRefreshCw } from "react-icons/fi";
import { TbEdit } from "react-icons/tb";

import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSelect, type FDSelectOption } from "@nex/fd-ui";
import { FDTextArea } from "@nex/fd-ui";
import { enqueueSnackbar } from "components/MessageBox";

import { SectionBlock } from "../components/sectionUi";
import {
    createExternalVisit,
    extractProfileApiMessage,
    getExternalVisits,
    updateExternalVisit,
} from "./api";
import { CUSTOMER_PROFILE_FIELD_HELP } from "./fieldHelp";
import type {
    CustomerProfileExternalOptions,
    CustomerProfileExternalVisit,
    CustomerProfileExternalVisitContent,
} from "./types";
import {
    formatProfileDateTime,
    fromDateTimeLocalValue,
    newRequestId,
    toDateTimeLocalValue,
} from "./utils";

function optionList(values: string[] | undefined): FDSelectOption<string>[] {
    return (values ?? []).map((value) => ({ value, label: value }));
}

function emptyVisit(): CustomerProfileExternalVisitContent {
    return {
        visitedAt: new Date().toISOString(),
        classification: null,
        outcome: null,
        contactName: null,
        contactRole: null,
        nextAction: null,
        nextActionAt: null,
        note: null,
    };
}

function visitContent(visit: CustomerProfileExternalVisit): CustomerProfileExternalVisitContent {
    return {
        visitedAt: visit.visitedAt,
        classification: visit.classification,
        outcome: visit.outcome,
        contactName: visit.contactName,
        contactRole: visit.contactRole,
        nextAction: visit.nextAction,
        nextActionAt: visit.nextActionAt,
        note: visit.note,
    };
}

function nullable(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const normalized = value.trim().replace(/\s+/g, " ");
    return normalized || null;
}

function isSchedulableNextAction(
    value: string | null,
    options: string[] | undefined
): boolean {
    return Boolean(value && value.toLocaleLowerCase("it") !== "nessuna azione" && options?.includes(value));
}

const VisitForm: React.FC<{
    initial: CustomerProfileExternalVisitContent;
    optionsData: CustomerProfileExternalOptions | null;
    saving: boolean;
    submitLabel: string;
    onCancel: () => void;
    onSubmit: (value: CustomerProfileExternalVisitContent) => Promise<void>;
}> = ({ initial, optionsData, saving, submitLabel, onCancel, onSubmit }) => {
    const [draft, setDraft] = React.useState<CustomerProfileExternalVisitContent>(initial);

    // The form is keyed by operation/visit; parent refreshes must not erase the draft.

    const missingRequiredFields = [
        !draft.visitedAt && "Data visita",
        !draft.classification && "Classificazione visita",
        !draft.outcome && "Esito visita",
    ].filter(Boolean);
    const valid = missingRequiredFields.length === 0;
    const nextActions = optionsData?.values?.nextActions;
    const showNextActionAt = isSchedulableNextAction(draft.nextAction, nextActions);
    // Do not discard an existing date just because the Registry options are unavailable.
    const nextActionAtForSubmit = nextActions?.length || !draft.nextAction || draft.nextAction.toLocaleLowerCase("it") === "nessuna azione"
        ? (showNextActionAt ? draft.nextActionAt : null)
        : draft.nextActionAt;

    const handleNextActionChange = (value: unknown) => {
        const nextAction = nullable(value);
        setDraft((prev) => ({
            ...prev,
            nextAction,
            nextActionAt: isSchedulableNextAction(nextAction, nextActions) ? prev.nextActionAt : null,
        }));
    };

    return (
        <div className="rounded-2xl border nex-op-panel-info-border nex-op-panel-info-bg p-4">
            <p className="mb-3 text-xs nex-op-secondary">
                <span className="font-semibold nex-op-danger">*</span> Campi obbligatori. Tutti gli altri campi sono facoltativi.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <FDInput
                    type="datetime-local"
                    label={<>Data visita <span className="font-semibold nex-op-danger">*</span></>}
                    required
                    helperText={CUSTOMER_PROFILE_FIELD_HELP.externalVisitedAt}
                    size="sm"
                    radius="md"
                    fullWidth
                    disabled={saving}
                    value={toDateTimeLocalValue(draft.visitedAt)}
                    onChange={(event) => setDraft((prev) => ({ ...prev, visitedAt: fromDateTimeLocalValue(event.target.value) }))}
                />
                <FDSelect
                    label={<>Classificazione visita <span className="font-semibold nex-op-danger">*</span></>}
                    helperText={CUSTOMER_PROFILE_FIELD_HELP.externalClassification}
                    size="sm"
                    radius="md"
                    fullWidth
                    searchable
                    clearable
                    disabled={saving || !optionsData?.values?.classifications?.length}
                    options={optionList(optionsData?.values?.classifications)}
                    value={draft.classification}
                    onChange={(value) => setDraft((prev) => ({ ...prev, classification: nullable(value) }))}
                />
                <div className="md:col-span-2">
                    <FDSelect
                        label={<>Esito visita <span className="font-semibold nex-op-danger">*</span></>}
                        helperText={CUSTOMER_PROFILE_FIELD_HELP.externalOutcome}
                        size="sm"
                        radius="md"
                        fullWidth
                        searchable
                        clearable
                        disabled={saving || !optionsData?.values?.outcomes?.length}
                        options={optionList(optionsData?.values?.outcomes)}
                        value={draft.outcome}
                        onChange={(value) => setDraft((prev) => ({ ...prev, outcome: nullable(value) }))}
                    />
                </div>
                <FDInput
                    label="Referente incontrato (facoltativo)"
                    helperText={CUSTOMER_PROFILE_FIELD_HELP.externalContactName}
                    size="sm"
                    radius="md"
                    fullWidth
                    disabled={saving}
                    value={draft.contactName ?? ""}
                    onChange={(event) => setDraft((prev) => ({ ...prev, contactName: nullable(event.target.value) }))}
                />
                <FDInput
                    label="Ruolo referente (facoltativo)"
                    helperText={CUSTOMER_PROFILE_FIELD_HELP.externalContactRole}
                    size="sm"
                    radius="md"
                    fullWidth
                    disabled={saving}
                    value={draft.contactRole ?? ""}
                    onChange={(event) => setDraft((prev) => ({ ...prev, contactRole: nullable(event.target.value) }))}
                />
                <div className={showNextActionAt ? "min-w-0" : "min-w-0 md:col-span-2"}>
                    <FDSelect
                        label="Prossima azione (facoltativo)"
                        helperText={CUSTOMER_PROFILE_FIELD_HELP.externalNextAction}
                        size="sm"
                        radius="md"
                        fullWidth
                        searchable
                        clearable
                        disabled={saving || !nextActions?.length}
                        options={optionList(nextActions)}
                        value={draft.nextAction}
                        onChange={handleNextActionChange}
                    />
                </div>
                {showNextActionAt && (
                    <FDInput
                        type="datetime-local"
                        label="Data prossima azione (facoltativo)"
                        helperText={CUSTOMER_PROFILE_FIELD_HELP.externalNextActionAt}
                        size="sm"
                        radius="md"
                        fullWidth
                        disabled={saving}
                        value={toDateTimeLocalValue(draft.nextActionAt)}
                        onChange={(event) => setDraft((prev) => ({ ...prev, nextActionAt: fromDateTimeLocalValue(event.target.value) }))}
                    />
                )}
                <div className="md:col-span-2">
                    <FDTextArea
                        label="Nota visita (facoltativo)"
                        helperText={CUSTOMER_PROFILE_FIELD_HELP.externalVisitNote}
                        size="sm"
                        radius="md"
                        rows={4}
                        fullWidth
                        disabled={saving}
                        maxLength={3000}
                        showCount
                        value={draft.note ?? ""}
                        onChange={(event) => setDraft((prev) => ({ ...prev, note: nullable(event.target.value) }))}
                    />
                </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="status" className="text-xs nex-op-secondary">
                    {!valid && (
                        <span>Campi obbligatori mancanti: <span className="font-semibold">{missingRequiredFields.join(", ")}</span>.</span>
                    )}
                </div>
                <div className="flex shrink-0 justify-end gap-2">
                    <FDButton variant="outline" color="neutral" disabled={saving} onClick={onCancel}>Annulla</FDButton>
                    <FDButton color="primary" loading={saving} disabled={!valid || saving} onClick={() => void onSubmit({ ...draft, nextActionAt: nextActionAtForSubmit })}>{submitLabel}</FDButton>
                </div>
            </div>
        </div>
    );
};

const VisitCard: React.FC<{
    visit: CustomerProfileExternalVisit;
    canEdit: boolean;
    expanded: boolean;
    onToggle: () => void;
    onEdit: () => void;
}> = ({ visit, canEdit, expanded, onToggle, onEdit }) => (
    <div className="rounded-2xl border nex-op-border nex-op-panel-surface">
        <button type="button" className="flex w-full items-start justify-between gap-4 p-4 text-left" onClick={onToggle}>
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <FiCalendar className="nex-op-info" />
                    <span className="text-xs font-semibold nex-op-text">{formatProfileDateTime(visit.visitedAt) ?? "Data non disponibile"}</span>
                    {visit.classification && <span className="rounded-full nex-op-panel-info-bg px-2 py-1 text-[10px] font-semibold nex-op-info">{visit.classification}</span>}
                    {visit.outcome && <span className="rounded-full nex-op-panel-subtle px-2 py-1 text-[10px] font-medium nex-op-secondary">{visit.outcome}</span>}
                </div>
                <p className="mt-1 text-[11px] nex-op-muted">
                    {visit.contactName ? `${visit.contactName}${visit.contactRole ? ` · ${visit.contactRole}` : ""}` : "Referente non indicato"}
                </p>
            </div>
            {expanded ? <FiChevronUp /> : <FiChevronDown />}
        </button>
        {expanded && (
            <div className="border-t nex-op-border px-4 py-3 text-[11px]">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div><span className="font-semibold">Prossima azione</span><div className="mt-1 nex-op-secondary">{visit.nextAction ?? "Non valorizzato"}</div></div>
                    <div><span className="font-semibold">Data prossima azione</span><div className="mt-1 nex-op-secondary">{formatProfileDateTime(visit.nextActionAt) ?? "Non valorizzato"}</div></div>
                    <div className="md:col-span-2"><span className="font-semibold">Nota visita</span><div className="mt-1 whitespace-pre-wrap nex-op-secondary">{visit.note ?? "Non valorizzato"}</div></div>
                </div>
                {canEdit && (
                    <div className="mt-3 flex justify-end">
                        <FDButton size="small" variant="outline" color="primary" icon={<TbEdit />} onClick={onEdit}>Modifica visita</FDButton>
                    </div>
                )}
            </div>
        )}
    </div>
);

export const ExternalVisitsPanel: React.FC<{
    customerCode: string;
    canEdit: boolean;
    canEditLegacy: boolean;
    optionsData: CustomerProfileExternalOptions | null;
    onProfileChanged?: () => Promise<unknown> | unknown;
}> = ({ customerCode, canEdit, canEditLegacy, optionsData, onProfileChanged }) => {
    const [items, setItems] = React.useState<CustomerProfileExternalVisit[]>([]);
    const [cursor, setCursor] = React.useState<string | null>(null);
    const [hasMore, setHasMore] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [loadingMore, setLoadingMore] = React.useState(false);
    const [formMode, setFormMode] = React.useState<"CREATE" | "EDIT" | null>(null);
    const [editingVisit, setEditingVisit] = React.useState<CustomerProfileExternalVisit | null>(null);
    const [saving, setSaving] = React.useState(false);
    const [expandedId, setExpandedId] = React.useState<string | null>(null);

    const listRequest = React.useRef<AbortController | null>(null);
    const load = React.useCallback(async (append = false, nextCursor?: string | null) => {
        listRequest.current?.abort();
        const controller = new AbortController();
        listRequest.current = controller;
        append ? setLoadingMore(true) : setLoading(true);
        try {
            const response = await getExternalVisits({ customerCode, cursor: nextCursor ?? null, limit: 20, abortController: controller });
            if (controller.signal.aborted || listRequest.current !== controller) return;
            setItems((prev) => append ? [...prev, ...response.items.filter(item => !prev.some(existing => existing.id === item.id))] : response.items);
            setCursor(response.page.nextCursor);
            setHasMore(response.page.hasMore);
        } catch (error: any) {
            if (controller.signal.aborted || listRequest.current !== controller) return;
            enqueueSnackbar(extractProfileApiMessage(error, "Errore durante il caricamento delle visite"), { title: "Ops..", type: "error" });
        } finally {
            if (listRequest.current === controller) {
                setLoading(false);
                setLoadingMore(false);
                listRequest.current = null;
            }
        }
    }, [customerCode]);

    React.useEffect(() => {
        setItems([]);
        setCursor(null);
        setHasMore(false);
        setFormMode(null);
        setEditingVisit(null);
        void load(false, null);
        return () => {
            listRequest.current?.abort();
            listRequest.current = null;
        };
    }, [customerCode, load]);

    const handleCreate = React.useCallback(async (draft: CustomerProfileExternalVisitContent) => {
        if (!canEdit) return;
        setSaving(true);
        try {
            const saved = await createExternalVisit({ customerCode, requestId: newRequestId("customer-profile-external-visit"), visit: draft });
            setItems((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
            setExpandedId(saved.id);
            setFormMode(null);
            await onProfileChanged?.();
            enqueueSnackbar("Visita commerciale registrata", { title: "Ok", type: "success" });
        } catch (error: any) {
            enqueueSnackbar(extractProfileApiMessage(error, "Errore durante il salvataggio della visita"), { title: "Ops..", type: "error" });
        } finally {
            setSaving(false);
        }
    }, [customerCode, canEdit, onProfileChanged]);

    const handleUpdate = React.useCallback(async (draft: CustomerProfileExternalVisitContent) => {
        if (!editingVisit || !canEdit || !(editingVisit.canEdit ?? canEditLegacy)) return;
        setSaving(true);
        try {
            const saved = await updateExternalVisit({ customerCode, visitId: editingVisit.id, expectedVersion: editingVisit.version, requestId: newRequestId("customer-profile-external-visit"), visit: draft });
            setItems((prev) => prev.map((item) => item.id === saved.id ? saved : item).sort((a, b) => new Date(b.visitedAt ?? 0).getTime() - new Date(a.visitedAt ?? 0).getTime()));
            setEditingVisit(null);
            setFormMode(null);
            setExpandedId(saved.id);
            await onProfileChanged?.();
            enqueueSnackbar("Visita commerciale aggiornata", { title: "Ok", type: "success" });
        } catch (error: any) {
            enqueueSnackbar(extractProfileApiMessage(error, "Errore durante l'aggiornamento della visita"), { title: "Ops..", type: "error" });
        } finally {
            setSaving(false);
        }
    }, [customerCode, editingVisit, canEdit, canEditLegacy, onProfileChanged]);

    return (
        <SectionBlock
            title="Visite commerciali"
        >
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] leading-5 nex-op-muted">
                        Ogni incontro viene registrato come evento indipendente, con esito, classificazione, referente e follow-up propri.
                    </p>
                    <div className="flex gap-2">
                        <FDButton size="small" variant="outline" color="neutral" icon={<FiRefreshCw />} loading={loading} onClick={() => void load(false, null)}>Aggiorna</FDButton>
                        {canEdit && (
                            <FDButton size="small" color="primary" icon={<FiPlus />} onClick={() => { setEditingVisit(null); setFormMode("CREATE"); }}>Nuova visita</FDButton>
                        )}
                    </div>
                </div>

                {formMode === "CREATE" && canEdit && (
                    <VisitForm key={`create:${customerCode}`} initial={emptyVisit()} optionsData={optionsData} saving={saving} submitLabel="Registra visita" onCancel={() => setFormMode(null)} onSubmit={handleCreate} />
                )}
                {formMode === "EDIT" && canEdit && editingVisit && (editingVisit.canEdit ?? canEditLegacy) && (
                    <VisitForm key={`edit:${editingVisit.id}:${editingVisit.version}`} initial={visitContent(editingVisit)} optionsData={optionsData} saving={saving} submitLabel="Salva visita" onCancel={() => { setEditingVisit(null); setFormMode(null); }} onSubmit={handleUpdate} />
                )}

                {loading && !items.length ? (
                    <div className="rounded-xl border border-dashed nex-op-border px-4 py-8 text-center text-xs nex-op-muted">Caricamento visite...</div>
                ) : !items.length ? (
                    <div className="rounded-xl border border-dashed nex-op-border px-4 py-8 text-center">
                        <p className="text-xs font-semibold nex-op-secondary">Nessuna visita registrata</p>
                        <p className="mt-1 text-[11px] nex-op-muted">La profilazione esterna inizierà quando verrà registrata la prima visita commerciale.</p>
                    </div>
                ) : (
                    items.map((visit) => (
                        <VisitCard
                            key={visit.id}
                            visit={visit}
                            canEdit={canEdit && (visit.canEdit ?? canEditLegacy)}
                            expanded={expandedId === visit.id}
                            onToggle={() => setExpandedId((prev) => prev === visit.id ? null : visit.id)}
                            onEdit={() => { setEditingVisit(visit); setFormMode("EDIT"); setExpandedId(visit.id); }}
                        />
                    ))
                )}

                {hasMore && (
                    <div className="flex justify-center pt-1">
                        <FDButton variant="outline" color="neutral" loading={loadingMore} onClick={() => void load(true, cursor)}>Carica altre visite</FDButton>
                    </div>
                )}
            </div>
        </SectionBlock>
    );
};
