import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { FiAlertTriangle, FiTrash2, FiX } from "react-icons/fi";
import { FDButton } from "@nex/fd-ui";

interface Props {
    taskTitle: string;
    taskNumber: string;
    busy: boolean;
    error: string;
    onCancel: () => void;
    onConfirm: () => void;
    returnFocusRef: React.RefObject<HTMLButtonElement>;
    restoreFocusRef: React.RefObject<boolean>;
}

/** A destructive confirmation isolated from the Workplane drawer footer and its scroll. */
export default function TaskDeleteConfirmationDialog({ taskTitle, taskNumber, busy, error, onCancel, onConfirm, returnFocusRef, restoreFocusRef }: Props) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        // Start on the safe action, never on the destructive one.
        cancelRef.current?.focus();
        return () => {
            // Wait for the drawer's inert cleanup before restoring focus to the opener.
            queueMicrotask(() => {
                if (restoreFocusRef.current && returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
            });
        };
    }, [returnFocusRef, restoreFocusRef]);

    useEffect(() => {
        if (busy) dialogRef.current?.focus();
        else if (!dialogRef.current?.contains(document.activeElement)) cancelRef.current?.focus();
    }, [busy]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                // The parent drawer listens on bubble; this dialog must be the only recipient.
                event.stopImmediatePropagation();
                if (!busy) onCancel();
                return;
            }
            if (event.key !== "Tab") return;
            const container = dialogRef.current;
            if (!container) return;
            const focusable = Array.from(container.querySelectorAll<HTMLElement>(
                'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ));
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;
            if (!first || !last) {
                event.preventDefault();
                container.focus();
            } else if (event.shiftKey && (active === first || !container.contains(active))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (active === last || !container.contains(active))) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown, true);
        return () => document.removeEventListener("keydown", handleKeyDown, true);
    }, [busy, onCancel]);

    if (typeof document === "undefined") return null;
    return createPortal(
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" data-workplane-delete-dialog>
            {/* An explicit action is required: clicking the backdrop never deletes or closes the practice. */}
            <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" aria-hidden="true" />
            <div ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}
                tabIndex={-1} className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[480px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-2xl outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-slate-100">
                <header className="flex shrink-0 items-start gap-3 border-b border-slate-100 px-5 py-5 dark:border-neutral-800">
                    <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300">
                        <FiTrash2 size={21} />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                        <h2 id={titleId} className="text-lg font-bold leading-6 text-slate-900 dark:text-white">Eliminare questa pratica?</h2>
                        <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">Azione irreversibile</span>
                    </div>
                    <button type="button" aria-label="Annulla eliminazione e chiudi conferma" onClick={onCancel} disabled={busy}
                        className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-neutral-800 dark:hover:text-white">
                        <FiX size={19} aria-hidden="true" />
                    </button>
                </header>
                <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-5 text-sm leading-relaxed">
                    <div id={descriptionId} className="space-y-3">
                        <p>Stai per eliminare definitivamente la pratica:</p>
                        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-neutral-700 dark:bg-neutral-800/70">
                            <p className="break-words font-semibold text-slate-900 dark:text-white">{taskTitle}</p>
                            <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">Pratica n. {taskNumber}</p>
                        </div>
                        <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 px-3.5 py-3 dark:bg-rose-950/30">
                            <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" size={18} />
                            <div className="space-y-1">
                                <p className="font-semibold text-rose-900 dark:text-rose-200">Cosa comporta l'eliminazione?</p>
                                <p className="text-rose-800 dark:text-rose-200">La pratica, i commenti, gli allegati e la cronologia saranno eliminati definitivamente. Non sarà possibile recuperarli.</p>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">La richiesta verrà presa in carico dal sistema e completata in background; la conferma non indica che tutti i file siano già stati rimossi.</p>
                    </div>
                    {error && (
                        <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                            {error}
                        </p>
                    )}
                </div>
                <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4 dark:border-neutral-800">
                    <FDButton ref={cancelRef} asMotion={false} type="button" color="neutral" variant="outline" size="sm" disabled={busy} onClick={onCancel}>Annulla</FDButton>
                    <FDButton asMotion={false} type="button" color="error" size="sm" loading={busy} disabled={busy} onClick={onConfirm}>
                        <FiTrash2 aria-hidden="true" size={15} /> Elimina definitivamente
                    </FDButton>
                </footer>
            </div>
        </div>,
        document.body,
    );
}
