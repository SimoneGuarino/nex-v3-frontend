import React from "react";
import { FiLock, FiRefreshCw } from "react-icons/fi";
import type { MepaWorkspaceInteractionLock } from "../../utils/workspaceInteractionLock";

export function WorkspaceProcessingLockNotice({
    lock,
    surface,
    compact = false,
}: {
    lock: MepaWorkspaceInteractionLock;
    surface: "documenti" | "calendario" | "chat";
    compact?: boolean;
}) {
    if (!lock.locked) return null;
    const copy = surface === "documenti"
        ? "Durante l'elaborazione i documenti restano consultabili, ma upload, eliminazioni, cartelle e tag sono temporaneamente bloccati per evitare di cambiare il corpus usato dalla pipeline."
        : surface === "calendario"
            ? "Durante l'elaborazione puoi consultare Calendario, Timeline e Agenda, ma non aggiungere, modificare o eliminare eventi."
            : "La Chat AI sarà disponibile appena la pipeline avrà completato e pubblicato uno snapshot stabile del workspace.";

    return (
        <div className={`rounded-2xl border border-blue-200 bg-blue-50/90 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/25 dark:text-blue-100 ${compact ? "px-3 py-2.5" : "px-4 py-3.5"}`}>
            <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200">
                    <FiLock />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Workspace in elaborazione</p>
                    <p className="mt-1 text-xs leading-5 opacity-85">{copy}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] opacity-65">
                        <span className="inline-flex items-center gap-1"><FiRefreshCw className="animate-spin" /> Aggiornamento automatico</span>
                        {lock.phaseLabel ? <span>· {lock.phaseLabel}</span> : null}
                    </div>
                </div>
            </div>
        </div>
    );
}
