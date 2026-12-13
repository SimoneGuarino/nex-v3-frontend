/**
 * Consultazione delle condizioni economiche della revisione precedente.
 *
 * Le condizioni sono reference-only: il pulsante “Riprendi condizioni” precompila il normale workflow Buyer,
 * ma non salva né riconferma prezzi. Se una validità precedente è scaduta viene omessa dal prefill, obbligando
 * il Buyer a scegliere una nuova scadenza prima dell'invio.
 */

import React, { useMemo } from "react";
import { FiClock, FiCopy, FiTag } from "react-icons/fi";

import { FDDialog } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";

const FiClockIcon = FiClock as React.FC<{ size?: number; className?: string }>;
const FiCopyIcon = FiCopy as React.FC<{ size?: number; className?: string }>;
const FiTagIcon = FiTag as React.FC<{ size?: number; className?: string }>;

type Props = {
    open: boolean;
    rows: any[];
    sourceProgNum?: number | null;
    onClose: () => void;
    onReuse: (row: any) => void;
};

function euro(value: unknown): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return "N/D";
    return n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
}

function formatDate(value: unknown): string | null {
    if (!value) return null;
    const date = new Date(value as any);
    if (!Number.isFinite(date.getTime())) return null;
    return date.toLocaleString("it-IT");
}

function formatProgNum(value: unknown): string {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? String(n).padStart(4, "0") : "N/D";
}

function getRevision(row: any) {
    return row?.source_meta?.revision ?? null;
}

/** Estrae lo snapshot economico storico della riga precedente; non rappresenta una quotazione corrente confermata. */
function getCondition(row: any) {
    return getRevision(row)?.previousCondition ?? null;
}

function getExpiry(condition: any): string | null {
    return condition?.quotazione?.scadenza ?? condition?.quotazione?.validita_offerta ?? null;
}

/**
 * Elenca esclusivamente righe con una condizione precedente riutilizzabile e delega il prefill al parent.
 * La presenza di una condizione non implica che sia ancora valida: scadenza e stato vengono mostrati esplicitamente.
 */
export const PreviousRevisionConditionsDialog: React.FC<Props> = ({
    open,
    rows,
    sourceProgNum,
    onClose,
    onReuse,
}) => {
    const sortedRows = useMemo(() => {
        return [...rows].sort((a, b) => {
            const buyerA = String(a?.codice_buyer ?? "");
            const buyerB = String(b?.codice_buyer ?? "");
            if (buyerA !== buyerB) return buyerA.localeCompare(buyerB);
            const descA = String(a?.dettagli_prodotto?.descrizione ?? a?.textRequest?.descrizione ?? "");
            const descB = String(b?.dettagli_prodotto?.descrizione ?? b?.textRequest?.descrizione ?? "");
            return descA.localeCompare(descB);
        });
    }, [rows]);

    return (
        <FDDialog
            open={open}
            onClose={onClose}
            title={`Condizioni revisione precedente · Q-${formatProgNum(sourceProgNum)}`}
            titleIcon={<FiTagIcon className="h-4 w-4 text-sky-500" />}
            size="3xl"
            customActions={
                <FDButton variant="outline" color="neutral" onClick={onClose}>
                    Chiudi
                </FDButton>
            }
        >
            <div className="flex flex-col gap-3">
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-800 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200">
                    Questi valori provengono dalla quotazione precedente e non sono condizioni attive. “Riprendi condizioni” precompila
                    soltanto il normale pannello buyer: il salvataggio avviene esclusivamente con il workflow standard.
                </div>

                <div className="max-h-[58vh] space-y-2 overflow-y-auto pr-1">
                    {sortedRows.map((row, index) => {
                        const revision = getRevision(row);
                        const condition = getCondition(row);
                        const quote = condition?.quotazione ?? {};
                        const expiryRaw = getExpiry(condition);
                        const expiryDate = expiryRaw ? new Date(expiryRaw) : null;
                        const validExpiry = Boolean(expiryDate && Number.isFinite(expiryDate.getTime()));
                        const expired = Boolean(validExpiry && expiryDate!.getTime() <= Date.now());
                        const isProduct = (row?.kind ?? "PRODUCT") !== "TEXT_REQUEST";
                        const price = Number(quote?.prezzo_finale);
                        const canReuse = isProduct && Number.isFinite(price) && price > 0;
                        const description = isProduct
                            ? row?.dettagli_prodotto?.descrizione ?? condition?.dettagli_prodotto?.descrizione ?? "Prodotto"
                            : row?.textRequest?.descrizione ?? "Richiesta descrittiva";
                        const code = isProduct
                            ? row?.dettagli_prodotto?.codiceProduttore ?? condition?.dettagli_prodotto?.codiceProduttore ?? null
                            : null;

                        return (
                            <div
                                key={String(row?._id ?? revision?.sourceQuotationProductId ?? `revision-row-${index}`)}
                                className="rounded-xl border border-neutral-200 bg-white/70 p-3 dark:border-neutral-700 dark:bg-neutral-900/60"
                            >
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                                {code ? `${code} · ` : ""}{description}
                                            </span>
                                            {condition?.kind === "ACCEPTED_SUBSTITUTION" && (
                                                <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200">
                                                    SOSTITUZIONE PRECEDENTE
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                            <span>Buyer: <strong>{row?.codice_buyer ?? condition?.codice_buyer ?? "N/D"}</strong></span>
                                            {isProduct && <span>Quantità: <strong>{row?.quantita ?? condition?.quantita ?? "N/D"}</strong></span>}
                                            {revision?.sourceRowState && <span>Stato precedente: <strong>{String(revision.sourceRowState).replace(/_/g, " ")}</strong></span>}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                                        <div className="rounded-lg border border-neutral-200 px-3 py-2 text-right dark:border-neutral-700">
                                            <div className="text-[10px] uppercase tracking-wide text-neutral-400">Prezzo precedente</div>
                                            <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                                {Number.isFinite(price) ? euro(price) : "N/D"}
                                            </div>
                                        </div>

                                        <div className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-700">
                                            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-neutral-400">
                                                <FiClockIcon size={11} /> Validità
                                            </div>
                                            <div className={expired ? "text-xs font-semibold text-amber-600 dark:text-amber-300" : "text-xs font-semibold text-neutral-800 dark:text-neutral-200"}>
                                                {validExpiry ? formatDate(expiryRaw) : "Non indicata"}
                                                {expired ? " · scaduta" : ""}
                                            </div>
                                        </div>

                                        {canReuse && (
                                            <FDButton
                                                size="small"
                                                color="primary"
                                                variant="outline"
                                                icon={<FiCopyIcon size={14} />}
                                                onClick={() => onReuse(row)}
                                            >
                                                Riprendi condizioni
                                            </FDButton>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {sortedRows.length === 0 && (
                        <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
                            Nessuna condizione precedente disponibile per il tuo perimetro buyer.
                        </div>
                    )}
                </div>
            </div>
        </FDDialog>
    );
};
