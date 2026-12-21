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
        <SectionContainer className="min-w-0 overflow-hidden nex-op-panel-info-border" dataTour="scheda-cliente-allegati">
            <SectionHeader
                title="Allegati cliente"
                description="Documenti e file collegati alla scheda cliente"
                dotClassName="nex-op-progress-active"
                rightContent={ready ? (
                    <span className="inline-flex shrink-0 items-center rounded-full border nex-op-panel-info-border nex-op-panel-info-bg px-2.5 py-1 text-[11px] font-semibold nex-op-info">
                        {count} {count === 1 ? "allegato" : "allegati"}
                    </span>
                ) : null}
            />
            <div className="p-4">
                {loading ? (
                    <div className="flex items-center gap-3" role="status" aria-live="polite">
                        <div className="h-10 w-10 animate-pulse rounded-xl nex-op-panel-subtle" />
                        <span className="text-xs nex-op-muted">Verifica dei documenti e dei permessi…</span>
                    </div>
                ) : error ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs nex-op-secondary">Non è stato possibile consultare gli allegati.</p>
                        <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg border nex-op-field-border px-3 py-2 text-xs font-medium nex-op-hover">
                            <FiRefreshCw aria-hidden="true" /> Riprova
                        </button>
                    </div>
                ) : ready ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl nex-op-panel-info-bg nex-op-info">
                                {count ? <FiFolder size={21} aria-hidden="true" /> : <FiPaperclip size={21} aria-hidden="true" />}
                            </span>
                            <div className="min-w-0">
                                <p className="text-[12px] font-semibold nex-op-text">
                                    {count ? `${count} ${count === 1 ? "documento disponibile" : "documenti disponibili"}` : "Nessun file ancora allegato"}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-relaxed nex-op-muted">
                                    {canUpload ? "Aggiungi, aggiorna e gestisci documenti e contratti." : "Apri l’archivio documentale del cliente."}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onOpen}
                            className={canUpload
                                ? "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl nex-op-progress-active px-4 py-2.5 text-xs font-semibold nex-op-profile-action-text shadow-sm transition nex-op-profile-action-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 nex-op-profile-outline"
                                : "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border nex-op-field-border nex-op-panel-surface px-4 py-2.5 text-xs font-semibold nex-op-text transition nex-op-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 nex-op-profile-outline"}
                        >
                            {canUpload ? <FiFilePlus aria-hidden="true" size={15} /> : <FiArrowUpRight aria-hidden="true" size={15} />}
                            {canUpload ? (count ? "Archivio file" : "Aggiungi il primo file") : "Visualizza allegati"}
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-xs nex-op-muted"><FiLock aria-hidden="true" /> Allegati non disponibili</div>
                )}
            </div>
        </SectionContainer>
    );
};
