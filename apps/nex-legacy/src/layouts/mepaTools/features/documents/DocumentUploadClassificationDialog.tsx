import React, { useEffect, useMemo, useState } from "react";
import { FiCpu, FiFileText, FiFolder, FiX } from "react-icons/fi";
import type { MepaWorkspaceDocumentCategory, MepaWorkspaceDocumentScope } from "../../types";
import {
    WORKSPACE_DOCUMENT_CATEGORIES,
    defaultWorkspaceUploadSelections,
    type MepaWorkspaceDocumentUploadSelection,
} from "../../utils/workspaceDocuments";
import { formatFileSize } from "../../utils/formatters";

export function DocumentUploadClassificationDialog(props: {
    files: File[];
    open: boolean;
    busy?: boolean;
    workspaceDestination?: string;
    fixedScope?: MepaWorkspaceDocumentScope;
    fixedDestination?: string;
    onCancel: () => void;
    onConfirm: (selections: MepaWorkspaceDocumentUploadSelection[]) => void;
}) {
    const [selections, setSelections] = useState<MepaWorkspaceDocumentUploadSelection[]>([]);

    useEffect(() => {
        if (props.open) setSelections(defaultWorkspaceUploadSelections(props.files).map(selection => (props.fixedScope === "WORKSPACE_REFERENCE" || (!props.fixedScope && props.workspaceDestination)) ? { ...selection, scope: "WORKSPACE_REFERENCE" as const, category: "OTHER" as const } : selection));
    }, [props.files, props.open, props.workspaceDestination, props.fixedScope]);

    const counts = useMemo(() => selections.reduce((acc, item) => {
        if (item.scope === "TENDER_CORPUS") acc.ai += 1;
        else acc.workspace += 1;
        return acc;
    }, { ai: 0, workspace: 0 }), [selections]);

    if (!props.open) return null;

    const patchSelection = (index: number, patch: Partial<MepaWorkspaceDocumentUploadSelection>) => {
        if (props.fixedScope && patch.scope && patch.scope !== props.fixedScope) return;
        setSelections((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
    };

    const setAllScope = (includeInAi: boolean) => {
        if (props.fixedScope) return;
        setSelections((current) => current.map((item) => ({
            ...item,
            scope: includeInAi ? "TENDER_CORPUS" : "WORKSPACE_REFERENCE",
            category: !includeInAi && item.category === "TENDER_OFFICIAL" ? "OTHER" : item.category,
        })));
    };

    return (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center nex-op-portfolio-backdrop p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="mepa-upload-classification-title">
            <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border nex-op-border nex-op-panel-surface nex-op-portfolio-dialog-shadow">
                <div className="flex items-start justify-between gap-4 border-b nex-op-border px-6 py-5">
                    <div>
                        <h2 id="mepa-upload-classification-title" className="text-lg font-black nex-op-text">Aggiungi documenti al workspace</h2>
                        <p className="mt-1 max-w-3xl text-sm leading-6 nex-op-muted">
                            Classifica i file prima del caricamento. I documenti inclusi nell&apos;AI entreranno nel corpus gara e richiederanno la conferma per rielaborare il workspace; quelli esclusi saranno archiviati senza modificare l&apos;analisi corrente.
                        </p>
                        {props.fixedDestination ? <p className="mt-2 text-xs font-semibold nex-op-accent">Destinazione: {props.fixedDestination}. {props.fixedScope === "TENDER_CORPUS" ? "I file alimenteranno l’AI dopo la conferma del corpus." : "I file restano esclusi dall’AI."}</p> : props.workspaceDestination && <p className="mt-2 text-xs font-semibold nex-op-accent">Destinazione dei file esclusi dall’AI: {props.workspaceDestination}. I file inclusi nell’AI restano nei Documenti gara.</p>}
                    </div>
                    <button type="button" onClick={props.onCancel} disabled={props.busy} className="rounded-xl p-2 nex-op-muted transition nex-op-hover nex-op-hover-text disabled:opacity-50" aria-label="Chiudi">
                        <FiX size={20} />
                    </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-b nex-op-border nex-op-panel-subtle px-6 py-3 text-xs">
                    <div className="flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full nex-op-panel-info-bg px-3 py-1.5 font-bold nex-op-info"><FiCpu /> {counts.ai} nell&apos;analisi AI</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full nex-op-panel-subtle px-3 py-1.5 font-bold nex-op-secondary"><FiFolder /> {counts.workspace} solo workspace</span>
                    </div>
                    {!props.fixedScope && <div className="flex gap-2">
                        <button type="button" onClick={() => setAllScope(true)} className="rounded-xl border nex-op-panel-info-border nex-op-panel-surface px-3 py-1.5 font-bold nex-op-info nex-op-document-info-hover">Includi tutti nell&apos;AI</button>
                        <button type="button" onClick={() => setAllScope(false)} className="rounded-xl border nex-op-border nex-op-panel-surface px-3 py-1.5 font-bold nex-op-secondary nex-op-hover">Escludi tutti dall&apos;AI</button>
                    </div>}
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                    <div className="space-y-3">
                        {selections.map((selection, index) => {
                            const includeInAi = selection.scope === "TENDER_CORPUS";
                            return (
                                <div key={`${selection.file.name}-${selection.file.size}-${selection.file.lastModified}-${index}`} className="grid gap-4 rounded-2xl border nex-op-border p-4 lg:grid-cols-[minmax(0,1.4fr)_240px_250px] lg:items-center">
                                    <div className="min-w-0">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <FiFileText className="shrink-0 nex-op-info" />
                                            <p className="truncate font-bold nex-op-text">{selection.file.name}</p>
                                        </div>
                                        <p className="mt-1 text-xs nex-op-muted">{formatFileSize(selection.file.size)}</p>
                                    </div>
                                    <label className="text-xs font-bold nex-op-muted">
                                        Categoria
                                        <select
                                            value={selection.category}
                                            onChange={(event) => patchSelection(index, { category: event.target.value as MepaWorkspaceDocumentCategory })}
                                            className="mt-1.5 w-full rounded-xl border nex-op-border nex-op-panel-surface px-3 py-2 text-sm font-semibold nex-op-secondary outline-none nex-op-profile-field-focus"
                                        >
                                            {WORKSPACE_DOCUMENT_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
                                        </select>
                                    </label>
                                    <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${includeInAi ? "nex-op-panel-info-border nex-op-panel-info-bg nex-op-info" : "nex-op-border nex-op-panel-subtle nex-op-secondary"}`}>
                                        <span>
                                            <span className="block text-sm font-black">Includi nell&apos;analisi AI</span>
                                            <span className="mt-0.5 block text-[11px] font-medium opacity-75">{includeInAi ? "Conferma e rielabora dopo l'upload" : "Solo archivio workspace"}</span>
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={includeInAi}
                                            disabled={Boolean(props.fixedScope) || props.busy}
                                            onChange={(event) => patchSelection(index, {
                                                scope: event.target.checked ? "TENDER_CORPUS" : "WORKSPACE_REFERENCE",
                                                category: !event.target.checked && selection.category === "TENDER_OFFICIAL" ? "OTHER" : selection.category,
                                            })}
                                            className="h-5 w-5 nex-op-interview-checkbox"
                                        />
                                    </label>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t nex-op-border px-6 py-4">
                    <p className="text-xs nex-op-muted">La scelta è registrata per ogni documento e resta visibile nella tab Documenti.</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={props.onCancel} disabled={props.busy} className="rounded-xl border nex-op-border px-4 py-2 text-sm font-bold nex-op-secondary nex-op-hover disabled:opacity-50">Annulla</button>
                        <button type="button" onClick={() => props.onConfirm(selections)} disabled={props.busy || !selections.length || (Boolean(props.fixedScope) && selections.some(item => item.scope !== props.fixedScope))} className="rounded-xl nex-op-portfolio-action px-4 py-2 text-sm font-bold nex-op-portfolio-action-text shadow-lg nex-op-status-action-shadow nex-op-portfolio-action-hover disabled:opacity-50">
                            {props.busy ? "Caricamento..." : `Carica ${selections.length} document${selections.length === 1 ? "o" : "i"}`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
