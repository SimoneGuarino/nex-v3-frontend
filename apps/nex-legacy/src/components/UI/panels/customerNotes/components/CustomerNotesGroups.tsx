/**
 * descrizione: Render della lista note raggruppata per cliente.
 * compito:     mostrare metadati nota e azioni contestuali (discussione/eliminazione).
 */
import React from "react";
import { MdDelete } from "react-icons/md";
import { IoChatbubbleEllipsesOutline } from "react-icons/io5";
import type { ImpaginationState, NotesGroup } from "../types";
import {
    extractHistoryRows,
    extractNoteId,
    extractNoteOwnerLabel,
    extractNoteText,
    extractNoteTypeCode,
    extractNoteTypeLabel,
    formatNoteTypeDisplay,
    formatDateTime,
    isAdministrativeNote,
    truncateText,

} from "../utils";
import { FDSkeletonLayout, FDSkeletonPresets, FDSkeletonSwitch, FDButton, FDIconButton } from "@nex/fd-ui";

type CustomerNotesGroupsProps = {
    loadingInitial: boolean;
    groupedNotes: NotesGroup[];
    customerCode: String;
    rowsCount: number;
    pagination: ImpaginationState;
    loadingMore: boolean;
    canDeleteNoteRow: (row: any) => boolean;
    canEditNote: (row: any) => boolean;
    canCreateNote: boolean;
    onOpenCreateDialog: (customerCode?: string) => void;
    onOpenDiscussion: (row: any) => void;
    onOpenDeleteNoteDialog: (row: any) => void;
    onFetchMore: () => void;
};

/** Lista note in formato lineare (no card) con azioni CRUD essenziali. */
export const CustomerNotesGroups: React.FC<CustomerNotesGroupsProps> = ({
    loadingInitial,
    groupedNotes,
    rowsCount,
    pagination,
    loadingMore,
    canDeleteNoteRow,
    canEditNote,
    canCreateNote,
    onOpenCreateDialog,
    onOpenDiscussion,
    onOpenDeleteNoteDialog,
    onFetchMore,
}) => {
    /** Empty state quando i filtri correnti non restituiscono alcuna nota visibile. */
    if (!loadingInitial && groupedNotes.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed nex-op-panel-border-strong nex-op-panel-subtle px-4 py-10 text-center">
                <p className="text-base font-semibold nex-op-text">
                    Nessuna nota trovata con i filtri correnti
                </p>
                <p className="mt-1 text-sm nex-op-secondary">
                    {canCreateNote ? "Prova a cambiare ricerca/scope o crea una nuova nota." : "Prova a cambiare ricerca/scope."}
                </p>
            </div>
        );
    };

    return (
        <FDSkeletonSwitch
            loading={loadingInitial}
            skeleton={<FDSkeletonLayout layout={FDSkeletonPresets.cardList(6, { randomizeHeight: true, rangeRowHeight: [80, 160], rowHeight: 20 })} />}
            className="min-h-0 flex-1 overflow-hidden h-full overflow-y-auto py-4 space-y-5 h-full"
        >
            {groupedNotes.map((group) => (
                <section key={group.customerCode} className="space-y-3">
                    <div className="overflow-hidden rounded-xl border nex-op-border nex-op-panel-surface">
                        {group.notes.map((row: any, index: number) => {
                            /** Id mongo: abilita discussione e operazioni CRUD complete. */
                            const noteId = extractNoteId(row);
                            const canDelete = canDeleteNoteRow(row);
                            const canDiscuss = Boolean(noteId);
                            const canEdit = canEditNote(row);
                            const isAdminNote = isAdministrativeNote(row);
                            const historyCount = extractHistoryRows(row).length;
                            const noteTypeCode = extractNoteTypeCode(row);
                            const noteTypeLabel = extractNoteTypeLabel(row);
                            const noteTypeDisplay = formatNoteTypeDisplay(
                                noteTypeCode,
                                noteTypeLabel,
                                "COMM"
                            );
                            const noteOwnerLabel = extractNoteOwnerLabel(row);
                            const noteDate = formatDateTime(row?.DATA_NOTA || row?.Data);
                            const lastUpdate = formatDateTime(row?.ULTIMA_MODIFICA || row?.DataModifica);

                            return (
                                <article
                                    key={noteId || `${group.customerCode}-${index}`}
                                    className="border-b nex-op-border p-4 last:border-b-0"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`rounded-full px-2 py-1 text-[11px] font-semibold ${isAdminNote
                                                        ? "nex-op-panel-danger-bg nex-op-danger"
                                                        : "nex-op-panel-info-bg nex-op-info"
                                                        }`}
                                                >
                                                    {noteTypeDisplay}
                                                </span>
                                            </div>

                                            <p className="text-sm nex-op-text whitespace-pre-wrap break-all">
                                                {truncateText(extractNoteText(row) || "-", 200)}
                                            </p>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs nex-op-secondary">
                                                <span>Utente: {noteOwnerLabel || "-"}</span>
                                                <span>Data: {noteDate}</span>
                                                <span>Ultima mod: {lastUpdate}</span>
                                                <span>Cliente: {group.customerCode} - {group.customerLabel}</span>
                                                {canDiscuss && <span>Discussione: {historyCount} messaggi</span>}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {canDiscuss && (
                                                <FDButton
                                                    variant="soft"
                                                    color="neutral"
                                                    size="small"
                                                    icon={IoChatbubbleEllipsesOutline({})}
                                                    onClick={() => onOpenDiscussion(row)}
                                                >
                                                    {canEdit ? "Discussione" : "Visualizza"}
                                                </FDButton>
                                            )}
                                            {canDelete && (
                                                <FDIconButton
                                                    icon={MdDelete({})}
                                                    variant="danger"
                                                    size="small"
                                                    ariaLabel="Elimina nota cliente"
                                                    onClick={() => onOpenDeleteNoteDialog(row)}
                                                />
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            ))}

            {pagination?.hasMore && (
                <div className="flex justify-center">
                    <FDButton
                        variant="outline"
                        color="neutral"
                        loading={loadingMore}
                        onClick={onFetchMore}
                    >
                        Carica altre note
                    </FDButton>
                </div>
            )}
        </FDSkeletonSwitch>
    );
};

export default CustomerNotesGroups;
