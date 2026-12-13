/**
 * Card di discovery degli allegati integrata nel corpo della Scheda Cliente.
 * Non decide la policy di accesso: visualizza soltanto i dati e i permessi restituiti
 * dalla GET Drive via useCustomerAttachmentsOverview.
 */

import React from "react";
import { FiArrowUpRight, FiFilePlus, FiFolder, FiLock, FiPaperclip, FiRefreshCw } from "react-icons/fi";
import type { CustomerAttachmentsPage } from "./api";
import { SectionContainer, SectionHeader } from "../components/sectionUi";



// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
// Contratti di presentazione: nessuna operazione HTTP diretta dalla card.

/**
 * Stato read-only usato per conteggio, loading e gestione errori della card.
 */
export type CustomerAttachmentsOverview = {
    data: CustomerAttachmentsPage | null;
    loading: boolean;
    error: string;
};

/**
 * Azioni di navigazione e retry fornite dal container della Scheda Cliente.
 */
type Props = CustomerAttachmentsOverview & {
    onOpen: () => void;
    onRetry: () => void;
};

/** Prominent, accessible entry point; never claims upload rights before Drive responds. */


// ——————————————————————————————————————————————————————————
// PRESENTATIONAL COMPONENT
// ——————————————————————————————————————————————————————————
// Stati gestiti: verifica, errore con retry, archivio disponibile e accesso non disponibile.

/**
 * Call-to-action evidente nella scheda principale, con label basata sui diritti Drive.
 * Non invoca direttamente operazioni di scrittura: apre il pannello documentale.
 */
export const CustomerAttachmentsSummaryCard: React.FC<Props> = ({ data, loading, error, onOpen, onRetry }) => {


// ——————————————————————————————————————————————————————————
// DERIVED VIEW MODEL
// ——————————————————————————————————————————————————————————
// Questi valori sono derivati dalla response; nessuno stato duplicato nel componente.

    const count = data?.total ?? 0;
    const canUpload = Boolean(data?.permissions.canUpload);
    const ready = Boolean(data) && !loading;



// ——————————————————————————————————————————————————————————
// RENDER & ACCESSIBILITY
// ——————————————————————————————————————————————————————————
// Feedback distinti per loading, errore e disponibilità; il totale è server-side.

    return (
        <SectionContainer className="overflow-hidden border-sky-200/80 dark:border-sky-900/60" dataTour="scheda-cliente-allegati">
            <SectionHeader
                title="Allegati cliente"
                description="Documenti e file collegati alla scheda cliente"
                dotClassName="bg-sky-500"
                rightContent={ready ? (
                    <span className="inline-flex shrink-0 items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-200">
                        {count} {count === 1 ? "allegato" : "allegati"}
                    </span>
                ) : null}
            />
            <div className="p-4">
                {loading ? (
                    <div className="flex items-center gap-3" role="status" aria-live="polite">
                        <div className="h-10 w-10 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-800" />
                        <span className="text-xs text-neutral-500">Verifica dei documenti e dei permessi…</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-neutral-600 dark:text-neutral-300">Non è stato possibile consultare gli allegati.</p>
                        <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800">
                            <FiRefreshCw aria-hidden="true" /> Riprova
                        </button>
                    </div>
                ) : ready ? (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300">
                                {count ? <FiFolder size={21} aria-hidden="true" /> : <FiPaperclip size={21} aria-hidden="true" />}
                            </span>
                            <div className="min-w-0">
                                <p className="text-[12px] font-semibold text-neutral-800 dark:text-neutral-100">
                                    {count ? `${count} ${count === 1 ? "documento disponibile" : "documenti disponibili"}` : "Nessun file ancora allegato"}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                                    {canUpload ? "Aggiungi, aggiorna e gestisci documenti e contratti." : "Apri l’archivio documentale del cliente."}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onOpen}
                            className={canUpload
                                ? "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                                : "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"}
                        >
                            {canUpload ? <FiFilePlus aria-hidden="true" size={15} /> : <FiArrowUpRight aria-hidden="true" size={15} />}
                            {canUpload ? (count ? "Archivio file" : "Aggiungi il primo file") : "Visualizza allegati"}
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-xs text-neutral-500"><FiLock aria-hidden="true" /> Allegati non disponibili</div>
                )}
            </div>
        </SectionContainer>
    );
};
