/**
 * descrizione: Side panel secondario per thread discussione nota.
 * compito:     visualizza storico, permette nuovi aggiornamenti e cancellazioni permesse.
 */
import React, { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { FDButton, FDIconButton, FDTextArea, SidePanelShell } from "@nex/fd-ui";
import { MdDelete, MdRefresh } from "react-icons/md";
import { IoAddOutline, IoChatbubbleEllipsesOutline } from "react-icons/io5";
import { SectionActionButton } from "../../../customersPanel/components/sectionUi";
import type { DeleteChangeState, DiscussionState } from "../../types";
import {
    extractHistoryEntryDate,
    extractHistoryEntryNoteText,
    extractHistoryEntryUserId,
    extractHistoryEntryUserLabel,
    formatNoteTypeDisplay,
    isAdministrativeTypeCode,
    isEntryOwnedByRequester,
    normalizeText,
} from "../../utils";

import { TbLayoutSidebarRightExpandFilled, TbLayoutSidebarLeftExpandFilled } from "react-icons/tb";


type CustomerNotesDiscussionDialogProps = {
    discussion: DiscussionState | null;
    discussionLoading: boolean;
    discussionText: string;
    savingDiscussion: boolean;
    deletingChange: DeleteChangeState;
    deletingChangeLoading: boolean;
    deletingNoteLoading: boolean;
    canEditDiscussion: boolean;
    requesterIdentityKeys: Set<string>;
    requesterLabel: string;
    canDeleteNoteRow: (row: any) => boolean;
    canDeleteHistoryEntry: (entry: any) => boolean;
    onClose: () => void;
    onDiscussionTextChange: (value: string) => void;
    onRefreshDiscussion: () => void;
    onAddDiscussionChange: () => void;
    onOpenDeleteNoteDialog: (row: any) => void;
    onOpenDeleteChangeDialog: (entry: any, historyIndex: number) => void;
};

/** Side shell secondaria che mostra e aggiorna la discussione storica di una nota Mongo. */
export const CustomerNotesDiscussionDialog: React.FC<CustomerNotesDiscussionDialogProps> = ({
    discussion,
    discussionLoading,
    discussionText,
    savingDiscussion,
    deletingChange,
    deletingChangeLoading,
    deletingNoteLoading,
    canEditDiscussion,
    requesterIdentityKeys,
    requesterLabel,
    canDeleteNoteRow,
    canDeleteHistoryEntry,
    onClose,
    onDiscussionTextChange,
    onRefreshDiscussion,
    onAddDiscussionChange,
    onOpenDeleteNoteDialog,
    onOpenDeleteChangeDialog,
}) => {
    /** Se esiste una mutation in corso la chiusura e bloccata per evitare stati inconsistenti. */
    const canClose = !(savingDiscussion || deletingChangeLoading || deletingNoteLoading);
    /** Etichetta tipologia uniformata (es. "Amministrativa (AMMI)"). */
    const noteTypeDisplay = formatNoteTypeDisplay(
        discussion?.noteTypeCode,
        discussion?.noteTypeLabel,
        "COMM"
    );

    /** Chiusura protetta del panel discussione. */
    const handleClose = React.useCallback(() => {
        if (!canClose) return;
        onClose();
    }, [canClose, onClose]);

    /** Refresh esplicito storico discussione (disabilitato durante loading). */
    const handleRefreshDiscussion = React.useCallback(() => {
        if (discussionLoading) return;
        onRefreshDiscussion();
    }, [discussionLoading, onRefreshDiscussion]);

    /** ESC locale: chiude la discussione senza impattare il panel parent. */
    React.useEffect(() => {
        if (!discussion) return;

        /** ESC nel side panel discussione. */
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            handleClose();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [discussion, handleClose]);

    /** Toggle layout compatto/espanso della discussione. */
    const [expand, setExpand] = useState(true);

    return (
        <AnimatePresence>
            {discussion && (
                <div className="absolute inset-y-0 right-0 z-40 w-[92%] overflow-hidden pointer-events-auto">
                    <SidePanelShell
                        title={`Discussione ${discussion.customerCode}${discussion.customerLabel ? ` - ${discussion.customerLabel}` : ""}`}
                        animateVariant="visible"
                        contentState="front"
                        onClose={canClose ? handleClose : undefined}
                        className="min-w-0 overflow-hidden"
                        headerActions={
                            <SectionActionButton onClick={handleClose} disabled={!canClose}>
                                <span>Torna al pannello</span>
                            </SectionActionButton>
                        }
                        bodyScrollable={false}
                        bodyClassName="min-w-0 overflow-hidden px-4 py-4"
                    >
                        <div className={` h-full min-h-0 min-w-0 overflow-hidden grid ${!expand ? " gap-2 lg:grid-cols-[240px_minmax(0,1fr)]" : ""}`}>
                            {!expand && (
                                <aside className="min-w-0 space-y-3 overflow-x-hidden rounded-2xl border nex-op-border nex-op-panel-subtle p-4">
                                    <div className="space-y-1">
                                        <p className="text-xs uppercase tracking-wide nex-op-muted">
                                            Cliente
                                        </p>
                                        <p className="text-sm font-semibold break-all nex-op-text">
                                            {discussion.customerCode}
                                            {discussion.customerLabel ? ` - ${discussion.customerLabel}` : ""}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`rounded-full px-2 py-1 text-[11px] font-semibold ${isAdministrativeTypeCode(discussion.noteTypeCode)
                                                ? "nex-op-panel-danger-bg nex-op-danger"
                                                : "nex-op-panel-info-bg nex-op-info"
                                                }`}
                                        >
                                            {noteTypeDisplay}
                                        </span>
                                        <span className="rounded-full nex-op-panel-subtle px-2 py-1 text-[11px] font-semibold uppercase tracking-wide nex-op-secondary">
                                            {discussion.history.length} messaggi
                                        </span>
                                    </div>

                                    <div className="rounded-lg border nex-op-border nex-op-panel-surface p-3 text-xs nex-op-secondary">
                                        <p className="font-semibold nex-op-text">
                                            Nota originale
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap break-all">
                                            {discussion.noteText || "-"}
                                        </p>
                                    </div>

                                    <div className="rounded-lg border nex-op-border nex-op-panel-surface p-3 text-xs nex-op-secondary">
                                        <p>
                                            <span className="font-semibold nex-op-text">
                                                Autore:
                                            </span>{" "}
                                            {discussion.ownerLabel || "-"}
                                        </p>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <FDButton
                                            size="small"
                                            variant="outline"
                                            radius="md"
                                            color="neutral"
                                            fullWidth
                                            loading={discussionLoading}
                                            disabled={discussionLoading}
                                            onClick={handleRefreshDiscussion}
                                            rightIcon={MdRefresh({})}
                                        >
                                            Aggiorna
                                        </FDButton>

                                        {canDeleteNoteRow(discussion.sourceRow) && (
                                            <FDButton
                                                variant="outline"
                                                color="error"
                                                size="small"
                                                radius="md"
                                                fullWidth
                                                rightIcon={MdDelete({})}
                                                onClick={() => onOpenDeleteNoteDialog(discussion.sourceRow)}
                                            >
                                                Elimina
                                            </FDButton>
                                        )}
                                    </div>
                                </aside>

                            )}

                            <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border nex-op-border nex-op-panel-surface">
                                <div className="flex min-w-0 items-center justify-between border-b nex-op-border px-4 py-3">
                                    <div className="flex min-w-0 items-center gap-2 text-sm font-semibold nex-op-text">
                                        {IoChatbubbleEllipsesOutline({})}
                                        <span className="min-w-0 truncate">Timeline aggiornamenti</span>
                                        {/* {isAdministrativeTypeCode(discussion.noteTypeCode) && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                                                {IoShieldCheckmarkOutline({})}
                                                AMMINISTRATIVA
                                            </span>
                                        )} */}
                                    </div>
                                    <FDButton
                                        className="shrink-0"
                                        size="small"
                                        variant="outline"
                                        color="neutral"
                                        radius="md"
                                        onClick={expand ? () => setExpand(false) : () => setExpand(true)}
                                        rightIcon={expand ? TbLayoutSidebarLeftExpandFilled({}) : TbLayoutSidebarRightExpandFilled({})}
                                    >
                                        {expand ? "Riduci" : "Espandi"}
                                    </FDButton>
                                </div>

                                <div className="min-w-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto nex-op-panel-subtle p-4">
                                    <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-sm border nex-op-border nex-op-panel-surface p-3 text-sm nex-op-secondary shadow-sm">
                                        <p className="text-xs font-semibold uppercase tracking-wide nex-op-muted">
                                            Nota originale
                                        </p>
                                        <p className="mt-1 whitespace-pre-wrap break-all">
                                            {discussion.noteText || "-"}
                                        </p>
                                    </div>

                                    {discussion.history.map((entry, index) => {
                                        /** Allineamento messaggio a destra se entry dell'utente corrente. */
                                        const isMine = isEntryOwnedByRequester(entry, requesterIdentityKeys);
                                        const entryUserLabel = extractHistoryEntryUserLabel(entry, "");
                                        const displayUserLabel =
                                            entryUserLabel || (isMine ? requesterLabel : "-");
                                        const canDelete = canDeleteHistoryEntry(entry);
                                        const isDeletingEntry =
                                            deletingChangeLoading &&
                                            deletingChange?.noteId === discussion.noteId &&
                                            deletingChange?.historyIndex === index;

                                        return (
                                            <div
                                                key={`${discussion.noteId}-${index}-${extractHistoryEntryUserId(entry)}`}
                                                className={`flex min-w-0 ${isMine ? "justify-end" : "justify-start"}`}
                                            >
                                                <div
                                                    className={`min-w-0 max-w-[85%] rounded-2xl p-3 shadow-sm ${isMine
                                                        ? "rounded-tr-sm border nex-op-panel-info-border nex-op-panel-info-bg nex-op-info"
                                                        : "rounded-tl-sm border nex-op-border nex-op-panel-surface nex-op-text"
                                                        }`}
                                                >
                                                    <div className="mb-1 flex min-w-0 items-center justify-between gap-2 text-[11px]">
                                                        <span className="min-w-0 truncate font-semibold">
                                                            {displayUserLabel}
                                                        </span>
                                                        <span className="opacity-80">
                                                            {extractHistoryEntryDate(entry)}
                                                        </span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap break-all text-sm">
                                                        {extractHistoryEntryNoteText(entry)}
                                                    </p>
                                                    {canDelete && (
                                                        <div className="mt-2 flex justify-end">
                                                            <FDIconButton
                                                                icon={MdDelete({})}
                                                                variant="danger"
                                                                size="small"
                                                                onClick={() =>
                                                                    onOpenDeleteChangeDialog(entry, index)
                                                                }
                                                                loading={isDeletingEntry}
                                                                disabled={deletingChangeLoading}
                                                                ariaLabel="Elimina aggiornamento"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {!discussion.history.length && !discussionLoading && (
                                        <p className="text-sm nex-op-secondary">
                                            Nessun aggiornamento disponibile. Aggiungi la prima risposta.
                                        </p>
                                    )}

                                    {discussionLoading && (
                                        <p className="text-sm nex-op-secondary">
                                            Caricamento discussione...
                                        </p>
                                    )}
                                </div>

                                <div className="border-t nex-op-border p-3">
                                    {canEditDiscussion ? (
                                        <div className="space-y-2">
                                            <FDTextArea
                                                value={discussionText}
                                                onChange={(event) =>
                                                    onDiscussionTextChange(event.target.value)
                                                }
                                                placeholder="Scrivi un aggiornamento alla nota..."
                                                rows={3}
                                                autoResize={false}
                                                fullWidth
                                                size="sm"
                                                radius="md"
                                                className="break-all overflow-x-hidden"
                                                wrap="soft"
                                                disabled={savingDiscussion || discussionLoading}
                                            />
                                            <div className="flex justify-end">
                                                <FDButton
                                                    variant="solid"
                                                    color="primary"
                                                    icon={IoAddOutline({})}
                                                    loading={savingDiscussion}
                                                    onClick={onAddDiscussionChange}
                                                    disabled={!normalizeText(discussionText)}
                                                >
                                                    Aggiungi Aggiornamento
                                                </FDButton>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-lg border border-dashed nex-op-panel-border-strong nex-op-panel-subtle px-3 py-2 text-sm nex-op-secondary">
                                            Questa nota è amministrativa: puoi visualizzare la discussione ma non aggiornarla.
                                        </div>
                                    )}
                                </div>
                            </section>
                        </div>
                    </SidePanelShell>
                </div>
            )}
        </AnimatePresence>
    );
};

export default CustomerNotesDiscussionDialog;
