import React from "react";
import {
    FiAlertCircle,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiChevronDown,
    FiClock,
    FiDatabase,
    FiInfo,
} from "react-icons/fi";
import { TbRobot } from "react-icons/tb";
import type { CustomerProfileRegistrationPotentialEvaluation } from "./types";

/**
 * Presentazione della proposta deterministica NEX, distinta dalla decisione umana.
 * Il componente non modifica i dati: l'azione di accettazione prepara il draft,
 * che viene persistito esclusivamente dal flusso di salvataggio del profilo.
 */
export function RegistrationPotentialInsight({
    evaluation,
    confirmationStatus = "PENDING_CONFIRMATION",
    onAccept,
    acceptancePrepared = false,
    acceptanceDisabled = false,
    showEditHint = false,
    selectionControl,
    defaultDetailsOpen = false,
}: {
    evaluation?: CustomerProfileRegistrationPotentialEvaluation | null;
    confirmationStatus?: "PENDING_CONFIRMATION" | "CONFIRMED";
    onAccept?: () => void;
    acceptancePrepared?: boolean;
    acceptanceDisabled?: boolean;
    showEditHint?: boolean;
    /** Selettore del valore salvato: resta dentro la card di proposta NEX. */
    selectionControl?: React.ReactNode;
    /** Apre i criteri al primo rendering nella valutazione finale; INTERNAL resta invariato. */
    defaultDetailsOpen?: boolean;
}) {
    // Anche in assenza di un report, il campo deve restare modificabile.
    if (!evaluation) {
        return selectionControl ? (
            <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-700 dark:bg-neutral-900 sm:p-4" data-testid="registration-potential-insight">
                {selectionControl}
            </div>
        ) : null;
    }

    const calculated = evaluation.status === "CALCULATED" && Boolean(evaluation.level);
    const confirmed = calculated && confirmationStatus === "CONFIRMED";
    const needsVerification = calculated && evaluation.verification === "REVIEW_RECOMMENDED";
    const missingData = (evaluation.missingFields ?? []).filter(Boolean);
    const reasons = (evaluation.reasons ?? []).filter(Boolean);
    const firstReason = reasons[0];
    const otherReasons = reasons.slice(1);
    const updatedAt = evaluation.sourceUpdatedAt ? new Date(evaluation.sourceUpdatedAt) : null;
    const formattedDate = updatedAt && !Number.isNaN(updatedAt.getTime())
        ? updatedAt.toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" })
        : null;

    const levelLabel = evaluation.level === "MOLTO_ALTO"
        ? "MOLTO ALTO"
        : (evaluation.level ?? "").replace(/_/g, " ");

    return (
        <section
            className={[
                "overflow-hidden rounded-xl border text-sm shadow-sm",
                calculated
                    ? confirmed
                        ? "border-emerald-200 bg-white dark:border-emerald-900 dark:bg-neutral-900"
                        : "border-sky-200 bg-white dark:border-sky-900 dark:bg-neutral-900"
                    : "border-amber-200 bg-white dark:border-amber-900 dark:bg-neutral-900",
            ].join(" ")}
            role="region"
            aria-label="Valutazione automatica del potenziale di registrazione"
            data-testid="registration-potential-insight"
        >
            <div className="flex flex-col gap-3 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className={[
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                                calculated
                                    ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                            ].join(" ")}
                        >
                            <TbRobot size={21} />
                        </span>
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-sky-700 dark:text-sky-300">
                                Calcolato automaticamente da NEX
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Potenziale di registrazione · dati CreditSafe
                            </p>
                        </div>
                    </div>
                    <span
                        className={[
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            confirmed
                                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : acceptancePrepared
                                    ? "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"
                                    : calculated
                                        ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                        : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
                        ].join(" ")}
                    >
                        {confirmed ? <FiCheckCircle size={13} aria-hidden="true" />
                            : acceptancePrepared ? <FiCheck size={13} aria-hidden="true" />
                                : <FiClock size={13} aria-hidden="true" />}
                        {confirmed ? "Confermato" : acceptancePrepared ? "Pronto da salvare" : calculated ? "Da confermare" : "Non disponibile"}
                    </span>
                </div>

                {calculated ? (
                    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">Livello proposto da NEX</p>
                            <p className="mt-0.5 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white" data-testid="registration-potential-level">
                                {levelLabel}
                            </p>
                        </div>
                        {needsVerification && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                <FiAlertCircle size={14} aria-hidden="true" />
                                Dati da verificare
                            </span>
                        )}
                    </div>
                ) : (
                    <div>
                        <p className="text-base font-semibold text-neutral-900 dark:text-white">
                            Non è possibile generare una proposta
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                            Non sono disponibili dati CreditSafe utilizzabili. Puoi assegnare manualmente il livello nella scheda.
                        </p>
                    </div>
                )}

                {selectionControl && (
                    <div className="w-full rounded-lg border border-neutral-200 bg-neutral-50/60 p-3 dark:border-neutral-700 dark:bg-neutral-800/50" data-testid="registration-potential-edit-field">
                        {selectionControl}
                    </div>
                )}

                {firstReason && (
                    <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {firstReason}
                    </p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1"><FiDatabase size={12} aria-hidden="true" /> CreditSafe</span>
                    {formattedDate && <span className="inline-flex items-center gap-1"><FiClock size={12} aria-hidden="true" /> Aggiornato il {formattedDate}</span>}
                    {calculated && <span>Regole v{evaluation.rulesVersion}</span>}
                </div>

                {calculated && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sky-50 px-3 py-2.5 dark:bg-sky-950/40">
                        <span className="inline-flex items-start gap-2 text-xs leading-relaxed text-sky-900 dark:text-sky-200">
                            {confirmed ? <FiCheckCircle className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
                                : <FiInfo className="mt-0.5 shrink-0" size={15} aria-hidden="true" />}
                            {confirmed
                                ? "Valutazione già confermata da un utente autorizzato."
                                : acceptancePrepared
                                    ? "Proposta applicata alla bozza. Premi Salva in alto per registrare la conferma."
                                    : "È una proposta del sistema, non ancora approvata da un utente."}
                        </span>
                        {onAccept && !confirmed && (
                            <button
                                type="button"
                                onClick={onAccept}
                                disabled={acceptanceDisabled || acceptancePrepared}
                                className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:cursor-default disabled:bg-sky-200 disabled:text-sky-800 dark:disabled:bg-sky-900 dark:disabled:text-sky-300"
                            >
                                {acceptancePrepared ? <FiCheck size={15} aria-hidden="true" /> : <FiArrowRight size={15} aria-hidden="true" />}
                                {acceptancePrepared ? "Proposta selezionata" : "Conferma proposta"}
                            </button>
                        )}
                    </div>
                )}

                {calculated && showEditHint && !confirmed && (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Per confermare o cambiare il livello, seleziona <strong>Modifica</strong> nella scheda.
                    </p>
                )}
            </div>

            {(otherReasons.length > 0 || missingData.length > 0 || firstReason) && (
                <details open={defaultDetailsOpen || undefined} className="group border-t border-neutral-100 dark:border-neutral-800">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600 dark:text-neutral-300 dark:hover:bg-neutral-800 sm:px-4 [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-2">
                            <FiInfo size={14} aria-hidden="true" />
                            Dettagli e criteri del calcolo
                        </span>
                        <FiChevronDown size={15} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="space-y-2 border-t border-neutral-100 px-3.5 py-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:text-neutral-300 sm:px-4">
                        <ul className="list-disc space-y-1.5 pl-4">
                            {reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
                        </ul>
                        {missingData.length > 0 && <p><strong>Informazioni mancanti:</strong> {missingData.join(", ")}.</p>}
                        <p>La classificazione è ottenuta con regole deterministiche. La qualità delle evidenze non equivale alla conferma umana.</p>
                    </div>
                </details>
            )}
        </section>
    );
}
